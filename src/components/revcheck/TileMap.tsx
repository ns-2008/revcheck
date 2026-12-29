import { Image } from 'expo-image';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Polyline } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { RevIcon } from '@/components/revcheck/Icon';
import { AppText } from '@/components/ui/AppText';
import type { Coordinate } from '@/lib/location';
import { MAX_ZOOM, metresToPixels, MIN_ZOOM, project, TILE, tilesAround, unproject, type Point } from '@/lib/mercator';
import { palette, spacing } from '@/theme/tokens';

/**
 * A small street map drawn by the app itself from OpenStreetMap pictures.
 * It needs no Google services, key or native map code, so it cannot crash the
 * way Google Maps does without a key, and it is the same on Android and the web.
 *
 * OpenStreetMap's rules: keep the credit visible and name the app in requests.
 */
const TILES = 'https://tile.openstreetmap.org';
const HEADERS = Platform.OS === 'web' ? undefined : { 'User-Agent': 'RevCheck/1.0 (+https://github.com/ns-2008/revcheck)' };
/** Turns the light street map into the app's black and grey. */
const DARK = 'grayscale(1) invert(1) brightness(0.78) contrast(0.92)';

export interface MapView {
  center: Coordinate;
  zoom: number;
}

interface Frame {
  /** World pixel at the middle of the screen when nothing has been dragged. */
  origin: Point;
  zoom: number;
  width: number;
  height: number;
  x: SharedValue<number>;
  y: SharedValue<number>;
}
const FrameContext = createContext<Frame | null>(null);

export function TileMap({
  view,
  onView,
  onPress,
  route,
  children,
}: {
  view: MapView;
  onView: (view: MapView) => void;
  onPress?: (place: Coordinate) => void;
  route?: Coordinate[];
  /** `MapPin`s. */
  children?: ReactNode;
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  return (
    <View
      style={styles.map}
      onLayout={(e) => setSize({ width: Math.round(e.nativeEvent.layout.width), height: Math.round(e.nativeEvent.layout.height) })}>
      {size.width > 0 && size.height > 0 ? (
        // A new view starts afresh, so tiles, pins and drag never disagree.
        <Surface key={`${view.center.latitude},${view.center.longitude},${view.zoom}`} {...{ view, onView, onPress, route, ...size }}>
          {children}
        </Surface>
      ) : null}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Map data from OpenStreetMap contributors"
        onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright')}
        style={styles.credit}>
        <AppText style={styles.creditText}>© OpenStreetMap contributors</AppText>
      </Pressable>
    </View>
  );
}

function Surface({
  view,
  onView,
  onPress,
  route,
  width,
  height,
  children,
}: {
  view: MapView;
  onView: (view: MapView) => void;
  onPress?: (place: Coordinate) => void;
  route?: Coordinate[];
  width: number;
  height: number;
  children?: ReactNode;
}) {
  const { zoom } = view;
  const origin = useMemo(() => project(view.center, zoom), [view.center, zoom]);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const start = useSharedValue({ x: 0, y: 0 });
  const [middle, setMiddle] = useState(origin);
  const surface = useRef<ComponentRef<typeof View>>(null);

  // Load more tiles as the map is dragged, about twice per tile.
  const moved = (col: number, row: number) => setMiddle({ x: origin.x - col * 100, y: origin.y - row * 100 });
  useAnimatedReaction(
    () => ({ col: Math.round(x.value / 100), row: Math.round(y.value / 100) }),
    (cell, before) => {
      if (before && (cell.col !== before.col || cell.row !== before.row)) scheduleOnRN(moved, cell.col, cell.row);
    },
  );

  const zoomBy = (step: number) => {
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom + step));
    if (next !== zoom) onView({ center: unproject({ x: origin.x - x.get(), y: origin.y - y.get() }, zoom), zoom: next });
  };
  const press = (px: number, py: number) =>
    onPress?.(unproject({ x: origin.x - x.get() + px - width / 2, y: origin.y - y.get() + py - height / 2 }, zoom));

  const pan = Gesture.Pan()
    .minDistance(4)
    .maxPointers(1)
    .onStart(() => start.set({ x: x.get(), y: y.get() }))
    .onUpdate((e) => {
      x.set(start.get().x + e.translationX);
      y.set(start.get().y + e.translationY);
    });
  const pinch = Gesture.Pinch().onEnd((e) => {
    const step = Math.round(Math.log2(Math.max(0.1, e.scale)) * 1.3);
    if (step !== 0) scheduleOnRN(zoomBy, step);
  });
  const tap = Gesture.Tap()
    .maxDistance(8)
    .onEnd((e, ok) => {
      if (ok) scheduleOnRN(press, e.x, e.y);
    });

  // Mouse wheel and trackpad zoom in browsers.
  const latest = useRef(zoomBy);
  useEffect(() => {
    latest.current = zoomBy;
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const node = surface.current as unknown as HTMLElement | null;
    let sum = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      sum += e.deltaY;
      if (Math.abs(sum) < 80) return;
      latest.current(sum > 0 ? -1 : 1);
      sum = 0;
    };
    node?.addEventListener('wheel', onWheel, { passive: false });
    return () => node?.removeEventListener('wheel', onWheel);
  }, []);

  const drag = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { translateY: y.value }] }));
  const count = 2 ** zoom;
  const left = (p: Point) => Math.round(p.x - origin.x + width / 2);
  const top = (p: Point) => Math.round(p.y - origin.y + height / 2);
  const line = route?.map((c) => project(c, zoom));

  return (
    <FrameContext.Provider value={{ origin, zoom, width, height, x, y }}>
      <GestureDetector gesture={Gesture.Race(pinch, pan, tap)}>
        <View ref={surface} collapsable={false} style={StyleSheet.absoluteFill}>
          <Animated.View style={[StyleSheet.absoluteFill, drag]}>
            {/* No pointer events: a mouse would otherwise pick up the picture instead of moving the map. */}
            <View style={[StyleSheet.absoluteFill, { filter: DARK }]} pointerEvents="none">
              {tilesAround(middle, width, height, zoom).map((t) => (
                <Image
                  key={t.key}
                  source={{ uri: `${TILES}/${zoom}/${((t.x % count) + count) % count}/${t.y}.png`, headers: HEADERS }}
                  style={[styles.tile, { left: left({ x: t.x * TILE, y: 0 }), top: top({ x: 0, y: t.y * TILE }) }]}
                  cachePolicy="disk"
                  transition={150}
                  accessible={false}
                />
              ))}
            </View>
            {line ? <RouteLine points={line} left={left} top={top} /> : null}
          </Animated.View>
        </View>
      </GestureDetector>
      {/* Pins sit above the drag surface, so tapping one never moves the car. */}
      {children}
      <View style={styles.zoom}>
        <ZoomButton label="Zoom in" ios="plus" android="add" onPress={() => zoomBy(1)} />
        <ZoomButton label="Zoom out" ios="minus" android="remove" onPress={() => zoomBy(-1)} />
      </View>
    </FrameContext.Provider>
  );
}

function RouteLine({ points, left, top }: { points: Point[]; left: (p: Point) => number; top: (p: Point) => number }) {
  const pad = 8;
  const min = { x: Math.min(...points.map((p) => p.x)), y: Math.min(...points.map((p) => p.y)) };
  const max = { x: Math.max(...points.map((p) => p.x)), y: Math.max(...points.map((p) => p.y)) };
  const line = points.map((p) => `${p.x - min.x + pad},${p.y - min.y + pad}`).join(' ');
  return (
    <Svg
      width={max.x - min.x + pad * 2}
      height={max.y - min.y + pad * 2}
      style={[styles.route, { left: left(min) - pad, top: top(min) - pad }]}>
      <Polyline points={line} stroke="#000" strokeOpacity={0.6} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Polyline points={line} stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

function ZoomButton({ label, ios, android, onPress }: { label: string; ios: 'plus' | 'minus'; android: 'add' | 'remove'; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.square, pressed && styles.pressed]}>
      <RevIcon ios={ios} android={android} size={18} color={palette.white} fallbackGlyph={ios === 'plus' ? '+' : '−'} />
    </Pressable>
  );
}

/** Something fixed to a place on the map, centred on it. */
export function MapPin({ at, radiusMetres, children }: { at: Coordinate; radiusMetres?: number; children?: ReactNode }) {
  const f = useContext(FrameContext)!;
  const [box, setBox] = useState({ width: 0, height: 0 });
  const p = project(at, f.zoom);
  const { x, y } = f;
  const r = radiusMetres ? metresToPixels(radiusMetres, at.latitude, f.zoom) : 0;
  // Moved with a transform from the corner: placed with left/top, a label near the edge would be squeezed.
  const left = p.x - f.origin.x + f.width / 2 - (r || box.width / 2);
  const top = p.y - f.origin.y + f.height / 2 - (r || box.height / 2);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: left + x.value }, { translateY: top + y.value }] }));
  if (r) {
    return <Animated.View pointerEvents="none" style={[styles.pin, styles.circle, { width: r * 2, height: r * 2, borderRadius: r }, style]} />;
  }
  return (
    <Animated.View pointerEvents="box-none" onLayout={(e) => setBox(e.nativeEvent.layout)} style={[styles.pin, { opacity: box.width ? 1 : 0 }, style]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1, overflow: 'hidden', backgroundColor: '#141414' },
  tile: { position: 'absolute', width: TILE, height: TILE },
  route: { position: 'absolute' },
  pin: { position: 'absolute', left: 0, top: 0 },
  circle: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)', backgroundColor: 'rgba(255,255,255,0.08)' },
  zoom: { position: 'absolute', right: spacing.md, bottom: 34, gap: 1 },
  square: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.88)' },
  pressed: { opacity: 0.7 },
  credit: { position: 'absolute', right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.75)', paddingHorizontal: 8, paddingVertical: 4 },
  creditText: { color: palette.textSecondary, fontSize: 10, lineHeight: 13 },
});
