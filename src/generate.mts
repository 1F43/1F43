// Build the animated contribution banner and the technology tiles from the calendar snapshot.

import { calendars, login } from './calendar.mts'
import { writeFileSync } from 'node:fs'
import { tools } from './tools.mts'

type Cell = { week: number; day: number; level?: number }
type Point = { x: number; y: number }
type Sample = Point & { distance: number }

const banner = { width: 814, height: 373, trimTop: 79, trimBottom: 72 }
const visibleHeight = banner.height - banner.trimTop - banner.trimBottom
const light = { bands: 20, intervals: 20, samples: 32, seconds: 18, blur: 7, seed: 86 }
const snake = { passes: 3, maxRun: 4, maxTurn: 4, diagonalChance: 0.24, hitRadius: 4.6, layers: 12 }
const palette = {
  aurora: ['#179f96', '#487dcc', '#986fc9', '#c36e94', '#cc946d', '#54a697'],
  trail: ['#58ded1', '#a2baff', '#ef9ae0'],
  head: ['#76e7ff', '#8defff', '#97eaff', '#a4f4ff', '#f5ffff'],
  mask: 'white',
  empty: '#8796ac',
  columnHue: 184,
  hueStep: 1.6,
  columnTone: '74%,68%',
}
const period = 45
const lap = 42
const rise = 0.09
const lead = 6
const days = 7
const driftSeconds = 9
const tiltSeconds = 12
const rowHeight = 10
const cellSize = 8
const cornerRadius = 2.65
const hitScale = 1.55

const round = (n: number) => Math.round(n * 10) / 10
const key = (c: Cell) => c.week * days + c.day
const history = await calendars(process.argv.includes('--refresh'))
const years = history.map((entry) => entry.year)
const cycle = years.length * period
const pct = (seconds: number) => ((100 * seconds) / cycle).toFixed(5) + '%'
const weeks = Math.max(
  ...history.map(({ year, levels }) =>
    Math.ceil((new Date(Date.UTC(year, 0, 1)).getUTCDay() + levels.length) / days),
  ),
)

const { sin, cos, min, PI, hypot } = Math
const spacing = (13.7 * 52) / (weeks - 1)

function calendar(year: number, levels: string) {
  const firstDay = new Date(Date.UTC(year, 0, 1)).getUTCDay()
  return Array.from({ length: weeks * days }, (_, index) => {
    const week = Math.floor(index / days)
    const day = index % days
    const level = Number(levels[index - firstDay] ?? 0)
    return { week, day, level }
  })
}

// A changed calendar gives the snake a fresh route. Rebuilding the same data is stable.
function trajectory(year: number, cells: Cell[]) {
  let seed = cells.reduce((s, cell) => Math.imul(s ^ (cell.level ?? 0), 16777619), year)
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }

  const points: Point[] = []
  const visited = new Set<number>()
  const verticalEdges = new Set<number>()
  const last = weeks - 1
  let day = Math.floor(random() * days)

  for (let pass = 0; pass < snake.passes; pass++) {
    const direction = pass % 2 === 1 ? -1 : 1
    const end = direction === 1 ? last : 0
    let week = last - end
    points.push(center({ week, day }))

    while (week !== end) {
      const run = min(Math.abs(end - week), 1 + Math.floor(random() * snake.maxRun))
      for (let i = 0; i < run; i++) {
        week += direction
        points.push(center({ week, day }))
        visited.add(key({ week, day }))
      }
      if (week === end) break

      // Look one square past the turn for an unvisited contribution.
      const column = cells.slice(week * days, (week + 1) * days)
      let best = -Infinity
      let next = day
      for (const cell of column) {
        const steps = Math.abs(cell.day - day)
        if (!steps || steps > snake.maxTurn) continue
        const low = min(day, cell.day)
        const edges = column.slice(low, low + steps)
        if (edges.some((edge) => verticalEdges.has(key(edge)))) continue
        const ahead = cells[key(cell) + direction * days]
        const score =
          random() * 3 -
          Math.abs(steps - 2) * 0.4 +
          (visited.has(key(cell)) ? -1.8 : 0.5 * cell.level) +
          (visited.has(key(ahead)) ? -1.3 : 0.45 * ahead.level)
        if (score > best) {
          best = score
          next = cell.day
        }
      }

      if (next === day) continue
      const diagonal = Math.abs(next - day) === 1 && random() < snake.diagonalChance
      if (diagonal) points.pop()
      const step = Math.sign(next - day)
      while (day !== next) {
        if (!diagonal) verticalEdges.add(key({ week, day: min(day, day + step) }))
        day += step
        visited.add(key({ week, day }))
      }
      points.push(center({ week, day }))
    }

    if (pass < snake.passes - 1) {
      const x = direction === 1 ? 738 : 2
      points.push({ x, y: center({ week, day }).y })
      day += day > 3 ? -3 : 3
      points.push({ x, y: center({ week, day }).y })
    }
  }
  points.unshift({ x: 2, y: points[0].y })
  points.push({ x: 738, y: points[points.length - 1].y })
  return year % 2 === 0 ? points : points.reverse()
}

function center({ week, day }: Cell): Point {
  const x = week * spacing + 14
  const y =
    50 + rowHeight * (day - 3) + 10 * sin(week * 0.135 + 0.6) + 3 * cos(week * 0.37 + day * 0.3)
  return { x: round(x), y: round(y) }
}

const pair = (p: Point) => p.x + ' ' + p.y
const gap = (a: Point, b: Point) => hypot(a.x - b.x, a.y - b.y)
function toward(a: Point, b: Point, distance: number) {
  const ratio = distance / gap(a, b)
  return { x: round(a.x + (b.x - a.x) * ratio), y: round(a.y + (b.y - a.y) * ratio) }
}

// Round just the corners, leaving the runs between them straight.
function route(points: Point[]) {
  let d = 'M' + pair(points[0])
  let length = 0
  const samples: Sample[] = [{ ...points[0], distance: 0 }]
  let previous = points[0]

  function trace(p: Point) {
    length += gap(previous, p)
    samples.push({ ...p, distance: length })
    previous = p
  }

  function lineTo(p: Point) {
    const from = previous
    const distance = gap(from, p)
    if (!distance) return
    d += 'L' + pair(p)
    for (let j = 1; j < distance; j++) trace(toward(from, p, j))
    trace(p)
  }

  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1],
      b = points[i],
      c = points[i + 1]
    if (Math.abs(a.y - b.y) < 4 && Math.abs(b.y - c.y) < 4) {
      lineTo(b)
      continue
    }
    const radius = min(4.2, 0.42 * gap(a, b), 0.42 * gap(b, c))
    const start = toward(b, a, radius)
    const end = toward(b, c, radius)
    lineTo(start)
    d += 'Q' + pair(b) + ' ' + pair(end)
    for (let j = 1; j <= 12; j++) {
      const t = j / 12,
        u = 1 - t
      const axis = (v: 'x' | 'y') => u * u * start[v] + 2 * t * u * b[v] + t * t * end[v]
      trace({ x: axis('x'), y: axis('y') })
    }
  }
  lineTo(points[points.length - 1])
  return { d, length, samples }
}

// Use the closest approach on each visit, even when a later pass hits the same day.
function contacts(cells: Cell[], samples: Sample[]) {
  const hits = new Map<number, number[]>()
  const radius = snake.hitRadius
  for (const cell of cells) {
    if (!cell.level) continue
    const p = center(cell)
    const visits: number[] = []
    let best = Infinity
    for (const sample of samples) {
      const distance = (sample.x - p.x) ** 2 + (sample.y - p.y) ** 2
      if (distance > radius ** 2) {
        best = Infinity
        continue
      }
      if (best === Infinity) visits.push(sample.distance)
      if (distance < best) {
        visits[visits.length - 1] = sample.distance
        best = distance
      }
    }
    if (visits.length) hits.set(key(cell), visits)
  }
  return hits
}

const delay = (seconds: number) => Number((seconds - lead - cycle).toFixed(4)) + 's'
const style = (seconds: number) => `style="animation-delay:${delay(seconds)}"`

function yearLayer(year: number, index: number) {
  const cells = calendar(year, history[index].levels)
  const { d, length, samples } = route(trajectory(year, cells))
  const contact = contacts(cells, samples)
  const start = index * period
  const id = 'p' + index
  const hits = cells.filter((c) => c.level)
  console.log(
    year,
    history[index].total,
    'contributions,',
    hits.length,
    'active days,',
    contact.size,
    'visited',
  )
  const body = []
  for (let week = 0; week < weeks; week++) {
    const column = cells.slice(week * days, (week + 1) * days).filter((cell) => cell.level)
    if (!column.length) continue
    const hue = Math.round(palette.columnHue + week * palette.hueStep)
    const shift = (2.3 * week) / (weeks - 1) - 2.65
    body.push(`<g class="column" fill="hsl(${hue},${palette.columnTone})" ${style(start + shift)}>`)
    for (const cell of column) {
      const { x, y } = center(cell)
      const position = `x="${round(x - cellSize / 2)}" y="${round(y - cellSize / 2)}"`
      const visits = contact.get(key(cell)) ?? []
      // Animate the square itself. Only repeat visits need an extra layer.
      const timing = (offset: number) => delay(start + (lap * offset) / length - rise)
      const first = visits.length ? ` style="--t:${timing(visits[0])}"` : ''
      body.push(`<rect ${position} class="l${cell.level}"${first}/>`)
      for (const offset of visits.slice(1)) {
        body.push(`<rect ${position} opacity="0" style="--t:${timing(offset)}"/>`)
      }
    }
    body.push('</g>')
  }

  // All strokes end at the same dash offset, including the pearl at the tip.
  const size = round(length)
  // Keep the tail off the far end while the head enters this open path.
  const repeat = size + 160
  function stroke(width: number, span: number, opacity: number, color = 'url(#trail)') {
    const dash = span ? `0 ${round(repeat - span)} ${span} 0` : `0 ${repeat}`
    return `<use href="#${id}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" opacity="${opacity}"/>`
  }
  const strokes = Array.from({ length: snake.layers }, (_, n) => {
    const t = n / (snake.layers - 1)
    return stroke(round(1 + 3.3 * t), round(154 - 146 * t), Number((0.035 + 0.165 * t).toFixed(3)))
  })
  const head = [
    stroke(20, 0, 0.055, palette.head[0]),
    stroke(14, 0, 0.1, palette.head[1]),
    stroke(10, 0, 0.19, palette.head[2]),
    stroke(6.8, 1.4, 0.88, palette.head[3]),
    stroke(4.9, 0, 1, palette.head[4]),
  ]
  return `<defs><path id="${id}" pathLength="${size}" d="${d}"/></defs>
<g class="year" visibility="${index === years.length - 1 ? 'visible' : 'hidden'}" ${style(start - 3)}>
${body.join('')}
<g class="snake" opacity="0" style="animation-delay:${delay(start)};--travel:-${size}px" fill="none" stroke-linecap="round">
${strokes.join('')}${head.join('')}</g></g>`
}

function aurora() {
  const colors = palette.aurora
  const stops = colors.slice(0, 4).map((color, i) => {
    const sequence = colors
      .slice(i)
      .concat(colors.slice(0, i + 1))
      .join(';')
    return `<stop offset="${i / 3}" stop-color="${color}"><animate attributeName="stop-color" values="${sequence}" dur="${light.seconds}s" begin="-1s" repeatCount="indefinite"/></stop>`
  })
  let windSeed = light.seed
  const [a, b, c, d, e, f] = Array.from({ length: 6 }, () => {
    windSeed = (Math.imul(windSeed, 1664525) + 1013904223) >>> 0
    return (2 * PI * windSeed) / 2 ** 32
  })

  function contour(v: number, t: number) {
    const drift = 0.8 * sin(t + a) + 0.32 * sin(2 * t + b) + 0.12 * cos(3 * t + c)
    const twist = 0.7 * cos(t + d) + 0.34 * sin(3 * t + e)
    const z = 2 * v - 1
    // Relative coordinates keep the animated path data compact.
    let previous = 0
    const samples = light.samples
    return (
      'm' +
      Array.from({ length: samples + 1 }, (_, k) => {
        const u = k / samples
        const flow = 7 * u + drift + 0.35 * sin(10 * u - t + f)
        const current =
          51 * sin(flow + 0.4) +
          21 * sin(2 * flow + twist) +
          18 * cos(13 * u + 2 * t + c) +
          11 * sin(22 * u - t + b)
        const wave = flow + z * 1.7 + 0.44 * cos(t + v * 5 + d)
        const curl =
          32 * sin(1.72 * wave + 2 * z + twist) + 17 * cos(2.6 * flow - 3 * z - sin(t + b))
        const fold = 56 * z + 45 * sin(wave + z) + curl
        const y = 218 + 0.63 * current + fold + 7 * sin(2 * wave + 9 * z + t)
        const next = Math.round((y * banner.height) / 440)
        const dy = next - previous
        previous = next
        const dx = k === 0 ? 0 : Math.round(u * banner.width) - Math.round(((k - 1) * banner.width) / samples)
        return dx + (dy < 0 ? '' : ' ') + dy
      }).join(' ')
    )
  }

  const { bands, intervals } = light
  const silk = Array.from({ length: bands }, (_, j) => {
    const v = (j + 0.5) / bands
    const paths = Array.from({ length: intervals + 1 }, (_, k) =>
      contour(v, (2 * PI * k) / intervals),
    )
    const opacity = (0.26 * sin(v * PI) ** 0.48).toFixed(3)
    const width = round(13 + 13 * (2 * v - 1) ** 2)
    return `<path d="${paths[0]}" opacity="${opacity}" stroke-width="${width}"><animate attributeName="d" dur="${light.seconds}s" values="${paths.join(';')}" repeatCount="indefinite"/></path>`
  })
  return `<defs>
<linearGradient id="silk" gradientUnits="userSpaceOnUse" x2="${banner.width}">${stops.join('')}</linearGradient>
<linearGradient id="edge"><stop stop-opacity="0"/><stop offset=".2" stop-color="${palette.mask}" stop-opacity=".88"/><stop offset=".5" stop-color="${palette.mask}" stop-opacity=".58"/><stop offset=".8" stop-color="${palette.mask}" stop-opacity=".88"/><stop offset="1" stop-opacity="0"/></linearGradient>
<linearGradient id="vertical" x2="0" y2="1"><stop stop-opacity="0"/><stop offset=".08"/><stop offset=".92"/><stop offset="1" stop-opacity="0"/></linearGradient>
<mask id="bounds" mask-type="alpha"><rect y="${banner.trimTop}" width="${banner.width}" height="${visibleHeight}" fill="url(#vertical)"/></mask>
<mask id="fade" mask-type="alpha"><rect width="${banner.width}" height="${banner.height}" fill="url(#edge)" mask="url(#bounds)"/></mask>
<filter id="soft" filterUnits="userSpaceOnUse" x="-22" y="-22" width="${banner.width + 44}" height="${banner.height + 44}"><feGaussianBlur stdDeviation="${light.blur}"/></filter>
<linearGradient id="trail"><stop stop-color="${palette.trail[0]}"/><stop offset=".5" stop-color="${palette.trail[1]}"/><stop offset="1" stop-color="${palette.trail[2]}"/></linearGradient>

</defs><g mask="url(#fade)"><g stroke="url(#silk)" filter="url(#soft)" fill="none">${silk.join('')}</g></g>`
}

const empty = Array.from({ length: weeks * days }, (_, i) => {
  const { x, y } = center({ week: Math.floor(i / days), day: i % days })
  return `<rect x="${round(x - cellSize / 2)}" y="${round(y - cellSize / 2)}"/>`
}).join('')

const transitions = years.length > 1 ? `
.year{animation:show ${cycle}s steps(1) infinite}
@keyframes show{0%{visibility:visible}${pct(period + 4)},100%{visibility:hidden}}
.column{animation:sweep ${cycle}s linear infinite}
@keyframes sweep{0%,${pct(period + 0.7)},100%{opacity:0}${pct(0.35)}{opacity:.9;transform:translateY(-5px)}${pct(0.7)},${pct(period)}{opacity:1;transform:translateY(0)}${pct(period + 0.35)}{opacity:.1;transform:translateY(-5px)}}
` : ''

const css = `
.map rect{width:${cellSize}px;height:${cellSize}px;rx:${cornerRadius}px}
.column rect[style]{transform-box:fill-box;transform-origin:center;animation:hit ${cycle}s linear var(--t) infinite}
.l1{--base:.27;opacity:.27}.l2{--base:.36;opacity:.36}.l3{--base:.46;opacity:.46}.l4{--base:.57;opacity:.57}
${transitions}
.snake{animation:snake ${cycle}s linear infinite}
@keyframes snake{0%{opacity:0;stroke-dashoffset:0}.18%,${pct(lap - 0.35)}{opacity:1}${pct(lap)},100%{opacity:0;stroke-dashoffset:var(--travel)}}
@keyframes hit{0%,${pct(rise + 0.53)},100%{transform:scale(1);opacity:var(--base,0)}${pct(rise)},${pct(rise + 0.06)}{opacity:1;transform:scale(${hitScale})}}
`

const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 ${banner.trimTop} ${banner.width} ${visibleHeight}" width="${banner.width}" height="${visibleHeight}">
<title>${login} contributions, ${years.join(', ')}</title>
<style>${css}</style>${aurora()}
<g transform="translate(37 116)"><g class="map">
<animateTransform attributeName="transform" type="translate" dur="${driftSeconds}s" repeatCount="indefinite" values="0 0;0 -6;0 0;0 6;0 0"/>
<g transform="translate(370 0)"><g><animateTransform attributeName="transform" type="skewY" values="0;1.4;0;-1.4;0" dur="${tiltSeconds}s" repeatCount="indefinite"/><g transform="translate(-370 0)">
<g opacity=".052" fill="${palette.empty}">${empty}</g>
${years.map(yearLayer).join('')}</g></g></g></g></g>
</svg>`
const assets = new URL('../assets/', import.meta.url)
writeFileSync(new URL('aurora.svg', assets), art)
writeFileSync(new URL('tools.svg', assets), tools())
