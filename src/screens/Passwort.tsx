// Passwort festlegen oder ändern (seit 1.1.0). Dasselbe Passwort gilt im Kundenbereich auf amperpfoten.de.

import React, { useState } from 'react';
import { View } from 'react-native';

import { api } from '../api';
import { Feld, H2, Hinweis, Kasten, Knopf, Leise, TextLink } from '../ui';

export function PasswortKasten({ titel, text, mitAlt, min = 8, fertig, spaeter, spaeterText = 'Später' }: {
  titel: string;
  text?: string;
  /** Das bisherige Passwort wird verlangt. */
  mitAlt: boolean;
  min?: number;
  fertig: (text: string) => void;
  spaeter?: () => void;
  spaeterText?: string;
}) {
  const [alt, setAlt] = useState('');
  const [neu, setNeu] = useState('');
  const [neu2, setNeu2] = useState('');
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);

  const speichern = async () => {
    setFehler(null);
    if (mitAlt && !alt) { setFehler('Bitte gib dein bisheriges Passwort ein.'); return; }
    if (neu.length < min) { setFehler(`Das Passwort braucht mindestens ${min} Zeichen.`); return; }
    if (neu !== neu2) { setFehler('Die beiden Passwörter sind nicht gleich.'); return; }
    setLaedt(true);
    try {
      const a = await api.passwortSetzen(neu, mitAlt ? alt : undefined);
      if (a.ok) { setAlt(''); setNeu(''); setNeu2(''); fertig(a.text || 'Dein Passwort ist gespeichert.'); }
      else setFehler(a.text || 'Das hat nicht geklappt. Bitte versuch es noch einmal.');
    } catch {
      setFehler('Bitte melde dich noch einmal an.');
    }
    setLaedt(false);
  };

  const pw = { secureTextEntry: true, autoCapitalize: 'none' as const, autoCorrect: false, spellCheck: false };
  return (
    <Kasten>
      <H2>{titel}</H2>
      {text ? <Leise>{text}</Leise> : null}
      {mitAlt ? <Feld titel="Bisheriges Passwort" value={alt} onChangeText={setAlt} {...pw} autoComplete="current-password" textContentType="password" /> : null}
      <Feld titel="Neues Passwort" zusatz={`(mindestens ${min} Zeichen)`} value={neu} onChangeText={setNeu} {...pw} autoComplete="new-password" textContentType="newPassword" />
      <Feld titel="Noch einmal" value={neu2} onChangeText={setNeu2} {...pw} autoComplete="new-password" textContentType="newPassword" onSubmitEditing={speichern} />
      {fehler ? <Hinweis text={fehler} fehler /> : null}
      <Knopf text="Passwort speichern" onPress={speichern} laedt={laedt} />
      {spaeter ? <View style={{ alignItems: 'center' }}><TextLink text={spaeterText} onPress={spaeter} /></View> : null}
      <Leise klein>Am besten eins, das du sonst nirgends benutzt. Es gilt auch im Kundenbereich auf amperpfoten.de.</Leise>
    </Kasten>
  );
}
