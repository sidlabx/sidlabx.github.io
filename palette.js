const shades = [
  ['Scarlet', '#FF3535'],
  ['Vermilion', '#FF512D'],
  ['Coral', '#FF7369'],
  ['Rose', '#FF4168'],
  ['Crimson', '#E31837'],
  ['Ruby', '#BD1040'],
  ['Brick', '#B84030'],
  ['Oxblood', '#791D2D'],
]
const params = new URLSearchParams(location.search)
const root = document.documentElement
if (
  params.has('red') &&
  (params.has('compare') || params.get('red') !== 'vermilion')
) {
  const bar = document.createElement('aside')
  bar.id = 'red-picker'
  bar.setAttribute('aria-label', 'Preview accent color')
  const options = [...shades, ['Original', '#65F4BC']]
  bar.innerHTML =
    '<button id="red-toggle" aria-expanded="true" aria-controls="red-swatches"></button><div id="red-swatches"></div>'
  document.body.append(bar)
  const swatches = bar.querySelector('#red-swatches'),
    toggle = bar.querySelector('#red-toggle')
  toggle.onclick = () => {
    swatches.hidden = !swatches.hidden
    toggle.setAttribute('aria-expanded', String(!swatches.hidden))
  }
  const mix = (color, amount) =>
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(
          parseInt(color.slice(i, i + 2), 16) * (1 - amount) + 255 * amount,
        )
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  function choose(index) {
    const [name, hex] = options[index],
      original = index === shades.length
    root.classList.toggle('red-preview', !original)
    root.style.setProperty('--swatch', hex)
    root.style.setProperty(
      '--readable',
      mix(hex, [0.19, 0.13, 0, 0.14, 0.33, 0.41, 0.38, 0.54, 0][index]),
    )
    root.style.setProperty(
      '--pointer',
      original
        ? ''
        : 'url("data:image/svg+xml,' +
            encodeURIComponent(
              '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><path d="M3 2 21 13 12 14 8 22Z" fill="' +
                hex +
                '" stroke="white"/></svg>',
            ) +
            '") 4 3, pointer',
    )
    root.style.setProperty(
      '--button-text',
      index < 4 || original ? '#17070b' : 'white',
    )
    root.dataset.tint = original ? '' : hex
    document.querySelector('link[rel=icon]').href = original
      ? '/mark.svg'
      : 'data:image/svg+xml,' +
        encodeURIComponent(
          '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 31"><path fill="' +
            hex +
            '" d="M0 29 10 5h6L6 29zM10 29 21 2h6L16 29zM20 29l8-20h6l-8 20z"/></svg>',
        )
    window.dispatchEvent(new Event('accentchange'))
    toggle.textContent = name + '  ' + hex
    Array.from(swatches.children).forEach((el, i) =>
      el.setAttribute('aria-pressed', String(i === index)),
    )
    const url = new URL(location.href)
    url.searchParams.set('compare', '1')
    url.searchParams.set('red', name.toLowerCase())
    history.replaceState(null, '', url)
    document.querySelectorAll('a[href]').forEach((a) => {
      const target = new URL(a.href)
      if (target.origin === location.origin) {
        target.searchParams.set('compare', '1')
        target.searchParams.set('red', name.toLowerCase())
        a.href = target.href
      }
    })
  }
  options.forEach(([name, hex], i) => {
    const btn = document.createElement('button')
    btn.title = name + ' ' + hex
    btn.setAttribute('aria-label', name)
    btn.style.setProperty('--chip', hex)
    btn.onclick = () => choose(i)
    swatches.append(btn)
  })
  choose(
    Math.max(
      0,
      options.findIndex(([name]) => name.toLowerCase() === params.get('red')),
    ),
  )
}
