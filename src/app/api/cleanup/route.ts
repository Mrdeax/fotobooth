import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { unlink } from 'fs/promises';
import path from 'path';

// POST — cleanup expired share links and optionally expired photos
// This should be called by a cron job (e.g., Vercel Cron or system crontab)
export async function POST() {
    try {
        const now = new Date();

        // 1. Delete expired share links
        const deletedLinks = await prisma.shareLink.deleteMany({
            where: { expiresAt: { lt: now } },
        });

        // 2. Delete expired photos and their files
        const expiredPhotos = await prisma.photo.findMany({
            where: {
                expiresAt: { lt: now, not: null },
            },
        });

        for (const photo of expiredPhotos) {
            try {
                const filepath = path.join(process.cwd(), 'public', photo.imageUrl);
                await unlink(filepath);
            } catch {
                // File might not exist
            }
        }

        const deletedPhotos = await prisma.photo.deleteMany({
            where: {
                expiresAt: { lt: now, not: null },
            },
        });

        return NextResponse.json({
            message: 'Cleanup complete ✨',
            deletedLinks: deletedLinks.count,
            deletedPhotos: deletedPhotos.count,
        });
    } catch (error) {
        console.error('Cleanup error:', error);
        return NextResponse.json({ error: 'Cleanup failed' }, { status: 500 });
    }
}
