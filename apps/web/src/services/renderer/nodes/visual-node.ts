import type { CanvasRenderer } from "../canvas-renderer";
import { BaseNode } from "./base-node";
import type { Transform, FilterElement } from "@/types/timeline";
import { FILTER_PRESETS } from "@/lib/filters/filter-definitions";
import { scaleFilterIntensity } from "@/lib/filters/filter-intensity";

const VISUAL_EPSILON = 1 / 1000;

export interface VisualNodeParams {
	duration: number;
	timeOffset: number;
	trimStart: number;
	trimEnd: number;
	transform: Transform;
	opacity: number;
	playbackRate?: number;
	reversed?: boolean;
	filterClips: FilterElement[];
}

function getActiveFilterCss({
	filterClips,
	time,
}: {
	filterClips: FilterElement[];
	time: number;
}): string | undefined {
	for (const clip of filterClips) {
		const clipEnd = clip.startTime + clip.duration;
		if (time >= clip.startTime && time < clipEnd) {
			const preset = FILTER_PRESETS.find((f) => f.id === clip.filterId);
			if (!preset) continue;
			if (clip.intensity >= 1) return preset.cssFilter;
			return scaleFilterIntensity({
				css: preset.cssFilter,
				intensity: clip.intensity,
			});
		}
	}
	return undefined;
}

export abstract class VisualNode<
	Params extends VisualNodeParams = VisualNodeParams,
> extends BaseNode<Params> {
	protected getLocalTime(time: number): number {
		const rate = this.params.playbackRate ?? 1;
		const elapsed = time - this.params.timeOffset;
		if (this.params.reversed) {
			return this.params.trimStart + rate * (this.params.duration - elapsed);
		}
		return this.params.trimStart + elapsed * rate;
	}

	protected isInRange(time: number): boolean {
		const localTime = this.getLocalTime(time);
		const rate = this.params.playbackRate ?? 1;
		return (
			localTime >= this.params.trimStart - VISUAL_EPSILON &&
			localTime < this.params.trimStart + this.params.duration * rate
		);
	}

	protected getActiveFilterCss({
		time,
	}: {
		time: number;
	}): string | undefined {
		return getActiveFilterCss({
			filterClips: this.params.filterClips,
			time,
		});
	}

	protected renderVisual({
		renderer,
		source,
		sourceWidth,
		sourceHeight,
		transformOverride,
		time,
	}: {
		renderer: CanvasRenderer;
		source: CanvasImageSource;
		sourceWidth: number;
		sourceHeight: number;
		transformOverride?: Transform;
		time: number;
	}): void {
		renderer.context.save();

		const transform = transformOverride ?? this.params.transform;
		const { opacity } = this.params;
		const containScale = Math.min(
			renderer.width / sourceWidth,
			renderer.height / sourceHeight,
		);
		const scaledWidth = sourceWidth * containScale * transform.scale;
		const scaledHeight = sourceHeight * containScale * transform.scale;
		const x = renderer.width / 2 + transform.position.x - scaledWidth / 2;
		const y = renderer.height / 2 + transform.position.y - scaledHeight / 2;

		renderer.context.globalAlpha = opacity;

		const activeFilter = getActiveFilterCss({
			filterClips: this.params.filterClips,
			time,
		});
		if (activeFilter) {
			renderer.context.filter = activeFilter;
		}

		const centerX = x + scaledWidth / 2;
		const centerY = y + scaledHeight / 2;

		const needsFlip = transform.flipX || transform.flipY;
		const needsRotate = transform.rotate !== 0;

		if (needsRotate || needsFlip) {
			renderer.context.translate(centerX, centerY);
			if (needsRotate) {
				renderer.context.rotate((transform.rotate * Math.PI) / 180);
			}
			if (needsFlip) {
				renderer.context.scale(
					transform.flipX ? -1 : 1,
					transform.flipY ? -1 : 1,
				);
			}
			renderer.context.translate(-centerX, -centerY);
		}

		renderer.context.drawImage(source, x, y, scaledWidth, scaledHeight);
		renderer.context.restore();
	}
}
