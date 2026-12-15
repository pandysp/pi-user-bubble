// MRE: a frame around user messages, drawn with the official Markdown transformer, breaks on Markdown.
// Run: pi -ne -e frame.ts, then send *one and two* on two lines. See README.md. pi session 5d3ae6aa-0cba-4a88-b1aa-4e5a7bbf59bf, 2026-12-15.
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
export default (pi: ExtensionAPI) =>
	pi.registerMarkdownTransformer((md) => {
		const lines = md.split("\n");
		const w = Math.max(...lines.map((l) => l.length));
		return [`┌${"─".repeat(w + 2)}┐`, ...lines.map((l) => `│ ${l.padEnd(w)} │`), `└${"─".repeat(w + 2)}┘`].join("\\\n");
	}, { messageTypes: ["user"] });
