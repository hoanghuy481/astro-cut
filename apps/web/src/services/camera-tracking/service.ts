import type { CameraTrackingConfig, TrackedTransform } from "@/types/timeline";
import {
	type RawDetection,
	smoothDetections,
	detectionToTransform,
} from "./smoothing";

const SAMPLE_INTERVAL_MS = 100; // 10 samples per second
const FRAME_TIMEOUT_MS = 15000; // 15s timeout per frame

export interface TrackingProgress {
	processed: number;
	total: number;
}

export async function startTracking({
	videoFile,
	duration,
	config,
	canvasWidth,
	canvasHeight,
	onProgress,
}: {
	videoFile: File;
	duration: number;
	config: CameraTrackingConfig;
	canvasWidth: number;
	canvasHeight: number;
	onProgress?: (progress: TrackingProgress) => void;
}): Promise<TrackedTransform[]> {
	const sampleTimes = computeSampleTimes({
		duration,
		intervalMs: SAMPLE_INTERVAL_MS,
	});
	const total = sampleTimes.length;

	const worker = new Worker(new URL("./worker.ts", import.meta.url), {
		type: "module",
	});

	// Initialize worker with tracking mode
	await new Promise<void>((resolve, reject) => {
		const handler = (e: MessageEvent) => {
			if (e.data.type === "ready") {
				worker.removeEventListener("message", handler);
				resolve();
			}
			if (e.data.type === "error") {
				worker.removeEventListener("message", handler);
				reject(new Error(e.data.message));
			}
		};
		worker.addEventListener("message", handler);
		worker.postMessage({ type: "init", mode: config.mode });
	});

	const video = await loadVideo(videoFile);
	const videoWidth = video.videoWidth;
	const videoHeight = video.videoHeight;

	const rawDetections: RawDetection[] = [];
	const detectedTimes: number[] = [];

	for (let i = 0; i < sampleTimes.length; i++) {
		const sampleTime = sampleTimes[i];
		const timestamp = Math.round(sampleTime * 1000);

		const detection = await processSampleFrame({
			video,
			sampleTime,
			timestamp,
			worker,
		});

		if (detection) {
			rawDetections.push(detection);
			detectedTimes.push(sampleTime);
		}

		onProgress?.({ processed: i + 1, total });
	}

	// Clean up
	worker.terminate();
	URL.revokeObjectURL(video.src);

	if (rawDetections.length === 0) {
		return [];
	}

	return computeTrackedTransforms({
		rawDetections,
		sampleTimes: detectedTimes,
		smoothing: config.smoothing,
		zoomLevel: config.zoomLevel,
		containInFrame: config.containInFrame,
		videoWidth,
		videoHeight,
		canvasWidth,
		canvasHeight,
	});
}

function computeSampleTimes({
	duration,
	intervalMs,
}: {
	duration: number;
	intervalMs: number;
}): number[] {
	const times: number[] = [];
	const intervalSec = intervalMs / 1000;
	for (let t = 0; t < duration; t += intervalSec) {
		times.push(Math.min(t, duration - 0.001));
	}
	return times;
}

function loadVideo(file: File): Promise<HTMLVideoElement> {
	return new Promise((resolve, reject) => {
		const video = document.createElement("video");
		video.preload = "auto";
		video.muted = true;
		video.crossOrigin = "anonymous";

		const url = URL.createObjectURL(file);
		video.src = url;

		video.addEventListener("loadedmetadata", () => resolve(video), {
			once: true,
		});
		video.addEventListener(
			"error",
			() => reject(new Error("Failed to load video")),
			{ once: true },
		);
	});
}

async function processSampleFrame({
	video,
	sampleTime,
	timestamp,
	worker,
}: {
	video: HTMLVideoElement;
	sampleTime: number;
	timestamp: number;
	worker: Worker;
}): Promise<RawDetection | null> {
	return new Promise((resolve, _reject) => {
		const timeoutId = setTimeout(() => {
			cleanup();
			resolve(null);
		}, FRAME_TIMEOUT_MS);

		const cleanup = () => {
			clearTimeout(timeoutId);
			worker.removeEventListener("message", handler);
			video.removeEventListener("seeked", onSeeked);
		};

		const handler = (e: MessageEvent) => {
			if (e.data.type === "result") {
				cleanup();
				resolve({
					centerX: e.data.centerX,
					centerY: e.data.centerY,
					boxWidth: e.data.boxWidth,
					boxHeight: e.data.boxHeight,
				});
			}
			if (e.data.type === "no_detection") {
				cleanup();
				resolve(null);
			}
			if (e.data.type === "error") {
				cleanup();
				// Don't reject — resolve null so tracking continues
				resolve(null);
			}
		};

		worker.addEventListener("message", handler);

		const onSeeked = () => {
			video.removeEventListener("seeked", onSeeked);

			const canvas = document.createElement("canvas");
			canvas.width = video.videoWidth;
			canvas.height = video.videoHeight;
			const ctx = canvas.getContext("2d");
			if (!ctx) {
				cleanup();
				resolve(null);
				return;
			}
			ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
			const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
			worker.postMessage({ type: "process", imageData, timestamp }, [
				imageData.data.buffer,
			]);
		};

		video.addEventListener("seeked", onSeeked, { once: true });
		video.currentTime = sampleTime;
	});
}

function computeTrackedTransforms({
	rawDetections,
	sampleTimes,
	smoothing,
	zoomLevel,
	containInFrame,
	videoWidth,
	videoHeight,
	canvasWidth,
	canvasHeight,
}: {
	rawDetections: RawDetection[];
	sampleTimes: number[];
	smoothing: number;
	zoomLevel: number;
	containInFrame: boolean;
	videoWidth: number;
	videoHeight: number;
	canvasWidth: number;
	canvasHeight: number;
}): TrackedTransform[] {
	if (rawDetections.length === 0) return [];

	const smoothed = smoothDetections({
		detections: rawDetections,
		smoothing,
	});

	return smoothed.map((detection, i) => ({
		...detectionToTransform({
			detection,
			videoWidth,
			videoHeight,
			canvasWidth,
			canvasHeight,
			zoomLevel,
			containInFrame,
		}),
		time: sampleTimes[i],
	}));
}
