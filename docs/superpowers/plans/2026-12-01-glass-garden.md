# Glass Garden Implementation Plan

> **For agentic workers:** Use executing-plans to implement in this session.

**Goal:** Deliver a runnable, interactive reproduction of the reference's textured glass and garden.
**Architecture:** Generate seeded foliage layers with Canvas2D, composite them into a Three.js render target, and sample that target through a static multiscale glass normal field. DOM controls drive bounded shader parameters and damped pointer parallax.
**Tech Stack:** Vite, TypeScript, Three.js, Playwright.
**Spec:** `docs/superpowers/specs/2026-12-01-glass-garden-design.md`

## Global Constraints
- Self-contained procedural assets, no remote image dependencies.
- Respect prefers-reduced-motion and bound device pixel ratio.
- Local repository only; no remote publication.
- Keep rendering, procedural assets, controls, and styles separate.

## Review Focus
- WebGL unavailable: readable fallback instead of a blank canvas.
- Reduced motion: start paused, reset must respect the preference.
- Resizing and mobile: stable aspect ratio, no overflow, reachable controls.
- Context loss: stop rendering, explain recovery to the user.
- Pause and background tabs: freeze motion without time jumps on resume.

## Task 1: Working renderer and material
Files: `package.json`, `tsconfig.json`, `index.html`, `src/main.ts`, `src/garden.ts`, `src/shaders.ts`, `src/scene.ts`, `src/style.css`, `tests/garden.spec.ts`, `playwright.config.ts`.
Interface: `createScene(canvas: HTMLCanvasElement): { update(dt: number, state: Settings, pointer: { x: number; y: number }): void; resize(): void; dispose(): void }`.
- [x] Install tooling and write a browser test checking a rendered, nonuniform canvas without page or shader errors; initially run against an empty HTML fixture and observe failure.
- [x] Implement deterministic plant layers, backdrop pass, glass pass and page shell. Glass normal noise is static in material coordinates; time only moves the view and light.
- [x] Run `npm run build` and the renderer test. Inspect a screenshot alongside reference frames.

## Task 2: Interaction and resilience
Files: `src/controls.ts`, `src/settings.ts`, `src/main.ts`, `src/style.css`, `tests/garden.spec.ts`.
Interface: `Settings = { roughness: number; refraction: number; speed: number; paused: boolean }`; `createSettings(reducedMotion: boolean): Settings`.
- [x] Add browser tests for paused frame stability, slider-induced image changes, pointer movement, mobile layout, reduced-motion reset, unavailable WebGL, and context loss. Run these before implementation.
- [x] Implement accessible settings panel, pointer damping, pause/reset, visibility handling, resize and failure messaging.
- [x] Run `npm test` and `npm run build`. Inspect desktop and mobile screenshots.

## Task 3: Delivery and review
Files: `README.md`, `.gitignore`, `docs/verification.md`.
- [x] Document startup, build, controls, renderer limitations and reference attribution.
- [x] Run production build, browser suite and `git diff --check`; record actual evidence.
- [x] Have a fresh reviewer check the whole branch, address material findings and commit.

## Execution notes
- User explicitly requested implementation; execute inline without another approval round.
- The newly initialized repo has no origin; local main is the bootstrap baseline. Do not invent or publish a remote to satisfy an existing-repository workflow.
- Use browser behavior tests for rendering and interactions; avoid unit tests that merely duplicate shader mathematics.
