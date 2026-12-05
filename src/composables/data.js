import { computed } from 'vue'
import { useCatalogue, useDataPackage } from '@museumwnf/viewer-core'
import { exhibitionsTree, minisiteAt } from './exhibitions.js'

// The website's records, read the one way every website reads them: through
// viewer-core's catalogue data layer, lazily. Each entity is a shared ref
// that stays `null` until a route declaring it in `meta.entities` brings its
// chunk in, so importing this module loads nothing, and a page pays only for
// what it reads. The entity refs and lookups, the labels, the routes, the
// result row, the translations and the Markdown pipeline are
// `useCatalogue`'s. What is this website's own: the timeline and collection
// entities it reads on top, the visible rule below, the hand-written
// exhibition list/theme lookup the catalogue facets and timeline pages still
// read, and the reverse item→exhibition lookup.

// Items legacy kept only to illustrate Historical Background / timeline
// pages are excluded from database search and Permanent Collection browsing,
// as on the legacy site: the package says which, as `searchable`.
// Declared once,
// as `visible.items`, so `items`/`catalogue.entity('items')` read it
// automatically. Exported too (as `itemVisible`, from `useData()`):
// viewer-core's own generic entity access — the keyword index,
// `useFeaturedRecord`, this site's own catalogue spec's `scope` — reads the
// raw entity by name and applies no site rule of its own, so each of those
// needs the rule directly, the way `catalogue.js`'s `inScope` re-exports it.
function itemVisible(item) {
  return item.searchable
}

// English is the base language of every catalogue in the platform: every
// list, label and fallback reads it. A record the visitor reads in another
// language is resolved on the sheet itself, by viewer-core's
// `useRecordLanguage`; which languages the site offers is decided once, in
// dataset.config.js, by viewer-core's `offeredLanguages` over this site's
// own declared list.
const defaultLang = 'en'

const catalogue = useCatalogue({
  eager: ['items', 'countries', 'partners', 'timeline_events', 'collections'],
  defaultLanguage: defaultLang,
  visible: {
    items: itemVisible,
  },
})
catalogue.loadEnglish()

const { tr } = catalogue

/**
 * A record's name in the page language (whole-record fallback to English, as
 * `tr`), or nothing: the site never shows a record's internal name.
 */
function labelOf(entity, id, { lang } = {}) {
  if (!id) return ''
  const name = tr(entity, id, typeof lang === 'string' ? lang : undefined)?.name
  return name ? catalogue.mdStrip(name) : ''
}

/**
 * A collection's title in the page language. A National Context page has no
 * title of its own: it is shown under its country's name.
 */
function collectionTitleOf(collection) {
  if (!collection) return ''
  const title = tr('collections', collection.id)?.title
  if (title) return title
  return collection.country_id ? labelOf('countries', collection.country_id) : ''
}

const timelines = catalogue.entity('timelines')
const timelineEvents = catalogue.entity('timeline_events')
const collections = catalogue.entity('collections')

// ── Exhibitions (the catalogue facets' and timeline pages' own lookup) ─────
//
// Imported as generic Collections, nested under a dedicated "Virtual
// Exhibitions" marker collection (purpose "exhibitions-root", a child of the
// Sharing History project collection, created by the importer's
// sh-exhibition-root-keying step, #1505). From that anchor: exhibitions are
// its children, themes are an exhibition's children, and — unlike the mwnf3
// datasets — a theme's children are SUBTHEMES ("Chapters" in the legacy UI),
// a full third narrative level with its own intro, quotation and item grid.
//
// Section anchors are the package's `manifest.sections` (pass 6);
// backward_compatibility is informational only and never load-bearing here.

// The data package is single-context (one SH project), so each `*-root`
// purpose occurs at most once.
// Each tree's root by the name the package gives it (`manifest.sections`).
const sections = useDataPackage().manifest.sections ?? {}

const collectionIndex = computed(() => new Map((collections.value ?? []).map((c) => [c.id, c])))
/** A node's `children` in the package's published exhibition tree, in their order. */
const childrenOf = (node) => (node?.children ?? []).map((id) => collectionIndex.value.get(id)).filter(Boolean)

// The exhibitions legacy listed, in their order: the package's tree.
const exhibitions = computed(() => childrenOf(collectionIndex.value.get(sections.exhibitions)))

// Country-specific "National Context" variants of an exhibition
// (purpose "national-context", type "collection") are attached under the
// exhibition collection but are NOT themes — they carry no English
// translations and legacy renders them through a separate country
// selector. Filtering on type "theme" keeps them out of the theme tree
// naturally (and they stay positively identifiable by purpose if National
// Context is ever rendered).

function exhibitionThemes(exhibitionId) {
  return childrenOf(collectionIndex.value.get(exhibitionId)).map((theme) => ({ ...theme, chapters: childrenOf(theme) }))
}

/**
 * A comparator of record ids by the rank of their names in the display
 * language (the package's `sort_key`, legacy's utf8_general_ci order).
 */
function byRank(entity) {
  const rank = (id) => tr(entity, id)?.sort_key ?? Number.MAX_SAFE_INTEGER
  return (a, b) => rank(a) - rank(b)
}

// ── Item cross-links: which exhibitions/themes/chapters feature a given
// item ─────────────────────────────────────────────────────────────────────
//
// No separate export is needed for this: collections.json already lists
// each collection's items[] (the exhibition pages' placements), so
// "which collections reference this item" is just a client-side reverse
// lookup over the same data.
//
// The package lists them on the item, as `on_display_in`: each exhibition
// and theme that places it by a confirmed relation, with the page on the
// exhibition's mini-site (`at`), the introduction or a theme's overview.
const titledInEnglish = (node) => !!tr('collections', node.id).title?.trim()

function exhibitionLinksForItem(record) {
  return (record?.on_display_in ?? []).map((link) => ({
    exhibitionId: link.exhibition_id,
    themeId: link.theme_id,
    at: link.at,
    label: collectionTitleOf(collectionIndex.value.get(link.exhibition_id) ?? { id: link.exhibition_id }),
  }))
}

/** Where a theme or a chapter is on its exhibition's mini-site (exhibitions.js `minisiteAt`). */
function minisitePlace(nodeId) {
  const node = exhibitionsTree.byId.value.get(nodeId)
  return node ? minisiteAt(node, titledInEnglish) : null
}

export function useData() {
  return {
    ...catalogue,
    labelOf,
    collectionTitleOf,
    timelines,
    timelineEvents,
    collections,
    defaultLang,
    itemVisible,
    exhibitions,
    exhibitionThemes,
    exhibitionLinksForItem,
    byRank,
    minisitePlace,
  }
}
