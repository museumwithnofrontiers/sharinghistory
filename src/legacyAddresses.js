// Legacy sharinghistory.museumwnf.org's addresses, from this site's own fixed
// list (src/legacyIds.js; inventory-app pass 8, R1/W6), not from viewer-core's
// shared table, which keeps no query string when it falls back and sends every
// exhibition page to the home page. Each legacy page opens the page that
// replaces it here, with the selection its query made: an item, a partner and
// its items, the timeline's and the Permanent Collection's selections, a
// historical profile and its pages, the bibliographies, a chronology event, a
// topic, and the database search (the global search's keys). An exhibition's
// pages (exhibitions/AWE/…) open the exhibition's address here, which leads on
// to its own website.

const ENTRANCES = {
  '/index.php': '/',
  '/about.php': '/about',
  '/about_team.php': '/about/team',
  '/about_chronology_list.php': '/about/chronology',
  '/sponsor_detail.php': '/sponsors',
  '/sponsor_detail_local.php': '/sponsors/local',
  '/pc_entrance.php': '/permanent-collection',
  '/database.php': '/database',
  '/hcr_home.php': '/timeline',
  '/pm_partner_list.php': '/partners',
  '/historical_background.php': '/historical-background',
  '/historical_background_readmore.php': '/historical-background/read-more',
  '/exhibitions/awe/index.php': '/exhibitions',
  '/exhibitions/awe/': '/exhibitions',
  '/exhibitions/awe': '/exhibitions',
}

// Legacy's period values are the site's own (composables/catalogue.js DECADES).
const PERIOD = /^(Before 1800|After 1930|1[89][0-9]0)$/
// The political context's timeline: legacy's exhibition 2, the site's 'pc'.
const POLITICAL_EXHIBITION = '2'
// The database search's fields, legacy's and the global search's alike.
const FIELDS = ['keyword', 'name', 'location', 'provenance', 'dynasty', 'patron', 'artist', 'material']

const lower = (value) => String(value ?? '').trim().toLowerCase()
const last = (path) => (path ? path.split('/').pop() : undefined)

/** A query string from the kept keys, in order; '' when none is kept. */
function queryString(pairs) {
  const params = new URLSearchParams()
  for (const [key, value] of pairs) {
    if (value !== undefined && value !== null && value !== '') params.append(key, String(value))
  }
  const text = params.toString()
  return text ? `?${text}` : ''
}

/** The display language legacy's address named, when it is one. */
function languageOf(...candidates) {
  for (const candidate of candidates) {
    const value = lower(candidate)
    if (/^[a-z]{2}$/.test(value)) return value
  }
  return undefined
}

/** Legacy's base64(JSON) bibliography parameters (MWNF-561): the scalar inside, or null. */
export function decodeParameter(value) {
  if (!value) return null
  try {
    const decoded = JSON.parse(atob(value.replace(/ /g, '+')))
    return typeof decoded === 'string' || typeof decoded === 'number' ? String(decoded) : null
  } catch {
    return null
  }
}

/** "object;AWE;de;1;en" → its item here and the language it named. */
function itemOf(id, ids) {
  const [type, , country, number, language] = String(id ?? '').split(';').map(lower)
  const kind = type === 'object' ? 'o' : type === 'monument' ? 'm' : null
  if (!kind) return {}
  return { item: ids.items[`${kind}/${country}/${number}`], language }
}

const countryOf = (value, ids) => {
  const code = lower(value)
  if (!code || code === 'none') return undefined
  if (code === 'all countries') return 'all'
  return ids.countries[code]
}

/** Legacy's timeline `theme`: an exhibition, the political context, all themes. */
function timelineThemeOf(value, ids) {
  const theme = lower(value ?? POLITICAL_EXHIBITION)
  if (theme === 'none' || theme === '') return undefined
  if (theme === POLITICAL_EXHIBITION) return 'pc'
  if (theme === 'all themes') return 'all'
  return ids.exhibitions[theme]
}

const periodOf = (value) => (PERIOD.test(String(value ?? '').trim()) ? String(value).trim() : undefined)

function timelineQuery(params, ids, language) {
  return queryString([
    ['start', periodOf(params.get('startPeriod'))],
    ['end', periodOf(params.get('endPeriod'))],
    ['country', countryOf(params.get('nccountry') ?? params.get('cid'), ids)],
    ['theme', timelineThemeOf(params.get('theme'), ids)],
    ['lang', language],
  ])
}

/** database_results.php's rows → the global search's keys. */
function databaseQuery(params, language) {
  const pairs = []
  let row = 0
  for (const n of [1, 2, 3, 4]) {
    const keyword = (params.get(`keyword${n}`) ?? '').trim()
    if (!keyword) continue
    row += 1
    if (row > 3) break
    const field = lower(params.get(`field${n}`))
    const suffix = row === 1 ? '' : String(row)
    pairs.push([`q${suffix}`, keyword], [`in${suffix}`, FIELDS.includes(field) ? field : 'keyword'])
    if (row > 1) pairs.push([`op${suffix}`, lower(params.get(`cond${n}`)) === 'or' ? 'OR' : 'AND'])
  }
  const year = (value) => (/^-?\d{1,4}$/.test(String(value ?? '').trim()) ? String(value).trim() : undefined)
  pairs.push(['since', year(params.get('date_from'))], ['until', year(params.get('date_to'))])
  pairs.push(['searchlang', languageOf(params.get('searchlanguage'))], ['lang', language])
  return queryString(pairs)
}

/** An exhibition page's address here: the exhibition, a theme or a chapter. */
function exhibitionRoute({ exhibition, theme, chapter }, ids, page) {
  if (chapter && ids.chapters[chapter]) {
    const [e, t, c] = ids.chapters[chapter].split('/')
    return `/exhibitions/${e}/theme/${t}/chapter/${c}`
  }
  if (theme && ids.themes[theme]) {
    const [e, t] = ids.themes[theme].split('/')
    return `/exhibitions/${e}/theme/${t}`
  }
  const id = ids.exhibitions[exhibition]
  if (!id) return null
  return page ? `/exhibitions/${id}/${page}` : `/exhibitions/${id}`
}

/** The route a legacy address (a URL on the legacy host) names, or null. */
export function legacyRoute(href, ids) {
  let url
  try {
    url = new URL(href)
  } catch {
    return null
  }
  const script = url.pathname.toLowerCase().replace(/\/{2,}/g, '/')
  const params = url.searchParams
  const get = (key) => params.get(key) ?? undefined
  const language = languageOf(get('lang'), get('lng'))
  const withLanguage = (path) => `${path}${queryString([['lang', language]])}`

  if (script === '/' ) return '/'
  if (ENTRANCES[script]) return withLanguage(ENTRANCES[script])

  switch (script) {
    case '/database_item.php':
    case '/hcr.php': {
      const { item, language: itemLanguage } = itemOf(get('id'), ids)
      if (!item) return null
      const lang = queryString([['lang', languageOf(get('lang'), itemLanguage)]])
      return script === '/hcr.php' ? `/item/${item}/timeline${lang}` : `/item/${item}${lang}`
    }
    case '/pm_partner.php':
    case '/pm_items.php': {
      const partner = ids.partners[lower(get('id')).split(';')[0]]
      if (!partner) return null
      if (script === '/pm_partner.php') return withLanguage(`/partner/${partner}`)
      const type = lower(get('ptype')) === 'm' ? 'monument' : 'object'
      return `/partner/${partner}/items${queryString([['type', type], ['lang', language]])}`
    }
    case '/hcr_result.php':
      return `/timeline/results${timelineQuery(params, ids, language)}`
    case '/hcr_gallery.php':
      return `/timeline/gallery${timelineQuery(params, ids, language)}`
    case '/pclist_all.php':
    case '/exhibitions/awe/pclist_all.php': {
      const theme = last(ids.themes[lower(get('shtheme'))])
      const chapter = last(ids.chapters[lower(get('shsubtheme'))])
      return `/permanent-collection/results${queryString([
        ['country', countryOf(get('country') ?? get('nccountry'), ids)],
        ['exhibition', ids.exhibitions[lower(get('exhibition'))]],
        ['theme', theme],
        ['chapter', chapter],
        ['start', periodOf(get('startPeriod'))],
        ['end', periodOf(get('endPeriod'))],
        ['lang', language],
      ])}`
    }
    case '/hb_result.php': {
      const profile = ids.profiles[lower(get('country'))]
      if (!profile) return withLanguage('/historical-profiles')
      const page = /^\d+$/.test(get('page') ?? '') && get('page') !== '1' ? get('page') : undefined
      return `/historical-profiles/${profile}${queryString([['page', page], ['lang', language]])}`
    }
    case '/historical_background_pages.php': {
      const page = /^\d+$/.test(get('page') ?? '') ? Number(get('page')) : 1
      return withLanguage(`/historical-background/perspective/${Math.max(1, page)}`)
    }
    case '/historical_background_insight.php':
      return `/historical-background/insight${queryString([['mapcountry', countryOf(get('mapcountry'), ids)], ['lang', language]])}`
    case '/about_hb_topics.php': {
      const topic = ids.topics[lower(get('tId') ?? get('tid'))]
      return topic ? withLanguage(`/historical-background/topic/${topic}`) : null
    }
    case '/about_chronology_txt.php': {
      const event = ids.activities[lower(get('id'))]
      return event ? withLanguage(`/about/chronology/${event}`) : null
    }
    case '/bibliography.php':
    case '/exhibitions/awe/bibliography.php': {
      if (params.has('hbid')) {
        const profile = ids.hb[lower(decodeParameter(get('hbid')))]
        return profile ? `/bibliography${queryString([['profile', profile], ['lang', language]])}` : null
      }
      if (params.has('itemid')) {
        const { item } = itemOf(decodeParameter(get('itemid')), ids)
        return item ? `/bibliography${queryString([['item', item], ['lang', language]])}` : null
      }
      if (params.has('hcr_id')) {
        const [country, theme] = String(decodeParameter(get('hcr_id')) ?? '').split('#')
        const pairs = [['country', countryOf(country, ids)], ['theme', timelineThemeOf(theme, ids)], ['lang', language]]
        return pairs[0][1] && pairs[1][1] ? `/bibliography${queryString(pairs)}` : null
      }
      if (params.has('theme')) {
        const route = exhibitionRoute({ exhibition: lower(decodeParameter(get('theme'))) }, ids, 'further-reading')
        return route ? withLanguage(route) : null
      }
      // No parameter: legacy's whole bibliography (pass 10, R2).
      return withLanguage('/bibliography')
    }
    case '/database_results.php':
      return `/database${databaseQuery(params, language)}`
    case '/exhibition.php': {
      const route = exhibitionRoute({ exhibition: lower(get('id')), theme: lower(get('tid')), chapter: lower(get('sid')) }, ids)
      return withLanguage(route ?? '/exhibitions')
    }
    case '/exhibitions/awe/exh_items.php':
    case '/exhibitions/awe/credits.php':
    case '/exhibitions/awe/exh_introduction.php':
    case '/exhibitions/awe/exh_introduction_print.php':
    case '/exhibitions/awe/exh_introduction_doc.php': {
      const page = script.includes('exh_introduction') ? 'introduction' : undefined
      const route = exhibitionRoute({ exhibition: lower(get('eId') ?? get('eid')) }, ids, page)
      return withLanguage(route ?? '/exhibitions')
    }
    case '/exhibitions/awe/theme_items.php':
    case '/exhibitions/awe/theme_items_print.php':
    case '/exhibitions/awe/theme_items_doc.php':
    case '/exhibitions/awe/subtheme_items.php':
    case '/exhibitions/awe/subtheme_items_print.php':
    case '/exhibitions/awe/subtheme_items_doc.php':
    case '/exhibitions/awe/see_also.php':
    case '/exhibitions/awe/further_read.php': {
      const theme = lower(get('tId') ?? get('tid'))
      const chapter = lower(get('sId') ?? get('sid'))
      const route = exhibitionRoute({ theme, chapter: script.includes('subtheme') || script.includes('see_also') || script.includes('further_read') ? chapter : undefined }, ids)
      return withLanguage(route ?? '/exhibitions')
    }
    default:
      return null
  }
}

/**
 * Once the legacy host points at this site, an old link reaches the build's
 * 404 page (vite.config.js `notFoundPage`), which is the site: before the
 * router starts, the address becomes `<base>#<route>`, read from the fixed
 * list (loaded only then: it is large). An address that names nothing goes
 * to the not-found page. Does nothing without `legacyHost`, on the site's
 * home, or when the address already has a route: viewer-core's own legacy
 * address step then finds the hash set and does nothing either. Resolves to
 * the address it moved to, or null.
 */
export async function openOldAddress(
  { legacyHost, origin } = {},
  win = typeof window === 'undefined' ? undefined : window,
  loadIds = () => import('./legacyIds.js').then((module) => module.legacyIds),
) {
  if (!legacyHost || !win?.location || !win.history?.replaceState) return null
  const { pathname, search, hash } = win.location
  if (hash && hash !== '#' && hash !== '#/') return null
  let base = '/'
  try {
    base = new URL(origin).pathname.replace(/\/?$/, '/')
  } catch {
    // No origin: the site is served at the root.
  }
  if (!pathname.startsWith(base)) return null
  const rest = `/${pathname.slice(base.length)}`
  if (rest === '/' || rest === '/index.html' || rest === '/404.html') return null
  let route = null
  try {
    route = legacyRoute(`https://${legacyHost}${rest}${search}`, await loadIds())
  } catch {
    // The list did not load: the address goes to the not-found page.
  }
  const target = `${base}#${route ?? rest}`
  win.history.replaceState(win.history.state, '', target)
  return target
}

// This site's own earlier Database results address (/database/results, before
// pass 8): legacy's form keys, which the global search names its own way.
const OLD_YEAR_ENDS = new Set(['0', '2100'])

/** The global search's query for this site's earlier `/database/results` query. */
export function databaseQueryFromOld(query = {}) {
  const value = (key) => {
    const raw = Array.isArray(query[key]) ? query[key][0] : query[key]
    return raw === undefined || raw === null ? '' : String(raw).trim()
  }
  const next = {}
  let row = 0
  for (const n of ['', '2', '3']) {
    const keyword = value(`q${n}`)
    if (!keyword) continue
    row += 1
    const suffix = row === 1 ? '' : String(row)
    next[`q${suffix}`] = keyword
    next[`in${suffix}`] = FIELDS.includes(value(`field${n}`)) || value(`field${n}`) === 'other' ? value(`field${n}`) : 'keyword'
    if (row > 1) next[`op${suffix}`] = value(`op${n}`).toUpperCase() === 'OR' ? 'OR' : 'AND'
  }
  if (value('from') && !OLD_YEAR_ENDS.has(value('from'))) next.since = value('from')
  if (value('to') && !OLD_YEAR_ENDS.has(value('to'))) next.until = value('to')
  if (value('searchlanguage')) next.searchlang = value('searchlanguage')
  if (value('lang')) next.lang = value('lang')
  return next
}
