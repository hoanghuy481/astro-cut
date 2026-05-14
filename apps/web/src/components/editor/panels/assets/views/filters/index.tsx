"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "@i18next-toolkit/nextjs-approuter";
import { useEditor } from "@/hooks/use-editor";
import { Slider } from "@/components/ui/slider";
import {
	FILTER_CATEGORIES,
	FILTER_PRESETS,
	type FilterCategory,
	type FilterPreset,
} from "@/lib/filters/filter-definitions";
import { scaleFilterIntensity } from "@/lib/filters/filter-intensity";
import type { VideoElement, ImageElement } from "@/types/timeline";

const SAMPLE_IMAGE = "/image/sample-image.jpeg";

function isVideoOrImage(
	element: unknown,
): element is VideoElement | ImageElement {
	const e = element as { type?: string } | undefined;
	return e?.type === "video" || e?.type === "image";
}

export function FiltersView() {
	const { t } = useTranslation();
	const editor = useEditor();

	const selectedRefs = editor.selection.getSelectedElements();

	if (selectedRefs.length === 0) {
		return (
			<div className="text-muted-foreground p-4 text-sm">
				{t("Select a video or image on the timeline to apply filters.")}
			</div>
		);
	}

	const resolved = editor.timeline.getElementsWithTracks({
		elements: selectedRefs,
	});
	const firstResolved = resolved[0];
	const selectedElement = firstResolved?.element;
	const selectedTrackId = firstResolved?.track?.id;

	if (
		!selectedElement ||
		!isVideoOrImage(selectedElement) ||
		!selectedTrackId
	) {
		return (
			<div className="text-muted-foreground p-4 text-sm">
				{t("Select a video or image on the timeline to apply filters.")}
			</div>
		);
	}

	return (
		<FilterContent
			element={selectedElement}
			trackId={selectedTrackId}
			editor={editor}
			t={t}
		/>
	);
}

function FilterContent({
	element,
	trackId,
	editor,
	t,
}: {
	element: VideoElement | ImageElement;
	trackId: string;
	editor: ReturnType<typeof useEditor>;
	t: (key: string) => string;
}) {
	const [activeCategory, setActiveCategory] = useState<FilterCategory>(
		FILTER_CATEGORIES[0].key,
	);
	const activeFilterId = element.activeFilterId;
	const filterIntensity = element.filterIntensity ?? 1;

	const filters = FILTER_PRESETS.filter((f) => f.category === activeCategory);

	const handleSelectFilter = useCallback(
		(filter: FilterPreset) => {
			const newFilterId = activeFilterId === filter.id ? undefined : filter.id;

			editor.timeline.updateElements({
				updates: [
					{
						trackId,
						elementId: element.id,
						updates: {
							activeFilterId: newFilterId,
							filterIntensity: newFilterId ? filterIntensity : undefined,
						},
					},
				],
				pushHistory: true,
			});
		},
		[editor, trackId, element.id, activeFilterId, filterIntensity],
	);

	const handleIntensityChange = useCallback(
		([value]: number[]) => {
			const intensity = value / 100;
			editor.timeline.updateElements({
				updates: [
					{
						trackId,
						elementId: element.id,
						updates: { filterIntensity: intensity },
					},
				],
				pushHistory: true,
			});
		},
		[editor, trackId, element.id],
	);

	const baseCss = activeFilterId
		? FILTER_PRESETS.find((f) => f.id === activeFilterId)?.cssFilter
		: undefined;

	return (
		<div className="flex flex-col h-full">
			{/* Category tabs */}
			<div className="flex gap-0.5 px-4 pt-3 pb-2 overflow-x-auto">
				{FILTER_CATEGORIES.map((cat) => (
					<button
						key={cat.key}
						type="button"
						onClick={() => setActiveCategory(cat.key)}
						className={`shrink-0 rounded-sm px-3 py-1.5 text-xs transition-colors whitespace-nowrap ${
							activeCategory === cat.key
								? "bg-primary text-primary-foreground"
								: "bg-accent hover:bg-accent/80"
						}`}
						onKeyDown={(event) => {
							if (event.key === "Enter" || event.key === " ") {
								setActiveCategory(cat.key);
							}
						}}
					>
						{t(cat.label)}
					</button>
				))}
			</div>

			{/* Filter grid */}
			<div className="flex-1 overflow-y-auto px-4 pb-2">
				<div className="grid grid-cols-4 gap-2">
					{/* "None" / no filter option */}
					<button
						type="button"
						onClick={() =>
							editor.timeline.updateElements({
								updates: [
									{
										trackId,
										elementId: element.id,
										updates: {
											activeFilterId: undefined,
											filterIntensity: undefined,
										},
									},
								],
								pushHistory: true,
							})
						}
						className={`flex flex-col items-center gap-1 rounded-sm p-1 transition-colors ${
							!activeFilterId ? "ring-2 ring-primary" : "hover:bg-accent/50"
						}`}
						onKeyDown={(event) => {
							if (event.key === "Enter" || event.key === " ") {
								editor.timeline.updateElements({
									updates: [
										{
											trackId,
											elementId: element.id,
											updates: {
												activeFilterId: undefined,
												filterIntensity: undefined,
											},
										},
									],
									pushHistory: true,
								});
							}
						}}
					>
						<FilterPreviewImage filterCss={undefined} />
						<span className="text-[10px] text-muted-foreground">
							{t("None")}
						</span>
					</button>

					{filters.map((filter) => {
						const isActive = activeFilterId === filter.id;
						const previewCss = isActive
							? baseCss
								? scaleFilterIntensity({
										css: baseCss,
										intensity: filterIntensity,
									})
								: undefined
							: filter.cssFilter;

						return (
							<button
								key={filter.id}
								type="button"
								onClick={() => handleSelectFilter(filter)}
								className={`flex flex-col items-center gap-1 rounded-sm p-1 transition-colors ${
									isActive ? "ring-2 ring-primary" : "hover:bg-accent/50"
								}`}
								onKeyDown={(event) => {
									if (event.key === "Enter" || event.key === " ") {
										handleSelectFilter(filter);
									}
								}}
							>
								<FilterPreviewImage filterCss={previewCss} />
								<span className="text-[10px] text-muted-foreground truncate max-w-full">
									{filter.name}
								</span>
							</button>
						);
					})}
				</div>
			</div>

			{/* Intensity slider — shown when a filter is active */}
			{activeFilterId && (
				<div className="px-4 pb-3 pt-1 border-t">
					<div className="flex items-center justify-between mb-1.5">
						<span className="text-xs font-medium">{t("Intensity")}</span>
						<span className="text-[10px] text-muted-foreground">
							{Math.round(filterIntensity * 100)}%
						</span>
					</div>
					<Slider
						value={[filterIntensity * 100]}
						min={0}
						max={100}
						step={1}
						onValueChange={handleIntensityChange}
					/>
				</div>
			)}
		</div>
	);
}

function FilterPreviewImage({ filterCss }: { filterCss?: string }) {
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const [loaded, setLoaded] = useState(false);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;

		let cancelled = false;
		const img = new Image();

		img.onload = () => {
			if (cancelled || !canvas) return;

			const ctx = canvas.getContext("2d");
			if (!ctx) return;

			canvas.width = 80;
			canvas.height = 60;

			ctx.clearRect(0, 0, canvas.width, canvas.height);
			if (filterCss) {
				ctx.filter = filterCss;
			}
			const scale = Math.min(
				canvas.width / img.naturalWidth,
				canvas.height / img.naturalHeight,
			);
			const dw = img.naturalWidth * scale;
			const dh = img.naturalHeight * scale;
			const dx = (canvas.width - dw) / 2;
			const dy = (canvas.height - dh) / 2;
			ctx.drawImage(img, dx, dy, dw, dh);
			setLoaded(true);
		};

		img.onerror = (e) => {
			console.error("Filter preview image failed to load:", SAMPLE_IMAGE, e);
			if (!cancelled) setLoaded(true);
		};

		img.src = SAMPLE_IMAGE;

		return () => {
			cancelled = true;
		};
	}, [filterCss]);

	return (
		<div className="relative w-full aspect-4/3 bg-accent rounded-sm overflow-hidden">
			<canvas ref={canvasRef} className="w-full h-full object-cover" />
			{!loaded && (
				<div className="absolute inset-0 flex items-center justify-center">
					<div className="size-3 border-2 border-primary border-t-transparent rounded-full animate-spin" />
				</div>
			)}
		</div>
	);
}
