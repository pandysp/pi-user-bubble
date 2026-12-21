// Draws your messages in pi as a right-aligned bubble with a rounded outline, like chat apps.
// Display only: the message in the session and the model's context is unchanged.

import { Markdown, visibleWidth } from "@earendil-works/pi-tui";

const NBSP = "\u00a0"; // Markdown keeps it, while it trims leading spaces
const BORDER = "\x1b[38;2;102;102;102m"; // #666666
const RESET = "\x1b[39m";
const SHARE = 0.7; // widest bubble, as a share of the available width
const PADDING_X = 2; // spaces between the outline and the text
const MIN_TEXT = 12;
const PADDING = NBSP.repeat(PADDING_X); // measured and drawn with the same padding

/** Splits one word into pieces no wider than max columns. */
function breakWord(word: string, max: number): string[] {
	const pieces: string[] = [];
	let piece = "";
	for (const char of word) {
		if (piece && visibleWidth(piece + char) > max) {
			pieces.push(piece);
			piece = "";
		}
		piece += char;
	}
	if (piece) pieces.push(piece);
	return pieces;
}

/**
 * Keeps Markdown from pairing across rows of the bubble, which would pull the outline apart.
 * Only a delimiter character that occurs in more than one row can pair across rows. In each row
 * where such a character occurs an odd number of times, it can't be fully paired within the row,
 * so its occurrences there are swapped for look-alikes and show as typed.
 * Changed 2026-12-15 by pi session 5d3ae6aa-0cba-4a88-b1aa-4e5a7bbf59bf: skip characters found in one row only.
 */
const LOOKALIKE: Record<string, string> = { "`": "\u02cb", "*": "\u2217", "_": "\u02cd", "~": "\u02dc" };
function balance(lines: string[]): string[] {
	let out = lines;
	for (const [char, lookalike] of Object.entries(LOOKALIKE)) {
		if (out.filter((line) => line.includes(char)).length < 2) continue;
		out = out.map((line) => (line.split(char).length % 2 === 0 ? line.split(char).join(lookalike) : line));
	}
	return out;
}

export function wrap(text: string, max: number): string[] {
	const lines: string[] = [];
	for (const paragraph of text.replace(/\r/g, "").replace(/\t/g, "    ").split("\n")) {
		if (paragraph.trim() === "") {
			lines.push("");
			continue;
		}
		let line = "";
		for (const word of paragraph.split(/ +/).filter(Boolean)) {
			for (const piece of visibleWidth(word) > max ? breakWord(word, max) : [word]) {
				if (!line) line = piece;
				else if (visibleWidth(`${line} ${piece}`) <= max) line += ` ${piece}`;
				else {
					lines.push(line);
					line = piece;
				}
			}
		}
		if (line) lines.push(line);
	}
	while (lines.length > 1 && lines[lines.length - 1] === "") lines.pop();
	while (lines.length > 1 && lines[0] === "") lines.shift();
	return lines;
}

// pi renders user messages as Markdown with these options (UserMessageComponent).
export const USER_MARKDOWN = { preserveOrderedListMarkers: true, preserveBackslashEscapes: true };
const plain = (s: string) => s;
export const PLAIN_THEME = {
	heading: plain, link: plain, linkUrl: plain, code: plain, codeBlock: plain, codeBlockBorder: plain,
	quote: plain, quoteBorder: plain, hr: plain, listBullet: plain, bold: plain, italic: plain,
	strikethrough: plain, underline: plain,
};

/**
 * Columns a line takes once pi has rendered its inline Markdown (backticks, stars and the like disappear).
 * Measured after the padding, as it is drawn: at the start of a line, "150) + more" would render as a list.
 * Changed 2026-12-21 by pi session bubble-extension-bug: measure behind the padding, not alone.
 */
function shownWidth(line: string): number {
	if (line === "") return 0;
	const rows = new Markdown(PADDING + line, 0, 0, PLAIN_THEME as any, undefined, USER_MARKDOWN as any).render(10_000);
	return Math.max(0, ...rows.map((row: string) => visibleWidth(row.trimEnd()))) - PADDING_X;
}

/**
 * Returns Markdown that renders the text as a bubble at the right edge of width columns:
 * a rounded outline, one empty row above and below, PADDING_X spaces at each side.
 */
export function bubble(text: string, width: number): string {
	const frame = 2 + 2 * PADDING_X;
	const max = Math.max(MIN_TEXT, Math.floor(width * SHARE) - frame);
	const lines = balance(wrap(text, max));
	const widths = lines.map(shownWidth);
	const inner = Math.max(...widths);
	const indent = NBSP.repeat(Math.max(0, width - inner - frame));
	const row = (line: string, shown: number) =>
		`${BORDER}│${RESET}${PADDING}${line}${NBSP.repeat(inner - shown)}${PADDING}${BORDER}│${RESET}`;
	const rule = "─".repeat(inner + 2 * PADDING_X);
	const rows = [
		`${BORDER}╭${rule}╮${RESET}`,
		row("", 0),
		...lines.map((line, i) => row(line, widths[i])),
		row("", 0),
		`${BORDER}╰${rule}╯${RESET}`,
	];
	// A backslash at the end of a line is a hard line break in Markdown.
	return rows.map((r) => indent + r).join("\\\n");
}

export default function (pi: any) {
	pi.registerMarkdownTransformer(
		(markdown: string, ctx: { availableWidth: number; isStreaming: boolean }) =>
			ctx.isStreaming ? markdown : bubble(markdown, ctx.availableWidth),
		{ messageTypes: ["user"] },
	);
}
