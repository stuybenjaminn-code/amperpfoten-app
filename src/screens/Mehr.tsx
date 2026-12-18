import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import React, { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { api, istBeispiel } from '../api';
import { MAIL, MODUS, SERVER, TELEFON, TELEFON_ANZEIGE, WHATSAPP } from '../einstellungen';
import { erlaubnisHolen, geraeteAdresse } from '../mitteilungen';
import { useSitzung } from '../sitzung';
import { KontoDaten } from '../typen';
import { MeineDaten, Steckbrief, Zahlungsarten } from '../konto';
import { PasswortKasten } from './Passwort';
import { farbe } from '../theme';
import { H2, Hinweis, Kasten, Leise, Seite, TextLink } from '../ui';

function Zeile({ icon, text, unter, onPress }: { icon: keyof typeof Ionicons.glyphMap; text: string; unter?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={({ pressed }) => [st.zeile, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={22} color={farbe.gruen} />
      <View style={{ flex: 1 }}>
        <Text style={st.zeileText}>{text}</Text>
        {unter ? <Text style={st.zeileUnter}>{unter}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color="#9BA89F" />
    </Pressable>
  );
}

export function Mehr({ mail, inhaber, mitteilungen, daten, neuLaden }: {
  mail?: string; inhaber?: boolean; mitteilungen?: boolean; daten?: KontoDaten | null; neuLaden?: () => Promise<void>;
}) {
  const { abmelden, melde } = useSitzung();
  const [pwOffen, setPwOffen] = useState(false);
  // Passwort gibt es erst mit dem neuen Server-Stand (daten.passwort ist dann true oder false). Im Test-Zugang lehnt der Server das Ändern ab.
  const pwGeht = !!daten && typeof daten.passwort === 'boolean';
  const [an, setAn] = useState(!!mitteilungen);
  const [hinweis, setHinweis] = useState<string | null>(null);
  const [sicher, setSicher] = useState(false);

  const schalten = async (neu: boolean) => {
    setHinweis(null);
    if (!neu) { setAn(false); await api.mitteilungenAnmelden(null, false); return; }
    if (Platform.OS === 'web') { setHinweis('Mitteilungen gibt es nur in der App auf dem Handy, nicht in der Browser-Vorschau.'); return; }
    if (!(await erlaubnisHolen())) {
      setHinweis('Mitteilungen sind für Amperpfoten ausgeschaltet. Du kannst sie in den Einstellungen deines Handys erlauben.');
      return;
    }
    setAn(true);
    const a = await api.mitteilungenAnmelden(await geraeteAdresse(), true);
    if (!a.ok) { setAn(false); setHinweis(a.text); }
  };

  const loeschen = async () => {
    if (!sicher) { setSicher(true); return; }
    const a = await api.zugangLoeschen();
    if (a.ok) { await abmelden(); melde(a.text); } else setHinweis(a.text);
  };

  return (
    <Seite titel="Mehr" neuLaden={neuLaden}>
      {!inhaber && daten && neuLaden ? (
        <>
          <MeineDaten daten={daten} neuLaden={neuLaden} melde={melde} />
          <Zahlungsarten daten={daten} neuLaden={neuLaden} melde={melde} />
          <Steckbrief daten={daten} neuLaden={neuLaden} melde={melde} />
        </>
      ) : null}
      {/* Seit 1.4.0 auch für Benny: neue Buchungen, Anfragen, Absagen und Änderungswünsche aufs Handy */}
      <Kasten>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <H2>Mitteilungen</H2>
            <Leise>{inhaber
              ? 'Bei jeder neuen Buchung, Anfrage, Absage und jedem Verschiebe-Wunsch bekommst du eine Mitteilung aufs Handy.'
              : 'Ich sage dir Bescheid, wenn dein Hund abgeholt ist, wenn die Runde zu Ende ist und wenn es ein neues Foto gibt.'}</Leise>
          </View>
          <Switch
            value={an} onValueChange={schalten} accessibilityLabel="Mitteilungen aufs Handy"
            trackColor={{ true: farbe.gruen2, false: '#CFC6B4' }} thumbColor={farbe.weiss}
          />
        </View>
        {hinweis ? <Hinweis text={hinweis} fehler /> : null}
      </Kasten>

      {!inhaber ? (
        <Kasten>
          <H2>Kontakt</H2>
          <Zeile icon="logo-whatsapp" text="WhatsApp" unter={TELEFON_ANZEIGE} onPress={() => Linking.openURL(WHATSAPP)} />
          <Zeile icon="call-outline" text="Anrufen" unter={TELEFON_ANZEIGE} onPress={() => Linking.openURL('tel:' + TELEFON)} />
          <Zeile icon="mail-outline" text="E-Mail schreiben" unter={MAIL} onPress={() => Linking.openURL('mailto:' + MAIL)} />
        </Kasten>
      ) : null}

      <Kasten>
        <H2>Rechtliches</H2>
        <Zeile icon="globe-outline" text="Webseite" unter="amperpfoten.de" onPress={() => Linking.openURL(SERVER)} />
        <Zeile icon="document-text-outline" text="Impressum" onPress={() => Linking.openURL(SERVER + '/#impressum')} />
        <Zeile icon="shield-checkmark-outline" text="Datenschutz" onPress={() => Linking.openURL(SERVER + '/#datenschutz')} />
      </Kasten>

      {pwGeht && pwOffen && daten ? (
        <PasswortKasten
          titel={daten.passwort ? 'Passwort ändern' : 'Passwort festlegen'}
          mitAlt={!!daten.passwort && !daten.pwOhneAlt} min={daten.pwMin}
          fertig={(t) => { setPwOffen(false); melde(t); neuLaden?.(); }}
          spaeter={() => setPwOffen(false)} spaeterText="Abbrechen"
        />
      ) : null}

      <Kasten>
        <H2>Zugang</H2>
        {mail ? <Leise>Angemeldet als {mail}</Leise> : null}
        {inhaber && hinweis ? <Hinweis text={hinweis} fehler /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
          {pwGeht && !pwOffen && daten ? <TextLink text={daten.passwort ? 'Passwort ändern' : 'Passwort festlegen'} onPress={() => setPwOffen(true)} /> : null}
          <TextLink text="Abmelden" onPress={async () => { await api.abmelden().catch(() => null); await abmelden(); }} />
          {!inhaber ? <TextLink rot text={sicher ? 'Wirklich löschen? Noch einmal tippen' : 'Zugang löschen'} onPress={loeschen} /> : null}
        </View>
        {!inhaber ? <Leise klein>Wenn du deinen Zugang löschst, bleiben gebuchte Termine bestehen. Du kannst dich jederzeit wieder anmelden.</Leise> : null}
      </Kasten>

      <Text style={st.version}>
        Amperpfoten {Constants.expoConfig?.version ?? ''}{istBeispiel() ? ' · Beispieldaten' : MODUS === 'test' ? ' · Testversion' : ''}
      </Text>
    </Seite>
  );
}

const st = StyleSheet.create({
  zeile: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, borderTopWidth: 1, borderTopColor: farbe.linie, paddingTop: 10 },
  zeileText: { fontSize: 16, fontWeight: '600', color: farbe.text },
  zeileUnter: { fontSize: 13, color: farbe.leise },
  version: { textAlign: 'center', fontSize: 13, color: farbe.leise },
});
