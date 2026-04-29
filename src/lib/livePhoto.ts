/**
 * Live Photo Recorder
 * 
 * Records video from a media stream as WebM, 
 * and can export as animated GIF frames.
 * Uses the MediaRecorder API.
 */

export type RecordingState = 'idle' | 'recording' | 'processing';

export interface LivePhotoResult {
    videoBlob: Blob;
    videoUrl: string;
    duration: number;
    mimeType: string;
}

/**
 * Create a LivePhoto recorder from a video element's stream
 */
export class LivePhotoRecorder {
    private mediaRecorder: MediaRecorder | null = null;
    private chunks: Blob[] = [];
    private startTime = 0;
    private _state: RecordingState = 'idle';

    get state(): RecordingState {
        return this._state;
    }

    /**
     * Start recording from a video stream
     * @param stream MediaStream from getUserMedia/canvas
     * @param maxDuration Maximum recording duration in ms (default 3000ms)
     */
    start(stream: MediaStream, maxDuration = 3000): Promise<LivePhotoResult> {
        if (this._state !== 'idle') {
            return Promise.reject(new Error('Already recording'));
        }

        return new Promise((resolve, reject) => {
            this.chunks = [];
            this._state = 'recording';

            // Determine supported codec
            const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
                ? 'video/webm;codecs=vp9'
                : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
                    ? 'video/webm;codecs=vp8'
                    : 'video/webm';

            try {
                this.mediaRecorder = new MediaRecorder(stream, {
                    mimeType,
                    videoBitsPerSecond: 2_500_000, // 2.5 Mbps for good quality
                });
            } catch (err) {
                this._state = 'idle';
                reject(err);
                return;
            }

            this.mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    this.chunks.push(e.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                this._state = 'processing';
                const duration = Date.now() - this.startTime;
                const blob = new Blob(this.chunks, { type: mimeType });
                const url = URL.createObjectURL(blob);

                this._state = 'idle';
                resolve({
                    videoBlob: blob,
                    videoUrl: url,
                    duration,
                    mimeType,
                });
            };

            this.mediaRecorder.onerror = (e) => {
                this._state = 'idle';
                reject(e);
            };

            this.startTime = Date.now();
            this.mediaRecorder.start(100); // Collect data every 100ms

            // Auto-stop after max duration
            setTimeout(() => {
                if (this._state === 'recording') {
                    this.stop();
                }
            }, maxDuration);
        });
    }

    /**
     * Stop recording
     */
    stop(): void {
        if (this.mediaRecorder && this._state === 'recording') {
            this.mediaRecorder.stop();
        }
    }

    /**
     * Check if MediaRecorder is supported
     */
    static isSupported(): boolean {
        return typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/webm');
    }
}

/**
 * Record a "Live Photo" from a canvas element
 * This captures the canvas at 30fps as a video
 */
export function recordCanvasAsVideo(
    canvas: HTMLCanvasElement,
    durationMs = 3000
): Promise<LivePhotoResult> {
    const stream = canvas.captureStream(30); // 30 FPS
    const recorder = new LivePhotoRecorder();
    return recorder.start(stream, durationMs);
}
