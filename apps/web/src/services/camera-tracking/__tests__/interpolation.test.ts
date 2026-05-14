import { describe, expect, test } from "vitest";
import { interpolateTrackedTransform } from "../interpolation";
import type { TrackedTransform } from "@/types/timeline";

const makeTransform = (
	time: number,
	x: number,
	y: number,
	scale: number,
): TrackedTransform => ({
	time,
	position: { x, y },
	scale,
});

describe("interpolateTrackedTransform", () => {
	test("returns null for empty array", () => {
		const result = interpolateTrackedTransform({ transforms: [], time: 0 });
		expect(result).toBeNull();
	});

	test("returns first keyframe for time before first", () => {
		const transforms = [
			makeTransform(1, 10, 20, 1.5),
			makeTransform(2, 30, 40, 2.0),
		];

		const result = interpolateTrackedTransform({ transforms, time: 0 });

		expect(result).not.toBeNull();
		expect(result?.position.x).toBe(10);
		expect(result?.position.y).toBe(20);
		expect(result?.scale).toBe(1.5);
	});

	test("returns last keyframe for time after last", () => {
		const transforms = [
			makeTransform(1, 10, 20, 1.5),
			makeTransform(2, 30, 40, 2.0),
		];

		const result = interpolateTrackedTransform({ transforms, time: 3 });

		expect(result).not.toBeNull();
		expect(result?.position.x).toBe(30);
		expect(result?.position.y).toBe(40);
		expect(result?.scale).toBe(2.0);
	});

	test("returns exact keyframe value for exact time match", () => {
		const transforms = [
			makeTransform(1, 10, 20, 1.5),
			makeTransform(2, 30, 40, 2.0),
		];

		const result = interpolateTrackedTransform({ transforms, time: 2 });

		expect(result).not.toBeNull();
		expect(result?.position.x).toBe(30);
		expect(result?.scale).toBe(2.0);
	});

	test("interpolates at midpoint between two keyframes", () => {
		const transforms = [
			makeTransform(0, 0, 0, 1.0),
			makeTransform(2, 100, 200, 3.0),
		];

		const result = interpolateTrackedTransform({ transforms, time: 1 });

		expect(result).not.toBeNull();
		// Smoothstep at t=0.5: 0.5^2 * (3 - 2*0.5) = 0.25 * 2 = 0.5
		expect(result?.position.x).toBe(50);
		expect(result?.position.y).toBe(100);
		expect(result?.scale).toBe(2.0);
	});

	test("smoothstep produces ease-in-out motion", () => {
		const transforms = [makeTransform(0, 0, 0, 1), makeTransform(1, 100, 0, 1)];

		// At t=0.25: smoothstep = 0.15625
		const at25 = interpolateTrackedTransform({ transforms, time: 0.25 });
		expect(at25?.position.x).toBeCloseTo(15.625, 0);

		// At t=0.5: smoothstep = 0.5
		const at50 = interpolateTrackedTransform({ transforms, time: 0.5 });
		expect(at50?.position.x).toBe(50);

		// At t=0.75: smoothstep = 0.84375
		const at75 = interpolateTrackedTransform({ transforms, time: 0.75 });
		expect(at75?.position.x).toBeCloseTo(84.375, 0);
	});

	test("single keyframe returns that value for all times", () => {
		const transforms = [makeTransform(5, 42, 99, 2.5)];

		const before = interpolateTrackedTransform({ transforms, time: 0 });
		const exact = interpolateTrackedTransform({ transforms, time: 5 });
		const after = interpolateTrackedTransform({ transforms, time: 10 });

		expect(before?.position.x).toBe(42);
		expect(exact?.position.x).toBe(42);
		expect(after?.position.x).toBe(42);
	});

	test("rotate is always 0 in interpolated result", () => {
		const transforms = [
			makeTransform(0, 0, 0, 1),
			makeTransform(1, 100, 100, 2),
		];

		const result = interpolateTrackedTransform({ transforms, time: 0.5 });
		expect(result?.rotate).toBe(0);
	});

	test("binary search works with many keyframes", () => {
		const transforms: TrackedTransform[] = [];
		for (let i = 0; i < 100; i++) {
			transforms.push(makeTransform(i * 0.1, i * 10, i * 5, 1 + i * 0.1));
		}

		const result = interpolateTrackedTransform({ transforms, time: 5.05 });

		expect(result).not.toBeNull();
		expect(result?.position.x).toBeGreaterThan(500);
		expect(result?.position.x).toBeLessThan(510);
	});
});
