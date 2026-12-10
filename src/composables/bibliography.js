import { queryValue } from '@museumwnf/viewer-core'
import { useData } from './data.js'
import { ALL, POLITICAL } from './timeline.js'

// Legacy's bibliography page (bibliography.php, modules/bibliography.php):
// the bibliography of one record — an item, a historical profile — or of a
// country's timelines — one theme's, the political context's, or all of
// them — in each language legacy has it in. A query of one of three shapes:
// `item`, an item's id; `profile`, a historical profile's id; `country` with
// `theme`, as the timeline's own query (composables/timeline.js). No query:
// the whole bibliography, as legacy's page without a parameter.
//
// Each list is in the order legacy listed it, which is the package's own; a
// country's timelines together are the package's `timeline_bibliography`.

const { collections, countries, itemById, items, labelOf, timelines, translations, tr } = useData()

// The package keys every list by language code; the page shows the
// languages with at least one entry.
function byCode(lists) {
  return Object.fromEntries(
    Object.entries(lists ?? {})
      .map(([key, list]) => [key, Array.isArray(list) ? list.filter((entry) => typeof entry === 'string' && entry.trim()) : []])
      .filter(([, list]) => list.length),
  )
}

/** The country's timelines the query names. */
function timelinesOf({ country, theme }) {
  return (timelines.value ?? []).filter((row) => {
    if (row.country_id !== country) return false
    if (theme === ALL) return true
    if (theme === POLITICAL) return !row.collection_id
    return row.collection_id === theme
  })
}

function itemLists(id, languages) {
  // The item's own (`bibliography`), else the lists its texts carry alike.
  const own = itemById.value?.get(id)?.bibliography
  if (own) return byCode(own)
  for (const code of languages) {
    const lists = translations('items', code)?.[id]?.structured_bibliography
    if (lists) return byCode(lists)
  }
  return {}
}

/**
 * Legacy's whole bibliography (bibliography.php with no parameter: every
 * entry, by its text): every list the package carries — the items', the
 * historical profiles', the timelines' and the countries' — each entry once,
 * alphabetical, by language code.
 */
export function allBibliographies() {
  const merged = new Map()
  const add = (lists) => {
    for (const [code, list] of Object.entries(byCode(lists))) {
      const entries = merged.get(code) ?? new Set()
      list.forEach((entry) => entries.add(entry.trim()))
      merged.set(code, entries)
    }
  }
  for (const item of items.value ?? []) add(item.bibliography)
  for (const collection of collections.value ?? []) add(tr('collections', collection.id)?.extra?.bibliography)
  for (const row of timelines.value ?? []) add(row.extra?.bibliography)
  for (const country of countries.value ?? []) add(country.timeline_bibliography)
  return Object.fromEntries([...merged].map(([code, entries]) => [code, [...entries].sort((a, b) => a.localeCompare(b, code))]))
}

/** Whether a query names nothing: the whole bibliography. */
export const isWholeBibliography = (query) => !query.item && !query.profile && !query.country && !query.theme

/** The query's lists, by language code. */
export function bibliographyOf(query, itemLanguages = []) {
  if (isWholeBibliography(query)) return allBibliographies()
  if (query.item) return itemLists(query.item, itemLanguages)
  if (query.profile) return byCode(tr('collections', query.profile)?.extra?.bibliography)
  if (!query.country || query.country === ALL || !query.theme) return {}
  const rows = timelinesOf(query)
  if (query.theme !== ALL) return byCode(rows[0]?.extra?.bibliography)
  return byCode((countries.value ?? []).find((country) => country.id === query.country)?.timeline_bibliography)
}

/** Whether the query has a bibliography, as legacy's link to it asks. */
export function hasBibliography(query, itemLanguages) {
  return Object.keys(bibliographyOf(query, itemLanguages)).length > 0
}

/**
 * The line over the list: nothing for an item; "Historical Profiles |
 * country" for a profile; "theme | country" for timelines, the theme
 * "All Themes" when every theme is asked.
 */
export function bibliographyTitle(query, t) {
  if (query.profile) {
    const record = (collections.value ?? []).find((c) => c.id === query.profile)
    return `${t('sharinghistory.bib.profiles')} | ${record?.country_id ? labelOf('countries', record.country_id) : ''}`
  }
  if (!query.country) return ''
  const country = labelOf('countries', query.country)
  if (query.theme === ALL) return `${t('sharinghistory.tle.allThemes')} | ${country}`
  const exhibitionId = query.theme === POLITICAL ? timelinesOf(query)[0]?.exhibition_id : query.theme
  const exhibition = (collections.value ?? []).find((c) => c.id === exhibitionId)
  const theme = exhibition
    ? tr('collections', exhibition.id)?.title ?? ''
    : query.theme === POLITICAL ? t('sharinghistory.timeline.politicalContext') : ''
  return `${theme} | ${country}`
}

/**
 * The filters of the page that name a record, and the entities they name:
 * the address writes them by short id (ADR 009), the page reads them back
 * (BIBLIOGRAPHY_QUERY_REFS on the route, resolveQueryRef in the view).
 */
export const BIBLIOGRAPHY_QUERY_REFS = Object.freeze({ item: ['items'], profile: ['collections'] })

/** The page's address for a query; the language is the address's own, a record its short id (ADR 009). */
export function bibliographyLink(query) {
  return { name: 'bibliography', query: Object.fromEntries(Object.entries(query).map(([key, value]) => [key, queryValue(value)])) }
}
