import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

// POST — create a share link for a photo
export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = (session.user as any).id;
        const { photoId, hours = 48 } = await req.json();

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

        // Create share link with expiry
        const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);

        const shareLink = await prisma.shareLink.create({
            data: {
                photoId,
                expiresAt,
            },
        });

        const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/share/${shareLink.token}`;

        return NextResponse.json({
            token: shareLink.token,
            shareUrl,
            expiresAt: shareLink.expiresAt,
        }, { status: 201 });
    } catch (error) {
        console.error('Share POST error:', error);
        return NextResponse.json({ error: 'Failed to create share link' }, { status: 500 });
    }
}
