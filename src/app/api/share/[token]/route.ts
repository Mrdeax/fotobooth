import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET — view a shared photo by token
export async function GET(
    req: NextRequest,
    { params }: { params: { token: string } }
) {
    try {
        const { token } = params;

        const shareLink = await prisma.shareLink.findUnique({
            where: { token },
            include: {
                photo: true,
            },
        });

        if (!shareLink) {
            return NextResponse.json({ error: 'Share link not found' }, { status: 404 });
        }

        // Check expiry
        if (new Date() > shareLink.expiresAt) {
            return NextResponse.json(
                { error: 'This share link has expired 💔' },
                { status: 410 }
            );
        }

        return NextResponse.json({
            photo: {
                imageUrl: shareLink.photo.imageUrl,
                frameName: shareLink.photo.frameName,
                createdAt: shareLink.photo.createdAt,
            },
            expiresAt: shareLink.expiresAt,
        });
    } catch (error) {
        console.error('Share token GET error:', error);
        return NextResponse.json({ error: 'Failed to fetch shared photo' }, { status: 500 });
    }
}
