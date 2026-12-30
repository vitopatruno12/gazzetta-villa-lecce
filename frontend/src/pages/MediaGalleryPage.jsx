import { useEffect, useMemo, useRef, useState } from 'react';
import { Col, Container, Row, Spinner } from 'react-bootstrap';
import { Link, useSearchParams } from 'react-router-dom';
import { apiGet } from '../api/client';
import FacebookVideo, { videoPosterOf } from '../components/FacebookVideo';
import PageAside from '../components/PageAside';
import SeoHead, { SITE_URL } from '../components/SeoHead';
import { getOrderedSidebarVideoEntries } from '../data/contentSort';
import {
  EVENT_CATEGORIES,
  categoryLabelOf,
  inferCategoriesForArticle,
} from '../data/eventsCalendar';
import { PROJECT_PATH, PROJECT_PHOTOS_PATH, PROJECT_VIDEO } from '../data/project';

export const GIOSTRE_MEDIA_CATEGORY = {
  id: 'giostre',
  label: 'Attrazioni & Divertimento · Giostre',
  shortLabel: 'Giostre & Attrazioni',
};

export const MEDIA_FILTERS = [
  { id: 'tutti', label: 'Tutte le foto e i video', shortLabel: 'Tutto' },
  { id: 'video', label: 'Video degli eventi e della Villa', shortLabel: 'Video' },
  GIOSTRE_MEDIA_CATEGORY,
  ...EVENT_CATEGORIES.filter((cat) => cat.id !== 'tutti'),
];

const BAND_ALBUM_SLUGS = new Set([
  'the-dytt',
  'nitecity',
  'metropolitan-trio-christmas',
]);

const CUSTOM_ALBUM_EVENTS = {
  'cristiana-vergari-yoga-villa-comunale': {
    thumbSrc: '/eventi/yoga-cristiana-vergari/holistic-walking.jpg',
    isLogoFit: true,
    kickerKind: 'Scheda Attività',
    posterKicker: 'Logo ufficiale',
    fotoTabLabel: 'Foto',
    videoTabLabel: 'Video',
    hintText:
      'Seleziona qui sotto Foto oppure Video per consultare la locandina con il calendario lezioni e tutte le immagini di Yoga, Pilates, Holistic Yoga Walking & Yoga Bambini.',
    linkLabel: 'Vai all’approfondimento dell’attività →',
    emptyFotoTitle: 'Foto in arrivo',
    emptyFotoText: 'Le foto delle attività verranno caricate qui.',
    emptyVideoTitle: 'Video in arrivo',
    emptyVideoText: 'I video delle lezioni e degli appuntamenti in Villa verranno caricati qui.',
  },
  'mercatini-di-natale-in-villa': {
    thumbSrc: '/eventi/mercatini-artigianato/logo-mercatini.jpg',
    isLogoFit: true,
    kickerKind: 'Scheda Mercatini',
    posterKicker: 'Logo ufficiale',
    fotoTabLabel: 'Foto',
    videoTabLabel: 'Video',
    hintText:
      'Seleziona qui sotto Foto oppure Video per consultare gli stand, le creazioni artigianali e i momenti dei Mercatini dell’Artigianato Salentino in Villa Comunale.',
    linkLabel: 'Vai alla scheda dei Mercatini →',
    emptyFotoTitle: 'Foto dei mercatini in arrivo',
    emptyFotoText: 'Le foto degli stand e delle esposizioni artigianali verranno caricate qui.',
    emptyVideoTitle: 'Video dei mercatini in arrivo',
    emptyVideoText: 'I video dei Mercatini dell’Artigianato Salentino verranno caricati qui.',
  },
  'stefania-quarta-casa-quarta': {
    thumbSrc: '/eventi/quarta-stefania/logo.png',
    isLogoFit: true,
    kickerKind: 'Presepe Contemporaneo · Stefania Quarta',
    posterKicker: 'Logo ufficiale',
    fotoTabLabel: 'Foto',
    videoTabLabel: 'Video',
    hintText:
      'Seleziona qui sotto Foto oppure Video per scoprire gli scatti, l’allestimento e i contenuti dedicati al Presepe Contemporaneo curato da Stefania Quarta (Quarta Store & Casa Quarta) nella Villa Comunale di Lecce.',
    linkLabel: 'Vai alla scheda del Presepe Contemporaneo · Stefania Quarta →',
    emptyFotoTitle: 'Foto del Presepe Contemporaneo in arrivo',
    emptyFotoText:
      'Le foto del Presepe Contemporaneo curato da Stefania Quarta in Villa Comunale verranno caricate qui.',
    emptyVideoTitle: 'Video del Presepe Contemporaneo in arrivo',
    emptyVideoText:
      'I video del Presepe Contemporaneo curato da Stefania Quarta verranno caricati qui.',
  },
  'simona-quarta-elevation-coach': {
    thumbSrc: '/eventi/simona-quarta/logo.png',
    isLogoFit: true,
    kickerKind: 'Sport e Crescita · Simona Quarta',
    posterKicker: 'Logo ufficiale',
    fotoTabLabel: 'Foto',
    videoTabLabel: 'Video',
    hintText:
      'Seleziona qui sotto Foto oppure Video per scoprire le locandine degli incontri in Villa, il metodo Stabilità in Campo™ e i percorsi di Leadership Realizzativa applicata allo Sport con Simona Quarta · Elevation™ Coach.',
    linkLabel: 'Vai alla pagina di Simona Quarta · Elevation™ Coach →',
    emptyFotoTitle: 'Foto degli incontri in arrivo',
    emptyFotoText:
      'Le foto degli appuntamenti di Sport e Crescita con Simona Quarta in Villa Comunale verranno caricate qui.',
    emptyVideoTitle: 'Video in arrivo',
    emptyVideoText:
      'I video degli incontri con Simona Quarta · Elevation™ Coach verranno caricati qui.',
  },
  'villaggio-di-babbo-natale': {
    thumbSrc: '/eventi/villaggio-babbo-natale/locandina.jpg',
    isLogoFit: false,
    kickerKind: 'Scheda Evento',
    posterKicker: 'Locandina ufficiale',
    fotoTabLabel: 'Foto',
    videoTabLabel: 'Video',
    hintText:
      'Seleziona qui sotto Foto oppure Video per consultare i momenti, gli allestimenti e i video de Il Villaggio di Babbo Natale in Villa Comunale.',
    linkLabel: 'Vai alla scheda del Villaggio di Babbo Natale →',
    emptyFotoTitle: 'Foto del Villaggio in arrivo',
    emptyFotoText: 'Le foto de Il Villaggio di Babbo Natale (23–27 dicembre) verranno caricate qui.',
    emptyVideoTitle: 'Video del Villaggio in arrivo',
    emptyVideoText: 'I video de Il Villaggio di Babbo Natale verranno caricati qui.',
  },
  'laboratorio-cartapesta-e-argilla': {
    thumbSrc: '/eventi/villa-lab/locandina.jpg',
    isLogoFit: false,
    kickerKind: 'Laboratori Creativi · Villa Lab',
    posterKicker: 'Locandina ufficiale',
    fotoTabLabel: 'Foto laboratori',
    videoTabLabel: 'Video',
    hintText:
      'Seleziona qui sotto Foto laboratori oppure Video per sfogliare tutti gli scatti dei laboratori creativi per bambini (legno, cartapesta, creta e La Calza Incalza) in Villa Comunale.',
    linkLabel: 'Vai alla scheda dei Laboratori Creativi (Villa Lab) →',
    emptyFotoTitle: 'Foto dei laboratori in arrivo',
    emptyFotoText: 'Le foto dei laboratori creativi di Villa Lab verranno caricate qui.',
    emptyVideoTitle: 'Video dei laboratori in arrivo',
    emptyVideoText: 'I video di Villa Lab verranno caricati qui.',
  },
  'laboratorio-palline-di-natale': {
    thumbSrc: '/eventi/laboratorio-palline-natale/locandina.jpg',
    isLogoFit: false,
    kickerKind: 'Laboratorio per Bambini · Natale in Villa',
    posterKicker: 'Locandina ufficiale',
    fotoTabLabel: 'Foto laboratorio',
    videoTabLabel: 'Video',
    hintText:
      'Seleziona qui sotto Foto laboratorio oppure Video per consultare la locandina, gli scatti delle creazioni dei bambini e L’Albero di Natale dei Bambini in Villa Comunale.',
    linkLabel: 'Vai alla scheda del Laboratorio di Palline di Natale →',
    emptyFotoTitle: 'Foto del laboratorio in arrivo',
    emptyFotoText:
      'Le foto del Laboratorio di Palline di Natale e de L’Albero di Natale dei Bambini verranno caricate qui.',
    emptyVideoTitle: 'Video del laboratorio in arrivo',
    emptyVideoText:
      'I video del Laboratorio di Palline di Natale per bambini verranno caricati qui.',
  },
};

const EVENT_PRIORITY = [
  'un-natale-in-villa',
  'laboratorio-palline-di-natale',
  'musica-live-e-jam-session',
  'villaggio-di-babbo-natale',
  'the-dytt',
  'nitecity',
  'metropolitan-trio-christmas',
  'cristiana-vergari-yoga-villa-comunale',
  'spettacolo-con-i-falchi',
  'laboratorio-cartapesta-e-argilla',
  'mercatini-di-natale-in-villa',
  'stefania-quarta-casa-quarta',
  'simona-quarta-elevation-coach',
  'la-prossima-mossa-e-tua-my5nayry',
  'elevation-coach-mxpyf80q',
  'festa-immacolata-villa-comunale',
  'runcore-christmas-run',
  'passeggiata-con-i-pony',
];

function parseJsonArray(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function isAlbumCardEvent(ev, cats) {
  if (!ev) return false;
  if (CUSTOM_ALBUM_EVENTS[ev.slug]) return true;
  const hasAnyCover = Boolean(ev.cover_url || parseJsonArray(ev.cover_urls).length > 0);
  if (!hasAnyCover) return false;
  if (BAND_ALBUM_SLUGS.has(ev.slug)) return true;
  // Tutte le schede evento pubblicate con locandina usano la card Archivio col carosello locandine
  if (ev.type === 'evento' || ev.type === 'attrazione') return true;
  return cats.length === 1 && cats[0] === 'musica';
}

function formatBandBadge(posterCount, photoCount, videoCount, fallback = 'Locandina') {
  const parts = [];
  if (posterCount > 1) parts.push(`${posterCount} locandine`);
  if (photoCount > 0) parts.push(`${photoCount} foto`);
  if (videoCount > 0) parts.push(`${videoCount} video`);
  return parts.length > 0 ? parts.join(' · ') : fallback;
}

function VideoPlayer({ url, poster, title, autoPlay = false }) {
  if (!url) return null;
  return <FacebookVideo url={url} poster={poster} title={title} autoPlay={autoPlay} />;
}

export default function MediaGalleryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawCategory = searchParams.get('categoria') || 'tutti';
  const activeFilter = MEDIA_FILTERS.some((f) => f.id === rawCategory) ? rawCategory : 'tutti';

  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lightboxState, setLightboxState] = useState(null); // { list: [{src, title, catLabel, slug}], index }
  const [videoModalState, setVideoModalState] = useState(null); // { list: [...videos], index }
  const [activeBandAlbum, setActiveBandAlbum] = useState(null);
  const [modalPosterIdx, setModalPosterIdx] = useState(0);
  const [bandMediaTab, setBandMediaTab] = useState('foto');
  const [selectedBandVideo, setSelectedBandVideo] = useState(null);
  const [bandVideoAutoPlay, setBandVideoAutoPlay] = useState(false);
  const bandVideoPlayerRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    apiGet('/api/articles?limit=150')
      .then((rows) => setArticles(Array.isArray(rows) ? rows : []))
      .catch(() => setArticles([]))
      .finally(() => setLoading(false));
  }, []);

  const orderedEvents = useMemo(() => {
    const events = articles.filter(
      (a) =>
        (a.type === 'evento' || a.type === 'attrazione') &&
        a.slug !== 'trh-this' &&
        a.slug !== 'video-sidebar-home'
    );
    return [...events].sort((a, b) => {
      const ia = EVENT_PRIORITY.indexOf(a.slug);
      const ib = EVENT_PRIORITY.indexOf(b.slug);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });
  }, [articles]);

  const allVideos = useMemo(() => {
    const list = [];
    const seenUrls = new Set();
    const VIDEO_ORDER = ['video-sidebar-home', 'un-natale-in-villa', 'laboratorio-cartapesta-e-argilla'];
    const sortedForVideo = [...articles].sort((a, b) => {
      const ia = VIDEO_ORDER.indexOf(a.slug);
      const ib = VIDEO_ORDER.indexOf(b.slug);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });

    for (const art of sortedForVideo) {
      const isSidebarList = art.slug === 'video-sidebar-home';
      const orderedSidebarEntries = isSidebarList
        ? getOrderedSidebarVideoEntries(art, articles, { galleryStyle: true })
        : [];
      const arrUrls = parseJsonArray(art.video_urls);
      const mainUrl = art.video_url ? String(art.video_url).trim() : '';
      const artVideoUrls = isSidebarList
        ? orderedSidebarEntries.map((e) => e.url)
        : (mainUrl && !arrUrls.includes(mainUrl) ? [mainUrl, ...arrUrls] : arrUrls).filter(Boolean);
      const cats = isSidebarList
        ? []
        : art.type === 'attrazione'
          ? ['giostre']
          : art.type === 'evento'
            ? inferCategoriesForArticle(art)
            : [];
      const isNatale = art.slug === 'un-natale-in-villa';
      const isBandClip = !isSidebarList && isAlbumCardEvent(art, cats);
      const artPrimaryCover =
        parseJsonArray(art.cover_urls)[0] || art.cover_url || undefined;

      artVideoUrls.forEach((vUrl, vIdx) => {
        if (seenUrls.has(vUrl)) return;
        seenUrls.add(vUrl);
        const hasCoverAndVideo = Boolean(artPrimaryCover && vUrl);
        let itemTitle = art.title;
        if (isSidebarList) {
          itemTitle = orderedSidebarEntries[vIdx]?.title || `Video dalla Villa Comunale · ${vIdx + 1}`;
        } else if (isNatale) {
          itemTitle = `${art.title} · Un mese pieno di spettacoli`;
        } else if (artVideoUrls.length > 1) {
          itemTitle = `${art.title} · Video serata ${vIdx + 1}`;
        }

        const primaryCatLabel = isSidebarList
          ? 'La Villa'
          : cats[0] === 'giostre'
            ? GIOSTRE_MEDIA_CATEGORY.shortLabel
            : cats[0]
              ? categoryLabelOf(cats[0])
              : 'La Villa';

        list.push({
          id: `art-video-${art.id}-${vIdx}`,
          isBandClip,
          isSidebarVideo: isSidebarList,
          title: itemTitle,
          subtitle: isSidebarList
            ? 'Video pubblicato dalla Villa Comunale di Lecce.'
            : isNatale
              ? 'Dal 5 dicembre al 6 gennaio in Villa Comunale: musica dal vivo, mercatini, spettacoli e attività per famiglie.'
              : art.subtitle || 'Servizio video e approfondimento dalla Villa Comunale di Lecce',
          videoUrl: vUrl,
          posterUrl: videoPosterOf(vUrl) || (!isSidebarList ? artPrimaryCover : undefined),
          badgeLabel: primaryCatLabel,
          to: isSidebarList
            ? '/foto?categoria=video'
            : hasCoverAndVideo
              ? `/articolo/${art.slug}#video`
              : `/articolo/${art.slug}`,
          linkLabel: isSidebarList
            ? 'Tutti i video →'
            : art.type === 'evento'
              ? 'Vai all’evento →'
              : 'Leggi l’articolo →',
          kicker: isSidebarList
            ? 'Video in Evidenza · La Villa'
            : primaryCatLabel,
          categories: cats,
        });
      });
    }

    if (!seenUrls.has(PROJECT_VIDEO)) {
      list.push({
        id: 'project-video-garibaldi',
        title: 'Giardini pubblici Giuseppe Garibaldi · Il nuovo volto della Villa',
        subtitle:
          'Video ufficiale di presentazione degli spazi per eventi, mercatini, laboratori, ludoteca, bar e aree verdi.',
        videoUrl: PROJECT_VIDEO,
        posterUrl: videoPosterOf(PROJECT_VIDEO) || '/progetto/slide-01.jpg',
        badgeLabel: 'Il Progetto',
        to: PROJECT_PATH,
        linkLabel: 'Scopri il progetto →',
        kicker: 'Video Ufficiale · La Villa',
        categories: [],
      });
    }

    return list;
  }, [articles]);

  const allPhotos = useMemo(() => {
    const items = [];
    const globalSeen = new Set();

    for (const ev of orderedEvents) {
      const cats =
        ev.type === 'attrazione'
          ? ['giostre']
          : inferCategoriesForArticle(ev);
      const primaryCat = cats[0] || 'musica';
      const resolvedPrimaryLabel =
        primaryCat === 'giostre'
          ? GIOSTRE_MEDIA_CATEGORY.shortLabel
          : categoryLabelOf(primaryCat);

      if (isAlbumCardEvent(ev, cats)) {
        const customCfg = CUSTOM_ALBUM_EVENTS[ev.slug] || null;
        const explicitCovers = parseJsonArray(ev.cover_urls);
        // Le locandine caricate da Admin hanno sempre la priorità in testa al carosello
        const posters = [
          ...new Set(
            (explicitCovers.length > 0
              ? [...explicitCovers, ev.cover_url]
              : [ev.cover_url, ...(customCfg?.thumbSrc ? [customCfg.thumbSrc] : [])]
            ).filter(Boolean)
          ),
        ];
        const cardThumb = posters[0] || ev.cover_url || customCfg?.thumbSrc || '';
        const serataPhotos = parseJsonArray(ev.gallery_urls).filter(
          (u) =>
            u &&
            !posters.includes(u) &&
            !(ev.slug === 'un-natale-in-villa' && u.includes('calendario-natale-ufficiale'))
        );
        const serataVideos = [
          ...new Set([ev.video_url, ...parseJsonArray(ev.video_urls)].filter(Boolean)),
        ];
        items.push({
          id: `band-album-${ev.id}`,
          src: cardThumb,
          posters,
          isBandAlbum: true,
          isPosterFit: !customCfg?.isLogoFit,
          isLogoFit: Boolean(customCfg?.isLogoFit),
          albumMeta: customCfg,
          badgeLabel: formatBandBadge(
            posters.length,
            serataPhotos.length,
            serataVideos.length,
            customCfg?.isLogoFit ? 'Scheda' : 'Locandina'
          ),
          serataPhotos,
          serataVideos,
          eventSlug: ev.slug,
          eventTitle: ev.title,
          eventSubtitle: ev.subtitle || '',
          location: ev.location || 'Villa Comunale di Lecce',
          categories: cats,
          primaryCategory: primaryCat,
          primaryCategoryLabel: resolvedPrimaryLabel,
          indexInEvent: 1,
          totalInEvent: 1,
        });
        continue;
      }

      const rawUrls = [ev.cover_url, ...parseJsonArray(ev.gallery_urls)].filter(Boolean);
      const uniqueForEvent = [...new Set(rawUrls)];

      uniqueForEvent.forEach((src, idx) => {
        const dedupKey = `${ev.slug}::${src}`;
        if (globalSeen.has(dedupKey)) return;
        globalSeen.add(dedupKey);
        const isCalendarPoster =
          src.includes('calendario-natale-ufficiale') ||
          (ev.slug === 'un-natale-in-villa' && src !== ev.cover_url);
        const isNataleMainPoster = ev.slug === 'un-natale-in-villa' && !isCalendarPoster;
        items.push({
          id: `${ev.id}-${idx}`,
          src,
          isBandAlbum: false,
          isPosterFit: false,
          eventSlug: ev.slug,
          eventTitle: ev.title,
          eventSubtitle: ev.subtitle || '',
          location: ev.location || 'Villa Comunale di Lecce',
          categories: cats,
          primaryCategory: primaryCat,
          primaryCategoryLabel: isCalendarPoster
            ? 'Calendario'
            : isNataleMainPoster
              ? ''
              : resolvedPrimaryLabel,
          indexInEvent: idx + 1,
          totalInEvent: uniqueForEvent.length,
        });
      });
    }

    return items;
  }, [orderedEvents]);

  const filteredVideos = useMemo(() => {
    if (activeFilter === 'video') return allVideos;
    if (activeFilter === 'tutti') return allVideos.filter((v) => !v.isBandClip);
    // Nelle singole categorie i video restano dentro le rispettive schede sezione senza matrice duplicata sotto
    return [];
  }, [allVideos, activeFilter]);

  const displayedVideos = useMemo(() => filteredVideos, [filteredVideos]);

  const filteredPhotos = useMemo(() => {
    if (activeFilter === 'video') return [];
    if (activeFilter === 'tutti') return allPhotos;
    return allPhotos.filter((p) => p.categories.includes(activeFilter));
  }, [allPhotos, activeFilter]);

  const groupedPhotoSections = useMemo(() => {
    if (activeFilter !== 'tutti') return [];
    const cats = [GIOSTRE_MEDIA_CATEGORY, ...EVENT_CATEGORIES.filter((c) => c.id !== 'tutti')];
    return cats
      .map((cat) => {
        const photos = allPhotos.filter((p) => p.primaryCategory === cat.id);
        return {
          ...cat,
          photos,
        };
      })
      .filter((sec) => sec.photos.length > 0);
  }, [allPhotos, activeFilter]);

  const regularLightboxPool = useMemo(() => {
    const source =
      activeFilter === 'tutti'
        ? groupedPhotoSections.flatMap((sec) => sec.photos)
        : filteredPhotos;
    return source.filter((item) => !item.isBandAlbum);
  }, [activeFilter, groupedPhotoSections, filteredPhotos]);

  useEffect(() => {
    setLightboxState(null);
    setVideoModalState(null);
    setActiveBandAlbum(null);
  }, [activeFilter]);

  useEffect(() => {
    if (!lightboxState && !videoModalState && !activeBandAlbum) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (videoModalState) {
          setVideoModalState(null);
        } else if (lightboxState) {
          setLightboxState(null);
        } else {
          setActiveBandAlbum(null);
        }
        return;
      }
      if (videoModalState && videoModalState.list.length > 1) {
        if (e.key === 'ArrowRight') {
          setVideoModalState((prev) =>
            prev ? { ...prev, index: (prev.index + 1) % prev.list.length } : null
          );
        }
        if (e.key === 'ArrowLeft') {
          setVideoModalState((prev) =>
            prev
              ? { ...prev, index: (prev.index - 1 + prev.list.length) % prev.list.length }
              : null
          );
        }
        return;
      }
      if (lightboxState && lightboxState.list.length > 1) {
        if (e.key === 'ArrowRight') {
          setLightboxState((prev) =>
            prev ? { ...prev, index: (prev.index + 1) % prev.list.length } : null
          );
        }
        if (e.key === 'ArrowLeft') {
          setLightboxState((prev) =>
            prev
              ? { ...prev, index: (prev.index - 1 + prev.list.length) % prev.list.length }
              : null
          );
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxState, videoModalState, activeBandAlbum]);

  function selectFilter(id) {
    if (!id || id === 'tutti') {
      setSearchParams({});
    } else {
      setSearchParams({ categoria: id });
    }
  }

  function handleOpenCard(photo, initialTab = 'foto', initialPosterIndex = 0) {
    if (photo.isBandAlbum) {
      setBandMediaTab(initialTab);
      setModalPosterIdx(initialPosterIndex || 0);
      setSelectedBandVideo(photo.serataVideos?.[0] || null);
      setBandVideoAutoPlay(initialTab === 'video');
      setActiveBandAlbum(photo);
      return;
    }
    const list = regularLightboxPool.map((p) => ({
      id: p.id,
      src: p.src,
      eventTitle: p.eventTitle,
      eventSlug: p.eventSlug,
      primaryCategoryLabel: p.primaryCategoryLabel,
    }));
    const idx = list.findIndex((item) => item.id === photo.id);
    if (idx !== -1) {
      setLightboxState({ list, index: idx });
    }
  }

  function openBandImageZoom(band, clickedSrc) {
    const bandPosters = band.posters?.length ? band.posters : [band.src].filter(Boolean);
    const allBandImages = [...bandPosters, ...band.serataPhotos].filter(Boolean);
    const firstCaption = band.isLogoFit ? 'Logo' : 'Locandina';
    const itemWord = band.albumMeta?.fotoTabLabel ? 'Foto' : 'Foto serata';
    const list = allBandImages.map((imgSrc, idx) => {
      const isPosterItem = idx < bandPosters.length;
      const posterSuffix =
        bandPosters.length > 1
          ? `${firstCaption} ${idx + 1}/${bandPosters.length}`
          : firstCaption;
      return {
        id: `${band.id}-zoom-${idx}`,
        src: imgSrc,
        eventTitle: isPosterItem
          ? `${band.eventTitle} · ${posterSuffix}`
          : `${band.eventTitle} · ${itemWord} ${idx - bandPosters.length + 1}`,
        eventSlug: band.eventSlug,
        primaryCategoryLabel: band.primaryCategoryLabel,
      };
    });
    const startIdx = Math.max(0, allBandImages.indexOf(clickedSrc));
    setLightboxState({ list, index: startIdx });
  }

  const activeFilterObj = MEDIA_FILTERS.find((f) => f.id === activeFilter) || MEDIA_FILTERS[0];
  const canonicalPath =
    activeFilter === 'tutti' ? '/foto' : `/foto?categoria=${encodeURIComponent(activeFilter)}`;

  const activeLightboxItem =
    lightboxState && lightboxState.list[lightboxState.index]
      ? lightboxState.list[lightboxState.index]
      : null;

  const activeVideoModalItem =
    videoModalState && videoModalState.list[videoModalState.index]
      ? videoModalState.list[videoModalState.index]
      : null;

  const isCategoryFilter = activeFilter !== 'tutti' && activeFilter !== 'video';

  const renderVideoMatrixSection = () => {
    if (!displayedVideos.length) return null;
    const heading =
      activeFilter === 'video'
        ? `Tutti i Video (${filteredVideos.length})`
        : `Video dalla Villa (${displayedVideos.length})`;

    return (
      <section className="media-section" aria-label="Video degli eventi e della Villa">
        <div className="media-section-head">
          <h2 className="section-head mb-0">{heading}</h2>
          {activeFilter !== 'video' && (
            <button
              type="button"
              className="media-see-all-btn"
              onClick={() => selectFilter('video')}
            >
              Tutti i video ({allVideos.length}) →
            </button>
          )}
        </div>

        <div className="media-photo-grid media-video-grid">
          {displayedVideos.map((video, vIdx) => (
            <MediaVideoMatrixCard
              key={video.id}
              video={video}
              index={vIdx}
              total={displayedVideos.length}
              onPlay={() =>
                setVideoModalState({
                  list: displayedVideos,
                  index: vIdx,
                })
              }
            />
          ))}
        </div>
      </section>
    );
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${activeFilterObj.label} – Eventi della Villa Comunale di Lecce`,
    description:
      'Galleria fotografica e video degli eventi della Villa Comunale Giuseppe Garibaldi di Lecce: Natale in Villa, passeggiate con pony, volo con rapaci, serate musicali e jam session, mercatini, laboratori e yoga.',
    url: `${SITE_URL}${canonicalPath}`,
  };

  const galleryBreadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Foto e Video degli Eventi', path: '/foto' },
    ...(activeFilter !== 'tutti' ? [{ name: activeFilterObj.shortLabel, path: canonicalPath }] : []),
  ];

  return (
    <Container className="py-4 sheet-section media-gallery-page">
      <SeoHead
        title={`${activeFilterObj.label} – Foto e Video Eventi della Villa Comunale di Lecce`}
        description="Tutte le foto e i video degli eventi della Villa Comunale Giuseppe Garibaldi di Lecce: serate musicali e jam session, passeggiate con pony, volo con rapaci, mercatini dell’artigianato, laboratori Villa Lab, yoga e Natale in Villa."
        keywords="foto eventi della Villa Comunale Lecce, video Villa Comunale Lecce, foto passeggiate con pony Lecce, foto volo con rapaci Lecce, video serate musicali jam session Lecce, foto The Dytt Lecce, galleria Natale in Villa, foto mercatini di Natale Lecce"
        canonicalPath={canonicalPath}
        jsonLd={jsonLd}
        breadcrumbs={galleryBreadcrumbs}
      />

      <Row className="g-4 sheet-frame">
        <Col lg={8} className="sheet-main">
          <header className="section-banner">
            <div className="section-kicker">Archivio Multimediale · Giardini Giuseppe Garibaldi</div>
            <h1 className="page-title">
              {activeFilter === 'tutti'
                ? 'Foto e Video degli Eventi'
                : activeFilterObj.label}
            </h1>
            <p className="media-gallery-lead">
              Raccolta fotografica e video di tutti gli appuntamenti, le cover band, i concerti dal
              vivo, i mercatini artigianali, i laboratori creativi e le attività settimanali che
              animano la Villa Comunale di Lecce.
            </p>
            <p className="media-project-hint">
              Cerchi le planimetrie e le tavole architettoniche di riqualificazione?{' '}
              <Link to={PROJECT_PHOTOS_PATH}>Vai a Foto del progetto →</Link>
            </p>
          </header>

          <div className="media-filter-bar" role="navigation" aria-label="Filtra foto e video per categoria">
            <div className="media-filter-pills">
              {MEDIA_FILTERS.map((filter) => {
                const isActive = activeFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    className={`media-filter-pill${isActive ? ' is-active' : ''}`}
                    onClick={() => selectFilter(filter.id)}
                  >
                    {filter.id === 'video' ? `▶ ${filter.shortLabel}` : filter.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="py-5 text-center">
              <Spinner animation="border" />
            </div>
          ) : (
            <>
              {/* Su "Tutto" o "▶ Video" la matrice video sta in alto; sulle singole categorie (es. Musica & Live) stanno PRIMA le schede evento e subito sotto la matrice video della categoria */}
              {!isCategoryFilter && renderVideoMatrixSection()}

              {activeFilter === 'video' ? null : activeFilter === 'tutti' ? (
                groupedPhotoSections.map((sec) => (
                  <section className="media-section" key={sec.id}>
                    <div className="media-section-head">
                      <h2 className="section-head mb-0">{sec.label}</h2>
                      <div className="media-section-actions">
                        <button
                          type="button"
                          className="media-see-all-btn"
                          onClick={() => selectFilter(sec.id)}
                        >
                          Filtra ({sec.photos.length})
                        </button>
                        <Link
                          to={
                            sec.id === 'giostre'
                              ? '/sezione/attrazione'
                              : `/sezione/evento?categoria=${sec.id}`
                          }
                          className="media-event-link"
                        >
                          {sec.id === 'giostre'
                            ? 'Vai ad Attrazioni & Divertimento →'
                            : 'Eventi della categoria →'}
                        </Link>
                      </div>
                    </div>

                    <div className="media-photo-grid">
                      {sec.photos.map((photo) => (
                        <MediaPhotoCard
                          key={photo.id}
                          photo={photo}
                          onOpen={(tab, pIdx) => handleOpenCard(photo, tab, pIdx)}
                        />
                      ))}
                    </div>
                  </section>
                ))
              ) : filteredPhotos.length > 0 ? (
                <section className="media-section">
                  <div className="media-section-head">
                    <h2 className="section-head mb-0">
                      {activeFilterObj.label}
                    </h2>
                    <Link
                      to={
                        activeFilter === 'giostre'
                          ? '/sezione/attrazione'
                          : `/sezione/evento?categoria=${activeFilter}`
                      }
                      className="media-event-link"
                    >
                      {activeFilter === 'giostre'
                        ? 'Vai alla sezione Attrazioni & Divertimento →'
                        : 'Vai agli eventi di questa categoria →'}
                    </Link>
                  </div>

                  <div className="media-photo-grid">
                    {filteredPhotos.map((photo) => (
                      <MediaPhotoCard
                        key={photo.id}
                        photo={photo}
                        onOpen={(tab, pIdx) => handleOpenCard(photo, tab, pIdx)}
                      />
                    ))}
                  </div>
                </section>
              ) : (
                <p className="text-muted py-4">
                  Nessun contenuto multimediale presente in questa categoria al momento.
                </p>
              )}
            </>
          )}
        </Col>

        <Col lg={4} className="sheet-side">
          <PageAside activeTo="/foto" />
        </Col>
      </Row>

      {activeBandAlbum && (
        <div
          className="media-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeBandAlbum.eventTitle}
          onClick={() => setActiveBandAlbum(null)}
        >
          <div
            className="media-lightbox-dialog band-album-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="media-lightbox-top">
              <div>
                <span className="section-kicker">
                  {activeBandAlbum.primaryCategoryLabel} ·{' '}
                  {activeBandAlbum.albumMeta?.kickerKind || 'Scheda Serata'}
                </span>
                <h3 className="media-lightbox-title">{activeBandAlbum.eventTitle}</h3>
                {activeBandAlbum.eventSubtitle && (
                  <p className="band-album-subtitle mb-0">{activeBandAlbum.eventSubtitle}</p>
                )}
              </div>
              <button
                type="button"
                className="media-lightbox-close"
                aria-label="Chiudi scheda"
                onClick={() => setActiveBandAlbum(null)}
              >
                ×
              </button>
            </div>

            <div className="band-album-body">
              {(() => {
                const modalPosters = activeBandAlbum.posters?.length
                  ? activeBandAlbum.posters
                  : [activeBandAlbum.src].filter(Boolean);
                const safeIdx = modalPosters.length ? modalPosterIdx % modalPosters.length : 0;
                const activePosterSrc = modalPosters[safeIdx] || activeBandAlbum.src;
                return (
                  <div className="band-album-poster-row">
                    <div className="band-album-poster-carousel-col">
                      <div className="band-album-poster-stage">
                        <button
                          type="button"
                          className={`band-album-poster-btn${activeBandAlbum.isLogoFit ? ' is-logo' : ''}`}
                          onClick={() => openBandImageZoom(activeBandAlbum, activePosterSrc)}
                          aria-label={`Ingrandisci ${activeBandAlbum.eventTitle}`}
                        >
                          <img src={activePosterSrc} alt={activeBandAlbum.eventTitle} />
                        </button>
                        {modalPosters.length > 1 && (
                          <>
                            <button
                              type="button"
                              className="media-card-carousel-btn is-prev"
                              aria-label="Locandina precedente"
                              onClick={() =>
                                setModalPosterIdx(
                                  (i) => (i - 1 + modalPosters.length) % modalPosters.length
                                )
                              }
                            >
                              ‹
                            </button>
                            <button
                              type="button"
                              className="media-card-carousel-btn is-next"
                              aria-label="Locandina successiva"
                              onClick={() =>
                                setModalPosterIdx((i) => (i + 1) % modalPosters.length)
                              }
                            >
                              ›
                            </button>
                            <span className="media-card-carousel-count">
                              Locandina {safeIdx + 1}/{modalPosters.length}
                            </span>
                          </>
                        )}
                      </div>
                      {modalPosters.length > 1 && (
                        <div className="band-album-poster-thumbs" role="tablist">
                          {modalPosters.map((pSrc, pIdx) => (
                            <button
                              key={`${pSrc}-${pIdx}`}
                              type="button"
                              className={`band-album-poster-mini${pIdx === safeIdx ? ' is-active' : ''}`}
                              onClick={() => setModalPosterIdx(pIdx)}
                              aria-label={`Mostra locandina ${pIdx + 1}`}
                            >
                              <img src={pSrc} alt="" loading="lazy" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="band-album-poster-info">
                      <div className="section-kicker mb-1">
                        {activeBandAlbum.albumMeta?.posterKicker ||
                          (modalPosters.length > 1
                            ? `Locandine ufficiali (${modalPosters.length} date)`
                            : 'Locandina ufficiale')}
                      </div>
                      <h4 className="band-album-section-title">{activeBandAlbum.eventTitle}</h4>
                      {activeBandAlbum.location && (
                        <p className="text-muted small mb-2">{activeBandAlbum.location}</p>
                      )}
                      <p className="band-album-hint mb-3">
                        {activeBandAlbum.albumMeta?.hintText ? (
                          activeBandAlbum.albumMeta.hintText
                        ) : (
                          <>
                            {modalPosters.length > 1 && (
                              <>
                                Usa le frecce sulla locandina per scorrere le{' '}
                                <strong>{modalPosters.length} locandine</strong> delle diverse date.{' '}
                              </>
                            )}
                            Seleziona qui sotto <strong>Foto delle serate</strong> oppure{' '}
                            <strong>Video delle serate</strong> per consultare tutti i contenuti.
                          </>
                        )}
                      </p>
                      <Link
                        to={`/articolo/${activeBandAlbum.eventSlug}`}
                        className="media-event-link"
                        onClick={() => setActiveBandAlbum(null)}
                      >
                        {activeBandAlbum.albumMeta?.linkLabel ||
                          'Vai all’approfondimento dell’evento →'}
                      </Link>
                    </div>
                  </div>
                );
              })()}

              <div className="band-album-tabs" role="tablist" aria-label="Foto e Video">
                <button
                  type="button"
                  role="tab"
                  aria-selected={bandMediaTab === 'foto'}
                  className={`band-album-tab${bandMediaTab === 'foto' ? ' is-active' : ''}`}
                  onClick={() => setBandMediaTab('foto')}
                >
                  {activeBandAlbum.albumMeta?.fotoTabLabel || 'Foto delle serate'} (
                  {activeBandAlbum.serataPhotos.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={bandMediaTab === 'video'}
                  className={`band-album-tab${bandMediaTab === 'video' ? ' is-active' : ''}`}
                  onClick={() => {
                    setBandMediaTab('video');
                    setSelectedBandVideo(
                      (prev) => prev || activeBandAlbum.serataVideos[0] || null
                    );
                    setBandVideoAutoPlay(false);
                  }}
                >
                  ▶ {activeBandAlbum.albumMeta?.videoTabLabel || 'Video delle serate'} (
                  {activeBandAlbum.serataVideos.length})
                </button>
              </div>

              {bandMediaTab === 'foto' ? (
                <section className="band-album-section" role="tabpanel">
                  {activeBandAlbum.serataPhotos.length > 0 ? (
                    <div className="band-album-photos-grid">
                      {activeBandAlbum.serataPhotos.map((src, idx) => (
                        <button
                          key={src}
                          type="button"
                          className="band-album-photo-item"
                          onClick={() => openBandImageZoom(activeBandAlbum, src)}
                          aria-label={`${activeBandAlbum.eventTitle}, foto ${idx + 1}`}
                        >
                          <img
                            src={src}
                            alt={`${activeBandAlbum.eventTitle} – foto ${idx + 1}`}
                            loading="lazy"
                          />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="band-album-empty">
                      <strong>
                        {activeBandAlbum.albumMeta?.emptyFotoTitle || 'Foto delle serate in arrivo'}
                      </strong>{' '}
                      —{' '}
                      {activeBandAlbum.albumMeta?.emptyFotoText ||
                        'Le foto live verranno caricate qui al termine dell’esibizione.'}
                    </div>
                  )}
                </section>
              ) : (
                <section className="band-album-section" role="tabpanel">
                  {activeBandAlbum.serataVideos.length > 0 ? (
                    <div className="band-album-videos">
                      <div className="band-album-video-player" ref={bandVideoPlayerRef}>
                        <VideoPlayer
                          key={`${selectedBandVideo || activeBandAlbum.serataVideos[0]}-${bandVideoAutoPlay ? 'play' : 'idle'}`}
                          url={selectedBandVideo || activeBandAlbum.serataVideos[0]}
                          poster={videoPosterOf(selectedBandVideo || activeBandAlbum.serataVideos[0])}
                          title={`${activeBandAlbum.eventTitle} – Video selezionato`}
                          autoPlay={bandVideoAutoPlay}
                        />
                      </div>
                      {/* Griglia miniature solo se ci sono più video (con 1 sola diventa un riquadro nero inutile) */}
                      {activeBandAlbum.serataVideos.length > 1 && (
                        <div className="band-album-videos-grid" role="listbox" aria-label="Scegli un video">
                          {activeBandAlbum.serataVideos.map((vUrl, idx) => {
                            const poster = videoPosterOf(vUrl);
                            const isActive =
                              (selectedBandVideo || activeBandAlbum.serataVideos[0]) === vUrl;
                            return (
                              <button
                                key={`${vUrl}-${idx}`}
                                type="button"
                                role="option"
                                aria-selected={isActive}
                                className={`band-album-video-thumb${isActive ? ' is-active' : ''}`}
                                onClick={() => {
                                  setSelectedBandVideo(vUrl);
                                  setBandVideoAutoPlay(true);
                                  requestAnimationFrame(() => {
                                    bandVideoPlayerRef.current?.scrollIntoView({
                                      behavior: 'smooth',
                                      block: 'nearest',
                                    });
                                  });
                                }}
                                aria-label={`${activeBandAlbum.eventTitle}, riproduci video ${idx + 1}`}
                              >
                                {poster ? (
                                  <img src={poster} alt="" loading="lazy" />
                                ) : isDirectVideoPath(vUrl) ? (
                                  <video
                                    src={`${vUrl}#t=0.15`}
                                    preload="none"
                                    muted
                                    playsInline
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                  />
                                ) : (
                                  <span className="band-album-video-thumb-fallback" aria-hidden="true" />
                                )}
                                <span className="band-album-video-play" aria-hidden="true">
                                  ▶
                                </span>
                                <span className="band-album-video-label">Video {idx + 1}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="band-album-empty">
                      <strong>
                        {activeBandAlbum.albumMeta?.emptyVideoTitle ||
                          'Video delle serate in arrivo'}
                      </strong>{' '}
                      —{' '}
                      {activeBandAlbum.albumMeta?.emptyVideoText ||
                        'I video live verranno caricati qui al termine dell’esibizione.'}
                    </div>
                  )}
                </section>
              )}
            </div>
          </div>
        </div>
      )}

      {activeLightboxItem && (
        <div
          className="media-lightbox media-lightbox-topmost"
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.eventTitle}
          onClick={() => setLightboxState(null)}
        >
          <div className="media-lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="media-lightbox-top">
              <div>
                {activeLightboxItem.primaryCategoryLabel && (
                  <span className="section-kicker">{activeLightboxItem.primaryCategoryLabel}</span>
                )}
                <h3 className="media-lightbox-title">{activeLightboxItem.eventTitle}</h3>
              </div>
              <button
                type="button"
                className="media-lightbox-close"
                aria-label="Chiudi ingrandimento"
                onClick={() => setLightboxState(null)}
              >
                ×
              </button>
            </div>

            <div className="media-lightbox-stage">
              {lightboxState.list.length > 1 && (
                <button
                  type="button"
                  className="media-lightbox-nav media-lightbox-prev"
                  aria-label="Foto precedente"
                  onClick={() =>
                    setLightboxState((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index - 1 + prev.list.length) % prev.list.length,
                          }
                        : null
                    )
                  }
                >
                  ‹
                </button>
              )}
              <img
                src={activeLightboxItem.src}
                alt={activeLightboxItem.eventTitle}
                className="media-lightbox-img"
              />
              {lightboxState.list.length > 1 && (
                <button
                  type="button"
                  className="media-lightbox-nav media-lightbox-next"
                  aria-label="Foto successiva"
                  onClick={() =>
                    setLightboxState((prev) =>
                      prev ? { ...prev, index: (prev.index + 1) % prev.list.length } : null
                    )
                  }
                >
                  ›
                </button>
              )}
            </div>

            <div className="media-lightbox-foot">
              <span className="media-lightbox-count">
                Foto {lightboxState.index + 1} di {lightboxState.list.length}
              </span>
              <Link
                to={`/articolo/${activeLightboxItem.eventSlug}`}
                className="media-event-link"
                onClick={() => {
                  setLightboxState(null);
                  setActiveBandAlbum(null);
                }}
              >
                Vai alla scheda dell’evento →
              </Link>
            </div>
          </div>
        </div>
      )}

      {activeVideoModalItem && (
        <div
          className="media-lightbox media-lightbox-topmost"
          role="dialog"
          aria-modal="true"
          aria-label={activeVideoModalItem.title}
          onClick={() => setVideoModalState(null)}
        >
          <div className="media-lightbox-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="media-lightbox-top">
              <div>
                <span className="section-kicker">{activeVideoModalItem.kicker}</span>
                <h3 className="media-lightbox-title">{activeVideoModalItem.title}</h3>
              </div>
              <button
                type="button"
                className="media-lightbox-close"
                aria-label="Chiudi video"
                onClick={() => setVideoModalState(null)}
              >
                ×
              </button>
            </div>

            <div className="media-lightbox-stage media-video-modal-stage">
              {videoModalState.list.length > 1 && (
                <button
                  type="button"
                  className="media-lightbox-nav media-lightbox-prev"
                  aria-label="Video precedente"
                  onClick={() =>
                    setVideoModalState((prev) =>
                      prev
                        ? {
                            ...prev,
                            index: (prev.index - 1 + prev.list.length) % prev.list.length,
                          }
                        : null
                    )
                  }
                >
                  ‹
                </button>
              )}
              <div className="media-video-modal-player">
                <VideoPlayer
                  key={activeVideoModalItem.videoUrl}
                  url={activeVideoModalItem.videoUrl}
                  poster={activeVideoModalItem.posterUrl}
                  title={activeVideoModalItem.title}
                  autoPlay
                />
              </div>
              {videoModalState.list.length > 1 && (
                <button
                  type="button"
                  className="media-lightbox-nav media-lightbox-next"
                  aria-label="Video successivo"
                  onClick={() =>
                    setVideoModalState((prev) =>
                      prev ? { ...prev, index: (prev.index + 1) % prev.list.length } : null
                    )
                  }
                >
                  ›
                </button>
              )}
            </div>

            <div className="media-lightbox-foot">
              <span className="media-lightbox-count">
                Video {videoModalState.index + 1} di {videoModalState.list.length}
              </span>
              {activeVideoModalItem.to && activeVideoModalItem.to !== '/foto?categoria=video' && (
                <Link
                  to={activeVideoModalItem.to}
                  className="media-event-link"
                  onClick={() => setVideoModalState(null)}
                >
                  {activeVideoModalItem.linkLabel || 'Vai alla scheda →'}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </Container>
  );
}

function isDirectVideoPath(url) {
  if (!url) return false;
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(String(url));
}

function MediaVideoMatrixCard({ video, index, total, onPlay }) {
  const directVideo = isDirectVideoPath(video.videoUrl);
  const previewSrc = directVideo ? `${video.videoUrl}#t=0.15` : null;

  return (
    <figure className="media-photo-card media-video-matrix-card">
      <div className="media-photo-thumb-wrap">
        <button
          type="button"
          className="media-photo-thumb is-poster media-video-matrix-thumb"
          onClick={onPlay}
          aria-label={`Riproduci video: ${video.title}`}
        >
          {video.posterUrl ? (
            <img src={video.posterUrl} alt={video.title} loading="lazy" />
          ) : directVideo ? (
            <video
              className="media-video-matrix-preview"
              src={previewSrc}
              poster={video.posterUrl}
              preload="metadata"
              muted
              playsInline
            />
          ) : (
            <div className="media-video-matrix-fallback" />
          )}
          <span className="media-video-matrix-play" aria-hidden="true">
            ▶
          </span>
          {video.badgeLabel && <span className="media-photo-badge">{video.badgeLabel}</span>}
        </button>
        <span className="media-card-carousel-count">
          ▶ Video {index + 1}/{total}
        </span>
      </div>

      <figcaption className="media-photo-caption">
        <span className="media-photo-cat">{video.kicker}</span>
        <button
          type="button"
          className="media-photo-title media-photo-title-btn"
          onClick={onPlay}
        >
          {video.title}
        </button>
        <div className="band-card-quick-tabs">
          <button type="button" className="band-card-quick-btn" onClick={onPlay}>
            ▶ Guarda video
          </button>
          {video.to && video.to !== '/foto?categoria=video' && (
            <>
              <span aria-hidden="true">·</span>
              <Link to={video.to} className="band-card-quick-btn text-decoration-none">
                {video.linkLabel || 'Scheda →'}
              </Link>
            </>
          )}
        </div>
      </figcaption>
    </figure>
  );
}

function MediaPhotoCard({ photo, onOpen }) {
  const [posterIdx, setPosterIdx] = useState(0);
  const touchStartXRef = useRef(null);

  const posters =
    photo.isBandAlbum && Array.isArray(photo.posters) && photo.posters.length > 0
      ? photo.posters
      : [photo.src].filter(Boolean);
  const showCarouselUi = photo.isBandAlbum && posters.length >= 1;
  const canSlide = posters.length > 1;
  const safePosterIdx = posters.length ? posterIdx % posters.length : 0;
  const currentSrc = posters[safePosterIdx] || photo.src;

  const badgeText = photo.isBandAlbum
    ? photo.badgeLabel
    : photo.totalInEvent > 1
      ? `${photo.indexInEvent}/${photo.totalInEvent}`
      : null;

  const isCurrentSlideLogo =
    photo.isLogoFit && (currentSrc.includes('logo') || currentSrc.includes('holistic-walking'));
  const thumbModifier = isCurrentSlideLogo ? ' is-logo' : photo.isPosterFit || photo.isBandAlbum ? ' is-poster' : '';

  const prevPoster = (e) => {
    e.stopPropagation();
    if (!canSlide) {
      onOpen('foto', 0);
      return;
    }
    setPosterIdx((i) => (i - 1 + posters.length) % posters.length);
  };

  const nextPoster = (e) => {
    e.stopPropagation();
    if (!canSlide) {
      onOpen('foto', 0);
      return;
    }
    setPosterIdx((i) => (i + 1) % posters.length);
  };

  const handleTouchStart = (e) => {
    if (!canSlide) return;
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (!canSlide || touchStartXRef.current == null) return;
    const endX = e.changedTouches?.[0]?.clientX;
    if (typeof endX === 'number') {
      const dx = endX - touchStartXRef.current;
      if (Math.abs(dx) > 36) {
        if (dx < 0) {
          setPosterIdx((i) => (i + 1) % posters.length);
        } else {
          setPosterIdx((i) => (i - 1 + posters.length) % posters.length);
        }
      }
    }
    touchStartXRef.current = null;
  };

  return (
    <figure className="media-photo-card">
      <div
        className="media-photo-thumb-wrap"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button
          type="button"
          className={`media-photo-thumb${thumbModifier}`}
          onClick={() => onOpen('foto', safePosterIdx)}
          aria-label={
            photo.isBandAlbum
              ? `Apri foto e video di ${photo.eventTitle}`
              : `Ingrandisci foto di ${photo.eventTitle}`
          }
        >
          <img src={currentSrc} alt={photo.eventTitle} loading="lazy" />
          {badgeText && <span className="media-photo-badge">{badgeText}</span>}
        </button>

        {showCarouselUi && (
          <>
            <span className="media-card-carousel-count">
              Locandina {safePosterIdx + 1}/{posters.length}
            </span>
            <button
              type="button"
              className={`media-card-carousel-btn is-prev${!canSlide ? ' is-single' : ''}`}
              onClick={prevPoster}
              aria-label={`Locandina precedente di ${photo.eventTitle}`}
            >
              ‹
            </button>
            <button
              type="button"
              className={`media-card-carousel-btn is-next${!canSlide ? ' is-single' : ''}`}
              onClick={nextPoster}
              aria-label={`Locandina successiva di ${photo.eventTitle}`}
            >
              ›
            </button>
            <div className="media-card-carousel-dots" role="tablist">
              {posters.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`media-card-carousel-dot${idx === safePosterIdx ? ' is-active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPosterIdx(idx);
                  }}
                  aria-label={`Locandina ${idx + 1} di ${posters.length}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <figcaption className="media-photo-caption">
        {photo.primaryCategoryLabel && (
          <span className="media-photo-cat">{photo.primaryCategoryLabel}</span>
        )}
        {photo.isBandAlbum ? (
          <>
            <button
              type="button"
              className="media-photo-title media-photo-title-btn"
              onClick={() => onOpen('foto', safePosterIdx)}
            >
              {photo.eventTitle}
            </button>
            <div className="band-card-quick-tabs">
              <button
                type="button"
                className="band-card-quick-btn"
                onClick={nextPoster}
              >
                Locandine ({posters.length})
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                className="band-card-quick-btn"
                onClick={() => onOpen('foto', safePosterIdx)}
              >
                Foto ({photo.serataPhotos.length})
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                className="band-card-quick-btn"
                onClick={() => onOpen('video', safePosterIdx)}
              >
                ▶ Video ({photo.serataVideos.length})
              </button>
            </div>
          </>
        ) : (
          <Link to={`/articolo/${photo.eventSlug}`} className="media-photo-title">
            {photo.eventTitle}
          </Link>
        )}
      </figcaption>
    </figure>
  );
}
