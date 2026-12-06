import type { CanvasRenderer } from "../canvas-renderer";
import { VisualNode, type VisualNodeParams } from "./visual-node";
import { videoCache } from "@/services/video-cache/service";
import type {
	CameraTrackingConfig,
	TrackedTransform,
	FilterElement,
	Transform,
} from "@/types/timeline";
import { interpolateTrackedTransform } from "@/services/camera-tracking/interpolation";

export interface VideoNodeParams extends VisualNodeParams {
	url: string;
	file: File;
	mediaId: string;
	cameraTracking?: CameraTrackingConfig;
	trackedTransforms?: TrackedTransform[];
	filterClips: FilterElement[];
}

export class VideoNode extends VisualNode<VideoNodeParams> {
	async render({ renderer, time }: { renderer: CanvasRenderer; time: number }) {
		await super.render({ renderer, time });

		if (!this.isInRange(time)) {
			return;
		}

		const videoTime = this.getLocalTime(time);
		const frame = await videoCache.getFrameAt({
			mediaId: this.params.mediaId,
			file: this.params.file,
			time: videoTime,
		});

		if (frame) {
			let transformOverride: Transform | undefined;

			if (
				this.params.cameraTracking?.enabled &&
				this.params.trackedTransforms &&
				this.params.trackedTransforms.length > 0
			) {
				const interpolated = interpolateTrackedTransform({
					transforms: this.params.trackedTransforms,
					time: videoTime,
				});
				if (interpolated) {
					transformOverride = interpolated;
				}
			}

			this.renderVisual({
				renderer,
				source: frame.canvas,
				sourceWidth: frame.canvas.width,
				sourceHeight: frame.canvas.height,
				transformOverride,
				time,
			});
		}
	}
}
