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

- Move the pointer for a subtle preview, or drag with a mouse/finger to explore a wider range. Dragging holds the chosen angle after release and stops automatic orbiting. Drag again to continue adjusting.
- Use **Reset view** in settings or double-click the garden to return to the front and restore automatic motion (unless paused).
- The top-right settings button opens roughness, refraction, and motion-speed sliders.
- The bottom-right button freezes/resumes the entire scene. Material sliders still work while paused.
- Set motion speed to zero for pointer-only movement. `Escape` closes settings.
- Reset restores the default parameters. With reduced motion enabled in the OS/browser, the garden starts and resets paused. Resume explicitly to enable interaction and animation.

## Rendering

`src/garden.ts` draws deterministic, layered leaves and stems into Canvas2D textures. `src/scene.ts` encodes authored foliage-layer distance in the backdrop alpha channel and constructs three downsampled, separable Gaussian blur levels. The glass pass interpolates adjacent levels by distance and roughness, keeping nearer leaves clearer.

`src/shaders.ts` combines subtle domain-warped Voronoi embossing with multiscale value noise, a cached surface-normal texture, restrained chromatic refraction, GGX highlights with Schlick Fresnel, and an antialiased wire mesh sampled at a shallower refracted depth. The normal texture is rebuilt only on initialization or resize. Motion changes view/light position rather than animating the glass surface. Roughness controls diffusion and highlight width independently of refraction strength.

These refinements were informed by [热门Shader解析01｜夹丝磨砂玻璃](https://www.bilibili.com/video/BV1Z918z2EwR/). See the [timestamped review and implementation notes](docs/research/2026-12-01-wired-glass.md).

`src/controls.ts` manages the DOM controls; `src/main.ts` owns pointer input, resizing, visibility, and resource cleanup. Pixel ratio is capped at 1.5 on desktop and 1.25 on narrow screens. Pausing skips redundant GPU renders, and hidden tabs do not advance scene time.

This is a visual recreation with original procedural foliage, not the original project's shader, source code, or exact assets. It uses an artistic screen-space approximation rather than physical ray tracing. Layer distance is authored, not recovered from 3D geometry; depth boundaries can have blur halos. The blur pyramid adds render passes while normal caching removes repeated procedural-noise work; performance depends on the device. WebGL 2 is required; failures and context loss show recovery instructions.

## Verify

```sh
npx playwright install chromium
npm test
```

The tests build the app and run against its production preview. They cover rendering/shader errors, pause stability, parameter changes, reset, reduced motion, mobile layout, pointer movement, touch input, resizing, unavailable WebGL, and context loss. Tests use Chromium with SwiftShader so they can run without a physical GPU. Real-device performance is not inferred from this software-rendered environment.

See [verification notes](docs/verification.md) and [design](docs/superpowers/specs/2026-12-01-glass-garden-design.md).
