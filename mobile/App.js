import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  AppState,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  API_BASE_URL,
  apiGet,
  apiTrackAdEvent,
  fetchLecceWeather,
  resolveMediaUrl,
} from './src/api';
import {
  EVENT_CATEGORIES,
  categoryLabelOf,
  entryMatchesCategory,
  matchesEventCategory,
} from './src/calendarData';
import CollaborateModal from './src/components/CollaborateModal';
import MobileSideMenu from './src/components/MobileSideMenu';
import SmartImage from './src/components/SmartImage';
import {
  CONTACT_EMAIL,
  COOKIE_POLICY_URL,
  DELETE_ACCOUNT_URL,
  NATALE_SLUG,
  PROJECT_ARTICLE_SLUG,
  SIDEBAR_VIDEOS_SLUG,
  SOCIALS,
  allArticleVideos,
  articleTypeLabel,
  firstArticleImage,
  getOrderedSidebarVideoEntries,
  isPublicArticle,
  parseJsonArray,
  sortArticlesByRecency,
  sortEventsForListing,
  todayIsoRome,
} from './src/contentSort';
import AccountView from './src/screens/AccountView';
import ArticleDetailView from './src/screens/ArticleDetailView';
import {
  cleanEditorialText,
  mapDayStatusRows,
  statusForArticle,
  statusForDate,
  statusLabel,
} from './src/eventDayStatus';
import { AboutView, ContactsView, PrivacyView } from './src/screens/InfoViews';
import MediaGalleryView from './src/screens/MediaGalleryView';
import ProjectView from './src/screens/ProjectView';
import ReviewsView from './src/screens/ReviewsView';
import { COLORS, SANS, SERIF } from './src/theme';

const LOGO_IMG = require('./assets/logo-villa-comunale.png');
const BEIN_PARTNER_IMG = require('./assets/bein-partner.png');

const TOP_NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'chi-siamo', label: 'Chi siamo' },
  { id: 'progetto', label: 'Il progetto' },
  { id: 'foto', label: 'Archivio' },
  { id: 'cronaca', label: 'Notizie' },
  { id: 'eventi', label: 'Appuntamenti' },
  { id: 'attrazioni', label: 'Attrazioni' },
  { id: 'avvisi', label: 'Avvisi' },
  { id: 'recensioni', label: 'Recensioni' },
  { id: 'contatti', label: 'Contatti' },
  { id: 'partner', label: 'Partner' },
];

const DEAD_LEGACY_VIDEO_URLS = new Set([
  '/eventi/spettacolo-falchi/video-falchi.mp4',
  '/eventi/villa-lab/video-villa-lab.mp4',
  '/eventi/villa-lab/video-laboratori-creativi.mp4',
  '/eventi/yoga-cristiana-vergari/video-yoga.mp4',
]);

function formatDate(value) {
  if (!value) return '';
  try {
    return new Date(value).toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return String(value).slice(0, 10);
  }
}

function formatShortIsoDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(`${String(iso).slice(0, 10)}T12:00:00`);
    return d.toLocaleDateString('it-IT', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return String(iso).slice(0, 10);
  }
}

function todayHeader() {
  try {
    return new Date().toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Lecce';
  }
}

export default function App() {
  return (
    <SafeAreaProvider>
      <VillaAppContent />
    </SafeAreaProvider>
  );
}

function VillaAppContent() {
  const [activeTab, setActiveTab] = useState('home');
  const [accountMode, setAccountMode] = useState('login');
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState(null);
  const [eventCategory, setEventCategory] = useState('tutti');
  const [projectSubView, setProjectSubView] = useState('info');
  const [mediaCategory, setMediaCategory] = useState('tutti');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [collabOpen, setCollabOpen] = useState(false);
  const [collabCategory, setCollabCategory] = useState('Richiesta Informazioni');
  const [upcomingExpanded, setUpcomingExpanded] = useState(false);
  const [zoomPosterUri, setZoomPosterUri] = useState(null);

  const [articles, setArticles] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [calendars, setCalendars] = useState([]);
  const [dayStatusMap, setDayStatusMap] = useState({});
  const [calendarPoster, setCalendarPoster] = useState({
    posterUrl: '/uploads/1797330808999-29idyf.webp',
    extraUrls: [],
    title: 'Natale in Villa · Il Calendario Completo (Dicembre 2026 – Gennaio 2027)',
    subtitle:
      'Dal 5 dicembre al 9 gennaio · Mercatini di Natale, musica dal vivo, jam session, passeggiate con i pony, spettacolo con i falchi, laboratori e Holistic Yoga Walking',
  });
  const [upcomingBannerCfg, setUpcomingBannerCfg] = useState({
    enabled: true,
    popupEnabled: true,
    hiddenKeys: [],
  });
  const [siteLogo, setSiteLogo] = useState({
    isCustom: false,
    logoUrl: '',
    shape: 'circle',
    updatedAt: null,
    loadFailed: false,
  });
  const [homeAds, setHomeAds] = useState([]);
  const [adIdx, setAdIdx] = useState(0);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [session, setSession] = useState(null);

  const lastSyncRef = useRef(0);
  const trackedImpressionsRef = useRef(new Set());

  const loadData = useCallback(async ({ isRefresh = false, silent = false } = {}) => {
    if (isRefresh) setRefreshing(true);
    else if (!silent) setLoading(true);
    if (!silent) setError('');

    try {
      const [
        artRows,
        sidebarRow,
        compRows,
        calRows,
        adRows,
        posterCfg,
        bannerCfg,
        dayStatusRows,
        siteLogoCfg,
      ] = await Promise.all([
        apiGet('/api/articles?limit=200'),
        apiGet('/api/articles/slug/video-sidebar-home').catch(() => null),
        apiGet('/api/companies').catch(() => []),
        apiGet('/api/calendar').catch(() => []),
        apiGet('/api/ads/serve/sidebar-home').catch(() => []),
        apiGet('/api/calendar/poster').catch(() => null),
        apiGet('/api/calendar/upcoming-banner').catch(() => null),
        apiGet('/api/calendar/day-status').catch(() => []),
        apiGet('/api/site-logo').catch(() => null),
      ]);
      const baseArticles = Array.isArray(artRows) ? artRows : [];
      const mergedArticles = sidebarRow?.slug
        ? [sidebarRow, ...baseArticles.filter((a) => a.slug !== sidebarRow.slug)]
        : baseArticles;
      setArticles(mergedArticles);
      setCompanies(Array.isArray(compRows) ? compRows.filter((c) => c.logo_url) : []);
      setCalendars(Array.isArray(calRows) ? calRows : []);
      setDayStatusMap(mapDayStatusRows(dayStatusRows));
      setHomeAds(Array.isArray(adRows) ? adRows : []);
      if (posterCfg && posterCfg.posterUrl) {
        setCalendarPoster((prev) => ({ ...prev, ...posterCfg }));
      }
      if (bannerCfg && typeof bannerCfg === 'object') {
        setUpcomingBannerCfg({
          enabled: bannerCfg.enabled !== false,
          popupEnabled: bannerCfg.popupEnabled !== false,
          hiddenKeys: Array.isArray(bannerCfg.hiddenKeys) ? bannerCfg.hiddenKeys : [],
        });
      }
      if (siteLogoCfg && typeof siteLogoCfg === 'object') {
        setSiteLogo((prev) => ({
          isCustom: Boolean(siteLogoCfg.isCustom && siteLogoCfg.logoUrl),
          logoUrl: siteLogoCfg.logoUrl || '',
          shape: siteLogoCfg.shape === 'free' ? 'free' : 'circle',
          updatedAt: siteLogoCfg.updatedAt || null,
          loadFailed: prev.logoUrl === siteLogoCfg.logoUrl ? prev.loadFailed : false,
        }));
      }
      setError('');
      lastSyncRef.current = Date.now();
    } catch (e) {
      if (!silent) {
        setError(`${e.message} (${API_BASE_URL})`);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Caricamento iniziale + sincronizzazione automatica continua col sito web
  useEffect(() => {
    loadData({ isRefresh: false, silent: false });
    fetchLecceWeather()
      .then(setWeather)
      .catch(() => {});

    // Quando l'utente riapre l'app dal background aggiorna subito i dati dal sito
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        loadData({ silent: true });
      }
    });

    // Polling leggero ogni 15 secondi mentre l'app è aperta così ogni modifica in Admin compare subito
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') {
        loadData({ silent: true });
      }
    }, 15000);

    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [loadData]);

  // Rotazione banner pubblicitario sidebar-home come sul sito
  useEffect(() => {
    if (homeAds.length <= 1) return undefined;
    const t = setInterval(() => {
      setAdIdx((i) => (i + 1) % homeAds.length);
    }, 6500);
    return () => clearInterval(t);
  }, [homeAds]);

  const activeHomeAd = homeAds.length > 0 ? homeAds[adIdx % homeAds.length] : null;
  useEffect(() => {
    if (activeHomeAd?.id && !trackedImpressionsRef.current.has(activeHomeAd.id)) {
      trackedImpressionsRef.current.add(activeHomeAd.id);
      apiTrackAdEvent(activeHomeAd.id, 'impression');
    }
  }, [activeHomeAd]);

  const openArticle = useCallback((slug) => {
    if (slug) {
      setUpcomingExpanded(false);
      setSelectedSlug(slug);
    }
  }, []);

  const switchTab = useCallback(
    (tabId) => {
      setSelectedSlug(null);
      setSearchOpen(false);
      setUpcomingExpanded(false);
      setActiveTab(tabId);
      if (Date.now() - lastSyncRef.current > 5000) {
        loadData({ silent: true });
      }
    },
    [loadData]
  );

  const openAccount = useCallback((mode = 'login') => {
    setAccountMode(mode);
    setSelectedSlug(null);
    setSearchOpen(false);
    setActiveTab('account');
  }, []);

  const openCollaborate = useCallback((defaultCat = 'Richiesta Informazioni') => {
    setCollabCategory(defaultCat || 'Richiesta Informazioni');
    setCollabOpen(true);
  }, []);

  const selectCategoryFromMenu = useCallback((catId) => {
    setEventCategory(catId || 'tutti');
    setSelectedSlug(null);
    setSearchOpen(false);
    setActiveTab('eventi');
  }, []);

  const selectProjectSubFromMenu = useCallback((sub) => {
    setProjectSubView(sub || 'info');
    setSelectedSlug(null);
    setSearchOpen(false);
    setActiveTab('progetto');
  }, []);

  const selectMediaCategoryFromMenu = useCallback((catId) => {
    setMediaCategory(catId || 'tutti');
    setSelectedSlug(null);
    setSearchOpen(false);
    setActiveTab('foto');
  }, []);

  const todayIso = useMemo(() => todayIsoRome(), [articles, calendars]);

  // Articoli pubblici (esclude record tecnici come video-sidebar-home)
  const publicArticles = useMemo(() => articles.filter(isPublicArticle), [articles]);

  const avvisiList = useMemo(
    () => sortArticlesByRecency(publicArticles.filter((a) => a.type === 'avviso')),
    [publicArticles]
  );

  const cronacaList = useMemo(
    () => sortArticlesByRecency(publicArticles.filter((a) => a.type === 'notizia')),
    [publicArticles]
  );

  const attrazioniList = useMemo(
    () => sortArticlesByRecency(publicArticles.filter((a) => a.type === 'attrazione')),
    [publicArticles]
  );

  const allSortedEvents = useMemo(
    () => sortEventsForListing(publicArticles.filter((a) => a.type === 'evento')),
    [publicArticles]
  );

  const eventsList = useMemo(
    () => allSortedEvents.filter((a) => matchesEventCategory(a, eventCategory)),
    [allSortedEvents, eventCategory]
  );

  const spotlight = useMemo(
    () => publicArticles.find((a) => a.slug === NATALE_SLUG),
    [publicArticles]
  );

  const newsHero = useMemo(
    () => cronacaList[0] || allSortedEvents.find((a) => a.slug !== NATALE_SLUG),
    [cronacaList, allSortedEvents]
  );

  // Video in evidenza su Home: identico a HomePage.jsx (ordinato per data secondo Admin)
  const homeSidebarVideos = useMemo(() => {
    const sidebarArt = articles.find((a) => a.slug === SIDEBAR_VIDEOS_SLUG);
    const orderedEntries = getOrderedSidebarVideoEntries(sidebarArt, publicArticles);

    if (orderedEntries.length > 0) {
      return orderedEntries.map(({ url, title }, idx) => ({
        id: `home-sidebar-vid-${idx}`,
        title,
        videoUrl: resolveMediaUrl(url),
        slug: null,
      }));
    }

    const prioritySlugs = [
      'un-natale-in-villa',
      'mercatini-di-natale-in-villa',
      'musica-live-e-jam-session',
      'nitecity',
      'the-dytt',
    ];
    const sortedForVideos = [...publicArticles]
      .filter((a) => a.slug !== PROJECT_ARTICLE_SLUG)
      .sort((a, b) => {
        const ia = prioritySlugs.indexOf(a.slug);
        const ib = prioritySlugs.indexOf(b.slug);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return 0;
      });

    const fallback = [];
    const seen = new Set();

    for (const ev of sortedForVideos) {
      const evUrls = allArticleVideos(ev).filter(
        (u) => !DEAD_LEGACY_VIDEO_URLS.has(u) && !/^https?:\/\/(www\.)?facebook\.com/i.test(u)
      );
      if (!evUrls.length) continue;
      const maxPerEvent = ev.slug === 'mercatini-di-natale-in-villa' ? 2 : 1;
      for (const url of evUrls.slice(0, maxPerEvent)) {
        if (seen.has(url)) continue;
        seen.add(url);
        fallback.push({
          id: `home-fb-${ev.slug}-${fallback.length}`,
          title: ev.title,
          videoUrl: resolveMediaUrl(url),
          slug: ev.slug,
        });
        if (fallback.length >= 5) break;
      }
      if (fallback.length >= 5) break;
    }

    const momentsUrl = '/video/villa-27-novembre.mp4';
    if (!seen.has(momentsUrl) && fallback.length < 6) {
      fallback.push({
        id: 'home-fb-moments',
        title: 'Villa Comunale · Momenti dalla Villa',
        videoUrl: resolveMediaUrl(momentsUrl),
        slug: null,
      });
    }

    return fallback;
  }, [articles, publicArticles]);

  // Prossimi appuntamenti (Oggi in Villa + prossimi giorni dal calendario dinamico + nuovi eventi da Admin)
  const upcomingItems = useMemo(() => {
    if (upcomingBannerCfg?.enabled === false) return [];
    const hiddenSet = new Set(
      Array.isArray(upcomingBannerCfg?.hiddenKeys) ? upcomingBannerCfg.hiddenKeys : []
    );
    const norm = (s) =>
      String(s || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
    const publishedBySlug = new Map(allSortedEvents.map((ev) => [ev.slug, ev]));

    const matchEvent = (entry) => {
      if (entry.slug && publishedBySlug.has(entry.slug)) return publishedBySlug.get(entry.slug);
      const en = norm(entry.title);
      if (!en) return null;
      return (
        allSortedEvents.find((ev) => {
          if (ev.slug === NATALE_SLUG) return false;
          const an = norm(ev.title);
          return an && (an === en || (en.length >= 8 && (an.includes(en) || en.includes(an))));
        }) || null
      );
    };

    const items = [];
    const seenKeys = new Set();
    const coveredSlugs = new Set([NATALE_SLUG]);

    for (const block of calendars) {
      for (const entry of block.entries || []) {
        const iso = String(entry.isoDate || '').slice(0, 10);
        if (!iso || iso < todayIso) continue;
        if (entry.slug && !publishedBySlug.has(entry.slug)) continue;

        const calKey = `cal-${entry.id}`;
        const matchedEv = matchEvent(entry);
        if (matchedEv?.slug) coveredSlugs.add(matchedEv.slug);

        if (
          hiddenSet.has(calKey) ||
          (matchedEv?.slug && hiddenSet.has(`slug:${matchedEv.slug}`)) ||
          (matchedEv?.id && hiddenSet.has(`ev-${matchedEv.id}`))
        ) {
          continue;
        }

        const key = `${iso}::${norm(entry.title)}`;
        if (seenKeys.has(key)) continue;
        seenKeys.add(key);

        items.push({
          id: calKey,
          isoDate: iso,
          isToday: iso === todayIso,
          dateLabel: entry.dates || formatShortIsoDate(iso),
          timeBadge: entry.timeBadge || '',
          dayStatus: entry.dayStatus || statusForDate(dayStatusMap, iso),
          hasDedicatedEvent: Boolean(matchedEv || entry.poster || entry.timeBadge),
          title: cleanEditorialText(entry.title),
          detail: entry.detail || matchedEv?.subtitle || '',
          slug: matchedEv?.slug || entry.slug || NATALE_SLUG,
        });
      }
    }

    for (const ev of allSortedEvents) {
      if (!ev.event_start || coveredSlugs.has(ev.slug)) continue;
      const startIso = String(ev.event_start).slice(0, 10);
      const endIso = ev.event_end ? String(ev.event_end).slice(0, 10) : startIso;
      if (endIso < todayIso) continue;
      const effectiveIso = startIso < todayIso ? todayIso : startIso;
      const evKey = `ev-${ev.id}`;
      if (hiddenSet.has(evKey) || hiddenSet.has(`slug:${ev.slug}`)) continue;
      const key = `${effectiveIso}::${norm(ev.title)}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      items.push({
        id: evKey,
        isoDate: effectiveIso,
        isToday: effectiveIso === todayIso,
        dateLabel: formatShortIsoDate(effectiveIso),
        timeBadge: '',
        dayStatus: statusForDate(dayStatusMap, effectiveIso),
        hasDedicatedEvent: true,
        title: cleanEditorialText(ev.title),
        detail: ev.subtitle || '',
        slug: ev.slug,
      });
    }

    items.sort((a, b) => {
      const byDate = a.isoDate.localeCompare(b.isoDate);
      if (byDate !== 0) return byDate;
      if (a.hasDedicatedEvent !== b.hasDedicatedEvent) {
        return a.hasDedicatedEvent ? -1 : 1;
      }
      return 0;
    });
    return items.slice(0, 10);
  }, [calendars, allSortedEvents, todayIso, upcomingBannerCfg, dayStatusMap]);

  const leadUpcoming = upcomingItems[0] || null;

  const filteredCalendars = useMemo(
    () =>
      calendars
        .map((block) => ({
          ...block,
          entries: (block.entries || []).filter((entry) =>
            entryMatchesCategory(entry, eventCategory)
          ),
        }))
        .filter((b) => b.entries.length > 0),
    [calendars, eventCategory]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return publicArticles.filter(
      (a) =>
        (a.title || '').toLowerCase().includes(q) ||
        (a.subtitle || '').toLowerCase().includes(q) ||
        (a.body || '').toLowerCase().includes(q) ||
        (a.location || '').toLowerCase().includes(q)
    );
  }, [publicArticles, searchQuery]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style="light" backgroundColor={COLORS.ink} />

      {/* Top Black Bar with Hamburger Menu */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Pressable
            style={styles.burgerBtn}
            onPress={() => setMenuOpen(true)}
            accessibilityLabel="Apri menu"
          >
            <View style={styles.burgerLine} />
            <View style={styles.burgerLine} />
            <View style={styles.burgerLine} />
          </Pressable>
          <Text style={styles.topBarPlace} numberOfLines={1} maxFontSizeMultiplier={1.1}>
            {todayHeader()} · LECCE
          </Text>
    </View>

        <View style={styles.topBarActions}>
          <Pressable
            onPress={() => openCollaborate('Richiesta Informazioni')}
            style={styles.topBarCollabBtn}
          >
            <Text style={styles.topBarCollabText} maxFontSizeMultiplier={1.05}>
              Collabora
            </Text>
          </Pressable>
          <Pressable
            onPress={() => loadData({ isRefresh: true })}
            style={styles.topBarBtn}
            accessibilityLabel="Sincronizza dati col sito"
          >
            <Text style={styles.topBarBtnText} maxFontSizeMultiplier={1.1}>
              {refreshing ? '…' : '↻'}
            </Text>
          </Pressable>
          <Pressable onPress={() => setSearchOpen((v) => !v)} style={styles.topBarBtn}>
            <Text style={styles.topBarBtnText} maxFontSizeMultiplier={1.1}>
              {searchOpen ? 'Chiudi' : '🔍'}
            </Text>
          </Pressable>
          <Pressable onPress={() => openAccount('login')} style={styles.topBarBtn}>
            <Text style={styles.topBarBtnText} numberOfLines={1} maxFontSizeMultiplier={1.1}>
              {session?.user ? session.user.first_name || 'Profilo' : 'Login'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Search Bar */}
      {searchOpen ? (
        <View style={styles.searchStrip}>
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Cerca avvisi, eventi, mercatini, yoga, notizie..."
            placeholderTextColor={COLORS.muted}
            autoFocus
          />
        </View>
      ) : null}

      {/* Masthead */}
      <Pressable
        style={styles.masthead}
        onPress={() => {
          setSearchQuery('');
          switchTab('home');
        }}
      >
        <View style={styles.mastheadRow}>
          <Text
            style={[styles.mastheadTitle, styles.mastheadTitleLeft]}
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.08}
          >
            LA VILLA
          </Text>
          {siteLogo.isCustom && siteLogo.logoUrl && !siteLogo.loadFailed ? (
            <Image
              source={{
                uri: `${resolveMediaUrl(siteLogo.logoUrl)}${
                  siteLogo.updatedAt
                    ? `${siteLogo.logoUrl.includes('?') ? '&' : '?'}t=${encodeURIComponent(
                        siteLogo.updatedAt,
                      )}`
                    : ''
                }`,
              }}
              style={[
                styles.mastheadLogo,
                { borderRadius: siteLogo.shape === 'free' ? 0 : 22 },
              ]}
              resizeMode="contain"
              onError={() => setSiteLogo((prev) => ({ ...prev, loadFailed: true }))}
            />
          ) : (
            <Image source={LOGO_IMG} style={styles.mastheadLogo} resizeMode="contain" />
          )}
          <Text
            style={[styles.mastheadTitle, styles.mastheadTitleRight]}
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.08}
          >
            COMUNALE
          </Text>
        </View>
        <View style={styles.mastheadRule} />
        <Text style={styles.tagline} maxFontSizeMultiplier={1.1}>
          Notizie · Eventi · Vita cittadina
        </Text>
        {weather ? (
          <View style={styles.weatherRow}>
            <View style={styles.weatherLine} />
            <Text style={styles.weatherText} numberOfLines={1} maxFontSizeMultiplier={1.08}>
              <Text style={{ fontWeight: '700', color: COLORS.ink }}>{weather.temp}° </Text>
              Lecce - {weather.label} · min {weather.min}° max {weather.max}°
            </Text>
            <View style={styles.weatherLine} />
          </View>
        ) : null}
      </Pressable>

      {/* Top Horizontal Section Bar */}
      <View style={styles.topNavBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.topNavContent}
        >
          {TOP_NAV_ITEMS.map((item) => {
            const active = !selectedSlug && activeTab === item.id;
            const showAvvisiCount = item.id === 'avvisi' && avvisiList.length > 0;
            return (
              <Pressable
                key={item.id}
                style={[styles.topNavItem, active && styles.topNavItemActive]}
                onPress={() => switchTab(item.id)}
              >
                <View style={styles.topNavLabelWrap}>
                  <Text
                    style={[styles.topNavLabel, active && styles.topNavLabelActive]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.12}
                  >
                    {item.label}
                  </Text>
                  {showAvvisiCount ? (
                    <View style={styles.navBadgeDot}>
                      <Text style={styles.navBadgeDotText}>{avvisiList.length}</Text>
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Striscia Live "Oggi in Villa / Prossimo Evento" (come sul sito web) */}
      {!selectedSlug && leadUpcoming ? (
        <View style={styles.upcomingStrip}>
          <View style={styles.upcomingMainRow}>
            <Pressable
              style={{ flex: 1, minWidth: 0 }}
              onPress={() => openArticle(leadUpcoming.slug)}
            >
              <View style={styles.upcomingBadgeRow}>
                <Text
                  style={[
                    styles.upcomingPill,
                    leadUpcoming.isToday && styles.upcomingPillToday,
                  ]}
                >
                  {leadUpcoming.isToday ? '● OGGI IN VILLA' : `PROSSIMO · ${leadUpcoming.dateLabel}`}
                </Text>
                {leadUpcoming.timeBadge ? (
                  <Text style={styles.upcomingTime}>⏰ {leadUpcoming.timeBadge}</Text>
                ) : null}
                {leadUpcoming.dayStatus ? (
                  <Text style={styles.dayStatusBadge}>
                    {statusLabel(leadUpcoming.dayStatus)}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.upcomingLeadTitle} numberOfLines={1}>
                {leadUpcoming.title}
              </Text>
            </Pressable>
            {upcomingItems.length > 1 ? (
              <Pressable
                style={styles.upcomingExpandBtn}
                onPress={() => setUpcomingExpanded((v) => !v)}
              >
                <Text style={styles.upcomingExpandText}>
                  {upcomingExpanded ? 'Chiudi ▴' : `Date (${upcomingItems.length}) ▾`}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {upcomingExpanded ? (
            <View style={styles.upcomingDrawer}>
              {upcomingItems.slice(0, 6).map((u) => (
                <Pressable
                  key={u.id}
                  style={styles.upcomingDrawerRow}
                  onPress={() => openArticle(u.slug)}
                >
                  <Text style={styles.upcomingDrawerDate}>
                    {u.isToday ? 'OGGI' : u.dateLabel}
                    {u.timeBadge ? ` · ${u.timeBadge}` : ''}
                    {u.dayStatus ? ` · ${statusLabel(u.dayStatus).toUpperCase()}` : ''}
                  </Text>
                  <Text style={styles.upcomingDrawerTitle} numberOfLines={2}>
                    {u.title}
                  </Text>
                </Pressable>
              ))}
              <Pressable
                style={styles.upcomingAllCalBtn}
                onPress={() => {
                  setUpcomingExpanded(false);
                  switchTab('eventi');
                }}
              >
                <Text style={styles.upcomingAllCalText}>Apri il calendario completo →</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Slide-out Hamburger Menu */}
      <MobileSideMenu
        open={menuOpen}
        activeTab={activeTab}
        avvisiCount={avvisiList.length}
        session={session}
        onClose={() => setMenuOpen(false)}
        onSelectTab={switchTab}
        onSelectProjectSub={selectProjectSubFromMenu}
        onSelectMediaCategory={selectMediaCategoryFromMenu}
        onSelectEventCategory={selectCategoryFromMenu}
        onOpenAccount={openAccount}
        onOpenCollaborate={openCollaborate}
      />

      {/* Modal Collabora / Richiedi Informazioni */}
      <CollaborateModal
        open={collabOpen}
        initialCategory={collabCategory}
        onClose={() => setCollabOpen(false)}
        onOpenPrivacy={() => switchTab('privacy')}
      />

      {/* Modal Zoom Locandina Calendario */}
      <Modal
        visible={Boolean(zoomPosterUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomPosterUri(null)}
      >
        <Pressable style={styles.posterModalBackdrop} onPress={() => setZoomPosterUri(null)}>
          {zoomPosterUri ? (
            <View style={styles.posterModalCard}>
              <Image
                source={{ uri: zoomPosterUri }}
                style={styles.posterModalImg}
                resizeMode="contain"
              />
              <Pressable style={styles.posterModalClose} onPress={() => setZoomPosterUri(null)}>
                <Text style={styles.posterModalCloseText}>Chiudi locandina</Text>
              </Pressable>
            </View>
          ) : null}
        </Pressable>
      </Modal>

      {/* Main Content */}
      <View style={styles.bodyFrame}>
        {selectedSlug ? (
          <ArticleDetailView
            slug={selectedSlug}
            dayStatusMap={dayStatusMap}
            onBack={() => setSelectedSlug(null)}
            onOpenArticle={openArticle}
            onOpenPrivacy={() => switchTab('privacy')}
            session={session}
          />
        ) : searchOpen && searchQuery.trim().length > 0 ? (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <Text style={styles.sectionHead}>
              Risultati per «{searchQuery.trim()}» ({searchResults.length})
            </Text>
            {searchResults.length === 0 ? (
              <Text style={styles.mutedText}>Nessun contenuto trovato.</Text>
            ) : (
              searchResults.map((item) => (
                <ArticleCard
                  key={item.id}
                  item={item}
                  dayStatusMap={dayStatusMap}
                  onPress={() => openArticle(item.slug)}
                />
              ))
            )}
          </ScrollView>
        ) : activeTab === 'progetto' ? (
          <ProjectView
            onOpenArticle={openArticle}
            onOpenCollaborate={openCollaborate}
            onSwitchTab={switchTab}
            initialSubView={projectSubView}
          />
        ) : activeTab === 'chi-siamo' ? (
          <AboutView onSwitchTab={switchTab} onOpenCollaborate={openCollaborate} />
        ) : activeTab === 'contatti' ? (
          <ContactsView onOpenCollaborate={openCollaborate} onOpenArticle={openArticle} />
        ) : activeTab === 'privacy' ? (
          <PrivacyView onOpenAccount={openAccount} />
        ) : activeTab === 'recensioni' ? (
          <ReviewsView
            onOpenArticle={openArticle}
            onOpenPrivacy={() => switchTab('privacy')}
            session={session}
            refreshing={refreshing}
            onRefresh={() => loadData({ isRefresh: true })}
          />
        ) : activeTab === 'foto' ? (
          <MediaGalleryView
            articles={articles}
            calendarPoster={calendarPoster}
            dayStatusMap={dayStatusMap}
            activeCategory={mediaCategory}
            onChangeCategory={setMediaCategory}
            onOpenArticle={openArticle}
            refreshing={refreshing}
            onRefresh={() => loadData({ isRefresh: true })}
          />
        ) : activeTab === 'account' ? (
          <AccountView
            session={session}
            initialMode={accountMode}
            onLoginSuccess={(s) => setSession(s)}
            onLogout={() => setSession(null)}
            onOpenPrivacy={() => switchTab('privacy')}
          />
        ) : loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={COLORS.ink} />
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>Connessione al sito non riuscita: {error}</Text>
            <Text style={styles.mutedText}>
              Verifica la connessione internet del telefono e riprova.
            </Text>
            <Pressable style={styles.retryBtn} onPress={() => loadData({ isRefresh: false })}>
              <Text style={styles.retryBtnText}>Riprova sincronizzazione</Text>
            </Pressable>
          </View>
        ) : activeTab === 'avvisi' ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadData({ isRefresh: true })}
              />
            }
          >
            <Text style={styles.kicker}>Comunicazioni ufficiali · Villa Comunale</Text>
            <Text style={styles.sectionHead}>Avvisi ({avvisiList.length})</Text>
            {avvisiList.length === 0 ? (
              <Text style={styles.mutedText}>
                Nessun avviso pubblicato al momento. Quando pubblichi un avviso sul sito comparirà
                automaticamente qui e sulla Home.
              </Text>
            ) : (
              avvisiList.map((item) => (
                <AvvisoAlertCard key={item.id} item={item} onPress={() => openArticle(item.slug)} />
              ))
            )}
            <EditorialFooter onSwitchTab={switchTab} onOpenCollaborate={openCollaborate} />
          </ScrollView>
        ) : activeTab === 'attrazioni' ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadData({ isRefresh: true })}
              />
            }
          >
            <Text style={styles.kicker}>Lungo Periodo · Giardini Giuseppe Garibaldi</Text>
            <Text style={styles.sectionHead}>
              Attrazioni & Divertimento · Giostre ({attrazioniList.length})
            </Text>
            <Text style={[styles.mutedText, { textAlign: 'left', marginBottom: 14 }]}>
              Giostre e attrazioni presenti per lunghi periodi nella Villa Comunale di Lecce per
              bambini, ragazzi e famiglie.
            </Text>
            {attrazioniList.length === 0 ? (
              <Text style={styles.mutedText}>
                Le schede delle giostre e attrazioni compariranno automaticamente qui non appena
                pubblicate dal pannello Admin.
              </Text>
            ) : (
              attrazioniList.map((item) => (
                <ArticleCard
                  key={item.id}
                  item={item}
                  dayStatusMap={dayStatusMap}
                  onPress={() => openArticle(item.slug)}
                />
              ))
            )}
            <EditorialFooter onSwitchTab={switchTab} onOpenCollaborate={openCollaborate} />
          </ScrollView>
        ) : activeTab === 'partner' ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadData({ isRefresh: true })}
              />
            }
          >
            <Text style={styles.sectionHead}>Partner e Attività Locali</Text>
            <Text style={[styles.mutedText, { textAlign: 'left', marginBottom: 14 }]}>
              Spazi pubblicitari e collaborazioni con aziende e realtà del territorio.
            </Text>
            <SponsorGrid companies={companies} onOpenArticle={openArticle} showName />
            <Pressable
              style={[styles.allEventsBtn, { marginTop: 16 }]}
              onPress={() => openCollaborate('Partner & Sponsorizzazioni')}
            >
              <Text style={styles.allEventsBtnText}>Diventa Partner o Sponsor della Villa →</Text>
            </Pressable>
            <EditorialFooter onSwitchTab={switchTab} onOpenCollaborate={openCollaborate} />
          </ScrollView>
        ) : activeTab === 'eventi' ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadData({ isRefresh: true })}
              />
            }
          >
            <Text style={styles.sectionHead}>Appuntamenti e Calendario</Text>

            {/* Category filter chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catChipsRow}
            >
              {EVENT_CATEGORIES.map((cat) => {
                const active = eventCategory === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    style={[styles.catChip, active && styles.catChipActive]}
                    onPress={() => setEventCategory(cat.id)}
                  >
                    <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Pulsante locandina calendario ufficiale (sincronizzata da Admin) */}
            <Pressable
              style={[styles.allEventsBtn, { marginBottom: 12 }]}
              onPress={() => setZoomPosterUri(resolveMediaUrl(calendarPoster.posterUrl))}
            >
              <Text style={styles.allEventsBtnText}>📅 Apri Foto Calendario Ufficiale</Text>
            </Pressable>
            {(calendarPoster.extraUrls || []).map((extraUrl, idx) => (
              <Pressable
                key={`extra-cal-${idx}`}
                style={[styles.allEventsBtn, { marginBottom: 12 }]}
                onPress={() => setZoomPosterUri(resolveMediaUrl(extraUrl))}
              >
                <Text style={styles.allEventsBtnText}>
                  📅 Apri Foto Calendario · Pagina {idx + 2}
                </Text>
              </Pressable>
            ))}

            {/* Official Dynamic Calendars from /api/calendar */}
            <Text style={styles.kicker}>Il calendario ufficiale aggiornato in tempo reale</Text>
            {filteredCalendars.map((block) => (
              <View key={block.id} style={styles.calCard}>
                <View style={styles.calHeader}>
                  <Text style={styles.calHeaderTitle}>{block.period}</Text>
                  {block.subtitle ? (
                    <Text style={styles.calHeaderSub}>{block.subtitle}</Text>
                  ) : null}
                </View>
                {block.entries.map((entry, idx) => {
                  const isTodayEntry = String(entry.isoDate || '').slice(0, 10) === todayIso;
                  const entryDayStatus =
                    entry.dayStatus || statusForDate(dayStatusMap, entry.isoDate);
                  const posterUri = entry.poster ? resolveMediaUrl(entry.poster) : null;
                  return (
                    <Pressable
                      key={`${block.id}-${entry.id || idx}`}
                      style={[
                        styles.calRow,
                        isTodayEntry && styles.calRowToday,
                        idx === block.entries.length - 1 && { borderBottomWidth: 0 },
                      ]}
                      onPress={() => entry.slug && openArticle(entry.slug)}
                    >
                      <View style={styles.calRowInner}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <View style={styles.calTopLine}>
                            <View style={styles.calDateGroup}>
                              {isTodayEntry ? (
                                <Text style={styles.todayTag}>OGGI</Text>
                              ) : null}
                              <Text style={styles.calDates}>{entry.dates}</Text>
                              {entry.timeBadge ? (
                                <Text style={styles.calTimeBadge}>⏰ {entry.timeBadge}</Text>
                              ) : null}
                              {entryDayStatus ? (
                                <Text style={styles.dayStatusBadge}>
                                  {statusLabel(entryDayStatus)}
                                </Text>
                              ) : null}
                            </View>
                            <Text style={styles.calPill}>{categoryLabelOf(entry.category)}</Text>
                          </View>
                          <Text style={styles.calTitle}>{cleanEditorialText(entry.title)}</Text>
                          {entry.detail ? (
                            <Text style={styles.calDetail}>{entry.detail}</Text>
                          ) : null}
                        </View>
                        {posterUri ? (
                          <Pressable
                            onPress={() => setZoomPosterUri(posterUri)}
                            style={styles.calThumbWrap}
                          >
                            <Image source={{ uri: posterUri }} style={styles.calThumbImg} />
                          </Pressable>
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}

            <Text style={styles.sectionHead}>
              {eventCategory === 'tutti'
                ? `Tutte le schede eventi (${eventsList.length})`
                : `Schede · ${categoryLabelOf(eventCategory)} (${eventsList.length})`}
            </Text>
            {eventsList.map((item) => (
              <ArticleCard
                key={item.id}
                item={item}
                dayStatusMap={dayStatusMap}
                onPress={() => openArticle(item.slug)}
              />
            ))}
            <EditorialFooter onSwitchTab={switchTab} onOpenCollaborate={openCollaborate} />
          </ScrollView>
        ) : activeTab === 'cronaca' ? (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadData({ isRefresh: true })}
              />
            }
          >
            <Text style={styles.sectionHead}>Comunicati e Notizie ({cronacaList.length})</Text>
            {cronacaList.map((item) => (
              <ArticleCard
                key={item.id}
                item={item}
                dayStatusMap={dayStatusMap}
                onPress={() => openArticle(item.slug)}
              />
            ))}
            <EditorialFooter onSwitchTab={switchTab} onOpenCollaborate={openCollaborate} />
          </ScrollView>
        ) : (
          /* HOME TAB — Sincronizzata 1:1 con il sito web */
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => loadData({ isRefresh: true })}
              />
            }
          >
            {/* 1. AVVISI URGENTI IN CIMA ALLA HOME (identico a HomePage.jsx) */}
            {avvisiList.length > 0 ? (
              <View style={styles.homeAvvisiBlock}>
                <View style={styles.homeAvvisiHead}>
                  <Text style={styles.homeAvvisiHeadText}>⚠ Avvisi dalla Villa Comunale</Text>
                  <Pressable onPress={() => switchTab('avvisi')}>
                    <Text style={styles.homeAvvisiAllLink}>Tutti →</Text>
                  </Pressable>
                </View>
                {avvisiList.slice(0, 3).map((avv) => (
                  <AvvisoAlertCard key={avv.id} item={avv} onPress={() => openArticle(avv.slug)} />
                ))}
              </View>
            ) : null}

            {/* 2. Natale in Villa Spotlight */}
            {spotlight ? (
              <View style={styles.spotlightCard}>
                {firstArticleImage(spotlight) ? (
                  <Pressable onPress={() => openArticle(spotlight.slug)}>
                    <SmartImage
                      uri={resolveMediaUrl(firstArticleImage(spotlight))}
                      defaultRatio={1322 / 1868}
                      minRatio={0.68}
                      maxRatio={1.2}
                      bordered={false}
                      style={styles.spotlightPosterWrap}
                    />
                  </Pressable>
                ) : null}
                <View style={styles.spotlightCopy}>
                  <Text style={styles.kicker}>In evidenza · Villa Comunale di Lecce</Text>
                  <Pressable onPress={() => openArticle(spotlight.slug)}>
                    <Text style={styles.spotlightTitle}>{spotlight.title}</Text>
                  </Pressable>
                  <Text style={styles.spotlightText}>
                    {spotlight.subtitle ||
                      'Il Villaggio di Babbo Natale, Mercatini dell’artigianato salentino, Villa Lab per bambini, concerti, rapaci e Yoga con Cristiana Vergari.'}
                  </Text>
                  <View style={styles.spotlightLinks}>
                    <Pressable
                      style={styles.spotlightActionBtn}
                      onPress={() => openArticle(spotlight.slug)}
                    >
                      <Text style={styles.spotlightActionText}>Scopri il programma →</Text>
                    </Pressable>
                    <Pressable
                      style={styles.spotlightActionOutline}
                      onPress={() => switchTab('eventi')}
                    >
                      <Text style={styles.spotlightActionOutlineText}>Vai ai calendari →</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : null}

            {/* 3. Main News Hero */}
            {newsHero ? (
              <Pressable style={styles.heroCard} onPress={() => openArticle(newsHero.slug)}>
                <Text style={styles.kicker}>{articleTypeLabel(newsHero.type)}</Text>
                <Text style={styles.heroTitle}>{newsHero.title}</Text>
                {newsHero.subtitle ? (
                  <Text style={styles.heroDeck}>{newsHero.subtitle}</Text>
                ) : null}
                {firstArticleImage(newsHero) ? (
                  <SmartImage
                    uri={resolveMediaUrl(firstArticleImage(newsHero))}
                    style={{ marginBottom: 10 }}
                  />
                ) : null}
                {allArticleVideos(newsHero)[0] ? (
                  <Pressable
                    style={styles.videoStripBtn}
                    onPress={() => {
                      const target = resolveMediaUrl(allArticleVideos(newsHero)[0]);
                      if (target) Linking.openURL(target).catch(() => {});
                    }}
                  >
                    <Text style={styles.videoStripText}>▶ Guarda il servizio video</Text>
                  </Pressable>
                ) : null}
              </Pressable>
            ) : null}

            {/* 4. Campagna Display Attiva (slot sidebar-home) + Partner */}
            {activeHomeAd && activeHomeAd.image_url ? (
              <View style={styles.adSlotBox}>
                <Text style={styles.adSlotLabel}>
                  Spazio Partner · {activeHomeAd.company_name || activeHomeAd.title}
                </Text>
                <Pressable
                  onPress={() => {
                    apiTrackAdEvent(activeHomeAd.id, 'click');
                    if (activeHomeAd.click_url) {
                      Linking.openURL(activeHomeAd.click_url).catch(() => {});
                    }
                  }}
                >
                  <SmartImage
                    uri={resolveMediaUrl(activeHomeAd.image_url)}
                    minRatio={0.75}
                    maxRatio={2.2}
                  />
                </Pressable>
              </View>
            ) : null}

            {companies.length > 0 ? (
              <View style={styles.sponsorsSection}>
                <Text style={styles.sectionHead}>Pubblicità e Partner</Text>
                <SponsorGrid companies={companies} onOpenArticle={openArticle} />
              </View>
            ) : null}

            {/* 5. Video in Evidenza (sincronizzato con Admin "Video sidebar Home") */}
            {homeSidebarVideos.length > 0 ? (
              <View style={styles.homeVideosSection}>
                <Text style={styles.sectionHead}>Video dalla Villa</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.homeVideosRow}
                >
                  {homeSidebarVideos.map((vid) => (
                    <View key={vid.id} style={styles.homeVideoCard}>
                      <Text style={styles.kicker}>Servizio Video</Text>
                      <Text style={styles.homeVideoTitle} numberOfLines={2}>
                        {vid.title}
                      </Text>
                      <View style={styles.homeVideoBtns}>
                        <Pressable
                          style={styles.spotlightActionBtn}
                          onPress={() =>
                            vid.videoUrl && Linking.openURL(vid.videoUrl).catch(() => {})
                          }
                        >
                          <Text style={styles.spotlightActionText}>▶ Guarda</Text>
                        </Pressable>
                        {vid.slug ? (
                          <Pressable
                            style={styles.spotlightActionOutline}
                            onPress={() => openArticle(vid.slug)}
                          >
                            <Text style={styles.spotlightActionOutlineText}>Scheda</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {/* 6. News e Notizie (prima degli Eventi, identico all'ordine della Home sul sito) */}
            {cronacaList.length > 0 ? (
              <>
                <Text style={styles.sectionHead}>News e Notizie</Text>
                {cronacaList.slice(0, 4).map((item) => (
                  <ArticleCard
                    key={item.id}
                    item={item}
                    dayStatusMap={dayStatusMap}
                    onPress={() => openArticle(item.slug)}
                  />
                ))}
              </>
            ) : null}

            {/* 6b. Attrazioni & Divertimento (Giostre) */}
            {attrazioniList.length > 0 ? (
              <>
                <Text style={styles.sectionHead}>Attrazioni & Divertimento · Giostre</Text>
                {attrazioniList.slice(0, 6).map((item) => (
                  <ArticleCard
                    key={item.id}
                    item={item}
                    dayStatusMap={dayStatusMap}
                    onPress={() => openArticle(item.slug)}
                  />
                ))}
                <Pressable style={styles.allEventsBtn} onPress={() => switchTab('attrazioni')}>
                  <Text style={styles.allEventsBtnText}>
                    Vedi tutte le giostre e attrazioni →
                  </Text>
                </Pressable>
              </>
            ) : null}

            {/* 7. Eventi (ordinati come sul sito: in programma e nuovi in cima) */}
            <Text style={styles.sectionHead}>Eventi</Text>

            {/* Card Foto Calendario Ufficiale (aggiornabile da Admin → Calendario) */}
            {calendarPoster?.posterUrl ? (
              <View style={styles.articleCard}>
                <Pressable onPress={() => setZoomPosterUri(resolveMediaUrl(calendarPoster.posterUrl))}>
                  <SmartImage
                    uri={resolveMediaUrl(calendarPoster.posterUrl)}
                    minRatio={0.65}
                    maxRatio={2.4}
                    style={styles.cardImage}
                  />
                </Pressable>
                {(calendarPoster.extraUrls || []).map((extraUrl, idx) => (
                  <Pressable
                    key={`home-cal-extra-${idx}`}
                    onPress={() => setZoomPosterUri(resolveMediaUrl(extraUrl))}
                  >
                    <SmartImage
                      uri={resolveMediaUrl(extraUrl)}
                      minRatio={0.65}
                      maxRatio={2.4}
                      style={styles.cardImage}
                    />
                  </Pressable>
                ))}
                <View style={styles.cardBody}>
                  <Text style={styles.badgeSmall}>Calendario Ufficiale</Text>
                  <Pressable onPress={() => openArticle(NATALE_SLUG)}>
                    <Text style={styles.cardTitle}>
                      {calendarPoster.title ||
                        'Natale in Villa · Il Calendario Completo'}
                    </Text>
                  </Pressable>
                  {calendarPoster.subtitle ? (
                    <Text style={styles.cardSubtitle}>{calendarPoster.subtitle}</Text>
                  ) : null}
                </View>
              </View>
            ) : null}
            {allSortedEvents
              .filter((a) => a.slug !== NATALE_SLUG)
              .slice(0, 8)
              .map((item) => (
                <ArticleCard
                  key={item.id}
                  item={item}
                  dayStatusMap={dayStatusMap}
                  onPress={() => openArticle(item.slug)}
                />
              ))}
            <Pressable style={styles.allEventsBtn} onPress={() => switchTab('eventi')}>
              <Text style={styles.allEventsBtnText}>Vedi tutti gli appuntamenti e i calendari →</Text>
            </Pressable>

            {/* 8. Box Recensioni & Collabora */}
            <View style={styles.communityBox}>
              <Text style={styles.kicker}>Partecipa alla vita della Villa</Text>
              <Text style={styles.communityTitle}>Recensioni, Info e Collaborazioni</Text>
              <Text style={styles.communityText}>
                Racconta la tua esperienza agli eventi o invia una proposta artistica, mercatino o
                richiesta di informazioni alla redazione.
              </Text>
              <View style={styles.spotlightLinks}>
                <Pressable
                  style={styles.spotlightActionBtn}
                  onPress={() => switchTab('recensioni')}
                >
                  <Text style={styles.spotlightActionText}>★ Recensioni Eventi →</Text>
                </Pressable>
                <Pressable
                  style={styles.spotlightActionOutline}
                  onPress={() => openCollaborate('Richiesta Informazioni')}
                >
                  <Text style={styles.spotlightActionOutlineText}>✉ Collabora / Info →</Text>
                </Pressable>
              </View>
            </View>

            <EditorialFooter onSwitchTab={switchTab} onOpenCollaborate={openCollaborate} />
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

function AvvisoAlertCard({ item, onPress }) {
  const thumbUri = resolveMediaUrl(firstArticleImage(item));
  const dateStr = formatDate(item.published_at || item.updated_at);
  return (
    <Pressable style={styles.avvisoCard} onPress={onPress}>
      <View style={styles.avvisoMetaRow}>
        <Text style={styles.avvisoBadge}>AVVISO IMPORTANTE</Text>
        {dateStr ? <Text style={styles.avvisoDate}>{dateStr}</Text> : null}
      </View>
      <Text style={styles.avvisoTitle}>{item.title}</Text>
      {item.subtitle ? <Text style={styles.avvisoSubtitle}>{item.subtitle}</Text> : null}
      {thumbUri ? (
        <SmartImage uri={thumbUri} minRatio={0.68} maxRatio={2.2} style={{ marginVertical: 8 }} />
      ) : null}
      {item.body ? (
        <Text style={styles.avvisoExcerpt} numberOfLines={4}>
          {String(item.body).replace(/\s+/g, ' ').trim()}
        </Text>
      ) : null}
      <Text style={styles.avvisoReadMore}>Leggi comunicazione completa →</Text>
    </Pressable>
  );
}

function SponsorGrid({ companies, onOpenArticle, showName = false }) {
  return (
    <View style={styles.partnerGrid}>
      {companies.map((c) => {
        const isSvg = String(c.logo_url || '').toLowerCase().endsWith('.svg');
        return (
          <Pressable
            key={c.id}
            style={styles.partnerCard}
            onPress={() => {
              if (c.slug === 'quarta-caffe') {
                onOpenArticle('stefania-quarta-casa-quarta');
              } else if (c.slug === 'cristiana-vergari-academy') {
                onOpenArticle('cristiana-vergari-yoga-villa-comunale');
              } else if (c.slug === 'simona-quarta') {
                onOpenArticle('simona-quarta-elevation-coach');
              } else if (c.website) {
                Linking.openURL(c.website).catch(() => {});
              }
            }}
          >
            <View style={{ padding: 6, backgroundColor: '#ffffff' }}>
              <SmartImage
                uri={isSvg ? null : resolveMediaUrl(c.logo_url)}
                localSource={isSvg ? BEIN_PARTNER_IMG : null}
                defaultRatio={1.5}
                minRatio={0.95}
                maxRatio={2.4}
                resizeMode="contain"
                bordered={false}
              />
            </View>
            {showName ? (
              <View style={styles.partnerCaption}>
                <Text style={styles.partnerCardName}>{c.name}</Text>
                {c.city ? <Text style={styles.partnerCardCity}>{c.city}</Text> : null}
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

function ArticleCard({ item, dayStatusMap, onPress }) {
  const thumbUri = resolveMediaUrl(firstArticleImage(item));
  const dayStatus = statusForArticle(item, dayStatusMap);
  const isAttrazione = item.type === 'attrazione';
  const subDate =
    item.type === 'evento'
      ? formatDate(item.event_start) || item.location || ''
      : isAttrazione
        ? formatDate(item.event_start) || 'Presente in Villa · Lungo periodo'
        : formatDate(item.published_at || item.updated_at);

  return (
    <Pressable style={styles.articleCard} onPress={onPress}>
      {thumbUri ? (
        <SmartImage
          uri={thumbUri}
          minRatio={isAttrazione ? 0.42 : 0.52}
          maxRatio={2.4}
          resizeMode={isAttrazione ? 'contain' : 'cover'}
          stampStatus={dayStatus}
          style={styles.cardImage}
        />
      ) : null}
      <View style={styles.cardBody}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          <Text style={[styles.badgeSmall, item.type === 'avviso' && styles.badgeSmallAvviso]}>
            {articleTypeLabel(item.type)}
          </Text>
          {dayStatus ? (
            <Text style={[styles.dayStatusBadge, { marginBottom: 5 }]}>
              {statusLabel(dayStatus)}
            </Text>
          ) : null}
        </View>
        <Text style={styles.cardTitle}>{cleanEditorialText(item.title)}</Text>
        {item.subtitle ? (
          <Text style={styles.cardSubtitle}>{cleanEditorialText(item.subtitle)}</Text>
        ) : null}
        {item.body ? (
          <Text style={styles.cardExcerpt} numberOfLines={5}>
            {cleanEditorialText(item.body).replace(/\s+/g, ' ')}
          </Text>
        ) : null}
        {subDate ? <Text style={styles.cardMeta}>{subDate}</Text> : null}
      </View>
    </Pressable>
  );
}

function EditorialFooter({ onSwitchTab, onOpenCollaborate }) {
  return (
    <View style={styles.footerWrap}>
      <Text style={styles.footerTitle}>La Villa Comunale di Lecce</Text>
      <Text style={styles.footerSub}>
        Giardini pubblici Giuseppe Garibaldi · Gestione eventi Andiamo S.r.l.s.
      </Text>

      <View style={styles.footerNavRow}>
        <Pressable onPress={() => onSwitchTab('chi-siamo')}>
          <Text style={styles.footerNavLink}>Chi siamo</Text>
        </Pressable>
        <Text style={styles.footerDot}>·</Text>
        <Pressable onPress={() => onSwitchTab('contatti')}>
          <Text style={styles.footerNavLink}>Contatti</Text>
        </Pressable>
        <Text style={styles.footerDot}>·</Text>
        <Pressable onPress={() => onSwitchTab('recensioni')}>
          <Text style={styles.footerNavLink}>Recensioni</Text>
        </Pressable>
        <Text style={styles.footerDot}>·</Text>
        <Pressable onPress={() => onOpenCollaborate('Richiesta Informazioni')}>
          <Text style={styles.footerNavLink}>Collabora</Text>
        </Pressable>
      </View>

      <View style={styles.footerSocialRow}>
        {SOCIALS.map((s) => (
          <Pressable
            key={s.id}
            style={styles.footerSocialBtn}
            onPress={() => Linking.openURL(s.href).catch(() => {})}
          >
            <Text style={styles.footerSocialText}>{s.name}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(() => {})}>
        <Text style={styles.footerEmail}>{CONTACT_EMAIL}</Text>
      </Pressable>

      <View style={styles.footerLegalRow}>
        <Pressable onPress={() => onSwitchTab('privacy')}>
          <Text style={styles.footerLegalLink}>Privacy Policy</Text>
        </Pressable>
        <Text style={styles.footerDot}>·</Text>
        <Pressable onPress={() => Linking.openURL(COOKIE_POLICY_URL).catch(() => {})}>
          <Text style={styles.footerLegalLink}>Cookie Policy</Text>
        </Pressable>
        <Text style={styles.footerDot}>·</Text>
        <Pressable onPress={() => Linking.openURL(DELETE_ACCOUNT_URL).catch(() => {})}>
          <Text style={styles.footerLegalLink}>Elimina Account</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  topBar: {
    backgroundColor: COLORS.ink,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  burgerBtn: {
    width: 32,
    height: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    flexShrink: 0,
  },
  burgerLine: {
    width: 16,
    height: 1.8,
    backgroundColor: '#ffffff',
  },
  topBarPlace: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    flexShrink: 1,
  },
  topBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flexShrink: 0,
  },
  topBarCollabBtn: {
    backgroundColor: COLORS.red,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  topBarCollabText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  topBarBtn: {
    paddingVertical: 2,
  },
  topBarBtnText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  searchStrip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.paperSoft,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: '#ffffff',
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 14,
    color: COLORS.ink,
  },
  masthead: {
    paddingHorizontal: 10,
    paddingTop: 9,
    paddingBottom: 7,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  mastheadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    gap: 8,
  },
  mastheadTitle: {
    flex: 1,
    fontFamily: SERIF,
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.ink,
    letterSpacing: 0.2,
  },
  mastheadTitleLeft: {
    textAlign: 'right',
  },
  mastheadTitleRight: {
    textAlign: 'left',
  },
  mastheadLogo: {
    width: 44,
    height: 44,
    flexShrink: 0,
  },
  mastheadRule: {
    width: '94%',
    height: 1.5,
    backgroundColor: COLORS.ink,
    marginTop: 5,
  },
  tagline: {
    fontFamily: SANS,
    fontSize: 9.5,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: COLORS.muted,
    marginTop: 4,
  },
  weatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '94%',
    marginTop: 4,
    gap: 6,
  },
  weatherLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#c2b9ac',
  },
  weatherText: {
    fontFamily: SANS,
    fontSize: 10.5,
    color: COLORS.muted,
    flexShrink: 1,
  },
  topNavBar: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: '#ffffff',
  },
  topNavContent: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 4,
    alignItems: 'center',
  },
  topNavItem: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  topNavItemActive: {
    borderColor: COLORS.rule,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.red,
  },
  topNavLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  topNavLabel: {
    fontFamily: SERIF,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.ink,
  },
  topNavLabelActive: {
    color: COLORS.red,
    fontWeight: '700',
  },
  navBadgeDot: {
    backgroundColor: COLORS.red,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 17,
    alignItems: 'center',
  },
  navBadgeDotText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 9.5,
    fontWeight: '700',
  },
  upcomingStrip: {
    marginHorizontal: 8,
    marginTop: 5,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.paperSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  upcomingMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  upcomingBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 1,
  },
  upcomingPill: {
    fontFamily: SANS,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: COLORS.ink,
  },
  upcomingPillToday: {
    color: COLORS.red,
  },
  upcomingTime: {
    fontFamily: SANS,
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.muted,
  },
  dayStatusBadge: {
    backgroundColor: '#b42318',
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
  },
  upcomingLeadTitle: {
    fontFamily: SERIF,
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  upcomingExpandBtn: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  upcomingExpandText: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.ink,
    textTransform: 'uppercase',
  },
  upcomingDrawer: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
  },
  upcomingDrawerRow: {
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  upcomingDrawerDate: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.red,
    textTransform: 'uppercase',
  },
  upcomingDrawerTitle: {
    fontFamily: SERIF,
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  upcomingAllCalBtn: {
    marginTop: 7,
    alignItems: 'center',
    paddingVertical: 5,
  },
  upcomingAllCalText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ink,
    textTransform: 'uppercase',
    textDecorationLine: 'underline',
  },
  bodyFrame: {
    flex: 1,
    marginHorizontal: 8,
    marginTop: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 34,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    color: COLORS.red,
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 6,
  },
  mutedText: {
    color: COLORS.muted,
    textAlign: 'center',
    fontSize: 13,
  },
  retryBtn: {
    marginTop: 12,
    backgroundColor: COLORS.ink,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  retryBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  kicker: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: COLORS.red,
    marginBottom: 4,
  },
  sectionHead: {
    fontFamily: SERIF,
    fontSize: 15,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.ink,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#9a9084',
    paddingVertical: 7,
    marginTop: 8,
    marginBottom: 12,
  },
  homeAvvisiBlock: {
    marginBottom: 14,
  },
  homeAvvisiHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.red,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  homeAvvisiHeadText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  homeAvvisiAllLink: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  avvisoCard: {
    borderWidth: 1.5,
    borderColor: COLORS.red,
    backgroundColor: '#fff9f8',
    padding: 12,
    marginBottom: 10,
  },
  avvisoMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  avvisoBadge: {
    backgroundColor: COLORS.red,
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  avvisoDate: {
    fontFamily: SANS,
    fontSize: 11,
    color: COLORS.muted,
  },
  avvisoTitle: {
    fontFamily: SERIF,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.ink,
    lineHeight: 25,
  },
  avvisoSubtitle: {
    fontFamily: SERIF,
    fontStyle: 'italic',
    fontSize: 14.5,
    color: COLORS.red,
    marginTop: 3,
  },
  avvisoExcerpt: {
    fontFamily: SERIF,
    fontSize: 14.5,
    lineHeight: 21,
    color: COLORS.ink,
    marginTop: 6,
  },
  avvisoReadMore: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.red,
    marginTop: 8,
  },
  spotlightCard: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    marginBottom: 16,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  spotlightPosterWrap: {
    backgroundColor: '#0d3322',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ink,
  },
  spotlightCopy: {
    padding: 12,
    minWidth: 0,
  },
  spotlightTitle: {
    fontFamily: SERIF,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 5,
  },
  spotlightText: {
    fontFamily: SANS,
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.ink,
    marginBottom: 12,
  },
  spotlightLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  spotlightActionBtn: {
    backgroundColor: COLORS.ink,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  spotlightActionText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: '#ffffff',
  },
  spotlightActionOutline: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
  spotlightActionOutlineText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: COLORS.ink,
  },
  heroCard: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingBottom: 14,
    marginBottom: 14,
  },
  heroTitle: {
    fontFamily: SERIF,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.ink,
    lineHeight: 27,
    marginBottom: 5,
  },
  heroDeck: {
    fontFamily: SERIF,
    fontStyle: 'italic',
    fontSize: 15,
    color: COLORS.muted,
    marginBottom: 8,
  },
  videoStripBtn: {
    backgroundColor: COLORS.ink,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  videoStripText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    textAlign: 'center',
  },
  adSlotBox: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.paperSoft,
    padding: 8,
    marginBottom: 14,
  },
  adSlotLabel: {
    fontFamily: SANS,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: COLORS.muted,
    marginBottom: 6,
  },
  sponsorsSection: {
    marginBottom: 12,
  },
  homeVideosSection: {
    marginBottom: 12,
  },
  homeVideosRow: {
    gap: 10,
    paddingBottom: 4,
  },
  homeVideoCard: {
    width: 245,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.paperSoft,
    padding: 11,
    justifyContent: 'space-between',
  },
  homeVideoTitle: {
    fontFamily: SERIF,
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 10,
    lineHeight: 20,
  },
  homeVideoBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  partnerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  partnerCard: {
    width: '48.5%',
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  partnerCaption: {
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
    alignItems: 'center',
  },
  partnerCardName: {
    fontFamily: SERIF,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.ink,
    textAlign: 'center',
  },
  partnerCardCity: {
    fontFamily: SANS,
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  articleCard: {
    paddingBottom: 14,
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  cardImage: {
    marginBottom: 9,
  },
  cardBody: {
    width: '100%',
    minWidth: 0,
  },
  badgeSmall: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: COLORS.red,
    color: COLORS.red,
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    marginBottom: 5,
  },
  badgeSmallAvviso: {
    backgroundColor: COLORS.red,
    color: '#ffffff',
  },
  cardTitle: {
    fontFamily: SERIF,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.ink,
    lineHeight: 23,
  },
  cardSubtitle: {
    fontFamily: SERIF,
    fontStyle: 'italic',
    fontSize: 14,
    color: COLORS.muted,
    marginTop: 4,
    lineHeight: 19,
  },
  cardExcerpt: {
    fontFamily: SERIF,
    fontSize: 14.5,
    color: COLORS.ink,
    marginTop: 6,
    lineHeight: 21,
  },
  cardMeta: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.red,
    marginTop: 5,
  },
  allEventsBtn: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingVertical: 11,
    paddingHorizontal: 10,
    alignItems: 'center',
    marginBottom: 14,
    backgroundColor: '#ffffff',
  },
  allEventsBtnText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: COLORS.ink,
    textAlign: 'center',
  },
  communityBox: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.paperSoft,
    padding: 14,
    marginTop: 6,
    marginBottom: 12,
  },
  communityTitle: {
    fontFamily: SERIF,
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 4,
  },
  communityText: {
    fontFamily: SERIF,
    fontSize: 14.5,
    lineHeight: 20,
    color: COLORS.muted,
    marginBottom: 10,
  },
  catChipsRow: {
    gap: 7,
    paddingBottom: 12,
  },
  catChip: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingHorizontal: 11,
    paddingVertical: 6,
    backgroundColor: '#ffffff',
  },
  catChipActive: {
    backgroundColor: COLORS.red,
    borderColor: COLORS.red,
  },
  catChipText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.ink,
  },
  catChipTextActive: {
    color: '#ffffff',
  },
  calCard: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    marginBottom: 12,
    backgroundColor: '#ffffff',
  },
  calHeader: {
    backgroundColor: COLORS.ink,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  calHeaderTitle: {
    fontFamily: SERIF,
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: '#ffffff',
  },
  calHeaderSub: {
    fontFamily: SANS,
    fontSize: 11,
    color: '#dcd4c8',
    marginTop: 1,
  },
  calRow: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    minWidth: 0,
  },
  calRowToday: {
    backgroundColor: '#fff6f5',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.red,
  },
  calRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  calTopLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 4,
  },
  calDateGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  todayTag: {
    backgroundColor: COLORS.red,
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 9,
    fontWeight: '700',
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  calDates: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.red,
  },
  calTimeBadge: {
    fontFamily: SANS,
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  calPill: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.paperSoft,
    paddingHorizontal: 6,
    paddingVertical: 1,
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.ink,
  },
  calTitle: {
    fontFamily: SERIF,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
    lineHeight: 20,
  },
  calDetail: {
    fontFamily: SANS,
    fontSize: 12.5,
    color: COLORS.muted,
    marginTop: 2,
    lineHeight: 17,
  },
  calThumbWrap: {
    width: 52,
    height: 52,
    borderWidth: 1,
    borderColor: COLORS.rule,
    overflow: 'hidden',
    flexShrink: 0,
  },
  calThumbImg: {
    width: '100%',
    height: '100%',
  },
  posterModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 13, 0.9)',
    justifyContent: 'center',
    padding: 16,
  },
  posterModalCard: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: COLORS.ink,
    overflow: 'hidden',
  },
  posterModalImg: {
    width: '100%',
    height: 430,
    backgroundColor: '#141210',
  },
  posterModalClose: {
    backgroundColor: COLORS.ink,
    paddingVertical: 11,
    alignItems: 'center',
  },
  posterModalCloseText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  footerWrap: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 2,
    borderTopColor: COLORS.ink,
    alignItems: 'center',
  },
  footerTitle: {
    fontFamily: SERIF,
    fontSize: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.ink,
  },
  footerSub: {
    fontFamily: SANS,
    fontSize: 11.5,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 10,
  },
  footerNavRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 10,
  },
  footerNavLink: {
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.ink,
    textTransform: 'uppercase',
  },
  footerDot: {
    color: COLORS.muted,
  },
  footerSocialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 10,
  },
  footerSocialBtn: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  footerSocialText: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.ink,
    textTransform: 'uppercase',
  },
  footerEmail: {
    fontFamily: SERIF,
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.red,
    marginBottom: 8,
  },
  footerLegalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  footerLegalLink: {
    fontFamily: SANS,
    fontSize: 11,
    color: COLORS.muted,
    textDecorationLine: 'underline',
  },
});
