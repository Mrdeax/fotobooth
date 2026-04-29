'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { playPop, toggleBgMusic, setMuted, getMuted } from '@/lib/sounds';

const NAV_ITEMS = [
    { href: '/', icon: '🏠', label: 'Dashboard' },
    { href: '/gallery', icon: '🖼️', label: 'My Gallery' },
    { href: '/favorites', icon: '❤️', label: 'Favorites' },
];

export default function Sidebar() {
    const pathname = usePathname();
    const { data: session, status } = useSession();
    const [collapsed, setCollapsed] = useState(false);
    const [musicOn, setMusicOn] = useState(false);
    const [muted, setMutedState] = useState(false);

    const handleToggle = () => {
        playPop();
        setCollapsed(!collapsed);
    };

    const handleMusicToggle = () => {
        const playing = toggleBgMusic();
        setMusicOn(playing);
    };

    const handleMuteToggle = () => {
        const newMuted = !muted;
        setMutedState(newMuted);
        setMuted(newMuted);
    };

    const handleLogout = async () => {
        playPop();
        await signOut({ callbackUrl: '/' });
    };

    return (
        <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
            {/* Decorative ribbon */}
            <div className="sidebar-decoration">🎀</div>

            {/* Logo */}
            <div className="sidebar-logo">
                <div className="sidebar-logo-icon">📸</div>
                {!collapsed && <span className="sidebar-logo-text">Fotobooth</span>}
            </div>

            {/* Navigation */}
            <nav className="sidebar-nav">
                {NAV_ITEMS.map(item => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`sidebar-link ${pathname === item.href ? 'active' : ''}`}
                        onClick={() => playPop()}
                    >
                        <span className="sidebar-link-icon">{item.icon}</span>
                        {!collapsed && <span className="sidebar-link-text">{item.label}</span>}
                    </Link>
                ))}
            </nav>

            {/* Auth Section */}
            {!collapsed && (
                <div className="sidebar-auth">
                    {status === 'authenticated' && session?.user ? (
                        <div className="auth-info">
                            <div className="auth-user">
                                <span className="auth-avatar">👤</span>
                                <span className="auth-name">{session.user.name || session.user.email?.split('@')[0]}</span>
                            </div>
                            <button className="auth-btn logout-btn" onClick={handleLogout}>
                                🚪 Logout
                            </button>
                        </div>
                    ) : (
                        <div className="auth-info">
                            <Link href="/login" className="auth-btn login-btn" onClick={() => playPop()}>
                                💕 Login
                            </Link>
                        </div>
                    )}
                </div>
            )}

            {/* Audio Controls */}
            {!collapsed && (
                <div className="audio-controller">
                    <button className="audio-btn" onClick={handleMusicToggle} title={musicOn ? 'Stop Music' : 'Play Music'}>
                        {musicOn ? '🎵' : '🔇'}
                    </button>
                    <span className="audio-label">{musicOn ? 'Lo-fi Playing' : 'Music Off'}</span>
                    <button
                        className="audio-btn"
                        onClick={handleMuteToggle}
                        title={muted ? 'Unmute SFX' : 'Mute SFX'}
                        style={{ marginLeft: 'auto' }}
                    >
                        {muted ? '🔕' : '🔔'}
                    </button>
                </div>
            )}

            {/* Toggle Collapse */}
            <button className="sidebar-toggle" onClick={handleToggle}>
                {collapsed ? '▶' : '◀'}
            </button>
        </aside>
    );
}
