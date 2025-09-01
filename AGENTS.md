# Repository Guidelines

## Project Structure & Module Organization

- src/: SolidJS app code.
  - app/, pages/, components/: UI (use `PascalCase` for components, `.tsx`).
  - utils/, hooks/, store/, types/: logic and typings (`.ts`).
  - lang/: i18n resources (keep `en/` tracked; others generated).
- public/: static assets served as-is.
- dist/: build output (artifacts, VERSION file).
- scripts/: maintenance utilities (e.g., `i18n.mjs`).
- vite.config.mts: Vite + Solid plugin, alias `~` -> `src`.

## Build, Test, and Development Commands

- `pnpm dev`: Start Vite dev server on `0.0.0.0` with API proxy.
- `pnpm start`: Same as dev (without `--force`).
- `pnpm build`: Production build. Use `pnpm build:lite` for lite bundle.
- `pnpm serve`: Preview built app locally.
- `./build.sh [--dev|--release] [--compress] [--lite]`: Full build pipeline with versioning, optional i18n and archives.
- i18n: `pnpm i18n:build` (upload/download via Crowdin + generate bundles).
- Format: `pnpm format` or rely on pre-commit hook.

## Coding Style & Naming Conventions

- Prettier: enforced on commit via Husky/lint-staged (`semi: false`, 2-space indent).
- TypeScript: `strict` enabled; prefer explicit types on public APIs.
- Components: `PascalCase` (`MyWidget.tsx`); hooks: `useFoo.ts` in `hooks/`.
- Imports: use alias `~/...` for absolute paths (e.g., `import x from "~/utils/x"`).

## Testing Guidelines

- Framework: Vitest-style unit tests.
- Location & naming: place tests next to code or under `__tests__/`; use `*.test.ts(x)`.
- Run: `pnpm dlx vitest` (or add a `test` script using Vitest).
- Focus: pure utilities and store logic; mock browser APIs as needed.

## Commit & Pull Request Guidelines

- Conventional Commits: `feat:`, `fix:`, `chore:`, `refactor:`, optional scopes (e.g., `refactor(share-transfer): …`).
- Pre-commit runs Prettier; ensure builds pass locally.
- PRs: include clear description, linked issues, and screenshots for UI changes; note i18n or config impacts.

## Security & Configuration Tips

- Environment: `.env.development`, `.env.production` control Vite env (`VITE_*`). Do not commit secrets.
- Static assets: large third-party assets are copied at build via `vite-plugin-static-copy`; prefer CDN where possible.
