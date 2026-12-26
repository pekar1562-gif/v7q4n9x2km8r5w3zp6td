import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { $, reduced } from './settings.js'
import { gallery } from './gallery.js'

function writeLetter(text) {
  $('.sheet h2').textContent = text.title
  $('#finale p').textContent = text.thanks
  $('#finale h2').textContent = text.final
  const add = (line, name) => {
    if (!line) return
    const p = document.createElement('p')
    p.className = name
    p.textContent = line
    $('.words').append(p)
  }
  add(text.opening, 'opening-line')
  for (const line of text.paragraphs) add(line, 'paragraph')
  add(text.signature, 'signature')
  add(text.names, 'names')
  add(text.ps, 'ps')
}

export function buildStory(gift, music, state, invalidate) {
  const animateAlbum = gallery(gift.photos)
  writeLetter(gift.letter)
  let context
  const petals = $('.petals')
  const finale = $('#finale')
  const stage = $('#stage')
  const lake = $('.lake')
  function scroll() {
    const rect = finale.getBoundingClientRect()
    const offset = Math.min(1, scrollY / innerHeight)
    const ending = Math.max(0, 1 - rect.top / innerHeight)
    const closing = ending > 0
    const alpha = closing ? Math.min(1, ending * 1.35) : Math.max(0, 1 - offset * 1.65)
    const intro = $('.intro')
    intro.style.opacity = Math.max(0, 1 - offset * 1.65)
    stage.style.opacity = alpha
    stage.style.transform =
      'translateY(' + (closing ? rect.top : -Math.min(scrollY, innerHeight)) + 'px)'
    lake.style.opacity = 0.16 + Math.max(1 - offset, ending) * 0.84
    petals.classList.toggle('active', offset < 0.5 || ending > 0.45)
    if (reduced.matches) {
      state.heart = ending > 0.1 ? 1 : 0
      invalidate()
    }
  }
  function start() {
    context = gsap.context(() => {
      animateAlbum()
      ScrollTrigger.create({
        trigger: '#letter',
        start: 'top 72%',
        end: 'bottom 28%',
        onToggle: (self) => {
          music.reading(self.isActive)
          document.body.classList.toggle('reading', self.isActive)
        },
      })
      if (reduced.matches) return
      gsap.from('.sheet', {
        y: 45,
        scrollTrigger: { trigger: '#letter', start: 'top bottom', end: 'top 45%', scrub: 0.6 },
      })
      gsap.from('.words p', {
        opacity: 0.18,
        y: 9,
        stagger: 0.07,
        duration: 0.45,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.sheet', start: 'top 84%', once: true, fastScrollEnd: true },
      })
      const ending = gsap.timeline({
        scrollTrigger: {
          trigger: finale,
          start: 'top 66%',
          toggleActions: 'play none none reverse',
        },
      })
      ending
        .from('#finale p', { opacity: 0, y: 8, duration: 0.66 })
        .to(state, { heart: 1, duration: 1.75, ease: 'power2.out', onUpdate: invalidate }, 0.1)
        .from('#finale h2', { opacity: 0, y: 14, duration: 0.8 }, 1.42)
        .from('#replay', { opacity: 0, duration: 0.55 }, 1.91)
    })
    addEventListener('scroll', scroll, { passive: true })
    addEventListener('resize', scroll)
    scroll()
    ScrollTrigger.refresh()
  }
  function reset() {
    removeEventListener('scroll', scroll)
    removeEventListener('resize', scroll)
    context?.revert()
    document.body.classList.remove('reading')
  }
  return { start, reset }
}
