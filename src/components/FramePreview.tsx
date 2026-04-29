'use client';

import { useRef, useEffect } from 'react';
import { renderThemedFrame } from '@/lib/frameRenderer';

interface FramePreviewProps {
    frameId: string;
    gridCount: number;
    frameName: string;
    frameColor: string;
    width?: number;
    height?: number;
}

/**
 * Renders a themed mini-preview of a frame on a canvas element.
 * Used on Dashboard frame cards to show the actual themed design.
 */
export default function FramePreview({
    frameId,
    gridCount,
    frameName,
    frameColor,
    width = 240,
    height = 320,
}: FramePreviewProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        let isCurrent = true;
        const draw = async () => {
            const canvas = canvasRef.current;
            if (!canvas) return;

            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // Use a scaled-down internal size for performance
            const scale = 2; // for retina
            canvas.width = width * scale;
            canvas.height = height * scale;
            ctx.scale(scale, scale);

            // Fetch the frame definition to see if it has a premium SVG or BG image
            const framesModule = await import('@/lib/frames');
            const frameDef = framesModule.getFrameById(frameId);
            const premiumSvgUrl = frameDef?.premiumSvg?.url;
            const premiumBgUrl = frameDef?.premiumBg?.url;

            if (!isCurrent) return;

            // Case 1: JPEG/PNG Background frame — draw the image as preview
            if (premiumBgUrl) {
                try {
                    const img = new Image();
                    img.src = premiumBgUrl;
                    await new Promise((resolve) => {
                        img.onload = resolve;
                        img.onerror = resolve;
                    });
                    if (!isCurrent) return;
                    ctx.drawImage(img, 0, 0, width, height);

                    // Draw white placeholder rectangles in slot positions
                    if (frameDef?.premiumBg?.slots) {
                        const origW = frameDef.premiumBg.originalWidth;
                        const origH = frameDef.premiumBg.originalHeight;
                        const scaleX = width / origW;
                        const scaleY = height / origH;
                        ctx.fillStyle = 'rgba(255,255,255,0.7)';
                        frameDef.premiumBg.slots.forEach(slot => {
                            ctx.fillRect(
                                slot.x * scaleX, slot.y * scaleY,
                                slot.width * scaleX, slot.height * scaleY
                            );
                        });
                    }
                } catch (e) {
                    console.error("Failed to load BG image for preview", e);
                }
                return;
            }

            // Case 2: SVG overlay or themed frame
            await renderThemedFrame(ctx, width, height, frameId, gridCount, frameName, frameColor, premiumSvgUrl);

            if (premiumSvgUrl) {
                try {
                    const img = new Image();
                    img.src = premiumSvgUrl;
                    await new Promise((resolve) => {
                        img.onload = resolve;
                        img.onerror = resolve;
                    });
                    ctx.drawImage(img, 0, 0, width, height);
                } catch (e) {
                    console.error("Failed to load SVG for preview", e);
                }
            }
        };
        draw();

        return () => { isCurrent = false; };
    }, [frameId, gridCount, frameName, frameColor, width, height]);

    return (
        <canvas
            ref={canvasRef}
            style={{
                width: '100%',
                height: '100%',
                display: 'block',
                borderRadius: 'inherit',
            }}
        />
    );
}
