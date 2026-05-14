import type { CameraTrackingMode } from "@/types/timeline";

let landmarker: unknown = null;
let currentMode: CameraTrackingMode = "face";

interface InitMessage {
	type: "init";
	mode: CameraTrackingMode;
}

interface ProcessMessage {
	type: "process";
	imageData: ImageData;
	timestamp: number;
}

interface ResultMessage {
	type: "result";
	timestamp: number;
	centerX: number;
	centerY: number;
	boxWidth: number;
	boxHeight: number;
}

interface ReadyMessage {
	type: "ready";
}

interface NoDetectionMessage {
	type: "no_detection";
	timestamp: number;
}

interface ErrorMessage {
	type: "error";
	timestamp: number;
	message: string;
}

type WorkerInMessage = InitMessage | ProcessMessage;

async function initFaceLandmarker() {
	const { FaceLandmarker, FilesetResolver } = await import(
		"@mediapipe/tasks-vision"
	);
	const vision = await FilesetResolver.forVisionTasks(
		"https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm",
	);
	return FaceLandmarker.createFromOptions(vision, {
		baseOptions: {
			modelAssetPath:
				"https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
			delegate: "GPU",
		},
		outputFaceBlendshapes: false,
		outputFacialTransformationMatrixes: false,
		runningMode: "VIDEO",
		numFaces: 1,
	});
}

async function initPoseLandmarker() {
	const { PoseLandmarker, FilesetResolver } = await import(
		"@mediapipe/tasks-vision"
	);
	const vision = await FilesetResolver.forVisionTasks(
		"https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm",
	);
	return PoseLandmarker.createFromOptions(vision, {
		baseOptions: {
			modelAssetPath:
				"https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
			delegate: "GPU",
		},
		runningMode: "VIDEO",
		numPoses: 1,
	});
}

async function initHandLandmarker() {
	const { HandLandmarker, FilesetResolver } = await import(
		"@mediapipe/tasks-vision"
	);
	const vision = await FilesetResolver.forVisionTasks(
		"https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm",
	);
	return HandLandmarker.createFromOptions(vision, {
		baseOptions: {
			modelAssetPath:
				"https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
			delegate: "GPU",
		},
		runningMode: "VIDEO",
		numHands: 2,
	});
}

async function initLandmarker(m: CameraTrackingMode) {
	currentMode = m;
	switch (m) {
		case "face":
			landmarker = await initFaceLandmarker();
			break;
		case "body":
			landmarker = await initPoseLandmarker();
			break;
		case "hand":
			landmarker = await initHandLandmarker();
			break;
	}
}

interface BoundingBox {
	centerX: number;
	centerY: number;
	boxWidth: number;
	boxHeight: number;
}

function computeBoundingBox({
	landmarks,
	imageWidth,
	imageHeight,
}: {
	landmarks: { x: number; y: number }[];
	imageWidth: number;
	imageHeight: number;
}): BoundingBox {
	let minX = Number.POSITIVE_INFINITY;
	let minY = Number.POSITIVE_INFINITY;
	let maxX = Number.NEGATIVE_INFINITY;
	let maxY = Number.NEGATIVE_INFINITY;

	for (const lm of landmarks) {
		if (lm.x < minX) minX = lm.x;
		if (lm.y < minY) minY = lm.y;
		if (lm.x > maxX) maxX = lm.x;
		if (lm.y > maxY) maxY = lm.y;
	}

	// Convert normalized (0-1) coordinates to pixel coordinates
	return {
		centerX: ((minX + maxX) / 2) * imageWidth,
		centerY: ((minY + maxY) / 2) * imageHeight,
		boxWidth: (maxX - minX) * imageWidth,
		boxHeight: (maxY - minY) * imageHeight,
	};
}

function extractLandmarks(
	result: Record<string, unknown>,
): { x: number; y: number }[] | null {
	if (!result) return null;

	// Face: faceLandmarks
	const faceLms = result.faceLandmarks as
		| { x: number; y: number }[][]
		| undefined;
	if (faceLms && faceLms.length > 0) {
		return faceLms[0];
	}

	// Pose / Hand: both use `landmarks` property
	const lms = result.landmarks as { x: number; y: number }[][] | undefined;
	if (lms && lms.length > 0) {
		if (currentMode === "hand") {
			// Hand: merge landmarks from both hands into one bounding box
			const allLms: { x: number; y: number }[] = [];
			for (const handLms of lms) {
				allLms.push(...handLms);
			}
			if (allLms.length > 0) return allLms;
		}
		// Pose: use the first person's landmarks
		return lms[0];
	}

	return null;
}

interface MediaPipeLandmarker {
	detectForVideo(
		imageData: ImageData,
		timestamp: number,
	): Record<string, unknown>;
}

function processFrame({
	imageData,
	timestamp,
}: {
	imageData: ImageData;
	timestamp: number;
}) {
	if (!landmarker) return null;

	const detector = landmarker as MediaPipeLandmarker;
	const result = detector.detectForVideo(imageData, timestamp);

	const landmarks = extractLandmarks(result);
	if (!landmarks) return null;

	return computeBoundingBox({
		landmarks,
		imageWidth: imageData.width,
		imageHeight: imageData.height,
	});
}

self.onmessage = async (e: MessageEvent<WorkerInMessage>) => {
	const msg = e.data;

	if (msg.type === "init") {
		try {
			await initLandmarker(msg.mode);
			const readyMsg: ReadyMessage = { type: "ready" };
			self.postMessage(readyMsg);
		} catch (err) {
			const errorMsg: ErrorMessage = {
				type: "error",
				timestamp: 0,
				message: `Init failed: ${String(err)}`,
			};
			self.postMessage(errorMsg);
		}
		return;
	}

	if (msg.type === "process") {
		try {
			const bbox = processFrame({
				imageData: msg.imageData,
				timestamp: msg.timestamp,
			});

			if (bbox) {
				const result: ResultMessage = {
					type: "result",
					timestamp: msg.timestamp,
					...bbox,
				};
				self.postMessage(result);
			} else {
				self.postMessage({
					type: "no_detection",
					timestamp: msg.timestamp,
				} satisfies NoDetectionMessage);
			}
		} catch (err) {
			self.postMessage({
				type: "error",
				timestamp: msg.timestamp,
				message: String(err),
			} satisfies ErrorMessage);
		}
	}
};
