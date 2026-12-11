/** WCAG 2.2 contrast, measured on colours as the browser renders them. */

let context: CanvasRenderingContext2D | null | undefined;

/** Any CSS colour the browser understands (oklch() included), as 8-bit sRGB. */
export function toSrgb(cssColour: string): [number, number, number] {
	context ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
	if (!context) throw new Error('No 2D canvas to resolve colours with');
	context.clearRect(0, 0, 1, 1);
	context.fillStyle = '#000';
	context.fillStyle = cssColour;
	context.fillRect(0, 0, 1, 1);
	const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;
	return [r, g, b];
}

function channel(value: number): number {
	const c = value / 255;
	return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance([r, g, b]: [number, number, number]): number {
	return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(foreground: string, background: string): number {
	const a = relativeLuminance(toSrgb(foreground));
	const b = relativeLuminance(toSrgb(background));
	return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** The rendered foreground and background of an element, and their contrast. */
export function elementContrast(element: Element): number {
	const style = getComputedStyle(element);
	return contrastRatio(style.color, style.backgroundColor);
}
