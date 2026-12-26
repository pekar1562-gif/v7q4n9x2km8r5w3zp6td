import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { loadMedia } from './content.js'
import { $, reduced } from './settings.js'

export function gallery(photos) {
  const album = $('.album')
  const viewer = $('dialog')
  const current = $('dialog img')
  let selected = 0,
    touch
  const frames = []
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          observer.unobserve(entry.target)
          load(frames[Number(entry.target.dataset.index)])
        }
    },
    { rootMargin: '100% 0px' },
  )
  function load(item) {
    if (item.ready) return item.ready
    item.ready = loadMedia(item.photo)
      .then(async (blob) => {
        const url = URL.createObjectURL(blob)
        item.img.src = url
        await item.img.decode()
        item.button.disabled = false
        item.button.classList.add('loaded')
        item.frame.classList.toggle('landscape', item.img.naturalWidth > item.img.naturalHeight)
        if (item.img.naturalWidth !== item.photo.width || item.img.naturalHeight !== item.photo.height)
          ScrollTrigger.refresh()
        return url
      })
      .catch(() => {
        item.frame.hidden = true
        ScrollTrigger.refresh()
        if (frames.every((entry) => entry.frame.hidden)) $('#memories').hidden = true
        return null
      })
    return item.ready
  }
  async function show(index) {
    selected = index
    const item = frames[index]
    const url = await load(item)
    if (!url || selected !== index) return
    current.src = url
    current.alt = item.photo.alt || 'Семейная фотография'
    $('dialog p').textContent = item.photo.caption || ''
    if (!viewer.open) viewer.showModal()
  }
  function step(direction) {
    let next = selected
    do next = (next + direction + frames.length) % frames.length
    while (frames[next].frame.hidden && next !== selected)
    show(next)
  }
  $('.prev').onclick = () => step(-1)
  $('.next').onclick = () => step(1)
  $('.close').onclick = () => viewer.close()
  viewer.onclose = () => {
    selected = -1
    touch = null
  }
  viewer.onclick = (event) => {
    if (event.target === viewer) viewer.close()
  }
  viewer.onkeydown = (event) => {
    if (event.key === 'ArrowLeft') step(-1)
    if (event.key === 'ArrowRight') step(1)
  }
  viewer.ontouchstart = (event) => {
    touch = event.touches.length === 1 ? event.touches[0] : null
  }
  viewer.ontouchend = (event) => {
    if (!touch || visualViewport?.scale > 1.1) return
    const dx = event.changedTouches[0].clientX - touch.clientX
    const dy = event.changedTouches[0].clientY - touch.clientY
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      if (event.cancelable) event.preventDefault()
      step(dx < 0 ? 1 : -1)
    } else if (event.target instanceof HTMLButtonElement && Math.hypot(dx, dy) < 14 && event.cancelable) {
      // Mobile Chrome can suppress the click immediately after a swipe.
      event.preventDefault()
      event.target.click()
    }
    touch = null
  }
  if (photos.length < 2) $('.prev').hidden = $('.next').hidden = true
  $('#memories').hidden = !photos.length
  photos.forEach((photo, i) => {
    const frame = document.createElement('figure')
    const button = document.createElement('button')
    const img = new Image()
    frame.dataset.index = i
    img.alt = photo.alt || 'Семейная фотография ' + (i + 1)
    if (photo.width && photo.height) {
      img.style.setProperty('--ratio', photo.width + '/' + photo.height)
      img.width = photo.width
      img.height = photo.height
      frame.classList.toggle('landscape', photo.width > photo.height)
    }
    button.disabled = true
    button.onclick = () => show(i)
    button.setAttribute('aria-label', 'Увеличить. ' + img.alt)
    button.append(img)
    frame.append(button)
    if (photo.caption) {
      const caption = document.createElement('figcaption')
      caption.textContent = photo.caption
      frame.append(caption)
    }
    frames.push({ frame, button, img, photo })
    album.append(frame)
    observer.observe(frame)
  })
  return () => {
    if (reduced.matches) return
    for (const [i, { frame, button }] of frames.entries()) {
      gsap.fromTo(
        button,
        { y: 65, rotationY: i % 2 ? 12 : -12, scale: 0.88 },
        {
          y: -28,
          rotationY: i % 2 ? -4 : 4,
          scale: 1.04,
          ease: 'none',
          scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        },
      )
    }
  }
}
