import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView as RNWebView, WebViewMessageEvent, WebViewProps } from 'react-native-webview';

// react-native-webview's class typings clash with @types/react 19.3; the runtime is fine.
type WebViewHandle = { injectJavaScript: (js: string) => void };
const WebView = RNWebView as unknown as React.ComponentType<WebViewProps & { ref?: React.Ref<WebViewHandle> }>;
import { readBase64 } from '../lib/files';
import { PDF_HTML } from '../lib/pdfHtml.generated';
import { paper } from '../theme';

type Msg =
  | { type: 'boot' }
  | { type: 'meta'; numPages: number }
  | { type: 'page'; page: number }
  | { type: 'text'; page: number; text: string }
  | { type: 'done'; numPages: number }
  | { type: 'ready' }
  | { type: 'error'; message: string };

/** Shows a PDF with pdf.js, scrolls to startPage, reports the page in view. */
export function PdfView({ uri, startPage, onPage, onMeta, onError }: { uri: string; startPage: number; onPage: (p: number) => void; onMeta?: (n: number) => void; onError?: (m: string) => void }) {
  const ref = useRef<WebViewHandle>(null);
  const [b64, setB64] = useState<string | null>(null);
  const booted = useRef(false);
  const startRef = useRef(startPage);

  useEffect(() => {
    readBase64(uri).then(setB64).catch((e) => onError?.(String(e.message ?? e)));
  }, [uri]);

  const kick = () => {
    if (booted.current && b64) {
      ref.current?.injectJavaScript(`window.__engine.render(${JSON.stringify(b64)}, ${startRef.current}); true;`);
    }
  };
  useEffect(kick, [b64]);

  const onMessage = (e: WebViewMessageEvent) => {
    const m = JSON.parse(e.nativeEvent.data) as Msg;
    if (m.type === 'boot') { booted.current = true; kick(); }
    else if (m.type === 'page') onPage(m.page);
    else if (m.type === 'meta') onMeta?.(m.numPages);
    else if (m.type === 'error') onError?.(m.message);
  };

  return (
    <View style={{ flex: 1, backgroundColor: paper }}>
      <WebView
        ref={ref}
        originWhitelist={['*']}
        source={{ html: PDF_HTML, baseUrl: 'https://shiori.local/' }}
        onMessage={onMessage}
        javaScriptEnabled
        setSupportMultipleWindows={false}
        style={{ backgroundColor: paper }}
      />
    </View>
  );
}

/** Invisible worker: pulls the text out of a PDF, page by page, for read-aloud. */
export function PdfTextExtractor({ uri, onDone, onError }: { uri: string; onDone: (pages: string[]) => void; onError: (m: string) => void }) {
  const ref = useRef<WebViewHandle>(null);
  const pages = useRef<string[]>([]);
  const [b64, setB64] = useState<string | null>(null);
  const booted = useRef(false);

  useEffect(() => {
    readBase64(uri).then(setB64).catch((e) => onError(String(e.message ?? e)));
  }, [uri]);
  const kick = () => {
    if (booted.current && b64) ref.current?.injectJavaScript(`window.__engine.extract(${JSON.stringify(b64)}); true;`);
  };
  useEffect(kick, [b64]);

  return (
    <View style={{ width: 1, height: 1, opacity: 0, position: 'absolute' }} pointerEvents="none">
      <WebView
        ref={ref}
        originWhitelist={['*']}
        source={{ html: PDF_HTML, baseUrl: 'https://shiori.local/' }}
        onMessage={(e: WebViewMessageEvent) => {
          const m = JSON.parse(e.nativeEvent.data) as Msg;
          if (m.type === 'boot') { booted.current = true; kick(); }
          else if (m.type === 'text') pages.current[m.page - 1] = m.text;
          else if (m.type === 'done') onDone(pages.current.map((p) => p ?? ''));
          else if (m.type === 'error') onError(m.message);
        }}
      />
    </View>
  );
}

/** Opens a web article and hands back its visible text. */
export function ArticleView({ url, onText }: { url: string; onText: (t: string) => void }) {
  const js = `setTimeout(function(){var a=document.querySelector('article')||document.querySelector('main')||document.body;window.ReactNativeWebView.postMessage(JSON.stringify({type:'article',text:a.innerText}));},1500);true;`;
  return (
    <WebView
      source={{ uri: url }}
      injectedJavaScript={js}
      onMessage={(e: WebViewMessageEvent) => {
        try {
          const m = JSON.parse(e.nativeEvent.data);
          if (m.type === 'article' && m.text) onText(m.text);
        } catch {}
      }}
      setSupportMultipleWindows={false}
    />
  );
}
