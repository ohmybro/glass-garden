import { test, expect, type Locator } from '@playwright/test';
import { createHash } from 'node:crypto';

const canvasImage = async (canvas: Locator) => createHash('sha256')
  .update(await canvas.evaluate(element => (element as HTMLCanvasElement).toDataURL())).digest('hex');

test('renders a textured garden without shader or runtime errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true');
  const pixels = await page.locator('canvas').evaluate(canvas => {
    const copy = document.createElement('canvas'); copy.width = 32; copy.height = 32;
    const ctx = copy.getContext('2d')!; ctx.drawImage(canvas as HTMLCanvasElement, 0, 0, 32, 32);
    return Array.from(ctx.getImageData(0, 0, 32, 32).data);
  });
  const green = pixels.filter((_, i) => i % 4 === 1);
  expect(Math.max(...green) - Math.min(...green)).toBeGreaterThan(70);
  expect(errors).toEqual([]);
});

test('pause freezes the image, controls change material, reset restores defaults', async ({ page }) => {
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-ready', 'true');
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await page.getByRole('button', { name: 'Material settings' }).click();
  await page.waitForTimeout(150);
  const frozen = await canvasImage(canvas);
  await page.waitForTimeout(250);
  expect(await canvasImage(canvas)).toBe(frozen);
  await page.getByLabel('Roughness').fill('0');
  await page.waitForTimeout(100);
  expect(await canvasImage(canvas)).not.toBe(frozen);
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await expect(page.getByLabel('Roughness')).toHaveValue('0.48');
  await expect(page.getByLabel('Refraction')).toHaveValue('0.85');
  await expect(page.getByRole('button', { name: 'Pause motion' })).toBeVisible();
});

test('reduced motion starts and resets paused on mobile with no overflow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Resume motion' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume motion' }).click();
  await page.getByRole('button', { name: 'Material settings' }).click();
  await page.getByLabel('Roughness').fill('0');
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await expect(page.getByRole('button', { name: 'Resume motion' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/mobile.png' });
});

test('pointer movement changes the view even when automatic speed is zero', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Material settings' }).click();
  await page.getByLabel('Motion speed').fill('0');
  const canvas = page.locator('canvas');
  const before = await canvasImage(canvas);
  await canvas.hover({ position: { x: 100, y: 100 } });
  await page.waitForTimeout(450);
  expect(await canvasImage(canvas)).not.toBe(before);
});

test('WebGL unavailable shows an actionable fallback', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type.includes('webgl')) return null;
      return getContext.apply(this, [type, ...args] as Parameters<typeof getContext>);
    } as typeof getContext;
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('WebGL');
  await expect(page.getByRole('button', { name: 'Material settings' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Pause motion' })).toHaveCount(0);
});

test('context loss explains how to recover', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('button', { name: 'Pause motion' }).focus();
  await page.locator('canvas').evaluate(canvas => {
    (canvas as HTMLCanvasElement).getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
  });
  await expect(page.getByRole('alert')).toContainText('Reload');
  await expect(page.getByRole('button', { name: 'Reload' })).toBeFocused();
});

test('resizes a paused scene and supports touch dragging', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await page.setViewportSize({ width: 390, height: 700 });
  await expect.poll(() => page.locator('canvas').evaluate(c => (c as HTMLCanvasElement).width)).toBe(362);
  const rect = await page.locator('canvas').boundingBox();
  expect(rect!.height).toBeGreaterThan(400);
  const canvas = page.locator('canvas');
  await page.getByRole('button', { name: 'Material settings' }).click();
  await page.getByLabel('Motion speed').fill('0');
  await page.getByRole('button', { name: 'Material settings' }).click();
  await page.getByRole('button', { name: 'Resume motion' }).click();
  const before = await canvasImage(canvas);
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 150, y: 220 }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 310, y: 400 }] });
  await page.waitForTimeout(350);
  expect(await canvasImage(canvas)).not.toBe(before);
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await client.detach();
});

test('refraction works at zero roughness and reset restores a fixed paused material', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-ready', 'true');
  const initial = await canvasImage(canvas);
  await page.getByRole('button', { name: 'Material settings' }).click();
  await page.getByLabel('Roughness').fill('0');
  await page.getByLabel('Refraction').fill('0');
  await page.waitForTimeout(150);
  const clear = await canvasImage(canvas);
  await page.getByLabel('Refraction').fill('1.6');
  await expect.poll(() => canvasImage(canvas)).not.toBe(clear);
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await expect.poll(() => canvasImage(canvas)).toBe(initial);
});

test('drag holds its angle after release and reset view restores the front', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-ready', 'true');
  const front = await canvasImage(canvas);
  await page.getByRole('button', { name: 'Material settings' }).click();
  await page.getByLabel('Motion speed').fill('0');
  await page.getByRole('button', { name: 'Material settings' }).click();
  await page.getByRole('button', { name: 'Resume motion' }).click();
  await page.mouse.move(500, 400);
  await page.mouse.down();
  await page.mouse.move(950, 570, { steps: 10 });
  await page.mouse.up();
  await page.mouse.move(10, 10);
  await page.waitForTimeout(1600);
  await page.getByRole('button', { name: 'Pause motion' }).click();
  expect(await canvasImage(canvas)).not.toBe(front);
  await page.getByRole('button', { name: 'Material settings' }).click();
  await page.getByRole('button', { name: 'Reset view', exact: true }).click();
  await expect.poll(() => canvasImage(canvas)).toBe(front);
});

test('a stationary click does not snap the current view or start a drag', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true');
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Material settings' }).click();
  await page.getByLabel('Motion speed').fill('0');
  await page.getByRole('button', { name: 'Material settings' }).click();
  const canvas = page.locator('canvas');
  await canvas.hover();
  await page.waitForTimeout(1200);
  const before = await canvasImage(canvas);
  await page.mouse.down(); await page.mouse.up();
  await page.waitForTimeout(300);
  expect(await canvasImage(canvas)).toBe(before);
});
