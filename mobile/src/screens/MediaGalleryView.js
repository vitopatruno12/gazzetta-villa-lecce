import React, { useMemo, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { resolveMediaUrl } from '../api';
import {
  EVENT_CATEGORIES,
  SLUG_CATEGORIES,
  categoryLabelOf,
  inferCategoriesForArticle,
} from '../calendarData';
import SmartImage from '../components/SmartImage';
import {
  allArticleVideos,
  firstArticleImage,
  getOrderedSidebarVideoEntries,
  isPublicArticle,
  parseJsonArray,
  sortEventsForListing,
} from '../contentSort';
import { COLORS, SANS, SERIF } from '../theme';

const MEDIA_FILTERS = [
  { id: 'tutti', label: 'Tutto' },
  { id: 'video', label: '▶ Video' },
  ...EVENT_CATEGORIES.filter((c) => c.id !== 'tutti'),
];

const DEAD_LEGACY_VIDEO_URLS = new Set([
  '/eventi/spettacolo-falchi/video-falchi.mp4',
  '/eventi/villa-lab/video-villa-lab.mp4',
  '/eventi/villa-lab/video-laboratori-creativi.mp4',
  '/eventi/yoga-cristiana-vergari/video-yoga.mp4',
  '/progetto/nuovo-volto-villa.mp4',
]);

export default function MediaGalleryView({
  articles = [],
  calendarPoster = null,
  activeCategory = 'tutti',
  onChangeCategory,
  onOpenArticle,
  refreshing = false,
  onRefresh,
}) {
  const [zoomItem, setZoomItem] = useState(null);
  const [albumItem, setAlbumItem] = useState(null);
  const [cardPosterIdx, setCardPosterIdx] = useState({});

  const publicArticles = useMemo(() => articles.filter(isPublicArticle), [articles]);

  const videos = useMemo(() => {
    const list = [];
    const seen = new Set();

    // 1. Prima i video caricati nella Sidebar Home (ordinati secondo il comando data in Admin)
    const sidebarArt = articles.find((a) => a.slug === 'video-sidebar-home');
    if (sidebarArt) {
      const orderedEntries = getOrderedSidebarVideoEntries(sidebarArt, publicArticles, {
        galleryStyle: true,
      }).filter((e) => e.url && !DEAD_LEGACY_VIDEO_URLS.has(e.url));
      orderedEntries.forEach(({ url: rawUrl, title: sbTitle }, idx) => {
        if (seen.has(rawUrl)) return;
        seen.add(rawUrl);
        list.push({
          id: `vid-sb-${idx}`,
          title: sbTitle,
          subtitle: 'Video dalla Villa Comunale di Lecce',
          videoUrl: resolveMediaUrl(rawUrl),
          slug: null,
          kicker: 'Video in Evidenza · La Villa',
          categories: [],
          isSidebarVideo: true,
        });
      });
    }

    for (const art of publicArticles) {
      const artVideos = allArticleVideos(art).filter((u) => !DEAD_LEGACY_VIDEO_URLS.has(u));
      if (!artVideos.length) continue;
      const cats = inferCategoriesForArticle(art);

      artVideos.forEach((rawUrl, idx) => {
        if (seen.has(rawUrl)) return;
        seen.add(rawUrl);
        list.push({
          id: `vid-${art.id}-${idx}`,
          title:
            artVideos.length > 1
              ? `${art.title} · Video ${idx + 1}`
              : art.slug === 'un-natale-in-villa'
                ? `${art.title} · Un mese pieno di spettacoli`
                : art.title,
          subtitle: art.subtitle || 'Servizio video dalla Villa Comunale di Lecce',
          videoUrl: resolveMediaUrl(rawUrl),
          slug: art.slug,
          kicker: art.type === 'evento' ? 'Video Evento' : 'Servizio Video · La Villa',
          categories: cats,
        });
      });
    }

    const extraClips = [
      {
        id: 'vid-sabati-in-villa',
        raw: '/video/sabati-in-villa.mp4',
        title: 'Non sapete cosa fare il sabato sera? · Serate Musicali in Villa',
        subtitle:
          'Segnatevi le date delle serate musicali, dei concerti dal vivo e delle jam session nella Villa Comunale di Lecce.',
        slug: 'musica-live-e-jam-session',
        kicker: 'Video · Sabati in Villa',
        categories: ['musica'],
      },
      {
        id: 'vid-villa-27-novembre',
        raw: '/video/villa-27-novembre.mp4',
        title: 'Villa Comunale · Momenti dalla Villa',
        subtitle: 'Clip dalla Villa Comunale Giuseppe Garibaldi di Lecce.',
        slug: null,
        kicker: 'Video · La Villa',
        categories: [],
      },
    ];

    for (const clip of extraClips) {
      if (!seen.has(clip.raw)) {
        seen.add(clip.raw);
        list.push({
          ...clip,
          videoUrl: resolveMediaUrl(clip.raw),
        });
      }
    }

    return list;
  }, [articles, publicArticles]);

  const photos = useMemo(() => {
    const items = [];
    const seen = new Set();
    const events = sortEventsForListing(publicArticles.filter((a) => a.type === 'evento'));

    // Locandina/foto ufficiale del calendario (sincronizzata da Admin → Calendario)
    const dynamicCalUrls = [
      calendarPoster?.posterUrl,
      ...(Array.isArray(calendarPoster?.extraUrls) ? calendarPoster.extraUrls : []),
    ].filter(Boolean);
    dynamicCalUrls.forEach((calSrc, cIdx) => {
      seen.add(`un-natale-in-villa::${calSrc}`);
      items.push({
        id: `dynamic-cal-poster-${cIdx}`,
        uri: resolveMediaUrl(calSrc),
        slug: 'un-natale-in-villa',
        title:
          calendarPoster?.title ||
          'Natale in Villa · Il Calendario Completo',
        isBandAlbum: false,
        categories: ['mercatini', 'laboratori', 'musica', 'famiglie', 'yoga', 'villaggio'],
        catLabel: 'Calendario',
        badge: dynamicCalUrls.length > 1 ? `${cIdx + 1}/${dynamicCalUrls.length}` : null,
      });
    });

    const customAlbumThumbs = {
      'cristiana-vergari-yoga-villa-comunale': '/eventi/yoga-cristiana-vergari/holistic-walking.jpg',
      'mercatini-di-natale-in-villa': '/eventi/mercatini-artigianato/logo-mercatini.jpg',
      'stefania-quarta-casa-quarta': '/eventi/quarta-stefania/logo.png',
      'villaggio-di-babbo-natale': '/eventi/villaggio-babbo-natale/locandina.jpg',
    };

    for (const ev of events) {
      const cats = inferCategoriesForArticle(ev);
      const primaryCat = cats[0] || 'musica';
      const customThumb = customAlbumThumbs[ev.slug] || null;
      const explicitCovers = parseJsonArray(ev.cover_urls);
      const postersRaw = [
        ...new Set(
          (explicitCovers.length > 0
            ? [...explicitCovers, ev.cover_url]
            : [ev.cover_url, ...(customThumb ? [customThumb] : [])]
          ).filter(Boolean)
        ),
      ];
      const eveningImgs = parseJsonArray(ev.gallery_urls).filter(
        (u) =>
          u &&
          !postersRaw.includes(u) &&
          !(ev.slug === 'un-natale-in-villa' && u.includes('calendario-natale-ufficiale'))
      );
      const allImgs = [...new Set([...postersRaw, ...eveningImgs].filter(Boolean))];
      const evVideos = allArticleVideos(ev).filter((u) => !DEAD_LEGACY_VIDEO_URLS.has(u));
      const cardSrc = postersRaw[0] || firstArticleImage(ev);

      // Tutte le schede evento pubblicate usano la card Archivio col carosello locandine
      const isAlbumEvent = Boolean(cardSrc) && ev.type === 'evento';

      if (isAlbumEvent) {
        const badgeParts = [];
        if (postersRaw.length > 1) badgeParts.push(`${postersRaw.length} locandine`);
        if (eveningImgs.length > 0) badgeParts.push(`${eveningImgs.length} foto`);
        if (evVideos.length > 0) badgeParts.push(`${evVideos.length} video`);
        const resolvedPosters = postersRaw.map((u) => resolveMediaUrl(u)).filter(Boolean);
        items.push({
          id: `album-${ev.id}`,
          uri: resolveMediaUrl(cardSrc),
          posters: resolvedPosters,
          slug: ev.slug,
          title: ev.title,
          isBandAlbum: true,
          allPhotos: allImgs.map((u) => resolveMediaUrl(u)).filter(Boolean),
          allVideos: evVideos.map((u) => resolveMediaUrl(u)).filter(Boolean),
          categories: cats,
          catLabel: categoryLabelOf(primaryCat),
          badge: badgeParts.length > 0 ? badgeParts.join(' · ') : 'Locandina',
        });
        continue;
      }

      allImgs.forEach((src, idx) => {
        if (dynamicCalUrls.length > 0 && src.includes('calendario-natale-ufficiale')) return;
        const key = `${ev.slug}::${src}`;
        if (seen.has(key)) return;
        seen.add(key);
        const isCalendarPoster =
          src.includes('calendario-natale-ufficiale') ||
          (ev.slug === 'un-natale-in-villa' && src !== ev.cover_url);
        const isNataleMainPoster = ev.slug === 'un-natale-in-villa' && !isCalendarPoster;
        items.push({
          id: `${ev.id}-${idx}`,
          uri: resolveMediaUrl(src),
          slug: ev.slug,
          title: ev.title,
          isBandAlbum: false,
          categories: cats,
          catLabel: isCalendarPoster
            ? 'Calendario'
            : isNataleMainPoster
              ? ''
              : categoryLabelOf(primaryCat),
          badge: allImgs.length > 1 ? `${idx + 1}/${allImgs.length}` : null,
        });
      });
    }
    return items;
  }, [publicArticles, calendarPoster]);

  const filteredVideos = useMemo(() => {
    if (activeCategory === 'tutti' || activeCategory === 'video') return videos;
    return videos.filter((v) => !v.isSidebarVideo && v.categories.includes(activeCategory));
  }, [videos, activeCategory]);

  const isCategoryOnly = activeCategory !== 'tutti' && activeCategory !== 'video';

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'video') return [];
    if (activeCategory === 'tutti') return photos;
    return photos.filter((p) => p.categories.includes(activeCategory));
  }, [photos, activeCategory]);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined
      }
    >
      <Text style={styles.kicker}>Archivio Multimediale · Giardini Garibaldi</Text>
      <Text style={styles.heading}>Foto e Video degli Eventi</Text>
      <Text style={styles.lead}>
        Tutte le foto e i video caricati sul sito per eventi, concerti, mercatini, laboratori e
        attività in Villa.
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {MEDIA_FILTERS.map((f) => {
          const active = activeCategory === f.id;
          return (
            <Pressable
              key={f.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => onChangeCategory(f.id)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {!isCategoryOnly && filteredVideos.length > 0 ? (
        <View style={styles.block}>
          <Text style={styles.sectionHead}>
            {activeCategory === 'video'
              ? `Tutti i Video (${filteredVideos.length})`
              : `Video in evidenza (${Math.min(filteredVideos.length, 6)})`}
          </Text>
          <View style={styles.grid}>
            {(activeCategory === 'video' ? filteredVideos : filteredVideos.slice(0, 6)).map(
              (vid, vIdx) => (
                <View key={vid.id} style={styles.photoCard}>
                  <Pressable
                    style={styles.videoMatrixBox}
                    onPress={() => vid.videoUrl && Linking.openURL(vid.videoUrl).catch(() => {})}
                  >
                    <View style={styles.carouselCountPill}>
                      <Text style={styles.carouselCountText}>▶ Video {vIdx + 1}</Text>
                    </View>
                    <View style={styles.videoMatrixPlayCircle}>
                      <Text style={styles.videoMatrixPlayIcon}>▶</Text>
                    </View>
                  </Pressable>
                  <View style={styles.photoMeta}>
                    <Text style={styles.photoCat} numberOfLines={1}>
                      {vid.kicker}
                    </Text>
                    <Text style={styles.photoTitle} numberOfLines={2}>
                      {vid.title}
                    </Text>
                    <Pressable
                      onPress={() => vid.videoUrl && Linking.openURL(vid.videoUrl).catch(() => {})}
                    >
                      <Text style={[styles.photoCat, { marginTop: 4 }]}>▶ Guarda video</Text>
                    </Pressable>
                  </View>
                </View>
              )
            )}
          </View>
          {activeCategory !== 'video' && filteredVideos.length > 6 ? (
            <Pressable style={styles.allVidBtn} onPress={() => onChangeCategory('video')}>
              <Text style={styles.allVidBtnText}>
                Vedi tutti i {filteredVideos.length} video dell’archivio →
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {activeCategory !== 'video' ? (
        <View style={styles.block}>
          <Text style={styles.sectionHead}>Archivio Eventi e Foto ({filteredPhotos.length})</Text>
          <View style={styles.grid}>
            {filteredPhotos.map((p) => {
              const pList = p.posters?.length ? p.posters : [p.uri].filter(Boolean);
              const showCarousel = p.isBandAlbum && pList.length >= 1;
              const canSlide = pList.length > 1;
              const curIdx = canSlide ? (cardPosterIdx[p.id] || 0) % pList.length : 0;
              const activeUri = pList[curIdx] || p.uri;
              return (
                <View key={p.id} style={styles.photoCard}>
                  <View style={{ position: 'relative' }}>
                    <Pressable
                      onPress={() => {
                        if (p.isBandAlbum) setAlbumItem(p);
                        else setZoomItem(p);
                      }}
                    >
                      <SmartImage
                        uri={activeUri}
                        defaultRatio={1.25}
                        minRatio={0.85}
                        maxRatio={1.5}
                        bordered={false}
                      />
                      {p.badge ? (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{p.badge}</Text>
                        </View>
                      ) : null}
                    </Pressable>
                    {showCarousel ? (
                      <>
                        <View style={styles.carouselCountPill}>
                          <Text style={styles.carouselCountText}>
                            {curIdx + 1}/{pList.length}
                          </Text>
                        </View>
                        <Pressable
                          style={[
                            styles.carouselArrowBtn,
                            { left: 4, opacity: canSlide ? 1 : 0.5 },
                          ]}
                          onPress={() => {
                            if (!canSlide) {
                              setAlbumItem(p);
                              return;
                            }
                            setCardPosterIdx((prev) => ({
                              ...prev,
                              [p.id]: (curIdx - 1 + pList.length) % pList.length,
                            }));
                          }}
                        >
                          <Text style={styles.carouselArrowText}>‹</Text>
                        </Pressable>
                        <Pressable
                          style={[
                            styles.carouselArrowBtn,
                            { right: 4, opacity: canSlide ? 1 : 0.5 },
                          ]}
                          onPress={() => {
                            if (!canSlide) {
                              setAlbumItem(p);
                              return;
                            }
                            setCardPosterIdx((prev) => ({
                              ...prev,
                              [p.id]: (curIdx + 1) % pList.length,
                            }));
                          }}
                        >
                          <Text style={styles.carouselArrowText}>›</Text>
                        </Pressable>
                      </>
                    ) : null}
                  </View>
                  <Pressable
                    style={styles.photoMeta}
                    onPress={() => {
                      if (p.isBandAlbum) setAlbumItem(p);
                      else onOpenArticle(p.slug);
                    }}
                  >
                    {p.catLabel ? <Text style={styles.photoCat}>{p.catLabel}</Text> : null}
                    <Text style={styles.photoTitle} numberOfLines={2}>
                      {p.title}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>
      ) : null}

      {isCategoryOnly && filteredVideos.length > 0 ? (
        <View style={styles.block}>
          <Text style={styles.sectionHead}>
            Video della categoria ({filteredVideos.length})
          </Text>
          <View style={styles.grid}>
            {filteredVideos.map((vid, vIdx) => (
              <View key={vid.id} style={styles.photoCard}>
                <Pressable
                  style={styles.videoMatrixBox}
                  onPress={() => vid.videoUrl && Linking.openURL(vid.videoUrl).catch(() => {})}
                >
                  <View style={styles.carouselCountPill}>
                    <Text style={styles.carouselCountText}>▶ Video {vIdx + 1}</Text>
                  </View>
                  <View style={styles.videoMatrixPlayCircle}>
                    <Text style={styles.videoMatrixPlayIcon}>▶</Text>
                  </View>
                </Pressable>
                <View style={styles.photoMeta}>
                  <Text style={styles.photoCat} numberOfLines={1}>
                    {vid.kicker}
                  </Text>
                  <Text style={styles.photoTitle} numberOfLines={2}>
                    {vid.title}
                  </Text>
                  <Pressable
                    onPress={() => vid.videoUrl && Linking.openURL(vid.videoUrl).catch(() => {})}
                  >
                    <Text style={[styles.photoCat, { marginTop: 4 }]}>▶ Guarda video</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* Modal Album Evento (tutte le foto + tutti i video caricati in Admin) */}
      <Modal
        visible={Boolean(albumItem)}
        transparent
        animationType="slide"
        onRequestClose={() => setAlbumItem(null)}
      >
        <View style={styles.albumBackdrop}>
          {albumItem ? (
            <View style={styles.albumSheet}>
              <View style={styles.albumHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.kicker}>{albumItem.catLabel || 'Archivio Evento'}</Text>
                  <Text style={styles.albumTitle} numberOfLines={2}>
                    {albumItem.title}
                  </Text>
                </View>
                <Pressable style={styles.closeBtn} onPress={() => setAlbumItem(null)}>
                  <Text style={styles.closeBtnText}>×</Text>
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.albumScroll}>
                {albumItem.allVideos?.length > 0 ? (
                  <View style={{ marginBottom: 14 }}>
                    <Text style={styles.sectionHead}>
                      Video dell’evento ({albumItem.allVideos.length})
                    </Text>
                    {albumItem.allVideos.map((vUri, idx) => (
                      <Pressable
                        key={`${vUri}-${idx}`}
                        style={[styles.playBtn, { marginBottom: 8, alignItems: 'center' }]}
                        onPress={() => Linking.openURL(vUri).catch(() => {})}
                      >
                        <Text style={styles.playBtnText}>
                          ▶ Riproduci video {idx + 1} di {albumItem.allVideos.length}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {albumItem.allPhotos?.length > 0 ? (
                  <View>
                    <Text style={styles.sectionHead}>
                      Foto dell’evento ({albumItem.allPhotos.length})
                    </Text>
                    {albumItem.allPhotos.map((imgUri, idx) => (
                      <View key={`${imgUri}-${idx}`} style={{ marginBottom: 12 }}>
                        <SmartImage uri={imgUri} minRatio={0.6} maxRatio={2.4} />
                      </View>
                    ))}
                  </View>
                ) : null}

                <Pressable
                  style={[styles.playBtn, { marginTop: 8, alignItems: 'center' }]}
                  onPress={() => {
                    const slug = albumItem.slug;
                    setAlbumItem(null);
                    onOpenArticle(slug);
                  }}
                >
                  <Text style={styles.playBtnText}>Vai alla scheda completa dell’evento →</Text>
                </Pressable>
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Modal Zoom Singola Foto */}
      <Modal
        visible={Boolean(zoomItem)}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomItem(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setZoomItem(null)}>
          {zoomItem ? (
            <View style={styles.modalCard}>
              <Image source={{ uri: zoomItem.uri }} style={styles.modalImage} resizeMode="contain" />
              <View style={styles.modalFooter}>
                <Text style={styles.modalTitle} numberOfLines={2}>
                  {zoomItem.title}
                </Text>
                <Pressable
                  style={styles.playBtn}
                  onPress={() => {
                    const slug = zoomItem.slug;
                    setZoomItem(null);
                    onOpenArticle(slug);
                  }}
                >
                  <Text style={styles.playBtnText}>Vai all’evento →</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 14, paddingBottom: 36 },
  kicker: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: COLORS.red,
    marginBottom: 4,
  },
  heading: {
    fontFamily: SERIF,
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 6,
  },
  lead: {
    fontFamily: SERIF,
    fontSize: 15,
    lineHeight: 21,
    color: COLORS.muted,
    marginBottom: 12,
  },
  chipsRow: {
    gap: 8,
    paddingBottom: 12,
  },
  chip: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: '#ffffff',
    paddingVertical: 7,
    paddingHorizontal: 12,
  },
  chipActive: {
    backgroundColor: COLORS.ink,
    borderColor: COLORS.ink,
  },
  chipText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.ink,
  },
  chipTextActive: {
    color: '#ffffff',
  },
  block: { marginTop: 6, marginBottom: 14 },
  sectionHead: {
    fontFamily: SERIF,
    fontSize: 15,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.ink,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#9a9084',
    paddingVertical: 8,
    marginBottom: 12,
  },
  videoCard: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: '#ffffff',
    padding: 12,
    marginBottom: 10,
  },
  videoTitle: {
    fontFamily: SERIF,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 4,
  },
  videoSub: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.muted,
    marginBottom: 10,
  },
  videoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  playBtn: {
    backgroundColor: COLORS.ink,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  playBtnText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  linkBtn: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  linkBtnText: {
    color: COLORS.ink,
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
  },
  allVidBtn: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingVertical: 10,
    alignItems: 'center',
  },
  allVidBtnText: {
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.ink,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  photoCard: {
    width: '48.5%',
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  badge: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    backgroundColor: 'rgba(28, 25, 20, 0.85)',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  photoMeta: {
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
  },
  photoCat: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.red,
    marginBottom: 2,
  },
  photoTitle: {
    fontFamily: SERIF,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
  albumBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 13, 0.7)',
    justifyContent: 'flex-end',
  },
  albumSheet: {
    maxHeight: '90%',
    backgroundColor: '#ffffff',
    borderTopWidth: 2,
    borderTopColor: COLORS.ink,
  },
  albumHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ink,
    backgroundColor: COLORS.paperSoft,
  },
  albumTitle: {
    fontFamily: SERIF,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.ink,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  closeBtnText: {
    fontSize: 22,
    lineHeight: 24,
    color: COLORS.ink,
  },
  albumScroll: {
    padding: 14,
    paddingBottom: 34,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 13, 0.88)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: COLORS.ink,
    overflow: 'hidden',
  },
  modalImage: {
    width: '100%',
    height: 360,
    backgroundColor: '#141210',
  },
  modalFooter: {
    padding: 12,
    gap: 8,
  },
  modalTitle: {
    fontFamily: SERIF,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
  },
  carouselCountPill: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: 'rgba(155, 27, 32, 0.92)',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  carouselCountText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
  },
  carouselArrowBtn: {
    position: 'absolute',
    top: '42%',
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(20, 18, 16, 0.82)',
    borderWidth: 1,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselArrowText: {
    color: '#ffffff',
    fontSize: 18,
    lineHeight: 20,
    fontWeight: '700',
  },
  videoMatrixBox: {
    width: '100%',
    height: 128,
    backgroundColor: '#141210',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  videoMatrixPlayCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(155, 27, 32, 0.92)',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoMatrixPlayIcon: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 2,
  },
});
