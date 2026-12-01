// Wer ist angemeldet? Die Anmeldung bleibt nach dem Schließen der App erhalten.

import * as SecureStore from 'expo-secure-store';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { setzeSchluessel } from './api';
import { BEISPIEL_KASTEN, INHABER_ANSICHT } from './einstellungen';
import { Rolle } from './typen';

type Sitzung = { schluessel: string; rolle: Rolle } | null;
type Wert = {
  bereit: boolean;
  sitzung: Sitzung;
  anmelden: (schluessel: string, rolle: Rolle) => Promise<void>;
  abmelden: () => Promise<void>;
  meldung: string | null;
  melde: (text: string | null) => void;
};

const NAME = 'amperpfoten.sitzung';
const Kontext = createContext<Wert | null>(null);

// Im Browser gibt es keinen sicheren Speicher. Dort gilt die Anmeldung nur, bis die Seite neu geladen wird.
const speicher = {
  lesen: async () => (Platform.OS === 'web' ? null : SecureStore.getItemAsync(NAME)),
  schreiben: async (w: string) => { if (Platform.OS !== 'web') await SecureStore.setItemAsync(NAME, w); },
  loeschen: async () => { if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(NAME); },
};

export function SitzungAnbieter({ children }: { children: React.ReactNode }) {
  const [bereit, setBereit] = useState(false);
  const [sitzung, setSitzung] = useState<Sitzung>(null);
  const [meldung, setMeldung] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const roh = await speicher.lesen();
        const s = roh ? (JSON.parse(roh) as Sitzung) : null;
        const nurAnsehen = !!s?.schluessel && s.schluessel.startsWith('beispiel-');
        const rolleOk = s?.rolle === 'kunde' || (s?.rolle === 'inhaber' && (INHABER_ANSICHT || !nurAnsehen));
        if (s?.schluessel && rolleOk && (BEISPIEL_KASTEN || !nurAnsehen)) {
          setzeSchluessel(s.schluessel);
          setSitzung(s);
        }
      } catch { /* dann eben neu anmelden */ }
      setBereit(true);
    })();
  }, []);

  const anmelden = useCallback(async (schluessel: string, rolle: Rolle) => {
    setzeSchluessel(schluessel);
    setSitzung({ schluessel, rolle });
    try { await speicher.schreiben(JSON.stringify({ schluessel, rolle })); } catch { /* gilt dann nur bis zum Schließen */ }
  }, []);

  const abmelden = useCallback(async () => {
    setzeSchluessel(null);
    setSitzung(null);
    try { await speicher.loeschen(); } catch { /* nichts zu tun */ }
  }, []);

  useEffect(() => {
    if (!meldung) return;
    const t = setTimeout(() => setMeldung(null), 4500);
    return () => clearTimeout(t);
  }, [meldung]);

  const wert = useMemo(
    () => ({ bereit, sitzung, anmelden, abmelden, meldung, melde: setMeldung }),
    [bereit, sitzung, anmelden, abmelden, meldung],
  );
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}

export function useSitzung(): Wert {
  const w = useContext(Kontext);
  if (!w) throw new Error('useSitzung braucht den SitzungAnbieter');
  return w;
}
