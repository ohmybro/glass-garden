import { createSettings, type Settings } from './settings';

export function bindControls(settings: Settings, onChange: () => void) {
  const events = new AbortController();
  const options = { signal: events.signal };
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector<HTMLButtonElement>('#settings-toggle')!;
  const panel = document.querySelector<HTMLElement>('#settings-panel')!;
  const pause = document.querySelector<HTMLButtonElement>('#pause')!;
  const status = document.querySelector<HTMLElement>('#motion-status')!;
  const inputs = [...panel.querySelectorAll<HTMLInputElement>('input')];
  function sync() {
    pause.setAttribute('aria-label', settings.paused ? 'Resume motion' : 'Pause motion');
    pause.setAttribute('aria-pressed', String(settings.paused));
    pause.textContent = settings.paused ? '▷' : 'Ⅱ';
    status.textContent = settings.paused ? 'STILL MOMENT' : 'MOVE TO EXPLORE';
    inputs.forEach(input => {
      const key = input.name as 'roughness' | 'refraction' | 'speed';
      input.value = String(settings[key]);
      document.querySelector<HTMLOutputElement>(`#${input.id}-value`)!.value = settings[key].toFixed(2);
    });
    onChange();
  }
  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
  }, options);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {
      panel.hidden = true; toggle.setAttribute('aria-expanded', 'false'); toggle.focus();
    }
  }, options);
  pause.addEventListener('click', () => { settings.paused = !settings.paused; sync(); }, options);
  inputs.forEach(input => input.addEventListener('input', () => {
    const key = input.name as 'roughness' | 'refraction' | 'speed';
    const value = Number(input.value);
    if (Number.isFinite(value)) settings[key] = Math.min(Number(input.max), Math.max(Number(input.min), value));
    sync();
  }, options));
  document.querySelector('#reset')!.addEventListener('click', () => {
    Object.assign(settings, createSettings(media.matches)); sync();
  }, options);
  media.addEventListener('change', () => { if (media.matches) settings.paused = true; sync(); }, options);
  sync();
  return () => events.abort();
}
