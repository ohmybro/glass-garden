import './style.css';
import { createScene } from './scene';
import { createSettings } from './settings';
import { bindControls } from './controls';

const mark = '<span class="mark" aria-hidden="true">' + '<i></i>'.repeat(9) + '</span>';
document.body.innerHTML = `
  <main class="shell">
    <header class="masthead">
      <a class="wordmark" href="./" aria-label="Glass Garden home">${mark} GLASS GARDEN</a>
      <div class="collection"><span>01 — 03</span> Studies in light & material</div>
      <span class="edition">An interactive study · 001</span>
    </header>
    <section class="stage" aria-label="Interactive textured glass garden">
      <canvas id="garden" aria-label="Green foliage seen through textured glass. Move your pointer or drag to change the light."></canvas>
      <div class="specimen">LIVE MATERIAL / 001</div>
      <div class="caption"><p class="eyebrow">LIGHT, HELD FOR A MOMENT</p><h1>Through the glass.</h1><p class="subtitle">A quiet garden. A different way of seeing.</p></div>
      <button class="controls-toggle" id="settings-toggle" aria-label="Material settings" aria-expanded="false" aria-controls="settings-panel">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M4 3v14M10 3v14M16 3v14"/><path d="M1 7h6M7 13h6M13 6h6" stroke-width="3"/></svg>
      </button>
      <aside class="panel" id="settings-panel" aria-label="Material settings" hidden>
        <div class="panel-header"><h2>Material study</h2><span>GLASS / 01</span></div>
        <div class="control"><label for="roughness">Roughness <output id="roughness-value" for="roughness">0.48</output></label><input id="roughness" name="roughness" type="range" min="0" max="1" step="0.01" value="0.48"></div>
        <div class="control"><label for="refraction">Refraction <output id="refraction-value" for="refraction">0.85</output></label><input id="refraction" name="refraction" type="range" min="0" max="2" step="0.01" value="0.85"></div>
        <div class="control"><label for="speed">Motion speed <output id="speed-value" for="speed">0.70</output></label><input id="speed" name="speed" type="range" min="0" max="2" step="0.01" value="0.7"></div>
        <button class="reset" id="reset-view">Reset view <span aria-hidden="true">↺</span></button>
        <button class="reset" id="reset">Reset defaults <span aria-hidden="true">↺</span></button>
      </aside>
      <div class="stage-footer"><span id="motion-status">MOVE TO EXPLORE</span><button class="pause" id="pause" aria-label="Pause motion">Ⅱ</button></div>
      <div class="error" id="error" role="alert" hidden><h2>A moment out of focus.</h2><p id="error-message"></p><button id="reload">Reload</button></div>
    </section>
    <footer class="footer"><p class="footer-note"><strong>Nature, softly refracted.</strong><br>A real-time exploration of texture, depth & light.</p><a class="source" href="https://x.com/neilsonks/status/2118757539957633115/video/1" target="_blank" rel="noopener noreferrer">Inspired by neilson ↗</a></footer>
  </main>`;

const canvas = document.querySelector<HTMLCanvasElement>('#garden')!;
const settings = createSettings(matchMedia('(prefers-reduced-motion: reduce)').matches);
const pointer = { x: 0, y: 0, manual: false };
const events = new AbortController();
const options = { signal: events.signal };
let scene: ReturnType<typeof createScene> | undefined;
let frame = 0, previous = 0, failed = false, dirty = true;
function showError(message: string) {
  failed = true; cancelAnimationFrame(frame);
  const stage = document.querySelector<HTMLElement>('.stage')!;
  const restoreFocus = stage.contains(document.activeElement);
  document.querySelector<HTMLElement>('#error')!.hidden = false;
  document.querySelector('#error-message')!.textContent = message;
  if (restoreFocus) document.querySelector<HTMLButtonElement>('#reload')!.focus();
  for (const child of stage.children) {
    if (child.id !== 'error') {
      (child as HTMLElement).inert = true;
      child.setAttribute('aria-hidden', 'true');
    }
  }
}
document.querySelector('#reload')!.addEventListener('click', () => location.reload(), options);
const unbindControls = bindControls(settings, () => { dirty = true; });
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault(); showError('The graphics context was interrupted. Reload to return to the garden.');
}, options);
try {
  scene = createScene(canvas);
} catch (error) {
  console.error(error);
  showError('This garden needs WebGL 2. Enable hardware acceleration or open it in a modern browser, then Reload.');
}

let dragging: number | null = null;
let lastX = 0, lastY = 0, dragStarted = false;
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
function move(event: PointerEvent) {
  const rect = canvas.getBoundingClientRect();
  if (dragging === event.pointerId) {
    if (!dragStarted) {
      if (Math.hypot(event.clientX-lastX, event.clientY-lastY) < 3) return;
      const current = scene?.beginDrag();
      if (current) { pointer.x = current.x; pointer.y = current.y; }
      pointer.manual = true; dragStarted = true;
    }
    const scale = 5 / Math.max(1, Math.min(rect.width, rect.height));
    pointer.x = clamp(pointer.x + (event.clientX-lastX)*scale, 3.2);
    pointer.y = clamp(pointer.y - (event.clientY-lastY)*scale, 2.2);
    lastX = event.clientX; lastY = event.clientY;
  } else if (dragging === null && !pointer.manual && event.pointerType === 'mouse') {
    pointer.x = ((event.clientX-rect.left)/rect.width-.5)*.7;
    pointer.y = -((event.clientY-rect.top)/rect.height-.5)*.7;
  }
}
canvas.addEventListener('pointermove', move, options);
canvas.addEventListener('pointerdown', event => {
  if (dragging !== null || event.button !== 0) return;
  dragging = event.pointerId; dragStarted = false;
  lastX = event.clientX; lastY = event.clientY;
  canvas.setPointerCapture(event.pointerId);
}, options);
function endDrag(event: PointerEvent) {
  if (event.pointerId !== dragging) return;
  dragging = null;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
}
canvas.addEventListener('pointerup', endDrag, options);
canvas.addEventListener('pointercancel', endDrag, options);
canvas.addEventListener('lostpointercapture', endDrag, options);
canvas.addEventListener('pointerleave', () => {
  if (!pointer.manual) { pointer.x = 0; pointer.y = 0; }
}, options);
function resetView() {
  pointer.x = 0; pointer.y = 0; pointer.manual = false;
  scene?.resetView(); dirty = true;
}
document.querySelector('#reset-view')!.addEventListener('click', resetView, options);
canvas.addEventListener('dblclick', resetView, options);
const observer = new ResizeObserver(() => { scene?.resize(); dirty = true; });
observer.observe(canvas);
function tick(now: number) {
  if (failed || !scene) return;
  const dt = previous ? Math.min((now - previous) / 1000, .05) : 0;
  previous = now;
  if (!document.hidden && (!settings.paused || dirty)) {
    scene.update(dt, settings, pointer); dirty = false;
  }
  frame = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => { previous = 0; }, options);
if (scene) frame = requestAnimationFrame(tick);
function dispose() { cancelAnimationFrame(frame); observer.disconnect(); unbindControls(); events.abort(); scene?.dispose(); }
if (import.meta.hot) import.meta.hot.dispose(dispose);
window.addEventListener('pagehide', event => { if (!event.persisted) dispose(); }, options);
