import { FaceLandmarker, FilesetResolver, NormalizedLandmark } from '@mediapipe/tasks-vision';

/**
 * AR Face Filter System using MediaPipe Tasks Vision (FaceLandmarker)
 * 
 * Provides robust real-time face tracking (478 landmarks), head rotation calculation,
 * and overlay systems for emoji and PNG stickers.
 */

// Key landmark indices from MediaPipe FaceMesh (478 landmarks)
export const LANDMARKS = {
    nose: 1,
    leftEye: 33,        // Left eye inner corner
    rightEye: 263,      // Right eye inner corner
    leftEyeOuter: 130,
    rightEyeOuter: 359,
    leftCheek: 50,
    rightCheek: 280,
    forehead: 10,
    chin: 152,
    leftMouth: 61,
    rightMouth: 291,
    topMouth: 13,
    bottomMouth: 14,
    leftEyebrowOuter: 70,
    rightEyebrowOuter: 300,
    leftEyebrowInner: 107,
    rightEyebrowInner: 336,
    faceLeftEdge: 234,  // Leftmost point of face
    faceRightEdge: 454, // Rightmost point of face
};

export interface FaceFilter {
    id: string;
    name: string;
    emoji: string;
    description: string;
    // Main draw function. Receives normalized landmarks [0..1] array.
    draw: (ctx: CanvasRenderingContext2D, landmarks: NormalizedLandmark[], w: number, h: number) => void;
}

// ── Image Cache for PNG Stickers ──
const imageCache: Map<string, HTMLImageElement> = new Map();

function getCachedImage(url: string): HTMLImageElement | null {
    if (imageCache.has(url)) return imageCache.get(url)!;

    const img = new Image();
    img.src = url;
    // We store it immediately; it might not be fully loaded on first render, 
    // but the canvas will just skip drawing it until it fires onload.
    imageCache.set(url, img);
    return img;
}

// ── Math & Drawing Helpers ──

/**
 * Calculate head rotation (roll) in radians based on the angle between eyes.
 */
function getHeadRotation(leftEye: NormalizedLandmark, rightEye: NormalizedLandmark): number {
    const dx = rightEye.x - leftEye.x;
    const dy = rightEye.y - leftEye.y;
    return Math.atan2(dy, dx);
}

function drawEmoji(
    ctx: CanvasRenderingContext2D,
    emoji: string,
    x: number,
    y: number,
    size: number,
    rotation = 0
) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.font = `${size}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 0, 0);
    ctx.restore();
}

/**
 * Draw a PNG sticker anchored to a specific point, matching head rotation.
 */
function drawSticker(
    ctx: CanvasRenderingContext2D,
    imgUrl: string,
    x: number,
    y: number,
    targetWidth: number,    // Target width in pixels
    rotation: number,       // Radians
    yOffsetRatio = 0,       // Shift up/down relative to targetWidth
    opacity = 1.0,
    blendMode: GlobalCompositeOperation = 'source-over'
) {
    const img = getCachedImage(imgUrl);
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const scale = targetWidth / img.naturalWidth;
    const targetHeight = img.naturalHeight * scale;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = blendMode;
    ctx.translate(x, y);
    ctx.rotate(rotation);
    // Draw centered on anchor point, accounting for requested offset
    ctx.drawImage(
        img,
        -targetWidth / 2,
        (-targetHeight / 2) + (targetWidth * yOffsetRatio),
        targetWidth,
        targetHeight
    );
    ctx.restore();
}

// ═════════════════════════════════════════════
// 🔥 PNG STICKER FILTERS
// ═════════════════════════════════════════════

const bunnyEarsStickerFilter: FaceFilter = {
    id: 'bunny-ears-png',
    name: 'Bunny Ears (PNG)',
    emoji: '🐰',
    description: 'Realistic pink bunny ears',
    draw: (ctx, landmarks, w, h) => {
        const forehead = landmarks[LANDMARKS.forehead];
        const leftEye = landmarks[LANDMARKS.leftEye];
        const rightEye = landmarks[LANDMARKS.rightEye];
        const faceLeft = landmarks[LANDMARKS.faceLeftEdge];
        const faceRight = landmarks[LANDMARKS.faceRightEdge];

        if (!forehead || !leftEye || !rightEye || !faceLeft || !faceRight) return;

        // Dynamic scale width based on full face width
        const faceWidthPx = Math.abs(faceRight.x - faceLeft.x) * w;
        // Head tilt
        const rotation = getHeadRotation(leftEye, rightEye);

        // Target width is slightly wider than face
        const stickerWidth = faceWidthPx * 1.5;

        // Anchor slightly above forehead. Offset ratio -0.3 shifts the ears up relative to anchor.
        drawSticker(
            ctx,
            '/stickers/bunny_ears.svg', // Loaded the vivid SVG
            forehead.x * w,
            forehead.y * h - (faceWidthPx * 0.1),
            stickerWidth,
            rotation,
            -0.2
        );
    }
};

const blushStickerFilter: FaceFilter = {
    id: 'blush-png',
    name: 'Anime Blush',
    emoji: '😳',
    description: 'Kawaii anime style cheek blush',
    draw: (ctx, landmarks, w, h) => {
        const leftCheek = landmarks[LANDMARKS.leftCheek];
        const rightCheek = landmarks[LANDMARKS.rightCheek];
        const leftEye = landmarks[LANDMARKS.leftEye];
        const rightEye = landmarks[LANDMARKS.rightEye];

        if (!leftCheek || !rightCheek || !leftEye || !rightEye) return;

        const eyeDistPx = Math.abs(rightEye.x - leftEye.x) * w;
        const rotation = getHeadRotation(leftEye, rightEye);
        const blushWidth = eyeDistPx * 0.8;

        // Draw Left Blush
        drawSticker(
            ctx,
            '/stickers/blush.svg', // Loaded the vivid SVG
            leftCheek.x * w,
            leftCheek.y * h,
            blushWidth,
            rotation,
            0,
            0.85, // opacity
            'multiply' // blend mode for natural makeup look
        );

        // Draw Right Blush
        drawSticker(
            ctx,
            '/stickers/blush.svg',
            rightCheek.x * w,
            rightCheek.y * h,
            blushWidth,
            rotation,
            0,
            0.85,
            'multiply'
        );
    }
};

// ═════════════════════════════════════════════
// 🎀 CATEGORY B: THE COQUETTE (Aksesoris)
// ═════════════════════════════════════════════

const twinRibbonsFilter: FaceFilter = {
    id: 'twin-ribbons',
    name: 'Ribbon Twin Tails',
    emoji: '🎀',
    description: 'Cute pink ribbons on the side of head',
    draw: (ctx, landmarks, w, h) => {
        const leftTemple = landmarks[162];
        const rightTemple = landmarks[389];

        if (!leftTemple || !rightTemple) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;
        const rotation = getHeadRotation(landmarks[133], landmarks[362]);
        const ribbonSize = faceWidth * 0.4;

        // Emoji offsets to adjust pivot
        drawEmoji(ctx, '🎀', leftTemple.x * w - faceWidth * 0.1, leftTemple.y * h - faceWidth * 0.1, ribbonSize, rotation - 0.2);
        drawEmoji(ctx, '🎀', rightTemple.x * w + faceWidth * 0.1, rightTemple.y * h - faceWidth * 0.1, ribbonSize, rotation + 0.2);
    }
};

const strawberryCheeksFilter: FaceFilter = {
    id: 'strawberry-cheeks',
    name: 'Strawberry Cheeks',
    emoji: '🍓',
    description: 'Tiny cottagecore strawberry stickers',
    draw: (ctx, landmarks, w, h) => {
        const leftCheek = landmarks[205];
        const rightCheek = landmarks[425];

        if (!leftCheek || !rightCheek) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;
        const rotation = getHeadRotation(landmarks[133], landmarks[362]);
        const size = faceWidth * 0.12;

        const lx = leftCheek.x * w;
        const ly = leftCheek.y * h;
        const rx = rightCheek.x * w;
        const ry = rightCheek.y * h;

        drawEmoji(ctx, '🍓', lx - size, ly - size * 0.5, size, rotation - 0.3);
        drawEmoji(ctx, '🍓', lx + size * 0.2, ly + size * 0.5, size * 0.8, rotation + 0.2);

        drawEmoji(ctx, '🍓', rx + size, ry - size * 0.5, size, rotation + 0.3);
        drawEmoji(ctx, '🍓', rx - size * 0.2, ry + size * 0.5, size * 0.8, rotation - 0.2);
    }
};

const glitterTearsFilter: FaceFilter = {
    id: 'glitter-tears',
    name: 'Angelic Tears',
    emoji: '💧',
    description: 'Glittery cyring makeup effect',
    draw: (ctx, landmarks, w, h) => {
        const leftOuter = landmarks[130];
        const rightOuter = landmarks[359];

        if (!leftOuter || !rightOuter) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;
        const time = Date.now() / 1000;

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';

        const drawTearTrail = (start: NormalizedLandmark, isRight: boolean) => {
            for (let i = 0; i < 5; i++) {
                const dropY = (start.y * h) + (i * faceWidth * 0.08) + ((time * 50 + i * 20) % 20);
                const dropX = (start.x * w) + (isRight ? faceWidth * 0.02 : -faceWidth * 0.02) * (i * 0.5);

                const size = faceWidth * 0.015 * Math.max(0.2, Math.sin(time * 3 + i));

                ctx.beginPath();
                ctx.arc(dropX, dropY, size, 0, Math.PI * 2);
                ctx.fill();

                // Add tiny sparkle
                if (i % 2 === 0) {
                    drawEmoji(ctx, '✨', dropX + size * 2, dropY, size * 5, time + i);
                }
            }
        };

        drawTearTrail(leftOuter, false);
        drawTearTrail(rightOuter, true);

        ctx.restore();
    }
};

const bandaidHeartFilter: FaceFilter = {
    id: 'bandaid-heart',
    name: 'Band-Aid Heart',
    emoji: '🩹',
    description: 'Cute nose band-aid with a heart',
    draw: (ctx, landmarks, w, h) => {
        const noseBridge = landmarks[197];
        const rotation = getHeadRotation(landmarks[133], landmarks[362]);
        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;

        if (!noseBridge) return;

        // Use emoji as placeholder for the bandaid asset
        drawEmoji(ctx, '🩹', noseBridge.x * w, noseBridge.y * h, faceWidth * 0.4, rotation + Math.PI / 4);
        drawEmoji(ctx, '💖', noseBridge.x * w, noseBridge.y * h, faceWidth * 0.15, rotation);
    }
};

const laceVeilFilter: FaceFilter = {
    id: 'lace-veil',
    name: 'Lace & Pearls',
    emoji: '⚪',
    description: 'Gothic-coquette lace trim and eye pearls',
    draw: (ctx, landmarks, w, h) => {
        const forehead = landmarks[10];
        const leftOuter = landmarks[130];
        const rightOuter = landmarks[359];

        if (!forehead || !leftOuter || !rightOuter) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;
        const rotation = getHeadRotation(landmarks[133], landmarks[362]);

        ctx.save();

        // Draw Lace (Simulated using connected arcs)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = faceWidth * 0.02;
        ctx.lineCap = 'round';

        const laceWidth = faceWidth * 0.8;
        const segments = 8;
        const startX = forehead.x * w - laceWidth / 2 * Math.cos(rotation);
        const startY = forehead.y * h - laceWidth / 2 * Math.sin(rotation);

        ctx.beginPath();
        for (let i = 0; i < segments; i++) {
            const px = startX + (laceWidth * (i / segments)) * Math.cos(rotation);
            const py = startY + (laceWidth * (i / segments)) * Math.sin(rotation);
            ctx.arc(px, py, faceWidth * 0.05, rotation, rotation + Math.PI);
        }
        ctx.stroke();

        // Eye Pearls
        drawEmoji(ctx, '⚪', leftOuter.x * w - faceWidth * 0.05, leftOuter.y * h, faceWidth * 0.06, 0);
        drawEmoji(ctx, '⚪', rightOuter.x * w + faceWidth * 0.05, rightOuter.y * h, faceWidth * 0.06, 0);

        ctx.restore();
    }
};

// ═════════════════════════════════════════════
// 🦋 CATEGORY C: MODERN Y2K & POP
// ═════════════════════════════════════════════

const holoButterflyFilter: FaceFilter = {
    id: 'holo-butterfly',
    name: 'Holo Butterfly',
    emoji: '🦋',
    description: 'Y2K holographic butterfly clips',
    draw: (ctx, landmarks, w, h) => {
        const leftHair = landmarks[103]; // Left high forehead
        const rightHair = landmarks[332]; // Right high forehead

        if (!leftHair || !rightHair) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;
        const rotation = getHeadRotation(landmarks[133], landmarks[362]);
        const time = Date.now() / 1000;

        // Wobble rotation for flying effect
        const wobble1 = Math.sin(time * 5) * 0.2;
        const wobble2 = Math.cos(time * 5 + 1) * 0.2;

        drawEmoji(ctx, '🦋', leftHair.x * w, leftHair.y * h - faceWidth * 0.1, faceWidth * 0.25, rotation + 0.3 + wobble1);
        drawEmoji(ctx, '🦋', rightHair.x * w, rightHair.y * h - faceWidth * 0.1, faceWidth * 0.25, rotation - 0.3 + wobble2);
    }
};

const cyberHeartBlushFilter: FaceFilter = {
    id: 'cyber-heart',
    name: 'Cyber Heart',
    emoji: '💟',
    description: 'Glowing pixel/neon heart blush',
    draw: (ctx, landmarks, w, h) => {
        const leftCheek = landmarks[205];
        const rightCheek = landmarks[425];

        if (!leftCheek || !rightCheek) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;
        const radius = faceWidth * 0.12;

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        const drawNeonHeart = (x: number, y: number) => {
            // Glow
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#ff00ff';
            ctx.strokeStyle = '#ffb3ff';
            ctx.lineWidth = 3;

            // Simple heart path
            ctx.beginPath();
            ctx.moveTo(x, y - radius * 0.2);
            ctx.bezierCurveTo(x + radius, y - radius, x + radius, y + radius * 0.5, x, y + radius);
            ctx.bezierCurveTo(x - radius, y + radius * 0.5, x - radius, y - radius, x, y - radius * 0.2);
            ctx.stroke();
        };

        drawNeonHeart(leftCheek.x * w, leftCheek.y * h);
        drawNeonHeart(rightCheek.x * w, rightCheek.y * h);

        ctx.restore();
    }
};

const y2kShadesFilter: FaceFilter = {
    id: 'y2k-shades',
    name: 'Y2K Shades',
    emoji: '🕶️',
    description: 'Gradient tinted rimless sunglasses',
    draw: (ctx, landmarks, w, h) => {
        const leftEye = landmarks[130];
        const rightEye = landmarks[359];
        const nose = landmarks[6];

        if (!leftEye || !rightEye || !nose) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;
        const rotation = getHeadRotation(landmarks[133], landmarks[362]);
        const lensW = faceWidth * 0.35;
        const lensH = faceWidth * 0.22;

        ctx.save();
        ctx.translate(nose.x * w, nose.y * h);
        ctx.rotate(rotation);

        // Lens Gradient (Magenta to Cyan)
        const gradient = ctx.createLinearGradient(-lensW, -lensH, lensW, lensH);
        gradient.addColorStop(0, 'rgba(255, 0, 255, 0.5)');
        gradient.addColorStop(1, 'rgba(0, 255, 255, 0.5)');

        ctx.fillStyle = gradient;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 2;

        const drawLens = (offsetX: number) => {
            ctx.beginPath();
            ctx.ellipse(offsetX, 0, lensW / 2, lensH / 2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Specular reflection
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.beginPath();
            ctx.ellipse(offsetX - lensW * 0.15, -lensH * 0.15, lensW * 0.1, lensH * 0.05, -Math.PI / 4, 0, Math.PI * 2);
            ctx.fill();
        };

        ctx.globalCompositeOperation = 'multiply';
        drawLens(-lensW / 2 - faceWidth * 0.02);
        drawLens(lensW / 2 + faceWidth * 0.02);

        // Nose bridge
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#dddddd';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-faceWidth * 0.08, 0);
        ctx.quadraticCurveTo(0, -faceWidth * 0.05, faceWidth * 0.08, 0);
        ctx.stroke();

        ctx.restore();
    }
};

const starFaceJewelsFilter: FaceFilter = {
    id: 'star-jewels',
    name: 'Star Face Jewels',
    emoji: '⭐',
    description: 'Rhinestone stars along cheekbones',
    draw: (ctx, landmarks, w, h) => {
        const leftCheekbone = [landmarks[226], landmarks[116], landmarks[34]];
        const rightCheekbone = [landmarks[446], landmarks[345], landmarks[264]];

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;
        const rotation = getHeadRotation(landmarks[133], landmarks[362]);

        const drawStars = (pts: NormalizedLandmark[]) => {
            pts.forEach((pt, i) => {
                if (pt) {
                    drawEmoji(ctx, '⭐', pt.x * w, pt.y * h, faceWidth * (0.08 - i * 0.01), rotation);
                }
            });
        };

        drawStars(leftCheekbone);
        drawStars(rightCheekbone);
    }
};

const glitchLinerFilter: FaceFilter = {
    id: 'glitch-liner',
    name: 'Glitch Liner',
    emoji: '⚡',
    description: 'Tribal graphic liner with chromatic aberration',
    draw: (ctx, landmarks, w, h) => {
        const leftEye = landmarks[33];
        const leftOuter = landmarks[130];
        const rightEye = landmarks[263];
        const rightOuter = landmarks[359];

        if (!leftEye || !rightOuter) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;

        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const drawWing = (inner: NormalizedLandmark, outer: NormalizedLandmark, isRight: boolean) => {
            const dirX = isRight ? 1 : -1;
            const drawStroke = (color: string, offsetX: number, offsetY: number) => {
                ctx.strokeStyle = color;
                ctx.lineWidth = faceWidth * 0.015;
                ctx.beginPath();
                ctx.moveTo(outer.x * w + offsetX, outer.y * h + offsetY);
                ctx.quadraticCurveTo(
                    outer.x * w + dirX * faceWidth * 0.1 + offsetX,
                    outer.y * h - faceWidth * 0.05 + offsetY,
                    outer.x * w + dirX * faceWidth * 0.15 + offsetX,
                    outer.y * h - faceWidth * 0.1 + offsetY
                );
                // Lower tail
                ctx.moveTo(outer.x * w + offsetX, outer.y * h + offsetY);
                ctx.quadraticCurveTo(
                    outer.x * w + dirX * faceWidth * 0.08 + offsetX,
                    outer.y * h + faceWidth * 0.02 + offsetY,
                    outer.x * w + dirX * faceWidth * 0.12 + offsetX,
                    outer.y * h + faceWidth * 0.05 + offsetY
                );
                ctx.stroke();
            };

            // Glitch effect: Cyan, Red, White
            drawStroke('rgba(0, 255, 255, 0.8)', -3, 0);
            drawStroke('rgba(255, 0, 0, 0.8)', 3, 0);
            drawStroke('#ffffff', 0, 0);
        };

        drawWing(leftEye, leftOuter, false);
        drawWing(rightEye, rightOuter, true);

        ctx.restore();
    }
};

// ═════════════════════════════════════════════
// 🎬 CATEGORY D: MOOD & COLOR GRADING
// ═════════════════════════════════════════════

const cottonCandyFilter: FaceFilter = {
    id: 'cotton-candy',
    name: 'Dreamy Cotton',
    emoji: '☁️',
    description: 'Soft pink and blue dreamy atmosphere',
    draw: (ctx, landmarks, w, h) => {
        // Draw once per frame, ignore landmarks for full-screen effects
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        const gradient = ctx.createLinearGradient(0, h, 0, 0);
        gradient.addColorStop(0, 'rgba(255, 182, 193, 0.6)'); // Light pink bottom
        gradient.addColorStop(1, 'rgba(173, 216, 230, 0.4)'); // Light blue top

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);

        // Add a slight white bloom
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
    }
};

const purikuraFlashFilter: FaceFilter = {
    id: 'purikura-flash',
    name: 'Purikura Flash',
    emoji: '📸',
    description: 'High contrast with white vignette',
    draw: (ctx, landmarks, w, h) => {
        ctx.save();

        // Simulate high contrast by overlaying a slightly transparent white
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(0, 0, w, h);

        // White Vignette
        ctx.globalCompositeOperation = 'source-over';
        const gradient = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.min(w, h));
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0)');
        gradient.addColorStop(0.8, 'rgba(255, 255, 255, 0.4)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0.8)');

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
    }
};

const vintageDiscoFilter: FaceFilter = {
    id: 'vintage-disco',
    name: 'Vintage Disco',
    emoji: '🎞️',
    description: '90s disposable camera with film grain',
    draw: (ctx, landmarks, w, h) => {
        const time = Date.now() / 1000;

        ctx.save();
        // Orange light leak
        ctx.globalCompositeOperation = 'screen';
        const leakX = w * (0.5 + Math.sin(time) * 0.4);
        const leakGrad = ctx.createLinearGradient(leakX - w * 0.3, 0, leakX + w * 0.3, h);
        leakGrad.addColorStop(0, 'rgba(255, 100, 0, 0.3)');
        leakGrad.addColorStop(0.5, 'rgba(255, 50, 0, 0.1)');
        leakGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.fillStyle = leakGrad;
        ctx.fillRect(0, 0, w, h);

        // Film grain (procedural dots)
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        const seed = Math.floor(time * 10); // Update grain pattern 10 times a sec
        const random = (i: number) => Math.sin(seed * 123 + i * 456) * 10000 % 1;

        ctx.beginPath();
        for (let i = 0; i < 300; i++) {
            const rx = (random(i) + 0.5) * w;
            const ry = (random(i + 1000) + 0.5) * h;
            ctx.rect(rx, ry, 2, 2);
        }
        ctx.fill();
        ctx.restore();
    }
};

const matchaMilkFilter: FaceFilter = {
    id: 'matcha-milk',
    name: 'Matcha Milk',
    emoji: '🍵',
    description: 'Asian Cafe aesthetic with soft green tones',
    draw: (ctx, landmarks, w, h) => {
        ctx.save();

        // Green shadow tint
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = 'rgba(143, 157, 141, 0.15)'; // #8F9D8D
        ctx.fillRect(0, 0, w, h);

        // Warm cream highlight tint
        ctx.globalCompositeOperation = 'color-burn';
        ctx.fillStyle = 'rgba(255, 240, 212, 0.2)'; // #FFF0D4
        ctx.fillRect(0, 0, w, h);

        ctx.restore();
    }
};

const sunsetAuraFilter: FaceFilter = {
    id: 'sunset-aura',
    name: 'Sunset Aura',
    emoji: '🌅',
    description: 'Holographic magenta and yellow aura',
    draw: (ctx, landmarks, w, h) => {
        const time = Date.now() / 2000;

        ctx.save();
        ctx.globalCompositeOperation = 'overlay';

        const cx1 = w * (0.2 + Math.sin(time) * 0.3);
        const cy1 = h * (0.2 + Math.cos(time * 1.5) * 0.3);

        const cx2 = w * (0.8 + Math.cos(time * 0.8) * 0.2);
        const cy2 = h * (0.8 + Math.sin(time * 1.2) * 0.2);

        // Additive blending of two big colorful soft circles
        const drawAura = (x: number, y: number, r: number, color: string) => {
            const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
            grad.addColorStop(0, color);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
        };

        ctx.globalCompositeOperation = 'screen';
        drawAura(cx1, cy1, Math.max(w, h) * 0.8, 'rgba(255, 0, 150, 0.4)'); // Magenta
        drawAura(cx2, cy2, Math.max(w, h) * 0.8, 'rgba(255, 200, 0, 0.3)'); // Yellow/Orange

        ctx.restore();
    }
};

// ═════════════════════════════════════════════
// 🌈 NEW COLORFUL FILTER
// ═════════════════════════════════════════════

const rainbowMagicFilter: FaceFilter = {
    id: 'rainbow-magic',
    name: 'Rainbow Magic',
    emoji: '🌈',
    description: 'Super colorful aura with rainbows and flowers!',
    draw: (ctx, landmarks, w, h) => {
        const forehead = landmarks[LANDMARKS.forehead];
        const leftEye = landmarks[LANDMARKS.leftEye];
        const rightEye = landmarks[LANDMARKS.rightEye];
        const chin = landmarks[LANDMARKS.chin];

        if (!forehead || !leftEye || !rightEye || !chin) return;

        const centerX = (leftEye.x + rightEye.x) / 2 * w;
        const centerY = (forehead.y + chin.y) / 2 * h;
        const faceWidth = Math.abs(rightEye.x - leftEye.x) * w * 2.8;
        const time = Date.now() / 1000;
        const rotation = getHeadRotation(leftEye, rightEye);

        // Colorful glow behind the face
        const gradient = ctx.createRadialGradient(
            centerX, centerY, faceWidth * 0.4,
            centerX, centerY, faceWidth * 1.2
        );
        const hue = (time * 50) % 360;
        gradient.addColorStop(0, `hsla(${hue}, 100%, 70%, 0.15)`);
        gradient.addColorStop(0.5, `hsla(${(hue + 60) % 360}, 100%, 70%, 0.1)`);
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = 'source-over';

        // Floating colorful emojis orbiting the head
        const orbitEmojis = ['🌈', '🌺', '💖', '🌟', '🍭', '🦋'];

        for (let i = 0; i < 6; i++) {
            const angle = time * 0.8 + (i * Math.PI * 2 / 6) + rotation;
            const radius = faceWidth * (0.6 + Math.sin(time * 2 + i) * 0.1);

            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius * 1.2;

            const size = faceWidth * 0.15 + Math.sin(time * 3 + i) * 8;
            const itemRotation = rotation + Math.sin(time + i) * 0.5;

            drawEmoji(ctx, orbitEmojis[i], x, y, size, itemRotation);
        }

        // Rainbow crown
        drawEmoji(ctx, '🌈', centerX, forehead.y * h - faceWidth * 0.35, faceWidth * 0.4, rotation);
    }
};

// ═════════════════════════════════════════════
// 💄 CATEGORY A: THE BEAUTY GLOW
// ═════════════════════════════════════════════

const sunkissedFilter: FaceFilter = {
    id: 'sunkissed',
    name: 'Peach Sunkissed',
    emoji: '🍑',
    description: 'Natural peach blush with faux freckles',
    draw: (ctx, landmarks, w, h) => {
        const leftCheek = landmarks[234]; // Left edge
        const rightCheek = landmarks[454]; // Right edge
        const nose = landmarks[6];

        if (!leftCheek || !rightCheek || !nose) return;

        const faceWidth = Math.abs(rightCheek.x - leftCheek.x) * w;

        ctx.save();
        ctx.globalCompositeOperation = 'multiply';

        // Peach Blush Band across nose and cheeks
        const gradient = ctx.createLinearGradient(leftCheek.x * w, 0, rightCheek.x * w, 0);
        gradient.addColorStop(0, 'rgba(255, 170, 150, 0)');
        gradient.addColorStop(0.2, 'rgba(255, 150, 130, 0.4)');
        gradient.addColorStop(0.5, 'rgba(255, 130, 110, 0.6)'); // Nose bridge
        gradient.addColorStop(0.8, 'rgba(255, 150, 130, 0.4)');
        gradient.addColorStop(1, 'rgba(255, 170, 150, 0)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(nose.x * w, nose.y * h, faceWidth * 0.45, faceWidth * 0.15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Faux Freckles
        ctx.fillStyle = 'rgba(139, 69, 19, 0.3)';
        const seed = 12345; // Deterministic random
        const random = (i: number) => Math.sin(seed + i) * 10000 % 1;

        for (let i = 0; i < 30; i++) {
            const rx = (random(i) - 0.5) * faceWidth * 0.6;
            const ry = (random(i + 100) - 0.5) * faceWidth * 0.15;
            const size = random(i + 200) * 2 + 1;

            ctx.beginPath();
            ctx.arc(nose.x * w + rx, nose.y * h + ry, size, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
};

const glassSkinFilter: FaceFilter = {
    id: 'glass-skin',
    name: 'Glass Skin Dew',
    emoji: '✨',
    description: 'Dewy, glowing highlighter and smooth skin',
    draw: (ctx, landmarks, w, h) => {
        const noseTip = landmarks[4];
        const innerLeft = landmarks[133];
        const innerRight = landmarks[362];
        const chin = landmarks[152];
        const forehead = landmarks[10];

        if (!noseTip || !innerLeft || !innerRight || !chin || !forehead) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;

        ctx.save();
        ctx.globalCompositeOperation = 'screen';

        const drawHighlight = (x: number, y: number, r1: number, r2: number, intensity: number) => {
            const grad = ctx.createRadialGradient(x, y, 0, x, y, r2);
            grad.addColorStop(0, `rgba(255, 255, 255, ${intensity})`);
            grad.addColorStop(0.4, `rgba(255, 255, 255, ${intensity * 0.3})`);
            grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(x, y, r2, r1, 0, 0, Math.PI * 2);
            ctx.fill();
        };

        // Nose tip highlight
        drawHighlight(noseTip.x * w, noseTip.y * h, faceWidth * 0.08, faceWidth * 0.08, 0.6);
        // Nose bridge 
        drawHighlight(landmarks[6].x * w, landmarks[6].y * h, faceWidth * 0.15, faceWidth * 0.05, 0.4);
        // Inner eye corners
        drawHighlight(innerLeft.x * w, innerLeft.y * h, faceWidth * 0.06, faceWidth * 0.06, 0.5);
        drawHighlight(innerRight.x * w, innerRight.y * h, faceWidth * 0.06, faceWidth * 0.06, 0.5);
        // Forehead center
        drawHighlight(forehead.x * w, forehead.y * h + faceWidth * 0.1, faceWidth * 0.2, faceWidth * 0.25, 0.3);
        // Chin
        drawHighlight(chin.x * w, chin.y * h - faceWidth * 0.05, faceWidth * 0.1, faceWidth * 0.15, 0.3);

        ctx.restore();
    }
};

const jellyLipsFilter: FaceFilter = {
    id: 'jelly-lips',
    name: 'Cherry Jelly Lips',
    emoji: '🍒',
    description: 'Glossy, plump cherry-tinted lips',
    draw: (ctx, landmarks, w, h) => {
        const topLip = landmarks[13];
        const bottomLip = landmarks[14];
        const leftMouth = landmarks[61];
        const rightMouth = landmarks[291];
        const p78 = landmarks[78]; // Upper lip left arc
        const p308 = landmarks[308]; // Upper lip right arc
        const p81 = landmarks[81]; // Lower lip left arc
        const p311 = landmarks[311]; // Lower lip right arc

        if (!topLip || !bottomLip || !leftMouth || !rightMouth) return;

        ctx.save();

        // Lip Tint (Hard Light)
        ctx.globalCompositeOperation = 'hard-light';
        ctx.fillStyle = 'rgba(230, 40, 80, 0.45)';

        // Draw lip mask using bezier curves through the points
        ctx.beginPath();
        ctx.moveTo(leftMouth.x * w, leftMouth.y * h);
        ctx.quadraticCurveTo(p78.x * w, p78.y * h - 5, topLip.x * w, topLip.y * h);
        ctx.quadraticCurveTo(p308.x * w, p308.y * h - 5, rightMouth.x * w, rightMouth.y * h);
        ctx.quadraticCurveTo(p311.x * w, p311.y * h + 5, bottomLip.x * w, bottomLip.y * h);
        ctx.quadraticCurveTo(p81.x * w, p81.y * h + 5, leftMouth.x * w, leftMouth.y * h);
        ctx.fill();

        // Gloss Specular Highlight (Screen)
        ctx.globalCompositeOperation = 'screen';
        const mouthW = Math.abs(rightMouth.x - leftMouth.x) * w;

        // Bottom lip gloss line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = Math.max(1, mouthW * 0.06);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bottomLip.x * w - mouthW * 0.15, bottomLip.y * h);
        ctx.quadraticCurveTo(bottomLip.x * w, bottomLip.y * h + 2, bottomLip.x * w + mouthW * 0.15, bottomLip.y * h);
        ctx.stroke();

        ctx.restore();
    }
};

const underEyeBrightenFilter: FaceFilter = {
    id: 'lavender-undereye',
    name: 'Lavender Brighten',
    emoji: '💜',
    description: 'Brightens under eyes with soft lavender',
    draw: (ctx, landmarks, w, h) => {
        const leftEyeBot = landmarks[145];
        const rightEyeBot = landmarks[374];

        if (!leftEyeBot || !rightEyeBot) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;
        const radius = faceWidth * 0.15;

        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';

        const drawLavender = (x: number, y: number) => {
            const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
            grad.addColorStop(0, 'rgba(216, 180, 255, 0.7)');
            grad.addColorStop(0.5, 'rgba(230, 200, 255, 0.3)');
            grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(x, y + radius * 0.3, radius, radius * 0.6, 0, 0, Math.PI * 2);
            ctx.fill();
        };

        drawLavender(leftEyeBot.x * w, leftEyeBot.y * h);
        drawLavender(rightEyeBot.x * w, rightEyeBot.y * h);

        ctx.restore();
    }
};

const babyDollLashesFilter: FaceFilter = {
    id: 'babydoll-lashes',
    name: 'Baby Doll Lashes',
    emoji: '👁️',
    description: 'Spiky anime style eyelashes',
    draw: (ctx, landmarks, w, h) => {
        const leftOuter = landmarks[130];
        const leftInner = landmarks[133];
        const leftTop = landmarks[159];
        const leftBot = landmarks[145];

        const rightOuter = landmarks[359];
        const rightInner = landmarks[362];
        const rightTop = landmarks[386];
        const rightBot = landmarks[374];

        if (!leftOuter || !rightOuter) return;

        const faceWidth = Math.abs(landmarks[454].x - landmarks[234].x) * w;
        const lashLength = faceWidth * 0.05;

        ctx.save();
        ctx.strokeStyle = '#221111';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const drawLashes = (outer: NormalizedLandmark, inner: NormalizedLandmark, top: NormalizedLandmark, bot: NormalizedLandmark, isRight: boolean) => {
            const dirX = isRight ? 1 : -1;

            // Draw eyeliner base
            ctx.lineWidth = faceWidth * 0.012;
            ctx.beginPath();
            ctx.moveTo(inner.x * w, inner.y * h);
            ctx.quadraticCurveTo(top.x * w, top.y * h - lashLength * 0.3, outer.x * w + dirX * lashLength * 0.5, outer.y * h);
            ctx.stroke();

            // Draw spikes (3 top, 2 bottom)
            ctx.lineWidth = faceWidth * 0.01;

            // Outer spike
            ctx.beginPath();
            ctx.moveTo(outer.x * w, outer.y * h);
            ctx.quadraticCurveTo(outer.x * w + dirX * lashLength, outer.y * h - lashLength, outer.x * w + dirX * lashLength * 1.5, outer.y * h - lashLength * 1.5);
            ctx.stroke();

            // Middle top spike
            const midX = (outer.x + top.x) / 2 * w;
            const midY = (outer.y + top.y) / 2 * h;
            ctx.beginPath();
            ctx.moveTo(midX, midY);
            ctx.quadraticCurveTo(midX + dirX * lashLength * 0.3, midY - lashLength, midX + dirX * lashLength * 0.5, midY - lashLength * 1.2);
            ctx.stroke();

            // Bottom outer spike
            ctx.lineWidth = faceWidth * 0.007;
            const botMidX = (outer.x + bot.x) / 2 * w;
            const botMidY = (outer.y + bot.y) / 2 * h;
            ctx.beginPath();
            ctx.moveTo(botMidX, botMidY);
            ctx.lineTo(botMidX + dirX * lashLength * 0.4, botMidY + lashLength * 0.5);
            ctx.stroke();
        };

        drawLashes(leftOuter, leftInner, leftTop, leftBot, false);
        drawLashes(rightOuter, rightInner, rightTop, rightBot, true);

        ctx.restore();
    }
};

// ═════════════════════════════════════════════
// ✨ EMOJI / CANVAS DRAWING FILTERS (Legacy)
// ═════════════════════════════════════════════

const blushFilter: FaceFilter = {
    id: 'blush',
    name: 'Soft Blush',
    emoji: '🌸',
    description: 'Cute pink blush on cheeks',
    draw: (ctx, landmarks, w, h) => {
        const leftCheek = landmarks[LANDMARKS.leftCheek];
        const rightCheek = landmarks[LANDMARKS.rightCheek];
        const leftEye = landmarks[LANDMARKS.leftEye];
        const rightEye = landmarks[LANDMARKS.rightEye];

        if (!leftCheek || !rightCheek) return;

        const faceWidth = Math.abs(rightEye.x - leftEye.x) * w;
        const blushSize = faceWidth * 0.7; // MediaPipe landmarks are tighter

        const drawBlush = (x: number, y: number) => {
            const gradient = ctx.createRadialGradient(x, y, 0, x, y, blushSize);
            gradient.addColorStop(0, 'rgba(255, 150, 180, 0.45)');
            gradient.addColorStop(0.5, 'rgba(255, 180, 200, 0.2)');
            gradient.addColorStop(1, 'rgba(255, 200, 210, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.ellipse(x, y, blushSize, blushSize * 0.75, 0, 0, Math.PI * 2);
            ctx.fill();
        };

        drawBlush(leftCheek.x * w, leftCheek.y * h);
        drawBlush(rightCheek.x * w, rightCheek.y * h);
    },
};

const sparklesFilter: FaceFilter = {
    id: 'sparkles',
    name: 'Sparkle Crown',
    emoji: '✨',
    description: 'Floating sparkles around your head',
    draw: (ctx, landmarks, w, h) => {
        const forehead = landmarks[LANDMARKS.forehead];
        const leftEye = landmarks[LANDMARKS.leftEye];
        const rightEye = landmarks[LANDMARKS.rightEye];

        if (!forehead || !leftEye || !rightEye) return;

        const faceWidth = Math.abs(rightEye.x - leftEye.x) * w * 2.5; // Adjusted scale for MP
        const centerX = (leftEye.x + rightEye.x) / 2 * w;
        const topY = forehead.y * h;

        const rotation = getHeadRotation(leftEye, rightEye);
        const sparkles = ['✨', '⭐', '🌟', '💫', '✦'];
        const time = Date.now() / 1000;

        for (let i = 0; i < 7; i++) {
            const angle = (i / 7) * Math.PI + Math.sin(time + i) * 0.15 + rotation;
            const radius = faceWidth * 0.6 + Math.sin(time * 2 + i * 0.7) * 8;
            const x = centerX + Math.cos(angle - Math.PI) * radius; // Arc above head
            const y = topY - Math.abs(Math.sin(angle)) * radius * 0.8 + Math.sin(time + i) * 5;
            const size = faceWidth * 0.08 + Math.sin(time * 3 + i) * 4;
            const sparkle = sparkles[i % sparkles.length];
            drawEmoji(ctx, sparkle, x, y, size, rotation + Math.sin(time + i) * 0.2);
        }

        drawEmoji(ctx, '👑', centerX, topY - faceWidth * 0.35, faceWidth * 0.25, rotation);
    },
};

const heartsFilter: FaceFilter = {
    id: 'hearts',
    name: 'Floating Hearts',
    emoji: '💕',
    description: 'Hearts floating around you',
    draw: (ctx, landmarks, w, h) => {
        const forehead = landmarks[LANDMARKS.forehead];
        const leftEye = landmarks[LANDMARKS.leftEye];
        const rightEye = landmarks[LANDMARKS.rightEye];

        if (!forehead || !leftEye || !rightEye) return;

        const centerX = (leftEye.x + rightEye.x) / 2 * w;
        const faceWidth = Math.abs(rightEye.x - leftEye.x) * w * 2.5;
        const time = Date.now() / 1000;

        const hearts = ['❤️', '💕', '💖', '💗', '🩷', '💘'];

        for (let i = 0; i < 8; i++) {
            const phase = (time * 0.5 + i * 0.8) % 3;
            // Float up from forehead
            const x = centerX + Math.sin(time + i * 1.3) * faceWidth * 0.6;
            const y = forehead.y * h - phase * faceWidth * 0.5;
            const size = faceWidth * 0.08 + Math.sin(time + i) * 4;
            const opacity = Math.max(0, 1 - phase / 3);

            ctx.globalAlpha = opacity;
            drawEmoji(ctx, hearts[i % hearts.length], x, y, size);
            ctx.globalAlpha = 1;
        }
    },
};

const butterflyFilter: FaceFilter = {
    id: 'butterfly',
    name: 'Butterflies',
    emoji: '🦋',
    description: 'Beautiful butterflies around you',
    draw: (ctx, landmarks, w, h) => {
        const forehead = landmarks[LANDMARKS.forehead];
        const leftEye = landmarks[LANDMARKS.leftEye];
        const rightEye = landmarks[LANDMARKS.rightEye];

        if (!forehead || !leftEye || !rightEye) return;

        const centerX = (leftEye.x + rightEye.x) / 2 * w;
        const faceWidth = Math.abs(rightEye.x - leftEye.x) * w * 2.5;
        const time = Date.now() / 1000;
        const rotation = getHeadRotation(leftEye, rightEye);

        const butterflies = ['🦋', '🦋', '🦋', '🌸', '🌺'];

        for (let i = 0; i < 5; i++) {
            const angle = time * 0.4 + i * Math.PI * 0.4 + rotation;
            const radius = faceWidth * (0.6 + Math.sin(time + i) * 0.15);
            const x = centerX + Math.cos(angle) * radius;
            const y = forehead.y * h - Math.abs(Math.sin(angle)) * radius * 0.5 - faceWidth * 0.1;

            const flutterRot = rotation + Math.sin(time * 4 + i) * 0.3;
            const size = faceWidth * 0.1 + Math.sin(time + i * 0.5) * 4;

            drawEmoji(ctx, butterflies[i], x, y, size, flutterRot);
        }
    },
};

export const FACE_FILTERS: FaceFilter[] = [
    // Category A: Beauty Glow
    sunkissedFilter,
    glassSkinFilter,
    jellyLipsFilter,
    underEyeBrightenFilter,
    babyDollLashesFilter,

    // Category B: Coquette
    twinRibbonsFilter,
    strawberryCheeksFilter,
    glitterTearsFilter,
    bandaidHeartFilter,
    laceVeilFilter,
    bunnyEarsStickerFilter,
    blushStickerFilter,

    // Category C: Modern Y2K
    holoButterflyFilter,
    cyberHeartBlushFilter,
    y2kShadesFilter,
    starFaceJewelsFilter,
    glitchLinerFilter,

    // Category D: Mood & Color Grading
    cottonCandyFilter,
    purikuraFlashFilter,
    vintageDiscoFilter,
    matchaMilkFilter,
    sunsetAuraFilter,

    // Colorful / Legacy
    rainbowMagicFilter,

    // Legacy mapping
    blushFilter,
    sparklesFilter,
    heartsFilter,
    butterflyFilter,
];

// ═════════════════════════════════════════════
// ⚙️ FACETRACKER MANAGER (MediaPipe FaceLandmarker)
// ═════════════════════════════════════════════

export class FaceTracker {
    private faceLandmarker: FaceLandmarker | null = null;
    private isInitializing = false;
    private running = false;
    private lastVideoTime = -1;
    private lastLandmarks: NormalizedLandmark[][] = []; // Cache to prevent flickering
    private animFrameId: number | null = null;
    private useFallback = false;

    async init() {
        if (this.faceLandmarker || this.isInitializing) return;
        this.isInitializing = true;

        try {
            console.log('🔄 Initializing MediaPipe FaceLandmarker...');
            const vision = await FilesetResolver.forVisionTasks(
                "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
            );
            this.faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
                baseOptions: {
                    modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
                    delegate: "GPU",
                },
                outputFaceBlendshapes: false,
                runningMode: "VIDEO",
                numFaces: 2,
            });
            console.log('✅ MediaPipe FaceLandmarker loaded successfully.');
        } catch (err) {
            console.error('❌ Failed to load MediaPipe FaceLandmarker, using fallback.', err);
            this.useFallback = true;
        } finally {
            this.isInitializing = false;
        }
    }

    startTracking(
        video: HTMLVideoElement,
        canvas: HTMLCanvasElement,
        getActiveFilter: () => FaceFilter | null
    ) {
        this.running = true;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const loop = () => {
            if (!this.running) return;

            // Sync canvas size with video
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
            }

            const filter = getActiveFilter();

            if (filter && video.readyState >= 2) {
                if (this.faceLandmarker) {
                    // Only run heavy detection if the video frame actually updated
                    if (video.currentTime !== this.lastVideoTime) {
                        this.lastVideoTime = video.currentTime;
                        const results = this.faceLandmarker.detectForVideo(video, performance.now());
                        this.lastLandmarks = results.faceLandmarks || [];
                    }

                    // ALWAYS clear and redraw every frame (60fps) using the latest known landmarks
                    // This prevents flickering since the webcam runs at ~30fps
                    ctx.clearRect(0, 0, canvas.width, canvas.height);

                    if (this.lastLandmarks.length > 0) {
                        for (const landmarks of this.lastLandmarks) {
                            filter.draw(ctx, landmarks, canvas.width, canvas.height);
                        }
                    }
                } else if (this.useFallback) {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    // Primitive fallback if MediaPipe failed
                    const dummyCenter = { x: 0.5, y: 0.5, z: 0, visibility: 0 };
                    const eyeDist = 0.15;
                    const fakeLandmarks: NormalizedLandmark[] = new Array(478).fill(dummyCenter);
                    fakeLandmarks[LANDMARKS.leftEye] = { x: 0.5 - eyeDist, y: 0.45, z: 0, visibility: 1 };
                    fakeLandmarks[LANDMARKS.rightEye] = { x: 0.5 + eyeDist, y: 0.45, z: 0, visibility: 1 };
                    fakeLandmarks[LANDMARKS.nose] = { x: 0.5, y: 0.55, z: 0, visibility: 1 };
                    fakeLandmarks[LANDMARKS.forehead] = { x: 0.5, y: 0.35, z: 0, visibility: 1 };
                    fakeLandmarks[LANDMARKS.leftCheek] = { x: 0.3, y: 0.6, z: 0, visibility: 1 };
                    fakeLandmarks[LANDMARKS.rightCheek] = { x: 0.7, y: 0.6, z: 0, visibility: 1 };
                    fakeLandmarks[LANDMARKS.faceLeftEdge] = { x: 0.25, y: 0.5, z: 0, visibility: 1 };
                    fakeLandmarks[LANDMARKS.faceRightEdge] = { x: 0.75, y: 0.5, z: 0, visibility: 1 };

                    filter.draw(ctx, fakeLandmarks, canvas.width, canvas.height);
                }
            } else if (!filter) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
            }

            this.animFrameId = requestAnimationFrame(loop);
        };

        loop();
    }

    stopTracking() {
        this.running = false;
        if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    }

    destroy() {
        this.stopTracking();
        if (this.faceLandmarker) {
            this.faceLandmarker.close();
            this.faceLandmarker = null;
        }
    }
}
