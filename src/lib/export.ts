// Export utilities — 300 DPI rendering, QR code, download
import QRCode from 'qrcode';

import { renderThemedFrame } from '@/lib/frameRenderer';

export type ExportFormat = 'strip' | 'postcard' | 'full';

export interface ExportConfig {
    format: ExportFormat;
    includeQR: boolean;
    qrUrl?: string;
    watermark?: string;
}

// Dimensions at true 300 DPI (3× multiplier from display sizes)
export const EXPORT_SIZES = {
    strip: { width: 1800, height: 5400, label: 'Photostrip 2×6"' },
    postcard: { width: 3600, height: 5400, label: 'Postcard 4×6"' },
    full: { width: 3600, height: 4800, label: 'Full Frame' },
} as const;

// Display sizes (what the editor canvas uses)
export const DISPLAY_SIZES = {
    strip: { width: 600, height: 1800 },
    postcard: { width: 1200, height: 1800 },
    full: { width: 1200, height: 1600 },
} as const;

/**
 * Generate a QR code as a data URL
 */
export async function generateQRCode(url: string, size = 120): Promise<string> {
    try {
        const dataUrl = await QRCode.toDataURL(url, {
            width: size,
            margin: 1,
            color: {
                dark: '#4A2040',
                light: '#FFFFFF00', // transparent background
            },
            errorCorrectionLevel: 'M',
        });
        return dataUrl;
    } catch (err) {
        console.error('QR code generation failed:', err);
        return '';
    }
}

/**
 * Load an image from a data URL and return a promise
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

/**
 * Process a JPEG/PNG frame image: convert white/near-white pixels to transparent.
 * This allows the frame to be drawn ON TOP of photos as an overlay,
 * so the frame's natural borders (wavy, scalloped, etc.) act as masks.
 * Results are cached by URL for performance.
 */
const frameOverlayCache = new Map<string, HTMLCanvasElement>();

export async function processFrameOverlay(url: string, threshold = 240): Promise<HTMLCanvasElement> {
    if (frameOverlayCache.has(url)) return frameOverlayCache.get(url)!;

    const img = await loadImage(url);
    const offscreen = document.createElement('canvas');
    offscreen.width = img.width;
    offscreen.height = img.height;
    const ctx = offscreen.getContext('2d')!;
    ctx.drawImage(img, 0, 0);

    const imageData = ctx.getImageData(0, 0, offscreen.width, offscreen.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        // If pixel is near-white, make it fully transparent
        if (r > threshold && g > threshold && b > threshold) {
            data[i + 3] = 0;
        }
        // Soft edge: slightly off-white pixels get partial transparency
        else if (r > threshold - 20 && g > threshold - 20 && b > threshold - 20) {
            const avg = (r + g + b) / 3;
            const alpha = Math.round(255 * (1 - (avg - (threshold - 20)) / 20));
            data[i + 3] = Math.min(data[i + 3], alpha);
        }
    }

    ctx.putImageData(imageData, 0, 0);
    frameOverlayCache.set(url, offscreen);
    return offscreen;
}

/**
 * Draw a cover-fit image into a rectangle on canvas.
 * offsetX/offsetY are normalized 0–1 (0.5 = centered).
 * scale >= 1.0: 1 = default cover-fit, 2 = 2× zoom in, etc.
 */
export function drawCoverImage(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    cellW: number,
    cellH: number,
    borderRadius = 10,
    offsetX = 0.5,
    offsetY = 0.5,
    scale = 1.0
) {
    const imgAspect = img.width / img.height;
    const cellAspect = cellW / cellH;
    let sw = img.width, sh = img.height;
    if (imgAspect > cellAspect) {
        sw = img.height * cellAspect;
    } else {
        sh = img.width / cellAspect;
    }
    // Apply zoom: shrink the source window (smaller window = more zoom)
    const zoomedSw = sw / Math.max(scale, 1);
    const zoomedSh = sh / Math.max(scale, 1);
    // Apply normalized offset within the available pan range
    const sx = (sw - zoomedSw) * offsetX + (img.width - sw) / 2;
    const sy = (sh - zoomedSh) * offsetY + (img.height - sh) / 2;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, cellW, cellH, borderRadius);
    ctx.clip();
    ctx.drawImage(img, sx, sy, zoomedSw, zoomedSh, x, y, cellW, cellH);
    ctx.restore();
}

/**
 * Render the full composite at high resolution
 */
export async function renderHighRes(
    photos: string[],
    sessionData: {
        frameColor: string;
        frameName: string;
        frameId?: string;
        gridCount: number;
        frameEmoji: string;
    },
    stickers: Array<{ emoji: string; x: number; y: number; size: number; rotation: number; scaleX?: number; scaleY?: number }>,
    strokes: Array<{ points: Array<{ x: number; y: number }>; color: string; width: number }>,
    config: ExportConfig,
    editorCanvasSize?: { width: number; height: number },
    photoOffsets?: Array<{ x: number; y: number; scale?: number }>
): Promise<HTMLCanvasElement> {
    const { width, height } = EXPORT_SIZES[config.format];
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    const gridCount = sessionData.gridCount || 4;

    // Fetch frame def dynamically to get SVG/BG URL if any
    let premiumSvgUrl: string | undefined;
    let premiumBgUrl: string | undefined;
    let premiumBgSlots: Array<{ x: number; y: number; w: number; h: number; rotation?: number }> | undefined;
    try {
        const framesModule = await import('@/lib/frames');
        const frameDef = framesModule.getFrameById(sessionData.frameId || '');
        premiumSvgUrl = frameDef?.premiumSvg?.url;
        premiumBgUrl = frameDef?.premiumBg?.url;
        if (frameDef?.premiumBg) {
            const origW = frameDef.premiumBg.originalWidth;
            const origH = frameDef.premiumBg.originalHeight;
            // Override export canvas to match frame's aspect ratio
            const correctHeight = Math.round(width * (origH / origW));
            canvas.height = correctHeight;
            const exportHeight = correctHeight;
            premiumBgSlots = frameDef.premiumBg.slots.map(s => ({
                x: s.x * (width / origW),
                y: s.y * (exportHeight / origH),
                w: s.width * (width / origW),
                h: s.height * (exportHeight / origH),
                rotation: s.rotation,
            }));
        }
    } catch (e) { /* ignore */ }

    let slots: Array<{ x: number; y: number; w: number; h: number; rotation?: number }>;

    if (premiumBgUrl && premiumBgSlots) {
        // JPEG/PNG frame: draw white bg, then photos, then frame overlay on top
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        slots = premiumBgSlots;
    } else {
        // Use themed frame renderer
        slots = await renderThemedFrame(
            ctx, width, height,
            sessionData.frameId || 'coq-1',
            gridCount,
            sessionData.frameName || 'Fotobooth',
            sessionData.frameColor || '#FFB6C1',
            premiumSvgUrl
        );
    }

    // Draw photos into the themed slots
    const photoImages = await Promise.all(
        photos.slice(0, gridCount).map(async (photo) => {
            if (!photo) return null;
            try {
                return await loadImage(photo);
            } catch {
                return null;
            }
        })
    );

    photoImages.forEach((img, i) => {
        if (!img || !slots[i]) return;
        const slot = slots[i];
        const offset = photoOffsets?.[i] ?? { x: 0.5, y: 0.5, scale: 1 };

        ctx.save();
        ctx.beginPath();

        const borderRadius = (premiumSvgUrl || premiumBgUrl) ? 0 : 8;
        ctx.roundRect(slot.x, slot.y, slot.w, slot.h, borderRadius);

        if (slot.rotation) {
            const cx = slot.x + slot.w / 2;
            const cy = slot.y + slot.h / 2;
            ctx.translate(cx, cy);
            ctx.rotate(slot.rotation * (Math.PI / 180));
            ctx.translate(-cx, -cy);
        }

        ctx.clip();
        drawCoverImage(ctx, img, slot.x, slot.y, slot.w, slot.h, borderRadius, offset.x, offset.y, offset.scale ?? 1);
        ctx.restore();
    });

    // Draw frame overlay on top (JPEG with white→transparent, or SVG)
    if (premiumBgUrl) {
        try {
            const overlay = await processFrameOverlay(premiumBgUrl);
            ctx.drawImage(overlay, 0, 0, width, height);
        } catch (e) {
            console.error('Failed to draw frame overlay for export', e);
        }
    }

    // Draw SVG on top if premium
    if (premiumSvgUrl) {
        try {
            const img = await loadImage(premiumSvgUrl);
            ctx.drawImage(img, 0, 0, width, height);
        } catch (e) {
            console.error('Failed to draw SVG in export', e);
        }
    }

    // Scale factor for stickers/strokes (editor canvas vs export canvas)
    const editorW = editorCanvasSize?.width || DISPLAY_SIZES[config.format].width;
    const editorH = editorCanvasSize?.height || DISPLAY_SIZES[config.format].height;
    const scaleFactorX = width / editorW;
    const scaleFactorY = height / editorH;

    // Draw strokes (doodles) — scale coordinates from editor space to export space
    strokes.forEach(stroke => {
        if (stroke.points.length < 2) return;
        ctx.beginPath();
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.width * scaleFactorX;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.moveTo(stroke.points[0].x * scaleFactorX, stroke.points[0].y * scaleFactorY);
        for (let i = 1; i < stroke.points.length; i++) {
            ctx.lineTo(stroke.points[i].x * scaleFactorX, stroke.points[i].y * scaleFactorY);
        }
        ctx.stroke();
    });

    // Draw stickers — scale coordinates from editor space to export space
    stickers.forEach(sticker => {
        ctx.save();
        const sx = sticker.x * scaleFactorX;
        const sy = sticker.y * scaleFactorY;
        const sSize = sticker.size * scaleFactorX;
        const sScaleX = sticker.scaleX ?? 1;
        const sScaleY = sticker.scaleY ?? 1;
        ctx.translate(sx, sy);
        ctx.rotate((sticker.rotation * Math.PI) / 180);
        ctx.scale(sScaleX, sScaleY);
        ctx.font = `${sSize}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(sticker.emoji, 0, 0);
        ctx.restore();
    });

    // QR Code (overlay on bottom-right area)
    if (config.includeQR && config.qrUrl) {
        try {
            const qrDataUrl = await generateQRCode(config.qrUrl, 80);
            if (qrDataUrl) {
                const qrImg = await loadImage(qrDataUrl);
                const qrSize = 60;
                const qrX = width - qrSize - 20;
                const qrY = height - qrSize - 20;

                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                ctx.beginPath();
                ctx.roundRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12, 8);
                ctx.fill();

                ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

                ctx.fillStyle = '#B8A0B5';
                ctx.font = '300 8px Quicksand, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('Scan ✨', qrX + qrSize / 2, qrY + qrSize + 10);
            }
        } catch (err) {
            console.error('Failed to draw QR code:', err);
        }
    }

    // Watermark
    ctx.fillStyle = 'rgba(180,160,180,0.25)';
    ctx.font = '300 10px Quicksand, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('made with fotobooth.app 💕', width - 25, height - 8);

    return canvas;
}

/**
 * Download canvas as PNG using toBlob for better memory handling on large HD canvases
 */
export function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
    canvas.toBlob((blob) => {
        if (!blob) {
            // Fallback to toDataURL if toBlob fails
            const link = document.createElement('a');
            link.download = filename;
            link.href = canvas.toDataURL('image/png', 1.0);
            link.click();
            return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = filename;
        link.href = url;
        link.click();
        // Clean up the object URL after a short delay
        setTimeout(() => URL.revokeObjectURL(url), 5000);
    }, 'image/png', 1.0);
}
