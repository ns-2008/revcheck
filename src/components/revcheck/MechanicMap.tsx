import { useEffect, useMemo, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Circle, Marker, Polyline, type LatLng, type MapPressEvent } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RevIcon } from '@/components/revcheck/Icon';
import {
  BENGALURU_REGION,
  LIGHT_MAP_STYLE,
  RevCheckColors,
  interpolateAlongRoute,
  type Mechanic,
  type SheetMode,
  type VehicleType,
} from '@/data/revcheck';

interface MechanicMapProps {
  mechanics: Mechanic[];
  selectedMechanicId: string;
  onSelectMechanic: (mechanicId: string) => void;
  userPin: LatLng;
  onMoveUserPin: (coordinate: LatLng) => void;
  mode: SheetMode;
  dispatchProgress: number;
  etaSecondsRemaining: number;
  vehicleType: VehicleType;
  onChangeVehicleType: (type: VehicleType) => void;
}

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
  onChangeVehicleType,
}: MechanicMapProps) {
  const mapRef = useRef<MapView | null>(null);
  const insets = useSafeAreaInsets();

  const selectedMechanic = useMemo(
    () => mechanics.find((m) => m.id === selectedMechanicId) ?? mechanics[0],
    [mechanics, selectedMechanicId],
  );

  const activeRoute = useMemo<LatLng[]>(() => {
    const baseRoute = selectedMechanic.routeToPin;
    if (baseRoute.length === 0) return [selectedMechanic.coordinate, userPin];
    return [...baseRoute.slice(0, -1), userPin];
  }, [selectedMechanic, userPin]);

  const liveMechanicCoordinate = useMemo<LatLng>(() => {
    if (mode !== 'dispatch') return selectedMechanic.coordinate;
    return interpolateAlongRoute(activeRoute, dispatchProgress);
  }, [activeRoute, dispatchProgress, mode, selectedMechanic.coordinate]);

  useEffect(() => {
    if (mode === 'dispatch' && mapRef.current) {
      mapRef.current.fitToCoordinates([selectedMechanic.coordinate, userPin], {
        edgePadding: {
          top: insets.top + 110,
          right: 48,
          bottom: 360,
          left: 48,
        },
        animated: true,
      });
    }
  }, [insets.top, mode, selectedMechanic.coordinate, userPin]);

  const handleRecenter = () => {
    if (!mapRef.current) return;
    if (mode === 'dispatch') {
      mapRef.current.fitToCoordinates([liveMechanicCoordinate, userPin], {
        edgePadding: {
          top: insets.top + 110,
          right: 48,
          bottom: 360,
          left: 48,
        },
        animated: true,
      });
      return;
    }
    mapRef.current.animateToRegion(BENGALURU_REGION, 550);
  };

  const handleMapPress = (event: MapPressEvent) => {
    if (mode === 'dispatch') return;
    onMoveUserPin(event.nativeEvent.coordinate);
  };

  const etaBadge = useMemo(() => {
    const mins = Math.floor(etaSecondsRemaining / 60);
    const secs = etaSecondsRemaining % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, [etaSecondsRemaining]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={BENGALURU_REGION}
        userInterfaceStyle="light"
        customMapStyle={LIGHT_MAP_STYLE}
        showsCompass={false}
        showsPointsOfInterests={false}
        showsBuildings={false}
        toolbarEnabled={false}
        pitchEnabled
        rotateEnabled
        onPress={handleMapPress}>
        {/* Soft lavender & coral radar rings around user vehicle pin */}
        <Circle
          center={userPin}
          radius={480}
          strokeColor="rgba(75, 63, 158, 0.28)"
          fillColor="rgba(232, 224, 248, 0.32)"
          strokeWidth={1.5}
        />
        <Circle
          center={userPin}
          radius={190}
          strokeColor="rgba(242, 92, 59, 0.48)"
          fillColor="rgba(253, 232, 220, 0.42)"
          strokeWidth={1.5}
        />

        {/* User Vehicle Pin */}
        <Marker
          coordinate={userPin}
          anchor={{ x: 0.5, y: 0.5 }}
          tracksViewChanges={false}
          title="Your Vehicle Pin"
          description="Indiranagar / Koramangala Corridor">
          <View style={styles.userPinOuter}>
            <View style={styles.userPinInner}>
              <RevIcon
                ios={vehicleType === 'car' ? 'car.fill' : 'bicycle'}
                android={vehicleType === 'car' ? 'directions_car' : 'two_wheeler'}
                size={15}
                color={RevCheckColors.white}
                fallbackGlyph={vehicleType === 'car' ? 'C' : 'B'}
              />
            </View>
          </View>
        </Marker>

        {/* Route Polyline in Dispatch Mode */}
        {mode === 'dispatch' && (
          <>
            <Polyline
              coordinates={activeRoute}
              strokeColor="rgba(75, 63, 158, 0.25)"
              strokeWidth={11}
              lineCap="round"
              lineJoin="round"
            />
            <Polyline
              coordinates={activeRoute}
              strokeColor={RevCheckColors.coral}
              strokeWidth={4.5}
              lineCap="round"
              lineJoin="round"
            />
          </>
        )}

        {/* 4 Live Mobile Mechanic Pins with Custom Badges */}
        {mechanics.map((mechanic) => {
          const isSelected = mechanic.id === selectedMechanic.id;
          const isDispatchedOther = mode === 'dispatch' && !isSelected;
          if (isDispatchedOther) return null;

          const coord = isSelected && mode === 'dispatch' ? liveMechanicCoordinate : mechanic.coordinate;
          const badgeLabel =
            mode === 'dispatch' && isSelected
              ? `${mechanic.name} • En route • ${etaBadge}`
              : mechanic.badgeText;

          return (
            <Marker
              key={`${mechanic.id}-${isSelected ? 'active' : 'idle'}-${mode}`}
              coordinate={coord}
              anchor={{ x: 0.5, y: 0.85 }}
              tracksViewChanges={Platform.OS === 'android' ? mode === 'dispatch' : false}
              onPress={() => onSelectMechanic(mechanic.id)}>
              <View style={styles.markerWrapper}>
                <View
                  style={[
                    styles.mechanicBadge,
                    isSelected && styles.mechanicBadgeSelected,
                    mode === 'dispatch' && styles.mechanicBadgeDispatch,
                  ]}>
                  <View
                    style={[
                      styles.mechanicDot,
                      {
                        backgroundColor:
                          isSelected || mode === 'dispatch'
                            ? RevCheckColors.coral
                            : mechanic.accentColor,
                      },
                    ]}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.mechanicBadgeText,
                      (isSelected || mode === 'dispatch') && styles.mechanicBadgeTextSelected,
                    ]}>
                    {badgeLabel}
                  </Text>
                </View>
                <View
                  style={[
                    styles.mechanicPinStem,
                    isSelected && styles.mechanicPinStemSelected,
                  ]}>
                  <RevIcon
                    ios="wrench.and.screwdriver.fill"
                    android="build"
                    size={12}
                    color={isSelected ? RevCheckColors.white : RevCheckColors.violet}
                    fallbackGlyph="W"
                  />
                </View>
              </View>
            </Marker>
          );
        })}
      </MapView>

      {/* Top Floating Bright Cream & Violet HUD */}
      <View pointerEvents="box-none" style={[styles.topHud, { paddingTop: insets.top + 8 }]}>
        <View style={styles.brandRow}>
          <View style={styles.brandPill}>
            <View style={styles.liveDot} />
            <View>
              <Text style={styles.brandTitle}>REVCHECK</Text>
              <Text style={styles.brandSubtitle}>Indiranagar • Koramangala</Text>
            </View>
          </View>

          <View style={styles.hudActions}>
            <View style={styles.vehicleSwitch}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Select Car"
                onPress={() => onChangeVehicleType('car')}
                style={[styles.vehicleChip, vehicleType === 'car' && styles.vehicleChipActive]}>
                <RevIcon
                  ios="car.fill"
                  android="directions_car"
                  size={14}
                  color={vehicleType === 'car' ? RevCheckColors.white : RevCheckColors.textSecondary}
                  fallbackGlyph="Car"
                />
                <Text
                  style={[
                    styles.vehicleChipText,
                    vehicleType === 'car' && styles.vehicleChipTextActive,
                  ]}>
                  Car
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Select Bike"
                onPress={() => onChangeVehicleType('bike')}
                style={[styles.vehicleChip, vehicleType === 'bike' && styles.vehicleChipActive]}>
                <RevIcon
                  ios="bicycle"
                  android="two_wheeler"
                  size={14}
                  color={vehicleType === 'bike' ? RevCheckColors.white : RevCheckColors.textSecondary}
                  fallbackGlyph="Bike"
                />
                <Text
                  style={[
                    styles.vehicleChipText,
                    vehicleType === 'bike' && styles.vehicleChipTextActive,
                  ]}>
                  Bike
                </Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Recenter map"
              onPress={handleRecenter}
              style={({ pressed }) => [styles.recenterButton, pressed && styles.pressed]}>
              <RevIcon
                ios="location.fill"
                android="my_location"
                size={16}
                color={RevCheckColors.violet}
                fallbackGlyph="+"
              />
            </Pressable>
          </View>
        </View>

        {mode !== 'dispatch' && (
          <View style={styles.hintPill}>
            <Text style={styles.hintText}>Tap map to move pickup pin • 4 mechanics nearby</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: RevCheckColors.bg,
  },
  topHud: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  brandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    shadowColor: '#1A1726',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  liveDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: RevCheckColors.coral,
  },
  brandTitle: {
    color: RevCheckColors.violet,
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  brandSubtitle: {
    color: RevCheckColors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  hudActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vehicleSwitch: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    borderRadius: 14,
    padding: 3,
    gap: 2,
    shadowColor: '#1A1726',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  vehicleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 11,
  },
  vehicleChipActive: {
    backgroundColor: RevCheckColors.violet,
  },
  vehicleChipText: {
    color: RevCheckColors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  vehicleChipTextActive: {
    color: RevCheckColors.white,
  },
  recenterButton: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1A1726',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  pressed: {
    opacity: 0.78,
  },
  hintPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(250, 247, 242, 0.94)',
    borderWidth: 1,
    borderColor: RevCheckColors.lavenderBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  hintText: {
    color: RevCheckColors.violet,
    fontSize: 11,
    fontWeight: '700',
  },
  userPinOuter: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(232, 224, 248, 0.9)',
    borderWidth: 2,
    borderColor: RevCheckColors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userPinInner: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: RevCheckColors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerWrapper: {
    alignItems: 'center',
    gap: 4,
  },
  mechanicBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 238,
    backgroundColor: RevCheckColors.cardWhite,
    borderWidth: 1,
    borderColor: RevCheckColors.border,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    shadowColor: '#1A1726',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  mechanicBadgeSelected: {
    borderColor: RevCheckColors.violet,
    backgroundColor: RevCheckColors.violet,
  },
  mechanicBadgeDispatch: {
    borderColor: RevCheckColors.coral,
    backgroundColor: RevCheckColors.violet,
  },
  mechanicDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  mechanicBadgeText: {
    color: RevCheckColors.textPrimary,
    fontSize: 11,
    fontWeight: '700',
  },
  mechanicBadgeTextSelected: {
    color: RevCheckColors.white,
  },
  mechanicPinStem: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: RevCheckColors.lavender,
    borderWidth: 1.5,
    borderColor: RevCheckColors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mechanicPinStemSelected: {
    backgroundColor: RevCheckColors.coral,
    borderColor: RevCheckColors.white,
  },
});
