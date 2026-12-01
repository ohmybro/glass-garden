# Glass Garden

An interactive study of textured glass, green foliage, and shifting light. Inspired by [neilson's reference video](https://x.com/neilsonks/status/2118757539957633115/video/1).

**[Live demo](https://ohmybro.github.io/glass-garden/)** · [GitHub repository](https://github.com/ohmybro/glass-garden)

![Glass Garden desktop preview](docs/preview.png)

## Run

Requires Node.js **22.12+** and npm.

```sh
npm ci
npm run dev
```

Open the address printed by Vite (normally http://localhost:5173).

```sh
npm run build       # TypeScript check + production bundle in dist/
npm run preview     # Serve the built app locally
```

The generated `dist/` directory can be hosted on a static web server. No API keys, backend, fonts, images, or CDN requests are required. GitHub Pages automatically deploys changes pushed to `main` using `.github/workflows/pages.yml`. The workflow installs dependencies, checks TypeScript, builds, and publishes only `dist/`. Relative asset paths in `vite.config.ts` support the Pages repository subdirectory and local preview.

## Interaction

- Move the pointer over the garden, or drag on a touch screen, to shift the view and light.
- The top-right settings button opens roughness, refraction, and motion-speed sliders.
- The bottom-right button freezes/resumes the entire scene. Material sliders still work while paused.
- Set motion speed to zero for pointer-only movement. `Escape` closes settings.
- Reset restores the default parameters. With reduced motion enabled in the OS/browser, the garden starts and resets paused. Resume explicitly to enable interaction and animation.

## Rendering

`src/garden.ts` draws deterministic, layered leaves and stems into Canvas2D textures. `src/scene.ts` renders the garden into a reduced-resolution render target, then draws a full-screen glass pass. `src/shaders.ts` combines fixed multiscale surface normals, refracted background sampling, a 12-sample diffusion kernel, broad specular light, and a fine antialiased grid. Motion changes view/light position rather than animating the glass surface.

`src/controls.ts` manages the DOM controls; `src/main.ts` owns pointer input, resizing, visibility, and resource cleanup. Pixel ratio is capped at 1.5 on desktop and 1.25 on narrow screens. Pausing skips redundant GPU renders, and hidden tabs do not advance scene time.

This is a visual recreation with original procedural foliage, not the original project's shader, source code, or exact assets. It uses an artistic two-pass approximation rather than physical ray tracing. WebGL 2 is required; failures and context loss show recovery instructions.

## Verify

```sh
npx playwright install chromium
npm test
```

The tests build the app and run against its production preview. They cover rendering/shader errors, pause stability, parameter changes, reset, reduced motion, mobile layout, pointer movement, touch input, resizing, unavailable WebGL, and context loss. Tests use Chromium with SwiftShader so they can run without a physical GPU. Real-device performance is not inferred from this software-rendered environment.

See [verification notes](docs/verification.md) and [design](docs/superpowers/specs/2026-12-01-glass-garden-design.md).
