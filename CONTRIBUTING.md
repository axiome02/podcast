# Contributing to Wavecast

Thanks for your interest! Contributions of every size are welcome: bug reports,
translations, new visual styles, documentation, code. Issues and pull requests
can be written in English or French.

## Setup

```bash
git clone <your fork URL>
cd wavecast
npm install
npm run dev     # app with live reload
npm test        # unit tests
```

## Guidelines

- **Keep it simple.** Wavecast is meant to stay easy to read for beginners:
  plain JavaScript modules, no UI framework, small functions with a comment
  explaining *why* when it is not obvious.
- **Keep audio and style logic pure.** Code in `src/audio/` and `src/visual/styles.js`
  should not touch the DOM, so it can be tested in Node. Add or update tests in
  `tests/` when you change it.
- **Everything stays in the browser.** No feature should upload user audio to a server.
- **Translate new texts.** Any text shown to users goes through `src/i18n.js`
  (`data-i18n="key"` in the HTML, `t('key')` in JavaScript), in English and French.

## Common tasks

**Add an editing tool**
1. Add a pure function in `src/audio/edit.js` and a `case` in `applyOperation`.
2. Add tests in `tests/edit.test.js`.
3. Add a button in `index.html` and wire it in `src/main.js` with `runEdit({ type: '…' })`.

**Add a visualization**
1. Add its name to `WAVEFORM_TYPES` in `src/visual/styles.js`.
2. Write a `drawSomething(ctx, values, area)` function in `src/visual/renderer.js`
   and add it to the `switch` in `drawFrame`.
3. Add an `<option>` in `index.html` and its label in `src/i18n.js`.

**Add a built-in style:** add an entry to `BUILTIN_STYLES` in `src/visual/styles.js`.

**Add a language:** copy the `en` block in `src/i18n.js`, translate it, and add
the language name in the selector setup at the end of `src/main.js`.

## Pull requests

1. Create a branch from `main`.
2. Make sure `npm test` and `npm run build` pass (the CI checks both).
3. Describe what you changed and why. Add a screenshot for visual changes.
