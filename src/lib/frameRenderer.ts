/**
 * Frame Overlay Renderer — draws decorative themed frames on Canvas
 * 
 * Each frame style has a unique draw function that renders:
 * - Background patterns (grids, polka dots, stripes)
 * - Decorative borders (cream, ribbons, hearts)
 * - Themed decorations (emojis, shapes, doodles)
 * - Photo slot masks (rounded rect, heart-shaped, etc.)
 * - Bottom text/branding
 */

export interface FrameSlot {
    x: number;
    y: number;
    w: number;
    h: number;
    rotation?: number; // Optional rotation in degrees for tilted photo slots
}

export type FrameTheme = 'kpop-pink' | 'kpop-purple' | 'vanilla-cream' | 'kawaii-cloud' |
    'cherry-blossom' | 'y2k-holo' | 'coquette-ribbon' | 'love-heart' | 'star-magic' |
    'bubble-pop' | 'retro-film' | 'pastel-grid' | 'default';

// Map frame IDs to their theme
export const FRAME_THEME_MAP: Record<string, FrameTheme> = {
    'kpop-1': 'kpop-purple',
    'kpop-2': 'kpop-pink',
    'kpop-3': 'kpop-purple',
    'kpop-4': 'kpop-pink',
    'kpop-5': 'kpop-pink',
    'cartoon-1': 'kawaii-cloud',
    'cartoon-2': 'cherry-blossom',
    'cartoon-3': 'bubble-pop',
    'cartoon-4': 'star-magic',
    'cartoon-5': 'kawaii-cloud',
    'y2k-1': 'y2k-holo',
    'y2k-2': 'y2k-holo',
    'y2k-3': 'y2k-holo',
    'y2k-4': 'retro-film',
    'y2k-5': 'y2k-holo',
    'coq-1': 'coquette-ribbon',
    'coq-2': 'coquette-ribbon',
    'coq-3': 'cherry-blossom',
    'coq-4': 'coquette-ribbon',
    'coq-5': 'coquette-ribbon',
    'couple-1': 'love-heart',
    'couple-2': 'cherry-blossom',
    'couple-3': 'love-heart',
    'couple-4': 'pastel-grid',
    'couple-5': 'love-heart',
};

// ── Helper drawing functions ──

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, spacing: number) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 0.8;
    for (let x = 0; x < w; x += spacing) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += spacing) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
}

function drawPolkaDots(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, radius: number, spacing: number) {
    ctx.fillStyle = color;
    for (let x = spacing; x < w; x += spacing) {
        for (let y = spacing; y < h; y += spacing) {
            const offset = (Math.floor(y / spacing) % 2 === 0) ? 0 : spacing / 2;
            ctx.beginPath();
            ctx.arc(x + offset, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string, fill = true) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    const s = size;
    ctx.moveTo(0, s * 0.3);
    ctx.bezierCurveTo(-s * 0.5, -s * 0.3, -s, s * 0.1, 0, s);
    ctx.bezierCurveTo(s, s * 0.1, s * 0.5, -s * 0.3, 0, s * 0.3);
    ctx.closePath();
    if (fill) {
        ctx.fillStyle = color;
        ctx.fill();
    } else {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.stroke();
    }
    ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string, points = 5) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
        const r = i % 2 === 0 ? size : size * 0.45;
        const angle = (i * Math.PI) / points - Math.PI / 2;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    // 4-point star sparkle
    ctx.moveTo(cx, cy - size);
    ctx.bezierCurveTo(cx + size * 0.15, cy - size * 0.15, cx + size * 0.15, cy - size * 0.15, cx + size, cy);
    ctx.bezierCurveTo(cx + size * 0.15, cy + size * 0.15, cx + size * 0.15, cy + size * 0.15, cx, cy + size);
    ctx.bezierCurveTo(cx - size * 0.15, cy + size * 0.15, cx - size * 0.15, cy + size * 0.15, cx - size, cy);
    ctx.bezierCurveTo(cx - size * 0.15, cy - size * 0.15, cx - size * 0.15, cy - size * 0.15, cx, cy - size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function drawRibbonBorder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    // Wavy border
    ctx.beginPath();
    const segments = 30;
    const amplitude = 4;
    // Top
    for (let i = 0; i <= segments; i++) {
        const px = x + (i / segments) * w;
        const py = y + Math.sin(i * 0.8) * amplitude;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    // Right
    for (let i = 0; i <= segments; i++) {
        const px = x + w + Math.sin(i * 0.8) * amplitude;
        const py = y + (i / segments) * h;
        ctx.lineTo(px, py);
    }
    // Bottom
    for (let i = segments; i >= 0; i--) {
        const px = x + (i / segments) * w;
        const py = y + h + Math.sin(i * 0.8) * amplitude;
        ctx.lineTo(px, py);
    }
    // Left
    for (let i = segments; i >= 0; i--) {
        const px = x + Math.sin(i * 0.8) * amplitude;
        const py = y + (i / segments) * h;
        ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
}

function drawCreamBorder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
    // Whipped cream blobs around border
    ctx.fillStyle = color;
    const blobSize = 14;
    const spacing = blobSize * 1.5;

    // Top edge
    for (let px = x; px < x + w; px += spacing) {
        ctx.beginPath();
        ctx.arc(px, y, blobSize, 0, Math.PI * 2);
        ctx.fill();
    }
    // Bottom edge
    for (let px = x; px < x + w; px += spacing) {
        ctx.beginPath();
        ctx.arc(px, y + h, blobSize, 0, Math.PI * 2);
        ctx.fill();
    }
    // Left edge
    for (let py = y; py < y + h; py += spacing) {
        ctx.beginPath();
        ctx.arc(x, py, blobSize, 0, Math.PI * 2);
        ctx.fill();
    }
    // Right edge
    for (let py = y; py < y + h; py += spacing) {
        ctx.beginPath();
        ctx.arc(x + w, py, blobSize, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawEmoji(ctx: CanvasRenderingContext2D, emoji: string, x: number, y: number, size: number, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.font = `${size}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 0, 0);
    ctx.restore();
}

function drawFrameLabel(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, fontFamily: string, size: number, color: string) {
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
}

// ── Photo slot drawing with decorative border ──

function drawPhotoSlot(
    ctx: CanvasRenderingContext2D,
    slot: FrameSlot,
    borderColor: string,
    borderWidth: number,
    borderRadius: number,
    bgColor = '#FFFFFF'
) {
    // Background
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(slot.x, slot.y, slot.w, slot.h, borderRadius);
    ctx.fill();

    // Border
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.beginPath();
    ctx.roundRect(slot.x, slot.y, slot.w, slot.h, borderRadius);
    ctx.stroke();
}

// ── Calculate photo slot positions ──

export function calculateSlots(
    canvasW: number,
    canvasH: number,
    gridCount: number,
    padding: number,
    gap: number,
    headerH: number,
    footerH: number
): FrameSlot[] {
    const cols = gridCount === 1 ? 1 : 2;
    const rows = Math.ceil(gridCount / cols);
    const areaW = canvasW - padding * 2;
    const areaH = canvasH - headerH - footerH - padding * 2;
    const cellW = (areaW - gap * (cols - 1)) / cols;
    const cellH = (areaH - gap * (rows - 1)) / rows;

    const slots: FrameSlot[] = [];
    for (let i = 0; i < gridCount; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        slots.push({
            x: padding + col * (cellW + gap),
            y: headerH + padding + row * (cellH + gap),
            w: cellW,
            h: cellH,
        });
    }
    return slots;
}

// ══════════════════════════════════════════
// THEME RENDERERS
// ══════════════════════════════════════════

function renderKPopPink(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Pink grid background
    ctx.fillStyle = '#FFB6D9';
    ctx.fillRect(0, 0, w, h);
    drawGrid(ctx, w, h, 'rgba(255,255,255,0.3)', 20);

    const slots = calculateSlots(w, h, gridCount, 24, 14, 10, 70);

    // Scatter hearts
    const heartPositions = [
        { x: 15, y: 30, s: 10 }, { x: w - 20, y: 50, s: 8 },
        { x: 30, y: h * 0.35, s: 12 }, { x: w - 35, y: h * 0.3, s: 7 },
        { x: 20, y: h * 0.65, s: 9 }, { x: w - 25, y: h * 0.7, s: 11 },
        { x: w / 2 - 30, y: 15, s: 6 }, { x: w / 2 + 40, y: h * 0.5, s: 8 },
    ];
    heartPositions.forEach(hp => {
        drawHeart(ctx, hp.x, hp.y, hp.s, Math.random() > 0.5 ? '#FF4A8D' : '#FFFFFF');
    });

    // Draw decorative emojis
    drawEmoji(ctx, '💕', w - 40, 20, 18);
    drawEmoji(ctx, '🎀', 20, h - 80, 16);
    drawEmoji(ctx, '✨', w - 30, h * 0.55, 14);
    drawEmoji(ctx, '💖', 15, h * 0.5, 16);

    // Photo slots with white bg and pink border
    slots.forEach(slot => {
        drawPhotoSlot(ctx, slot, '#FFFFFF', 4, 8, '#FFFFFF');
        // Inner shadow effect
        ctx.strokeStyle = 'rgba(255,75,141,0.15)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(slot.x + 3, slot.y + 3, slot.w - 6, slot.h - 6, 6);
        ctx.stroke();
    });

    // Bottom text area
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 80, h - 58, 160, 32, 16);
    ctx.fill();
    drawFrameLabel(ctx, `♡ ${frameName} ♡`, w / 2, h - 42, 'Caveat, cursive', 16, '#FF4A8D');

    // Date
    ctx.fillStyle = '#D04080';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

function renderKPopPurple(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Purple gradient background
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#7C3AED');
    gradient.addColorStop(0.5, '#A855F7');
    gradient.addColorStop(1, '#C084FC');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Star pattern
    drawGrid(ctx, w, h, 'rgba(255,255,255,0.08)', 25);

    const slots = calculateSlots(w, h, gridCount, 24, 14, 10, 70);

    // Scatter stars and sparkles
    const deco = [
        { x: 20, y: 25 }, { x: w - 30, y: 35 }, { x: 25, y: h * 0.4 },
        { x: w - 20, y: h * 0.6 }, { x: w / 2, y: 15 }, { x: 15, y: h * 0.75 },
    ];
    deco.forEach((d, i) => {
        if (i % 2 === 0) drawStar(ctx, d.x, d.y, 8, 'rgba(255,215,0,0.7)');
        else drawSparkle(ctx, d.x, d.y, 7, 'rgba(255,255,255,0.6)');
    });

    drawEmoji(ctx, '⭐', w - 35, 18, 16);
    drawEmoji(ctx, '🌟', 18, 18, 14);
    drawEmoji(ctx, '💜', w - 25, h * 0.45, 14);
    drawEmoji(ctx, '🎤', 15, h - 75, 16);

    // Photo slots with rounded white border
    slots.forEach(slot => {
        // Outer glow
        ctx.shadowColor = 'rgba(167, 139, 250, 0.5)';
        ctx.shadowBlur = 10;
        drawPhotoSlot(ctx, slot, '#FFFFFF', 3, 10, '#1a1a2e');
        ctx.shadowBlur = 0;
    });

    // Bottom badge
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 90, h - 60, 180, 36, 18);
    ctx.fill();
    drawFrameLabel(ctx, `✦ ${frameName} ✦`, w / 2, h - 42, 'Caveat, cursive', 16, '#FFD700');
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

function renderVanillaCream(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Dark background like the reference
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(0, 0, w, h);

    // Sprinkle confetti
    const sprinkleColors = ['#F9A8D4', '#93C5FD', '#86EFAC', '#FDE68A', '#C4B5FD', '#FBBF24'];
    for (let i = 0; i < 80; i++) {
        const sx = Math.random() * w;
        const sy = Math.random() * h;
        ctx.fillStyle = sprinkleColors[i % sprinkleColors.length] + '40';
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(Math.random() * Math.PI);
        ctx.fillRect(-1, -4, 2, 8);
        ctx.restore();
    }

    // Cream border
    drawCreamBorder(ctx, 10, 10, w - 20, h - 20, 'rgba(255,250,240,0.92)');

    const slots = calculateSlots(w, h, gridCount, 40, 16, 20, 70);

    // Photo slots (black cutouts with cream borders)
    slots.forEach(slot => {
        drawCreamBorder(ctx, slot.x - 5, slot.y - 5, slot.w + 10, slot.h + 10, 'rgba(255,250,240,0.85)');
        ctx.fillStyle = '#000000';
        ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
    });

    // Pastel doodle decorations
    drawEmoji(ctx, '💗', 50, h * 0.33, 14);
    drawEmoji(ctx, '💙', w - 55, h * 0.25, 12);
    drawEmoji(ctx, '🧡', 50, h * 0.66, 12);
    drawEmoji(ctx, '💜', w - 55, h * 0.55, 14);
    drawEmoji(ctx, '⭐', 45, h * 0.85, 10);
    drawEmoji(ctx, '🌈', w - 50, h * 0.8, 12);

    // Pastel outlined hearts
    drawHeart(ctx, w * 0.7, 30, 8, '#93C5FD', false);
    drawHeart(ctx, 45, h * 0.48, 7, '#F9A8D4', false);

    // Bottom badge — Vanilla Creamy pill
    ctx.fillStyle = '#B8D0F0';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 30, 70, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFrameLabel(ctx, frameName, w / 2, h - 30, 'Caveat, cursive', 14, '#4A3060');

    return slots;
}

function renderKawaiiCloud(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Soft sky blue gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#DBEAFE');
    gradient.addColorStop(0.5, '#EFF6FF');
    gradient.addColorStop(1, '#F0F9FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Floating clouds
    const drawCloud = (cx: number, cy: number, scale: number) => {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(cx, cy, 15 * scale, 0, Math.PI * 2);
        ctx.arc(cx + 12 * scale, cy - 5 * scale, 12 * scale, 0, Math.PI * 2);
        ctx.arc(cx + 24 * scale, cy, 14 * scale, 0, Math.PI * 2);
        ctx.arc(cx + 12 * scale, cy + 3 * scale, 13 * scale, 0, Math.PI * 2);
        ctx.fill();
    };

    drawCloud(30, 30, 0.8);
    drawCloud(w - 60, 25, 0.7);
    drawCloud(w / 2, 20, 0.6);
    drawCloud(20, h * 0.45, 0.5);
    drawCloud(w - 40, h * 0.6, 0.6);

    const slots = calculateSlots(w, h, gridCount, 22, 12, 10, 65);

    // Photo slots with cloud-white borders
    slots.forEach(slot => {
        ctx.shadowColor = 'rgba(147, 197, 253, 0.3)';
        ctx.shadowBlur = 8;
        drawPhotoSlot(ctx, slot, '#93C5FD', 3, 12, '#FFFFFF');
        ctx.shadowBlur = 0;
    });

    // Rainbow
    drawEmoji(ctx, '🌈', w - 35, h * 0.35, 16);
    drawEmoji(ctx, '☁️', 15, h * 0.7, 14);
    drawEmoji(ctx, '⭐', w - 25, h * 0.75, 12);
    drawEmoji(ctx, '🌸', 20, 20, 14);

    // Bottom
    drawFrameLabel(ctx, `☁️ ${frameName} ☁️`, w / 2, h - 35, 'Caveat, cursive', 16, '#60A5FA');
    ctx.fillStyle = '#93C5FD';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

function renderCherryBlossom(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Soft pink gradient
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#FFF0F5');
    gradient.addColorStop(0.5, '#FFE4E8');
    gradient.addColorStop(1, '#FFF5F7');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Cherry blossom scatter
    const petalPositions = [
        { x: 20, y: 25, s: 16, r: 0.2 }, { x: w - 30, y: 40, s: 14, r: -0.3 },
        { x: w / 2 + 20, y: 15, s: 12, r: 0.5 }, { x: 15, y: h * 0.4, s: 13, r: -0.1 },
        { x: w - 25, y: h * 0.55, s: 15, r: 0.4 }, { x: 25, y: h * 0.75, s: 11, r: -0.2 },
        { x: w - 20, y: h * 0.8, s: 14, r: 0.3 }, { x: w / 2 - 15, y: h * 0.3, s: 10, r: -0.4 },
    ];
    petalPositions.forEach(p => drawEmoji(ctx, '🌸', p.x, p.y, p.s, p.r));

    const slots = calculateSlots(w, h, gridCount, 22, 12, 10, 65);

    // Photo slots with pastel pink border
    slots.forEach(slot => {
        drawPhotoSlot(ctx, slot, '#FDA4AF', 3, 10, '#FFFFFF');
    });

    // Decorative
    drawEmoji(ctx, '🌺', 18, h * 0.55, 14);
    drawEmoji(ctx, '💮', w - 28, 25, 12);
    drawHeart(ctx, w - 18, h * 0.4, 6, '#FDA4AF');
    drawHeart(ctx, 18, h * 0.65, 5, '#F9A8D4');

    // Bottom
    drawFrameLabel(ctx, `🌸 ${frameName} 🌸`, w / 2, h - 35, 'Caveat, cursive', 15, '#E11D48');
    ctx.fillStyle = '#F9A8D4';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

function renderStarMagic(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Golden-yellow gradient
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#FEF3C7');
    gradient.addColorStop(0.5, '#FFFBEB');
    gradient.addColorStop(1, '#FEF9C3');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Stars everywhere
    const starPositions = [
        { x: 20, y: 25, s: 10, c: '#FBBF24' }, { x: w - 25, y: 20, s: 12, c: '#F59E0B' },
        { x: 30, y: h * 0.35, s: 8, c: '#FCD34D' }, { x: w - 30, y: h * 0.5, s: 11, c: '#FBBF24' },
        { x: 18, y: h * 0.7, s: 9, c: '#F59E0B' }, { x: w - 20, y: h * 0.75, s: 7, c: '#FCD34D' },
    ];
    starPositions.forEach(sp => drawStar(ctx, sp.x, sp.y, sp.s, sp.c));

    drawEmoji(ctx, '⭐', w / 2, 15, 16);
    drawEmoji(ctx, '🌟', 15, 15, 14);
    drawEmoji(ctx, '✨', w - 20, h * 0.4, 12);
    drawEmoji(ctx, '🪄', 20, h * 0.85, 14);

    const slots = calculateSlots(w, h, gridCount, 22, 12, 10, 65);

    slots.forEach(slot => {
        ctx.shadowColor = 'rgba(251, 191, 36, 0.3)';
        ctx.shadowBlur = 6;
        drawPhotoSlot(ctx, slot, '#F59E0B', 3, 10, '#FFFFFF');
        ctx.shadowBlur = 0;
    });

    drawFrameLabel(ctx, `⭐ ${frameName} ⭐`, w / 2, h - 35, 'Caveat, cursive', 16, '#D97706');
    ctx.fillStyle = '#F59E0B';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

function renderY2KHolo(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Holographic gradient
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#818CF8');
    gradient.addColorStop(0.25, '#C084FC');
    gradient.addColorStop(0.5, '#F472B6');
    gradient.addColorStop(0.75, '#67E8F9');
    gradient.addColorStop(1, '#818CF8');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Chrome grid
    drawGrid(ctx, w, h, 'rgba(255,255,255,0.12)', 18);

    // Butterflies and Y2K elements
    drawEmoji(ctx, '🦋', 20, 22, 16);
    drawEmoji(ctx, '💿', w - 30, 18, 14);
    drawEmoji(ctx, '🦋', w - 25, h * 0.45, 12);
    drawEmoji(ctx, '💎', 18, h * 0.5, 14);
    drawEmoji(ctx, '👑', w / 2, 12, 14);
    drawEmoji(ctx, '🌈', 20, h * 0.8, 12);

    const slots = calculateSlots(w, h, gridCount, 22, 14, 10, 65);

    slots.forEach(slot => {
        ctx.shadowColor = 'rgba(192, 132, 252, 0.4)';
        ctx.shadowBlur = 8;
        drawPhotoSlot(ctx, slot, 'rgba(255,255,255,0.8)', 3, 8, '#0a0a1a');
        ctx.shadowBlur = 0;
    });

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 80, h - 58, 160, 32, 16);
    ctx.fill();
    drawFrameLabel(ctx, `✦ ${frameName} ✦`, w / 2, h - 42, 'Caveat, cursive', 15, '#FFFFFF');
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

function renderCoquetteRibbon(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Soft pink-white background
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#FFF0F5');
    gradient.addColorStop(0.5, '#FFFFFF');
    gradient.addColorStop(1, '#FFF5F7');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Subtle polka dots
    drawPolkaDots(ctx, w, h, 'rgba(255,182,193,0.15)', 3, 20);

    // Ribbon border
    drawRibbonBorder(ctx, 8, 8, w - 16, h - 16, '#FFB6C1');

    // Inner dotted border
    ctx.strokeStyle = 'rgba(255,182,193,0.4)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.setLineDash([]);

    // Ribbon bows
    drawEmoji(ctx, '🎀', w / 2, 12, 18);
    drawEmoji(ctx, '🎀', 15, h * 0.3, 12, -0.2);
    drawEmoji(ctx, '🎀', w - 20, h * 0.6, 12, 0.2);

    // Pearl decorations
    drawEmoji(ctx, '🤍', 22, h * 0.55, 10);
    drawEmoji(ctx, '🤍', w - 22, h * 0.35, 10);
    drawEmoji(ctx, '💕', 20, h * 0.8, 10);
    drawEmoji(ctx, '📿', w - 22, h * 0.8, 10);

    const slots = calculateSlots(w, h, gridCount, 26, 12, 15, 65);

    slots.forEach(slot => {
        drawPhotoSlot(ctx, slot, '#FFB6C1', 2.5, 8, '#FFFFFF');
    });

    drawFrameLabel(ctx, `🎀 ${frameName} 🎀`, w / 2, h - 35, 'Caveat, cursive', 15, '#E11D48');
    ctx.fillStyle = '#FFB6C1';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

function renderLoveHeart(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Warm red-pink
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#FFF1F2');
    gradient.addColorStop(0.5, '#FFE4E6');
    gradient.addColorStop(1, '#FFF1F2');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Grid pattern
    drawGrid(ctx, w, h, 'rgba(251,113,133,0.08)', 22);

    // Hearts everywhere!
    const heartDeco = [
        { x: 18, y: 25, s: 10, c: '#FB7185' }, { x: w - 22, y: 35, s: 8, c: '#FDA4AF' },
        { x: 25, y: h * 0.35, s: 7, c: '#F472B6' }, { x: w - 18, y: h * 0.5, s: 9, c: '#FB7185' },
        { x: 15, y: h * 0.65, s: 6, c: '#FDA4AF' }, { x: w - 25, y: h * 0.75, s: 8, c: '#F472B6' },
        { x: w / 2 + 30, y: 20, s: 5, c: '#FB7185' }, { x: w / 2 - 25, y: h * 0.85, s: 7, c: '#FDA4AF' },
    ];
    heartDeco.forEach(h => drawHeart(ctx, h.x, h.y, h.s, h.c));

    // Some outlined hearts
    drawHeart(ctx, w - 30, 18, 8, '#FB7185', false);
    drawHeart(ctx, 20, h * 0.8, 7, '#FDA4AF', false);

    drawEmoji(ctx, '💕', w / 2, 12, 16);
    drawEmoji(ctx, '💗', 15, h * 0.5, 14);
    drawEmoji(ctx, '💘', w - 22, h * 0.4, 12);

    const slots = calculateSlots(w, h, gridCount, 24, 12, 10, 65);

    slots.forEach(slot => {
        drawPhotoSlot(ctx, slot, '#FB7185', 3, 10, '#FFFFFF');
    });

    drawFrameLabel(ctx, `♡ ${frameName} ♡`, w / 2, h - 35, 'Caveat, cursive', 16, '#E11D48');
    ctx.fillStyle = '#FB7185';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

function renderBubblePop(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Light purple gradient
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#F3E8FF');
    gradient.addColorStop(0.5, '#EDE9FE');
    gradient.addColorStop(1, '#F5F3FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Bubbles
    const bubbleColors = ['rgba(167,139,250,0.15)', 'rgba(196,181,253,0.2)', 'rgba(244,114,182,0.1)', 'rgba(147,197,253,0.15)'];
    for (let i = 0; i < 25; i++) {
        const bx = Math.random() * w;
        const by = Math.random() * h;
        const br = 5 + Math.random() * 15;
        ctx.fillStyle = bubbleColors[i % bubbleColors.length];
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        // Shine
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.arc(bx - br * 0.25, by - br * 0.25, br * 0.2, 0, Math.PI * 2);
        ctx.fill();
    }

    drawEmoji(ctx, '🫧', 20, 20, 16);
    drawEmoji(ctx, '🫧', w - 30, h * 0.4, 14);
    drawEmoji(ctx, '🫧', 25, h * 0.7, 12);
    drawEmoji(ctx, '💜', w - 22, 20, 12);

    const slots = calculateSlots(w, h, gridCount, 22, 12, 10, 65);

    slots.forEach(slot => {
        ctx.shadowColor = 'rgba(167, 139, 250, 0.2)';
        ctx.shadowBlur = 6;
        drawPhotoSlot(ctx, slot, '#A78BFA', 2.5, 12, '#FFFFFF');
        ctx.shadowBlur = 0;
    });

    drawFrameLabel(ctx, `🫧 ${frameName} 🫧`, w / 2, h - 35, 'Caveat, cursive', 15, '#7C3AED');
    ctx.fillStyle = '#A78BFA';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

function renderRetroFilm(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Film strip look — dark with gold accents
    ctx.fillStyle = '#1c1c1c';
    ctx.fillRect(0, 0, w, h);

    // Film perforations
    const perfSize = 8;
    const perfGap = 18;
    ctx.fillStyle = '#333';
    for (let y = 10; y < h; y += perfGap) {
        ctx.beginPath();
        ctx.roundRect(3, y, perfSize, perfSize, 2);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(w - perfSize - 3, y, perfSize, perfSize, 2);
        ctx.fill();
    }

    // Gold border inner
    ctx.strokeStyle = '#D4A853';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(14, 5, w - 28, h - 10);

    drawEmoji(ctx, '📸', 18, 15, 12);
    drawEmoji(ctx, '🎬', w - 20, 15, 12);
    drawEmoji(ctx, '🎞️', 18, h - 25, 12);

    const slots = calculateSlots(w, h, gridCount, 22, 12, 10, 50);

    slots.forEach(slot => {
        drawPhotoSlot(ctx, slot, '#D4A853', 2, 4, '#0a0a0a');
    });

    drawFrameLabel(ctx, frameName, w / 2, h - 22, 'Caveat, cursive', 14, '#D4A853');

    return slots;
}

function renderPastelGrid(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string) {
    // Pastel yellow-green background
    ctx.fillStyle = '#FEFCE8';
    ctx.fillRect(0, 0, w, h);
    drawGrid(ctx, w, h, 'rgba(132,204,22,0.1)', 20);

    // Decorations
    drawEmoji(ctx, '🧁', 20, 20, 16);
    drawEmoji(ctx, '🍰', w - 28, 25, 14);
    drawEmoji(ctx, '🍓', 22, h * 0.5, 14);
    drawEmoji(ctx, '🍡', w - 25, h * 0.45, 12);
    drawEmoji(ctx, '🍪', 18, h * 0.8, 12);
    drawEmoji(ctx, '🍬', w - 22, h * 0.75, 14);
    drawEmoji(ctx, '🧋', w / 2, 15, 14);

    const slots = calculateSlots(w, h, gridCount, 22, 12, 10, 65);

    slots.forEach(slot => {
        drawPhotoSlot(ctx, slot, '#FCD34D', 3, 10, '#FFFFFF');
    });

    drawFrameLabel(ctx, `🧁 ${frameName} 🧁`, w / 2, h - 35, 'Caveat, cursive', 15, '#CA8A04');
    ctx.fillStyle = '#FBBF24';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

function renderDefault(ctx: CanvasRenderingContext2D, w: number, h: number, gridCount: number, frameName: string, frameColor: string) {
    // Fallback: gradient + simple border
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, frameColor + '33');
    gradient.addColorStop(0.5, '#FFFFFF');
    gradient.addColorStop(1, frameColor + '22');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.roundRect(4, 4, w - 8, h - 8, 16);
    ctx.stroke();

    ctx.strokeStyle = frameColor + '66';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 3]);
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.setLineDash([]);

    const slots = calculateSlots(w, h, gridCount, 24, 14, 10, 65);

    slots.forEach(slot => {
        drawPhotoSlot(ctx, slot, frameColor + '66', 2, 10, '#F8F8F8');
    });

    drawFrameLabel(ctx, `${frameName} ✨`, w / 2, h - 35, 'Caveat, cursive', 16, frameColor);
    ctx.fillStyle = '#B8A0B5';
    ctx.font = '300 9px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }), w / 2, h - 15);

    return slots;
}

// ══════════════════════════════════════════
// MAIN EXPORT — render a themed frame
// ══════════════════════════════════════════

// Base design width — all theme renderers were designed for this width.
// When canvas is larger, we scale the entire context proportionally.
const BASE_DESIGN_WIDTH = 400;

/**
 * Render a complete themed frame onto a canvas and return photo slot positions.
 * Does NOT draw photos — caller is responsible for drawing images into slots.
 *
 * Automatically scales all decorations proportionally when the canvas is larger
 * than the base design size, so frames look identical at any resolution.
 */
export async function renderThemedFrame(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    frameId: string,
    gridCount: number,
    frameName: string,
    frameColor: string,
    premiumSvgUrl?: string
): Promise<FrameSlot[]> {
    const theme = FRAME_THEME_MAP[frameId] || 'default';

    // Premium SVGs are 600x1800 native ratio (1:3).
    // The canvas is mapped via `w` and `h`. We just draw the SVG covering the canvas.
    if (premiumSvgUrl) {
        return new Promise((resolve) => {
            // Find the slot definition from FRAMES
            let premiumSlots: FrameSlot[] = [];
            // We have to import frames.ts here or assume the caller passed the slots.
            // Since we don't have the slots here directly, let's just resolve with empty slots 
            // BUT wait, Editor relies on this returning slots! 
            // Let's dynamically import frames here to get the slots
            import('./frames').then(framesModule => {
                const frameDef = framesModule.getFrameById(frameId);
                if (frameDef && frameDef.premiumSvg) {
                    const scaleX = w / 600;
                    const scaleY = h / 1800;
                    premiumSlots = frameDef.premiumSvg.slots.map(s => ({
                        x: s.x * scaleX,
                        y: s.y * scaleY,
                        w: s.width * scaleX,
                        h: s.height * scaleY,
                        rotation: s.rotation
                    }));
                }

                const img = new Image();
                img.src = premiumSvgUrl;
                img.onload = () => {
                    // WE DO NOT DRAW THE SVG HERE!
                    // Premium SVGs have transparent holes. If we draw the SVG first,
                    // the photos will be drawn on top of the SVG, covering the frame!
                    // Instead, we just clear the canvas and return the slots.
                    // The caller (Editor / FramePreview) is responsible for drawing the SVG 
                    // AFTER drawing the photos.
                    resolve(premiumSlots);
                };
                img.onerror = () => {
                    console.error("Failed to load SVG:", premiumSvgUrl);
                    resolve(premiumSlots);
                }
            });
        });
    }

    // Calculate scale factor based on canvas width vs base design width
    const scale = w / BASE_DESIGN_WIDTH;

    // If scale is close to 1, don't bother with transform
    if (Math.abs(scale - 1) < 0.05) {
        return renderTheme(ctx, w, h, theme, gridCount, frameName, frameColor);
    }

    // Scale the context so themes render at base proportions
    ctx.save();
    ctx.scale(scale, scale);

    // Render at base ("virtual") size
    const virtualW = w / scale;
    const virtualH = h / scale;
    const virtualSlots = renderTheme(ctx, virtualW, virtualH, theme, gridCount, frameName, frameColor);

    ctx.restore();

    // Map slot coordinates back to real canvas pixels
    return virtualSlots.map(slot => ({
        x: slot.x * scale,
        y: slot.y * scale,
        w: slot.w * scale,
        h: slot.h * scale,
    }));
}

function renderTheme(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    theme: FrameTheme,
    gridCount: number,
    frameName: string,
    frameColor: string
): FrameSlot[] {
    switch (theme) {
        case 'kpop-pink': return renderKPopPink(ctx, w, h, gridCount, frameName);
        case 'kpop-purple': return renderKPopPurple(ctx, w, h, gridCount, frameName);
        case 'vanilla-cream': return renderVanillaCream(ctx, w, h, gridCount, frameName);
        case 'kawaii-cloud': return renderKawaiiCloud(ctx, w, h, gridCount, frameName);
        case 'cherry-blossom': return renderCherryBlossom(ctx, w, h, gridCount, frameName);
        case 'star-magic': return renderStarMagic(ctx, w, h, gridCount, frameName);
        case 'y2k-holo': return renderY2KHolo(ctx, w, h, gridCount, frameName);
        case 'coquette-ribbon': return renderCoquetteRibbon(ctx, w, h, gridCount, frameName);
        case 'love-heart': return renderLoveHeart(ctx, w, h, gridCount, frameName);
        case 'bubble-pop': return renderBubblePop(ctx, w, h, gridCount, frameName);
        case 'retro-film': return renderRetroFilm(ctx, w, h, gridCount, frameName);
        case 'pastel-grid': return renderPastelGrid(ctx, w, h, gridCount, frameName);
        default: return renderDefault(ctx, w, h, gridCount, frameName, frameColor);
    }
}

