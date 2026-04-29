'use client';

import { useEffect, useRef, useState } from 'react';
import { renderThemedFrame, FRAME_THEME_MAP } from '@/lib/frameRenderer';
import { FRAMES } from '@/lib/frames';
import MainLayout from '@/components/layout/MainLayout';

// Get unique themes
const UNIQUE_THEMES = [
    { frameId: 'kpop-2', name: 'K-Pop Pink', theme: 'kpop-pink' },
    { frameId: 'kpop-1', name: 'K-Pop Purple', theme: 'kpop-purple' },
    { frameId: 'cartoon-1', name: 'Kawaii Cloud', theme: 'kawaii-cloud' },
    { frameId: 'cartoon-2', name: 'Cherry Blossom', theme: 'cherry-blossom' },
    { frameId: 'cartoon-4', name: 'Star Magic', theme: 'star-magic' },
    { frameId: 'cartoon-3', name: 'Bubble Pop', theme: 'bubble-pop' },
    { frameId: 'y2k-1', name: 'Y2K Holo', theme: 'y2k-holo' },
    { frameId: 'y2k-4', name: 'Retro Film', theme: 'retro-film' },
    { frameId: 'coq-1', name: 'Coquette Ribbon', theme: 'coquette-ribbon' },
    { frameId: 'couple-1', name: 'Love Heart', theme: 'love-heart' },
    { frameId: 'couple-4', name: 'Pastel Grid', theme: 'pastel-grid' },
];

export default function PreviewPage() {
    const [rendered, setRendered] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (rendered) return;

        // Render each theme to a canvas
        const container = containerRef.current;
        if (!container) return;

        const drawPreviews = async () => {
            for (const item of UNIQUE_THEMES) {
                const frame = FRAMES.find(f => f.id === item.frameId);
                if (!frame) continue;

                const canvas = document.createElement('canvas');
                const W = 400;
                const H = 600;
                canvas.width = W * 2;
                canvas.height = H * 2;
                canvas.style.width = `${W}px`;
                canvas.style.height = `${H}px`;
                canvas.style.borderRadius = '12px';
                canvas.style.boxShadow = '0 4px 20px rgba(0,0,0,0.15)';

                const ctx = canvas.getContext('2d');
                if (!ctx) continue;

                ctx.scale(2, 2);

                // Fetch SVG url if exists
                let premiumSvgUrl: string | undefined;
                try {
                    const framesModule = await import('@/lib/frames');
                    const frameDef = framesModule.getFrameById(frame.id);
                    premiumSvgUrl = frameDef?.premiumSvg?.url;
                } catch (e) { }

                // Draw background first
                await renderThemedFrame(ctx, W, H, frame.id, frame.gridCount, frame.name, frame.color, premiumSvgUrl);

                // We need to re-render to get the slots (or reset transform and re-render)
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.scale(2, 2);
                const slots = await renderThemedFrame(ctx, W, H, frame.id, frame.gridCount, frame.name, frame.color, premiumSvgUrl);

                // Draw fake "photo" placeholder in slots
                slots.forEach((slot, i) => {
                    // Semi-transparent overlay to show slot position
                    ctx.fillStyle = `hsla(${i * 60 + 200}, 40%, 70%, 0.3)`;
                    ctx.beginPath();

                    const borderRadius = premiumSvgUrl ? 0 : 8;
                    ctx.roundRect(slot.x, slot.y, slot.w, slot.h, borderRadius);

                    if (slot.rotation) {
                        const cx = slot.x + slot.w / 2;
                        const cy = slot.y + slot.h / 2;
                        ctx.save();
                        ctx.translate(cx, cy);
                        ctx.rotate(slot.rotation * (Math.PI / 180));
                        ctx.translate(-cx, -cy);
                        ctx.fill();

                        // "Photo" text
                        ctx.fillStyle = 'rgba(100, 80, 100, 0.4)';
                        ctx.font = '600 14px Quicksand, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(`📸 Photo ${i + 1}`, slot.x + slot.w / 2, Math.floor(slot.y + slot.h / 2));
                        ctx.restore();
                    } else {
                        ctx.fill();
                        // "Photo" text
                        ctx.fillStyle = 'rgba(100, 80, 100, 0.4)';
                        ctx.font = '600 14px Quicksand, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(`📸 Photo ${i + 1}`, slot.x + slot.w / 2, slot.y + slot.h / 2);
                    }
                });

                // Draw SVG on top if premium
                if (premiumSvgUrl) {
                    try {
                        const img = new Image();
                        img.src = premiumSvgUrl;
                        await new Promise(resolve => {
                            img.onload = resolve;
                            img.onerror = resolve;
                        });
                        ctx.drawImage(img, 0, 0, W, H);
                    } catch (e) { }
                }

                // Add to page
                const wrapper = document.createElement('div');
                wrapper.style.display = 'flex';
                wrapper.style.flexDirection = 'column';
                wrapper.style.alignItems = 'center';
                wrapper.style.gap = '8px';

                const label = document.createElement('div');
                label.textContent = `${frame.emoji} ${item.name}`;
                label.style.fontWeight = '700';
                label.style.fontSize = '0.9rem';
                label.style.color = '#4A3347';

                const sublabel = document.createElement('div');
                sublabel.textContent = `${frame.gridCount} Grid • ${frame.description}`;
                sublabel.style.fontSize = '0.75rem';
                sublabel.style.color = '#8B7088';

                wrapper.appendChild(canvas);
                wrapper.appendChild(label);
                wrapper.appendChild(sublabel);
                container.appendChild(wrapper);
            }
        };

        drawPreviews().then(() => setRendered(true));

    }, [rendered]);

    return (
        <MainLayout>
            <div className="page-header">
                <h1 className="page-title">
                    <span>🎨</span>
                    <span className="text-gradient">Frame Gallery Preview</span>
                </h1>
                <p className="page-subtitle font-handwriting" style={{ fontSize: '1.1rem' }}>
                    Semua tema frame dalam ukuran penuh ✨
                </p>
            </div>

            <div
                ref={containerRef}
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
                    gap: '32px',
                    justifyItems: 'center',
                    paddingBottom: '40px',
                }}
            />
        </MainLayout>
    );
}
