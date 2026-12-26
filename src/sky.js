import { palette, scene, $, reduced } from './settings.js'

function glowSprite() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(48, 48, 0, 48, 48, 48)
  gradient.addColorStop(0, '#fffbe6')
  gradient.addColorStop(0.065, '#ffecb4')
  gradient.addColorStop(0.13, '#ffcf68ad')
  gradient.addColorStop(0.3, '#ffbd4c33')
  gradient.addColorStop(1, '#ffaf3100')
  context.fillStyle = gradient
  context.fillRect(0, 0, 96, 96)
  return canvas
}

export function nightSky(state) {
  const canvas = $('#sky')
  const ctx = canvas.getContext('2d')
  const sprite = glowSprite()
  const stars = Array.from({ length: scene.dust }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() ** 2,
    phase: Math.random() * Math.PI * 2,
  }))
  let w, h, count
  function resize(dpr) {
    w = innerWidth
    h = innerHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    count = Math.min(scene.dust, Math.round((75 + (w * h) / 7500) * (dpr < 1.1 ? 0.86 : 1)))
  }
  function draw(time, pointer) {
    ctx.clearRect(0, 0, w, h)
    for (let i = 0; i < count; i++) {
      const { x, y, r, phase } = stars[i]
      const brightness = 0.7 + 0.3 * Math.sin(time * (0.5 + r) + phase)
      let px = x * w + Math.sin(time * 0.37 + phase) * 12 + pointer.x * r * 14
      let py = ((y * h - ((time * (1 + r * 5)) % h) + h) % h) + pointer.y * r * 12
      const size = 5 + 23 * r * r
      ctx.globalAlpha = brightness * (0.45 + r * 0.46)
      ctx.drawImage(sprite, px - size / 2, py - size / 2, size, size)
      if (i % 18 === 0) {
        ctx.fillStyle = palette.ivory
        const a = 3.5 + 5 * brightness * r
        ctx.beginPath()
        ctx.moveTo(px, py - a)
        ctx.quadraticCurveTo(px + 0.4, py - 0.4, px + a * 0.72, py)
        ctx.quadraticCurveTo(px + 0.4, py + 0.4, px, py + a)
        ctx.quadraticCurveTo(px - 0.4, py + 0.4, px - a * 0.72, py)
        ctx.quadraticCurveTo(px - 0.4, py - 0.4, px, py - a)
        ctx.fill()
      }
      if (state.burst > 0 && state.burst < 1) {
        const dist = Math.min(w, h) * state.burst * (0.4 + r * 0.54)
        px = w * 0.5 + Math.cos(phase) * dist
        py = h * 0.5 + Math.sin(phase) * dist
        ctx.globalAlpha = 1 - state.burst ** 2
        ctx.drawImage(sprite, px - size / 2, py - size / 2, size, size)
      }
      if (state.heart > 0.25 && i % 4 === 0 && !reduced.matches) {
        ctx.globalAlpha = state.heart
        ctx.fillStyle = i % 8 ? palette.gold : palette.ivory
        ctx.save()
        ctx.translate(px + 15 * Math.sin(time + phase), (h * y + time * 55 * (1 + r)) % h)
        ctx.rotate(time + phase)
        ctx.fillRect(-2, -4, 4 * Math.cos(phase + time), 8)
        ctx.restore()
      }
    }
    ctx.globalAlpha = 1
  }
  return { draw, resize }
}
