import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { apiDelete, apiPost } from '../api';
import { CONTACT_EMAIL, DELETE_ACCOUNT_URL, PRIVACY_POLICY_URL } from '../contentSort';
import { COLORS, SANS, SERIF } from '../theme';

const EMPTY_REG = {
  first_name: '',
  last_name: '',
  company_name: '',
  vat_number: '',
  city: '',
  address: '',
  email: '',
  password: '',
  communication: '',
};

const PROFILE_FIELDS = [
  ['first_name', 'Nome'],
  ['last_name', 'Cognome'],
  ['company_name', 'Ragione sociale'],
  ['vat_number', 'Partita IVA'],
  ['city', 'Città'],
  ['address', 'Indirizzo'],
  ['email', 'Email'],
  ['communication', 'Comunicazione inviata'],
];

export default function AccountView({
  session,
  initialMode = 'login',
  onLoginSuccess,
  onLogout,
  onOpenPrivacy,
}) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [reg, setReg] = useState(EMPTY_REG);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  async function handleDeleteMyAccount() {
    if (!session?.token) return;
    setDeleting(true);
    setError('');
    try {
      await apiDelete('/api/auth/me', session.token);
      setConfirmDelete(false);
      setInfoMsg('Il tuo account e i dati personali associati sono stati eliminati definitivamente.');
      onLogout();
    } catch (e) {
      setError(e.message || 'Errore durante l’eliminazione dell’account.');
    } finally {
      setDeleting(false);
    }
  }

  if (session?.user) {
    const u = session.user;
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.kicker}>Area Cliente</Text>
        <Text style={styles.heading}>Il tuo profilo</Text>
        <Text style={styles.lead}>
          {[u.first_name, u.last_name].filter(Boolean).join(' ') || u.name}
        </Text>

        <View style={styles.profileBox}>
          {PROFILE_FIELDS.map(([key, label], idx) => (
            <View
              key={key}
              style={[
                styles.profileRow,
                idx === PROFILE_FIELDS.length - 1 && { borderBottomWidth: 0 },
              ]}
            >
              <Text style={styles.profileLabel}>{label}</Text>
              <Text style={styles.profileValue}>{u[key] || '—'}</Text>
            </View>
          ))}
        </View>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Pressable style={styles.submitBtn} onPress={onLogout} disabled={deleting}>
          <Text style={styles.submitBtnText}>Esci</Text>
        </Pressable>

        <View style={styles.deleteZone}>
          <Text style={styles.deleteZoneTitle}>Eliminazione account</Text>
          <Text style={styles.deleteZoneText}>
            Dalla tua pagina personale puoi richiedere ed eseguire in qualsiasi momento la
            cancellazione definitiva del tuo account registrato su La Villa Comunale.
          </Text>

          <View style={styles.infoDetailBox}>
            <Text style={styles.infoDetailHead}>• Come richiedere la cancellazione</Text>
            <Text style={styles.infoDetailBody}>
              Tocca «Elimina il mio account» qui sotto e conferma per la rimozione immediata, oppure
              usa la pagina web villacomunalelecce.it/eliminazione-account o scrivi a{' '}
              {CONTACT_EMAIL}.
            </Text>

            <Text style={styles.infoDetailHead}>• Quali dati vengono eliminati</Text>
            <Text style={styles.infoDetailBody}>
              Email, password cifrata, nome, cognome, ragione sociale, P.IVA, città, indirizzo,
              comunicazione di registrazione, richieste di collaborazione e recensioni associate.
            </Text>

            <Text style={styles.infoDetailHead}>
              • Quali dati vengono conservati e per quanto tempo
            </Text>
            <Text style={styles.infoDetailBody}>
              Nel database attivo non resta alcun dato del profilo (0 giorni). Eventuali copie di
              backup cifrate si sovrascrivono entro 30 giorni e i log di sicurezza entro 90 giorni;
              eventuali documenti fiscali obbligatori sono conservati solo se previsti per legge
              (fino a 10 anni, art. 2220 c.c.).
            </Text>

            <Text style={styles.infoDetailHead}>• Come contattare l’assistenza</Text>
            <Text style={styles.infoDetailBody}>
              Scrivi a {CONTACT_EMAIL} (Titolare: Andiamo S.r.l.s. – Lecce; risposta entro 48h ed
              evasione richieste manuali entro 7 giorni lavorativi).
            </Text>
          </View>

          {!confirmDelete ? (
            <View style={{ gap: 8 }}>
              <Pressable
                style={styles.deleteBtnOutline}
                onPress={() => {
                  setError('');
                  setConfirmDelete(true);
                }}
              >
                <Text style={styles.deleteBtnOutlineText}>Elimina il mio account</Text>
              </Pressable>
              <Pressable
                onPress={() => Linking.openURL(DELETE_ACCOUNT_URL).catch(() => {})}
                style={{ paddingVertical: 4 }}
              >
                <Text style={styles.webDeleteLink}>
                  Apri pagina web completa villacomunalelecce.it/eliminazione-account ↗
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmWarning}>
                Confermi l’eliminazione definitiva e immediata del tuo account ({u.email})?
                L’operazione non può essere annullata.
              </Text>
              <View style={styles.confirmActions}>
                <Pressable
                  style={styles.cancelBtn}
                  disabled={deleting}
                  onPress={() => setConfirmDelete(false)}
                >
                  <Text style={styles.cancelBtnText}>Annulla</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteBtnDanger}
                  disabled={deleting}
                  onPress={handleDeleteMyAccount}
                >
                  {deleting ? (
                    <ActivityIndicator color="#ffffff" size="small" />
                  ) : (
                    <Text style={styles.deleteBtnDangerText}>Conferma eliminazione</Text>
                  )}
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    );
  }

  async function handleLogin() {
    setError('');
    setPending(true);
    try {
      const res = await apiPost('/api/auth/login', { email: email.trim(), password });
      if (res?.user?.role !== 'cliente') {
        setError('Questo accesso è riservato ai clienti. Usa il modulo di registrazione.');
        return;
      }
      onLoginSuccess(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }

  async function handleRegister() {
    setError('');
    if (!reg.communication.trim()) {
      setError('Scrivi una breve comunicazione o presentazione da inviare.');
      return;
    }
    if (!privacyAccepted) {
      setError('Devi prendere visione e accettare l’Informativa sulla Privacy per registrarti.');
      return;
    }
    setPending(true);
    try {
      const res = await apiPost('/api/auth/register', reg);
      onLoginSuccess(res);
    } catch (e) {
      setError(e.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {mode === 'login' ? (
        <View>
          <Text style={styles.kicker}>Area Cliente</Text>
          <Text style={styles.heading}>Login</Text>
          <Text style={styles.lead}>Inserisci le tue credenziali per accedere al tuo profilo.</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="nome@azienda.it"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
          />

          {infoMsg ? <Text style={styles.successText}>{infoMsg}</Text> : null}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable style={styles.submitBtn} onPress={handleLogin} disabled={pending}>
            {pending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitBtnText}>Login</Text>
            )}
          </Pressable>

          <View style={styles.switchNote}>
            <Text style={styles.switchNoteText}>Non sei ancora registrato? </Text>
            <Pressable
              onPress={() => {
                setError('');
                setInfoMsg('');
                setMode('register');
              }}
            >
              <Text style={styles.switchNoteLink}>Registrati</Text>
            </Pressable>
          </View>

          <Pressable
            style={{ marginTop: 14 }}
            onPress={() => Linking.openURL(DELETE_ACCOUNT_URL).catch(() => {})}
          >
            <Text style={styles.webDeleteLink}>
              Eliminazione account e informazioni sulla gestione dati →
            </Text>
          </Pressable>
        </View>
      ) : (
        <View>
          <Text style={styles.kicker}>Registrazione</Text>
          <Text style={styles.heading}>Modulo di registrazione</Text>
          <Text style={styles.lead}>Registrati con i dati della tua attività.</Text>

          <Text style={styles.label}>Nome</Text>
          <TextInput
            style={styles.input}
            value={reg.first_name}
            onChangeText={(v) => setReg((c) => ({ ...c, first_name: v }))}
          />

          <Text style={styles.label}>Cognome</Text>
          <TextInput
            style={styles.input}
            value={reg.last_name}
            onChangeText={(v) => setReg((c) => ({ ...c, last_name: v }))}
          />

          <Text style={styles.label}>Ragione sociale</Text>
          <TextInput
            style={styles.input}
            value={reg.company_name}
            onChangeText={(v) => setReg((c) => ({ ...c, company_name: v }))}
          />

          <Text style={styles.label}>Partita IVA (11 cifre)</Text>
          <TextInput
            style={styles.input}
            value={reg.vat_number}
            onChangeText={(v) => setReg((c) => ({ ...c, vat_number: v }))}
            keyboardType="number-pad"
            maxLength={11}
          />

          <Text style={styles.label}>Città</Text>
          <TextInput
            style={styles.input}
            value={reg.city}
            onChangeText={(v) => setReg((c) => ({ ...c, city: v }))}
          />

          <Text style={styles.label}>Indirizzo</Text>
          <TextInput
            style={styles.input}
            value={reg.address}
            onChangeText={(v) => setReg((c) => ({ ...c, address: v }))}
          />

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={reg.email}
            onChangeText={(v) => setReg((c) => ({ ...c, email: v.trim() }))}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Password (min. 6 caratteri) *</Text>
          <TextInput
            style={styles.input}
            value={reg.password}
            onChangeText={(v) => setReg((c) => ({ ...c, password: v }))}
            secureTextEntry
          />

          <Text style={styles.label}>Comunicazione per la Villa Comunale *</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={reg.communication}
            onChangeText={(v) => setReg((c) => ({ ...c, communication: v }))}
            multiline
            textAlignVertical="top"
            placeholder="Presenta brevemente la tua attività, richiesta o proposta..."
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
                onPress={() =>
                  onOpenPrivacy
                    ? onOpenPrivacy()
                    : Linking.openURL(PRIVACY_POLICY_URL).catch(() => {})
                }
              >
                Informativa sulla Privacy
              </Text>{' '}
              e acconsento al trattamento dei dati per la gestione dell’account Area Cliente. *
            </Text>
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable style={styles.submitBtn} onPress={handleRegister} disabled={pending}>
            {pending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitBtnText}>Registrati</Text>
            )}
          </Pressable>

          <View style={styles.switchNote}>
            <Text style={styles.switchNoteText}>Hai già un profilo? </Text>
            <Pressable
              onPress={() => {
                setError('');
                setMode('login');
              }}
            >
              <Text style={styles.switchNoteLink}>Torna al Login</Text>
            </Pressable>
          </View>

          <Pressable
            style={{ marginTop: 12 }}
            onPress={() => Linking.openURL(DELETE_ACCOUNT_URL).catch(() => {})}
          >
            <Text style={styles.webDeleteLink}>
              Subito dopo la registrazione troverai nel profilo anche la sezione Eliminazione
              account →
            </Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  kicker: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: COLORS.red,
    marginBottom: 3,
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
    fontStyle: 'italic',
    fontSize: 15,
    color: COLORS.muted,
    marginBottom: 14,
  },
  label: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: COLORS.ink,
    marginBottom: 4,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: '#ffffff',
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 15,
    color: COLORS.ink,
  },
  textarea: {
    minHeight: 96,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 14,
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
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.ink,
  },
  consentLink: {
    color: COLORS.red,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  errorText: {
    color: COLORS.red,
    fontSize: 13,
    marginTop: 10,
  },
  submitBtn: {
    backgroundColor: COLORS.ink,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 18,
  },
  submitBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  switchNote: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 16,
  },
  switchNoteText: {
    fontFamily: SERIF,
    fontSize: 15,
    color: COLORS.muted,
  },
  switchNoteLink: {
    fontFamily: SERIF,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.red,
    textDecorationLine: 'underline',
  },
  profileBox: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: '#ffffff',
  },
  profileRow: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  profileLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.muted,
  },
  profileValue: {
    fontFamily: SERIF,
    fontSize: 16,
    color: COLORS.ink,
    marginTop: 2,
  },
  successText: {
    color: '#1f7a39',
    fontSize: 13.5,
    fontWeight: '600',
    marginTop: 10,
  },
  webDeleteLink: {
    fontFamily: SANS,
    fontSize: 12,
    color: COLORS.muted,
    textDecorationLine: 'underline',
  },
  deleteZone: {
    marginTop: 28,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
  },
  deleteZoneTitle: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    color: COLORS.red,
    marginBottom: 4,
  },
  deleteZoneText: {
    fontFamily: SERIF,
    fontSize: 14,
    color: COLORS.muted,
    lineHeight: 20,
    marginBottom: 12,
  },
  infoDetailBox: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.paperSoft,
    padding: 12,
    marginBottom: 14,
  },
  infoDetailHead: {
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 6,
    marginBottom: 2,
  },
  infoDetailBody: {
    fontFamily: SERIF,
    fontSize: 13.5,
    lineHeight: 19,
    color: COLORS.muted,
    marginBottom: 4,
  },
  deleteBtnOutline: {
    borderWidth: 1,
    borderColor: COLORS.red,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  deleteBtnOutlineText: {
    color: COLORS.red,
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  confirmBox: {
    borderWidth: 1,
    borderColor: COLORS.red,
    backgroundColor: '#fff8f8',
    padding: 12,
  },
  confirmWarning: {
    fontFamily: SERIF,
    fontSize: 14,
    color: COLORS.ink,
    lineHeight: 20,
    marginBottom: 12,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: '#ffffff',
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: COLORS.ink,
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  deleteBtnDanger: {
    flex: 1,
    backgroundColor: COLORS.red,
    paddingVertical: 10,
    alignItems: 'center',
  },
  deleteBtnDangerText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
