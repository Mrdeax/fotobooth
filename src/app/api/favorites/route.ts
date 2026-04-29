import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';

// GET — list user's favorite frame IDs
export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = (session.user as any).id;
        const favorites = await prisma.favorite.findMany({
            where: { userId },
            select: { frameId: true },
        });

        return NextResponse.json({
            favorites: favorites.map((f: { frameId: string }) => f.frameId),
        });
    } catch (error) {
        console.error('Favorites GET error:', error);
        return NextResponse.json({ error: 'Failed to fetch favorites' }, { status: 500 });
    }
}

// POST — toggle favorite for a frame
export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const userId = (session.user as any).id;
        const { frameId } = await req.json();

        if (!frameId) {
            return NextResponse.json({ error: 'Frame ID required' }, { status: 400 });
        }

        // Check if already favorited
        const existing = await prisma.favorite.findUnique({
            where: { userId_frameId: { userId, frameId } },
        });

        if (existing) {
            // Remove favorite
            await prisma.favorite.delete({ where: { id: existing.id } });
            return NextResponse.json({ isFavorite: false, message: 'Removed from favorites' });
        } else {
            // Add favorite
            await prisma.favorite.create({
                data: { userId, frameId },
            });
            return NextResponse.json({ isFavorite: true, message: 'Added to favorites! ❤️' });
        }
    } catch (error) {
        console.error('Favorites POST error:', error);
        return NextResponse.json({ error: 'Failed to toggle favorite' }, { status: 500 });
    }
}
