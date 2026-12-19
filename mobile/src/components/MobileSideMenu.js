import React, { useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { EVENT_CATEGORIES } from '../calendarData';
import {
  CONTACT_EMAIL,
  COOKIE_POLICY_URL,
  DELETE_ACCOUNT_URL,
  SOCIALS,
  STAFF_CONTACTS,
} from '../contentSort';
import { COLORS, SANS, SERIF } from '../theme';

export default function MobileSideMenu({
  open,
  activeTab,
  avvisiCount = 0,
  session,
  onClose,
  onSelectTab,
  onSelectProjectSub,
  onSelectMediaCategory,
  onSelectEventCategory,
  onOpenAccount,
  onOpenCollaborate,
}) {
  const [eventsExpanded, setEventsExpanded] = useState(false);
  const [projectExpanded, setProjectExpanded] = useState(false);
  const [mediaExpanded, setMediaExpanded] = useState(false);

  function goTab(tabId) {
    onSelectTab(tabId);
    onClose();
  }

  function goProject(sub) {
    if (onSelectProjectSub) onSelectProjectSub(sub);
    else onSelectTab('progetto');
    onClose();
  }

  function goMedia(catId) {
    if (onSelectMediaCategory) onSelectMediaCategory(catId);
    else onSelectTab('foto');
    onClose();
  }

  function goCategory(catId) {
    onSelectEventCategory(catId);
    onClose();
  }

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.drawer}>
          <View style={styles.drawerHead}>
            <Text style={styles.drawerTitle}>Menu</Text>
            <Pressable style={styles.closeBtn} onPress={onClose} accessibilityLabel="Chiudi menu">
              <Text style={styles.closeBtnText}>×</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.drawerContent}>
            <Text style={styles.kicker}>Sezioni</Text>

            <Pressable style={styles.menuItem} onPress={() => goTab('home')}>
              <Text style={[styles.menuItemText, activeTab === 'home' && styles.menuItemActive]}>
                Home
              </Text>
            </Pressable>

            <Pressable style={styles.menuItem} onPress={() => goTab('chi-siamo')}>
              <Text
                style={[styles.menuItemText, activeTab === 'chi-siamo' && styles.menuItemActive]}
              >
                Chi siamo
              </Text>
            </Pressable>

            {/* Il progetto */}
            <View style={styles.menuSubWrap}>
              <View style={styles.menuSubHeader}>
                <Pressable style={{ flex: 1, paddingVertical: 10 }} onPress={() => goProject('info')}>
                  <Text
                    style={[styles.menuItemText, activeTab === 'progetto' && styles.menuItemActive]}
                  >
                    Il progetto
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.subToggleBtn}
                  onPress={() => setProjectExpanded((v) => !v)}
                >
                  <Text style={styles.subToggleText}>{projectExpanded ? '▴' : '▾'}</Text>
                </Pressable>
              </View>

              {projectExpanded ? (
                <View style={styles.subList}>
                  <Pressable style={styles.subItem} onPress={() => goProject('info')}>
                    <Text style={styles.subItemText}>Il progetto di riqualificazione</Text>
                  </Pressable>
                  <Pressable style={styles.subItem} onPress={() => goProject('foto')}>
                    <Text style={styles.subItemText}>Foto e tavole del progetto</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>

            {/* Archivio con sottomenu categorie */}
            <View style={styles.menuSubWrap}>
              <View style={styles.menuSubHeader}>
                <Pressable style={{ flex: 1, paddingVertical: 10 }} onPress={() => goMedia('tutti')}>
                  <Text style={[styles.menuItemText, activeTab === 'foto' && styles.menuItemActive]}>
                    Archivio
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.subToggleBtn}
                  onPress={() => setMediaExpanded((v) => !v)}
                >
                  <Text style={styles.subToggleText}>{mediaExpanded ? '▴' : '▾'}</Text>
                </Pressable>
              </View>

              {mediaExpanded ? (
                <View style={styles.subList}>
                  <Pressable style={styles.subItem} onPress={() => goMedia('tutti')}>
                    <Text style={styles.subItemText}>Tutte le foto e i video</Text>
                  </Pressable>
                  <Pressable style={styles.subItem} onPress={() => goMedia('video')}>
                    <Text style={styles.subItemText}>▶ Video degli eventi</Text>
                  </Pressable>
                  <Pressable style={styles.subItem} onPress={() => goMedia('giostre')}>
                    <Text style={styles.subItemText}>🎠 Attrazioni & Divertimento (Giostre)</Text>
                  </Pressable>
                  {EVENT_CATEGORIES.filter((c) => c.id !== 'tutti').map((cat) => (
                    <Pressable
                      key={cat.id}
                      style={styles.subItem}
                      onPress={() => goMedia(cat.id)}
                    >
                      <Text style={styles.subItemText}>{cat.fullLabel}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>

            <Pressable style={styles.menuItem} onPress={() => goTab('cronaca')}>
              <Text style={[styles.menuItemText, activeTab === 'cronaca' && styles.menuItemActive]}>
                Notizie
              </Text>
            </Pressable>

            {/* Appuntamenti con sottomenu categorie */}
            <View style={styles.menuSubWrap}>
              <View style={styles.menuSubHeader}>
                <Pressable style={{ flex: 1, paddingVertical: 10 }} onPress={() => goCategory('tutti')}>
                  <Text
                    style={[styles.menuItemText, activeTab === 'eventi' && styles.menuItemActive]}
                  >
                    Appuntamenti
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.subToggleBtn}
                  onPress={() => setEventsExpanded((v) => !v)}
                >
                  <Text style={styles.subToggleText}>{eventsExpanded ? '▴' : '▾'}</Text>
                </Pressable>
              </View>

              {eventsExpanded ? (
                <View style={styles.subList}>
                  {EVENT_CATEGORIES.map((cat) => (
                    <Pressable
                      key={cat.id}
                      style={styles.subItem}
                      onPress={() => goCategory(cat.id)}
                    >
                      <Text style={styles.subItemText}>{cat.fullLabel}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>

            <Pressable style={styles.menuItemRow} onPress={() => goTab('avvisi')}>
              <Text style={[styles.menuItemText, activeTab === 'avvisi' && styles.menuItemActive]}>
                Avvisi
              </Text>
              {avvisiCount > 0 ? (
                <View style={styles.avvisiBadge}>
                  <Text style={styles.avvisiBadgeText}>{avvisiCount}</Text>
                </View>
              ) : null}
            </Pressable>

            <Pressable style={styles.menuItem} onPress={() => goTab('attrazioni')}>
              <Text
                style={[styles.menuItemText, activeTab === 'attrazioni' && styles.menuItemActive]}
              >
                Attrazioni & Divertimento (Giostre)
              </Text>
            </Pressable>

            <Pressable style={styles.menuItem} onPress={() => goTab('recensioni')}>
              <Text
                style={[styles.menuItemText, activeTab === 'recensioni' && styles.menuItemActive]}
              >
                Recensioni
              </Text>
            </Pressable>

            <Pressable style={styles.menuItem} onPress={() => goTab('contatti')}>
              <Text
                style={[styles.menuItemText, activeTab === 'contatti' && styles.menuItemActive]}
              >
                Contatti
              </Text>
            </Pressable>

            <Pressable style={styles.menuItem} onPress={() => goTab('partner')}>
              <Text style={[styles.menuItemText, activeTab === 'partner' && styles.menuItemActive]}>
                Partner
              </Text>
            </Pressable>

            <Pressable
              style={styles.collabCta}
              onPress={() => {
                onClose();
                if (onOpenCollaborate) onOpenCollaborate('Richiesta Informazioni');
              }}
            >
              <Text style={styles.collabCtaText}>✉ Collabora / Richiedi Info</Text>
            </Pressable>

            <Text style={[styles.kicker, { marginTop: 16 }]}>Area Cliente</Text>
            {session?.user ? (
              <Pressable
                style={styles.menuItem}
                onPress={() => {
                  onOpenAccount('login');
                  onClose();
                }}
              >
                <Text style={styles.menuItemText}>
                  Il tuo profilo ({session.user.first_name || 'Cliente'})
                </Text>
              </Pressable>
            ) : (
              <>
                <Pressable
                  style={styles.menuItem}
                  onPress={() => {
                    onOpenAccount('login');
                    onClose();
                  }}
                >
                  <Text style={styles.menuItemText}>Login</Text>
                </Pressable>
                <Pressable
                  style={styles.menuItem}
                  onPress={() => {
                    onOpenAccount('register');
                    onClose();
                  }}
                >
                  <Text style={styles.menuItemText}>Registrazione Azienda / Partner</Text>
                </Pressable>
              </>
            )}

            <Text style={[styles.kicker, { marginTop: 16 }]}>Contatti rapidi</Text>
            <Pressable
              style={styles.menuItem}
              onPress={() => Linking.openURL(`mailto:${CONTACT_EMAIL}`).catch(() => {})}
            >
              <Text style={styles.menuItemText}>{CONTACT_EMAIL}</Text>
            </Pressable>
            {STAFF_CONTACTS.map((c) => (
              <Pressable
                key={c.id}
                style={styles.menuItem}
                onPress={() => Linking.openURL(`tel:+39${c.phone}`).catch(() => {})}
              >
                <Text style={styles.menuItemSmall}>
                  {c.area} · {c.name} — {c.display}
                </Text>
              </Pressable>
            ))}

            <Text style={[styles.kicker, { marginTop: 16 }]}>Social</Text>
            <View style={styles.socialWrap}>
              {SOCIALS.map((s) => (
                <Pressable
                  key={s.id}
                  style={styles.socialChip}
                  onPress={() => Linking.openURL(s.href).catch(() => {})}
                >
                  <Text style={styles.socialChipText}>{s.name}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.legalRow}>
              <Pressable onPress={() => goTab('privacy')}>
                <Text style={styles.legalLink}>Privacy & Dati App</Text>
              </Pressable>
              <Text style={styles.legalDot}>·</Text>
              <Pressable onPress={() => Linking.openURL(COOKIE_POLICY_URL).catch(() => {})}>
                <Text style={styles.legalLink}>Cookie Policy</Text>
              </Pressable>
              <Text style={styles.legalDot}>·</Text>
              <Pressable onPress={() => Linking.openURL(DELETE_ACCOUNT_URL).catch(() => {})}>
                <Text style={styles.legalLink}>Elimina Account</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>

        <Pressable style={styles.backdrop} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(28, 25, 20, 0.48)',
  },
  drawer: {
    width: '84%',
    maxWidth: 340,
    backgroundColor: '#ffffff',
    borderRightWidth: 2,
    borderRightColor: COLORS.ink,
    paddingTop: 38,
  },
  backdrop: {
    flex: 1,
  },
  drawerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.ink,
  },
  drawerTitle: {
    fontFamily: SERIF,
    fontSize: 20,
    fontWeight: '700',
    textTransform: 'uppercase',
    color: COLORS.ink,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 22,
    lineHeight: 24,
    color: COLORS.ink,
  },
  drawerContent: {
    padding: 16,
    paddingBottom: 42,
  },
  kicker: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: COLORS.red,
    marginBottom: 6,
  },
  menuItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  menuItemRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuItemText: {
    fontFamily: SERIF,
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.ink,
  },
  menuItemSmall: {
    fontFamily: SERIF,
    fontSize: 14.5,
    fontWeight: '600',
    color: COLORS.ink,
  },
  menuItemActive: {
    color: COLORS.red,
    fontWeight: '700',
  },
  avvisiBadge: {
    backgroundColor: COLORS.red,
    paddingHorizontal: 7,
    paddingVertical: 2,
    minWidth: 22,
    alignItems: 'center',
  },
  avvisiBadgeText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
  },
  collabCta: {
    marginTop: 12,
    backgroundColor: COLORS.red,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  collabCtaText: {
    color: '#ffffff',
    fontFamily: SANS,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  menuSubWrap: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.rule,
  },
  menuSubHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subToggleBtn: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderColor: COLORS.rule,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subToggleText: {
    fontSize: 14,
    color: COLORS.ink,
  },
  subList: {
    borderLeftWidth: 2,
    borderLeftColor: COLORS.rule,
    marginLeft: 4,
    paddingLeft: 12,
    paddingBottom: 8,
  },
  subItem: {
    paddingVertical: 7,
  },
  subItemText: {
    fontFamily: SERIF,
    fontSize: 14,
    color: COLORS.muted,
  },
  socialWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  socialChip: {
    borderWidth: 1,
    borderColor: COLORS.ink,
    paddingVertical: 5,
    paddingHorizontal: 9,
  },
  socialChipText: {
    fontFamily: SANS,
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.ink,
    textTransform: 'uppercase',
  },
  legalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.rule,
  },
  legalLink: {
    fontFamily: SANS,
    fontSize: 11,
    color: COLORS.muted,
    textDecorationLine: 'underline',
  },
  legalDot: {
    color: COLORS.muted,
  },
});
