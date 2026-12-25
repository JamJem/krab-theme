![New Year night: a crab dances, writes code, celebrates and waits by the tree](media/theme.gif)

# Crab theme for Claude Code

[По-русски](README.ru.md)

A dark New Year night for the Claude desktop app, drawn with text characters. A pixel crab by the tree shows what is happening in the chat.

## The crab reacts to everything

It writes along while you type, catches your message, thinks, reads, searches, codes, paints, hammers at commands, tests, ships gifts to Git, celebrates when the work is done and waves a sparkler when Claude waits for you. Click the background and it laughs, falls in love or gets dizzy.

![Crab scenes](media/reactions.gif)

## Install

**Claude desktop app:** in a Code chat click **+** next to the message box → **Plugins** → **Add marketplace**, enter `fluxo159/krab-theme`, then **Add plugin**.

**Terminal:**

```bash
claude plugin install krab-theme --marketplace fluxo159/krab-theme
```

The background is drawn in the desktop app (Code tab). A terminal window can't show it.

## Use

- `/my-theme` opens a card to pick from
- `/my-theme on` turns the theme on
- `/my-theme off` turns it off

Your choice is remembered for every chat. The theme is always dark, and its own texts are in Russian.

## Light on the battery

While Claude works or you type, only the crab moves. When the chat is quiet, the crab falls asleep after 40 seconds, and after a minute the whole picture stands still. Any event in the chat wakes it up.

## Tests

```bash
claude plugin test mod
```

## Privacy and license

The mod sends nothing anywhere. It stores one thing on your computer: whether the theme is on.

The code is under [MIT](LICENSE), except `mod/hooks/make-colors.js` and `make-colors.d.ts`, the color helper that Claude Code gives to mod authors.

This is a fan project, not made or endorsed by Anthropic. The crab is fan art of Clawd, the Claude Code mascot, which belongs to Anthropic. The MIT license does not cover the character.
