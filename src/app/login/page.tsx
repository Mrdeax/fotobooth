'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const result = await signIn('credentials', {
                email,
                password,
                redirect: false,
            });

            if (result?.error) {
                setError(result.error);
            } else {
                router.push('/');
                router.refresh();
            }
        } catch {
            setError('Terjadi kesalahan, coba lagi');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card animate-pop">
                <div className="auth-decoration">🎀</div>
                <div className="auth-header">
                    <div className="auth-logo">📸</div>
                    <h1 className="auth-title">
                        <span className="text-gradient">Welcome Back!</span>
                    </h1>
                    <p className="auth-subtitle font-handwriting">
                        Login to access your photobooth ✨
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    {error && (
                        <div className="auth-error">
                            <span>⚠️</span>
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="auth-field">
                        <label htmlFor="email">📧 Email</label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="your@email.com"
                            required
                            autoFocus
                        />
                    </div>

                    <div className="auth-field">
                        <label htmlFor="password">🔒 Password</label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            required
                            minLength={6}
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn-primary auth-submit"
                        disabled={loading}
                    >
                        {loading ? '⏳ Logging in...' : '💕 Login'}
                    </button>
                </form>

                <div className="auth-footer">
                    <p>
                        Belum punya akun?{' '}
                        <Link href="/register" className="auth-link">
                            Daftar di sini 🎀
                        </Link>
                    </p>
                    <Link href="/" className="auth-link" style={{ fontSize: '0.8rem' }}>
                        ← Kembali ke Dashboard
                    </Link>
                </div>
            </div>
        </div>
    );
}
