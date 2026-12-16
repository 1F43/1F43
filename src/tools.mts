// Draw one transparent honeycomb of technology icons for every screen size.

import { icons } from './icons.mts'

const bounds = { x0: 106, y0: 19, width: 602, height: 186 }
const layout = { firstRow: 51, rowGap: 30.6, columnGap: 106 }
const palette = {
  baseHue: 172,
  hueX: 0.2,
  hueY: 0.12,
  tile: '65%,62%',
  ink: '56%,33%',
  darkInk: '65%,83%',
  glassTop: '#b0cffb',
  glassMiddle: '#7483cf',
  glassBottom: '#aa8ae5',
}

type Technology = keyof typeof icons | 'ASP.NET Core'

const rows: Technology[][] = [
  ['TS', 'Python', 'Java', 'C#', '.NET'],
  ['Tailwind', 'React', 'Vue', 'Angular', 'Spring', 'ASP.NET Core'],
  ['Node', 'Postgres', 'Mongo'],
  ['Redis', 'Docker'],
  ['Git'],
]

function logo(name: Technology) {
  if (name === 'ASP.NET Core') {
    return `<text text-anchor="middle" font-weight="600" font-size="11" y="-2">ASP.NET<tspan x="0" y="10" font-size="10">Core</tspan></text>`
  }

  // Simple Icons uses a 24-unit canvas and Devicon uses 128.
  const icon = icons[name]
  const box = 'viewBox' in icon ? icon.viewBox : 24
  const center = box / 2
  return `<path transform="scale(${icon.size / box}) translate(-${center} -${center})" d="${icon.path}"/>`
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
.tile{opacity:.9;color:hsl(var(--h),${palette.ink})}
@media(prefers-color-scheme:dark){.tile{color:hsl(var(--h),${palette.darkInk})}}
:target .tile{color:hsl(var(--h),${palette.darkInk})}
</style>
<defs><path id="hex" d="${hex}"/>
<linearGradient id="glass" x2=".6" y2="1"><stop stop-color="${palette.glassTop}" stop-opacity=".11"/><stop offset=".64" stop-color="${palette.glassMiddle}" stop-opacity="0"/><stop offset="1" stop-color="${palette.glassBottom}" stop-opacity=".07"/></linearGradient></defs>
${content}</svg>`
}
