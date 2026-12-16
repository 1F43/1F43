// Fetch and validate public contribution calendars, or reuse the saved snapshot offline.

import { readFileSync, writeFileSync } from 'node:fs'

export const login = '1F43'
const historyYears = 3 // Includes the current year.
const timeoutMs = 20_000
const file = new URL('../data/calendar.json', import.meta.url)
type Calendar = { year: number; total: number; levels: string }

function validate({ year, total, levels }: Calendar) {
  const days = new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(total) ||
    total < 0 ||
    levels.length !== days ||
    /[^0-4]/.test(levels) ||
    (total === 0 && /[1-4]/.test(levels)) ||
    (total > 0 && !/[1-4]/.test(levels))
  ) {
    throw new Error('Invalid contribution calendar for ' + year)
  }
}

async function download(year: number): Promise<Calendar> {
  const url = new URL('https://github.com/users/' + login + '/contributions')
  url.searchParams.set('from', year + '-01-01')
  url.searchParams.set('to', year + '-12-31')
  const response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), redirect: 'error' })
  if (!response.ok) throw new Error('GitHub returned ' + response.status + ' for ' + year)
  const html = await response.text()
  const total = Number(
    html
      .match(/id="js-contribution-activity-description"[^>]*>\s*([\d,]+)/)?.[1]
      .replaceAll(',', ''),
  )
  const counts = new Map<string, number>()
  for (const [, id, text] of html.matchAll(
    /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /gi,
  )) {
    counts.set(id, text.toLowerCase() === 'no' ? 0 : Number(text.replaceAll(',', '')))
  }
  // GitHub lists weekdays together. Sort by date before assigning grid coordinates.
  const days = new Map<string, string>()
  let sum = 0
  for (const [tag] of html.matchAll(/<td\b[^>]*data-date="[^"]+"[^>]*>/g)) {
    const date = tag.match(/data-date="([^"]+)"/)?.[1]
    const level = tag.match(/data-level="([0-4])"/)?.[1]
    const id = tag.match(/\sid="([^"]+)"/)?.[1]
    const count = counts.get(id ?? '')
    if (
      !date ||
      !date.startsWith(year + '-') ||
      !level ||
      count === undefined ||
      (count === 0) !== (level === '0') ||
      days.has(date)
    ) {
      throw new Error('Unexpected GitHub data on ' + date)
    }
    days.set(date, level)
    sum += count
  }
  const levels = [...days.keys()]
    .sort()
    .map((date, index) => {
      const expected = new Date(Date.UTC(year, 0, index + 1)).toISOString().slice(0, 10)
      if (date !== expected) throw new Error('Missing day ' + expected)
      return days.get(date)
    })
    .join('')
  const calendar = { year, total, levels }
  validate(calendar)
  if (sum !== total) throw new Error('Contribution total mismatch for ' + year)
  return calendar
}

export async function calendars(refresh: boolean): Promise<Calendar[]> {
  if (!Number.isSafeInteger(historyYears) || historyYears < 1) {
    throw new Error('historyYears must be a positive integer')
  }
  if (refresh) {
    const year = new Date().getUTCFullYear()
    const first = year - historyYears + 1
    const years = await Promise.all(Array.from({ length: historyYears }, (_, i) => download(first + i)))
    // Only replace the local snapshot after all calendars pass validation.
    writeFileSync(file, JSON.stringify({ login, years }, null, 2) + '\n')
    return years
  }
  const snapshot = JSON.parse(readFileSync(file, 'utf8'))
  if (snapshot.login !== login || snapshot.years.length < historyYears) {
    throw new Error('Run with --refresh to fetch ' + historyYears + ' years for ' + login)
  }
  const years: Calendar[] = snapshot.years.slice(-historyYears)
  years.forEach(validate)
  return years
}
