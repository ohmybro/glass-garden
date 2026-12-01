import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import { createFoliage } from './garden';
import { background, glass, vertex } from './shaders';
import type { Settings } from './settings';

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  const target = new WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false });
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new PlaneGeometry(2, 2);
  const far = createFoliage(78, 0), near = createFoliage(314, 1);
  const view = new Vector2();
  const backdropMaterial = new ShaderMaterial({ vertexShader: vertex, fragmentShader: background,
    uniforms: { uFar: { value: far }, uNear: { value: near }, uView: { value: view }, uAspect: { value: 1 } }, depthTest: false, depthWrite: false });
  const glassMaterial = new ShaderMaterial({ vertexShader: vertex, fragmentShader: glass,
    uniforms: { uBackground: { value: target.texture }, uResolution: { value: new Vector2(1,1) }, uView: { value: view }, uRoughness: { value: .48 }, uRefraction: { value: .85 } }, depthTest: false, depthWrite: false });
  const backdrop = new Scene(), surface = new Scene();
  backdrop.add(new Mesh(geometry, backdropMaterial)); surface.add(new Mesh(geometry, glassMaterial));
  let elapsed = 0;
  const smoothPointer = new Vector2();
  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, width < 700 ? 1.25 : 1.5);
    renderer.setPixelRatio(ratio); renderer.setSize(Math.max(1,width), Math.max(1,height), false);
    // Render the background at reduced resolution: diffusion hides the difference.
    target.setSize(Math.max(1,Math.round(width * ratio * .7)), Math.max(1,Math.round(height * ratio * .7)));
    backdropMaterial.uniforms.uAspect.value = width / Math.max(height, 1);
    glassMaterial.uniforms.uResolution.value.set(canvas.width, canvas.height);
  }
  function update(dt: number, settings: Settings, pointer: { x: number; y: number }) {
    if (!settings.paused) {
      elapsed += dt * settings.speed;
      smoothPointer.lerp(new Vector2(pointer.x, pointer.y), 1 - Math.exp(-dt * 5));
      view.set(Math.sin(elapsed * .25) * .48 + smoothPointer.x * .65, Math.sin(elapsed * .18) * .22 + smoothPointer.y * .5);
    }
    glassMaterial.uniforms.uRoughness.value = settings.roughness;
    glassMaterial.uniforms.uRefraction.value = settings.refraction;
    renderer.setRenderTarget(target); renderer.render(backdrop, camera);
    renderer.setRenderTarget(null); renderer.render(surface, camera);
    canvas.dataset.ready = 'true';
  }
  resize();
  return { update, resize, dispose() {
    geometry.dispose(); backdropMaterial.dispose(); glassMaterial.dispose(); far.dispose(); near.dispose(); target.dispose(); renderer.dispose();
  } };
}
