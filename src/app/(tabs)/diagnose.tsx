import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Band, Columns, H, Page, PageHeader, Rise, Row, Rows, SectionLabel } from '@/components/editorial';
import { AppText, SeverityChip, SourceBadge } from '@/components/ui';
import { useProfile } from '@/context/ProfileContext';
import { useRevCheck } from '@/context/RevCheckContext';
import { resultSeverity, resultSeverityLabel, resultSource } from '@/data/diagnostics';
import { useWide } from '@/hooks/useWide';
import { palette, spacing } from '@/theme/tokens';

const ENGINE = require('@/assets/images/engine-poster.png');
// Luca Freddi and Tuna Ekici / Unsplash (credited in Profile → Image credits).
const GAUGES = require('@/assets/images/gauges-night.jpg');
const CAR = require('@/assets/images/hero-dark-studio.jpg');

function when(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** Diagnose: one question, three answers. Results shown here are only ones the user ran. */
export default function Diagnose() {
  const { height } = useWindowDimensions();
  const { vehicleModel } = useProfile();
  const { diagnosticHistory } = useRevCheck();
  const last = diagnosticHistory[0];
  // All three choices fit on the first screen of a normal phone.
  const wide = useWide();
  const band = wide ? Math.min(460, Math.max(180, height - 390)) : Math.min(210, Math.max(138, height * 0.205));

  return (
    <Page>
      <PageHeader title={"What's\nwrong?"} />

      <Columns>
        <Rise delay={150}>
          <Band title={'It sounds\nodd'} detail="Record the engine" image={ENGINE} imagePosition={{ top: '62%', left: '50%' }} height={band} onPress={() => router.push('/engine')} />
        </Rise>
        <Rise delay={250}>
          <Band title={'A light\ncame on'} detail="Take a photo" image={GAUGES} height={band} onPress={() => router.push('/warning')} />
        </Rise>
        <Rise delay={350}>
          <Band title={"It won't\nstart"} detail="Answer a few questions" image={CAR} height={band} onPress={() => router.push('/triage')} />
        </Rise>
      </Columns>

      <Columns>
        {last ? (
          <Rise style={styles.last}>
            <AppText variant="overline" tone="secondary">
              YOUR LAST CHECK
            </AppText>
            <AppText style={styles.result}>{last.result.detectedFault}</AppText>
            <View style={styles.badges}>
              <SeverityChip severity={resultSeverity(last.result)} label={resultSeverityLabel(last.result)} />
              <SourceBadge source={resultSource(last.result)} />
            </View>
            <AppText variant="caption" tone="muted">
              {when(last.createdAt)}
            </AppText>
          </Rise>
        ) : null}

        <Rise style={styles.more}>
          <SectionLabel>More</SectionLabel>
          <Rows>
            <Row
              first
              title="Battery help"
              subtitle="Jump-start and battery advice"
              icon={{ ios: 'minus.plus.batteryblock', android: 'battery_charging_full' }}
              onPress={() => router.push('/battery')}
            />
            <Row
              title="Fault codes"
              subtitle="Needs an OBD-II adapter, not connected"
              icon={{ ios: 'cpu', android: 'memory' }}
              onPress={() => router.push('/obd')}
            />
            <Row
              title="Your car"
              subtitle={`${vehicleModel.make} ${vehicleModel.model}`}
              icon={{ ios: 'car', android: 'directions_car' }}
              onPress={() => router.push('/vehicle')}
            />
          </Rows>
        </Rise>
      </Columns>
    </Page>
  );
}

const styles = StyleSheet.create({
  last: { paddingHorizontal: H, gap: spacing.md, marginTop: spacing.lg },
  result: { color: palette.white, fontSize: 26, lineHeight: 31, fontWeight: '800' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  more: { gap: spacing.md },
});
