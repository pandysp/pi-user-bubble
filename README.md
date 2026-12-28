# pi-user-bubble

Shows your own messages in [pi](https://pi.dev) as a right-aligned bubble with a rounded outline, like a chat app:

```
                                          ╭─────────────────────────────╮
                                          │                             │
                                          │  can we position the text   │
                                          │  right aligned?             │
                                          │                             │
                                          ╰─────────────────────────────╯
```

The bubble is at most 70% of the width wide, with one empty row above and below the text and two spaces at each side. It only changes what you see: the message in the session and in the model's context stays as you typed it.

Requires **pi 1.10.0 or later**.

## Install

```sh
pi install git:github.com/pandysp/pi-user-bubble@v0.1.3
```

Then run `/reload` in a session, or start a new one.

**Your theme needs an empty background for user messages.** Otherwise pi still draws its full-width box behind the bubble. In your theme file (`~/.pi/agent/themes/<name>.json`), set:

```json
"userMessageBg": ""
```

pi's built-in `system`, `dark` and `light` themes keep their box, so copy one of them into a theme of your own first. See [pi's theme docs](https://docs.pi.dev/latest/themes).

## What it does

The extension registers a [Markdown transformer](https://docs.pi.dev/latest/extensions) for user messages. It wraps your text to fit the bubble, draws the outline with box-drawing characters and pushes the bubble to the right edge.

Your text is formatted the way pi formats user messages: `inline code`, *emphasis* and lists work, and something like `2 * 3 = 6 and snake_case` shows exactly as typed. Markdown that would reach from one line of the bubble into the next can't be formatted there, because it would pull the outline apart. So when one of `` ` `` `*` `_` `~` appears on several lines of the bubble, each line where it has no partner shows it as a look-alike character (`ˋ ∗ ˍ ˜`). That is also how code fences appear (`ˋˋˋjs`).

**Known limit:** some other Markdown can still shift the outline: HTML comments and links that wrap onto the next line, a line with `\[`, and lines with two of the same marker that don't pair with each other (`_-_T`).

pi runs the transformer again when the terminal width changes, so bubbles follow the window.

## Develop

```sh
npm install
npm run check
npm test
```

The tests render bubbles through pi-tui's Markdown component, as pi does, and check the shape at several widths.

## License

MIT
