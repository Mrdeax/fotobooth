import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { writeFile, mkdir, unlink } from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

// GET — list user's photos
export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = (session.user as any).id;
        const photos = await prisma.photo.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            include: {
                shareLinks: {
                    where: { expiresAt: { gt: new Date() } },
                    select: { token: true, expiresAt: true },
                },
            },
        });

        return NextResponse.json({ photos });
    } catch (error) {
        console.error('Photos GET error:', error);
        return NextResponse.json({ error: 'Failed to fetch photos' }, { status: 500 });
    }
}

// POST — save a new photo
export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = (session.user as any).id;
        const { imageData, frameId, frameName, gridCount } = await req.json();

        if (!imageData) {
            return NextResponse.json({ error: 'No image data' }, { status: 400 });
        }

        // Save image to uploads directory
        const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
        await mkdir(uploadsDir, { recursive: true });

        const filename = `${uuidv4()}.png`;
        const filepath = path.join(uploadsDir, filename);

        // Convert base64 data URL to buffer
        const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        await writeFile(filepath, buffer);

        const imageUrl = `/uploads/${filename}`;

        const photo = await prisma.photo.create({
            data: {
                userId,
                imageUrl,
                frameId: frameId || 'unknown',
                frameName: frameName || 'Photo',
                gridCount: gridCount || 4,
            },
        });

        return NextResponse.json({ photo, imageUrl }, { status: 201 });
    } catch (error) {
        console.error('Photos POST error:', error);
        return NextResponse.json({ error: 'Failed to save photo' }, { status: 500 });
    }
}

// DELETE — delete a photo
export async function DELETE(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = (session.user as any).id;
        const { searchParams } = new URL(req.url);
        const photoId = searchParams.get('id');

        if (!photoId) {
            return NextResponse.json({ error: 'Photo ID required' }, { status: 400 });
        }

        // Verify ownership
        const photo = await prisma.photo.findFirst({
            where: { id: photoId, userId },
        });

        if (!photo) {
            return NextResponse.json({ error: 'Photo not found' }, { status: 404 });
        }

        // Delete file from disk
        try {
            const filepath = path.join(process.cwd(), 'public', photo.imageUrl);
            await unlink(filepath);
        } catch {
            // File might not exist, that's okay
        }

        await prisma.photo.delete({ where: { id: photoId } });

        return NextResponse.json({ message: 'Photo deleted' });
    } catch (error) {
        console.error('Photos DELETE error:', error);
        return NextResponse.json({ error: 'Failed to delete photo' }, { status: 500 });
    }
}
