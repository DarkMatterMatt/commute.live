import { assert, describe, expect, it } from "vitest";
import React from "../jsx_elem";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

describe("React.createElement", () => {
    it("appends string and element children in order", () => {
        const div = <div>before<span>middle</span>after</div>;

        assert(div instanceof HTMLDivElement);
        expect(div.childNodes).toHaveLength(3);
        expect(div.childNodes[0].textContent).toBe("before");
        expect(div.childNodes[1]).toBeInstanceOf(HTMLSpanElement);
        expect(div.childNodes[1].textContent).toBe("middle");
        expect(div.childNodes[2].textContent).toBe("after");
    });

    it("sets attributes", () => {
        const img = <img id="logo" class="icon large" data-route="NX1" />;

        assert(img instanceof HTMLImageElement);
        expect(img.id).toBe("logo");
        expect(img.className).toBe("icon large");
        expect(img.getAttribute("data-route")).toBe("NX1");
    });

    it("sets style properties from a style object", () => {
        const div = <div style={{ position: "absolute", left: "-13.5px" }} />;

        assert(div instanceof HTMLDivElement);
        expect(div.style.position).toBe("absolute");
        expect(div.style.left).toBe("-13.5px");
    });

    it("creates SVG tags in the SVG namespace", () => {
        const svg = <svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z" /></svg>;
        const circle = React.createElement("circle", { r: "12" });

        assert(svg instanceof Element);
        assert(svg.firstChild instanceof Element);
        assert(circle instanceof Element);
        expect(svg.namespaceURI).toBe(SVG_NAMESPACE);
        expect(svg.firstChild.namespaceURI).toBe(SVG_NAMESPACE);
        expect(svg.firstChild.localName).toBe("path");
        expect(circle.namespaceURI).toBe(SVG_NAMESPACE);
        expect(circle.getAttribute("r")).toBe("12");
    });

    it("creates other tags as HTML elements", () => {
        const div = <div><span /></div>;

        assert(div instanceof HTMLDivElement);
        expect(div.namespaceURI).toBe("http://www.w3.org/1999/xhtml");
        expect(div.firstChild).toBeInstanceOf(HTMLSpanElement);
    });

    it("calls function components", () => {
        const Badge = () => <span class="badge">new</span>;

        const div = <div><Badge /></div>;

        assert(div instanceof HTMLDivElement);
        expect(div.innerHTML).toBe("<span class=\"badge\">new</span>");
    });
});
