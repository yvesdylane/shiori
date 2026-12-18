import React from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { Icon } from '../components/Icon';
import { Chip, Panel, T } from '../components/ui';
import { FocusLock } from '../lib/focusLock';
import { useStore } from '../lib/store';
import { ink, white } from '../theme';

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { settings, setSettings } = useStore();
  return (
    <ScrollView contentContainerStyle={{ padding: 18, gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} style={{ width: 44, height: 44, borderWidth: 2, borderColor: ink, borderRadius: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: white }}>
          <Icon name="back" />
        </Pressable>
        <T variant="title">Settings</T>
      </View>
      <Panel style={{ padding: 14, gap: 10 }}>
        <T variant="label">DAILY GOAL</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[15, 30, 45, 60, 90, 120].map((m) => (
            <Chip key={m} label={`${m} min`} on={settings.goalMin === m} onPress={() => setSettings({ goalMin: m })} />
          ))}
        </View>
      </Panel>
      <Panel style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: 'ZenKakuGothicNew_700Bold' }}>Listening counts toward the goal</T>
          <T variant="small">Time spent listening is added to today's minutes.</T>
        </View>
        <Switch value={settings.countListening} onValueChange={(v) => setSettings({ countListening: v })} trackColor={{ true: ink }} accessibilityLabel="Listening counts toward the goal" />
      </Panel>
      <Panel style={{ padding: 14, gap: 6 }}>
        <T variant="label">LOCK</T>
        <T>{FocusLock.isStrictCapable() ? 'Kiosk mode is set up. Strict sessions cannot be left early.' : 'Shiori uses Android screen pinning. For a lock with no way out, see "Kiosk mode" in the README.'}</T>
        <T variant="small">Tip: in Android Settings, turn on "Ask for PIN before unpinning" to make escaping harder.</T>
      </Panel>
    </ScrollView>
  );
}
