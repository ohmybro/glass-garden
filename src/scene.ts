import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import { createFoliage } from './garden';
import { background, blur, glass, normalField, vertex } from './shaders';
import type { Settings } from './settings';

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  const makeTarget = () => new WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false });
  const target = makeTarget(), normals = makeTarget();
  const levels = Array.from({ length: 3 }, () => ({ horizontal: makeTarget(), vertical: makeTarget() }));
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new PlaneGeometry(2, 2);
  const far = createFoliage(78, 0), near = createFoliage(314, 1);
  const view = new Vector2();
  const material = (fragmentShader: string, uniforms: ShaderMaterial['uniforms']) => new ShaderMaterial({
    vertexShader: vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false,
  });
  const backdropMaterial = material(background, {
    uFar: { value: far }, uNear: { value: near }, uView: { value: view }, uAspect: { value: 1 },
  });
  const normalMaterial = material(normalField, { uAspect: { value: 1 } });
  const blurMaterial = material(blur, { uSource: { value: target.texture }, uStep: { value: new Vector2() } });
  const glassMaterial = material(glass, {
    uBackground: { value: target.texture }, uNormal: { value: normals.texture },
    uBlur1: { value: levels[0].vertical.texture }, uBlur2: { value: levels[1].vertical.texture }, uBlur3: { value: levels[2].vertical.texture },
    uResolution: { value: new Vector2(1, 1) }, uView: { value: view }, uRoughness: { value: .48 }, uRefraction: { value: .85 },
  });
  const scene = new Scene();
  const quad = new Mesh(geometry, backdropMaterial);
  scene.add(quad);
  let elapsed = 0, normalDirty = true;
  const smoothPointer = new Vector2(), targetPointer = new Vector2();
  function renderPass(pass: ShaderMaterial, destination: WebGLRenderTarget | null) {
    quad.material = pass; renderer.setRenderTarget(destination); renderer.render(scene, camera);
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width), height = Math.max(1, rect.height);
    const ratio = Math.min(window.devicePixelRatio || 1, width < 700 ? 1.25 : 1.5);
    renderer.setPixelRatio(ratio); renderer.setSize(width, height, false);
    target.setSize(Math.max(1, Math.round(width * ratio * .7)), Math.max(1, Math.round(height * ratio * .7)));
    // Static normal field has a bounded cost and is filtered when magnified.
    const normalScale = Math.min(1, 1280 / Math.max(canvas.width, canvas.height));
    normals.setSize(Math.max(1, Math.round(canvas.width * normalScale)), Math.max(1, Math.round(canvas.height * normalScale)));
    let sourceWidth = target.width, sourceHeight = target.height;
    for (const level of levels) {
      const w = Math.max(1, Math.round(sourceWidth / 2)), h = Math.max(1, Math.round(sourceHeight / 2));
      // Reduce one axis per pass: both kernels then span the same source pixels.
      level.horizontal.setSize(w, sourceHeight); level.vertical.setSize(w, h);
      sourceWidth = w; sourceHeight = h;
    }
    backdropMaterial.uniforms.uAspect.value = width / height;
    normalMaterial.uniforms.uAspect.value = width / height;
    glassMaterial.uniforms.uResolution.value.set(canvas.width, canvas.height);
    normalDirty = true;
  }
  function update(dt: number, settings: Settings, pointer: { x: number; y: number; manual: boolean }) {
    if (!settings.paused) {
      elapsed += dt * settings.speed;
      smoothPointer.lerp(targetPointer.set(pointer.x, pointer.y), 1 - Math.exp(-dt * 10));
      if (smoothPointer.distanceToSquared(targetPointer) < .000001) smoothPointer.copy(targetPointer);
      view.set((pointer.manual ? 0 : Math.sin(elapsed * .25) * .48) + smoothPointer.x,
        (pointer.manual ? 0 : Math.sin(elapsed * .18) * .22) + smoothPointer.y);
    }
    if (normalDirty) { renderPass(normalMaterial, normals); normalDirty = false; }
    renderPass(backdropMaterial, target);
    let source = target;
    for (const level of levels) {
      blurMaterial.uniforms.uSource.value = source.texture;
      blurMaterial.uniforms.uStep.value.set(1 / source.width, 0);
      renderPass(blurMaterial, level.horizontal);
      blurMaterial.uniforms.uSource.value = level.horizontal.texture;
      blurMaterial.uniforms.uStep.value.set(0, 1 / level.horizontal.height);
      renderPass(blurMaterial, level.vertical);
      source = level.vertical;
    }
    glassMaterial.uniforms.uRoughness.value = settings.roughness;
    glassMaterial.uniforms.uRefraction.value = settings.refraction;
    renderPass(glassMaterial, null);
    canvas.dataset.ready = 'true';
  }
  resize();
  return { update, resize, beginDrag() { smoothPointer.copy(view); return { x: view.x, y: view.y }; }, resetView() { elapsed = 0; smoothPointer.set(0, 0); view.set(0, 0); }, dispose() {
    geometry.dispose(); backdropMaterial.dispose(); normalMaterial.dispose(); blurMaterial.dispose(); glassMaterial.dispose();
    far.dispose(); near.dispose(); target.dispose(); normals.dispose();
    levels.forEach(level => { level.horizontal.dispose(); level.vertical.dispose(); });
    renderer.dispose();
  } };
}
