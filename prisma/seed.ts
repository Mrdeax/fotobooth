import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    console.log('🌸 Seeding database...\n');

    // Create demo user
    const password = await hash('demo123', 12);
    const user = await prisma.user.upsert({
        where: { email: 'demo@fotobooth.app' },
        update: {},
        create: {
            name: 'Demo User',
            email: 'demo@fotobooth.app',
            password,
        },
    });

    console.log(`✅ Demo user created: ${user.email} (password: demo123)`);

    // Create some demo favorites
    const frameIds = ['kpop-1', 'coq-1', 'cartoon-2', 'y2k-3'];
    for (const frameId of frameIds) {
        await prisma.favorite.upsert({
            where: { userId_frameId: { userId: user.id, frameId } },
            update: {},
            create: { userId: user.id, frameId },
        });
    }
    console.log(`✅ ${frameIds.length} favorites created`);

    console.log('\n🎀 Seed complete!');
}

main()
    .catch((e) => {
        console.error('Seed error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
