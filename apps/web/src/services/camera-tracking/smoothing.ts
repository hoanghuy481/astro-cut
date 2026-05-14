import type { TrackedTransform } from "@/types/timeline";

export interface RawDetection {
	centerX: number;
	centerY: number;
	boxWidth: number;
	boxHeight: number;
}

const MIN_BOX_SIZE = 10; // minimum pixel size to avoid division by zero
const MAX_SCALE = 10.0; // cap zoom to 10x
const MIN_SCALE = 1.0; // don't zoom out below 1x
const BASE_PADDING = 1.5; // comfortable margin around tracked object

/**
 * Apply exponential moving average to raw detections.
 * smoothing=0 → alpha=1 (no smoothing, raw values)
 * smoothing=1 → alpha=0.05 (heavy smoothing)
 */
export function smoothDetections({
	detections,
	smoothing,
}: {
	detections: RawDetection[];
	smoothing: number;
}): RawDetection[] {
	if (detections.length <= 1) return detections;

	const alpha = 1 - (1 - 0.05) * smoothing;

	const result: RawDetection[] = [detections[0]];
	for (let i = 1; i < detections.length; i++) {
		const prev = result[i - 1];
		const curr = detections[i];
		result.push({
			centerX: alpha * curr.centerX + (1 - alpha) * prev.centerX,
			centerY: alpha * curr.centerY + (1 - alpha) * prev.centerY,
			boxWidth: alpha * curr.boxWidth + (1 - alpha) * prev.boxWidth,
			boxHeight: alpha * curr.boxHeight + (1 - alpha) * prev.boxHeight,
		});
	}
	return result;
}

/**
 * Convert a smoothed detection (in pixel coordinates) into a TrackedTransform.
 *
 * Zoom formula:
 *   paddedBox = box * BASE_PADDING / zoomLevel
 *   trackingScale = min(canvasW / paddedBoxW, canvasH / paddedBoxH)
 *   totalScale = clamp(trackingScale / containScale, MIN_SCALE, MAX_SCALE)
 *
 * Higher zoomLevel → smaller padded box → higher trackingScale → more zoom.
 */
export function detectionToTransform({
	detection,
	videoWidth,
	videoHeight,
	canvasWidth,
	canvasHeight,
	zoomLevel,
	containInFrame,
}: {
	detection: RawDetection;
	videoWidth: number;
	videoHeight: number;
	canvasWidth: number;
	canvasHeight: number;
	zoomLevel: number;
	containInFrame: boolean;
}): TrackedTransform {
	// Apply base padding then divide by zoom: higher zoom → smaller box → higher scale
	const paddedBoxW = Math.max(
		(detection.boxWidth * BASE_PADDING) / zoomLevel,
		MIN_BOX_SIZE,
	);
	const paddedBoxH = Math.max(
		(detection.boxHeight * BASE_PADDING) / zoomLevel,
		MIN_BOX_SIZE,
	);

	const containScale = Math.min(
		canvasWidth / videoWidth,
		canvasHeight / videoHeight,
	);

	const trackingScale = Math.min(
		canvasWidth / paddedBoxW,
		canvasHeight / paddedBoxH,
	);

	const totalScale = Math.min(
		Math.max(trackingScale / containScale, MIN_SCALE),
		MAX_SCALE,
	);

	// Position offset: move the tracked center to canvas center
	let positionX = totalScale * (videoWidth / 2 - detection.centerX);
	let positionY = totalScale * (videoHeight / 2 - detection.centerY);

	// When containInFrame is enabled, clamp position so video edges
	// are never pulled into the visible canvas (no black edges)
	if (containInFrame) {
		const maxPosX = Math.max(0, (videoWidth * trackingScale - canvasWidth) / 2);
		const maxPosY = Math.max(
			0,
			(videoHeight * trackingScale - canvasHeight) / 2,
		);

		positionX = Math.max(-maxPosX, Math.min(maxPosX, positionX));
		positionY = Math.max(-maxPosY, Math.min(maxPosY, positionY));
	}

	return {
		time: 0, // set by caller
		position: { x: positionX, y: positionY },
		scale: totalScale,
	};
}
