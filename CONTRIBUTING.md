# Contributing to Composa

Thanks for helping. Bug reports, fixes, docs and new ideas are all welcome.

## Ways to help

- **Report a bug:** open an issue with the "Bug report" form. A short code sample or a link to a sandbox helps most.
- **Ask for a component or a prop:** use the "Feature request" form, and say what you are building.
- **Ask a question or share what you made:** use [Discussions](https://github.com/malik-mueez/composa-kit/discussions).
- **Fix something:** issues labelled `good first issue` are a good start. Comment on the issue first, so two people don't do the same work.

## Run it locally

```bash
git clone https://github.com/malik-mueez/composa-kit.git
cd composa-kit
npm install
npm run typecheck
npm test
npm run build:lib
```

You need Node 22 or newer.

Components live in `src/lib/components`, dashboard pieces in `src/lib/dashboard`, helpers in `src/lib/utils`.

## Tests

Tests live in `tests/` and use Node's built-in test runner (`node:test` and `node:assert/strict`), so there is nothing extra to install.

- Name the file `tests/<thing>.test.ts`. `npm test` picks it up on its own.
- Import the code with its `.ts` extension, for example `import { cn } from "../src/lib/utils/cn.ts"`.
- Node can run `.ts` files but not `.tsx`. To test a pure helper that lives in a component file, move it to a `.ts` file next to it and re-export it from the component, so existing imports keep working.
- See `tests/cn.test.ts` and `tests/locale.test.ts` for the style.

## What a good component change looks like

- **No new runtime dependencies.** Composa depends only on React. Write the small helper instead.
- **Accessible.** Keyboard works, focus is visible, roles and labels are correct, and screen readers hear changes that matter.
- **Themed with CSS variables**, so light, dark and custom themes all work. No hard-coded colours.
- **RTL works.** Use logical classes (`ms-`, `pe-`, `start-`, `end-`) instead of `ml-`, `pr-`, `left-`, `right-`.
- **Typed.** Public props have TypeScript types and a one-line comment.
- **Backwards compatible.** If a prop changes, keep the old one working and note it in `CHANGELOG.md`.

## Pull requests

1. Fork the repo and make a branch.
2. Keep the change focused: one fix or feature per pull request.
3. Run `npm run typecheck`, `npm test` and `npm run build:lib`. CI runs the same checks on every pull request.
4. Describe what changed and how to try it. A screenshot or GIF helps for anything visual.

This repo holds the free MIT core. It is published from the main Composa project, so a maintainer copies merged changes there and they ship in the next npm release.

## License

By contributing, you agree that your work is released under the [MIT License](LICENSE).
