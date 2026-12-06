export const v3ProjectWithFilter = {
	id: "project-v3-filter-1",
	version: 3,
	metadata: {
		id: "project-v3-filter-1",
		name: "V3 Project With Filter",
		thumbnail: "",
		duration: 25.5,
		createdAt: "2024-06-01T10:00:00.000Z",
		updatedAt: "2024-06-01T14:00:00.000Z",
	},
	settings: {
		fps: 30,
		canvasSize: { width: 1920, height: 1080 },
		background: { type: "color", color: "#000000" },
	},
	currentSceneId: "scene-main",
	scenes: [
		{
			id: "scene-main",
			name: "Main scene",
			isMain: true,
			tracks: [
				{
					id: "track-1",
					type: "video",
					name: "Video Track",
					isMain: true,
					elements: [
						{
							id: "element-1",
							type: "video",
							mediaId: "media-1",
							name: "My Video",
							startTime: 0,
							duration: 10,
							trimStart: 0,
							trimEnd: 0,
							activeFilterId: "warm-bite",
							filterIntensity: 0.8,
							transform: { scale: 1, position: { x: 0, y: 0 }, rotate: 0 },
							opacity: 1,
						},
						{
							id: "element-2",
							type: "video",
							mediaId: "media-2",
							name: "No Filter Video",
							startTime: 10,
							duration: 15.5,
							trimStart: 0,
							trimEnd: 0,
							transform: { scale: 1, position: { x: 0, y: 0 }, rotate: 0 },
							opacity: 1,
						},
					],
				},
			],
			bookmarks: [],
			createdAt: "2024-06-01T10:00:00.000Z",
			updatedAt: "2024-06-01T14:00:00.000Z",
		},
	],
};

export const v3Project = {
	id: "project-v3-123",
	version: 3,
	metadata: {
		id: "project-v3-123",
		name: "My V3 Project",
		thumbnail: "data:image/png;base64,xyz789",
		duration: 25.5,
		createdAt: "2024-05-01T10:00:00.000Z",
		updatedAt: "2024-05-01T14:00:00.000Z",
	},
	settings: {
		fps: 30,
		canvasSize: { width: 1920, height: 1080 },
		background: { type: "color", color: "#000000" },
	},
	currentSceneId: "scene-main",
	scenes: [
		{
			id: "scene-main",
			name: "Main scene",
			isMain: true,
			tracks: [
				{
					id: "track-1",
					type: "video",
					name: "Video Track",
					isMain: true,
					elements: [
						{
							id: "element-1",
							type: "video",
							mediaId: "media-1",
							startTime: 0,
							duration: 25.5,
							trimStart: 0,
							trimEnd: 0,
						},
					],
				},
			],
			bookmarks: [],
			createdAt: "2024-05-01T10:00:00.000Z",
			updatedAt: "2024-05-01T14:00:00.000Z",
		},
	],
};
