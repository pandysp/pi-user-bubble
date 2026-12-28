// Renders bubbles through pi-tui's Markdown component, as pi does, and checks the shape.
import assert from "node:assert/strict";
import { test } from "node:test";
import { stripVTControlCharacters } from "node:util";
import { Markdown, visibleWidth } from "@earendil-works/pi-tui";
import { bubble, PLAIN_THEME, USER_MARKDOWN } from "../index.ts";

function render(text, width) {
	const rows = new Markdown(bubble(text, width), 0, 0, PLAIN_THEME, undefined, USER_MARKDOWN).render(width).map((l) => stripVTControlCharacters(l).trimEnd());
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
	"inline code at a wrap": "please run `npm test --watch` in the repo before you push anything to main today",
	"unpaired markers": "2 * 3 = 6 and snake_case and a lone ` backtick",
	"no visible text": "<!-- x -->",
	"bold across a wrap": "**this bold text is long enough that it wraps to the next row of the bubble at every width that is tested here, even the widest**",
	"code marks in two rows": "``\n``",
	"special spaces": "hello\u00a0\nline\u2028separator\n\u00a0\u00a0indented",
	"block starts": ["intro", "# heading", "> quote", "- item", "1) item", "150) + nested", "```", "~~~", "---", "[a]: http://example.com", "<div>", "| a | b |"].join("\n"),
};

for (const [name, input] of Object.entries(cases)) {
	test(`bubble keeps its shape: ${name}`, () => {
		for (const width of [40, 80, 124]) shape(render(input, width), width);
	});
}

test("rows that start like a Markdown block show as typed", () => {
	assert.equal(text(render(cases["block starts"], 124)), cases["block starts"]);
});

test("the reported message keeps its shape at every width", () => {
	// At width 181, a row started with "150) + having ...", one column wider than measured.
	const input =
		"I will pay roughly the same for 200 mbit less download (500 -> 300) and 100mbit more upload (50 --> 150) + having glasfaser in case after the minimum contract time of 24 months I want to change.";
	for (let width = 40; width <= 260; width++) shape(render(input, width), width);
});

test("prose shows as typed", () => {
	assert.equal(text(render(cases["long prose"], 400)), cases["long prose"]);
	assert.equal(text(render("silver platter 2.", 80)), "silver platter 2.");
});

test("a marker in only one row shows as typed", () => {
	assert.equal(text(render(cases["unpaired markers"], 124)), cases["unpaired markers"]);
});

test("inline Markdown is formatted the way pi formats user messages, edges stay aligned", () => {
	const rows = render(cases["inline code and emphasis"], 124);
	shape(rows, 124);
	assert.match(text(rows), /use npm test and not this # or > that/);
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
