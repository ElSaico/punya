/** Helpers for story tests that read the theme as the browser renders it. */
import { toSrgb } from './contrast.ts';

type ColourProperty = 'color' | 'backgroundColor' | 'borderTopColor';

/** An element's rendered colour, as `r,g,b`. */
export function colourOf(element: Element, property: ColourProperty = 'color'): string {
	return toSrgb(getComputedStyle(element)[property]).join(',');
}

/** A theme token's rendered colour, as `r,g,b`. */
export function tokenColour(token: string): string {
	return variableColour(`--color-${token}`);
}

/** Any colour custom property's rendered colour, such as `--power-yuri-grom`, as `r,g,b`. */
export function variableColour(property: string): string {
	const probe = document.createElement('span');
	probe.style.color = `var(${property})`;
	document.body.appendChild(probe);
	try {
		return colourOf(probe);
	} finally {
		probe.remove();
	}
}

/** Waits out the theme's colour transitions. */
export function settle(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 300));
}
