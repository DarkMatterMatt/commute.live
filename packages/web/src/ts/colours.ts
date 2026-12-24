import convert from "color-convert";

export const SUGGESTED_COLORS = [
    "#E94537",
    "#E67C13",
    "#CECE1D",
    "#1DCE1D",
    "#5555FF",
    "#9400D3",
    "#D30094",
];

/**
 * Choose to use light/dark text based on the background color
 * @see https://stackoverflow.com/a/3943023/6595777
 */
export function shouldUseLightText(backgroundHexStr: string): boolean {
    const [red, green, blue] = convert.hex.rgb(backgroundHexStr);
    return (red * 0.299) + (green * 0.587) + (blue * 0.114) <= 186;
}

export function getNewColor(existingColors: string[]): string {
    // return the first SUGGESTED_COLOR that hasn't already been used
    return SUGGESTED_COLORS.find(c => !existingColors.includes(c)) || SUGGESTED_COLORS[0];
}
