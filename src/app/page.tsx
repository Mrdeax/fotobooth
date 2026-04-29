'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/MainLayout';
import FramePreview from '@/components/FramePreview';
import { FRAMES, CATEGORIES, GRID_COUNTS, getFramesByCategory, getFramesByGrid, type Frame, type FrameCategory, type GridCount } from '@/lib/frames';
import { isFavorite, toggleFavorite } from '@/lib/store';
import { playPop, playBubble } from '@/lib/sounds';

export default function Dashboard() {
  const router = useRouter();
  const [category, setCategory] = useState<FrameCategory>('all');
  const [gridCount, setGridCount] = useState<GridCount | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const favs = new Set<string>();
    FRAMES.forEach(f => {
      if (isFavorite(f.id)) favs.add(f.id);
    });
    setFavorites(favs);
  }, []);

  const filteredFrames = getFramesByGrid(getFramesByCategory(category), gridCount);

  const handleFav = (e: React.MouseEvent, frameId: string) => {
    e.stopPropagation();
    playBubble();
    const nowFav = toggleFavorite(frameId);
    setFavorites(prev => {
      const next = new Set(prev);
      if (nowFav) next.add(frameId);
      else next.delete(frameId);
      return next;
    });
  };

  const handleFrameClick = (frame: Frame) => {
    playPop();
    router.push(`/studio?frame=${frame.id}`);
  };

  if (!mounted) return null;

  return (
    <MainLayout>
      {/* Page Header */}
      <div className="page-header">
        <h1 className="page-title">
          <span>✨</span>
          <span className="text-gradient">Choose Your Frame</span>
        </h1>
        <p className="page-subtitle font-handwriting" style={{ fontSize: '1.1rem' }}>
          Pick a cute frame and start snapping! 📸💕
        </p>
      </div>

      {/* Category Filter */}
      <div className="category-filter">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            className={`category-pill ${category === cat.id ? 'active' : ''}`}
            onClick={() => { playPop(); setCategory(cat.id); }}
          >
            <span>{cat.emoji}</span>
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Grid Count Selector */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>Grid:</span>
        <div className="grid-selector">
          <button
            className={`grid-option ${gridCount === null ? 'active' : ''}`}
            onClick={() => { playPop(); setGridCount(null); }}
          >
            All
          </button>
          {GRID_COUNTS.map(count => (
            <button
              key={count}
              className={`grid-option ${gridCount === count ? 'active' : ''}`}
              onClick={() => { playPop(); setGridCount(count); }}
            >
              {count}
            </button>
          ))}
        </div>
      </div>

      {/* Frame Grid */}
      <div className="frame-grid">
        {filteredFrames.map((frame, idx) => (
          <div
            key={frame.id}
            className="frame-card animate-slide-in"
            style={{ animationDelay: `${idx * 0.06}s`, animationFillMode: 'both' }}
            onClick={() => handleFrameClick(frame)}
          >
            {/* Frame Preview — themed canvas */}
            <div className="frame-card-image" style={{
              position: 'relative',
              overflow: 'hidden',
            }}>
              <FramePreview
                frameId={frame.id}
                gridCount={frame.gridCount}
                frameName={frame.name}
                frameColor={frame.color}
              />
            </div>

            {/* Badge */}
            <span className="frame-card-badge">
              {frame.gridCount === 1 ? 'Single' : frame.gridCount === 2 ? 'Duo' : `${frame.gridCount} Grid`}
            </span>

            {/* Favorite Button */}
            <button
              className={`frame-card-fav ${favorites.has(frame.id) ? 'active' : ''}`}
              onClick={(e) => handleFav(e, frame.id)}
            >
              {favorites.has(frame.id) ? '❤️' : '🤍'}
            </button>

            {/* Info */}
            <div className="frame-card-info">
              <div className="frame-card-name">{frame.name}</div>
              <div className="frame-card-category">
                <span>{frame.emoji}</span>
                <span>{frame.description}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredFrames.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">🎀</div>
          <div className="empty-state-text">No frames found for this filter combo!</div>
          <button className="btn-primary" onClick={() => { setCategory('all'); setGridCount(null); }}>
            Show All Frames
          </button>
        </div>
      )}
    </MainLayout>
  );
}
