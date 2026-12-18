import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { apiPost } from '../api';
import { CONTACT_EMAIL, PRIVACY_POLICY_URL } from '../contentSort';
import { COLORS, SANS, SERIF } from '../theme';

export const COLLAB_CATEGORIES = [
  'Richiesta Informazioni',
  'Musica Live · Band & Artisti',
  'Mercatini & Artigianato',
  'Laboratori & Attività Bambini',
  'Yoga, Sport & Benessere',
  'Partner & Sponsorizzazioni',
  'Redazione, Foto & Associazioni',
];

export default function CollaborateModal({
  open,
  initialCategory = '',
  onClose,
  onOpenPrivacy,
}) {
  const [fullName, setFullName] = useState('');
  const [organization, setOrganization] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState(
    initialCategory && COLLAB_CATEGORIES.includes(initialCategory)
      ? initialCategory
      : COLLAB_CATEGORIES[0]
  );
  const [message, setMessage] = useState('');
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedData, setSubmittedData] = useState(null);

  useEffect(() => {
    if (open) {
      if (initialCategory && COLLAB_CATEGORIES.includes(initialCategory)) {
        setCategory(initialCategory);
      }
      setError('');
      setSubmittedData(null);
    }
  }, [open, initialCategory]);

  async function handleSubmit() {
    setError('');
    if (fullName.trim().length < 2) {
      setError('Inserisci il tuo nome e cognome.');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Inserisci un indirizzo email valido.');
      return;
    }
    if (message.trim().length < 5) {
      setError('Scrivi un breve messaggio con la tua richiesta o proposta.');
      return;
    }
    if (!privacyAccepted) {
      setError('Spunta il consenso all’Informativa sulla Privacy per inviare la richiesta.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiPost('/api/collaborations', {
        full_name: fullName.trim(),
        organization: organization.trim(),
        email: email.trim(),
        phone: phone.trim(),
        category,
        message: message.trim(),
      });
      setSubmittedData({
        fullName: fullName.trim(),
        category,
        emailSent: Boolean(res?.email_sent),
      });
      setFullName('');
      setOrganization('');
      setEmail('');
      setPhone('');
      setMessage('');
      setPrivacyAccepted(false);
    } catch (err) {
      setError(err.message || 'Errore durante l’invio della richiesta.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal visible={Boolean(open)} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.kicker}>Villa Comunale · Lecce</Text>
              <Text style={styles.title}>Collabora o Richiedi Info</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} accessibilityLabel="Chiudi">
              <Text style={styles.closeBtnText}>×</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {submittedData ? (
              <View style={styles.successBox}>
                <Text style={styles.kicker}>Richiesta registrata</Text>
                <Text style={styles.successTitle}>
                  Grazie {submittedData.fullName}, abbiamo ricevuto il tuo messaggio!
                </Text>
                <Text style={styles.successText}>
                  La tua proposta per «{submittedData.category}» è stata inviata direttamente alla
                  segreteria della Villa Comunale ({CONTACT_EMAIL}). Ti risponderemo al più presto.
                </Text>
                <Pressable style={styles.submitBtn} onPress={onClose}>
                  <Text style={styles.submitBtnText}>Chiudi finestra</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Text style={styles.lead}>
                  Vuoi suonare dal vivo, esporre ai mercatini, proporre laboratori, sponsorizzare o
                  chiedere informazioni? Il messaggio arriva subito a {CONTACT_EMAIL}.
                </Text>

                <Text style={styles.label}>Ambito *</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.catRow}
                >
                  {COLLAB_CATEGORIES.map((cat) => {
                    const active = category === cat;
                    return (
                      <Pressable
                        key={cat}
                        style={[styles.catChip, active && styles.catChipActive]}
                        onPress={() => setCategory(cat)}
                      >
                        <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                          {cat}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>

                <Text style={styles.label}>Nome e Cognome *</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Es. Marco Rossi"
                  placeholderTextColor={COLORS.muted}
                />

                <Text style={styles.label}>Band / Associazione / Azienda (opzionale)</Text>
                <TextInput
                  style={styles.input}
                  value={organization}
                  onChangeText={setOrganization}
                  placeholder="Nome gruppo, attività o associazione"
                  placeholderTextColor={COLORS.muted}
                />

                <Text style={styles.label}>Email *</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="nome@esempio.it"
                  placeholderTextColor={COLORS.muted}
                />

                <Text style={styles.label}>Telefono (opzionale)</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="Es. 333 1234567"
                  placeholderTextColor={COLORS.muted}
                />

                <Text style={styles.label}>Messaggio / Proposta *</Text>
                <TextInput
                  style={[styles.input, styles.textarea]}
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  textAlignVertical="top"
                  placeholder="Descrivi la tua richiesta o proposta per la Villa Comunale..."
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
                    Ho letto l’
                    <Text
                      style={styles.consentLink}
                      onPress={() => {
                        if (onOpenPrivacy) {
                          onClose();
                          onOpenPrivacy();
                        } else {
                          Linking.openURL(PRIVACY_POLICY_URL).catch(() => {});
                        }
                      }}
                    >
                      Informativa sulla Privacy
                    </Text>{' '}
                    e acconsento al trattamento dei dati inseriti per ricevere risposta. *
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
                    <Text style={styles.submitBtnText}>Invia alla Villa Comunale →</Text>
                  )}
                </Pressable>
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 18, 14, 0.62)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: '#ffffff',
    borderTopWidth: 2,
    borderTopColor: COLORS.ink,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ink,
    backgroundColor: COLORS.paperSoft,
  },
  kicker: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: COLORS.red,
  },
  title: {
    fontFamily: SERIF,
    fontSize: 20,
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
  body: {
    padding: 16,
    paddingBottom: 34,
  },
  lead: {
    fontFamily: SERIF,
    fontSize: 14.5,
    lineHeight: 20,
    color: COLORS.muted,
    marginBottom: 12,
  },
  label: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: COLORS.ink,
    marginBottom: 5,
    marginTop: 8,
  },
  catRow: {
    gap: 6,
    paddingBottom: 6,
  },
  catChip: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingHorizontal: 10,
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
    color: COLORS.ink,
  },
  catChipTextActive: {
    color: '#ffffff',
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: '#ffffff',
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 14,
    color: COLORS.ink,
  },
  textarea: {
    minHeight: 96,
  },
  errorText: {
    fontFamily: SANS,
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.red,
    marginTop: 10,
  },
  submitBtn: {
    marginTop: 14,
    backgroundColor: COLORS.ink,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  submitBtnText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  privacyLink: {
    marginTop: 10,
  },
  privacyLinkText: {
    fontFamily: SANS,
    fontSize: 11.5,
    color: COLORS.muted,
    textDecorationLine: 'underline',
    textAlign: 'center',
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
  successBox: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: COLORS.paperSoft,
    padding: 16,
  },
  successTitle: {
    fontFamily: SERIF,
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 4,
    marginBottom: 8,
  },
  successText: {
    fontFamily: SERIF,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.ink,
  },
});
