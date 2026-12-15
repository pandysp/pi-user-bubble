<!-- pi session 5d3ae6aa-0cba-4a88-b1aa-4e5a7bbf59bf, 2026-12-15 -->
# MRE: a frame drawn by an extension breaks on Markdown

Not part of the package (pi only loads `../index.ts`). Evidence for a possible feature request to pi.

**The point:** an extension can only change a user message by returning Markdown (`registerMarkdownTransformer`). Anything it draws around the text, like a frame, becomes part of that Markdown, so Markdown in the message pairs across lines and through the frame.

## Run

```sh
cp session.jsonl /tmp/mre-session.jsonl   # pi writes to the session file
pi --no-extensions -e ./frame.ts --session /tmp/mre-session.jsonl
```

Or type the three messages yourself in `pi --no-extensions -e ./frame.ts`.

## Result (pi 1.10.0, 80 columns)

```
┌───────────────────┐
│ no markdown here, │
│ just two lines    │
└───────────────────┘
reply 1
┌───────────────┐
│ a code block: │
│ js         │\ │ const x = 1;  │\ │            │
└───────────────┘
reply 2
┌──────┐
│ one │
│ two │
└──────┘
reply 3
```

1. Plain text: the frame holds.
2. A code fence (```` ```js ```` … ```` ``` ````): the fence lines pair through the frame and the block collapses into one row, with the hard-break backslashes showing.
3. `*one` / `two*`: the stars pair across lines, so both frame rows lose a column and the `│` between them is italicised.

Stock pi renders 2 as a code block and 3 as italics over two lines, which is fine there because nothing is drawn around the text.
