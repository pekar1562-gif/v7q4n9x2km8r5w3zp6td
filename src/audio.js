import { $ } from './settings.js'
import { loadMedia } from './content.js'

export function soundtrack(config) {
  const button = $('.sound')
  const track = new Audio()
  track.preload = 'auto'
  let ctx,
    gain,
    media,
    pending,
    requested = false,
    ready = false,
    quiet = false
  let controller = 0,
    changed = false
  if (!config) return { prime() {}, play() {}, reset() {}, reading() {} }

  function status() {
    button.setAttribute('aria-pressed', String(requested))
    button.setAttribute('aria-label', requested ? 'Выключить музыку' : 'Включить музыку')
  }
  function volume(level, seconds = 0.5) {
    if (!gain) {
      track.volume = level
      return
    }
    const now = ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setTargetAtTime(level, now, seconds / 4)
  }
  function prepare() {
    if (pending) return pending
    pending = loadMedia(config)
      .then(
        (blob) =>
          new Promise((resolve, reject) => {
            media = URL.createObjectURL(blob)
            track.onloadedmetadata = () => {
              track.currentTime = config.start < track.duration ? Math.max(0, config.start) : 0
              resolve()
            }
            track.onerror = reject
            track.src = media
            track.load()
          }),
      )
      .catch(() => {
        button.hidden = true
        requested = false
      })
    return pending
  }
  // Unlock the audio context in the touch event, ahead of the animated reveal.
  function prime() {
    if (!ctx && window.AudioContext) {
      try {
        ctx = new AudioContext()
        gain = ctx.createGain()
        ctx.createMediaElementSource(track).connect(gain).connect(ctx.destination)
        gain.gain.value = 0
      } catch {
        gain = null
      }
    }
    ctx?.resume().catch(() => {})
    prepare()
  }
  async function play() {
    const current = ++controller
    ready = true
    if (!requested) return
    await prepare()
    if (!media || current !== controller) return
    try {
      if (track.ended) track.currentTime = config.start || 0
      volume(quiet ? config.readingVolume : config.volume, 0.16)
      await track.play()
    } catch {
      if (current === controller) {
        requested = false
        status()
      }
    }
  }
  function stop() {
    const current = ++controller
    volume(0, 0.3)
    setTimeout(() => {
      if (current === controller) track.pause()
    }, 320)
  }
  function reset() {
    ++controller
    track.pause()
    volume(0, 0.02)
    if (track.readyState) track.currentTime = config.start < track.duration ? config.start : 0
    quiet = ready = requested = false
    status()
  }
  button.hidden = false
  button.onclick = () => {
    changed = true
    requested = !requested
    status()
    if (requested) {
      prime()
      if (ready) play()
    } else stop()
  }
  track.onended = () => {
    requested = false
    status()
  }
  const preload = () => prepare()
  if (window.requestIdleCallback) requestIdleCallback(preload, { timeout: 1500 })
  else setTimeout(preload, 350)

  return {
    prime() {
      if (!changed) requested = true
      status()
      prime()
      if (requested && gain && track.readyState) {
        gain.gain.cancelScheduledValues(ctx.currentTime)
        gain.gain.value = 0
        track
          .play()
          .then(() => {
            if (ready) return
            track.pause()
            track.currentTime = config.start < track.duration ? Math.max(0, config.start) : 0
          })
          .catch(() => {})
      }
    },
    play,
    reset() {
      reset()
      changed = false
    },
    reading(value) {
      quiet = value
      if (requested && ready) volume(quiet ? config.readingVolume : config.volume, 1)
    },
  }
}
