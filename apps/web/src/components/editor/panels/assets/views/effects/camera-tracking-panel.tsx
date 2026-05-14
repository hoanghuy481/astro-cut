"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslation } from "@i18next-toolkit/nextjs-approuter";
import { useEditor } from "@/hooks/use-editor";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import type {
	CameraTrackingConfig,
	CameraTrackingMode,
	VideoElement,
	ImageElement,
} from "@/types/timeline";
import { startTracking } from "@/services/camera-tracking/service";

const TRACKING_MODES: { mode: CameraTrackingMode; label: string }[] = [
	{ mode: "face", label: "Face Tracking" },
	{ mode: "body", label: "Body Tracking" },
	{ mode: "hand", label: "Hand Tracking" },
];

function isVideoOrImage(
	element: unknown,
): element is VideoElement | ImageElement {
	const e = element as { type?: string } | undefined;
	return e?.type === "video" || e?.type === "image";
}

export function CameraTrackingPanel() {
	const { t } = useTranslation();
	const editor = useEditor();

	const selectedRefs = editor.selection.getSelectedElements();

	if (selectedRefs.length === 0) {
		return (
			<div className="text-muted-foreground p-4 text-sm">
				{t("Select a video or image on the timeline to apply camera tracking.")}
			</div>
		);
	}

	return (
		<CameraTrackingContent selectedRefs={selectedRefs} editor={editor} t={t} />
	);
}

function CameraTrackingContent({
	selectedRefs,
	editor,
	t,
}: {
	selectedRefs: { trackId: string; elementId: string }[];
	editor: ReturnType<typeof useEditor>;
	t: (key: string) => string;
}) {
	const resolved = editor.timeline.getElementsWithTracks({
		elements: selectedRefs,
	});

	const firstResolved = resolved[0];
	const selectedElement = firstResolved?.element;
	const selectedTrackId = firstResolved?.track?.id;

	const hasSelection =
		selectedElement !== undefined &&
		isVideoOrImage(selectedElement) &&
		selectedTrackId !== undefined;

	const existingTracking = hasSelection
		? selectedElement.cameraTracking
		: undefined;

	const [mode, setMode] = useState<CameraTrackingMode>(
		existingTracking?.mode ?? "face",
	);
	const [modeExpanded, setModeExpanded] = useState(false);
	const [smoothing, setSmoothing] = useState<number>(
		existingTracking?.smoothing ?? 0.5,
	);
	const [zoomLevel, setZoomLevel] = useState<number>(
		existingTracking?.zoomLevel ?? 1.5,
	);
	const [containInFrame, setContainInFrame] = useState<boolean>(
		existingTracking?.containInFrame ?? false,
	);
	const [enabled, setEnabled] = useState<boolean>(
		existingTracking?.enabled ?? false,
	);
	const [status, setStatus] = useState<string>(
		existingTracking?.status ?? "idle",
	);
	const [progress, setProgress] = useState(0);
	const abortRef = useRef(false);

	const handleStartTracking = useCallback(async () => {
		if (!hasSelection || !selectedTrackId) return;

		const element = selectedElement;
		const trackId = selectedTrackId;

		setStatus("analyzing");
		setProgress(0);
		abortRef.current = false;

		const config: CameraTrackingConfig = {
			enabled: true,
			mode,
			smoothing,
			zoomLevel,
			containInFrame,
			status: "analyzing",
		};

		editor.timeline.updateElements({
			updates: [
				{
					trackId,
					elementId: element.id,
					updates: { cameraTracking: config },
				},
			],
			pushHistory: true,
		});

		try {
			const mediaAsset = editor.media
				.getAssets()
				.find((a) => a.id === element.mediaId);

			if (!mediaAsset?.file) {
				setStatus("error");
				return;
			}

			const activeProject = editor.project.getActive();
			const canvasSize = activeProject?.settings.canvasSize ?? {
				width: 1920,
				height: 1080,
			};

			const trackedTransforms = await startTracking({
				videoFile: mediaAsset.file,
				duration: element.duration,
				config: { ...config, status: "analyzing" },
				canvasWidth: canvasSize.width,
				canvasHeight: canvasSize.height,
				onProgress: (p) => {
					if (abortRef.current) return;
					setProgress(Math.round((p.processed / p.total) * 100));
				},
			});

			if (abortRef.current) return;

			const readyConfig: CameraTrackingConfig = {
				...config,
				enabled: true,
				status: "ready",
			};

			editor.timeline.updateElements({
				updates: [
					{
						trackId,
						elementId: element.id,
						updates: {
							cameraTracking: readyConfig,
							trackedTransforms,
						},
					},
				],
				pushHistory: true,
			});

			setEnabled(true);
			setStatus("ready");
		} catch {
			const errorConfig: CameraTrackingConfig = {
				...config,
				enabled: false,
				status: "error",
			};
			editor.timeline.updateElements({
				updates: [
					{
						trackId,
						elementId: element.id,
						updates: { cameraTracking: errorConfig },
					},
				],
				pushHistory: true,
			});
			setStatus("error");
		}
	}, [
		hasSelection,
		selectedElement,
		selectedTrackId,
		mode,
		smoothing,
		zoomLevel,
		containInFrame,
		editor,
	]);

	const handleToggleEnabled = useCallback(() => {
		if (!hasSelection || !selectedTrackId || !existingTracking) return;

		const newEnabled = !enabled;
		setEnabled(newEnabled);

		editor.timeline.updateElements({
			updates: [
				{
					trackId: selectedTrackId,
					elementId: selectedElement.id,
					updates: {
						cameraTracking: {
							...existingTracking,
							enabled: newEnabled,
						},
					},
				},
			],
			pushHistory: true,
		});
	}, [
		hasSelection,
		selectedElement,
		selectedTrackId,
		enabled,
		existingTracking,
		editor,
	]);

	const handleContainInFrameToggle = useCallback(() => {
		if (!hasSelection || !selectedTrackId || !existingTracking) return;

		const newValue = !containInFrame;
		setContainInFrame(newValue);

		editor.timeline.updateElements({
			updates: [
				{
					trackId: selectedTrackId,
					elementId: selectedElement.id,
					updates: {
						cameraTracking: {
							...existingTracking,
							containInFrame: newValue,
						},
					},
				},
			],
			pushHistory: true,
		});
	}, [
		hasSelection,
		selectedElement,
		selectedTrackId,
		containInFrame,
		existingTracking,
		editor,
	]);

	const handleRemoveTracking = useCallback(() => {
		if (!hasSelection || !selectedTrackId) return;

		setEnabled(false);
		setStatus("idle");

		editor.timeline.updateElements({
			updates: [
				{
					trackId: selectedTrackId,
					elementId: selectedElement.id,
					updates: {
						cameraTracking: undefined,
						trackedTransforms: undefined,
					},
				},
			],
			pushHistory: true,
		});
	}, [hasSelection, selectedElement, selectedTrackId, editor]);

	if (!hasSelection) {
		return (
			<div className="text-muted-foreground p-4 text-sm">
				{t("Select a video or image on the timeline to apply camera tracking.")}
			</div>
		);
	}

	const isAnalyzing = status === "analyzing";

	return (
		<div className="flex flex-col gap-4 p-4">
			{/* Tracking Mode — collapsible dropdown */}
			<div>
				<button
					type="button"
					disabled={isAnalyzing}
					className="font-medium w-full flex items-center justify-between bg-accent hover:bg-accent/80 rounded-sm px-3 py-3 text-xs transition-colors disabled:opacity-50"
					onClick={() => setModeExpanded(!modeExpanded)}
					onKeyDown={(event) => {
						if (event.key === "Enter" || event.key === " ") {
							setModeExpanded(!modeExpanded);
						}
					}}
				>
					<span>{t("Tracking Mode")}</span>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="12"
						height="12"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
						className={`transition-transform ${modeExpanded ? "rotate-180" : ""}`}
						aria-hidden="true"
					>
						<title>{t("Toggle mode selector")}</title>
						<path d="m6 9 6 6 6-6" />
					</svg>
				</button>

				{modeExpanded && (
					<>
						<div className="flex flex-col gap-2 ">
							<div className="flex gap-1.5 mt-2">
								{TRACKING_MODES.map(({ mode: m, label }) => (
									<button
										key={m}
										type="button"
										disabled={isAnalyzing}
										className={`flex-1 rounded-sm px-3 py-1.5 text-xs transition-colors ${
											mode === m
												? "bg-primary text-primary-foreground"
												: "bg-accent hover:bg-accent/80"
										}`}
										onClick={() => {
											setMode(m);
										}}
										onKeyDown={(event) => {
											if (event.key === "Enter" || event.key === " ") {
												setMode(m);
											}
										}}
									>
										{t(label)}
									</button>
								))}
							</div>

							{/* Smoothing slider */}
							<div>
								<span className="text-xs font-medium mb-2 block">
									{t("Smoothing")}: {Math.round(smoothing * 100)}%
								</span>
								<Slider
									value={[smoothing * 100]}
									min={0}
									max={100}
									step={1}
									disabled={isAnalyzing}
									onValueChange={([value]) => setSmoothing(value / 100)}
								/>
							</div>

							{/* Zoom slider — higher = more zoom */}
							<div>
								<span className="text-xs font-medium mb-2 block">
									{t("Zoom")}: {zoomLevel.toFixed(1)}x
								</span>
								<Slider
									value={[zoomLevel * 10]}
									min={10}
									max={30}
									step={1}
									disabled={isAnalyzing}
									onValueChange={([value]) => setZoomLevel(value / 10)}
								/>
							</div>

							{/* Contain in frame toggle — always visible */}
							<div>
								<span className="text-xs font-medium mb-2 block">
									{t("Contain in Frame")}
								</span>
								<button
									type="button"
									disabled={isAnalyzing}
									className={`w-full flex items-center justify-center text-center rounded-sm px-3 py-2 text-xs transition-colors ${
										containInFrame
											? "bg-primary text-primary-foreground"
											: "bg-accent hover:bg-accent/80"
									}`}
									onClick={handleContainInFrameToggle}
									onKeyDown={(event) => {
										if (event.key === "Enter" || event.key === " ") {
											handleContainInFrameToggle();
										}
									}}
								>
									{containInFrame
										? t("Constrained (no black edges)")
										: t("Free (may show black edges)")}
								</button>
							</div>

							{/* Progress bar */}
							{isAnalyzing && (
								<div className="space-y-1">
									<div className="bg-accent h-1.5 rounded-full overflow-hidden">
										<div
											className="bg-primary h-full transition-all duration-200"
											style={{ width: `${progress}%` }}
										/>
									</div>
									<span className="text-muted-foreground text-[10px]">
										{progress}%
									</span>
								</div>
							)}
						</div>
						{/* Action buttons */}
						<div className="flex flex-col gap-2 mt-2">
							{status === "idle" && (
								<Button
									onClick={handleStartTracking}
									size="sm"
									className="w-full"
								>
									{t("Start Tracking")}
								</Button>
							)}

							{(status === "ready" || status === "error") && (
								<>
									<div className="flex gap-2">
										<Button
											onClick={handleToggleEnabled}
											size="sm"
											className="flex-1"
										>
											{enabled ? t("Disable") : t("Enable")}
										</Button>
										<Button
											onClick={handleStartTracking}
											size="sm"
											className="flex-1"
										>
											{t("Re-track")}
										</Button>
									</div>
									<Button
										onClick={handleRemoveTracking}
										size="sm"
										variant="destructive-foreground"
										className="w-full"
									>
										{t("Remove Tracking")}
									</Button>
								</>
							)}

							{status === "error" && (
								<p className="text-destructive text-[10px] text-center">
									{t("Tracking failed. Please try again.")}
								</p>
							)}
						</div>
					</>
				)}
			</div>
		</div>
	);
}
