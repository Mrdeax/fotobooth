'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/MainLayout';
import { FRAMES, type Frame } from '@/lib/frames';
import { getFavorites, toggleFavorite } from '@/lib/store';
import { playPop, playBubble } from '@/lib/sounds';

export default function FavoritesPage() {
    const router = useRouter();
    const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        setFavoriteIds(getFavorites());
    }, []);

    const favoriteFrames = FRAMES.filter(f => favoriteIds.includes(f.id));

    const handleRemoveFav = (frameId: string) => {
        playBubble();
        toggleFavorite(frameId);
        setFavoriteIds(getFavorites());
    };

    const handleFrameClick = (frame: Frame) => {
        playPop();
        router.push(`/studio?frame=${frame.id}`);
    };

    if (!mounted) return null;

    return (
        <MainLayout>
            <div className="page-header">
                <h1 className="page-title">
                    <span>❤️</span>
                    <span className="text-gradient">My Favorites</span>
                </h1>
                <p className="page-subtitle font-handwriting" style={{ fontSize: '1.05rem' }}>
                    Your go-to frames for quick access 🎀
                </p>
            </div>

            {favoriteFrames.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon animate-float">💝</div>
                    <div className="empty-state-text">No favorites yet! Browse frames and tap ❤️ to add them here.</div>
                    <button className="btn-primary" onClick={() => router.push('/')}>
                        <span>✨</span>
                        Browse Frames
                    </button>
                </div>
            ) : (
                <div className="frame-grid">
                    {favoriteFrames.map((frame, idx) => (
                        <div
                            key={frame.id}
                            className="frame-card animate-slide-in"
                            style={{ animationDelay: `${idx * 0.06}s`, animationFillMode: 'both' }}
                        >
                            {/* Frame Preview */}
                            <div
                                className="frame-card-image"
                                style={{
                                    background: `linear-gradient(135deg, ${frame.color}22, ${frame.color}44)`,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    cursor: 'pointer',
                                }}
                                onClick={() => handleFrameClick(frame)}
                            >
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: frame.gridCount === 1 ? '1fr' : '1fr 1fr',
                                    gap: '4px',
                                    width: '70%',
                                    aspectRatio: frame.gridCount <= 2 ? '3/4' : '3/4',
                                }}>
                                    {Array.from({ length: frame.gridCount }).map((_, i) => (
                                        <div key={i} style={{
                                            background: 'rgba(255,255,255,0.6)',
                                            borderRadius: '6px',
                                            aspectRatio: frame.gridCount === 1 ? '3/4' : '1',
                                            border: `2px solid ${frame.color}55`,
                                        }} />
                                    ))}
                                </div>
                                <span style={{ fontSize: '2.5rem', position: 'absolute', bottom: '12px', right: '12px', opacity: 0.3 }}>
                                    {frame.emoji}
                                </span>
                            </div>

                            {/* Badge */}
                            <span className="frame-card-badge">
                                {frame.gridCount === 1 ? 'Single' : frame.gridCount === 2 ? 'Duo' : `${frame.gridCount} Grid`}
                            </span>

                            {/* Remove fav button */}
                            <button
                                className="frame-card-fav active"
                                onClick={(e) => { e.stopPropagation(); handleRemoveFav(frame.id); }}
                            >
                                ❤️
                            </button>

                            {/* Info */}
                            <div className="frame-card-info">
                                <div className="frame-card-name">{frame.name}</div>
                                <div className="frame-card-category">
                                    <span>{frame.emoji}</span>
                                    <span>{frame.description}</span>
                                </div>
                                <button
                                    className="btn-primary"
                                    onClick={() => handleFrameClick(frame)}
                                    style={{ width: '100%', marginTop: '10px', padding: '8px 16px', fontSize: '0.82rem' }}
                                >
                                    📸 Shoot Now
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </MainLayout>
    );
}
