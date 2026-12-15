// MRE: an extension that draws a frame around user messages with the official Markdown transformer.
// The frame is part of the Markdown, so Markdown in the message can pair across lines and through the frame.
// pi session 5d3ae6aa-0cba-4a88-b1aa-4e5a7bbf59bf, 2026-12-15.
export default function (pi: any) {
	pi.registerMarkdownTransformer(
		(markdown: string) => {
			const lines = markdown.split("\n");
			const width = Math.max(...lines.map((line) => line.length));
			const row = (line: string) => `│ ${line.padEnd(width)} │`;
			return [`┌${"─".repeat(width + 2)}┐`, ...lines.map(row), `└${"─".repeat(width + 2)}┘`].join("\\\n");
		},
		{ messageTypes: ["user"] },
	);
}
