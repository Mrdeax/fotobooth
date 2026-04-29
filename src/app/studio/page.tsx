'use client';

import { useState, useRef, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/MainLayout';
import { getFrameById, type Frame } from '@/lib/frames';
import { playShutter, playPop, playSuccess, playBubble } from '@/lib/sounds';
import { FACE_FILTERS, FaceTracker, type FaceFilter } from '@/lib/faceFilter';
import { LivePhotoRecorder, type LivePhotoResult } from '@/lib/livePhoto';

const FILTERS = [
    { id: 'none', label: 'None', emoji: '✨', css: 'none' },
    { id: 'soft', label: 'Soft Skin', emoji: '🌸', css: 'brightness(1.08) contrast(0.95) saturate(0.9)' },
    { id: 'blush', label: 'Blush', emoji: '🩷', css: 'brightness(1.05) saturate(1.2) hue-rotate(-5deg)' },
    { id: 'vintage', label: 'Vintage', emoji: '📷', css: 'sepia(0.3) brightness(1.05) contrast(1.1)' },
    { id: 'dreamy', label: 'Dreamy', emoji: '☁️', css: 'brightness(1.15) contrast(0.85) saturate(1.1) blur(0.3px)' },
    { id: 'cool', label: 'Cool Tone', emoji: '💙', css: 'brightness(1.05) hue-rotate(15deg) saturate(0.9)' },
    { id: 'warm', label: 'Warm', emoji: '🧡', css: 'brightness(1.05) hue-rotate(-10deg) saturate(1.15)' },
    { id: 'bw', label: 'B&W', emoji: '🖤', css: 'grayscale(1) brightness(1.1) contrast(1.15)' },
];

function StudioContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const frameId = searchParams.get('frame') || 'coq-1';
    const frame = getFrameById(frameId);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const arCanvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const faceTrackerRef = useRef<FaceTracker | null>(null);
    const liveRecorderRef = useRef<LivePhotoRecorder>(new LivePhotoRecorder());

    const [cameraReady, setCameraReady] = useState(false);
    const [photos, setPhotos] = useState<string[]>([]);
    const [activeSlot, setActiveSlot] = useState(0);
    const [timer, setTimer] = useState(0);
    const [timerCount, setTimerCount] = useState<number | null>(null);
    const [flashOn, setFlashOn] = useState(true);
    const [showFlash, setShowFlash] = useState(false);
    const [filter, setFilter] = useState('none');
    const [mirrored, setMirrored] = useState(true);
    const [autoCapture, setAutoCapture] = useState(false);
    const [activeFaceFilter, setActiveFaceFilter] = useState<string | null>(null);
    const [isRecordingLive, setIsRecordingLive] = useState(false);
    const [livePhotoResult, setLivePhotoResult] = useState<LivePhotoResult | null>(null);
    const gridCount = frame?.gridCount || 4;

    // Initialize camera
    useEffect(() => {
        async function initCamera() {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: 'user' },
                    audio: false,
                });
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.play();
                    setCameraReady(true);
                }
            } catch (err) {
                console.error('Camera access denied:', err);
            }
        }
        initCamera();
        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(t => t.stop());
            }
            if (faceTrackerRef.current) {
                faceTrackerRef.current.destroy();
            }
        };
    }, []);

    // Initialize face filter overlay
    useEffect(() => {
        if (!cameraReady || !videoRef.current || !arCanvasRef.current) return;

        if (!activeFaceFilter) {
            // Clear AR canvas
            const ctx = arCanvasRef.current.getContext('2d');
            if (ctx) ctx.clearRect(0, 0, arCanvasRef.current.width, arCanvasRef.current.height);
            if (faceTrackerRef.current) {
                faceTrackerRef.current.stopTracking();
            }
            return;
        }

        const getFilter = () => {
            // Need the latest state value
            return FACE_FILTERS.find(f => f.id === activeFaceFilter) || null;
        };

        const startFaceTracking = async () => {
            if (!faceTrackerRef.current) {
                faceTrackerRef.current = new FaceTracker();
            }

            await faceTrackerRef.current.init();

            if (videoRef.current && arCanvasRef.current) {
                faceTrackerRef.current.startTracking(
                    videoRef.current,
                    arCanvasRef.current,
                    getFilter
                );
            }
        }

        startFaceTracking();

        return () => {
            if (faceTrackerRef.current) {
                faceTrackerRef.current.stopTracking();
            }
        };
    }, [cameraReady, activeFaceFilter]);

    // Capture photo
    const capturePhoto = useCallback(() => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.save();
        if (mirrored) {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
        }

        const activeFilter = FILTERS.find(f => f.id === filter);
        if (activeFilter && activeFilter.css !== 'none') {
            ctx.filter = activeFilter.css;
        }

        ctx.drawImage(video, 0, 0);
        ctx.restore();

        // Draw AR overlay if active
        if (activeFaceFilter && arCanvasRef.current) {
            ctx.drawImage(arCanvasRef.current, 0, 0, canvas.width, canvas.height);
        }

        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

        if (flashOn) {
            setShowFlash(true);
            setTimeout(() => setShowFlash(false), 400);
        }

        playShutter();

        setPhotos(prev => {
            const next = [...prev];
            next[activeSlot] = dataUrl;
            return next;
        });

        if (activeSlot < gridCount - 1) {
            setActiveSlot(prev => prev + 1);
        }
    }, [activeSlot, filter, flashOn, gridCount, mirrored, activeFaceFilter]);

    // Timer-based capture
    const handleCapture = useCallback(() => {
        if (timer === 0) {
            capturePhoto();
            return;
        }

        let count = timer;
        setTimerCount(count);
        playBubble();

        const interval = setInterval(() => {
            count--;
            if (count <= 0) {
                clearInterval(interval);
                setTimerCount(null);
                capturePhoto();
            } else {
                setTimerCount(count);
                playBubble();
            }
        }, 1000);
    }, [timer, capturePhoto]);

    // Auto-capture
    useEffect(() => {
        if (!autoCapture || !cameraReady) return;
        if (photos.filter(Boolean).length >= gridCount) return;

        const timeout = setTimeout(() => {
            handleCapture();
        }, 2000);

        return () => clearTimeout(timeout);
    }, [autoCapture, activeSlot, cameraReady, handleCapture, photos, gridCount]);

    // Live Photo recording
    const handleLivePhoto = useCallback(async () => {
        if (!streamRef.current || isRecordingLive) return;

        setIsRecordingLive(true);
        playBubble();

        try {
            const result = await liveRecorderRef.current.start(streamRef.current, 3000);
            setLivePhotoResult(result);
            playSuccess();
        } catch (err) {
            console.error('Live photo recording failed:', err);
        } finally {
            setIsRecordingLive(false);
        }
    }, [isRecordingLive]);

    // Retake specific slot
    const retakeSlot = (index: number) => {
        playPop();
        setActiveSlot(index);
        setPhotos(prev => {
            const next = [...prev];
            next[index] = '';
            return next;
        });
    };

    const allCaptured = photos.filter(Boolean).length >= gridCount;

    // Proceed to editor
    const goToEditor = () => {
        playSuccess();
        const photoData = {
            photos: photos.slice(0, gridCount),
            frameId,
            frameName: frame?.name || 'Photo',
            gridCount,
            frameColor: frame?.color || '#FFB6C1',
            frameEmoji: frame?.emoji || '✨',
            livePhotoUrl: livePhotoResult?.videoUrl || null,
        };
        sessionStorage.setItem('fotobooth_session', JSON.stringify(photoData));
        router.push('/editor');
    };

    const activeFilterObj = FILTERS.find(f => f.id === filter);

    return (
        <MainLayout>
            <div className="page-header" style={{ marginBottom: '16px' }}>
                <h1 className="page-title" style={{ fontSize: '1.4rem' }}>
                    <span>{frame?.emoji || '📸'}</span>
                    <span className="text-gradient">Camera Studio</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 400, color: 'var(--text-secondary)', marginLeft: '8px' }}>
                        — {frame?.name || 'Photo'}
                    </span>
                </h1>
            </div>

            <div className="studio-container">
                {/* Camera Preview */}
                <div className="studio-preview">
                    <video
                        ref={videoRef}
                        className="studio-video"
                        autoPlay
                        playsInline
                        muted
                        style={{
                            filter: activeFilterObj?.css !== 'none' ? activeFilterObj?.css : undefined,
                            transform: mirrored ? 'scaleX(-1)' : 'none',
                        }}
                    />

                    {/* AR Filter Canvas Overlay */}
                    <canvas
                        ref={arCanvasRef}
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            pointerEvents: 'none',
                            zIndex: 4,
                            transform: mirrored ? 'scaleX(-1)' : 'none',
                        }}
                    />

                    {/* Frame Overlay */}
                    <div className="studio-frame-overlay">
                        <svg width="100%" height="100%" viewBox="0 0 400 530" preserveAspectRatio="none">
                            <defs>
                                <linearGradient id="frameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                    <stop offset="0%" style={{ stopColor: frame?.color || '#FFB6C1', stopOpacity: 0.8 }} />
                                    <stop offset="100%" style={{ stopColor: frame?.color || '#C8A2C8', stopOpacity: 0.6 }} />
                                </linearGradient>
                            </defs>
                            <rect x="4" y="4" width="392" height="522" rx="16" ry="16" fill="none" stroke="url(#frameGrad)" strokeWidth="8" opacity="0.6" />
                            <text x="200" y="520" textAnchor="middle" fill={frame?.color || '#FFB6C1'} fontSize="14" fontWeight="700" opacity="0.5" fontFamily="Caveat, cursive">
                                {frame?.name || 'Fotobooth'} ✨
                            </text>
                        </svg>
                    </div>

                    {/* Live Recording Indicator */}
                    {isRecordingLive && (
                        <div style={{
                            position: 'absolute', top: '16px', left: '16px', zIndex: 20,
                            display: 'flex', alignItems: 'center', gap: '8px',
                            background: 'rgba(255, 50, 50, 0.8)', color: 'white',
                            padding: '6px 14px', borderRadius: 'var(--radius-full)',
                            fontSize: '0.8rem', fontWeight: 600,
                        }}>
                            <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'white', animation: 'pulse-soft 1s infinite' }} />
                            REC • Live Photo
                        </div>
                    )}

                    {/* Timer Overlay */}
                    {timerCount !== null && (
                        <div className="timer-overlay">
                            <div className="timer-count" key={timerCount}>{timerCount}</div>
                        </div>
                    )}

                    {/* Flash Effect */}
                    {showFlash && <div className="studio-flash" />}

                    {/* Camera not available */}
                    {!cameraReady && (
                        <div style={{ textAlign: 'center', color: 'white', padding: '40px' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📸</div>
                            <div style={{ fontSize: '1.1rem', marginBottom: '8px' }}>Requesting Camera Access...</div>
                            <div style={{ fontSize: '0.85rem', opacity: 0.7 }}>Please allow camera permissions</div>
                        </div>
                    )}
                </div>

                {/* Hidden canvas for capture */}
                <canvas ref={canvasRef} style={{ display: 'none' }} />

                {/* Controls Sidebar */}
                <div className="studio-sidebar">
                    {/* Capture Controls */}
                    <div className="capture-controls">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <button
                                className="shutter-btn"
                                onClick={handleCapture}
                                disabled={!cameraReady || allCaptured}
                                style={{ opacity: (!cameraReady || allCaptured) ? 0.5 : 1 }}
                                title="Take Photo"
                            />
                            {/* Live Photo Button */}
                            <button
                                className={`btn-icon ${isRecordingLive ? 'animate-pulse' : ''}`}
                                onClick={handleLivePhoto}
                                disabled={!cameraReady || isRecordingLive}
                                title="Record Live Photo (3s)"
                                style={{
                                    background: isRecordingLive ? '#FF4040' : 'var(--bg-glass)',
                                    color: isRecordingLive ? 'white' : undefined,
                                    width: '48px', height: '48px',
                                }}
                            >
                                {isRecordingLive ? '⏺️' : '🎬'}
                            </button>
                        </div>

                        <div className="capture-options">
                            {[0, 3, 5].map(t => (
                                <button
                                    key={t}
                                    className={`timer-btn ${timer === t ? 'active' : ''}`}
                                    onClick={() => { playPop(); setTimer(t); }}
                                >
                                    {t === 0 ? '⚡ Instant' : `⏱ ${t}s`}
                                </button>
                            ))}
                        </div>

                        <div className="capture-options">
                            <button
                                className={`timer-btn ${flashOn ? 'active' : ''}`}
                                onClick={() => { playPop(); setFlashOn(!flashOn); }}
                            >
                                {flashOn ? '💡 Flash On' : '🌑 Flash Off'}
                            </button>
                            <button
                                className={`timer-btn ${mirrored ? 'active' : ''}`}
                                onClick={() => { playPop(); setMirrored(!mirrored); }}
                            >
                                🪞 Mirror
                            </button>
                            <button
                                className={`timer-btn ${autoCapture ? 'active' : ''}`}
                                onClick={() => { playPop(); setAutoCapture(!autoCapture); }}
                            >
                                🔄 Auto
                            </button>
                        </div>
                    </div>

                    {/* Grid Slots */}
                    <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
                            📷 Photos ({photos.filter(Boolean).length}/{gridCount})
                        </div>
                        <div className="grid-slots" style={{
                            gridTemplateColumns: 'repeat(2, 1fr)',
                        }}>
                            {Array.from({ length: gridCount }).map((_, i) => (
                                <div
                                    key={i}
                                    className={`grid-slot ${photos[i] ? 'captured' : ''} ${activeSlot === i ? 'active' : ''}`}
                                    onClick={() => { if (!photos[i]) { setActiveSlot(i); playPop(); } }}
                                >
                                    {photos[i] ? (
                                        <>
                                            <img src={photos[i]} alt={`Photo ${i + 1}`} />
                                            <button className="grid-slot-retake" onClick={(e) => { e.stopPropagation(); retakeSlot(i); }}>
                                                ↺
                                            </button>
                                        </>
                                    ) : (
                                        <span>{i + 1}</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* AR Face Filters */}
                    <div className="filter-panel">
                        <div className="filter-panel-title">🎭 AR Filters</div>
                        <div className="filter-list">
                            <button
                                className={`filter-thumb ${activeFaceFilter === null ? 'active' : ''}`}
                                onClick={() => { playPop(); setActiveFaceFilter(null); }}
                                style={{ background: 'var(--pink-light)' }}
                                title="No AR Filter"
                            >
                                <span style={{ fontSize: '1.4rem' }}>❌</span>
                                <span className="filter-thumb-label">None</span>
                            </button>
                            {FACE_FILTERS.map(f => (
                                <button
                                    key={f.id}
                                    className={`filter-thumb ${activeFaceFilter === f.id ? 'active' : ''}`}
                                    onClick={() => { playPop(); setActiveFaceFilter(f.id); }}
                                    style={{ background: 'var(--lilac-light)' }}
                                    title={f.description}
                                >
                                    <span style={{ fontSize: '1.4rem' }}>{f.emoji}</span>
                                    <span className="filter-thumb-label">{f.name}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* CSS Filters */}
                    <div className="filter-panel">
                        <div className="filter-panel-title">🎨 Color Filters</div>
                        <div className="filter-list">
                            {FILTERS.map(f => (
                                <button
                                    key={f.id}
                                    className={`filter-thumb ${filter === f.id ? 'active' : ''}`}
                                    onClick={() => { playPop(); setFilter(f.id); }}
                                    style={{
                                        background: f.id === 'none' ? 'var(--pink-light)' :
                                            f.id === 'vintage' ? '#F5E6D3' :
                                                f.id === 'bw' ? '#E5E5E5' :
                                                    f.id === 'blush' ? '#FFE4EC' :
                                                        f.id === 'cool' ? '#E0EFFF' :
                                                            f.id === 'warm' ? '#FFF0E0' :
                                                                'var(--lilac-light)',
                                    }}
                                    title={f.label}
                                >
                                    <span style={{ fontSize: '1.4rem' }}>{f.emoji}</span>
                                    <span className="filter-thumb-label">{f.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Live Photo Result */}
                    {livePhotoResult && (
                        <div style={{
                            padding: '12px', background: 'var(--pink-light)',
                            borderRadius: 'var(--radius-md)', textAlign: 'center',
                        }}>
                            <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: '8px' }}>
                                🎬 Live Photo Ready! ({Math.round(livePhotoResult.duration / 1000)}s)
                            </div>
                            <a
                                href={livePhotoResult.videoUrl}
                                download={`live-photo-${Date.now()}.webm`}
                                className="btn-secondary"
                                style={{ fontSize: '0.78rem' }}
                            >
                                📥 Download WebM
                            </a>
                        </div>
                    )}

                    {/* Continue to Editor button */}
                    {allCaptured && (
                        <button className="btn-primary animate-pop" onClick={goToEditor} style={{ width: '100%', padding: '16px' }}>
                            <span>🎨</span>
                            <span>Decorate & Edit</span>
                            <span>→</span>
                        </button>
                    )}
                </div>
            </div>
        </MainLayout>
    );
}

export default function StudioPage() {
    return (
        <Suspense fallback={
            <MainLayout>
                <div className="empty-state">
                    <div className="empty-state-icon animate-float">📸</div>
                    <div className="empty-state-text">Loading Camera Studio...</div>
                </div>
            </MainLayout>
        }>
            <StudioContent />
        </Suspense>
    );
}
