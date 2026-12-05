import { CATALOGUE_PAGE_SIZE, partnerView, removeEndingPoint } from '@museumwnf/viewer-core'
import { resultTile } from './catalogue.js'
import { useData } from './data.js'

// The partner pages: the groups of the partner list on `/partners`, the
// profile's view-model on `/partner/:id` and its items on
// `/partner/:id/items`. The pages are viewer-layout's standalone family's;
// what is declared here is only what is this website's: which partners are
// listed at all (legacy's INNER JOINs on a name translation and a country),
// legacy's grouping, and a partner's items, read from the items that point
// at it (the package models the relation that way round).

const { byRank, labelOf, md, mdInline, partners } = useData()

// The partner list (PartnerList.vue): the partners the package lists
// (`listed`), per country, the countries and the partners by the rank of
// their names in the page's language (`sort_key`), and beside each country's
// partners its associated partners.
export function partnerListGroups() {
  const byPartner = byRank('partners')
  const byCountry = byRank('countries')
  const groups = new Map()
  for (const partner of (partners.value ?? []).filter((p) => p.listed).sort((a, b) => byPartner(a.id, b.id))) {
    if (!groups.has(partner.country_id)) {
      groups.set(partner.country_id, { id: partner.country_id, label: labelOf('countries', partner.country_id), main: [], associated: [] })
    }
    groups.get(partner.country_id)[partner.level === 'associated_partner' ? 'associated' : 'main'].push(partner)
  }
  return [...groups.values()].sort((a, b) => byCountry(a.id, b.id))
}

// ── The partner page ────────────────────────────────────────────────────────
// viewer-layout's `StandalonePartnerPage` (PartnerDetail.vue) renders the
// partner's view-model; what is this website's is the pill to its items and
// the page of those items (PartnerItems.vue, legacy's pm_items.php).

// The partner's items of one kind, in the package's order (`sort_key`: by
// country, then working number), twenty a page in the Permanent Collection's
// tile.
export function partnerItemsSpec(partnerId, kind) {
  return {
    entity: 'items',
    keys: [],
    scope: (item) => item.partner_id === partnerId && item.type === kind,
    sort: (list) => [...list].sort((a, b) => (a.sort_key ?? 0) - (b.sort_key ?? 0)),
    pageSize: CATALOGUE_PAGE_SIZE,
    record: resultTile,
    summary: () => [],
    empty: 'sharinghistory.pcr.empty',
  }
}

// Where a partner's "View Objects"/"View Monuments" lands: the package's
// `items_kind` (its objects when it holds any, else its monuments).
export function partnerItemsKind(partner) {
  return partner?.items_kind ?? null
}
export function partnerObjectsLink(partner) {
  return { name: 'partner-items', params: { id: partner.id }, query: { type: partnerItemsKind(partner) ?? 'object' } }
}
export function partnerItemsLink(partner) {
  const kind = partnerItemsKind(partner)
  if (!kind) return null
  return {
    label: kind === 'monument' ? 'sharinghistory.pp.viewMonuments' : 'sharinghistory.pp.viewObjects',
    to: partnerObjectsLink(partner),
  }
}

// The profile's view-model, read as legacy's pm_partner.php printed it: the
// name, the city and the contact lines without their ending period.
const plain = (value) => (value ? removeEndingPoint(String(value)) : value)
export function partnerProfileView(partner, text) {
  const own = text ?? {}
  const view = partnerViewOf(partner, {
    ...own,
    ...Object.fromEntries(['name', 'city', 'address', 'phone', 'fax', 'email'].map((key) => [key, plain(own[key])])),
  })
  view.persons = view.persons.map((person) =>
    Object.fromEntries(Object.entries(person).map(([key, value]) => [key, typeof value === 'string' ? plain(value) : value])),
  )
  return view
}

// The partner's view-model, which `PartnerPanel` renders on the partner page
// and under an item's holder text: this website's country label, its
// renderers (the glossary-bound ones) and its two routes.
export function partnerViewOf(partner, text) {
  return partnerView(partner, text, {
    countryLabel: (id) => labelOf('countries', id),
    md,
    mdInline,
    route: (p) => ({ name: 'partner', params: { id: p.id } }),
    objectsRoute: partnerObjectsLink,
  })
}
