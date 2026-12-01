# Wired glass tutorial review and implementation plan

Source: [热门Shader解析01｜夹丝磨砂玻璃](https://www.bilibili.com/video/BV1Z918z2EwR/), 350 seconds.
Ingestion workflow: [bilibili-video-reader skill](https://github.com/yichen11818/bilibili-video-reader/blob/main/SKILL.md). The standard page returned HTTP 412, but public player metadata and the 360p video were accessible. Subtitle API required login. Sampled frames contain burned-in captions and demonstration code; offline faster-whisper (base, CPU/int8) audio transcription completed and was cross-checked with the frame captions. ASR mistranscribes technical words, so displayed formulas take precedence.

## Observations from sampled frames

- Around 01:00–01:40: background distance controls diffusion; interpolate within a blur pyramid so nearby leaves retain detail while farther leaves soften.
- Around 02:00–02:40: smooth Voronoi height fields and multiscale noise produce irregular embossed facets; central differences produce the surface normal.
- Around 03:00: use the surface normal to distort transmitted scenery, with subtle RGB separation.
- Around 03:20–03:40: a light/view half-vector, GGX distribution, and Schlick Fresnel model the broad and narrow highlights.
- Around 04:00–04:20: sample the wire pattern in refracted coordinates so the wires are embedded and slightly bent instead of a flat overlay.
- Around 04:40: rain modifies local normals and clarity. This is optional and outside this update.

These timestamps are approximate chapter anchors from frame sampling, not verbatim quotations. Implementations below are independently written approximations for this project's screen-space renderer, not copied source code.

## Current implementation gaps

The existing shader uses the same 13-sample blur kernel everywhere, value-noise normals evaluated on every frame, a Gaussian screen-space highlight, and a mesh overlaid after the reflection. Roughness changes the distortion amplitude as well as blur, coupling controls unnecessarily. Resize and pixel ratio changes can undersample high-frequency detail.

## Scoped changes

1. Encode authored foliage-layer distance in the backdrop alpha channel. Generate three downsampled separable Gaussian blur levels and interpolate the appropriate color level by distance and roughness. This is approximate layer distance, not a recovered 3D depth buffer.
2. Precompute a static smooth-Voronoi/noise normal texture on resize; reuse it each animation frame. Keep roughness independent of normal strength and refraction.
3. Replace Gaussian-only highlights with normalized view/light vectors, GGX lobes and Schlick Fresnel. Add restrained chromatic dispersion using existing refraction control.
4. Refract the wire coordinates at a shallower optical depth, composite wires before the reflection, and antialias their edges.

## Validation

Run the existing seven production-browser tests. Add a public-behavior check that refraction changes the rendered image with zero roughness and that defaults restore the same paused material at a fixed view. Inspect desktop and mobile screenshots for aliasing, overexposure and recognizable foliage. Compare old/new screenshots. Check resource disposal and static-normal reuse. Build and test before publishing to the existing Pages site.

## Outcome

Implemented all four scoped changes and passed the production build and eight browser checks. Independent review corrected the blur-pyramid axis scaling and cosine bounds. Compared with the previous version, near leaves retain more shape, farther layers diffuse more, and highlights follow the embossed normals. The first trial produced excessive sparkle; reducing normal slope and adjusting the GGX lobes restored a softer glass appearance.

[Before](https://github.com/ohmybro/glass-garden/blob/cfcbcbe/docs/preview.png) · [After](../preview.png)

The local transcription used the skill's `transcribe_audio_file_local` helper after downloading the publicly available video directly; it did not require login cookies or an external transcription API. Tutorial video/audio/transcript files remain outside the repository and are not redistributed.
