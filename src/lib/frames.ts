// Frame data — in production this would come from a database
export type FrameCategory = 'kpop' | 'cartoon' | 'y2k' | 'coquette' | 'couples' | 'all';
export type GridCount = 1 | 2 | 3 | 4 | 5 | 6;

export interface Frame {
    id: string;
    name: string;
    category: FrameCategory;
    gridCount: GridCount;
    color: string;
    emoji: string;
    description: string;
    isFavorite?: boolean;
    // Premium SVG Overlay Support (drawn ON TOP of photos — SVG must have transparent cutouts)
    premiumSvg?: {
        url: string;
        slots: { x: number; y: number; width: number; height: number; rotation?: number }[];
    };
    // Premium Background Image Support (drawn BEHIND photos — works with JPEG/PNG/WebP)
    // Photos are drawn ON TOP of this image in the defined slot positions
    premiumBg?: {
        url: string;
        // Original image dimensions (used to calculate correct aspect ratio and slot scaling)
        originalWidth: number;
        originalHeight: number;
        // Slot coordinates in ORIGINAL IMAGE pixel space
        slots: { x: number; y: number; width: number; height: number; rotation?: number }[];
    };
}

export const CATEGORIES = [
    { id: 'all' as FrameCategory, label: 'All Frames', emoji: '✨' },
    { id: 'kpop' as FrameCategory, label: 'K-Pop', emoji: '🎤' },
    { id: 'cartoon' as FrameCategory, label: 'Cartoon', emoji: '🌈' },
    { id: 'y2k' as FrameCategory, label: 'Y2K', emoji: '💿' },
    { id: 'coquette' as FrameCategory, label: 'Coquette', emoji: '🎀' },
    { id: 'couples' as FrameCategory, label: 'Couples & Special', emoji: '💕' },
];

export const GRID_COUNTS: GridCount[] = [1, 2, 3, 4, 5, 6];

// Demo frames
export const FRAMES: Frame[] = [
    // K-Pop
    { id: 'kpop-1', name: 'Idol Stage', category: 'kpop', gridCount: 4, color: '#A855F7', emoji: '🎤', description: 'Purple concert stage vibes' },
    { id: 'kpop-2', name: 'Bias Wrecker', category: 'kpop', gridCount: 2, color: '#EC4899', emoji: '💜', description: 'Pink & purple gradient' },
    { id: 'kpop-3', name: 'Fan Meeting', category: 'kpop', gridCount: 6, color: '#8B5CF6', emoji: '🌟', description: 'Star-studded fan event' },
    { id: 'kpop-4', name: 'Lightstick', category: 'kpop', gridCount: 4, color: '#F472B6', emoji: '💗', description: 'Glowing lightstick border' },
    { id: 'kpop-5', name: 'Stan Card', category: 'kpop', gridCount: 1, color: '#D946EF', emoji: '🎵', description: 'Photocard style frame' },

    // Cartoon
    { id: 'cartoon-1', name: 'Kawaii Cloud', category: 'cartoon', gridCount: 4, color: '#60A5FA', emoji: '☁️', description: 'Fluffy cloud border' },
    { id: 'cartoon-2', name: 'Cherry Blossom', category: 'cartoon', gridCount: 2, color: '#FDA4AF', emoji: '🌸', description: 'Sakura petal frame' },
    { id: 'cartoon-3', name: 'Bubble Pop', category: 'cartoon', gridCount: 6, color: '#A78BFA', emoji: '🫧', description: 'Floating bubbles' },
    { id: 'cartoon-4', name: 'Star Magic', category: 'cartoon', gridCount: 4, color: '#FBBF24', emoji: '⭐', description: 'Magical star wand' },
    { id: 'cartoon-5', name: 'Rainbow Arch', category: 'cartoon', gridCount: 1, color: '#F87171', emoji: '🌈', description: 'Colorful rainbow frame' },

    // Y2K
    { id: 'y2k-1', name: 'Cyber Babe', category: 'y2k', gridCount: 4, color: '#06B6D4', emoji: '💿', description: 'Holographic & chrome' },
    { id: 'y2k-2', name: 'Juicy Couture', category: 'y2k', gridCount: 2, color: '#F472B6', emoji: '👑', description: 'Pink velour vibes' },
    { id: 'y2k-3', name: 'Butterfly Effect', category: 'y2k', gridCount: 6, color: '#818CF8', emoji: '🦋', description: 'Butterfly clip aesthetic' },
    { id: 'y2k-4', name: 'Flip Phone', category: 'y2k', gridCount: 4, color: '#E879F9', emoji: '📱', description: 'Retro phone camera' },
    { id: 'y2k-5', name: 'Bedazzled', category: 'y2k', gridCount: 1, color: '#C084FC', emoji: '💎', description: 'Rhinestone border' },

    // Coquette
    { id: 'coq-1', name: 'Ribbon Dream', category: 'coquette', gridCount: 4, color: '#FFB6C1', emoji: '🎀', description: 'Satin ribbon border' },
    { id: 'coq-2', name: 'Angel Baby', category: 'coquette', gridCount: 2, color: '#FECDD3', emoji: '👼', description: 'Angelic lace frame' },
    { id: 'coq-3', name: 'Rosette', category: 'coquette', gridCount: 6, color: '#FCA5A5', emoji: '🌹', description: 'Rose petal decoration' },
    { id: 'coq-4', name: 'Pearl String', category: 'coquette', gridCount: 4, color: '#FDE68A', emoji: '📿', description: 'Elegant pearl border' },
    { id: 'coq-5', name: 'Lace Trim', category: 'coquette', gridCount: 1, color: '#FBCFE8', emoji: '🤍', description: 'Delicate lace overlay' },

    // Couples & Special
    { id: 'couple-1', name: 'Love Story', category: 'couples', gridCount: 2, color: '#FB7185', emoji: '💕', description: 'Heart frame for two' },
    { id: 'couple-2', name: 'Anniversary', category: 'couples', gridCount: 4, color: '#F9A8D4', emoji: '💐', description: 'Flower celebration' },
    { id: 'couple-3', name: 'Eternal Love', category: 'couples', gridCount: 2, color: '#FDA4AF', emoji: '💍', description: 'Ring & hearts border' },
    { id: 'couple-4', name: 'Sweet Moments', category: 'couples', gridCount: 6, color: '#FCD34D', emoji: '🧁', description: 'Cupcake & candy frame' },
    { id: 'couple-5', name: 'Date Night', category: 'couples', gridCount: 4, color: '#C4B5FD', emoji: '🌙', description: 'Moonlit romantic frame' },

    // 🌟 PREMIUM PURIKURA FRAMES 🌟
    {
        id: 'premium-kpop',
        name: 'K-Pop Diary',
        category: 'kpop',
        gridCount: 4,
        color: '#FF1493',
        emoji: '📓',
        description: 'Premium SVG mask with large hearts',
        premiumSvg: {
            url: '/frames/kpop_grid.svg',
            slots: [
                { x: 40, y: 50, width: 520, height: 380 },
                { x: 120, y: 450, width: 360, height: 370 }, // Heart mask area
                { x: 120, y: 880, width: 360, height: 370 }, // Heart mask area
                { x: 40, y: 1300, width: 520, height: 380 },
            ]
        }
    },
    {
        id: 'premium-cartoon',
        name: 'Toy Playroom',
        category: 'cartoon',
        gridCount: 4,
        color: '#FFDE00',
        emoji: '🧸',
        description: 'Premium tilted checkered layout',
        premiumSvg: {
            url: '/frames/cartoon_playroom.svg',
            slots: [
                { x: 50, y: 50, width: 500, height: 380, rotation: 2 },
                { x: 50, y: 470, width: 500, height: 380, rotation: -3 },
                { x: 50, y: 890, width: 500, height: 380, rotation: 4 },
                { x: 50, y: 1310, width: 500, height: 380, rotation: -2 },
            ]
        }
    },
    {
        id: 'premium-coquette',
        name: 'Cream Puff',
        category: 'coquette',
        gridCount: 6,
        color: '#FFF5EE',
        emoji: '🍰',
        description: 'Premium 6-grid oval cream mask',
        premiumSvg: {
            url: '/frames/coquette_cream.svg',
            slots: [
                { x: 40, y: 60, width: 260, height: 320 },
                { x: 300, y: 60, width: 260, height: 320 },
                { x: 40, y: 460, width: 260, height: 320 },
                { x: 300, y: 460, width: 260, height: 320 },
                { x: 40, y: 860, width: 260, height: 320 },
                { x: 300, y: 860, width: 260, height: 320 },
            ]
        }
    },
    {
        id: 'premium-y2k',
        name: 'Cyber Dream',
        category: 'y2k',
        gridCount: 2,
        color: '#CA73FF',
        emoji: '💿',
        description: 'Premium asymmetric Y2K UI',
        premiumSvg: {
            url: '/frames/y2k_cyber.svg',
            slots: [
                { x: 30, y: 100, width: 530, height: 750 },
                { x: 30, y: 950, width: 530, height: 750 },
            ]
        }
    },
    // 🌟 PREMIUM MAXIMALIST FRAMES 🌟
    {
        id: 'premium-kpop-holo',
        name: 'Holo PC Deco',
        category: 'kpop',
        gridCount: 4,
        color: '#FF1493',
        emoji: '✨',
        description: 'Holographic toploader with 3D stars',
        premiumSvg: {
            url: '/frames/maximalist_kpop.svg',
            slots: [
                { x: 40, y: 80, width: 520, height: 360 },
                { x: 40, y: 480, width: 520, height: 360 },
                { x: 40, y: 880, width: 520, height: 360 },
                { x: 40, y: 1280, width: 520, height: 360 },
            ]
        }
    },
    {
        id: 'premium-toybox-bricks',
        name: 'Toybox Bricks',
        category: 'cartoon',
        gridCount: 4,
        color: '#3B82F6',
        emoji: '🧱',
        description: 'Primary colors & plastic blocks',
        premiumSvg: {
            url: '/frames/cartoon_toybox.svg',
            slots: [
                { x: 50, y: 50, width: 500, height: 380 },
                { x: 50, y: 480, width: 500, height: 380 },
                { x: 50, y: 910, width: 500, height: 380 },
                { x: 50, y: 1340, width: 500, height: 380 },
            ]
        }
    },
    {
        id: 'premium-cafe-berry',
        name: 'Strawberry Cream',
        category: 'coquette',
        gridCount: 4,
        color: '#FDA4AF',
        emoji: '🍓',
        description: 'Whipped cream and glossy cherries',
        premiumSvg: {
            url: '/frames/kawaii_cafe.svg',
            slots: [
                { x: 50, y: 80, width: 500, height: 360 },
                { x: 50, y: 480, width: 500, height: 360 },
                { x: 50, y: 880, width: 500, height: 360 },
                { x: 50, y: 1280, width: 500, height: 360 },
            ]
        }
    },
    {
        id: 'premium-romantic-diary',
        name: 'Analog Scrapbook',
        category: 'couples',
        gridCount: 4,
        color: '#D2B48C',
        emoji: '📜',
        description: 'Kraft paper, polaroids & washi tape',
        premiumSvg: {
            url: '/frames/romantic_scrapbook.svg',
            slots: [
                { x: 50, y: 40, width: 500, height: 380, rotation: -2 },
                { x: 50, y: 480, width: 500, height: 380, rotation: 3 },
                { x: 50, y: 920, width: 500, height: 380, rotation: -1 },
                { x: 50, y: 1360, width: 500, height: 380, rotation: 2 },
            ]
        }
    },
    // --- ADDITIONAL MAXIMALIST FRAMES ---
    // CATEGORY 1: K-Pop
    {
        id: 'premium-kpop-concert',
        name: 'Concert Confetti',
        category: 'kpop',
        gridCount: 4,
        color: '#111827',
        emoji: '🎤',
        description: 'Glossy film strip with neon access passes',
        premiumSvg: {
            url: '/frames/kpop_concert.svg',
            slots: [
                { x: 50, y: 80, width: 500, height: 350 },
                { x: 50, y: 480, width: 500, height: 350 },
                { x: 50, y: 880, width: 500, height: 350 },
                { x: 50, y: 1280, width: 500, height: 350 },
            ]
        }
    },
    {
        id: 'premium-kpop-polco',
        name: 'Polco Candy',
        category: 'kpop',
        gridCount: 4,
        color: '#FBCFE8',
        emoji: '🧸',
        description: 'Rotated polaroids with 3D gummy bears',
        premiumSvg: {
            url: '/frames/kpop_polco.svg',
            slots: [
                { x: 60, y: 80, width: 480, height: 340, rotation: -6 },
                { x: 60, y: 480, width: 480, height: 340, rotation: 4 },
                { x: 60, y: 880, width: 480, height: 340, rotation: -3 },
                { x: 60, y: 1280, width: 480, height: 340, rotation: 5 },
            ]
        }
    },
    {
        id: 'premium-kpop-cyber',
        name: 'Cyber Y2K Idol',
        category: 'kpop',
        gridCount: 4,
        color: '#1F2937',
        emoji: '💿',
        description: 'Liquid metal ovals and carbon fiber',
        premiumSvg: {
            url: '/frames/kpop_cyber.svg',
            slots: [
                { x: 60, y: 90, width: 480, height: 340 },
                { x: 60, y: 490, width: 480, height: 340 },
                { x: 60, y: 890, width: 480, height: 340 },
                { x: 60, y: 1290, width: 480, height: 340 },
            ]
        }
    },
    {
        id: 'premium-kpop-fairy',
        name: 'Fairy Idol Stage',
        category: 'kpop',
        gridCount: 4,
        color: '#FED7AA',
        emoji: '✨',
        description: 'Crystal butterfly wings and pearls',
        premiumSvg: {
            url: '/frames/kpop_fairy.svg',
            slots: [
                { x: 120, y: 60, width: 360, height: 360 },
                { x: 120, y: 500, width: 360, height: 360 },
                { x: 120, y: 940, width: 360, height: 360 },
                { x: 120, y: 1380, width: 360, height: 360 },
            ]
        }
    },
    // CATEGORY 4: Nostalgic Cartoon
    {
        id: 'premium-cartoon-cloud',
        name: 'Cloud 9 Dream',
        category: 'cartoon',
        gridCount: 4,
        color: '#BAE6FD',
        emoji: '☁️',
        description: 'Fluffy 3D clouds and rubber rainbow',
        premiumSvg: {
            url: '/frames/cartoon_cloud.svg',
            slots: [
                { x: 60, y: 90, width: 480, height: 340 },
                { x: 60, y: 490, width: 480, height: 340 },
                { x: 60, y: 890, width: 480, height: 340 },
                { x: 60, y: 1290, width: 480, height: 340 },
            ]
        }
    },
    {
        id: 'premium-cartoon-doodle',
        name: 'Doodle Notebook',
        category: 'cartoon',
        gridCount: 4,
        color: '#F8FAFC',
        emoji: '📓',
        description: 'Spiral notebook with rough torn holes',
        premiumSvg: {
            url: '/frames/cartoon_doodle.svg',
            slots: [
                { x: 60, y: 80, width: 500, height: 350 },
                { x: 60, y: 470, width: 500, height: 350 },
                { x: 60, y: 860, width: 500, height: 350 },
                { x: 60, y: 1250, width: 500, height: 350 },
            ]
        }
    },
    {
        id: 'premium-cartoon-puff',
        name: 'Puff Flower Power',
        category: 'cartoon',
        gridCount: 4,
        color: '#84CC16',
        emoji: '🌼',
        description: 'EVA foam texture with puffy 3D daisies',
        premiumSvg: {
            url: '/frames/cartoon_puff.svg',
            slots: [
                { x: 100, y: 60, width: 400, height: 400 },
                { x: 100, y: 480, width: 400, height: 400 },
                { x: 100, y: 900, width: 400, height: 400 },
                { x: 100, y: 1320, width: 400, height: 400 },
            ]
        }
    },
    {
        id: 'premium-cartoon-comic',
        name: 'Retro Comic',
        category: 'cartoon',
        gridCount: 4,
        color: '#FEF3C7',
        emoji: '💥',
        description: 'Halftone dotted vintage comic panels',
        premiumSvg: {
            url: '/frames/cartoon_comic.svg',
            slots: [
                { x: 40, y: 40, width: 520, height: 380 },
                { x: 40, y: 410, width: 520, height: 440 },
                { x: 40, y: 880, width: 520, height: 400 },
                { x: 40, y: 1270, width: 520, height: 490 },
            ]
        }
    },
    // CATEGORY 5: Kawaii Cafe
    {
        id: 'premium-cafe-matcha',
        name: 'Matcha Melody',
        category: 'coquette',
        gridCount: 4,
        color: '#BBF7D0',
        emoji: '🍵',
        description: 'Matcha latte cups with 3D cookies',
        premiumSvg: {
            url: '/frames/cafe_matcha.svg',
            slots: [
                { x: 120, y: 100, width: 360, height: 360 },
                { x: 120, y: 500, width: 360, height: 360 },
                { x: 120, y: 900, width: 360, height: 360 },
                { x: 120, y: 1300, width: 360, height: 360 },
            ]
        }
    },
    {
        id: 'premium-cafe-jelly',
        name: 'Jelly Gummy',
        category: 'coquette',
        gridCount: 4,
        color: '#C084FC',
        emoji: '🍮',
        description: 'Translucent thick jelly abstract shapes',
        premiumSvg: {
            url: '/frames/cafe_jelly.svg',
            slots: [
                { x: 100, y: 100, width: 400, height: 300 },
                { x: 50, y: 500, width: 500, height: 300 },
                { x: 100, y: 900, width: 400, height: 300 },
                { x: 50, y: 1300, width: 500, height: 300 },
            ]
        }
    },
    {
        id: 'premium-cafe-choco',
        name: 'Chocolate Melt',
        category: 'coquette',
        gridCount: 4,
        color: '#78350F',
        emoji: '🍫',
        description: 'Melted ganache and 3D pretzels on grid',
        premiumSvg: {
            url: '/frames/cafe_choco.svg',
            slots: [
                { x: 40, y: 40, width: 520, height: 380 },
                { x: 40, y: 480, width: 520, height: 380 },
                { x: 40, y: 920, width: 520, height: 380 },
                { x: 40, y: 1360, width: 520, height: 380 },
            ]
        }
    },
    {
        id: 'premium-cafe-diner',
        name: 'Retro Diner',
        category: 'coquette',
        gridCount: 4,
        color: '#F43F5E',
        emoji: '🍔',
        description: 'Jukebox neon arches and checker floor',
        premiumSvg: {
            url: '/frames/cafe_diner.svg',
            slots: [
                { x: 50, y: 80, width: 500, height: 320 },
                { x: 50, y: 480, width: 500, height: 320 },
                { x: 50, y: 880, width: 500, height: 320 },
                { x: 50, y: 1280, width: 500, height: 320 },
            ]
        }
    },
    // CATEGORY 6: Romantic
    {
        id: 'premium-romantic-wax',
        name: 'Wax Seal Letter',
        category: 'couples',
        gridCount: 4,
        color: '#FEF08A',
        emoji: '💌',
        description: 'Gold foil and realistic 3D wax seals',
        premiumSvg: {
            url: '/frames/romantic_wax.svg',
            slots: [
                { x: 50, y: 50, width: 500, height: 380 },
                { x: 50, y: 480, width: 500, height: 380 },
                { x: 50, y: 910, width: 500, height: 380 },
                { x: 50, y: 1340, width: 500, height: 380 },
            ]
        }
    },
    {
        id: 'premium-romantic-star',
        name: 'Star-Crossed',
        category: 'couples',
        gridCount: 2,
        color: '#0F172A',
        emoji: '🌌',
        description: 'Galaxy background with glowing star slots',
        premiumSvg: {
            url: '/frames/romantic_star.svg',
            slots: [
                { x: 84, y: 234, width: 432, height: 408 },
                { x: 84, y: 1134, width: 432, height: 408 },
            ]
        }
    },
    {
        id: 'premium-romantic-film',
        name: 'Film Roll Story',
        category: 'couples',
        gridCount: 4,
        color: '#18181B',
        emoji: '🎞️',
        description: 'Authentic 35mm film borders and markers',
        premiumSvg: {
            url: '/frames/romantic_film.svg',
            slots: [
                { x: 50, y: 60, width: 500, height: 360 },
                { x: 50, y: 470, width: 500, height: 360 },
                { x: 50, y: 880, width: 500, height: 360 },
                { x: 50, y: 1290, width: 500, height: 360 },
            ]
        }
    },
    {
        id: 'premium-romantic-lock',
        name: 'Love Lock',
        category: 'couples',
        gridCount: 4,
        color: '#0F172A',
        emoji: '🔒',
        description: 'Bridge fence with rusty padlocks attached',
        premiumSvg: {
            url: '/frames/romantic_lock.svg',
            slots: [
                { x: 50, y: 50, width: 500, height: 380 },
                { x: 50, y: 480, width: 500, height: 380 },
                { x: 50, y: 910, width: 500, height: 380 },
                { x: 50, y: 1340, width: 500, height: 380 },
            ]
        }
    },
    // --- CUSTOM JPEG FRAMES ---
    {
        id: 'custom-pinkcute',
        name: 'Pink Cute Melody',
        category: 'coquette',
        gridCount: 1,
        color: '#FFB6C1',
        emoji: '🐰',
        description: 'My Melody kawaii pink frame',
        premiumBg: {
            url: '/frames/pinkcute.jpeg',
        originalWidth: 1080,
        originalHeight: 1440,
        slots: [
            { x: 90, y: 150, width: 900, height: 950 },
        ]
        }
    },
    {
        id: 'custom-pinkcute2',
        name: 'Floral Garden',
        category: 'coquette',
        gridCount: 1,
        color: '#F8C8DC',
        emoji: '🌸',
        description: 'Pink floral frame with flowers & rainbow',
        premiumBg: {
            url: '/frames/pinkcute2.jpeg',
            originalWidth: 1131,
            originalHeight: 1600,
            slots: [
                { x: 110, y: 70, width: 910, height: 1400 },
            ]
        }
    },
    {
        id: 'custom-colorfull',
        name: 'Teddy Bear Garden',
        category: 'cartoon',
        gridCount: 3,
        color: '#B5D8A8',
        emoji: '🧸',
        description: 'Cute teddy bear with 3 photo slots',
        premiumBg: {
            url: '/frames/colorfull.jpeg',
            originalWidth: 591,
            originalHeight: 1182,
            slots: [
                { x: 18, y: 22, width: 555, height: 300 },
                { x: 25, y: 420, width: 540, height: 330 },
                { x: 18, y: 840, width: 555, height: 310 },
            ]
        }
    },
    {
        id: 'custom-6slot',
        name: 'Colorful Doodle',
        category: 'cartoon',
        gridCount: 6,
        color: '#FFFFFF',
        emoji: '🌈',
        description: 'Fun doodle frame with 6 photo grid',
        premiumBg: {
            url: '/frames/6slot.jpeg',
        originalWidth: 1080,
        originalHeight: 1440,
        slots: [
            // Jarak antar foto (kiri-kanan dan atas-bawah) dipaskan di 60px
            // Kolom Kiri
            { x: 90, y: 120, width: 420, height: 330 },   // Kiri Atas
            { x: 90, y: 510, width: 420, height: 330 },   // Kiri Tengah
            { x: 90, y: 900, width: 420, height: 330 },   // Kiri Bawah
            // Kolom Kanan
            { x: 570, y: 120, width: 420, height: 330 },  // Kanan Atas
            { x: 570, y: 510, width: 420, height: 330 },  // Kanan Tengah
            { x: 570, y: 900, width: 420, height: 330 },  // Kanan Bawah
        ]
        }
    },
    {
        id: 'custom-5slot',
        name: 'Crayon Shin-chan',
        category: 'cartoon',
        gridCount: 5,
        color: '#87CEEB',
        emoji: '🖍️',
        description: 'Shin-chan strip + big frame (5 slots)',
        premiumBg: {
            url: '/frames/5slot.jpeg',
            originalWidth: 1027,
            originalHeight: 1369,
            slots: [
                { x: 60, y: 95, width: 265, height: 220 },
                { x: 60, y: 370, width: 265, height: 220 },
                { x: 60, y: 640, width: 265, height: 220 },
                { x: 60, y: 945, width: 265, height: 280 },
                { x: 430, y: 95, width: 530, height: 860 },
            ]
        }
    }
];

export function getFramesByCategory(category: FrameCategory): Frame[] {
    if (category === 'all') return FRAMES;
    return FRAMES.filter(f => f.category === category);
}

export function getFramesByGrid(frames: Frame[], gridCount: GridCount | null): Frame[] {
    if (!gridCount) return frames;
    return frames.filter(f => f.gridCount === gridCount);
}

export function getFrameById(id: string): Frame | undefined {
    return FRAMES.find(f => f.id === id);
}
