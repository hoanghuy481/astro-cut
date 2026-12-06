import type { MigrationResult, ProjectRecord } from "./types";
import { getProjectId, isRecord } from "./utils";

export function transformProjectV3ToV4({
	project,
}: {
	project: ProjectRecord;
}): MigrationResult<ProjectRecord> {
	const projectId = getProjectId({ project });
	if (!projectId) {
		return { project, skipped: true, reason: "no project id" };
	}

	if (isV4Project({ project })) {
		return { project, skipped: true, reason: "already v4" };
	}

	const scenesValue = project.scenes;
	if (!Array.isArray(scenesValue)) {
		return {
			project: { ...project, version: 4 },
			skipped: false,
		};
	}

	const migratedScenes = scenesValue
		.filter(isRecord)
		.map((scene: Record<string, unknown>) =>
			migrateScene({ scene }),
		);

	return {
		project: { ...project, scenes: migratedScenes, version: 4 },
		skipped: false,
	};
}

export { getProjectId } from "./utils";

function migrateScene({
	scene,
}: {
	scene: Record<string, unknown>;
}): Record<string, unknown> {
	const tracks = Array.isArray(scene.tracks) ? scene.tracks : [];
	const migratedTracks: Record<string, unknown>[] = [];
	const filterElements: Record<string, unknown>[] = [];
	let filterTrackId: string | null = null;

	for (const track of tracks) {
		if (!isRecord(track)) {
			migratedTracks.push(track as Record<string, unknown>);
			continue;
		}

		const elements = Array.isArray(track.elements) ? track.elements : [];
		const migratedElements: Record<string, unknown>[] = [];

		for (const element of elements) {
			if (!isRecord(element)) {
				migratedElements.push(element as Record<string, unknown>);
				continue;
			}

			const { activeFilterId, filterIntensity, ...rest } = element;

			// If the element had a filter, create a filter clip on the filter track
			if (
				typeof activeFilterId === "string" &&
				activeFilterId.length > 0
			) {
				if (!filterTrackId) {
					filterTrackId = crypto.randomUUID?.() ?? `filter-track-migrated`;
				}

				const elementStartTime =
					typeof rest.startTime === "number" ? rest.startTime : 0;
				const elementDuration =
					typeof rest.duration === "number" ? rest.duration : 5;
				const intensity =
					typeof filterIntensity === "number" ? filterIntensity : 1;

				filterElements.push({
					type: "filter",
					id: crypto.randomUUID?.() ?? `filter-${filterElements.length}`,
					name: activeFilterId,
					filterId: activeFilterId,
					startTime: elementStartTime,
					duration: elementDuration,
					intensity,
				});
			}

			migratedElements.push(rest as Record<string, unknown>);
		}

		migratedTracks.push({
			...track,
			elements: migratedElements,
		});
	}

	// Add filter track if any filter elements were created
	if (filterTrackId && filterElements.length > 0) {
		const filterTrack = {
			id: filterTrackId,
			name: "Filter track",
			type: "filter" as const,
			elements: filterElements,
			hidden: false,
		};

		// Insert filter track just before the main track
		const mainTrackIndex = migratedTracks.findIndex(
			(t) => isRecord(t) && t.type === "video" && t.isMain === true,
		);
		if (mainTrackIndex >= 0) {
			migratedTracks.splice(mainTrackIndex, 0, filterTrack);
		} else {
			migratedTracks.push(filterTrack);
		}
	}

	return { ...scene, tracks: migratedTracks };
}

function isV4Project({ project }: { project: ProjectRecord }): boolean {
	const versionValue = project.version;
	return typeof versionValue === "number" && versionValue >= 4;
}
