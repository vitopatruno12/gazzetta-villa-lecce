import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { resolveMediaUrl } from '../api';
import SmartImage from '../components/SmartImage';
import {
  CONTACT_EMAIL,
  COOKIE_POLICY_URL,
  DELETE_ACCOUNT_URL,
  IUBENDA_PRIVACY_URL,
  PRIVACY_POLICY_URL,
  SOCIALS,
  STAFF_CONTACTS,
} from '../contentSort';
import { COLORS, SANS, SERIF } from '../theme';

const CONTACT_SHOWCASE = [
  {
    src: '/eventi/natale-in-villa/locandina-natale-ufficiale.jpg',
    slug: 'un-natale-in-villa',
    label: 'Natale in Villa',
  },
  {
    src: '/eventi/villaggio-babbo-natale/locandina.jpg',
    slug: 'villaggio-di-babbo-natale',
    label: 'Villaggio di Babbo Natale',
  },
  {
    src: '/eventi/yoga-cristiana-vergari/locandina-holistic-yoga-walking.jpg',
    slug: 'cristiana-vergari-yoga-villa-comunale',
    label: 'Yoga e Benessere',
  },
  {
    src: '/eventi/mercatini-artigianato/logo-mercatini.jpg',
    slug: 'mercatini-di-natale-in-villa',
    label: 'Mercatini di Natale',
  },
];

export function AboutView({ onSwitchTab, onOpenCollaborate }) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.kicker}>La Villa · Giardini Giuseppe Garibaldi</Text>
      <Text style={styles.heading}>Chi siamo</Text>
      <Text style={styles.lead}>
        Andiamo S.r.l.s. gestisce eventi e attività sulla Villa Comunale di Lecce.
      </Text>

      <Text style={styles.paragraph}>
        Andiamo S.r.l.s. è la società che si occupa della programmazione e della gestione degli
        eventi nei Giardini pubblici Giuseppe Garibaldi, la Villa Comunale di Lecce. Lo storico
        giardino è affidato in concessione dal Comune di Lecce: le iniziative si svolgono con il
        patrocinio dell’amministrazione comunale e sono pensate per famiglie, bambini, cittadini e
        visitatori.
      </Text>

      <Text style={styles.paragraph}>
        Obiettivo della gestione è riportare la Villa al centro della vita quotidiana: mercatini,
        musica, laboratori, attività per il benessere, appuntamenti culturali e cura degli spazi
        verdi, con ingresso libero al parco.
      </Text>

      <View style={styles.actionsRow}>
        <Pressable style={styles.primaryBtn} onPress={() => onSwitchTab && onSwitchTab('progetto')}>
          <Text style={styles.primaryBtnText}>Scopri il progetto →</Text>
        </Pressable>
        <Pressable style={styles.outlineBtn} onPress={() => onSwitchTab && onSwitchTab('contatti')}>
          <Text style={styles.outlineBtnText}>Contatti e numeri staff →</Text>
        </Pressable>
      </View>

      <View style={styles.infoBox}>
        <Text style={styles.kicker}>Informazioni e Collaborazioni</Text>
        <Text style={styles.paragraphSmall}>
          Per informazioni, proposte artistiche o partnership scrivi a {CONTACT_EMAIL} oppure invia
          direttamente una richiesta dalla app.
        </Text>
        <View style={styles.actionsRow}>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => onOpenCollaborate && onOpenCollaborate('Richiesta Informazioni')}
          >
            <Text style={styles.primaryBtnText}>Scrivici ora →</Text>
          </Pressable>
          <Pressable
            style={styles.outlineBtn}
            onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(() => {})}
          >
            <Text style={styles.outlineBtnText}>{CONTACT_EMAIL}</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

export function ContactsView({ onOpenCollaborate, onOpenArticle }) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.kicker}>Contatti · Villa Comunale di Lecce</Text>
      <Text style={styles.heading}>Contatti e Numeri Staff</Text>
      <Text style={styles.lead}>
        Scrivi alla redazione o chiama direttamente i referenti delle attività in Villa.
      </Text>

      <Text style={styles.sectionHead}>Email Ufficiale</Text>
      <Pressable
        style={styles.contactCard}
        onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(() => {})}
      >
        <Text style={styles.contactLabel}>Redazione & Segreteria</Text>
        <Text style={styles.contactValue}>{CONTACT_EMAIL}</Text>
      </Pressable>

      <Text style={styles.sectionHead}>Contatti di Telefono</Text>
      <View style={styles.staffList}>
        {STAFF_CONTACTS.map((c, idx) => (
          <Pressable
            key={c.id}
            style={[
              styles.staffRow,
              idx === STAFF_CONTACTS.length - 1 && { borderBottomWidth: 0 },
            ]}
            onPress={() => Linking.openURL(`tel:+39${c.phone}`).catch(() => {})}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.staffArea}>{c.area}</Text>
              <Text style={styles.staffName}>{c.name}</Text>
            </View>
            <Text style={styles.staffPhone}>📞 {c.display}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionHead}>Informazioni, proposte ed eventi</Text>
      <View style={styles.infoBox}>
        <Text style={styles.paragraphSmall}>
          Tutte le richieste di informazioni, partnership e proposte di collaborazione arrivano
          direttamente a {CONTACT_EMAIL}.
        </Text>
        <View style={styles.actionsRow}>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => onOpenCollaborate && onOpenCollaborate('Richiesta Informazioni')}
          >
            <Text style={styles.primaryBtnText}>Richiedi informazioni →</Text>
          </Pressable>
          <Pressable
            style={styles.outlineBtn}
            onPress={() => onOpenCollaborate && onOpenCollaborate('Musica Live · Band & Artisti')}
          >
            <Text style={styles.outlineBtnText}>Proponi collaborazione →</Text>
          </Pressable>
        </View>
      </View>

      <Text style={styles.sectionHead}>Canali Social Ufficiali</Text>
      <View style={styles.socialRow}>
        {SOCIALS.map((s) => (
          <Pressable
            key={s.id}
            style={styles.socialPill}
            onPress={() => Linking.openURL(s.href).catch(() => {})}
          >
            <Text style={styles.socialPillText}>{s.name}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.sectionHead}>Villa Comunale Live</Text>
      <View style={styles.posterGrid}>
        {CONTACT_SHOWCASE.map((item) => (
          <Pressable
            key={item.slug}
            style={styles.posterTile}
            onPress={() => onOpenArticle && onOpenArticle(item.slug)}
          >
            <SmartImage
              uri={resolveMediaUrl(item.src)}
              defaultRatio={0.8}
              minRatio={0.7}
              maxRatio={1.2}
              bordered={false}
            />
            <Text style={styles.posterLabel} numberOfLines={1}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

export function PrivacyView({ onOpenAccount }) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.kicker}>GDPR · Regolamento UE 2016/679</Text>
      <Text style={styles.heading}>Informativa Privacy & Sicurezza Dati</Text>
      <Text style={styles.lead}>
        Informativa sul trattamento dei dati personali per l’app ufficiale «La Villa Comunale»
        (it.villacomunalelecce.app) e il portale villacomunalelecce.it.
      </Text>

      <Text style={styles.sectionHead}>1. Titolare del Trattamento</Text>
      <Text style={styles.paragraphSmall}>
        Il Titolare del trattamento è Andiamo S.r.l.s., soggetto gestore della programmazione eventi
        e delle attività presso i Giardini pubblici Giuseppe Garibaldi – Villa Comunale di Lecce
        (73100 Lecce). Per qualsiasi richiesta relativa alla privacy scrivi a {CONTACT_EMAIL}.
      </Text>

      <Text style={styles.sectionHead}>2. Dati trattati nell’App Mobile</Text>
      <Text style={styles.paragraphSmall}>
        La consultazione di notizie, avvisi, calendario eventi, foto, video e progetto è libera e
        non richiede registrazione. L’app raccoglie esclusivamente i dati inseriti volontariamente
        dall’utente nei moduli dedicati:
      </Text>
      <View style={styles.infoBox}>
        <Text style={styles.paragraphSmall}>
          • Area Cliente / Partner: nome, cognome, ragione sociale, P.IVA (opzionale), città,
          indirizzo, email, password cifrata e comunicazione iniziale.{'\n'}
          • Modulo Collabora / Richiedi Info: nome, email, telefono (opzionale), categoria e
          messaggio.{'\n'}
          • Recensioni Eventi: nome visualizzato, email di verifica (mai pubblicata), voto e testo
          della recensione soggetto a moderazione.
        </Text>
      </View>

      <Text style={styles.sectionHead}>3. Nessun permesso invasivo né tracciamento</Text>
      <Text style={styles.paragraphSmall}>
        L’app «La Villa Comunale» non richiede accesso a fotocamera, microfono, rubrica contatti,
        posizione GPS o libreria fotografica del telefono, non contiene SDK pubblicitari di terze
        parti e non effettua tracciamento tra app o siti esterni. Il meteo di Lecce viene mostrato
        tramite coordinate fisse della città senza rilevare la posizione dell’utente. Tutte le
        connessioni sono protette tramite cifratura HTTPS/TLS.
      </Text>

      <Text style={styles.sectionHead}>4. Eliminazione immediata dell’Account e Diritti GDPR</Text>
      <Text style={styles.paragraphSmall}>
        Ai sensi degli artt. 15–22 del GDPR puoi accedere ai tuoi dati, rettificarli o cancellarli
        in qualsiasi momento. Se possiedi un account Area Cliente puoi eliminarlo subito con effetto
        immediato dall’app (Menu → Area Cliente → Il tuo profilo → «Elimina il mio account») oppure
        via web anche senza app installata.
      </Text>

      <View style={styles.actionsRow}>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => onOpenAccount && onOpenAccount('login')}
        >
          <Text style={styles.primaryBtnText}>Area Cliente / Elimina dall’App →</Text>
        </Pressable>
        <Pressable
          style={styles.outlineBtn}
          onPress={() => Linking.openURL(DELETE_ACCOUNT_URL).catch(() => {})}
        >
          <Text style={styles.outlineBtnText}>Pagina Web Elimina Account ↗</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionHead}>5. Documenti Ufficiali sul Web & Cookie Policy</Text>
      <Text style={styles.paragraphSmall}>
        Consulta in qualsiasi momento le versioni web complete dell’informativa sul dominio
        ufficiale villacomunalelecce.it e la Cookie Policy:
      </Text>
      <View style={styles.actionsRow}>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => Linking.openURL(PRIVACY_POLICY_URL).catch(() => {})}
        >
          <Text style={styles.primaryBtnText}>villacomunalelecce.it/privacy ↗</Text>
        </Pressable>
        <Pressable
          style={styles.outlineBtn}
          onPress={() => Linking.openURL(IUBENDA_PRIVACY_URL).catch(() => {})}
        >
          <Text style={styles.outlineBtnText}>Privacy estesa (Iubenda) ↗</Text>
        </Pressable>
        <Pressable
          style={styles.outlineBtn}
          onPress={() => Linking.openURL(COOKIE_POLICY_URL).catch(() => {})}
        >
          <Text style={styles.outlineBtnText}>Cookie Policy ↗</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 38,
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
  heading: {
    fontFamily: SERIF,
    fontSize: 25,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 8,
  },
  lead: {
    fontFamily: SERIF,
    fontSize: 16,
    lineHeight: 22,
    color: COLORS.muted,
    marginBottom: 14,
  },
  paragraph: {
    fontFamily: SERIF,
    fontSize: 16,
    lineHeight: 25,
    color: COLORS.ink,
    marginBottom: 12,
  },
  paragraphSmall: {
    fontFamily: SERIF,
    fontSize: 14.5,
    lineHeight: 21,
    color: COLORS.ink,
    marginBottom: 12,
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
    marginTop: 12,
    marginBottom: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  primaryBtn: {
    backgroundColor: COLORS.ink,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: '#ffffff',
  },
  outlineBtnText: {
    color: COLORS.ink,
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  infoBox: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: COLORS.paperSoft,
    padding: 14,
    marginTop: 8,
  },
  contactCard: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    backgroundColor: '#ffffff',
    padding: 12,
  },
  contactLabel: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.muted,
    marginBottom: 2,
  },
  contactValue: {
    fontFamily: SERIF,
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.red,
  },
  staffList: {
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: '#ffffff',
  },
  staffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  staffArea: {
    fontFamily: SANS,
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.red,
  },
  staffName: {
    fontFamily: SERIF,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.ink,
  },
  staffPhone: {
    fontFamily: SANS,
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  socialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  socialPill: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingVertical: 7,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
  socialPillText: {
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.ink,
    textTransform: 'uppercase',
  },
  posterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  posterTile: {
    width: '48.5%',
    borderWidth: 1,
    borderColor: COLORS.rule,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  posterLabel: {
    fontFamily: SERIF,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
    padding: 7,
    textAlign: 'center',
  },
});
