// Kleine Bausteine, die auf allen Seiten gleich aussehen.

import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle,
} from 'react-native';

import { abstand, farbe, radius } from './theme';

export function Seite({ titel, unter, children, neuLaden, laedt }: {
  titel: string; unter?: string; children: React.ReactNode; neuLaden?: () => void; laedt?: boolean;
}) {
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={s.seite}
      keyboardShouldPersistTaps="handled"
      refreshControl={neuLaden ? <RefreshControl refreshing={!!laedt} onRefresh={neuLaden} tintColor={farbe.gruen} /> : undefined}
    >
      <Text style={s.h1} accessibilityRole="header">{titel}</Text>
      {unter ? <Text style={s.unter}>{unter}</Text> : null}
      {children}
    </ScrollView>
  );
}

export function Kasten({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.kasten, style]}>{children}</View>;
}

export const H2 = ({ children }: { children: React.ReactNode }) => <Text style={s.h2} accessibilityRole="header">{children}</Text>;
export const Leise = ({ children, klein }: { children: React.ReactNode; klein?: boolean }) => (
  <Text style={[s.leise, klein && { fontSize: 13, lineHeight: 18 }]}>{children}</Text>
);

export function Knopf({ text, onPress, art = 'voll', laedt, aus, klein, icon }: {
  text: string; onPress: () => void; art?: 'voll' | 'rand' | 'gruen'; laedt?: boolean; aus?: boolean; klein?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const gesperrt = !!aus || !!laedt;
  const hell = art !== 'rand';
  return (
    <Pressable
      onPress={onPress}
      disabled={gesperrt}
      accessibilityRole="button"
      accessibilityState={{ disabled: gesperrt, busy: !!laedt }}
      style={({ pressed }) => [
        s.knopf, klein && s.knopfKlein,
        art === 'voll' && { backgroundColor: farbe.orange },
        art === 'gruen' && { backgroundColor: farbe.gruen },
        art === 'rand' && { backgroundColor: farbe.flaeche, borderWidth: 1, borderColor: farbe.linie },
        gesperrt && { opacity: 0.5 }, pressed && { opacity: 0.8 },
      ]}
    >
      {laedt ? <ActivityIndicator color={hell ? farbe.weiss : farbe.gruen} /> : (
        <>
          {icon ? <Ionicons name={icon} size={klein ? 16 : 18} color={hell ? farbe.weiss : farbe.text} /> : null}
          <Text style={[s.knopfText, klein && { fontSize: 14 }, { color: hell ? farbe.weiss : farbe.text }]}>{text}</Text>
        </>
      )}
    </Pressable>
  );
}

export function TextLink({ text, onPress, rot }: { text: string; onPress: () => void; rot?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={10}>
      <Text style={[s.link, rot && { color: farbe.rot }]}>{text}</Text>
    </Pressable>
  );
}

export function Feld({ titel, zusatz, ...rest }: { titel: string; zusatz?: string } & TextInputProps) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.feldTitel}>{titel}{zusatz ? <Text style={s.feldZusatz}> {zusatz}</Text> : null}</Text>
      <TextInput accessibilityLabel={titel} placeholderTextColor="#8A9A91" style={[s.feld, rest.multiline && { minHeight: 84, textAlignVertical: 'top' }]} {...rest} />
    </View>
  );
}

export function Haken({ an, onPress, children }: { an: boolean; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: an }} style={s.hakenZeile}>
      <View style={[s.haken, an && { backgroundColor: farbe.gruen, borderColor: farbe.gruen }]}>
        {an ? <Ionicons name="checkmark" size={16} color={farbe.weiss} /> : null}
      </View>
      <Text style={s.hakenText}>{children}</Text>
    </Pressable>
  );
}

export function Pille({ text, art = 'neutral' }: { text: string; art?: 'gut' | 'neutral' | 'offen' | 'weg' }) {
  const f = {
    gut: ['#DDEBE3', farbe.gruen], neutral: ['#EEE7D9', farbe.leise], offen: [farbe.orangeHell, '#9A4A12'], weg: ['#F1E1DD', farbe.rot],
  }[art];
  return <View style={[s.pille, { backgroundColor: f[0] }]}><Text style={[s.pilleText, { color: f[1] }]}>{text}</Text></View>;
}

export function Hinweis({ text, fehler }: { text: string; fehler?: boolean }) {
  return (
    <View style={[s.hinweis, fehler && { backgroundColor: '#F6E4E0', borderColor: '#E3BDB5' }]} accessibilityRole="alert">
      <Text style={[s.hinweisText, fehler && { color: farbe.rot }]}>{text}</Text>
    </View>
  );
}

export const Laden = () => <View style={{ padding: 40 }}><ActivityIndicator color={farbe.gruen} size="large" /></View>;

export const s = StyleSheet.create({
  seite: { padding: abstand.l, paddingBottom: 40, gap: abstand.l },
  h1: { fontSize: 30, fontWeight: '800', color: farbe.text, letterSpacing: -0.5 },
  unter: { fontSize: 16, lineHeight: 23, color: farbe.leise, marginTop: -8 },
  h2: { fontSize: 19, fontWeight: '700', color: farbe.text },
  leise: { fontSize: 15, lineHeight: 21, color: farbe.leise },
  kasten: {
    backgroundColor: farbe.flaeche, borderRadius: radius.gross, borderWidth: 1, borderColor: farbe.linie, padding: abstand.l, gap: abstand.m,
  },
  knopf: {
    minHeight: 50, borderRadius: radius.mittel, paddingHorizontal: 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
  },
  knopfKlein: { minHeight: 40, paddingHorizontal: 14, borderRadius: radius.klein },
  knopfText: { fontSize: 16, fontWeight: '700' },
  link: { fontSize: 15, color: farbe.gruen, textDecorationLine: 'underline', fontWeight: '600' },
  feldTitel: { fontSize: 14, fontWeight: '700', color: farbe.text },
  feldZusatz: { fontWeight: '400', color: farbe.leise },
  feld: {
    minHeight: 48, borderRadius: radius.klein, borderWidth: 1, borderColor: farbe.linie, backgroundColor: '#F4EFE4',
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: farbe.text,
  },
  hakenZeile: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  haken: {
    width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, borderColor: '#B9AF9C', backgroundColor: farbe.flaeche, alignItems: 'center', justifyContent: 'center',
  },
  hakenText: { flex: 1, fontSize: 15, lineHeight: 21, color: farbe.text },
  pille: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  pilleText: { fontSize: 12.5, fontWeight: '700' },
  hinweis: { borderRadius: radius.klein, borderWidth: 1, borderColor: '#BFD8CB', backgroundColor: '#E4F0E9', padding: 12 },
  hinweisText: { fontSize: 15, lineHeight: 21, color: farbe.gruen, fontWeight: '600' },
});
