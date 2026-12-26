const q = (s) => document.querySelector(s),
  term = q('#term'),
  field = q('#cmd input')
q('#theme').onclick = () => {
  const light = document.documentElement.classList.toggle('light')
  try {
    localStorage.setItem('sid-theme', light ? 'light' : 'dark')
  } catch {}
}
q('#shell').onclick = () => {
  term.showModal()
  field.focus()
}
document.addEventListener('keydown', (e) => {
  if (e.key === '\u0060' && !term.open) {
    e.preventDefault()
    q('#shell').click()
  }
})
function execute(command) {
  field.value = ''
  const v = command.trim().toLowerCase()
  if (['work', 'systems', 'about', 'home'].includes(v)) {
    term.close()
    location.href = '/#' + v
  } else if (v === 'surprise') {
    term.close()
    if (q('#face')) {
      location.hash = 'home'
      q('#face').dispatchEvent(new Event('party'))
    } else location.href = '/?party=1#home'
  } else {
    term.querySelector('output').textContent =
      'Unknown command. Try work, systems, about or surprise.'
    field.focus()
  }
}
term.addEventListener(
  'close',
  () => (term.querySelector('output').textContent = ''),
)
term
  .querySelectorAll('.cmds button')
  .forEach((b) => (b.onclick = () => execute(b.textContent)))
q('#cmd').onsubmit = (e) => {
  e.preventDefault()
  execute(field.value)
}
const nav = () =>
  document.querySelectorAll('nav a').forEach((a) => {
    const target =
      location.pathname === '/' ? location.hash || '#home' : '#work'
    if (a.hash === target) a.setAttribute('aria-current', 'location')
    else a.removeAttribute('aria-current')
  })
nav()
window.addEventListener('hashchange', nav)

// CARD_HOVER from Gianmarco Cavallo's Astro Bento portfolio.
// https://github.com/Ladvace/astro-bento-portfolio/blob/master/src/lib/sound.ts
// MIT notice in /licenses/CardHover.txt
const sound = q('#sound')
let context
try {
  sound.setAttribute(
    'aria-pressed',
    String(localStorage.getItem('sid-sound') !== 'off'),
  )
} catch {}
function unlock() {
  if (!window.AudioContext || sound.getAttribute('aria-pressed') !== 'true')
    return
  context ??= new AudioContext()
  if (context.state === 'suspended') context.resume().catch(() => {})
}
function cardHover() {
  if (sound.getAttribute('aria-pressed') !== 'true') return
  if (!context && navigator.userActivation?.hasBeenActive) unlock()
  if (context?.state !== 'running') return
  const osc = context.createOscillator(),
    gain = context.createGain()
  osc.connect(gain).connect(context.destination)
  osc.type = 'sine'
  const start = context.currentTime,
    end = start + 0.018
  osc.frequency.setValueAtTime(1100, start)
  osc.frequency.exponentialRampToValueAtTime(500, end)
  gain.gain.setValueAtTime(0.12, start)
  gain.gain.exponentialRampToValueAtTime(0.001, end)
  osc.start(start)
  osc.stop(end)
}
sound.onclick = () => {
  const on = sound.getAttribute('aria-pressed') !== 'true'
  sound.setAttribute('aria-pressed', String(on))
  try {
    localStorage.setItem('sid-sound', on ? 'on' : 'off')
  } catch {}
  if (on) unlock()
}
for (const type of ['pointerdown', 'keydown', 'touchend'])
  document.addEventListener(type, unlock, { passive: true })
document
  .querySelectorAll('.card')
  .forEach((card) => card.addEventListener('mouseenter', cardHover))
