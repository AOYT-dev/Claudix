// Claudix: игры лежат внутри приложения (папка games/), сайт для игры не нужен.
// Сервер используется только для аккаунта, облачных сохранений и онлайн-режима.
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, StatusBar } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Haptics from 'expo-haptics';
import GAMES from './games';
import Intro from './Intro';

const HOST = 'claudix.aoyt.workers.dev';
const BASE = 'https://' + HOST + '/';

// адрес → какая страница из games/ (или null, если это чужой сайт)
function pageOf(url) {
  const m = /^https?:\/\/([^/?#]+)(\/[^?#]*)?/.exec(url || '');
  if (!m || m[1] !== HOST) return null;
  let p = (m[2] || '/').replace(/\/\.\//g, '/').replace(/^\//, '').replace(/\.html$/, '').replace(/\/$/, '');
  if (p === '' || p === 'index') p = 'index';
  return GAMES[p] ? p : null;
}
const urlOf = (page) => BASE + (page === 'index' ? '' : page);
const noHash = (u) => (u || '').split('#')[0];

// вибрация: игры шлют {type:"haptic", kind} через Claudix.buzz()
const IMPACT = { light: 'Light', medium: 'Medium', heavy: 'Heavy' };
function onMessage(e) {
  let m; try { m = JSON.parse(e.nativeEvent.data); } catch (err) { return; }
  if (!m || m.type !== 'haptic') return;
  const k = m.kind;
  if (IMPACT[k]) Haptics.impactAsync(Haptics.ImpactFeedbackStyle[IMPACT[k]]).catch(() => {});
  else if (k === 'success' || k === 'warning') Haptics.notificationAsync(k === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
}

export default function App() {
  const [page, setPage] = useState('index');
  const [n, setN] = useState(0); // увеличиваем, чтобы перезагрузить страницу
  const [intro, setIntro] = useState(true); // заставка AO STUDIO, один раз за запуск
  const loading = useRef(true);

  function open(p) { loading.current = true; setPage(p); setN((x) => x + 1); }

  // Android: кнопка «Назад» возвращает на главную
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (page !== 'index') { open('index'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [page]);

  // Android не говорит приложению про location.reload(), поэтому страница просит об этом сама (CXR в update-games.js)
  function onMsg(e) {
    if (e.nativeEvent.data === '{"type":"reload"}') open(page);
    else onMessage(e);
  }

  function onShouldStart(req) {
    const url = req.url || '';
    if (url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:')) return true;
    const p = pageOf(url);
    if (!p) {
      if (/^(https?|mailto|tel):/.test(url)) Linking.openURL(url).catch(() => {});
      return false;
    }
    // первая загрузка страницы и переходы по #якорям внутри неё
    if (p === page && (loading.current || noHash(url) === noHash(urlOf(page)) && url.includes('#'))) return true;
    // другая страница Claudix или location.reload(): берём её из games/
    open(p);
    return false;
  }

  return (
    <>
      <StatusBar hidden />
      <WebView
        key={n}
        originWhitelist={['*']}
        source={{ html: n ? GAMES[page] : GAMES[page].replace('window.CLAUDIX_APP=1', 'window.CX_COLD=1;window.CLAUDIX_APP=1'), baseUrl: urlOf(page) }}
        onShouldStartLoadWithRequest={onShouldStart}
        onLoadEnd={() => { loading.current = false; }}
        onMessage={onMsg}
        style={{ flex: 1, backgroundColor: '#11141b' }}
        allowsInlineMediaPlayback
        mediaPlaybackRequiresUserAction={false}
        mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
        bounces={false}
        domStorageEnabled
        javaScriptEnabled
        setSupportMultipleWindows={false}
        textZoom={100}
        setBuiltInZoomControls={false}
        overScrollMode="never"
        onRenderProcessGone={() => open(page)}
      />
      {intro && <Intro color="#0b0b0c" onDone={() => setIntro(false)} />}
    </>
  );
}
