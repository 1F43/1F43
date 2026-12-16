// Draw one transparent honeycomb of technology icons for every screen size.

const bounds = { x0: 106, y0: 19, width: 602, height: 186 }
const layout = { firstRow: 51, rowGap: 30.6, columnGap: 106 }
const palette = {
  baseHue: 172,
  hueX: 0.2,
  hueY: 0.12,
  tile: '65%,62%',
  ink: '56%,33%',
  darkInk: '65%,83%',
  cut: '#eef4fb',
  darkCut: '#182739',
  glassTop: '#b0cffb',
  glassMiddle: '#7483cf',
  glassBottom: '#aa8ae5',
}

const rows = [
  ['TS', 'Python', 'Java', 'C#', '.NET'],
  ['Tailwind', 'React', 'Vue', 'Angular', 'Spring', 'ASP.NET Core'],
  ['Node', 'Postgres', 'Mongo'],
  ['Redis', 'Docker'],
  ['Git'],
]

function logo(name: string) {
  let out = ''
  let transform = ''
  const ink = 'currentColor'
  const shadow = 'var(--cut)'

  function label(word: string, size: number, y: number, baseline = 'middle') {
    out += `<text text-anchor="middle" font-weight="600" font-size="${size}" y="${y}" dominant-baseline="${baseline}">${word}</text>`
  }
  function fill(d: string, opacity = 1) {
    out += `<path transform="${transform}" d="${d}" opacity="${opacity}"/>`
  }
  function stroke(d: string, color = ink, width = 1.8) {
    out += `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`
  }
  function dot(x: number, y: number, radius: number, color = ink) {
    out += `<circle transform="${transform}" cx="${x}" cy="${y}" r="${radius}" fill="${color}"/>`
  }
  function container(x: number, y: number) {
    fill(`M${x} ${y}h4v4h-4Z`)
  }
  switch (name) {
    case 'ASP.NET Core':
      label('ASP.NET', 11, -1, 'auto')
      label('Core', 10, 11, 'auto')
      break
    case 'React':
      for (let n = 0; n < 3; n++) {
        transform = `rotate(${60 * (n + 1)})`
        out += `<ellipse transform="${transform}" rx="16" ry="5.8" stroke="currentColor" stroke-width="1.8" fill="none"/>`
      }
      dot(0, 0, 2.7)
      break
    case 'Tailwind':
      for (let i = 0; i < 2; i++) {
        transform = `translate(${2 - 4 * i} ${10 * i - 1})`
        fill('M-13 -2 Q-9 -14 2 -7 Q10 0 16 -8 Q12 4 1 -2 Q-7 -9 -13 -2')
      }
      break
    case 'Git':
      fill('M-16 0 L0 -16 L16 0 L0 16 Z')
      stroke('M-7 -11 L7 3 M0 -4 V8', shadow)
      for (const [x, y] of [
        [0, -4],
        [7, 3],
        [0, 8],
      ])
        dot(x, y, 2.4, shadow)
      break
    case 'Java':
      stroke(
        'M4 -18 C5 -11 -12 -11 -2 -3 M7 -12 Q-2 -7 2 -3 M-9 -1 Q-17 2 4 2 M-8 5 Q-4 8 5 5 M-6 9 Q-4 11 4 9 M8 0 C17 -2 12 5 8 6 M-10 10 Q-20 14 0 14 Q12 14 14 11',
      )
      break
    case 'Python':
      for (let i = 0; i < 2; i++) {
        fill(
          'M-8 -9 V-12 Q-8 -16 0 -16 Q8 -16 8 -12 V-4 Q8 -1 5 -1 H-4 Q-10 -1 -10 6 H-13 Q-17 6 -17 -1 Q-17 -8 -12 -8 H0 V-9 Z',
        )
        dot(-4.6, -12.4, 1.45, shadow)
        transform = 'rotate(180)'
      }
      break
    case 'Vue':
      fill('M-17 -12 H-10 L0 5 L10 -12 H17 L0 17 Z')
      fill('M-10 -12 H-5 L0 -4 L5 -12 H10 L0 5 Z', 0.55)
      break
    case 'Angular':
      fill('M0 -16 L15 -11 L12 10 L0 16 L-12 10 L-15 -11 Z')
      stroke('M-7 8 L0 -9 L7 8 M-4 2 H4', shadow, 2.6)
      break
    case 'Spring':
      fill('M13 -15 C19 7 7 18 -7 12 C-22 5 -13 -9 -3 -10 Q11 -10 13 -15')
      stroke('M-13 10 Q5 9 11 -7', shadow)
      dot(-13, 12, 1.6)
      break
    case 'Mongo':
      fill('M0 -18 C-2 -13 -17 1 -1 14 L0 18 L1 14 C16 0 3 -11 0 -18')
      stroke('M0 -4 L0 14', shadow, 1)
      break
    case 'Docker':
      for (let i = 0; i < 5; i++) {
        container(-14 + i * 5, -4)
        if (i > 0 && i < 4) container(-14 + i * 5, -9)
      }
      container(1, -14)
      fill(
        'M-16 2 H6 Q12 2 11 -1 Q9 -4 11 -8 Q15 -6 15 -3 L20 -3 Q19 1 14 2 Q9 14 -4 13 Q-15 13 -16 2',
      )
      break
    case 'Redis':
      fill(
        'M-15 -7 L0 -14 L15 -7 L0 0 Z M-15 -3 L0 4 L15 -3 V1 L0 8 L-15 1 Z M-15 5 L0 12 L15 5 V9 L0 16 L-15 9 Z',
      )
      dot(-5, -7, 2, shadow)
      break
    case 'Postgres':
      stroke(
        'M-6 5 Q-11 15 -14 -3 Q-18 -17 -4 -13 Q0 -15 5 -13 Q20 -15 12 4 Q10 8 15 7 Q10 12 6 9 M-4 -13 Q-10 -8 -6 0 L-3 3 Q-4 7 -9 8 Q-6 11 -2 8 L-1 14 Q4 18 5 11 L6 0 Q10 -8 5 -13 M-3 3 Q-1 1 -2 8 M6 -3 L9 -5',
      )
      dot(-3, -5, 1.25)
      break
    default:
      const word = name === 'Node' ? 'node' : name
      label(word, word.length === 2 ? 21 : word.length === 3 ? 17 : 15, -1)
  }
  return out
}

const hex =
  'M-13 -28 H13 Q16 -28 18 -25 L31 -3 Q33 0 31 3 L18 25 Q16 28 13 28 H-13 Q-16 28 -18 25 L-31 3 Q-33 0 -31 -3 L-18 -25 Q-16 -28 -13 -28'

export function tools() {
  const { x0, y0, width, height } = bounds
  let content = ''
  for (const [row, names] of rows.entries()) {
    for (const [col, name] of names.entries()) {
      const x = x0 + width / 2 + (col - (names.length - 1) / 2) * layout.columnGap
      const y = layout.firstRow + row * layout.rowGap
      const hue = Math.round(palette.baseHue + (x - 140) * palette.hueX + (y - 50) * palette.hueY)
      content += `<g transform="translate(${x} ${y})" style="--h:${hue}" class="tile">
<title>${name}</title><use href="#hex" fill="hsl(${hue},${palette.tile})" opacity=".2"/>
<use href="#hex" fill="url(#glass)"/><g transform="scale(.9)" fill="currentColor">${logo(name)}</g></g>`
    }
  }
  return `<svg id="dark" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x0} ${y0} ${width} ${height}" font-family="Segoe UI,Arial,sans-serif" stroke-linejoin="round" stroke-linecap="round">
<style>
.tile{--cut:${palette.cut};opacity:.9;color:hsl(var(--h),${palette.ink})}
@media(prefers-color-scheme:dark){.tile{--cut:${palette.darkCut};color:hsl(var(--h),${palette.darkInk})}}
:target .tile{--cut:${palette.darkCut};color:hsl(var(--h),${palette.darkInk})}
</style>
<defs><path id="hex" d="${hex}"/>
<linearGradient id="glass" x2=".6" y2="1"><stop stop-color="${palette.glassTop}" stop-opacity=".11"/><stop offset=".64" stop-color="${palette.glassMiddle}" stop-opacity="0"/><stop offset="1" stop-color="${palette.glassBottom}" stop-opacity=".07"/></linearGradient></defs>
${content}</svg>`
}
