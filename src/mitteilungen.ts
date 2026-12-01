// Mitteilungen aufs Handy ("Balu ist abgeholt", "Runde beendet", "Neues Foto").

import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const GEHT = Platform.OS !== 'web';

if (GEHT) {
  // Mitteilungen auch zeigen, wenn die App gerade offen ist.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
    }),
  });
}

/** Fragt einmal nach der Erlaubnis. Gibt zurück, ob Mitteilungen erlaubt sind. */
export async function erlaubnisHolen(): Promise<boolean> {
  if (!GEHT) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('runden', {
      name: 'Neues von der Runde', importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const jetzt = await Notifications.getPermissionsAsync();
  if (jetzt.granted) return true;
  if (!jetzt.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Die Adresse dieses Geräts für Mitteilungen. Der Server braucht sie, um etwas zu schicken.
 * Gibt es erst auf einem echten Gerät und wenn das Projekt bei Expo angelegt ist.
 */
export async function geraeteAdresse(): Promise<string | null> {
  if (!GEHT || !Device.isDevice) return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return null;
  try {
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    return null;
  }
}

/** Zeigt sofort eine Mitteilung auf diesem Gerät. Für die Vorschau. */
export async function zeigeAufDiesemGeraet(titel: string, text: string): Promise<boolean> {
  if (!GEHT || !(await erlaubnisHolen())) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: titel, body: text },
    trigger: Platform.OS === 'android' ? { channelId: 'runden' } : null,
  });
  return true;
}
