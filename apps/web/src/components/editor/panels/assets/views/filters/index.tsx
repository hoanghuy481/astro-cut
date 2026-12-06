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
import type { FilterElement } from "@/types/timeline";
import { isFilterElement } from "@/lib/timeline/element-utils";
import { ensureFilterTrack } from "@/lib/timeline/track-utils";
import { buildFilterElement } from "@/lib/timeline/element-utils";

const SAMPLE_IMAGE = "/image/sample-image.jpeg";
const DEFAULT_FILTER_DURATION = 2;

export function FiltersView() {
	const { t } = useTranslation();
	const editor = useEditor();

	// Ensure filter track exists when filters panel is opened
	useEffect(() => {
		const tracks = editor.timeline.getTracks();
		const hasFilterTrack = tracks.some((tr) => tr.type === "filter");
		if (!hasFilterTrack) {
			const result = ensureFilterTrack({ tracks });
			editor.timeline.updateTracks(result.tracks);
		}
	}, [editor]);

	const tracks = editor.timeline.getTracks();
	const filterTrack = tracks.find((tr) => tr.type === "filter");

	// Find selected filter element on the filter track
	const selectedRefs = editor.selection.getSelectedElements();
	let selectedFilterElement: FilterElement | undefined;
	let selectedFilterTrackId: string | undefined;

	if (filterTrack) {
		for (const ref of selectedRefs) {
			if (ref.trackId === filterTrack.id) {
				const element = filterTrack.elements.find(
					(el) => el.id === ref.elementId,
				);
				if (element && isFilterElement(element)) {
					selectedFilterElement = element;
					selectedFilterTrackId = filterTrack.id;
					break;
				}
			}
		}
	}

	return (
		<FilterContent
			editor={editor}
			t={t}
			filterTrack={filterTrack}
			selectedFilterElement={selectedFilterElement}
			selectedFilterTrackId={selectedFilterTrackId}
		/>
	);
}

function FilterContent({
	editor,
	t,
	filterTrack,
	selectedFilterElement,
	selectedFilterTrackId,
}: {
	editor: ReturnType<typeof useEditor>;
	t: (key: string) => string;
	filterTrack: ReturnType<typeof editor.timeline.getTracks>[number] | undefined;
	selectedFilterElement: FilterElement | undefined;
	selectedFilterTrackId: string | undefined;
}) {
	const [activeCategory, setActiveCategory] = useState<FilterCategory>(
		FILTER_CATEGORIES[0].key,
	);

	const filters = FILTER_PRESETS.filter((f) => f.category === activeCategory);
	const activeFilterId = selectedFilterElement?.filterId;
	const filterIntensity = selectedFilterElement?.intensity ?? 1;

	const ensureTrack = useCallback((): string => {
		if (filterTrack) return filterTrack.id;
		const tracks = editor.timeline.getTracks();
		const result = ensureFilterTrack({ tracks });
		editor.timeline.updateTracks(result.tracks);
		return result.filterTrackId;
	}, [editor, filterTrack]);

	const handleSelectFilter = useCallback(
		(filter: FilterPreset) => {
			const currentTime = editor.playback.getCurrentTime();

			// If this filter is already selected, deselect (remove the clip)
			if (
				selectedFilterElement &&
				selectedFilterTrackId &&
				selectedFilterElement.filterId === filter.id
			) {
				editor.timeline.deleteElements({
					elements: [
						{
							trackId: selectedFilterTrackId,
							elementId: selectedFilterElement.id,
						},
					],
				});
				return;
			}

			// If there's an existing selected filter on the filter track,
			// update its filterId instead of creating a new one
			if (
				selectedFilterElement &&
				selectedFilterTrackId
			) {
				editor.timeline.updateElements({
					updates: [
						{
							trackId: selectedFilterTrackId,
							elementId: selectedFilterElement.id,
							updates: { filterId: filter.id, name: filter.name },
						},
					],
				});
				return;
			}

			// Create a new filter element at playhead position
			const trackId = ensureTrack();
			const totalDuration = editor.timeline.getTotalDuration();
			const remainingTime = Math.max(0, totalDuration - currentTime);
			const duration = Math.min(
				DEFAULT_FILTER_DURATION,
				remainingTime || DEFAULT_FILTER_DURATION,
			);

			const element = buildFilterElement({
				filterId: filter.id,
				name: filter.name,
				duration,
				startTime: currentTime,
				intensity: 1,
			});

			editor.timeline.insertElement({
				element,
				placement: { mode: "explicit", trackId },
			});
		},
		[
			editor,
			selectedFilterElement,
			selectedFilterTrackId,
			ensureTrack,
		],
	);

	const handleClearFilter = useCallback(() => {
		if (selectedFilterElement && selectedFilterTrackId) {
			editor.timeline.deleteElements({
				elements: [
					{
						trackId: selectedFilterTrackId,
						elementId: selectedFilterElement.id,
					},
				],
			});
		}
	}, [editor, selectedFilterElement, selectedFilterTrackId]);

	const handleIntensityChange = useCallback(
		([value]: number[]) => {
			if (!selectedFilterElement || !selectedFilterTrackId) return;
			const intensity = value / 100;
			editor.timeline.updateElements({
				updates: [
					{
						trackId: selectedFilterTrackId,
						elementId: selectedFilterElement.id,
						updates: { intensity },
					},
				],
			});
		},
		[editor, selectedFilterElement, selectedFilterTrackId],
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
					{/* "None" / remove filter option */}
					<button
						type="button"
						onClick={handleClearFilter}
						className={`flex flex-col items-center gap-1 rounded-sm p-1 transition-colors ${
							!activeFilterId
								? "ring-2 ring-primary"
								: "hover:bg-accent/50"
						}`}
						onKeyDown={(event) => {
							if (event.key === "Enter" || event.key === " ") {
								handleClearFilter();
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

			{/* Intensity slider — shown when a filter clip is selected */}
			{activeFilterId && selectedFilterElement && (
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
