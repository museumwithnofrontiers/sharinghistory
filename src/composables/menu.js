import { useI18n } from '@museumwnf/viewer-core'
import { exhibitionList, minisiteHref } from './exhibitions.js'
import { historicalProfileCountries, historicalProfileNodeRoute, historicalProfilesTree } from './history.js'
import { useData } from './data.js'
import exhibitionPictures from '../exhibitionPictures.json'

// The two parts of legacy's chrome that are drawn from the data rather than
// written into the page: the Historical Profiles drop-down, one country per
// profile (shTemplates/menuSH.php, `$hbcountries`), and the home page's
// exhibitions, each over its own picture (shTemplates/exhibitionListImg.php).
// Both read what the data package carries, with the names in it; nothing
// here is text of the site's own.

/** The menu's Historical Profiles drop-down: each country with a profile, by name. */
export function historicalProfileLinks() {
  const { byRank, labelOf } = useData()
  const byName = byRank('countries')
  return [...historicalProfileCountries.value]
    .sort((a, b) => byName(a.country_id, b.country_id))
    .map((record) => ({ record, name: labelOf('countries', record.country_id) }))
    .map(({ record, name }) => ({
      text: name,
      to: historicalProfileNodeRoute(historicalProfilesTree.children(record.id)[0] ?? record),
    }))
}

// Each exhibition's picture is the site's own, by its collection id
// (src/exhibitionPictures.json).

/**
 * The home page's tiles: every exhibition, its title from the package, over
 * legacy's picture, leading to the exhibition's own website (its mini-site),
 * by title as legacy listed them (the package's rank). Until the titles have loaded a tile shows
 * no name, never the record's internal one (`sh_exhibition_1`).
 */
// The page language, taken the first time the home page draws the tiles: the
// list is recomputed later outside any component, where useI18n() has no app.
let locale = null

export function exhibitionTiles() {
  const { byRank, tr } = useData()
  locale ??= useI18n().locale
  const byTitle = byRank('collections')
  return [...exhibitionList.value]
    .sort((a, b) => byTitle(a.id, b.id))
    .map((exhibition) => ({
      image: exhibitionPictures[exhibition.id]?.home,
      text: tr('collections', exhibition.id)?.title ?? '',
      href: minisiteHref(exhibition.id, locale.value) ?? undefined,
    }))
}
