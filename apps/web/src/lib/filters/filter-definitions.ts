export type FilterCategory =
	| "portrait"
	| "food"
	| "vintage"
	| "nature"
	| "urban"
	| "cinematic"
	| "bw";

export interface FilterPreset {
	id: string;
	name: string;
	category: FilterCategory;
	cssFilter: string;
}

export interface FilterCategoryInfo {
	key: FilterCategory;
	label: string;
}

export const FILTER_CATEGORIES: FilterCategoryInfo[] = [
	{ key: "portrait", label: "Portrait" },
	{ key: "food", label: "Food" },
	{ key: "vintage", label: "Vintage" },
	{ key: "nature", label: "Nature" },
	{ key: "urban", label: "Urban" },
	{ key: "cinematic", label: "Cinematic" },
	{ key: "bw", label: "B&W" },
];

export const FILTER_PRESETS: FilterPreset[] = [
	// -- Portrait --
	{
		id: "natural",
		name: "Natural",
		category: "portrait",
		cssFilter: "brightness(1.05) contrast(0.95) saturate(1.1)",
	},
	{
		id: "soft-glow",
		name: "Soft Glow",
		category: "portrait",
		cssFilter: "brightness(1.1) contrast(0.9) saturate(0.95)",
	},
	{
		id: "bright",
		name: "Bright",
		category: "portrait",
		cssFilter: "brightness(1.15) contrast(1.05) saturate(1.05)",
	},
	{
		id: "fresh",
		name: "Fresh",
		category: "portrait",
		cssFilter: "brightness(1.08) saturate(1.15) hue-rotate(-5deg)",
	},
	{
		id: "rosy",
		name: "Rosy",
		category: "portrait",
		cssFilter: "brightness(1.05) saturate(1.1) hue-rotate(10deg)",
	},
	{
		id: "smooth-skin",
		name: "Smooth Skin",
		category: "portrait",
		cssFilter: "brightness(1.12) contrast(0.88) saturate(0.95)",
	},

	// -- Food --
	{
		id: "warm-bite",
		name: "Warm Bite",
		category: "food",
		cssFilter: "brightness(1.1) contrast(1.1) saturate(1.3) hue-rotate(15deg)",
	},
	{
		id: "fresh-meal",
		name: "Fresh Meal",
		category: "food",
		cssFilter: "brightness(1.15) saturate(1.25) contrast(1.05)",
	},
	{
		id: "golden",
		name: "Golden",
		category: "food",
		cssFilter:
			"brightness(1.05) saturate(1.4) hue-rotate(25deg) contrast(0.95)",
	},
	{
		id: "vibrant-food",
		name: "Vibrant",
		category: "food",
		cssFilter: "saturate(1.5) contrast(1.1) brightness(1.05)",
	},
	{
		id: "delicious",
		name: "Delicious",
		category: "food",
		cssFilter: "brightness(1.1) saturate(1.35) contrast(1.1) hue-rotate(10deg)",
	},
	{
		id: "crispy",
		name: "Crispy",
		category: "food",
		cssFilter: "contrast(1.2) saturate(1.2) brightness(1.08)",
	},

	// -- Vintage --
	{
		id: "retro",
		name: "Retro",
		category: "vintage",
		cssFilter: "sepia(0.4) contrast(0.9) brightness(0.95)",
	},
	{
		id: "old-film",
		name: "Old Film",
		category: "vintage",
		cssFilter: "sepia(0.3) contrast(0.85) brightness(0.9) saturate(0.8)",
	},
	{
		id: "fade",
		name: "Fade",
		category: "vintage",
		cssFilter: "brightness(1.05) contrast(0.8) saturate(0.7)",
	},
	{
		id: "warm-memory",
		name: "Warm Memory",
		category: "vintage",
		cssFilter: "sepia(0.25) brightness(1.05) saturate(0.9) hue-rotate(10deg)",
	},
	{
		id: "classic",
		name: "Classic",
		category: "vintage",
		cssFilter: "sepia(0.2) contrast(0.95) brightness(1.0) saturate(0.85)",
	},
	{
		id: "nostalgia",
		name: "Nostalgia",
		category: "vintage",
		cssFilter: "sepia(0.35) brightness(0.9) contrast(0.9) saturate(0.75)",
	},

	// -- Nature --
	{
		id: "green-boost",
		name: "Green Boost",
		category: "nature",
		cssFilter:
			"brightness(1.05) saturate(1.2) hue-rotate(-10deg) contrast(1.1)",
	},
	{
		id: "sky-blue",
		name: "Sky Blue",
		category: "nature",
		cssFilter:
			"brightness(1.08) saturate(1.15) hue-rotate(-20deg) contrast(1.05)",
	},
	{
		id: "forest",
		name: "Forest",
		category: "nature",
		cssFilter:
			"brightness(0.95) contrast(1.15) saturate(1.3) hue-rotate(-5deg)",
	},
	{
		id: "sunset",
		name: "Sunset",
		category: "nature",
		cssFilter:
			"brightness(1.05) saturate(1.2) hue-rotate(20deg) contrast(0.95)",
	},
	{
		id: "ocean",
		name: "Ocean",
		category: "nature",
		cssFilter: "brightness(1.1) saturate(1.1) hue-rotate(-15deg) contrast(1.0)",
	},
	{
		id: "autumn",
		name: "Autumn",
		category: "nature",
		cssFilter: "brightness(1.0) saturate(1.25) hue-rotate(30deg) contrast(1.0)",
	},

	// -- Urban --
	{
		id: "cool-tone",
		name: "Cool Tone",
		category: "urban",
		cssFilter:
			"brightness(1.0) contrast(1.15) saturate(0.9) hue-rotate(-15deg)",
	},
	{
		id: "high-contrast",
		name: "High Contrast",
		category: "urban",
		cssFilter: "brightness(1.0) contrast(1.3) saturate(0.85)",
	},
	{
		id: "moody",
		name: "Moody",
		category: "urban",
		cssFilter: "brightness(0.9) contrast(1.2) saturate(0.8)",
	},
	{
		id: "matte",
		name: "Matte",
		category: "urban",
		cssFilter: "brightness(1.05) contrast(0.85) saturate(0.75)",
	},
	{
		id: "dark-street",
		name: "Dark Street",
		category: "urban",
		cssFilter:
			"brightness(0.85) contrast(1.25) saturate(0.9) hue-rotate(-5deg)",
	},
	{
		id: "neon-pop",
		name: "Neon Pop",
		category: "urban",
		cssFilter: "contrast(1.2) saturate(1.3) brightness(1.05)",
	},

	// -- Cinematic --
	{
		id: "teal-orange",
		name: "Teal & Orange",
		category: "cinematic",
		cssFilter:
			"brightness(1.05) contrast(1.1) saturate(1.15) hue-rotate(-10deg)",
	},
	{
		id: "blockbuster",
		name: "Blockbuster",
		category: "cinematic",
		cssFilter: "brightness(1.0) contrast(1.2) saturate(1.2)",
	},
	{
		id: "indie-film",
		name: "Indie Film",
		category: "cinematic",
		cssFilter: "brightness(0.95) contrast(1.1) saturate(0.9) hue-rotate(5deg)",
	},
	{
		id: "drama",
		name: "Drama",
		category: "cinematic",
		cssFilter: "brightness(0.9) contrast(1.25) saturate(0.85)",
	},
	{
		id: "action",
		name: "Action",
		category: "cinematic",
		cssFilter: "brightness(1.05) contrast(1.3) saturate(1.25)",
	},
	{
		id: "noir",
		name: "Noir",
		category: "cinematic",
		cssFilter: "brightness(0.85) contrast(1.35) saturate(0.7)",
	},

	// -- B&W --
	{
		id: "pure-bw",
		name: "Pure B&W",
		category: "bw",
		cssFilter: "saturate(0) contrast(1.1)",
	},
	{
		id: "warm-gray",
		name: "Warm Gray",
		category: "bw",
		cssFilter: "saturate(0) contrast(1.0) brightness(1.05) sepia(0.1)",
	},
	{
		id: "high-key-bw",
		name: "High Key",
		category: "bw",
		cssFilter: "saturate(0) brightness(1.15) contrast(0.9)",
	},
	{
		id: "low-key-bw",
		name: "Low Key",
		category: "bw",
		cssFilter: "saturate(0) brightness(0.85) contrast(1.3)",
	},
	{
		id: "silver",
		name: "Silver",
		category: "bw",
		cssFilter: "saturate(0) contrast(1.05) brightness(1.02)",
	},
	{
		id: "graphite",
		name: "Graphite",
		category: "bw",
		cssFilter: "saturate(0) contrast(1.2) brightness(0.95)",
	},
];
