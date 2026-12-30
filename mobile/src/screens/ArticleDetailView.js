import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { apiGet, resolveMediaUrl } from '../api';
import SmartImage from '../components/SmartImage';
import {
  allArticleVideos,
  articleTypeLabel,
  firstArticleImage,
  parseJsonArray,
} from '../contentSort';
import { cleanEditorialText, statusForArticle, statusLabel } from '../eventDayStatus';
import { COLORS, SANS, SERIF } from '../theme';
import { EventReviewsBlock } from './ReviewsView';

const URL_REGEX = /(https?:\/\/[^\s]+|www\.[^\s]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/gi;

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

function LinkedBody({ text }) {
  if (!text) return null;
  const parts = String(text).split(URL_REGEX);
  return (
    <Text style={styles.bodyText}>
      {parts.map((part, idx) => {
        if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/i.test(part)) {
          const clean = part.replace(/[.,;)]+$/, '');
          const trailing = part.slice(clean.length);
          return (
            <React.Fragment key={idx}>
              <Text
                style={styles.extLink}
                onPress={() => Linking.openURL(`mailto:${clean}`).catch(() => {})}
              >
                {clean}
              </Text>
              {trailing}
            </React.Fragment>
          );
        }
        if (/^(https?:\/\/|www\.)/i.test(part)) {
          const clean = part.replace(/[.,;)]+$/, '');
          const trailing = part.slice(clean.length);
          const href = /^https?:\/\//i.test(clean) ? clean : `https://${clean}`;
          return (
            <React.Fragment key={idx}>
              <Text style={styles.extLink} onPress={() => Linking.openURL(href).catch(() => {})}>
                {clean}
              </Text>
              {trailing}
            </React.Fragment>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </Text>
  );
}

export default function ArticleDetailView({
  slug,
  dayStatusMap = {},
  onBack,
  onOpenArticle,
  onOpenPrivacy,
  session,
}) {
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [zoomUri, setZoomUri] = useState(null);
  const [posterIdx, setPosterIdx] = useState(0);

  const fetchDetail = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const data = await apiGet(`/api/articles/slug/${encodeURIComponent(slug)}`);
        setArticle(data);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [slug]
  );

  useEffect(() => {
    fetchDetail(false);
  }, [fetchDetail]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={COLORS.ink} />
      </View>
    );
  }

  if (error || !article) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error || 'Articolo non trovato'}</Text>
        <Pressable style={styles.backBtn} onPress={onBack}>
          <Text style={styles.backBtnText}>← Torna indietro</Text>
        </Pressable>
      </View>
    );
  }

  const postersRaw = [
    ...new Set([...parseJsonArray(article.cover_urls), article.cover_url].filter(Boolean)),
  ];
  const primaryImg = postersRaw[0] || firstArticleImage(article);
  const posterUris = postersRaw.map((u) => resolveMediaUrl(u)).filter(Boolean);
  const activePosterIdx = posterUris.length ? posterIdx % posterUris.length : 0;
  const coverUri = posterUris[activePosterIdx] || resolveMediaUrl(primaryImg);
  const gallery = parseJsonArray(article.gallery_urls).filter(
    (u) => u && u !== primaryImg && !postersRaw.includes(u)
  );
  const videos = allArticleVideos(article);

  const startLabel = formatDate(article.event_start);
  const endLabel = formatDate(article.event_end);
  const dateRange =
    startLabel && endLabel && startLabel !== endLabel ? `${startLabel} – ${endLabel}` : startLabel;

  const backLabel =
    article.type === 'evento'
      ? 'Torna agli appuntamenti'
      : article.type === 'attrazione'
        ? 'Torna ad Attrazioni & Divertimento'
        : article.type === 'avviso'
          ? 'Torna agli avvisi'
          : 'Torna alle notizie';

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => fetchDetail(true)} />
      }
    >
      <Pressable style={styles.backBtn} onPress={onBack}>
        <Text style={styles.backBtnText}>← {backLabel}</Text>
      </Pressable>

      <View style={styles.metaRow}>
        <Text
          style={[
            styles.badgeType,
            article.type === 'avviso' && styles.badgeAvviso,
          ]}
        >
          {articleTypeLabel(article.type)}
        </Text>
        {statusForArticle(article, dayStatusMap) ? (
          <Text style={[styles.badgeType, styles.badgeAvviso]}>
            {statusLabel(statusForArticle(article, dayStatusMap))}
          </Text>
        ) : null}
        {article.type !== 'evento' &&
        article.type !== 'attrazione' &&
        article.published_at ? (
          <Text style={styles.metaDate}>{formatDate(article.published_at)}</Text>
        ) : null}
      </View>

      <Text style={styles.title}>{cleanEditorialText(article.title)}</Text>
      {article.subtitle ? (
        <Text style={styles.subtitle}>{cleanEditorialText(article.subtitle)}</Text>
      ) : null}

      {dateRange || article.location ? (
        <Text style={styles.whenWhere}>
          {[dateRange, article.location].filter(Boolean).join(' · ')}
        </Text>
      ) : null}

      {coverUri ? (
        <View style={{ position: 'relative' }}>
          <Pressable onPress={() => setZoomUri(coverUri)}>
            <SmartImage
              uri={coverUri}
              minRatio={0.42}
              maxRatio={2.4}
              resizeMode={
                article.type === 'attrazione' ||
                String(coverUri || '').includes('/quarta-stefania/') ||
                String(coverUri || '').includes('/simona-quarta/')
                  ? 'contain'
                  : 'cover'
              }
              stampStatus={statusForArticle(article, dayStatusMap)}
              style={styles.coverImage}
            />
          </Pressable>
          {posterUris.length > 1 ? (
            <>
              <View style={styles.posterCounterPill}>
                <Text style={styles.posterCounterText}>
                  Locandina {activePosterIdx + 1} di {posterUris.length}
                </Text>
              </View>
              <Pressable
                style={[styles.posterArrowBtn, { left: 8 }]}
                onPress={() =>
                  setPosterIdx((i) => (i - 1 + posterUris.length) % posterUris.length)
                }
              >
                <Text style={styles.posterArrowText}>‹</Text>
              </Pressable>
              <Pressable
                style={[styles.posterArrowBtn, { right: 8 }]}
                onPress={() => setPosterIdx((i) => (i + 1) % posterUris.length)}
              >
                <Text style={styles.posterArrowText}>›</Text>
              </Pressable>
            </>
          ) : null}
        </View>
      ) : null}

      {videos.length > 0 ? (
        <View style={styles.videoStack}>
          {videos.map((vUrl, idx) => {
            const target = resolveMediaUrl(vUrl);
            return (
              <Pressable
                key={`${vUrl}-${idx}`}
                style={styles.videoButton}
                onPress={() => target && Linking.openURL(target).catch(() => {})}
              >
                <Text style={styles.videoButtonText}>
                  ▶ {videos.length > 1 ? `Guarda il video ${idx + 1} di ${videos.length}` : 'Guarda il video completo'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <LinkedBody text={cleanEditorialText(article.body)} />

      {article.slug === 'simona-quarta-elevation-coach' ? (
        <View style={styles.videoStack}>
          <Pressable
            style={styles.videoButton}
            onPress={() => Linking.openURL('tel:+393277076235').catch(() => {})}
          >
            <Text style={styles.videoButtonText}>📞 Live Coach · 327 707 6235</Text>
          </Pressable>
          <Pressable
            style={styles.videoButton}
            onPress={() => Linking.openURL('https://www.simonaquarta.com/').catch(() => {})}
          >
            <Text style={styles.videoButtonText}>🌐 Sito ufficiale · simonaquarta.com ↗</Text>
          </Pressable>
          <Pressable
            style={styles.videoButton}
            onPress={() =>
              Linking.openURL('https://www.instagram.com/simonaquartalrs/').catch(() => {})
            }
          >
            <Text style={styles.videoButtonText}>📸 Instagram · @simonaquartalrs ↗</Text>
          </Pressable>
        </View>
      ) : null}

      {gallery.length > 0 ? (
        <View style={styles.galleryWrap}>
          <Text style={styles.galleryHeading}>Galleria e schede ({gallery.length})</Text>
          <View style={styles.galleryStack}>
            {gallery.map((src, idx) => {
              const uri = resolveMediaUrl(src);
              return (
                <Pressable
                  key={`${src}-${idx}`}
                  style={styles.galleryItemWrap}
                  onPress={() => uri && setZoomUri(uri)}
                >
                  <SmartImage uri={uri} minRatio={0.65} maxRatio={2.5} />
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {article.type === 'evento' || article.type === 'attrazione' ? (
        <View style={styles.reviewsSection}>
          <Text style={styles.galleryHeading}>
            {article.type === 'attrazione'
              ? 'Recensioni sull’attrazione'
              : 'Recensioni sull’evento'}
          </Text>
          <EventReviewsBlock
            fixedSlug={article.slug}
            fixedTitle={article.title}
            onOpenArticle={onOpenArticle}
            onOpenPrivacy={onOpenPrivacy}
            session={session}
          />
        </View>
      ) : null}

      <Pressable style={[styles.backBtn, { marginTop: 22 }]} onPress={onBack}>
        <Text style={styles.backBtnText}>← {backLabel}</Text>
      </Pressable>

      <Modal
        visible={Boolean(zoomUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomUri(null)}
      >
        <Pressable style={styles.zoomBackdrop} onPress={() => setZoomUri(null)}>
          {zoomUri ? (
            <View style={styles.zoomCard}>
              <Image source={{ uri: zoomUri }} style={styles.zoomImage} resizeMode="contain" />
              <Pressable style={styles.zoomCloseBtn} onPress={() => setZoomUri(null)}>
                <Text style={styles.zoomCloseText}>Chiudi foto</Text>
              </Pressable>
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 14,
    paddingBottom: 38,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    fontFamily: SANS,
    color: COLORS.red,
    marginBottom: 12,
    textAlign: 'center',
  },
  backBtn: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingVertical: 6,
    paddingHorizontal: 11,
    marginBottom: 12,
  },
  backBtnText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: COLORS.ink,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  badgeType: {
    borderWidth: 1,
    borderColor: COLORS.red,
    color: COLORS.red,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeAvviso: {
    backgroundColor: COLORS.red,
    color: '#ffffff',
  },
  metaDate: {
    fontSize: 11,
    color: COLORS.muted,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: SERIF,
    fontSize: 23,
    fontWeight: '700',
    color: COLORS.ink,
    lineHeight: 29,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: SERIF,
    fontStyle: 'italic',
    fontSize: 16,
    color: COLORS.muted,
    lineHeight: 22,
    marginBottom: 8,
  },
  whenWhere: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.red,
    marginBottom: 12,
  },
  coverImage: {
    marginBottom: 14,
  },
  videoStack: {
    gap: 8,
    marginBottom: 14,
  },
  videoButton: {
    backgroundColor: COLORS.red,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  videoButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  bodyText: {
    fontFamily: SERIF,
    fontSize: 17,
    lineHeight: 27,
    color: COLORS.ink,
  },
  extLink: {
    color: COLORS.blue,
    textDecorationLine: 'underline',
  },
  galleryWrap: {
    marginTop: 22,
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
    paddingTop: 14,
  },
  reviewsSection: {
    marginTop: 24,
    borderTopWidth: 2,
    borderTopColor: COLORS.ink,
    paddingTop: 14,
  },
  galleryHeading: {
    fontFamily: SERIF,
    fontSize: 15,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.ink,
    marginBottom: 12,
  },
  galleryStack: {
    gap: 12,
  },
  galleryItemWrap: {
    width: '100%',
  },
  zoomBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 13, 0.9)',
    justifyContent: 'center',
    padding: 16,
  },
  zoomCard: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: COLORS.ink,
    overflow: 'hidden',
  },
  zoomImage: {
    width: '100%',
    height: 400,
    backgroundColor: '#141210',
  },
  zoomCloseBtn: {
    backgroundColor: COLORS.ink,
    paddingVertical: 11,
    alignItems: 'center',
  },
  zoomCloseText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  posterCounterPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(155, 27, 32, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  posterCounterText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
  },
  posterArrowBtn: {
    position: 'absolute',
    top: '44%',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(20, 18, 16, 0.84)',
    borderWidth: 1,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterArrowText: {
    color: '#ffffff',
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '700',
  },
});
