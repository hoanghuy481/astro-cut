import type { CanvasRenderer } from "../canvas-renderer";
import { VisualNode, type VisualNodeParams } from "./visual-node";
import type {
	CameraTrackingConfig,
	TrackedTransform,
	FilterElement,
	Transform,
} from "@/types/timeline";
import { interpolateTrackedTransform } from "@/services/camera-tracking/interpolation";

export interface ImageNodeParams extends VisualNodeParams {
	url: string;
	cameraTracking?: CameraTrackingConfig;
	trackedTransforms?: TrackedTransform[];
	filterClips: FilterElement[];
}

export class ImageNode extends VisualNode<ImageNodeParams> {
	private image?: HTMLImageElement;
	private readyPromise: Promise<void>;

	constructor(params: ImageNodeParams) {
		super(params);
		this.readyPromise = this.load();
	}

	private async load() {
		const image = new Image();
		image.crossOrigin = "anonymous";
		this.image = image;

		await new Promise<void>((resolve, reject) => {
			image.onload = () => resolve();
			image.onerror = () => reject(new Error("Image load failed"));
			image.src = this.params.url;
		});
	}

	async render({ renderer, time }: { renderer: CanvasRenderer; time: number }) {
		await super.render({ renderer, time });

		if (!this.isInRange(time)) {
			return;
		}

		await this.readyPromise;

		if (!this.image) {
			return;
		}

		const mediaW = this.image.naturalWidth || renderer.width;
		const mediaH = this.image.naturalHeight || renderer.height;

		let transformOverride: Transform | undefined;

		if (
			this.params.cameraTracking?.enabled &&
			this.params.trackedTransforms &&
			this.params.trackedTransforms.length > 0
		) {
			const interpolated = interpolateTrackedTransform({
				transforms: this.params.trackedTransforms,
				time,
			});
			if (interpolated) {
				transformOverride = interpolated;
			}
		}

		this.renderVisual({
			renderer,
			source: this.image,
			sourceWidth: mediaW,
			sourceHeight: mediaH,
			transformOverride,
			time,
		});
	}
}
