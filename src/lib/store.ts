// Simple client-side state management
// Photos, favorites, and session data stored in localStorage

export interface CapturedPhoto {
    id: string;
    dataUrl: string;
    timestamp: number;
    frameId: string;
    frameName: string;
}

export interface GalleryItem {
    id: string;
    compositeDataUrl: string;
    photos: string[]; // individual photo data URLs
    frameId: string;
    frameName: string;
    timestamp: number;
}

// Favorites
export function getFavorites(): string[] {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem('fotobooth_favorites');
    return raw ? JSON.parse(raw) : [];
}

export function toggleFavorite(frameId: string): boolean {
    const favs = getFavorites();
    const idx = favs.indexOf(frameId);
    if (idx >= 0) {
        favs.splice(idx, 1);
        localStorage.setItem('fotobooth_favorites', JSON.stringify(favs));
        return false;
    } else {
        favs.push(frameId);
        localStorage.setItem('fotobooth_favorites', JSON.stringify(favs));
        return true;
    }
}

export function isFavorite(frameId: string): boolean {
    return getFavorites().includes(frameId);
}

// Gallery
export function getGallery(): GalleryItem[] {
    if (typeof window === 'undefined') return [];
    const raw = localStorage.getItem('fotobooth_gallery');
    return raw ? JSON.parse(raw) : [];
}

export function addToGallery(item: GalleryItem) {
    const gallery = getGallery();
    gallery.unshift(item);
    localStorage.setItem('fotobooth_gallery', JSON.stringify(gallery));
}

export function removeFromGallery(id: string) {
    const gallery = getGallery().filter(g => g.id !== id);
    localStorage.setItem('fotobooth_gallery', JSON.stringify(gallery));
}
