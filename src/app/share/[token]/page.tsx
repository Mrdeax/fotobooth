'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

export default function ShareViewPage() {
    const params = useParams();
    const token = params.token as string;
    const [photo, setPhoto] = useState<any>(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchPhoto() {
            try {
                const res = await fetch(`/api/share/${token}`);
                const data = await res.json();

                if (!res.ok) {
                    setError(data.error || 'Failed to load photo');
                    return;
                }

                setPhoto(data.photo);
            } catch {
                setError('Failed to load shared photo');
            } finally {
                setLoading(false);
            }
        }
        fetchPhoto();
    }, [token]);

    if (loading) {
        return (
            <div className="auth-page">
                <div className="empty-state">
                    <div className="empty-state-icon animate-float">📸</div>
                    <div className="empty-state-text">Loading shared photo...</div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="auth-page">
                <div className="auth-card animate-pop" style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '4rem', marginBottom: '16px' }}>💔</div>
                    <h2 className="auth-title" style={{ fontSize: '1.3rem' }}>
                        {error.includes('expired') ? 'Link Expired' : 'Not Found'}
                    </h2>
                    <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
                        {error}
                    </p>
                    <a href="/" className="btn-primary" style={{ display: 'inline-block', textDecoration: 'none' }}>
                        🎀 Try Fotobooth
                    </a>
                </div>
            </div>
        );
    }

    return (
        <div className="auth-page" style={{ padding: '20px' }}>
            <div className="auth-card animate-pop" style={{ maxWidth: '600px' }}>
                <div className="auth-header">
                    <h1 className="auth-title">
                        <span className="text-gradient">{photo?.frameName || 'Photo'} ✨</span>
                    </h1>
                    <p className="auth-subtitle font-handwriting">
                        Shared via Fotobooth 💕
                    </p>
                </div>
                <img
                    src={photo?.imageUrl}
                    alt={photo?.frameName}
                    style={{
                        width: '100%',
                        borderRadius: 'var(--radius-lg)',
                        boxShadow: 'var(--shadow-lg)',
                    }}
                />
                <div style={{ textAlign: 'center', marginTop: '16px' }}>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {photo?.createdAt && new Date(photo.createdAt).toLocaleDateString('id-ID', {
                            year: 'numeric', month: 'long', day: 'numeric',
                        })}
                    </p>
                    <a href="/" className="btn-primary" style={{ marginTop: '12px', display: 'inline-block', textDecoration: 'none' }}>
                        📸 Make Your Own Photo!
                    </a>
                </div>
            </div>
        </div>
    );
}
