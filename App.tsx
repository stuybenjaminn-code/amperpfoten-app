import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, BackHandler, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { api, istBeispiel, NichtAngemeldet } from './src/api';
import { INHABER_ANSICHT } from './src/einstellungen';
import { Anmelden, perCode } from './src/screens/Anmelden';
import { Buchen } from './src/screens/Buchen';
import { Heute } from './src/screens/Heute';
import { Kassenbuch } from './src/screens/Kassenbuch';
import { Mehr } from './src/screens/Mehr';
import { PasswortKasten } from './src/screens/Passwort';
import { Runden } from './src/screens/Runden';
import { Termine } from './src/screens/Termine';
import { SitzungAnbieter, useSitzung } from './src/sitzung';
import { farbe } from './src/theme';
import { KontoDaten } from './src/typen';
import { Hinweis, Laden, Seite } from './src/ui';

type Reiter = { id: string; name: string; icon: keyof typeof Ionicons.glyphMap; iconAn: keyof typeof Ionicons.glyphMap };

const KUNDE: Reiter[] = [
  { id: 'termine', name: 'Termine', icon: 'calendar-outline', iconAn: 'calendar' },
  { id: 'buchen', name: 'Buchen', icon: 'add-circle-outline', iconAn: 'add-circle' },
  { id: 'runden', name: 'Runden', icon: 'images-outline', iconAn: 'images' },
  { id: 'mehr', name: 'Mehr', icon: 'ellipsis-horizontal-circle-outline', iconAn: 'ellipsis-horizontal-circle' },
];
const INHABER: Reiter[] = [
  { id: 'heute', name: 'Mein Tag', icon: 'paw-outline', iconAn: 'paw' },
  { id: 'kassenbuch', name: 'Kassenbuch', icon: 'wallet-outline', iconAn: 'wallet' },
  { id: 'mehr', name: 'Mehr', icon: 'ellipsis-horizontal-circle-outline', iconAn: 'ellipsis-horizontal-circle' },
];

function Leiste({ reiter, aktiv, wechsle }: { reiter: Reiter[]; aktiv: string; wechsle: (id: string) => void }) {
  const rand = useSafeAreaInsets();
  return (
    <View style={[st.leiste, { paddingBottom: Math.max(rand.bottom, 8) }]} accessibilityRole="tablist">
      {reiter.map((r) => {
        const an = r.id === aktiv;
        return (
          <Pressable key={r.id} onPress={() => wechsle(r.id)} style={st.reiter} accessibilityRole="tab" accessibilityState={{ selected: an }} accessibilityLabel={r.name}>
            <Ionicons name={an ? r.iconAn : r.icon} size={25} color={an ? farbe.orange : farbe.leise} />
            <Text style={[st.reiterText, an && { color: farbe.orange }]}>{r.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Inhalt() {
  const rand = useSafeAreaInsets();
  const { bereit, sitzung, abmelden, meldung, melde } = useSitzung();
  const [aktiv, setAktiv] = useState('termine');
  const [gastBucht, setGastBucht] = useState(false);
  const [daten, setDaten] = useState<KontoDaten | null>(null);
  const [laedt, setLaedt] = useState(false);
  const [pwSpaeter, setPwSpaeter] = useState(false);

  // Bennys Bereich mit Beispieldaten gibt es nur in der Vorschau. Echt nur, wenn der Server die Rolle vergibt.
  const rolle = sitzung?.rolle === 'inhaber' && !INHABER_ANSICHT && sitzung.schluessel.startsWith('beispiel-') ? null : sitzung?.rolle ?? null;
  const reiter = rolle === 'inhaber' ? INHABER : KUNDE;

  const lade = useCallback(async () => {
    setLaedt(true);
    try {
      setDaten(await api.daten());
    } catch (e) {
      if (e instanceof NichtAngemeldet) { await abmelden(); melde('Bitte melde dich noch einmal an.'); }
      else melde(e instanceof Error ? e.message : 'Die Daten können gerade nicht geladen werden.');
    }
    setLaedt(false);
  }, [abmelden, melde]);

  useEffect(() => {
    setDaten(null);
    setGastBucht(false);
    setPwSpaeter(false);
    setAktiv(rolle === 'inhaber' ? 'heute' : 'termine');
    // Auch für Benny: Daraus liest die App, ob schon ein Passwort festgelegt ist.
    if (rolle) lade();
  }, [rolle, lade]);

  // Kommt die App wieder nach vorn (zum Beispiel nach dem Bezahlen im Browser), holt sie den neuen Stand.
  useEffect(() => {
    if (rolle !== 'kunde') return;
    let vorher = AppState.currentState;
    const zu = AppState.addEventListener('change', (jetzt) => {
      if (vorher !== 'active' && jetzt === 'active') lade();
      vorher = jetzt;
    });
    return () => zu.remove();
  }, [rolle, lade]);

  // Zurück-Taste bei Android: erst zum ersten Reiter, dann App schließen.
  useEffect(() => {
    const zu = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!rolle && gastBucht) { setGastBucht(false); return true; }
      if (rolle && aktiv !== reiter[0].id) { setAktiv(reiter[0].id); return true; }
      return false;
    });
    return () => zu.remove();
  }, [rolle, aktiv, reiter, gastBucht]);

  // Nach der Anmeldung per Code (oder solange keins da ist) einmal nach einem Passwort fragen.
  // passwort fehlt nur bei einem älteren Server-Stand: dann nicht fragen.
  const pwFragen = !!rolle && !!daten && typeof daten.passwort === 'boolean' && !pwSpaeter && (!daten.passwort || perCode.an);
  const pwFertig = (text: string) => { perCode.an = false; setPwSpaeter(true); melde(text); lade(); };
  const wechsle = (id: string) => { if (pwFragen) { perCode.an = false; setPwSpaeter(true); } setAktiv(id); };

  let seite: React.ReactNode;
  if (!bereit) seite = <Laden />;
  else if (rolle && pwFragen && daten) seite = (
    <Seite titel={daten.passwort ? 'Neues Passwort' : 'Fast geschafft'}>
      <PasswortKasten
        titel={daten.passwort ? 'Neues Passwort festlegen' : 'Leg dein Passwort fest'}
        text={daten.passwort
          ? 'Du hast dich mit einem Code angemeldet. Wenn du dein Passwort vergessen hast, leg hier ein neues fest.'
          : 'Dann meldest du dich künftig mit E-Mail und Passwort an, hier in der App und im Kundenbereich auf amperpfoten.de. Ein Code aus dem Postfach ist dann nicht mehr nötig.'}
        mitAlt={!!daten.passwort && !daten.pwOhneAlt} min={daten.pwMin}
        fertig={pwFertig}
        spaeter={() => { perCode.an = false; setPwSpaeter(true); }}
        spaeterText={daten.passwort ? 'Nicht nötig, ich kenne mein Passwort' : 'Später'}
      />
    </Seite>
  );
  else if (!rolle) seite = gastBucht
    ? <Buchen daten={null} gebucht={() => {}} zurueck={() => setGastBucht(false)} />
    : <Anmelden zumBuchen={() => setGastBucht(true)} />;
  else if (aktiv === 'heute') seite = <Heute />;
  else if (aktiv === 'kassenbuch') seite = <Kassenbuch />;
  else if (aktiv === 'termine') seite = <Termine daten={daten} laedt={laedt} neuLaden={lade} zumBuchen={() => setAktiv('buchen')} />;
  else if (aktiv === 'buchen') seite = <Buchen key={daten ? 'mit' : 'ohne'} daten={daten} gebucht={lade} />;
  else if (aktiv === 'runden') seite = <Runden daten={daten} laedt={laedt} neuLaden={lade} />;
  else seite = <Mehr key={daten?.mitteilungen ? 'an' : 'aus'} mail={rolle === 'kunde' ? daten?.mail : undefined} inhaber={rolle === 'inhaber'} mitteilungen={daten?.mitteilungen} daten={daten} neuLaden={lade} />;

  return (
    <View style={st.aussen}>
      <View style={[st.app, { paddingTop: rand.top }]}>
        <StatusBar style="dark" />
        {bereit && rolle && istBeispiel() ? (
          <View style={st.beispiel}><Text style={st.beispielText}>Beispieldaten · hier wird nichts gebucht oder verschickt</Text></View>
        ) : null}
        {meldung ? <View style={{ paddingHorizontal: 16, paddingTop: 8 }}><Hinweis text={meldung} /></View> : null}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {seite}
        </KeyboardAvoidingView>
        {bereit && rolle ? <Leiste reiter={reiter} aktiv={aktiv} wechsle={wechsle} /> : null}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SitzungAnbieter>
        <Inhalt />
      </SitzungAnbieter>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  beispiel: { backgroundColor: farbe.orange, paddingVertical: 6, paddingHorizontal: 12 },
  beispielText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  // Im Browser wird die App in Handybreite gezeigt.
  aussen: { flex: 1, backgroundColor: Platform.OS === 'web' ? '#E9E2D3' : farbe.bg, alignItems: 'center' },
  app: { flex: 1, width: '100%', maxWidth: Platform.OS === 'web' ? 430 : undefined, backgroundColor: farbe.bg },
  leiste: { flexDirection: 'row', backgroundColor: farbe.flaeche, borderTopWidth: 1, borderTopColor: farbe.linie, paddingTop: 6 },
  reiter: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 50 },
  reiterText: { fontSize: 12, fontWeight: '600', color: farbe.leise },
});
