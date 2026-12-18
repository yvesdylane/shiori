import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Icon, IconName } from './components/Icon';
import { Mascot } from './components/Mascot';
import { PdfTextExtractor } from './components/PdfView';
import { saveText } from './lib/files';
import { SessionProvider, useSession } from './lib/session';
import { StoreProvider, useStore } from './lib/store';
import { DiscoverScreen } from './screens/DiscoverScreen';
import { FocusSetupScreen } from './screens/FocusSetupScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ListenScreen } from './screens/ListenScreen';
import { LockedSessionScreen } from './screens/LockedSessionScreen';
import { ReaderScreen } from './screens/ReaderScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { fonts, ink, paper, white } from './theme';

type Tab = 'home' | 'discover' | 'focus' | 'listen';
type Route = { name: 'tab'; tab: Tab } | { name: 'reader'; docId: string } | { name: 'listen'; docId: string } | { name: 'settings' };

export default function App() {
  const [loaded] = useFonts({
    ShipporiMinchoB1_800ExtraBold: require('../assets/fonts/ShipporiMinchoB1_800ExtraBold.ttf'),
    ZenKakuGothicNew_400Regular: require('../assets/fonts/ZenKakuGothicNew_400Regular.ttf'),
    ZenKakuGothicNew_700Bold: require('../assets/fonts/ZenKakuGothicNew_700Bold.ttf'),
  });
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <StoreProvider>
        <SessionProvider>{loaded ? <Root /> : <Splash />}</SessionProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

function Splash() {
  return (
    <View style={{ flex: 1, backgroundColor: paper, alignItems: 'center', justifyContent: 'center' }}>
      <Mascot mood="calm" size={100} />
    </View>
  );
}

function Root() {
  const store = useStore();
  const { session } = useSession();
  const [route, setRoute] = useState<Route>({ name: 'tab', tab: 'home' });
  const tab = route.name === 'tab' ? route.tab : null;
  const read = (sec: number) => store.addTime('read', sec);
  const listen = (sec: number) => { if (store.settings.countListening) store.addTime('listen', sec); };

  let body: React.ReactNode;
  if (session) {
    body = <LockedSessionScreen session={session} />;
  } else if (route.name === 'reader') {
    body = <ReaderScreen docId={route.docId} onBack={() => setRoute({ name: 'tab', tab: 'home' })} onListen={() => setRoute({ name: 'listen', docId: route.docId })} onTick={read} />;
  } else if (route.name === 'listen') {
    body = <ListenScreen docId={route.docId} onBack={() => setRoute({ name: 'tab', tab: 'home' })} onTick={listen} />;
  } else if (route.name === 'settings') {
    body = <SettingsScreen onBack={() => setRoute({ name: 'tab', tab: 'home' })} />;
  } else if (tab === 'discover') {
    body = <DiscoverScreen openDoc={(id) => setRoute({ name: 'reader', docId: id })} />;
  } else if (tab === 'focus') {
    body = <FocusSetupScreen goDiscover={() => setRoute({ name: 'tab', tab: 'discover' })} />;
  } else if (tab === 'listen') {
    body = <ListenScreen docId={store.currentDocId ?? store.docs[0]?.id} onTick={listen} goShelf={() => setRoute({ name: 'tab', tab: 'home' })} />;
  } else {
    body = <HomeScreen go={(to) => setRoute(to.name === 'tab' ? { name: 'tab', tab: to.tab } : to as Route)} />;
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }} edges={['top', 'bottom']}>
      <View style={{ flex: 1 }}>{body}</View>
      {!session && tab ? <TabBar tab={tab} onTab={(t) => setRoute({ name: 'tab', tab: t })} /> : null}
      <BackgroundExtractor />
    </SafeAreaView>
  );
}

function TabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const items: { id: Tab; label: string; icon: IconName }[] = [
    { id: 'home', label: 'Home', icon: 'home' },
    { id: 'discover', label: 'Discover', icon: 'search' },
    { id: 'focus', label: 'Focus', icon: 'lock' },
    { id: 'listen', label: 'Listen', icon: 'headphones' },
  ];
  return (
    <View style={{ flexDirection: 'row', borderTopWidth: 2, borderColor: ink, backgroundColor: white, height: 68 }}>
      {items.map((it) => {
        const on = it.id === tab;
        return (
          <Pressable key={it.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onTab(it.id)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, backgroundColor: on ? ink : white }}>
            <Icon name={it.icon} size={22} color={on ? paper : ink} />
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: on ? paper : ink }}>{it.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Pulls text out of new PDFs in the background so they can be read aloud. */
function BackgroundExtractor() {
  const store = useStore();
  const [failed, setFailed] = useState<Record<string, true>>({});
  const next = store.docs.find((d) => d.kind === 'pdf' && !d.textReady && !failed[d.id]);
  if (!next) return null;
  return (
    <PdfTextExtractor
      key={next.id}
      uri={next.uri}
      onDone={(pages) => saveText(next.id, pages).then(() => store.updateDoc(next.id, { textReady: true, numPages: next.numPages ?? pages.length }))}
      onError={() => setFailed((f) => ({ ...f, [next.id]: true }))}
    />
  );
}
