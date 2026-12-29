// Заставка AO STUDIO: показываем один раз при запуске поверх игры, пока та грузится. Касание пропускает.
// Файл одинаковый в app/ и harbor/, отличается только intro.mp4.
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';

const W = 1560, H = 720, SAFE = 600; // размер ролика и ширина середины, где стоит логотип

// wide — картинка на весь экран (туман); иначе ролик вписан так, чтобы логотип был виден целиком и на вертикальном экране
export default function Intro({ onDone, color, wide }) {
  const { width, height } = useWindowDimensions();
  const fade = useRef(new Animated.Value(1)).current, over = useRef(false);
  const player = useVideoPlayer(require('./intro.mp4'), (p) => {
    p.loop = false;
    p.audioMixingMode = 'mixWithOthers'; // не выключаем музыку, которую человек уже слушает
    p.play();
  });
  function end() {
    if (over.current) return;
    over.current = true;
    try { player.pause(); } catch (e) { /* плеер уже закрыт */ }
    Animated.timing(fade, { toValue: 0, duration: 260, useNativeDriver: true }).start(() => onDone());
  }
  useEventListener(player, 'playToEnd', end);
  useEventListener(player, 'statusChange', ({ status }) => { if (status === 'error') end(); });
  // что бы ни случилось с роликом, игра откроется
  useEffect(() => { player.play(); const t = setTimeout(end, 6500); return () => clearTimeout(t); }, []);

  const k = wide ? Math.max(width / W, height / H) : Math.min(width / SAFE, height / H);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color, opacity: fade, zIndex: 10 }]}>
      <Pressable style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }]} onPress={end} accessibilityLabel="AO STUDIO">
        <VideoView player={player} style={{ width: W * k, height: H * k, flexShrink: 0 }} contentFit="contain" nativeControls={false} pointerEvents="none" />
      </Pressable>
    </Animated.View>
  );
}
