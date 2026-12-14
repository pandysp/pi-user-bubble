// Renders bubbles through pi-tui's Markdown component, as pi does, and checks the shape.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Markdown, visibleWidth } from "@earendil-works/pi-tui";
import { bubble } from "../index.ts";

const plain = (s) => s;
const theme = {
	heading: plain, link: plain, linkUrl: plain, code: plain, codeBlock: plain, codeBlockBorder: plain,
	quote: plain, quoteBorder: plain, hr: plain, listBullet: plain, bold: plain, italic: plain,
	strikethrough: plain, underline: plain,
};
const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "");

function render(text, width) {
	const rows = new Markdown(bubble(text, width), 0, 0, theme).render(width).map((l) => strip(l).trimEnd());
	while (rows.length && rows[rows.length - 1] === "") rows.pop();
	return rows;
}

function shape(rows, width) {
	assert.ok(rows[0].trim().startsWith("╭") && rows[0].endsWith("╮"), `top row: ${rows[0]}`);
	assert.ok(rows.at(-1).trim().startsWith("╰") && rows.at(-1).endsWith("╯"), `bottom row: ${rows.at(-1)}`);
	const widths = new Set(rows.map((r) => visibleWidth(r)));
	assert.deepEqual([...widths], [width], `every row ends at the right edge: ${[...widths]}`);
	const left = new Set(rows.map((r) => r.length - r.trimStart().length));
	assert.equal(left.size, 1, "all rows start in the same column");
	for (const r of rows.slice(1, -1)) assert.ok(r.trim().startsWith("│") && r.endsWith("│"), `side row: ${r}`);
}

const text = (rows) =>
	rows.slice(2, -2).map((r) => r.trim().slice(1, -1).replace(/\u00a0/g, " ").trim()).join("\n");

const cases = {
	"one line": "silver platter 2.",
	"long prose": "Can we do anything about the user message box and location? Like can we draw the box only around the words instead of full width? And can we position the text right aligned?",
	"two paragraphs": "First paragraph here.\n\nSecond one, a bit longer than the first.",
	list: "- first item\n- second item\n1. numbered",
	"code fence": "```js\nconst x = 1;\n```",
	"inline code and emphasis": "use `npm test` and *not* __this__ # or > that",
	emoji: "looks good 👍 thanks 🙏",
	"very long word": "x".repeat(120),
};

for (const [name, input] of Object.entries(cases)) {
	test(`bubble keeps its shape: ${name}`, () => {
		for (const width of [40, 80, 124]) shape(render(input, width), width);
	});
}

test("text shows exactly as typed, Markdown characters included", () => {
	assert.equal(text(render(cases["inline code and emphasis"], 124)), cases["inline code and emphasis"]);
	assert.equal(text(render(cases.list, 124)), cases.list);
	assert.equal(text(render(cases["code fence"], 124)), cases["code fence"]);
});

test("one empty row above and below the text", () => {
	const rows = render("hi", 80);
	assert.equal(rows.length, 5);
	assert.equal(rows[1].trim().replace(/[│\u00a0 ]/g, ""), "");
	assert.equal(rows[3].trim().replace(/[│\u00a0 ]/g, ""), "");
});

test("wraps to at most 70% of the width", () => {
	const rows = render(cases["long prose"], 100);
	assert.ok(visibleWidth(rows[0].trim()) <= 70, rows[0]);
	assert.ok(rows.length > 5);
});
