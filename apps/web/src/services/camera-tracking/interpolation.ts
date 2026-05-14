import type { Transform, TrackedTransform } from "@/types/timeline";

/**
 * Interpolate between tracked transform keyframes using smoothstep.
 * Returns the effective transform at the given time.
 */
export function interpolateTrackedTransform({
	transforms,
	time,
}: {
	transforms: TrackedTransform[];
	time: number;
}): Transform | null {
	if (transforms.length === 0) return null;

	// Before first keyframe
	if (time <= transforms[0].time) {
		const t = transforms[0];
		return {
			scale: t.scale,
			position: { x: t.position.x, y: t.position.y },
			rotate: 0,
		};
	}

	// After last keyframe
	const last = transforms[transforms.length - 1];
	if (time >= last.time) {
		return {
			scale: last.scale,
			position: { x: last.position.x, y: last.position.y },
			rotate: 0,
		};
	}

	// Single keyframe case
	if (transforms.length === 1) {
		const t = transforms[0];
		return {
			scale: t.scale,
			position: { x: t.position.x, y: t.position.y },
			rotate: 0,
		};
	}

	// Find bounding keyframes via binary search
	let lo = 0;
	let hi = transforms.length - 1;
	while (lo < hi - 1) {
		const mid = (lo + hi) >> 1;
		if (transforms[mid].time <= time) {
			lo = mid;
		} else {
			hi = mid;
		}
	}

	const a = transforms[lo];
	const b = transforms[hi];
	const t = (time - a.time) / (b.time - a.time);
	// Smoothstep easing
	const easeT = t * t * (3 - 2 * t);

	return {
		scale: a.scale + (b.scale - a.scale) * easeT,
		position: {
			x: a.position.x + (b.position.x - a.position.x) * easeT,
			y: a.position.y + (b.position.y - a.position.y) * easeT,
		},
		rotate: 0,
	};
}
