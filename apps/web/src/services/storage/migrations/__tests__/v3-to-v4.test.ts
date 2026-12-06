import { describe, expect, test } from "vitest";
import {
	getProjectId,
	transformProjectV3ToV4,
} from "../transformers/v3-to-v4";
import {
	v3Project,
	v3ProjectWithFilter,
} from "./fixtures";

describe("V3 to V4 Migration", () => {
	describe("transformProjectV3ToV4", () => {
		test("migrates elements with activeFilterId to filter clips on a filter track", () => {
			const result = transformProjectV3ToV4({
				project: v3ProjectWithFilter,
			});

			expect(result.skipped).toBe(false);
			expect(result.project.version).toBe(4);

			const scenes = result.project.scenes as Record<string, unknown>[];
			const tracks = scenes[0].tracks as Record<string, unknown>[];

			// Should have 2 tracks: video + filter
			expect(tracks.length).toBe(2);

			const filterTrack = tracks.find(
				(t) => t.type === "filter",
			) as Record<string, unknown>;
			expect(filterTrack).toBeDefined();
			expect(filterTrack.type).toBe("filter");

			const filterElements = filterTrack.elements as Record<string, unknown>[];
			expect(filterElements.length).toBe(1);
			expect(filterElements[0].filterId).toBe("warm-bite");
			expect(filterElements[0].intensity).toBe(0.8);
			expect(filterElements[0].startTime).toBe(0);
			expect(filterElements[0].duration).toBe(10);
		});

		test("removes activeFilterId and filterIntensity from migrated elements", () => {
			const result = transformProjectV3ToV4({
				project: v3ProjectWithFilter,
			});

			const scenes = result.project.scenes as Record<string, unknown>[];
			const tracks = scenes[0].tracks as Record<string, unknown>[];

			const videoTrack = tracks.find(
				(t) => t.type === "video",
			) as Record<string, unknown>;
			const videoElements = videoTrack.elements as Record<
				string,
				unknown
			>[];

			expect(videoElements[0]).not.toHaveProperty("activeFilterId");
			expect(videoElements[0]).not.toHaveProperty("filterIntensity");
		});

		test("handles project with no filters", () => {
			const result = transformProjectV3ToV4({ project: v3Project });

			expect(result.skipped).toBe(false);
			expect(result.project.version).toBe(4);

			const scenes = result.project.scenes as Record<string, unknown>[];
			const tracks = scenes[0].tracks as Record<string, unknown>[];

			// No filter track should be added when no filters exist
			const filterTrack = tracks.find((t) => t.type === "filter");
			expect(filterTrack).toBeUndefined();
		});

		test("skips already v4 projects", () => {
			const v4Project = { ...v3Project, version: 4 };
			const result = transformProjectV3ToV4({ project: v4Project });

			expect(result.skipped).toBe(true);
			expect(result.reason).toBe("already v4");
		});

		test("skips project with no id", () => {
			const result = transformProjectV3ToV4({
				project: { version: 3 },
			});

			expect(result.skipped).toBe(true);
			expect(result.reason).toBe("no project id");
		});
	});

	describe("getProjectId", () => {
		test("returns id from root level", () => {
			const projectWithRootId = { id: "root-id", metadata: {} };
			const id = getProjectId({ project: projectWithRootId });
			expect(id).toBe("root-id");
		});
	});
});
