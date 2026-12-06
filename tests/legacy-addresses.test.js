import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import items from '@museumwnf/sharinghistory-data/items.json'
import partners from '@museumwnf/sharinghistory-data/partners.json'
import collections from '@museumwnf/sharinghistory-data/collections.json'
import timelineEvents from '@museumwnf/sharinghistory-data/timeline_events.json'
import config from '../src/dataset.config.js'
import { legacyIds } from '../src/legacyIds.js'
import { decodeParameter, legacyRoute, openOldAddress } from '../src/legacyAddresses.js'

// Old sharinghistory.museumwnf.org addresses (pass 8, R1/W6): each opens the
// page that replaces it, with the selection its query made.

const HOST = 'https://sharinghistory.museumwnf.org'
const route = (path) => legacyRoute(`${HOST}${path}`, legacyIds)
const b64 = (value) => encodeURIComponent(btoa(JSON.stringify(value)))

const router = createRouter({
  history: createMemoryHistory(),
  routes: config.extraViews.map((view) => ({ ...view, component: { render: () => null } })),
})
const nameOf = (path) => router.resolve(path).name

const item = legacyIds.items['o/de/1']
const monument = legacyIds.items['m/de/1']
const exhibition1 = legacyIds.exhibitions['1']
const [themeExhibition, theme1] = legacyIds.themes['1'].split('/')
const [, chapterTheme, chapter1] = legacyIds.chapters['1'].split('/')

describe('old addresses', () => {
  it('names records the package ships', () => {
    const ids = (rows) => new Set(rows.map((row) => row.id))
    const itemIds = ids(items)
    expect(Object.values(legacyIds.items).filter((id) => !itemIds.has(id))).toEqual([])
    const partnerIds = ids(partners)
    expect(Object.values(legacyIds.partners).filter((id) => !partnerIds.has(id))).toEqual([])
    const collectionIds = ids(collections)
    const nodes = [
      ...Object.values(legacyIds.exhibitions),
      ...Object.values(legacyIds.themes).flatMap((path) => path.split('/')),
      ...Object.values(legacyIds.chapters).flatMap((path) => path.split('/')),
      ...Object.values(legacyIds.profiles),
      ...Object.values(legacyIds.hb),
      ...Object.values(legacyIds.topics),
    ]
    expect(nodes.filter((id) => !collectionIds.has(id))).toEqual([])
    const eventIds = ids(timelineEvents)
    expect(Object.values(legacyIds.activities).filter((id) => !eventIds.has(id))).toEqual([])
  })

  it('opens the entrances', () => {
    expect(route('/')).toBe('/')
    expect(route('/index.php')).toBe('/')
    expect(route('/about.php?lang=fr')).toBe('/about?lang=fr')
    expect(route('/about_chronology_list.php')).toBe('/about/chronology')
    expect(route('/hcr_home.php')).toBe('/timeline')
    expect(route('/pc_entrance.php')).toBe('/permanent-collection')
    expect(route('/database.php')).toBe('/database')
    expect(route('/pm_partner_list.php')).toBe('/partners')
    expect(route('/historical_background.php')).toBe('/historical-background')
    expect(route('/exhibitions/AWE/index.php')).toBe('/exhibitions')
  })

  it('opens an item, its timeline and its bibliography', () => {
    expect(route('/database_item.php?id=object;AWE;de;1;fr')).toBe(`/item/${item}?lang=fr`)
    expect(route('/database_item.php?id=monument;AWE;de;1;en')).toBe(`/item/${monument}?lang=en`)
    expect(route('/hcr.php?id=object;AWE;de;1;en&')).toBe(`/item/${item}/timeline?lang=en`)
    expect(route(`/bibliography.php?itemid=${b64('object;AWE;de;1;en')}`)).toBe(`/bibliography?item=${item}`)
    expect(route('/database_item.php?id=object;AWE;zz;1;en')).toBeNull()
  })

  it('opens a partner and its items', () => {
    const partner = legacyIds.partners.at_01
    expect(route('/pm_partner.php?id=at_01')).toBe(`/partner/${partner}`)
    expect(route('/pm_items.php?id=at_01;at&shpro=AWE&ptype=M')).toBe(`/partner/${partner}/items?type=monument`)
    expect(route('/pm_items.php?id=at_01;at&shpro=AWE&ptype=O')).toBe(`/partner/${partner}/items?type=object`)
  })

  it('keeps the timeline selection', () => {
    expect(route('/hcr_result.php?startPeriod=Before+1800&endPeriod=1850&nccountry=pt&theme=2'))
      .toBe('/timeline/results?start=Before+1800&end=1850&country=prt&theme=pc')
    expect(route('/hcr_result.php?startPeriod=none&endPeriod=none&nccountry=All+Countries&theme=1'))
      .toBe(`/timeline/results?country=all&theme=${exhibition1}`)
    expect(route('/hcr_result.php?nccountry=de&theme=All+Themes')).toBe('/timeline/results?country=deu&theme=all')
    // No theme was legacy's political context.
    expect(route('/hcr_result.php?nccountry=de')).toBe('/timeline/results?country=deu&theme=pc')
    expect(route('/hcr_gallery.php?startPeriod=Before+1800&endPeriod=After+1930&nccountry=none&theme=1&pageT=N'))
      .toBe(`/timeline/gallery?start=Before+1800&end=After+1930&theme=${exhibition1}`)
    expect(route(`/bibliography.php?hcr_id=${b64('pt#2')}`)).toBe('/bibliography?country=prt&theme=pc')
  })

  it('keeps the Permanent Collection selection', () => {
    expect(route('/pclist_all.php?navtype=exh&begin=0&exhibition=1&shtheme=none&shsubtheme=none&nccountry=none&startPeriod=none&endPeriod=none'))
      .toBe(`/permanent-collection/results?exhibition=${exhibition1}`)
    expect(route(`/pclist_all.php?navtype=exh&exhibition=1&shtheme=1&shsubtheme=1&country=pt`))
      .toBe(`/permanent-collection/results?country=prt&exhibition=${exhibition1}&theme=${theme1}&chapter=${chapter1}`)
  })

  it('opens the historical background and the profiles', () => {
    const profile = legacyIds.profiles.pt
    expect(route('/hb_result.php?country=pt')).toBe(`/historical-profiles/${profile}`)
    expect(route('/hb_result.php?country=pt&page=3&pageT=N')).toBe(`/historical-profiles/${profile}?page=3`)
    expect(route(`/bibliography.php?hbid=${b64(2)}`)).toBe(`/bibliography?profile=${legacyIds.hb['2']}`)
    // No parameter: the whole bibliography (pass 10, R2).
    expect(route('/bibliography.php')).toBe('/bibliography')
    expect(route('/bibliography.php?lang=fr')).toBe('/bibliography?lang=fr')
    expect(route('/historical_background_pages.php?page=4')).toBe('/historical-background/perspective/4')
    expect(route('/historical_background_insight.php?mapcountry=pt')).toBe('/historical-background/insight?mapcountry=prt')
    expect(route('/about_hb_topics.php?tId=1')).toBe(`/historical-background/topic/${legacyIds.topics['1']}`)
    expect(route('/about_chronology_txt.php?id=352')).toBe(`/about/chronology/${legacyIds.activities['352']}`)
  })

  it('opens an exhibition page at the exhibition, which leads to its website', () => {
    expect(route('/exhibitions/AWE/exh_items.php?eId=1')).toBe(`/exhibitions/${exhibition1}`)
    expect(route('/exhibitions/AWE/exh_introduction.php?eId=1')).toBe(`/exhibitions/${exhibition1}/introduction`)
    expect(route('/exhibitions/AWE/theme_items.php?tId=1')).toBe(`/exhibitions/${themeExhibition}/theme/${theme1}`)
    expect(route('/exhibitions/AWE/subtheme_items.php?tId=2&sId=1'))
      .toBe(`/exhibitions/${themeExhibition}/theme/${chapterTheme}/chapter/${chapter1}`)
    expect(route(`/exhibitions/AWE/bibliography.php?theme=${b64('1')}&pageT=N`)).toBe(`/exhibitions/${exhibition1}/further-reading`)
    expect(route('/exhibition.php?tid=1&')).toBe(`/exhibitions/${themeExhibition}/theme/${theme1}`)
  })

  it('turns an old database search into the global search keys', () => {
    expect(route('/database_results.php?keyword1=vase&field1=name&keyword2=lisbon&field2=location&cond2=OR&keyword3=&field3=keyword&date_from=1800&date_to=1900&searchlanguage=fr'))
      .toBe('/database?q=vase&in=name&q2=lisbon&in2=location&op2=OR&since=1800&until=1900&searchlang=fr')
    expect(route('/database_results.php?keyword1=&keyword2=tile&field2=bogus')).toBe('/database?q=tile&in=keyword')
  })

  it('leaves what it does not know', () => {
    expect(route('/nothing.php')).toBeNull()
    expect(decodeParameter('%%%')).toBeNull()
  })

  it('opens only routes the site has', () => {
    const paths = [
      route('/database_item.php?id=object;AWE;de;1;en'),
      route('/hcr.php?id=object;AWE;de;1;en'),
      route('/pm_items.php?id=at_01;at&ptype=O'),
      route('/hcr_result.php?nccountry=de'),
      route('/hcr_gallery.php?nccountry=de'),
      route('/pclist_all.php?exhibition=1'),
      route('/hb_result.php?country=pt'),
      route('/historical_background_pages.php?page=2'),
      route('/historical_background_insight.php'),
      route('/about_hb_topics.php?tId=1'),
      route('/about_chronology_txt.php?id=352'),
      route(`/bibliography.php?hbid=${b64(2)}`),
      route('/database_results.php?keyword1=a&field1=name'),
      route('/exhibitions/AWE/exh_items.php?eId=1'),
      route('/exhibitions/AWE/exh_introduction.php?eId=1'),
      route('/exhibitions/AWE/theme_items.php?tId=1'),
      route('/exhibitions/AWE/subtheme_items.php?sId=1'),
      route('/sponsor_detail_local.php'),
    ]
    for (const path of paths) expect(nameOf(path), path).toBeTruthy()
  })
})

describe('openOldAddress', () => {
  const site = { legacyHost: 'sharinghistory.museumwnf.org', origin: 'https://museumwithnofrontiers.github.io/sharinghistory' }
  const fakeWindow = (pathname, search = '', hash = '') => {
    const win = { location: { pathname, search, hash }, history: { state: null, replaceState: (_s, _t, url) => { win.moved = url } } }
    return win
  }
  const ids = async () => legacyIds

  it('moves an old address onto its route before the router starts', async () => {
    const win = fakeWindow('/sharinghistory/database_item.php', '?id=object;AWE;de;1;en')
    expect(await openOldAddress(site, win, ids)).toBe(`/sharinghistory/#/item/${item}?lang=en`)
    expect(win.moved).toBe(`/sharinghistory/#/item/${item}?lang=en`)
  })

  it('sends an unknown address to the not-found page', async () => {
    const win = fakeWindow('/sharinghistory/nothing.php')
    expect(await openOldAddress(site, win, ids)).toBe('/sharinghistory/#/nothing.php')
  })

  it('does nothing on the home page, with a route, or without a legacy host', async () => {
    let loaded = false
    const spy = async () => { loaded = true; return legacyIds }
    expect(await openOldAddress(site, fakeWindow('/sharinghistory/'), spy)).toBeNull()
    expect(await openOldAddress(site, fakeWindow('/sharinghistory/about.php', '', '#/about'), spy)).toBeNull()
    expect(await openOldAddress({}, fakeWindow('/sharinghistory/about.php'), spy)).toBeNull()
    expect(loaded).toBe(false)
  })
})
