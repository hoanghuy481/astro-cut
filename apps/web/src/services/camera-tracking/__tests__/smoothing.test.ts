import { describe, expect, test } from "vitest";
import {
	smoothDetections,
	detectionToTransform,
	type RawDetection,
} from "../smoothing";

describe("smoothDetections", () => {
	test("returns same array for single detection", () => {
		const detections: RawDetection[] = [
			{ centerX: 0.5, centerY: 0.5, boxWidth: 0.2, boxHeight: 0.3 },
		];
		const result = smoothDetections({ detections, smoothing: 0.5 });
		expect(result).toEqual(detections);
	});

	test("returns same values for identical consecutive detections", () => {
		const detections: RawDetection[] = [
			{ centerX: 0.5, centerY: 0.5, boxWidth: 0.2, boxHeight: 0.3 },
			{ centerX: 0.5, centerY: 0.5, boxWidth: 0.2, boxHeight: 0.3 },
			{ centerX: 0.5, centerY: 0.5, boxWidth: 0.2, boxHeight: 0.3 },
		];
		const result = smoothDetections({ detections, smoothing: 0.5 });
		expect(result).toEqual(detections);
	});

	test("smoothing=0 returns raw detections unchanged", () => {
		const detections: RawDetection[] = [
			{ centerX: 0.1, centerY: 0.2, boxWidth: 0.3, boxHeight: 0.4 },
			{ centerX: 0.9, centerY: 0.8, boxWidth: 0.3, boxHeight: 0.4 },
		];
		const result = smoothDetections({ detections, smoothing: 0 });
		expect(result).toEqual(detections);
	});

	test("smoothing=1 heavily attenuates changes", () => {
		const detections: RawDetection[] = [
			{ centerX: 0.5, centerY: 0.5, boxWidth: 0.2, boxHeight: 0.2 },
			{ centerX: 0.9, centerY: 0.9, boxWidth: 0.8, boxHeight: 0.8 },
		];
		const result = smoothDetections({ detections, smoothing: 1 });

		// Second value should be very close to first with max smoothing
		expect(result[1].centerX).toBeCloseTo(0.5, 1);
		expect(result[1].centerY).toBeCloseTo(0.5, 1);
	});

	test("smoothing=0.5 produces intermediate values", () => {
		const detections: RawDetection[] = [
			{ centerX: 0, centerY: 0, boxWidth: 0.1, boxHeight: 0.1 },
			{ centerX: 1, centerY: 1, boxWidth: 0.1, boxHeight: 0.1 },
		];

		// alpha at smoothing=0.5: 1 - (1 - 0.05) * 0.5 = 0.525
		const result = smoothDetections({ detections, smoothing: 0.5 });

		// First element unchanged
		expect(result[0].centerX).toBe(0);

		// Second: 0.525 * 1 + 0.475 * 0 = 0.525
		expect(result[1].centerX).toBeCloseTo(0.525, 1);
		expect(result[1].centerX).toBeGreaterThan(0);
		expect(result[1].centerX).toBeLessThan(1);
	});
});

describe("detectionToTransform", () => {
	const videoW = 1920;
	const videoH = 1080;
	const canvasW = 1920;
	const canvasH = 1080;

	test("centered detection produces zero position offset", () => {
		const detection: RawDetection = {
			centerX: videoW / 2,
			centerY: videoH / 2,
			boxWidth: 200,
			boxHeight: 200,
		};

		const result = detectionToTransform({
			detection,
			videoWidth: videoW,
			videoHeight: videoH,
			canvasWidth: canvasW,
			canvasHeight: canvasH,
			zoomLevel: 1.0,
			containInFrame: false,
		});

		expect(result.position.x).toBeCloseTo(0, 0);
		expect(result.position.y).toBeCloseTo(0, 0);
	});

	test("top-left detection produces positive position (moves video right to center the target)", () => {
		const detection: RawDetection = {
			centerX: 100,
			centerY: 100,
			boxWidth: 200,
			boxHeight: 200,
		};

		const result = detectionToTransform({
			detection,
			videoWidth: videoW,
			videoHeight: videoH,
			canvasWidth: canvasW,
			canvasHeight: canvasH,
			zoomLevel: 1.0,
			containInFrame: false,
		});

		// Target is in top-left, position must be positive to
		// push the video right/down so the target moves to center
		expect(result.position.x).toBeGreaterThan(0);
		expect(result.position.y).toBeGreaterThan(0);
	});

	test("higher zoom level gives higher scale", () => {
		const detection: RawDetection = {
			centerX: videoW / 2,
			centerY: videoH / 2,
			boxWidth: 200,
			boxHeight: 200,
		};

		const zoom1x = detectionToTransform({
			detection,
			videoWidth: videoW,
			videoHeight: videoH,
			canvasWidth: canvasW,
			canvasHeight: canvasH,
			zoomLevel: 1.0,
			containInFrame: false,
		});

		const zoom3x = detectionToTransform({
			detection,
			videoWidth: videoW,
			videoHeight: videoH,
			canvasWidth: canvasW,
			canvasHeight: canvasH,
			zoomLevel: 3.0,
			containInFrame: false,
		});

		// Higher zoomLevel → smaller padded box → higher scale
		expect(zoom3x.scale).toBeGreaterThan(zoom1x.scale);
	});

	test("containInFrame clamps position within video bounds", () => {
		const detection: RawDetection = {
			centerX: 100,
			centerY: 100,
			boxWidth: 200,
			boxHeight: 200,
		};

		const freeResult = detectionToTransform({
			detection,
			videoWidth: videoW,
			videoHeight: videoH,
			canvasWidth: canvasW,
			canvasHeight: canvasH,
			zoomLevel: 3.0,
			containInFrame: false,
		});

		const clampedResult = detectionToTransform({
			detection,
			videoWidth: videoW,
			videoHeight: videoH,
			canvasWidth: canvasW,
			canvasHeight: canvasH,
			zoomLevel: 3.0,
			containInFrame: true,
		});

		// Clamped position should not exceed the free position
		expect(Math.abs(clampedResult.position.x)).toBeLessThanOrEqual(
			Math.abs(freeResult.position.x),
		);
		expect(Math.abs(clampedResult.position.y)).toBeLessThanOrEqual(
			Math.abs(freeResult.position.y),
		);
	});

	test("scale is always at least 1.0", () => {
		const detection: RawDetection = {
			centerX: videoW / 2,
			centerY: videoH / 2,
			boxWidth: 200,
			boxHeight: 200,
		};

		const result = detectionToTransform({
			detection,
			videoWidth: videoW,
			videoHeight: videoH,
			canvasWidth: canvasW,
			canvasHeight: canvasH,
			zoomLevel: 1.0,
			containInFrame: false,
		});

		expect(result.scale).toBeGreaterThanOrEqual(1);
	});
});
