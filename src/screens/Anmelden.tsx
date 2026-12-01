import React, { useState } from 'react';
import { Text, View } from 'react-native';

import { api } from '../api';
import { BEISPIELDATEN, BEISPIEL_KASTEN, INHABER_ANSICHT } from '../einstellungen';
import { useSitzung } from '../sitzung';
import { farbe } from '../theme';
import { Feld, H2, Hinweis, Kasten, Knopf, Leise, Seite, TextLink } from '../ui';

export function Anmelden({ zumBuchen }: { zumBuchen: () => void }) {
  const { anmelden } = useSitzung();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [schritt, setSchritt] = useState<'mail' | 'code'>('mail');
  const [laedt, setLaedt] = useState(false);
  const [meldung, setMeldung] = useState<{ text: string; fehler: boolean } | null>(null);

  const schicken = async () => {
    const m = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(m)) { setMeldung({ text: 'Bitte gib eine gültige E-Mail-Adresse ein.', fehler: true }); return; }
    setLaedt(true);
    const a = await api.codeAnfordern(m);
    setLaedt(false);
    setMeldung({ text: a.text || (a.ok ? 'Der Code ist unterwegs. Schau in dein Postfach.' : 'Das hat nicht geklappt.'), fehler: !a.ok });
    if (a.ok) setSchritt('code');
  };

  const pruefen = async () => {
    setLaedt(true);
    const a = await api.anmelden(email.trim(), code);
    setLaedt(false);
    if (a.ok && a.schluessel && a.rolle) await anmelden(a.schluessel, a.rolle);
    else setMeldung({ text: a.text || 'Das hat nicht geklappt. Bitte versuch es noch einmal.', fehler: true });
  };

  return (
    <Seite titel="Amperpfoten" unter="Deine Termine, deine 10er-Karte und die Fotos von den Runden.">
      <Kasten>
        <H2>Anmelden</H2>
        <Leise>
          Gib die E-Mail-Adresse ein, mit der du gebucht hast oder die du mir gegeben hast. Du bekommst einen Code per E-Mail, ein Passwort brauchst du nicht.
        </Leise>
        <Feld
          titel="E-Mail-Adresse" value={email} onChangeText={setEmail} editable={schritt === 'mail'}
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress"
        />
        {schritt === 'code' ? (
          <Feld
            titel="Code aus der E-Mail" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6}
            autoComplete="one-time-code" textContentType="oneTimeCode"
          />
        ) : null}
        {meldung ? <Hinweis text={meldung.text} fehler={meldung.fehler} /> : null}
        {schritt === 'mail'
          ? <Knopf text="Code schicken" onPress={schicken} laedt={laedt} />
          : (
            <>
              <Knopf text="Anmelden" onPress={pruefen} laedt={laedt} aus={code.trim().length < 6} />
              <TextLink text="Andere E-Mail-Adresse" onPress={() => { setSchritt('mail'); setCode(''); setMeldung(null); }} />
            </>
          )}
      </Kasten>

      <Kasten>
        <H2>Noch kein Kunde?</H2>
        <Leise>Buch dir eine kostenlose Kennenlernrunde. Dein Zugang entsteht dann automatisch.</Leise>
        <Knopf text="Termin buchen" art="gruen" icon="calendar-outline" onPress={zumBuchen} />
      </Kasten>

      {BEISPIEL_KASTEN ? (
        <Kasten style={{ borderStyle: 'dashed', borderColor: farbe.orange }}>
          <H2>{BEISPIELDATEN ? 'Vorschau' : 'Testversion'}</H2>
          <Leise>
            {BEISPIELDATEN
              ? 'Diese Version zeigt Beispieldaten. So sieht die App für Kunden und für Benny aus:'
              : 'Oben meldest du dich echt an, und „Termin buchen“ bucht echt. Hier kannst du die App mit erfundenen Beispieldaten ansehen:'}
          </Leise>
          <View style={{ gap: 10 }}>
            <Knopf text="Als Kunde ansehen" art="rand" icon="person-outline" onPress={() => anmelden('beispiel-kunde', 'kunde')} />
            {INHABER_ANSICHT ? <Knopf text="Als Benny ansehen" art="rand" icon="paw-outline" onPress={() => anmelden('beispiel-inhaber', 'inhaber')} /> : null}
          </View>
          <Text style={{ fontSize: 13, color: farbe.leise }}>
            {BEISPIELDATEN
              ? 'Freie Zeiten beim Buchen kommen schon vom echten Kalender, gebucht wird in der Vorschau nichts.'
              : 'Beim Ansehen mit Beispieldaten wird nichts gebucht, abgesagt oder verschickt.'}
          </Text>
        </Kasten>
      ) : null}
    </Seite>
  );
}
