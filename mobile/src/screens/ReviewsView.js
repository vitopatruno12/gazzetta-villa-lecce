import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { apiGet, apiPost } from '../api';
import { PRIVACY_POLICY_URL } from '../contentSort';
import { COLORS, SANS, SERIF } from '../theme';

const RATING_LABELS = {
  1: '1 · Da migliorare',
  2: '2 · Discreto',
  3: '3 · Buono',
  4: '4 · Ottimo',
  5: '5 · Straordinario',
};

function renderStars(value = 0) {
  const n = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function formatReviewDate(value) {
  if (!value) return '';
  try {
    return new Date(value).toLocaleDateString('it-IT', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return String(value).slice(0, 10);
  }
}

export function EventReviewsBlock({
  fixedSlug = '',
  fixedTitle = '',
  selectedSlug = '',
  onSelectSlug,
  onOpenArticle,
  onOpenPrivacy,
  session,
}) {
  const activeSlug = fixedSlug || selectedSlug || '';
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ total: 0, average: 0 });
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const defaultAuthor = session?.user
    ? [session.user.first_name, session.user.last_name].filter(Boolean).join(' ') ||
      session.user.company_name ||
      ''
    : '';

  const [formSlug, setFormSlug] = useState(fixedSlug || selectedSlug || '');
  const [authorName, setAuthorName] = useState(defaultAuthor);
  const [authorEmail, setAuthorEmail] = useState(session?.user?.email || '');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (defaultAuthor && !authorName) setAuthorName(defaultAuthor);
    if (session?.user?.email && !authorEmail) setAuthorEmail(session.user.email);
  }, [defaultAuthor, session, authorName, authorEmail]);

  useEffect(() => {
    if (fixedSlug) setFormSlug(fixedSlug);
    else if (selectedSlug) setFormSlug(selectedSlug);
  }, [fixedSlug, selectedSlug]);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const qs = activeSlug ? `?slug=${encodeURIComponent(activeSlug)}&limit=80` : '?limit=80';
      const data = await apiGet(`/api/reviews${qs}`);
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setSummary(data.summary || { total: 0, average: 0 });
      const evList = (Array.isArray(data.events) ? data.events : []).filter(
        (ev) => ev?.slug && ev.slug !== 'video-sidebar-home' && ev.slug !== 'trh-this'
      );
      setEvents(evList);
      if (!fixedSlug && !selectedSlug && evList.length > 0) {
        setFormSlug((curr) => curr || evList[0].slug);
      }
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [activeSlug, fixedSlug, selectedSlug]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  async function handleSubmit() {
    setError('');
    setSuccessMsg('');
    const targetSlug = fixedSlug || formSlug;
    if (!targetSlug) {
      setError('Seleziona l’evento che desideri recensire.');
      return;
    }
    if (authorName.trim().length < 2) {
      setError('Inserisci il tuo nome (almeno 2 caratteri).');
      return;
    }
    if (comment.trim().length < 5) {
      setError('Scrivi una recensione di almeno 5 caratteri.');
      return;
    }
    if (!privacyAccepted) {
      setError('Accetta l’Informativa sulla Privacy per pubblicare la recensione.');
      return;
    }

    setSubmitting(true);
    try {
      await apiPost('/api/reviews', {
        article_slug: targetSlug,
        author_name: authorName.trim(),
        author_email: authorEmail.trim() || undefined,
        rating,
        title: title.trim() || undefined,
        comment: comment.trim(),
      });
      setTitle('');
      setComment('');
      setPrivacyAccepted(false);
      setSuccessMsg('Grazie! La tua recensione è stata pubblicata sul sito e sull’app.');
      setFormOpen(false);
      await loadReviews();
    } catch (err) {
      setError(err.message || 'Impossibile inviare la recensione.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.summaryBar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>
            {fixedTitle ? `Recensioni · ${fixedTitle}` : 'La voce dei visitatori'}
          </Text>
          <View style={styles.avgRow}>
            <Text style={styles.avgNum}>
              {summary.total > 0 ? Number(summary.average || 0).toFixed(1) : '—'}
            </Text>
            <View>
              <Text style={styles.starsGold}>{renderStars(summary.average || 5)}</Text>
              <Text style={styles.totalLabel}>
                {summary.total || 0} {summary.total === 1 ? 'recensione' : 'recensioni'} pubblicate
              </Text>
            </View>
          </View>
        </View>
        <Pressable style={styles.writeBtn} onPress={() => setFormOpen((v) => !v)}>
          <Text style={styles.writeBtnText}>{formOpen ? 'Chiudi' : '★ Scrivi recensione'}</Text>
        </Pressable>
      </View>

      {!fixedSlug && events.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            style={[styles.filterChip, !selectedSlug && styles.filterChipActive]}
            onPress={() => onSelectSlug && onSelectSlug('')}
          >
            <Text style={[styles.filterChipText, !selectedSlug && styles.filterChipTextActive]}>
              Tutti gli eventi
            </Text>
          </Pressable>
          {events.map((ev) => {
            const active = selectedSlug === ev.slug;
            return (
              <Pressable
                key={ev.slug}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => onSelectSlug && onSelectSlug(ev.slug)}
              >
                <Text
                  style={[styles.filterChipText, active && styles.filterChipTextActive]}
                  numberOfLines={1}
                >
                  {ev.title} {ev.review_count > 0 ? `(${ev.review_count})` : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {successMsg ? (
        <View style={styles.successBanner}>
          <Text style={styles.successBannerText}>{successMsg}</Text>
        </View>
      ) : null}

      {formOpen ? (
        <View style={styles.formCard}>
          <Text style={styles.formHeading}>Lascia la tua recensione</Text>

          {!fixedSlug && events.length > 0 ? (
            <>
              <Text style={styles.label}>Scegli l’evento *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterRow}
              >
                {events.map((ev) => {
                  const active = formSlug === ev.slug;
                  return (
                    <Pressable
                      key={ev.slug}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                      onPress={() => setFormSlug(ev.slug)}
                    >
                      <Text
                        style={[styles.filterChipText, active && styles.filterChipTextActive]}
                        numberOfLines={1}
                      >
                        {ev.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          ) : null}

          <Text style={styles.label}>Valutazione: {RATING_LABELS[rating]}</Text>
          <View style={styles.starPickerRow}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                style={[styles.starBtn, rating >= n && styles.starBtnActive]}
                onPress={() => setRating(n)}
              >
                <Text style={[styles.starBtnText, rating >= n && styles.starBtnTextActive]}>★</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Il tuo nome *</Text>
          <TextInput
            style={styles.input}
            value={authorName}
            onChangeText={setAuthorName}
            placeholder="Es. Giulia M."
            placeholderTextColor={COLORS.muted}
          />

          <Text style={styles.label}>Email (opzionale, non pubblicata)</Text>
          <TextInput
            style={styles.input}
            value={authorEmail}
            onChangeText={setAuthorEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="nome@esempio.it"
            placeholderTextColor={COLORS.muted}
          />

          <Text style={styles.label}>Titolo breve (opzionale)</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Es. Atmosfera bellissima per i bambini"
            placeholderTextColor={COLORS.muted}
          />

          <Text style={styles.label}>Il tuo commento *</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={comment}
            onChangeText={setComment}
            multiline
            textAlignVertical="top"
            placeholder="Racconta la tua esperienza nella Villa Comunale..."
            placeholderTextColor={COLORS.muted}
          />

          <View style={styles.consentRow}>
            <Pressable
              style={[styles.checkboxBox, privacyAccepted && styles.checkboxBoxChecked]}
              onPress={() => setPrivacyAccepted((v) => !v)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: privacyAccepted }}
            >
              {privacyAccepted ? <Text style={styles.checkboxMark}>✓</Text> : null}
            </Pressable>
            <Text style={styles.consentText}>
              Accetto l’
              <Text
                style={styles.consentLink}
                onPress={() =>
                  onOpenPrivacy
                    ? onOpenPrivacy()
                    : Linking.openURL(PRIVACY_POLICY_URL).catch(() => {})
                }
              >
                Informativa sulla Privacy
              </Text>{' '}
              e dichiaro che il commento rispetta le regole di correttezza (contenuti offensivi o
              spam vengono rimossi dalla redazione). *
            </Text>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
            disabled={submitting}
            onPress={handleSubmit}
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.submitBtnText}>Pubblica recensione →</Text>
            )}
          </Pressable>
        </View>
      ) : null}

      {loading ? (
        <View style={{ paddingVertical: 20, alignItems: 'center' }}>
          <ActivityIndicator color={COLORS.ink} />
        </View>
      ) : reviews.length === 0 ? (
        <Text style={styles.emptyText}>
          Ancora nessuna recensione per questa selezione. Scrivi tu la prima esperienza!
        </Text>
      ) : (
        reviews.map((rev) => (
          <View key={rev.id} style={styles.reviewCard}>
            <View style={styles.reviewTop}>
              <Text style={styles.reviewAuthor}>{rev.author_name}</Text>
              <Text style={styles.reviewDate}>{formatReviewDate(rev.created_at)}</Text>
            </View>
            <Text style={styles.starsGoldSmall}>{renderStars(rev.rating)}</Text>
            {!fixedSlug && rev.event_title ? (
              <Pressable
                onPress={() => onOpenArticle && rev.article_slug && onOpenArticle(rev.article_slug)}
              >
                <Text style={styles.reviewEventLink}>Evento: {rev.event_title} →</Text>
              </Pressable>
            ) : null}
            {rev.title ? <Text style={styles.reviewTitle}>{rev.title}</Text> : null}
            <Text style={styles.reviewComment}>{rev.comment}</Text>
          </View>
        ))
      )}
    </View>
  );
}

export default function ReviewsView({
  onOpenArticle,
  onOpenPrivacy,
  session,
  refreshing = false,
  onRefresh,
}) {
  const [selectedSlug, setSelectedSlug] = useState('');

  return (
    <ScrollView
      contentContainerStyle={styles.screenContainer}
      refreshControl={
        onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined
      }
    >
      <Text style={styles.kicker}>Esperienze dal Parco · Giardini Garibaldi</Text>
      <Text style={styles.screenTitle}>Recensioni degli Eventi</Text>
      <Text style={styles.screenLead}>
        Leggi le opinioni dei visitatori su concerti, mercatini, laboratori e attività in Villa o
        condividi la tua esperienza.
      </Text>

      <EventReviewsBlock
        selectedSlug={selectedSlug}
        onSelectSlug={setSelectedSlug}
        onOpenArticle={onOpenArticle}
        onOpenPrivacy={onOpenPrivacy}
        session={session}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    padding: 14,
    paddingBottom: 36,
  },
  screenTitle: {
    fontFamily: SERIF,
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 6,
  },
  screenLead: {
    fontFamily: SERIF,
    fontSize: 15,
    lineHeight: 21,
    color: COLORS.muted,
    marginBottom: 12,
  },
  wrap: {
    marginTop: 4,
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
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.paperSoft,
    padding: 12,
    marginBottom: 12,
  },
  avgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  avgNum: {
    fontFamily: SERIF,
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.ink,
  },
  starsGold: {
    fontSize: 15,
    color: '#b7791f',
    letterSpacing: 1,
  },
  starsGoldSmall: {
    fontSize: 13,
    color: '#b7791f',
    marginBottom: 4,
  },
  totalLabel: {
    fontFamily: SANS,
    fontSize: 11,
    color: COLORS.muted,
  },
  writeBtn: {
    backgroundColor: COLORS.ink,
    paddingVertical: 9,
    paddingHorizontal: 11,
  },
  writeBtnText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  filterRow: {
    gap: 7,
    paddingBottom: 10,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: '#ffffff',
    paddingVertical: 6,
    paddingHorizontal: 10,
    maxWidth: 230,
  },
  filterChipActive: {
    backgroundColor: COLORS.red,
    borderColor: COLORS.red,
  },
  filterChipText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.ink,
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  successBanner: {
    borderWidth: 1,
    borderColor: COLORS.green,
    backgroundColor: '#edf7f0',
    padding: 10,
    marginBottom: 12,
  },
  successBannerText: {
    fontFamily: SANS,
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.green,
  },
  formCard: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: '#ffffff',
    padding: 12,
    marginBottom: 14,
  },
  formHeading: {
    fontFamily: SERIF,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 6,
  },
  label: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.ink,
    marginTop: 8,
    marginBottom: 4,
  },
  starPickerRow: {
    flexDirection: 'row',
    gap: 6,
  },
  starBtn: {
    width: 38,
    height: 36,
    borderWidth: 1,
    borderColor: COLORS.rule,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
  },
  starBtnActive: {
    borderColor: '#b7791f',
    backgroundColor: '#fef8e7',
  },
  starBtnText: {
    fontSize: 20,
    color: '#c2b9ac',
  },
  starBtnTextActive: {
    color: '#b7791f',
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: '#ffffff',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: COLORS.ink,
  },
  textarea: {
    minHeight: 84,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 12,
  },
  checkboxBox: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    flexShrink: 0,
  },
  checkboxBoxChecked: {
    backgroundColor: COLORS.ink,
  },
  checkboxMark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 16,
  },
  consentText: {
    flex: 1,
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.ink,
  },
  consentLink: {
    color: COLORS.red,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  errorText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.red,
    marginTop: 8,
  },
  submitBtn: {
    marginTop: 12,
    backgroundColor: COLORS.ink,
    paddingVertical: 11,
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  emptyText: {
    fontFamily: SERIF,
    fontSize: 14.5,
    color: COLORS.muted,
    fontStyle: 'italic',
    paddingVertical: 12,
  },
  reviewCard: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    paddingVertical: 12,
  },
  reviewTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  reviewAuthor: {
    fontFamily: SERIF,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.ink,
  },
  reviewDate: {
    fontFamily: SANS,
    fontSize: 11,
    color: COLORS.muted,
  },
  reviewEventLink: {
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.red,
    marginBottom: 4,
  },
  reviewTitle: {
    fontFamily: SERIF,
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 3,
  },
  reviewComment: {
    fontFamily: SERIF,
    fontSize: 14.5,
    lineHeight: 21,
    color: COLORS.ink,
  },
});
