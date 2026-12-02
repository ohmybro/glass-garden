import { CanvasTexture, LinearFilter } from 'three';

/** Seeded artwork: all foliage is drawn locally, with no external assets. */
export function createFoliage(seed: number, layer: number): CanvasTexture {
  let state = seed;
  const random = () => { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; };
  const canvas = document.createElement('canvas');
  canvas.width = 1600; canvas.height = 1400;
  const ctx = canvas.getContext('2d')!;

  function leaf(x: number, y: number, size: number, angle: number) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    const green = 25 + random() * 17 + layer * 5;
    const width = .8 + random() * .28;
    ctx.scale(width, 1);
    const fill = ctx.createLinearGradient(-size * .5, 0, size * .6, size);
    fill.addColorStop(0, `hsl(${90 + random() * 25} 32% ${green + 10}%)`);
    fill.addColorStop(.38, `hsl(94 36% ${green}%)`);
    fill.addColorStop(.68, `hsl(104 32% ${green - 7}%)`);
    fill.addColorStop(1, `hsl(116 28% ${green - 14}%)`);
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size*.18, -size*.65, size*.75, -size*.48, size*.60, size*.08);
    ctx.bezierCurveTo(size*.55, size*.48, size*.20, size*.65, 0, size*.45);
    ctx.bezierCurveTo(-size*.25, size*.70, -size*.65, size*.20, -size*.57, -size*.12);
    ctx.bezierCurveTo(-size*.50, -size*.60, -size*.14, -size*.58, 0, -size);
    ctx.fill();
    ctx.save(); ctx.clip();
    // Translucent mottling and a soft fold vary across each broad leaf.
    for (let n = 0; n < 65; n++) {
      ctx.fillStyle = random() > .5 ? '#e4edab0b' : '#10281009';
      ctx.beginPath(); ctx.ellipse((random()-.5)*size*1.4, (random()*1.5-1)*size,
        2+random()*size*.13, 1+random()*size*.07, random()*3, 0, Math.PI*2); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = `hsla(74, 35%, ${green + 13}%, .25)`; ctx.lineWidth = Math.max(.6, size*.012);
    ctx.beginPath(); ctx.moveTo(0, size * .5); ctx.lineTo(0, -size * .88); ctx.stroke();
    for (let v = 0; v < 6; v++) {
      const t = -size * .62 + v * size * .17;
      ctx.beginPath(); ctx.moveTo(-size * .46, t - size * .17);
      ctx.quadraticCurveTo(-size*.16, t-size*.03, 0, t);
      ctx.quadraticCurveTo(size*.20, t-size*.06, size*.47, t-size*.21); ctx.stroke();
    }
    ctx.restore();
  }

  function vine(startX: number, startY: number, length: number, lean: number) {
    const points: { x: number; y: number }[] = [];
    const phase = random() * 6;
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      points.push({ x: startX + Math.sin(t * 5 + phase) * 75 + lean * t, y: startY - t * length });
    }
    ctx.strokeStyle = layer === 0 ? '#263f2d' : '#65754a'; ctx.lineWidth = 2.2;
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    points.forEach((p, i) => {
      if (i < 2) return;
      const side = i % 2 ? 1 : -1;
      const size = (48 + random() * 38) * (layer === 0 ? .7 : 1) * (1 - i / 35);
      const x = p.x + side * (30 + random() * 45);
      ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x, p.y - 9); ctx.stroke();
      leaf(x, p.y - 14, size, side * (.6 + random() * .6));
    });
  }

  for (let i = 0; i < 8; i++) {
    const x = 730 + random() * 840;
    vine(x, 1460 + random() * 170, 650 + random() * 1050, (random() - .65) * 380);
  }
  for (let i = 0; i < 3; i++) {
    vine(random() * 630 - 100, 1480 + random() * 200, 440 + random() * 640, random() * 220 - 110);
  }
  // A handful of airy stems against the bright window on the left.
  for (let i = 0; i < 1; i++) vine(90 + i * 170, 1100, 730, -100 + i * 55);
  const texture = new CanvasTexture(canvas);
  texture.minFilter = LinearFilter; texture.magFilter = LinearFilter; texture.generateMipmaps = false;
  return texture;
}
