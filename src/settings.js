export const palette = {
  midnight: '#080B17',
  navy: '#19233E',
  gold: '#D4AF37',
  ivory: '#F8E9BC',
  moon: '#8294B8',
}
export const scene = {
  fov: 36,
  maxDpr: 2,
  dust: 200,
  heart: 4800,
  cardAspect: 1.78,
  lighting: { key: 2.05, fill: 0.86, ambient: 1.29 },
}
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
for (const [name, color] of Object.entries(palette)) {
  document.documentElement.style.setProperty('--' + name, color)
}
export const $ = (selector) => document.querySelector(selector)
