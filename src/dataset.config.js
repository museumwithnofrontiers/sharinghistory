import { languageLabels, mwnfLinks, offeredLanguages, sectionMeta, useDataPackage } from '@museumwnf/viewer-core'
import { DATABASE_QUERY_REFS, mwnfSocialLinks } from '@museumwnf/viewer-layout'
import SiteShell from './SiteShell.vue'
import { OFFERED_LANGUAGES } from './languages.js'
import { exhibitionTiles, historicalProfileLinks } from './composables/menu.js'
import { databaseQueryFromOld } from './legacyAddresses.js'
import { BIBLIOGRAPHY_QUERY_REFS } from './composables/bibliography.js'

// The chrome is legacy's own pictures, kept in this repository under
// theme/assets/ (decision D7; theme/assets/SOURCES.json names where each one
// was taken from), handed to the layout as one map that Vite builds and
// fingerprints. The config below names a file by its path under theme/assets/.
const chrome = import.meta.glob('../theme/assets/**/*.{jpg,jpeg,png,gif,svg}', {
  eager: true, query: '?url', import: 'default',
})

// The whole declaration of this website. Before it mounts, the website reads
// nothing from its package but the manifest: the languages it offers, their
// labels and its name come from `manifest.site`, and every record is loaded
// by the route that reads it.

const { manifest } = useDataPackage()

// What this site chooses to offer (languages.js), kept where the package
// declares the language for the site AND the item translations actually carry
// it. A record may carry more than the site offers — the item sheet's own
// switcher reads those, without touching the site language.
const languages = offeredLanguages({ declared: OFFERED_LANGUAGES })

// Every route says which section it belongs to, and the shell reads that
// (viewer-core's `useSection`) for the active menu entry rather than
// deriving it from the path. Every page loads the collections and the
// countries: the menu's Historical Profiles drop-down names each country
// with a profile, on every page, as legacy's did.
const meta = sectionMeta(['collections', 'countries'])

// ADR 009: the records a route names (`<slug>-<short id>` in the address; the
// router hands the view the full UUID), and the entity each is found in. A
// collection is named by its title.
const ITEM_REF = { id: 'items' }
const PARTNER_REF = { id: 'partners' }
const COLLECTION = { entity: 'collections', name: 'title' }
const EXHIBITION_REFS = { exhibitionId: COLLECTION, themeId: COLLECTION, chapterId: COLLECTION }

// An address ADR 009 renamed: shared and bookmarked, it redirects, with its
// parameters and query.
const renamed = (path, name) => ({ path, redirect: (to) => ({ name, params: to.params, query: to.query, hash: to.hash }) })

export default {
  // The dataset package this website renders. Must match the alias in
  // vite.config.js and the dependency in package.json.
  datasetPackage: '@museumwnf/sharinghistory-data',

  siteName: manifest.site?.names?.en ?? 'Sharing History',

  // The absolute origin this build is deployed at (base path included, no
  // trailing slash) — the GitHub Pages address until the domain is decided,
  // matching the base path vite.config.js's BASE_PATH sets. Read by
  // sourceUrl() for the sheet's citation permalink; changes with the domain.
  // `legacyHost`: the legacy host this site replaces. Once it points here, an
  // old address (/about.php, /hcr_home.php …) reaches the build's 404 page,
  // the site itself, which opens the page it names (viewer-core's legacy
  // address table, as Publications does).
  site: { origin: 'https://museumwithnofrontiers.github.io/sharinghistory', legacyHost: new URL('https://sharinghistory.museumwnf.org').host },

  // Every page is a website-specific view (below) reimplementing the legacy
  // site's own pages. The generic entity list/detail pages viewer-core can
  // auto-generate are switched off: they publish the data package's shape
  // rather than the site's, and the two disagree — an exhibition is a
  // Collection here, and the legacy site never had a "collections" index.
  features: {
    entities: [],
    // "Add to My Collection" under the item sheet's pictures (inventory-app #2427).
    myCollection: true,
  },

  languages,

  // viewer-layout's standalone family shell, around this website's own
  // cooperation band and footer (src/SiteShell.vue): legacy Sharing
  // History's chrome (shTemplates/, includes/header_bottom.php), read from
  // `standalone` below. Every text is an entry of locales/, extracted from
  // legacy by inventory-app's `scripts/site-i18n` (`extract:standalone`).
  shell: SiteShell,

  chrome,

  standalone: {
    // The logo links to the MWNF portal, as legacy's did.
    logo: {
      src: 'logos/logo_sh_en.png',
      alt: 'sharinghistory.identity.pageTitle',
      href: mwnfLinks.portal,
      print: 'logos/logo_print.gif',
    },
    heading: 'sharinghistory.identity.heading',
    subheading: 'sharinghistory.identity.subheading',
    headerLinks: [
      { label: 'sharinghistory.nav.portal', href: mwnfLinks.portal },
      { label: 'sharinghistory.nav.home', to: { name: 'home' }, on: 'inner' },
    ],
    // The home page's picture with its two lines over it (bannerText.php);
    // every other page's band.
    banner: {
      home: 'banners/banner.jpg',
      inner: 'banners/banner_inside.jpg',
      homeTitle: 'sharinghistory.identity.heading',
      homeText: 'sharinghistory.identity.subheading',
    },
    // The Virtual Exhibitions' landing page has no band: its own picture
    // stands under the menu (views/ExhibitionsEntrance.vue).
    areas: { exhibitions: { banner: { inner: '' } } },
    // libs/config.inc.php offers English only: no switcher.
    languages: false,
    // The footer's copyright entry (includes/footer.php); the year follows.
    copyright: 'sharinghistory.footer.copyright',
    // The home page: the exhibitions, each over its own picture, under
    // legacy's caption (shTemplates/exhibitionListImg.php).
    home: {
      tiles: { caption: 'sharinghistory.home.exhibitionsCaption', items: exhibitionTiles },
    },
  },

  // The menu, in legacy's order (shTemplates/menuSH.php), with its two
  // drop-downs: About (The Project, Historical Background) and Historical
  // Profiles (each country with a profile). My Collection leaves for the
  // portal, as legacy's did. It sits under the home page's picture, and
  // above every other page's band.
  navigation: {
    languages: languageLabels(languages),
    links: [
      {
        section: 'about',
        label: 'sharinghistory.nav.introduction',
        to: { name: 'about' },
        children: [
          { label: 'sharinghistory.nav.aboutProject', to: { name: 'about' } },
          { label: 'sharinghistory.nav.historicalBackground', to: { name: 'historical-background' } },
        ],
      },
      { section: 'exhibitions', label: 'sharinghistory.nav.exhibitions', to: { name: 'exhibitions' } },
      { section: 'permanent-collection', label: 'sharinghistory.nav.permanentCollection', to: { name: 'permanent-collection' } },
      { section: 'database', label: 'sharinghistory.nav.database', to: { name: 'database' } },
      { section: 'timeline', label: 'sharinghistory.nav.timeline', to: { name: 'timeline' } },
      { section: 'historical-profiles', label: 'sharinghistory.nav.historicalProfiles', to: { name: 'historical-profiles' }, children: historicalProfileLinks },
      { section: 'partners', label: 'sharinghistory.nav.partners', to: { name: 'partners' } },
      { label: 'sharinghistory.nav.myCollection', href: mwnfLinks.myCollection, external: true },
    ],
    // Legacy's red menu bar sits under the header on every page, the home
    // page's picture included (index.php: `links`, then `banner`).
    placement: 'before-banner',
    // Legacy's footer icons: YouTube, X, Facebook, Instagram, Weibo, LinkedIn.
    socialLinks: mwnfSocialLinks,
    // The footer (includes/footer.php), in its order, each in the same
    // window, as legacy's.
    footerLinks: [
      { label: 'sharinghistory.footer.aboutMwnf', href: mwnfLinks.about },
      { label: 'sharinghistory.footer.contact', href: mwnfLinks.contact },
      { label: 'sharinghistory.footer.legalNotice', href: mwnfLinks.legalNotice },
      { label: 'sharinghistory.footer.credits', href: mwnfLinks.credits },
      { label: 'sharinghistory.footer.languagePolicy', href: 'https://www.museumwnf.org/about/language-policy' },
      { label: 'sharinghistory.footer.cookies', href: mwnfLinks.cookies },
    ],
    // The title on each section's band (each page's <h2><span>).
    sectionTitles: {
      about: 'sharinghistory.about.bannerTitle',
      sponsors: 'sharinghistory.sponsors.bannerTitle',
      'permanent-collection': 'sharinghistory.section.permanentCollection',
      database: 'sharinghistory.section.database',
      timeline: 'sharinghistory.nav.timeline',
      partners: 'sharinghistory.section.partners',
      'historical-background': 'sharinghistory.nav.historicalBackground',
      'historical-profiles': 'sharinghistory.section.historicalBackground',
      bibliography: 'sharinghistory.bib.title',
    },
    // The footer is legacy's own (SiteFooter.vue, in the shell's footer slot).
  },

  // The route map: every route named, kebab-case sections, and the page and
  // every filter in the query. Each route declares the entities its view
  // reads, so the router loads them before the view is created and no page
  // renders against records that are not there yet.
  //
  // The 'home' name replaces viewer-core's generic home route. Exhibitions are
  // three levels deep here — exhibition → theme → chapter — which is what
  // separates this site from Islamic Art and Baroque Art, and each level is
  // its own page in legacy.
  extraViews: [
    {
      path: '/',
      name: 'home',
      component: () => import('@museumwnf/viewer-layout/standalone').then((family) => family.StandaloneHome),
      meta: meta('home'),
    },
    {
      // Legacy's about.php, about_team.php and the Chronology
      // (about_chronology_list.php, about_chronology_txt.php): inventory
      // data, the timeline of the project's root collection (Pascal,
      // 2026-10-20; composables/chronology.js).
      path: '/about',
      name: 'about',
      component: () => import('./views/AboutProject.vue'),
      meta: meta('about', 'items'),
    },
    {
      path: '/about/team',
      name: 'about-team',
      component: () => import('./views/AboutTeam.vue'),
      meta: meta('about'),
    },
    {
      path: '/about/chronology',
      name: 'about-chronology',
      component: () => import('./views/AboutChronology.vue'),
      meta: meta('about', 'timelines', 'timeline_events', 'collections'),
    },
    {
      path: '/about/chronology/:id',
      name: 'about-chronology-event',
      component: () => import('./views/AboutChronologyEvent.vue'),
      props: (route) => ({ id: decodeURIComponent(route.params.id) }),
      meta: { ...meta('about', 'timelines', 'timeline_events', 'collections'), refs: { id: 'timeline_events' } },
    },
    {
      // Legacy's sponsor_detail.php and sponsor_detail_local.php, reached
      // from the cooperation band's "Other sponsors".
      path: '/sponsors',
      name: 'sponsors',
      component: () => import('./views/SponsorsPage.vue'),
      props: { kind: 'international' },
      meta: meta('sponsors', 'partners'),
    },
    {
      path: '/sponsors/local',
      name: 'sponsors-local',
      component: () => import('./views/SponsorsPage.vue'),
      props: { kind: 'local' },
      meta: meta('sponsors', 'partners', 'countries'),
    },
    {
      path: '/permanent-collection',
      name: 'permanent-collection',
      component: () => import('./views/PermanentCollectionSearch.vue'),
      meta: meta('permanent-collection', 'items', 'countries', 'partners', 'collections'),
    },
    {
      path: '/permanent-collection/results',
      name: 'permanent-collection-results',
      component: () => import('./views/PermanentCollectionResults.vue'),
      // Legacy titled the results' band "Collections", the entrance's
      // "Permanent Collection".
      meta: { ...meta('permanent-collection', 'items', 'countries', 'partners', 'collections'), bannerTitle: 'sharinghistory.pcr.title' },
    },
    {
      // The global database search (inventory-app ADR 005 point 12, pass 8
      // W19): the form and its results on one page, this site's items by
      // default, every MWNF site's with "Search Overall MWNF Database". The
      // site's 453 Historical Background and Timeline-only items are searched
      // too (the user, 2026-12-06), though legacy's database_results.php
      // left them out.
      path: '/database',
      name: 'database',
      component: () => import('@museumwnf/viewer-layout/standalone').then((family) => family.StandaloneGlobalDatabaseSearch),
      props: { scope: { site: 'sharinghistory' } },
      // Its index filters on the full UUIDs.
      meta: { ...meta('database'), queryRefs: DATABASE_QUERY_REFS },
    },
    {
      // The results page this site had before: its address now opens the
      // same search on the page above.
      path: '/database/results',
      name: 'database-results',
      redirect: (to) => ({ name: 'database', query: databaseQueryFromOld(to.query) }),
      meta: meta('database'),
    },
    {
      path: '/timeline',
      name: 'timeline',
      component: () => import('./views/TimelineEntrance.vue'),
      meta: meta('timeline', 'timelines', 'timeline_events', 'countries', 'collections'),
    },
    {
      path: '/timeline/results',
      name: 'timeline-results',
      component: () => import('./views/TimelineResults.vue'),
      meta: meta('timeline', 'timelines', 'timeline_events', 'countries', 'collections', 'items'),
    },
    {
      // Decision D1: the legacy hcr_gallery.php gallery of Permanent
      // Collection objects for one country and period, reached from the
      // timeline results' "See gallery" cross-link.
      path: '/timeline/gallery',
      name: 'timeline-gallery',
      component: () => import('./views/TimelineGallery.vue'),
      meta: meta('timeline', 'items', 'countries', 'timelines', 'collections'),
    },
    {
      path: '/partners',
      name: 'partners',
      component: () => import('./views/PartnerList.vue'),
      meta: meta('partners', 'partners', 'countries'),
    },
    {
      // Legacy had one partner page; the list was once a second one here.
      path: '/partners/results',
      name: 'partners-results',
      redirect: (to) => ({ name: 'partners', query: to.query }),
      meta: meta('partners'),
    },
    {
      path: '/partner/:id',
      name: 'partner',
      component: () => import('./views/PartnerDetail.vue'),
      props: (route) => ({ id: decodeURIComponent(route.params.id) }),
      meta: { ...meta('partners', 'partners', 'items', 'countries'), refs: PARTNER_REF },
    },
    {
      // Legacy's pm_items.php: the partner's objects (`?type=object`) or
      // monuments (`?type=monument`).
      path: '/partner/:id/items',
      name: 'partner-items',
      component: () => import('./views/PartnerItems.vue'),
      props: (route) => ({ id: decodeURIComponent(route.params.id), type: route.query.type }),
      meta: { ...meta('partners', 'partners', 'items', 'countries'), refs: PARTNER_REF },
    },
    {
      path: '/exhibitions',
      name: 'exhibitions',
      component: () => import('./views/ExhibitionsEntrance.vue'),
      meta: meta('exhibitions', 'collections'),
    },
    // Each exhibition is a website of its own now (the package names its address, each node's `url`): the
    // addresses this site gave its pages lead there.
    {
      path: '/exhibition/:exhibitionId',
      name: 'exhibition',
      component: () => import('./views/ExhibitionMoved.vue'),
      props: true,
      meta: { ...meta('exhibitions', 'collections'), refs: EXHIBITION_REFS },
    },
    {
      path: '/exhibition/:exhibitionId/introduction',
      name: 'exhibition-introduction',
      component: () => import('./views/ExhibitionMoved.vue'),
      props: (route) => ({ exhibitionId: route.params.exhibitionId, page: 'introduction' }),
      meta: { ...meta('exhibitions', 'collections'), refs: EXHIBITION_REFS },
    },
    {
      path: '/exhibition/:exhibitionId/further-reading',
      name: 'exhibition-further-reading',
      component: () => import('./views/ExhibitionMoved.vue'),
      props: (route) => ({ exhibitionId: route.params.exhibitionId, page: 'further-reading' }),
      meta: { ...meta('exhibitions', 'collections'), refs: EXHIBITION_REFS },
    },
    {
      path: '/exhibition/:exhibitionId/theme/:themeId',
      name: 'exhibition-theme',
      component: () => import('./views/ExhibitionMoved.vue'),
      props: true,
      meta: { ...meta('exhibitions', 'collections'), refs: EXHIBITION_REFS },
    },
    {
      path: '/exhibition/:exhibitionId/theme/:themeId/chapter/:chapterId',
      name: 'exhibition-chapter',
      component: () => import('./views/ExhibitionMoved.vue'),
      props: true,
      meta: { ...meta('exhibitions', 'collections'), refs: EXHIBITION_REFS },
    },
    {
      path: '/historical-background',
      name: 'historical-background',
      component: () => import('./views/HistoricalBackground.vue'),
      meta: meta('historical-background', 'collections', 'countries'),
    },
    {
      // Legacy's historical_background_pages.php?page=N: one perspective.
      path: '/historical-background/perspective/:page',
      name: 'historical-background-page',
      component: () => import('./views/HistoricalBackgroundPage.vue'),
      props: (route) => ({ page: Number(route.params.page) || 1 }),
      meta: meta('historical-background', 'collections', 'countries', 'timelines'),
    },
    {
      // Legacy's historical_background_insight.php (`?mapcountry=` its maps).
      path: '/historical-background/insight',
      name: 'historical-background-insight',
      component: () => import('./views/HistoricalBackgroundInsight.vue'),
      meta: meta('historical-background', 'collections', 'countries', 'timelines'),
    },
    {
      // Legacy's historical_background_readmore.php.
      path: '/historical-background/read-more',
      name: 'historical-background-read-more',
      component: () => import('./views/HistoricalBackgroundReadMore.vue'),
      meta: meta('historical-background', 'collections'),
    },
    {
      // Legacy's about_hb_topics.php: a topic in a window of its own (bare).
      path: '/historical-background/topic/:id',
      name: 'historical-background-topic',
      component: () => import('./views/HistoricalBackgroundTopic.vue'),
      props: (route) => ({ id: decodeURIComponent(route.params.id) }),
      meta: { ...meta('historical-background', 'collections'), bare: true, refs: { id: COLLECTION } },
    },
    {
      path: '/historical-profiles',
      name: 'historical-profiles',
      component: () => import('./views/HistoricalProfiles.vue'),
      meta: meta('historical-profiles', 'collections', 'countries'),
    },
    {
      // `:pageId` optional: a bare record address (and a bookmarked
      // `?page=N` one, legacy's own query pagination) resolves onto the
      // record's first page's own explicit address —
      // HistoricalBackgroundCountry.vue does that canonicalisation, once,
      // rather than the route itself, which cannot read the collection tree
      // to know which page is first.
      path: '/historical-profile/:recordId/:pageId?',
      name: 'historical-profile',
      component: () => import('./views/HistoricalBackgroundCountry.vue'),
      props: (route) => ({
        recordId: decodeURIComponent(route.params.recordId),
        pageId: route.params.pageId ? decodeURIComponent(route.params.pageId) : null,
      }),
      meta: { ...meta('historical-profiles', 'collections', 'items', 'countries'), refs: { recordId: COLLECTION, pageId: COLLECTION } },
    },
    {
      path: '/item/:id',
      name: 'item',
      component: () => import('./views/ItemDetail.vue'),
      props: (route) => ({ id: decodeURIComponent(route.params.id) }),
      // Reached from the permanent collection, the timeline and exhibitions as
      // well as the database, but the nav's own generic search over items is
      // Database, so a record opened from any of those still highlights it.
      // Its country's events decide "Timeline for this item".
      meta: { ...meta('database', 'items', 'partners', 'countries', 'collections', 'timeline_events'), refs: ITEM_REF },
    },
    {
      // Legacy's hcr.php: the item's timeline, in a window of its own (bare),
      // as legacy's window was.
      path: '/item/:id/timeline',
      name: 'item-timeline',
      component: () => import('./views/ItemTimeline.vue'),
      props: (route) => ({ id: decodeURIComponent(route.params.id) }),
      meta: { ...meta('timeline', 'items', 'timeline_events', 'countries'), bare: true, refs: ITEM_REF },
    },
    {
      // Legacy's bibliography.php: an item's, a historical profile's or a
      // country's timelines' bibliography, by the query
      // (composables/bibliography.js).
      path: '/bibliography',
      name: 'bibliography',
      component: () => import('./views/Bibliography.vue'),
      meta: { ...meta('bibliography', 'items', 'collections', 'timelines', 'countries', 'languages'), queryRefs: BIBLIOGRAPHY_QUERY_REFS },
    },
    // 3.x's addresses.
    renamed('/exhibitions/:exhibitionId', 'exhibition'),
    renamed('/exhibitions/:exhibitionId/introduction', 'exhibition-introduction'),
    renamed('/exhibitions/:exhibitionId/further-reading', 'exhibition-further-reading'),
    renamed('/exhibitions/:exhibitionId/theme/:themeId', 'exhibition-theme'),
    renamed('/exhibitions/:exhibitionId/theme/:themeId/chapter/:chapterId', 'exhibition-chapter'),
    renamed('/historical-profiles/:recordId/:pageId?', 'historical-profile'),
  ],

  // Country profiles were published under /historical-background/:id before
  // the profiles got a section of their own. Those addresses are already
  // handed out, so each one still resolves — onto the canonical route.
  legacyRoutes: [
    {
      path: '/historical-background/:recordId',
      resolve: (params) => ({
        name: 'historical-profile',
        params: { recordId: params.recordId },
      }),
    },
  ],
}
