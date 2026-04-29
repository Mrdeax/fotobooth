'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import MainLayout from '@/components/layout/MainLayout';
import { playPop, playBubble, playSuccess } from '@/lib/sounds';
import { addToGallery, type GalleryItem } from '@/lib/store';
import { renderHighRes, downloadCanvas, loadImage, drawCoverImage, processFrameOverlay, type ExportFormat, type ExportConfig, EXPORT_SIZES, DISPLAY_SIZES } from '@/lib/export';
import { renderThemedFrame } from '@/lib/frameRenderer';
import { v4 as uuidv4 } from 'uuid';
import * as fabric from 'fabric';

// Sticker categories
const STICKERS = {
    'Ribbons & Bows': ['🎀', '🪢', '💝', '🎗️', '🏵️', '💮', '🌺', '🌻'],
    'Hearts & Love': ['❤️', '💕', '💖', '💗', '💘', '💓', '💞', '🩷'],
    'Stars & Sparkles': ['⭐', '🌟', '✨', '💫', '🌠', '🔆', '✦', '⚡'],
    'Cute Animals': ['🐱', '🐰', '🐻', '🦋', '🐶', '🦊', '🐼', '🐧'],
    'Food & Drinks': ['🧁', '🍰', '🍓', '🍡', '🧋', '🍩', '🍪', '🍬'],
    'K-Pop & Music': ['🎤', '🎵', '🎶', '🎧', '🎸', '💿', '📀', '🎹'],
    'Text & Symbols': ['💯', '🔥', '💋', '👑', '💎', '🌈', '☁️', '🌙'],
};

// Brush colors
const BRUSH_COLORS = [
    '#FF85A2', '#FFB6C1', '#FF4A6E', '#C8A2C8', '#B5D8F7',
    '#FFDAB9', '#FFD700', '#FF6B6B', '#4ECDC4', '#FFFFFF',
    '#2C2C2C', '#A855F7',
];

interface DrawPoint {
    x: number;
    y: number;
}

interface DrawStroke {
    points: DrawPoint[];
    color: string;
    width: number;
}

type EditorTool = 'select' | 'sticker' | 'draw' | 'text' | 'adjust';

export default function EditorPage() {
    const router = useRouter();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fabricCanvasRef = useRef<HTMLCanvasElement>(null);
    const fabricInstanceRef = useRef<fabric.Canvas | null>(null);
    const [sessionData, setSessionData] = useState<any>(null);
    const [photos, setPhotos] = useState<string[]>([]);
    const [strokes, setStrokes] = useState<DrawStroke[]>([]);
    const [currentStroke, setCurrentStroke] = useState<DrawStroke | null>(null);
    const [tool, setTool] = useState<EditorTool>('sticker');
    const [brushColor, setBrushColor] = useState('#FF85A2');
    const [brushSize, setBrushSize] = useState(4);
    const [selectedSticker, setSelectedSticker] = useState<string | null>(null);
    const [stickerCategory, setStickerCategory] = useState(Object.keys(STICKERS)[0]);
    const [exportFormat, setExportFormat] = useState<ExportFormat>('strip');
    const [isDrawing, setIsDrawing] = useState(false);
    const [canvasSize, setCanvasSize] = useState({ width: 600, height: 1800 });
    const [isExporting, setIsExporting] = useState(false);
    const [includeQR, setIncludeQR] = useState(false);
    const [loadedImages, setLoadedImages] = useState<(HTMLImageElement | null)[]>([]);

    // Pan/Drag Adjust state
    const [photoOffsets, setPhotoOffsets] = useState<Array<{ x: number; y: number }>>([]);
    const [photoScales, setPhotoScales] = useState<number[]>([]);
    const isDraggingPhotoRef = useRef(false);
    const dragPhotoIndexRef = useRef<number>(-1);
    const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
    const dragStartOffsetRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
    const cachedSlotsRef = useRef<Array<{ x: number; y: number; w: number; h: number; rotation?: number }>>([]);

    // Load session data
    useEffect(() => {
        const data = sessionStorage.getItem('fotobooth_session');
        if (data) {
            const parsed = JSON.parse(data);
            setSessionData(parsed);
            setPhotos(parsed.photos || []);

            // Set canvas size based on grid count
            if (parsed.gridCount <= 2) {
                setCanvasSize({ width: 600, height: 1800 });
                setExportFormat('strip');
            } else {
                setCanvasSize({ width: 1200, height: 1800 });
                setExportFormat('postcard');
            }
        }
    }, []);

    // Preload images when photos change
    useEffect(() => {
        if (!photos.length) return;
        let cancelled = false;

        async function preload() {
            const images = await Promise.all(
                photos.map(async (photo) => {
                    if (!photo) return null;
                    try {
                        return await loadImage(photo);
                    } catch {
                        return null;
                    }
                })
            );
            if (!cancelled) setLoadedImages(images);
        }
        preload();

        return () => { cancelled = true; };
    }, [photos]);

    // Helper to sync Fabric canvas dimensions to the background canvas
    const syncFabricSize = useCallback(() => {
        const fc = fabricInstanceRef.current;
        const bgCanvas = canvasRef.current;
        if (!fc || !bgCanvas) return;

        const rect = bgCanvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;

        // Set Fabric internal resolution to match the logical canvas
        fc.setDimensions({ width: canvasSize.width, height: canvasSize.height });

        // Style the Fabric wrapper (canvas-container) to overlay the bg canvas
        const wrapperEl = fc.wrapperEl;
        if (wrapperEl) {
            wrapperEl.style.position = 'absolute';
            wrapperEl.style.top = '0';
            wrapperEl.style.left = '0';
            wrapperEl.style.width = `${rect.width}px`;
            wrapperEl.style.height = `${rect.height}px`;
            wrapperEl.style.pointerEvents = (tool === 'draw' || tool === 'adjust') ? 'none' : 'auto';
        }

        // CSS-size both the lower and upper canvases to match the display
        const lowerCanvas = fc.lowerCanvasEl;
        const upperCanvas = fc.upperCanvasEl;
        if (lowerCanvas) {
            lowerCanvas.style.width = `${rect.width}px`;
            lowerCanvas.style.height = `${rect.height}px`;
        }
        if (upperCanvas) {
            upperCanvas.style.width = `${rect.width}px`;
            upperCanvas.style.height = `${rect.height}px`;
        }

        fc.renderAll();
    }, [canvasSize, tool]);

    // Initialize Fabric.js canvas — deferred until bg canvas is ready
    useEffect(() => {
        if (!fabricCanvasRef.current || fabricInstanceRef.current) return;
        // Only init after session data is loaded (bg canvas has dimensions)
        if (!sessionData) return;

        const fc = new fabric.Canvas(fabricCanvasRef.current, {
            selection: true,
            preserveObjectStacking: true,
            allowTouchScrolling: false,
        });

        // Default control styles for all new objects
        fabric.FabricObject.prototype.set({
            transparentCorners: false,
            cornerColor: '#FF85A2',
            cornerStrokeColor: '#FF4A6E',
            borderColor: '#FF85A2',
            cornerSize: 12,
            cornerStyle: 'circle',
            borderDashArray: [4, 4],
            padding: 8,
        });

        fabricInstanceRef.current = fc;

        return () => {
            fc.dispose();
            fabricInstanceRef.current = null;
        };
    }, [sessionData]); // eslint-disable-line react-hooks/exhaustive-deps

    // Sync Fabric canvas size whenever dependencies change
    useEffect(() => {
        if (!fabricInstanceRef.current) return;

        // Use rAF + short delay to ensure the background canvas has laid out
        let rafId: number;
        const doSync = () => {
            rafId = requestAnimationFrame(() => {
                syncFabricSize();
            });
        };

        // Initial sync with delay for DOM layout
        const timer = setTimeout(doSync, 50);

        // Also observe bg canvas resizes
        const bgCanvas = canvasRef.current;
        let observer: ResizeObserver | null = null;
        if (bgCanvas) {
            observer = new ResizeObserver(() => {
                syncFabricSize();
            });
            observer.observe(bgCanvas);
        }

        return () => {
            clearTimeout(timer);
            cancelAnimationFrame(rafId);
            observer?.disconnect();
        };
    }, [syncFabricSize, canvasSize, loadedImages]);

    // Toggle Fabric.js interactivity based on tool
    useEffect(() => {
        const fc = fabricInstanceRef.current;
        if (!fc) return;

        const shouldDisableFabric = tool === 'draw' || tool === 'adjust';

        if (shouldDisableFabric) {
            fc.selection = false;
            fc.forEachObject((obj) => {
                obj.selectable = false;
                obj.evented = false;
            });
            if (fc.wrapperEl) {
                fc.wrapperEl.style.pointerEvents = 'none';
            }
        } else {
            fc.selection = true;
            fc.forEachObject((obj) => {
                obj.selectable = true;
                obj.evented = true;
            });
            if (fc.wrapperEl) {
                fc.wrapperEl.style.pointerEvents = 'auto';
            }
        }
        fc.renderAll();
    }, [tool]);

    // Add sticker to Fabric canvas
    const addStickerToCanvas = useCallback((emoji: string) => {
        const fc = fabricInstanceRef.current;
        if (!fc) return;

        playBubble();

        const stickerText = new fabric.FabricText(emoji, {
            left: canvasSize.width / 2,
            top: canvasSize.height / 2,
            fontSize: 64,
            originX: 'center',
            originY: 'center',
            // Enable full control
            hasControls: true,
            hasBorders: true,
            lockUniScaling: false,
            // Style controls
            transparentCorners: false,
            cornerColor: '#FF85A2',
            cornerStrokeColor: '#FF4A6E',
            borderColor: '#FF85A2',
            cornerSize: 14,
            cornerStyle: 'circle',
            borderDashArray: [4, 4],
            padding: 10,
        });

        fc.add(stickerText);
        fc.setActiveObject(stickerText);
        fc.renderAll();
    }, [canvasSize]);

    // Render background canvas — frame + photos + doodles
    const renderCanvas = useCallback(async () => {
        const canvas = canvasRef.current;
        if (!canvas || !sessionData) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const { width, height } = canvasSize;
        canvas.width = width;
        canvas.height = height;

        const gridCount = sessionData.gridCount || 4;

        // Initialize photoOffsets and photoScales if needed
        if (photoOffsets.length < gridCount) {
            setPhotoOffsets(prev => {
                const next = [...prev];
                while (next.length < gridCount) next.push({ x: 0.5, y: 0.5 });
                return next;
            });
        }
        if (photoScales.length < gridCount) {
            setPhotoScales(prev => {
                const next = [...prev];
                while (next.length < gridCount) next.push(1);
                return next;
            });
        }

        // Fetch frame def dynamically to get SVG/BG URL if any
        let premiumSvgUrl: string | undefined;
        let premiumBgUrl: string | undefined;
        let premiumBgSlots: Array<{ x: number; y: number; w: number; h: number; rotation?: number }> | undefined;
        try {
            const framesModule = await import('@/lib/frames');
            const frameDef = framesModule.getFrameById(sessionData.frameId);
            premiumSvgUrl = frameDef?.premiumSvg?.url;
            premiumBgUrl = frameDef?.premiumBg?.url;
            if (frameDef?.premiumBg) {
                const origW = frameDef.premiumBg.originalWidth;
                const origH = frameDef.premiumBg.originalHeight;
                // Override canvas size to match frame's aspect ratio (width=600)
                const correctHeight = Math.round(600 * (origH / origW));
                if (height !== correctHeight) {
                    setCanvasSize({ width: 600, height: correctHeight });
                    return; // Will re-render with correct size
                }
                premiumBgSlots = frameDef.premiumBg.slots.map(s => ({
                    x: s.x * (width / origW),
                    y: s.y * (height / origH),
                    w: s.width * (width / origW),
                    h: s.height * (height / origH),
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
            // Render themed frame background, decorations, and get slot positions
            slots = await renderThemedFrame(
                ctx, width, height,
                sessionData.frameId || 'coq-1',
                gridCount,
                sessionData.frameName || 'Fotobooth',
                sessionData.frameColor || '#FFB6C1',
                premiumSvgUrl
            );
        }

        // Cache slots for hit-testing in adjust mode
        cachedSlotsRef.current = slots;

        // Draw photos into the themed slots
        loadedImages.forEach((img, i) => {
            if (!img || i >= gridCount || !slots[i]) return;
            const slot = slots[i];
            const offset = photoOffsets[i] ?? { x: 0.5, y: 0.5 };
            const scale = photoScales[i] ?? 1;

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
            drawCoverImage(ctx, img, slot.x, slot.y, slot.w, slot.h, borderRadius, offset.x, offset.y, scale);
            ctx.restore();
        });

        // Draw JPEG/PNG frame overlay on top (white → transparent)
        if (premiumBgUrl) {
            try {
                const overlay = await processFrameOverlay(premiumBgUrl);
                ctx.drawImage(overlay, 0, 0, width, height);
            } catch (e) {
                console.error('Failed to draw frame overlay', e);
            }
        }

        // If it's a premium SVG, draw the SVG on top
        if (premiumSvgUrl) {
            try {
                const img = await loadImage(premiumSvgUrl);
                ctx.drawImage(img, 0, 0, width, height);
            } catch (e) {
                console.error("Failed to draw SVG overlay", e);
            }
        }

        // Draw strokes (doodles)
        strokes.forEach(stroke => {
            if (stroke.points.length < 2) return;
            ctx.beginPath();
            ctx.strokeStyle = stroke.color;
            ctx.lineWidth = stroke.width;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
            for (let i = 1; i < stroke.points.length; i++) {
                ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
            }
            ctx.stroke();
        });

        // NOTE: Stickers are now on the Fabric.js overlay canvas, not drawn here
    }, [loadedImages, sessionData, canvasSize, strokes, photoOffsets, photoScales]);

    // Re-render when state changes
    useEffect(() => {
        renderCanvas();
    }, [renderCanvas]);

    // Canvas interaction handlers (for doodle tool only)
    const getCanvasPos = (e: React.MouseEvent): { x: number; y: number } => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY,
        };
    };

    const handleCanvasMouseDown = (e: React.MouseEvent) => {
        if (tool !== 'draw') return;

        const pos = getCanvasPos(e);
        setIsDrawing(true);
        setCurrentStroke({
            points: [pos],
            color: brushColor,
            width: brushSize,
        });
    };

    const handleCanvasMouseMove = (e: React.MouseEvent) => {
        if (tool === 'draw' && isDrawing && currentStroke) {
            const pos = getCanvasPos(e);
            setCurrentStroke(prev => prev ? {
                ...prev,
                points: [...prev.points, pos],
            } : null);

            // Draw current stroke in real-time
            const canvas = canvasRef.current;
            if (canvas) {
                const ctx = canvas.getContext('2d');
                if (ctx && currentStroke.points.length > 0) {
                    const lastPoint = currentStroke.points[currentStroke.points.length - 1];
                    ctx.beginPath();
                    ctx.strokeStyle = brushColor;
                    ctx.lineWidth = brushSize;
                    ctx.lineCap = 'round';
                    ctx.moveTo(lastPoint.x, lastPoint.y);
                    ctx.lineTo(pos.x, pos.y);
                    ctx.stroke();
                }
            }
        }
    };

    const handleCanvasMouseUp = () => {
        if (tool === 'adjust') {
            isDraggingPhotoRef.current = false;
            dragPhotoIndexRef.current = -1;
            return;
        }
        if (!isDrawing || tool !== 'draw') return;
        setIsDrawing(false);
        if (currentStroke && currentStroke.points.length > 1) {
            setStrokes(s => [...s, currentStroke]);
        }
        setCurrentStroke(null);
    };

    // --- Adjust Tool: get canvas-space coordinates from mouse/touch event ---
    const getAdjustPos = (e: React.MouseEvent | React.TouchEvent): { x: number; y: number } => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        let clientX: number, clientY: number;
        if ('touches' in e) {
            clientX = e.touches[0]?.clientX ?? 0;
            clientY = e.touches[0]?.clientY ?? 0;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }
        return {
            x: (clientX - rect.left) * scaleX,
            y: (clientY - rect.top) * scaleY,
        };
    };

    // Hit test: which slot index is the pointer inside?
    const hitTestSlot = (px: number, py: number): number => {
        const slots = cachedSlotsRef.current;
        for (let i = 0; i < slots.length; i++) {
            const s = slots[i];
            if (px >= s.x && px <= s.x + s.w && py >= s.y && py <= s.y + s.h) return i;
        }
        return -1;
    };

    // Sensitivity: how many pixels of drag = full 0→1 offset change
    // We want about 300 display-px of dragging to pan from edge to edge
    const DRAG_SENSITIVITY = 400;

    const handleAdjustPointerDown = (e: React.MouseEvent | React.TouchEvent) => {
        if (tool !== 'adjust') return;
        const pos = getAdjustPos(e);
        const idx = hitTestSlot(pos.x, pos.y);
        if (idx < 0) return;
        isDraggingPhotoRef.current = true;
        dragPhotoIndexRef.current = idx;
        dragStartRef.current = pos;
        dragStartOffsetRef.current = { ...photoOffsets[idx] ?? { x: 0.5, y: 0.5 } };
    };

    const handleAdjustPointerMove = (e: React.MouseEvent | React.TouchEvent) => {
        if (tool !== 'adjust' || !isDraggingPhotoRef.current) return;
        const pos = getAdjustPos(e);
        const idx = dragPhotoIndexRef.current;
        if (idx < 0) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const displayScale = canvas.width / rect.width;

        const dx = (pos.x - dragStartRef.current.x) / (DRAG_SENSITIVITY * displayScale);
        const dy = (pos.y - dragStartRef.current.y) / (DRAG_SENSITIVITY * displayScale);

        // Invert: dragging right means moving crop window left (lower offsetX)
        const newX = Math.max(0, Math.min(1, dragStartOffsetRef.current.x - dx));
        const newY = Math.max(0, Math.min(1, dragStartOffsetRef.current.y - dy));

        setPhotoOffsets(prev => {
            const next = [...prev];
            next[idx] = { x: newX, y: newY };
            return next;
        });
    };

    const handleAdjustPointerUp = () => {
        isDraggingPhotoRef.current = false;
        dragPhotoIndexRef.current = -1;
    };

    // Scroll-to-zoom handler
    const handleAdjustWheel = (e: React.WheelEvent) => {
        if (tool !== 'adjust') return;
        e.preventDefault();
        const pos = getAdjustPos(e);
        const idx = hitTestSlot(pos.x, pos.y);
        if (idx < 0) return;

        const delta = e.deltaY > 0 ? -0.1 : 0.1;
        setPhotoScales(prev => {
            const next = [...prev];
            next[idx] = Math.max(1, Math.min(3, (next[idx] ?? 1) + delta));
            return next;
        });
    };
    // Undo
    const handleUndo = () => {
        playPop();
        if (tool === 'draw' && strokes.length > 0) {
            setStrokes(prev => prev.slice(0, -1));
        } else {
            // Remove last Fabric object (sticker)
            const fc = fabricInstanceRef.current;
            if (fc) {
                const objects = fc.getObjects();
                if (objects.length > 0) {
                    const lastObj = objects[objects.length - 1];
                    fc.remove(lastObj);
                    fc.renderAll();
                }
            }
        }
    };

    // Extract stickers from Fabric canvas for export
    const extractFabricStickers = (): Array<{ emoji: string; x: number; y: number; size: number; rotation: number; scaleX: number; scaleY: number }> => {
        const fc = fabricInstanceRef.current;
        if (!fc) return [];

        return fc.getObjects().map((obj) => {
            const textObj = obj as fabric.FabricText;
            return {
                emoji: textObj.text || '',
                x: (textObj.left ?? 0),
                y: (textObj.top ?? 0),
                size: textObj.fontSize ?? 64,
                rotation: textObj.angle ?? 0,
                scaleX: textObj.scaleX ?? 1,
                scaleY: textObj.scaleY ?? 1,
            };
        });
    };

    // Export — uses the new HD export utility
    const handleExport = async () => {
        if (!sessionData) return;
        setIsExporting(true);

        try {
            const config: ExportConfig = {
                format: exportFormat,
                includeQR,
                qrUrl: includeQR ? `https://fotobooth.app/live/${uuidv4().slice(0, 8)}` : undefined,
            };

            // Extract sticker data from Fabric canvas
            const fabricStickers = extractFabricStickers();

            const exportCanvas = await renderHighRes(
                photos,
                sessionData,
                fabricStickers,
                strokes,
                config,
                canvasSize, // pass current editor canvas size for coordinate scaling
                photoOffsets.map((o, i) => ({ ...o, scale: photoScales[i] ?? 1 }))
            );

            playSuccess();

            // Download
            const filename = `fotobooth-${sessionData.frameName || 'photo'}-${Date.now()}.png`;
            downloadCanvas(exportCanvas, filename);

            // Save to gallery
            const galleryItem: GalleryItem = {
                id: uuidv4(),
                compositeDataUrl: exportCanvas.toDataURL('image/jpeg', 0.85),
                photos: photos,
                frameId: sessionData.frameId || '',
                frameName: sessionData.frameName || 'Photo',
                timestamp: Date.now(),
            };
            addToGallery(galleryItem);

            playSuccess();
        } catch (err) {
            console.error('Export failed:', err);
        } finally {
            setIsExporting(false);
        }
    };

    if (!sessionData) {
        return (
            <MainLayout>
                <div className="empty-state">
                    <div className="empty-state-icon animate-float">🎨</div>
                    <div className="empty-state-text">No photos to edit! Take photos first.</div>
                    <button className="btn-primary" onClick={() => router.push('/')}>
                        Go to Dashboard
                    </button>
                </div>
            </MainLayout>
        );
    }

    return (
        <MainLayout>
            <div className="page-header" style={{ marginBottom: '12px' }}>
                <h1 className="page-title" style={{ fontSize: '1.4rem' }}>
                    <span>🎨</span>
                    <span className="text-gradient">Decorate & Doodle</span>
                </h1>
                <p className="page-subtitle">Add stickers, draw, and make it cute! ✨</p>
            </div>

            <div className="editor-container">
                {/* Canvas Area */}
                <div className="editor-canvas-wrapper">
                    <div className="editor-canvas-inner" style={{ position: 'relative', display: 'inline-block' }}>
                        {/* Blinking adjust hint */}
                        {tool === 'adjust' && !isDraggingPhotoRef.current && (
                            <div className="adjust-hint">Tahan & Geser untuk Menyesuaikan ↔️↕️</div>
                        )}
                        {/* Background canvas (frame + photos + doodles) */}
                        <canvas
                            ref={canvasRef}
                            style={{
                                cursor: tool === 'adjust'
                                    ? (isDraggingPhotoRef.current ? 'grabbing' : 'grab')
                                    : tool === 'draw' ? 'crosshair' : 'default',
                                display: 'block',
                            }}
                            onMouseDown={(e) => { handleCanvasMouseDown(e); handleAdjustPointerDown(e); }}
                            onMouseMove={(e) => { handleCanvasMouseMove(e); handleAdjustPointerMove(e); }}
                            onMouseUp={() => { handleCanvasMouseUp(); handleAdjustPointerUp(); }}
                            onMouseLeave={() => { handleCanvasMouseUp(); handleAdjustPointerUp(); }}
                            onTouchStart={(e) => { handleAdjustPointerDown(e); }}
                            onTouchMove={(e) => { handleAdjustPointerMove(e); }}
                            onTouchEnd={() => { handleAdjustPointerUp(); }}
                            onWheel={handleAdjustWheel}
                        />
                        {/* Fabric.js overlay canvas for interactive stickers */}
                        <canvas ref={fabricCanvasRef} />
                    </div>
                </div>

                {/* Tools Sidebar */}
                <div className="editor-tools">
                    {/* Tool Tabs */}
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '4px' }}>
                        {[
                            { id: 'adjust' as EditorTool, label: '✋ Adjust' },
                            { id: 'sticker' as EditorTool, label: '🎀 Stickers' },
                            { id: 'draw' as EditorTool, label: '✏️ Doodle' },
                        ].map(t => (
                            <button
                                key={t.id}
                                className={`timer-btn ${tool === t.id ? 'active' : ''}`}
                                onClick={() => { playPop(); setTool(t.id); }}
                                style={{ flex: 1 }}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    {/* Adjust Panel */}
                    {tool === 'adjust' && (
                        <div className="tool-section">
                            <div className="tool-section-title">✋ Adjust Photo Position & Zoom</div>
                            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                                Klik & tahan foto lalu geser untuk menyesuaikan posisi. Gunakan scroll mouse atau slider di bawah untuk zoom. 📸
                            </p>

                            {/* Per-photo zoom sliders */}
                            <div style={{ marginTop: '12px' }}>
                                <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px', display: 'block' }}>
                                    🔍 Zoom per Foto
                                </label>
                                {photoScales.slice(0, sessionData?.gridCount || 4).map((scale, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', minWidth: '50px' }}>Foto {i + 1}</span>
                                        <input
                                            type="range"
                                            min="1"
                                            max="3"
                                            step="0.05"
                                            value={scale}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                setPhotoScales(prev => {
                                                    const next = [...prev];
                                                    next[i] = val;
                                                    return next;
                                                });
                                            }}
                                            className="brush-size-slider"
                                            style={{ flex: 1 }}
                                        />
                                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', minWidth: '35px' }}>{scale.toFixed(1)}×</span>
                                    </div>
                                ))}
                            </div>

                            <button
                                className="btn-secondary"
                                onClick={() => {
                                    playPop();
                                    setPhotoOffsets(prev => prev.map(() => ({ x: 0.5, y: 0.5 })));
                                    setPhotoScales(prev => prev.map(() => 1));
                                }}
                                style={{ width: '100%', marginTop: '12px' }}
                            >
                                🔄 Reset All
                            </button>
                        </div>
                    )}

                    {/* Sticker Panel */}
                    {tool === 'sticker' && (
                        <div className="tool-section">
                            <div className="tool-section-title">🎀 Digital Stickers</div>

                            {/* Category tabs */}
                            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '12px' }}>
                                {Object.keys(STICKERS).map(cat => (
                                    <button
                                        key={cat}
                                        className={`timer-btn ${stickerCategory === cat ? 'active' : ''}`}
                                        onClick={() => { playPop(); setStickerCategory(cat); }}
                                        style={{ fontSize: '0.72rem', padding: '4px 10px' }}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>

                            {/* Sticker grid */}
                            <div className="sticker-grid">
                                {STICKERS[stickerCategory as keyof typeof STICKERS]?.map((emoji, i) => (
                                    <button
                                        key={i}
                                        className={`sticker-item ${selectedSticker === emoji ? 'active' : ''}`}
                                        style={{
                                            border: selectedSticker === emoji ? '2px solid var(--pink-deep)' : undefined,
                                            background: selectedSticker === emoji ? 'var(--pink-blush)' : undefined,
                                        }}
                                        onClick={() => {
                                            playBubble();
                                            // Add directly to Fabric canvas
                                            addStickerToCanvas(emoji);
                                            setSelectedSticker(emoji);
                                        }}
                                    >
                                        {emoji}
                                    </button>
                                ))}
                            </div>
                            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '8px', textAlign: 'center' }}>
                                Click a sticker to add it. Drag, resize & rotate on canvas! 🎀
                            </p>
                        </div>
                    )}

                    {/* Draw Panel */}
                    {tool === 'draw' && (
                        <div className="tool-section">
                            <div className="tool-section-title">✨ Glitter Pen</div>
                            <div className="brush-controls">
                                <div>
                                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
                                        Color
                                    </label>
                                    <div className="color-picker-row">
                                        {BRUSH_COLORS.map(color => (
                                            <button
                                                key={color}
                                                className={`color-swatch ${brushColor === color ? 'active' : ''}`}
                                                style={{ background: color }}
                                                onClick={() => { playPop(); setBrushColor(color); }}
                                            />
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <label style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px', display: 'block' }}>
                                        Size: {brushSize}px
                                    </label>
                                    <input
                                        type="range"
                                        min="1"
                                        max="20"
                                        value={brushSize}
                                        onChange={(e) => setBrushSize(Number(e.target.value))}
                                        className="brush-size-slider"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Undo */}
                    <button className="btn-secondary" onClick={handleUndo} style={{ width: '100%' }}>
                        ↺ Undo Last
                    </button>

                    {/* Export Options */}
                    <div className="tool-section">
                        <div className="tool-section-title">📥 Export</div>
                        <div style={{ display: 'flex', gap: '6px', marginBottom: '12px', flexWrap: 'wrap' }}>
                            <button
                                className={`timer-btn ${exportFormat === 'strip' ? 'active' : ''}`}
                                onClick={() => {
                                    playPop();
                                    setExportFormat('strip');
                                    setCanvasSize({ width: 600, height: 1800 });
                                }}
                                style={{ flex: 1, minWidth: '80px' }}
                            >
                                📏 Strip 2×6&quot;
                            </button>
                            <button
                                className={`timer-btn ${exportFormat === 'postcard' ? 'active' : ''}`}
                                onClick={() => {
                                    playPop();
                                    setExportFormat('postcard');
                                    setCanvasSize({ width: 1200, height: 1800 });
                                }}
                                style={{ flex: 1, minWidth: '80px' }}
                            >
                                📮 Postcard 4×6&quot;
                            </button>
                            <button
                                className={`timer-btn ${exportFormat === 'full' ? 'active' : ''}`}
                                onClick={() => {
                                    playPop();
                                    setExportFormat('full');
                                    setCanvasSize({ width: 1200, height: 1600 });
                                }}
                                style={{ flex: 1, minWidth: '80px' }}
                            >
                                🖼️ Full Frame
                            </button>
                        </div>

                        {/* QR Code Toggle */}
                        <button
                            className={`timer-btn ${includeQR ? 'active' : ''}`}
                            onClick={() => { playPop(); setIncludeQR(!includeQR); }}
                            style={{ width: '100%', marginBottom: '12px' }}
                        >
                            {includeQR ? '📲 QR Code: ON' : '📲 QR Code: OFF'}
                        </button>

                        <button
                            className="btn-primary"
                            onClick={handleExport}
                            disabled={isExporting}
                            style={{ width: '100%', opacity: isExporting ? 0.7 : 1 }}
                        >
                            {isExporting ? '⏳ Rendering HD...' : '📥 Download High-Res PNG'}
                        </button>

                        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '8px', textAlign: 'center' }}>
                            300 DPI • {EXPORT_SIZES[exportFormat].label} • {EXPORT_SIZES[exportFormat].width}×{EXPORT_SIZES[exportFormat].height}px • Saved to Gallery
                        </p>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}
