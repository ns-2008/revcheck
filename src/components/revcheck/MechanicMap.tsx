import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { RevIcon } from '@/components/revcheck/Icon';
import { MapPin, TileMap, type MapView } from '@/components/revcheck/TileMap';
import { AppText } from '@/components/ui/AppText';
import { interpolateAlongRoute, type Mechanic, type SheetMode, type VehicleType } from '@/data/revcheck';
import { distanceKm, findMyLocation, type Coordinate } from '@/lib/location';
import { pinHint, type PinSource } from '@/lib/mapHint';
import { fit } from '@/lib/mercator';
import { palette, spacing } from '@/theme/tokens';

/**
 * The mechanics map on Android and the web. iPhones use Apple Maps, in
 * MechanicMap.ios.tsx. Mechanics are sample data in Bengaluru.
 */
interface MechanicMapProps {
  mechanics: Mechanic[];
  selectedMechanicId: string;
  onSelectMechanic: (mechanicId: string) => void;
  userPin: Coordinate;
  onMoveUserPin: (coordinate: Coordinate) => void;
  mode: SheetMode;
  dispatchProgress: number;
  etaSecondsRemaining: number;
  vehicleType: VehicleType;
  onChangeVehicleType: (type: VehicleType) => void;
}

const web = Platform.OS === 'web';

export function MechanicMap({
  mechanics,
  selectedMechanicId,
  onSelectMechanic,
  userPin,
  onMoveUserPin,
  mode,
  dispatchProgress,
  etaSecondsRemaining,
  vehicleType,
}: MechanicMapProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [pinSource, setPinSource] = useState<PinSource>('sample');
  const [chosen, setChosen] = useState<MapView | null>(null);
  const coming = mode === 'dispatch' ? mechanics.find((m) => m.id === selectedMechanicId) : undefined;

  const route = useMemo(
    () => (coming ? [...(coming.routeToPin.length ? coming.routeToPin.slice(0, -1) : [coming.coordinate]), userPin] : undefined),
    [coming, userPin],
  );
  // Until the driver moves the map, show everything that matters.
  const overview = useMemo(
    () => fit(route ?? [userPin, ...mechanics.map((m) => m.coordinate)], size.width, size.height, 56),
    [mechanics, route, size, userPin],
  );
  // A new trip shows its whole route, even if the map had been moved.
  const [lastMode, setLastMode] = useState(mode);
  if (mode !== lastMode) {
    setLastMode(mode);
    setChosen(null);
  }

  const locate = async () => {
    if (pinSource === 'locating') return;
    if (coming) return setChosen(null);
    setPinSource('locating');
    const result = await findMyLocation();
    setPinSource(result.status);
    if (result.status !== 'found') return;
    onMoveUserPin(result.coordinate);
    setChosen({ center: result.coordinate, zoom: 14 });
  };

  const eta = `${Math.floor(etaSecondsRemaining / 60)}:${String(etaSecondsRemaining % 60).padStart(2, '0')}`;
  const km = distanceKm(userPin, mechanics[0]?.coordinate ?? userPin);

  return (
    <View style={styles.page} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <TileMap
        view={chosen ?? overview}
        onView={setChosen}
        route={route}
        onPress={(place) => {
          if (coming) return;
          // Keep the map where it is while the pin moves.
          setChosen((v) => v ?? overview);
          setPinSource('moved');
          onMoveUserPin(place);
        }}>
        <MapPin at={userPin} radiusMetres={480} />
        <MapPin at={userPin}>
          <View style={styles.you} accessible accessibilityLabel={pinSource === 'found' ? 'Your location' : 'Your car. Tap the map to move it.'}>
            <RevIcon
              ios={vehicleType === 'car' ? 'car.fill' : 'bicycle'}
              android={vehicleType === 'car' ? 'directions_car' : 'two_wheeler'}
              size={17}
              color={palette.black}
            />
          </View>
        </MapPin>
        {mechanics.map((m) => {
          if (coming && m.id !== coming.id) return null;
          const on = m.id === selectedMechanicId;
          return (
            <MapPin key={m.id} at={coming && route ? interpolateAlongRoute(route, dispatchProgress) : m.coordinate}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${m.name}, ${m.specialty}, about ${m.etaMinutes} minutes away. Sample mechanic.`}
                accessibilityState={{ selected: on }}
                hitSlop={8}
                onPress={() => onSelectMechanic(m.id)}
                style={[styles.mechanic, on && styles.mechanicOn]}>
                <RevIcon ios="wrench.and.screwdriver.fill" android="build" size={13} color={on ? palette.black : palette.white} />
                <AppText style={[styles.name, on && styles.nameOn]}>{`${m.name} · ${coming ? eta : `${m.etaMinutes} min`}`}</AppText>
              </Pressable>
            </MapPin>
          );
        })}
      </TileMap>

      <View pointerEvents="box-none" style={styles.top}>
        {coming ? (
          <View />
        ) : (
          <Pressable
            disabled={web || pinSource !== 'denied'}
            accessibilityLiveRegion="polite"
            onPress={() => void Linking.openSettings()}
            style={styles.hint}>
            <AppText style={styles.hintText}>{pinHint(pinSource, km, web)}</AppText>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={coming ? 'Show the whole route' : 'Use my location'}
          onPress={() => void locate()}
          style={({ pressed }) => [styles.arrow, pressed && styles.pressed]}>
          <RevIcon ios="location.fill" android="my_location" size={19} color={palette.white} fallbackGlyph="+" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  top: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  hint: { flexShrink: 1, backgroundColor: 'rgba(0,0,0,0.88)', paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 3 },
  hintText: { color: palette.text, fontSize: 12, lineHeight: 16, fontWeight: '600' },
  arrow: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.88)' },
  pressed: { opacity: 0.7 },
  you: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: palette.white,
    borderWidth: 4,
    borderColor: '#5a5a5a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mechanic: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: palette.black,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.55)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  mechanicOn: { backgroundColor: palette.white, borderColor: palette.white },
  name: { color: palette.white, fontSize: 12, lineHeight: 16, fontWeight: '700' },
  nameOn: { color: palette.black },
});
