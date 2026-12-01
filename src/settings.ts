export interface Settings { roughness: number; refraction: number; speed: number; paused: boolean }
export function createSettings(reducedMotion: boolean): Settings {
  return { roughness: .48, refraction: .85, speed: .7, paused: reducedMotion };
}
