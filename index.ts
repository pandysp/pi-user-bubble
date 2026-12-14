// Draws your messages in pi as a right-aligned bubble with a rounded outline, like chat apps.
// Display only: the message in the session and the model's context is unchanged.

import { visibleWidth } from "@earendil-works/pi-tui";

const NBSP = "\u00a0"; // Markdown keeps it, while it trims leading spaces
const BORDER = "\x1b[38;2;102;102;102m"; // #666666
const RESET = "\x1b[39m";
const SHARE = 0.7; // widest bubble, as a share of the available width
const PADDING_X = 2; // spaces between the outline and the text
const MIN_TEXT = 12;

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

/** Wraps plain text at word boundaries to lines no wider than max columns. Empty lines stay. */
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

/** Escapes Markdown so the text shows exactly as typed. */
function literal(text: string): string {
	return text.replace(/[\\`*_{}[\]()#+\-.!|<>~&]/g, "\\$&");
}

/**
 * Returns Markdown that renders the text as a bubble at the right edge of width columns:
 * a rounded outline, one empty row above and below, PADDING_X spaces at each side.
 */
export function bubble(text: string, width: number): string {
	const frame = 2 + 2 * PADDING_X;
	const max = Math.max(MIN_TEXT, Math.floor(width * SHARE) - frame);
	const lines = wrap(text, max);
	const inner = Math.max(...lines.map(visibleWidth));
	const indent = NBSP.repeat(Math.max(0, width - inner - frame));
	const padding = NBSP.repeat(PADDING_X);
	const row = (line: string) =>
		`${BORDER}│${RESET}${padding}${literal(line)}${NBSP.repeat(inner - visibleWidth(line))}${padding}${BORDER}│${RESET}`;
	const rule = "─".repeat(inner + 2 * PADDING_X);
	const rows = [`${BORDER}╭${rule}╮${RESET}`, row(""), ...lines.map(row), row(""), `${BORDER}╰${rule}╯${RESET}`];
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
