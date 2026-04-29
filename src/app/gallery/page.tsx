'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/MainLayout';
import { getGallery, removeFromGallery, type GalleryItem } from '@/lib/store';
import { playPop, playBubble } from '@/lib/sounds';

export default function GalleryPage() {
    const router = useRouter();
    const [gallery, setGallery] = useState<GalleryItem[]>([]);
    const [mounted, setMounted] = useState(false);
    const [selectedPhoto, setSelectedPhoto] = useState<GalleryItem | null>(null);

    useEffect(() => {
        setMounted(true);
        setGallery(getGallery());
    }, []);

    const handleDelete = (id: string) => {
        playPop();
        if (confirm('Delete this photo? 🥺')) {
            removeFromGallery(id);
            setGallery(getGallery());
            setSelectedPhoto(null);
        }
    };

    const handleDownload = (item: GalleryItem) => {
        playBubble();
        const link = document.createElement('a');
        link.download = `fotobooth-${item.frameName}-${item.id.slice(0, 8)}.png`;
        link.href = item.compositeDataUrl;
        link.click();
    };

    const handleShare = async (item: GalleryItem) => {
        playBubble();
        try {
            // Try native share
            if (navigator.share) {
                const blob = await fetch(item.compositeDataUrl).then(r => r.blob());
                const file = new File([blob], `fotobooth-${item.frameName}.png`, { type: 'image/png' });
                await navigator.share({ files: [file], title: 'My Fotobooth Photo ✨', text: 'Check out my cute photobooth pic! 📸💕' });
            } else {
                // Fallback: copy data URL
                await navigator.clipboard.writeText(item.compositeDataUrl.slice(0, 100) + '...');
                alert('Photo link copied! 💕');
            }
        } catch (err) {
            console.error('Share failed:', err);
        }
    };

    if (!mounted) return null;

    return (
        <MainLayout>
            <div className="page-header">
                <h1 className="page-title">
                    <span>🖼️</span>
                    <span className="text-gradient">My Gallery</span>
                </h1>
                <p className="page-subtitle font-handwriting" style={{ fontSize: '1.05rem' }}>
                    Your beautiful memories, all in one place 💝
                </p>
            </div>

            {gallery.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon animate-float">📸</div>
                    <div className="empty-state-text">No photos yet! Take your first cute photo 💕</div>
                    <button className="btn-primary" onClick={() => router.push('/')}>
                        <span>🎀</span>
                        Start Photobooth
                    </button>
                </div>
            ) : (
                <div className="gallery-grid">
                    {gallery.map((item, idx) => (
                        <div
                            key={item.id}
                            className="gallery-item animate-slide-in"
                            style={{ animationDelay: `${idx * 0.08}s`, animationFillMode: 'both' }}
                        >
                            <img
                                src={item.compositeDataUrl}
                                alt={item.frameName}
                                onClick={() => { playPop(); setSelectedPhoto(item); }}
                                style={{ cursor: 'pointer' }}
                            />
                            <div className="gallery-item-actions">
                                <button className="btn-icon" onClick={() => handleDownload(item)} title="Download" style={{ background: 'rgba(255,255,255,0.9)', fontSize: '0.9rem' }}>
                                    📥
                                </button>
                                <button className="btn-icon" onClick={() => handleShare(item)} title="Share" style={{ background: 'rgba(255,255,255,0.9)', fontSize: '0.9rem' }}>
                                    📤
                                </button>
                                <button className="btn-icon" onClick={() => handleDelete(item.id)} title="Delete" style={{ background: 'rgba(255,255,255,0.9)', fontSize: '0.9rem' }}>
                                    🗑️
                                </button>
                            </div>
                            <div style={{
                                padding: '12px 14px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                            }}>
                                <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{item.frameName}</span>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                    {new Date(item.timestamp).toLocaleDateString()}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Lightbox Modal */}
            {selectedPhoto && (
                <div className="modal-backdrop" onClick={() => setSelectedPhoto(null)}>
                    <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '700px', padding: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                            <h3 style={{ fontSize: '1.1rem' }}>{selectedPhoto.frameName} ✨</h3>
                            <button className="btn-icon" onClick={() => setSelectedPhoto(null)}>✕</button>
                        </div>
                        <img
                            src={selectedPhoto.compositeDataUrl}
                            alt={selectedPhoto.frameName}
                            style={{ width: '100%', borderRadius: 'var(--radius-lg)' }}
                        />
                        <div style={{ display: 'flex', gap: '8px', marginTop: '12px', justifyContent: 'center' }}>
                            <button className="btn-primary" onClick={() => handleDownload(selectedPhoto)}>
                                📥 Download
                            </button>
                            <button className="btn-secondary" onClick={() => handleShare(selectedPhoto)}>
                                📤 Share
                            </button>
                            <button className="btn-secondary" onClick={() => handleDelete(selectedPhoto.id)} style={{ color: '#FF4A6E' }}>
                                🗑️ Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </MainLayout>
    );
}
