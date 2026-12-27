import { readFileSync } from "node:fs";

/** An @font-face rule with the font's Latin characters inline, as SVG images can't load files. */
function fontFace(family: string, weight: number): string {
    const name = family.toLowerCase().replace(" ", "-");
    const file = require.resolve(`@fontsource/${name}/files/${name}-latin-${weight}-normal.woff2`);
    return `@font-face {
        font-family: "${family}";
        font-weight: ${weight};
        src: url("data:font/woff2;base64,${readFileSync(file, "base64")}") format("woff2");
    }`;
}

export const ROBOTO_MONO_CSS = fontFace("Roboto Mono", 400);

/** The fonts index.html asks Google Fonts for. */
export const APP_FONTS_CSS = [fontFace("Roboto", 400), fontFace("Roboto", 700), ROBOTO_MONO_CSS].join("\n");
