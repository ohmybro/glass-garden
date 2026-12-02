# Verification — 2026-12-01

## Result

`npm test` built the production bundle (including TypeScript checking) and passed **7/7** Playwright tests against the preview server. `git diff --check` passed.

Environment: Node 22.22.1, Linux, Playwright Chromium 159 with SwiftShader. Desktop visual inspection used 1440 × 1000; mobile used 390 × 844. A separate resize/touch test used 390 × 700. Preview: [desktop screenshot](preview.png).

## Covered behavior

- Nonuniform rendered pixels and no browser/shader error output on normal startup.
- Pause produces identical canvas pixels; roughness changes those pixels while paused; reset restores defaults.
- Reduced-motion preference starts paused and restores pause after explicitly resuming and resetting.
- Zero automatic speed still permits pointer-driven changes.
- WebGL unavailability shows recovery guidance and removes covered controls from the accessibility tree.
- Context loss stops rendering and moves focus from a covered control to Reload.
- Resizing a paused scene updates its drawing-buffer dimensions; touch dragging changes the rendered pixels.

Initial missing-feature tests failed before the app entry point was connected. Independent review identified a screenshot-comparison false positive and inaccessible controls behind the fallback. Material comparisons now read the canvas directly, excluding UI overlays; fallback accessibility tests were observed failing before the fix and passing afterward. Review also strengthened reduced-motion reset coverage and bounded off-canvas pointer coordinates. The shader's reversed smoothstep bounds were corrected for portability.

## Visual comparison and limits

The reference video was inspected as 15 sequential frames. The recreation includes its textured translucent surface, green foliage, wire grid, bright diffuse reflection, and changing view. The plants and shader are original approximations, not extracted source assets. The layout adds minimal controls and attribution around the effect.

Physical-device frame rates and Safari/Firefox behavior have not been measured. The bundle includes Three.js and triggers Vite's advisory 500 kB chunk-size warning (approximately 538 kB minified / 135 kB gzip). No external runtime asset requests are needed. This is not a deployment or a published GitHub repository.

## Execution decisions

- Continued inline after the user's explicit instruction to implement, without another design approval round.
- Kept the new repository local, with bootstrap baseline `main @ 3db6489` and development branch `feat/glass-effect`; there is no origin to fetch or rebase against.
- Used focused browser behavior tests and visual inspection rather than tests duplicating shader mathematics.
- Completed a separate read-only reviewer pass and addressed all four reported findings. No review findings remain deferred.

## Tutorial-informed update

The Bilibili video review is documented in [wired glass notes](research/2026-12-01-wired-glass.md). After implementing depth-weighted blur levels, cached smooth-Voronoi normals, GGX/Schlick highlights and refracted wire coordinates, the production build and **8/8** browser tests passed. The additional test confirms refraction still affects pixels at zero roughness and resetting restores the identical paused material.

Independent source review caught anisotropic blur caused by downsampling both axes before the vertical pass. The horizontal intermediate now preserves the input height, so each pass reduces only its filtered axis and both kernels use equal source-pixel footprints. Fresnel and GGX cosines are clamped to their valid ranges. Desktop and mobile images were reinspected after these corrections; the README preview was refreshed. Real-GPU performance and cross-browser portability are still unmeasured.

## Visual feedback update — 2026-12-02

Larger, fewer leaves replace the dense small-leaf pattern. Asymmetric pointed silhouettes, curved veins, softer color gradients and subtle mottling make the procedural foliage less uniform. The glass normal field now emphasizes fine domain-warped noise over repeated cells; a wider highlight lobe and reduced sharp-lobe contribution soften the bright patch.

Dragging now accumulates a wider bounded view offset and holds it after release, disabling automatic drift until Reset view or a double-click. A three-pixel drag threshold keeps a stationary click from changing camera mode. A drag begins from the currently rendered angle to avoid a jump when leaving automatic motion. Pause still freezes the scene; Reset view also works while paused.

Desktop (1440 × 1000) and phone (390 × 844) screenshots were inspected. Two added browser regressions cover holding/resetting the drag angle and avoiding stationary-click jumps. The test preview now always starts a fresh build instead of reusing a possibly stale server. Browser pixel comparisons use SHA-256 digests to keep failure reports readable.

Final validation: production build plus all **10/10** browser tests passed. A separate source review identified the auto-to-manual jump; the new stationary-click regression was observed failing before correction and passing afterward. Screenshot checks remain visual judgments, and the foliage remains procedurally drawn rather than photographic.
