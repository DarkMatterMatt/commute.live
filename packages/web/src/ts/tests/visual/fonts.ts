import { readFileSync } from "node:fs";

/** An @font-face rule with the font's Latin characters inline, as SVG images can't load files. */
export function fontFace(family: string, weight: string): string {
    const name = family.toLowerCase().replace(" ", "-");
    const file = require.resolve(`@fontsource/${name}/files/${name}-latin-${weight}-normal.woff2`);
    return `@font-face {
        font-family: "${family}";
        font-weight: ${weight};
        src: url("data:font/woff2;base64,${readFileSync(file, "base64")}") format("woff2");
    }`;
}

/** The CSS for a Google Fonts URL, with families such as "Roboto:wght@400;700" or "Roboto". */
export function googleFontsCss(url: string): string {
    return new URL(url).searchParams.getAll("family").flatMap(param => {
        const [family, weights = "400"] = param.split(":wght@");
        return weights.split(";").map(weight => fontFace(family, weight));
    }).join("\n");
}
