/*! Copyright (c) 2026, XAPP AI */
import { expect } from "chai";
import { createRequire } from "node:module";

import { toHTML } from "stentor-utils";

import { ContactCaptureHandler } from "../index";

// Pins the runtime behaviour the Node version underneath us has to keep.
// stentor-utils pulls sanitize-html, whose htmlparser2 12 is ESM-only, through
// CommonJS require() (require(esm)). Node's module loader and the ts-node/esm
// loader hook used by `yarn test` both sit on that path.
describe("runtime module loading", () => {
    const req = createRequire(__filename);

    it("loads the ESM-only htmlparser2 through a CommonJS require()", () => {
        const htmlparser2 = req("htmlparser2");
        expect(htmlparser2.Parser).to.be.a("function");
    });

    it("loads sanitize-html through a CommonJS require()", () => {
        const sanitize = req("sanitize-html");
        expect(sanitize).to.be.a("function");
        expect(sanitize("<b>ok</b><script>alert(1)</script>")).to.equal("<b>ok</b>");
    });

    it("renders markdown and strips scripts through stentor-utils toHTML()", () => {
        expect(toHTML("hi <script>x</script>**b**")).to.equal("<p>hi <strong>b</strong></p>\n");
    });

    it("loads the package entry point", () => {
        expect(ContactCaptureHandler).to.be.a("function");
    });
});
