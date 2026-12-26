import './style.css'
import './story.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { scene, reduced, $ } from './settings.js'
import { unlock } from './content.js'
import { makeStage } from './scene.js'
import { nightSky } from './sky.js'
import { soundtrack } from './audio.js'
import { buildStory } from './story.js'

gsap.registerPlugin(ScrollTrigger)
history.scrollRestoration = 'manual'
window.scrollTo(0, 0)
const initial = {
  zoom: 0,
  tilt: 0,
  flare: 0,
  release: 0,
  fold: 0,
  raise: 0,
  arrival: 0,
  burst: 0,
  heart: 0,
}
const state = { ...initial }
const sky = nightSky(state)
const pointer = { x: 0, y: 0 }
const target = { x: 0, y: 0 }
let stage,
  story,
  music,
  opening,
  opened = false
let dpr = Math.min(scene.maxDpr, devicePixelRatio)
let last = 0,
  slow = 0,
  elapsed = 0,
  frameId,
  dirty = true,
  previousView = '',
  lastSky = 0

const button = $('#open')
const petals = $('.petals')
const journey = $('#journey')
const card = $('#greeting')
const invitation = $('#invitation')

function fallback() {
  document.body.classList.add('fallback')
  stage?.dispose()
  stage = null
}
function resize() {
  stage?.resize(dpr)
  sky.resize(dpr)
  dirty = true
}
function animate(now) {
  frameId = requestAnimationFrame(animate)
  const dt = now - last
  if (dt < 14) return
  last = now
  if (dt > 41 && dt < 220 && !reduced.matches && dpr > 1) {
    if (++slow > 22) {
      dpr = Math.max(1, dpr * 0.75)
      slow = 0
      resize()
    }
  } else slow = Math.max(0, slow - 1)
  if (!reduced.matches) elapsed += Math.min(0.055, dt * 0.001)
  pointer.x += (target.x - pointer.x) * 0.075
  pointer.y += (target.y - pointer.y) * 0.075
  const view =
    state.heart > 0 ? 'final' : scrollY >= innerHeight ? 'middle' : opened ? 'card' : 'envelope'
  if (dirty || (!reduced.matches && now - lastSky >= 30)) {
    sky.draw(elapsed, pointer)
    lastSky = now
  }
  if (
    dirty ||
    view !== previousView ||
    (!reduced.matches && (view === 'envelope' || view === 'final'))
  ) {
    stage?.draw(elapsed, pointer, view === 'middle' ? 1 : 0)
  }
  previousView = view
  dirty = false
}
function pause() {
  cancelAnimationFrame(frameId)
  if (!document.hidden) {
    dirty = true
    last = performance.now()
    frameId = requestAnimationFrame(animate)
  }
}
function reset() {
  opening?.kill()
  story?.reset()
  music.reset()
  window.scrollTo(0, 0)
  opened = false
  journey.hidden = card.hidden = $('#opening').hidden = true
  invitation.hidden = false
  button.disabled = false
  gsap.set(
    [
      '.salutation',
      '.cta',
      '.burst',
      '.greeting-card h2',
      '.greeting-card .sprig',
      '.continue',
      '.intro',
      '#stage',
      '.lake',
    ],
    { clearProps: 'all' },
  )
  Object.assign(state, initial)
  petals.classList.remove('active')
  resize()
  button.focus({ preventScroll: true })
}
function open() {
  if (opened || button.disabled) return
  button.disabled = true
  music.prime()
  $('#opening').hidden = false
  const reveal = () => {
    invitation.hidden = true
    $('#opening').hidden = true
    card.hidden = false
    journey.hidden = false
    opened = dirty = true
    petals.classList.add('active')
    story.start()
    music.play()
    $('.greeting-card h2').focus({ preventScroll: true })
  }
  if (reduced.matches || !stage) {
    Object.assign(state, { arrival: 1, tilt: 1, release: 1, raise: 1, fold: 1 })
    reveal()
    return
  }
  opening = gsap
    .timeline({
      defaults: { ease: 'power2.inOut' },
      onUpdate: () => {
        dirty = true
      },
    })
    .to('.salutation', { opacity: 0, y: -35, duration: 0.64 }, 0)
    .to('.cta', { opacity: 0, y: 16, duration: 0.42 }, 0)
    .to(state, { zoom: 1, tilt: 1, duration: 1.45 }, 0)
    .to(state, { flare: 1, duration: 0.5 }, 0.38)
    .to(state, { release: 1, duration: 0.86 }, 0.84)
    .to(state, { flare: 0, duration: 0.6 }, 1.06)
    .to(state, { fold: 1, duration: 1.14 }, 1.56)
    .to(state, { flare: 0.86, duration: 0.7 }, 2)
    .to(state, { raise: 1, duration: 1.14 }, 2.64)
    .to(state, { flare: 0, duration: 1 }, 2.93)
    .to(state, { arrival: 1, zoom: 0, duration: 1.04 }, 3.78)
    .to(state, { burst: 1, duration: 1.6, ease: 'power2.out' }, 3.88)
    .to('.burst', { opacity: 0.6, duration: 0.49, repeat: 1, yoyo: true }, 4.06)
    .call(reveal, [], 4.82)
    .fromTo(
      '.greeting-card h2',
      { opacity: 0, scale: 0.94 },
      { opacity: 1, scale: 1, duration: 0.72, ease: 'power2.out' },
      4.82,
    )
    .fromTo(
      '.greeting-card .sprig',
      { opacity: 0, scale: 0.2 },
      { opacity: 1, scale: 1, duration: 1.18, stagger: 0.13, ease: 'back.out(1.25)' },
      4.82,
    )
    .fromTo('.continue', { opacity: 0 }, { opacity: 1, duration: 0.7 }, 5.65)
}

async function start() {
  const content = unlock().catch(() => null)
  try {
    stage = await makeStage(state)
  } catch (error) {
    console.info('Упрощённое открытие', error.message)
    fallback()
  }
  resize()
  pause()
  const gift = await content
  if (!gift) {
    $('#notice').hidden = false
    $('#notice').textContent = 'Открой полную ссылку из сообщения, включая часть после #.'
    $('.cta').hidden = true
    $('.cta').style.display = 'none'
    return
  }
  music = soundtrack(gift.music)
  story = buildStory(gift, music, state, () => {
    dirty = true
  })
  button.disabled = false
  button.onclick = open
  $('#replay').onclick = reset
  $('.continue').onclick = () =>
    $(!gift.photos.length ? '#letter' : '#memories').scrollIntoView({
      behavior: reduced.matches ? 'instant' : 'smooth',
    })
  if (!gift.photos.length) $('.continue').firstChild.textContent = gift.letter.title
}
for (let i = 0; i < 15; i++) {
  const petal = document.createElement('i')
  petal.style.cssText =
    'left:' +
    Math.random() * 94 +
    '%;animation-delay:-' +
    Math.random() * 14 +
    's; animation-duration:' +
    (8 + Math.random() * 10) +
    's'
  petals.append(petal)
}
addEventListener('resize', resize)
addEventListener(
  'pointermove',
  (event) => {
    if (reduced.matches) return
    target.x = (event.clientX / innerWidth) * 2 - 1
    target.y = (event.clientY / innerHeight) * 2 - 1
  },
  { passive: true },
)
addEventListener('pointerup', () => {
  target.x = target.y = 0
})
document.addEventListener('visibilitychange', pause)
addEventListener('pagehide', (event) => {
  if (!event.persisted) stage?.dispose()
})
$('#stage').addEventListener('webglcontextlost', fallback)
addEventListener('hashchange', () => location.reload())
start()
