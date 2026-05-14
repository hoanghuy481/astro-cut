/**
 * Parse a CSS filter string and scale all values by intensity (0-1).
 * At intensity 0, all filter values are at their neutral (identity) level.
 * At intensity 1, the full filter is applied.
 */

interface FilterPart {
	name: string;
	value: number;
	unit: string;
}

// Neutral values for each filter function (the value that has no effect)
const NEUTRAL_VALUES: Record<string, number> = {
	brightness: 1,
	contrast: 1,
	saturate: 1,
	grayscale: 0,
	sepia: 0,
	invert: 0,
	opacity: 1,
	blur: 0,
	"hue-rotate": 0,
	"drop-shadow-blur": 0,
};

const NEUTRAL_UNITS: Record<string, string> = {
	brightness: "",
	contrast: "",
	saturate: "",
	grayscale: "",
	sepia: "",
	invert: "",
	opacity: "",
	blur: "px",
	"hue-rotate": "deg",
};

function parseFilterString(css: string): FilterPart[] {
	const parts: FilterPart[] = [];
	// Match filter functions: name(value) or name(valueunit)
	const regex = /(\w[\w-]*)\(([\d.-]+)(\w*)%?\)/g;

	const matches = [...css.matchAll(regex)];
	for (const m of matches) {
		const name = m[1];
		const valueStr = m[2];
		const unit = m[3] || NEUTRAL_UNITS[name] || "";
		parts.push({
			name,
			value: Number.parseFloat(valueStr),
			unit,
		});
	}

	return parts;
}

/**
 * Scale a CSS filter string by intensity.
 * @param css - The full filter CSS string (e.g. "brightness(1.5) saturate(1.2)")
 * @param intensity - 0 to 1, where 0 = no effect, 1 = full effect
 * @returns The scaled CSS filter string
 */
export function scaleFilterIntensity({
	css,
	intensity,
}: {
	css: string;
	intensity: number;
}): string {
	if (intensity >= 1) return css;
	if (intensity <= 0) return "";

	const parts = parseFilterString(css);
	if (parts.length === 0) return "";

	return parts
		.map((part) => {
			const neutral = NEUTRAL_VALUES[part.name] ?? 0;
			const neutralUnit = NEUTRAL_UNITS[part.name] ?? "";
			const unit = part.unit || neutralUnit;
			const scaled = neutral + (part.value - neutral) * intensity;
			return `${part.name}(${scaled}${unit})`;
		})
		.join(" ");
}
