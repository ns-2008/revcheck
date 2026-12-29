import { router } from 'expo-router';

import { WarningLightModal } from '@/components/revcheck/WarningLightModal';
import { useRevCheck } from '@/context/RevCheckContext';

export default function Screen() {
  const { recordDiagnostic } = useRevCheck();
  return (
    <WarningLightModal
      onClose={() => router.back()}
      onDiagnosticDetected={(d) => {
        recordDiagnostic(d);
        router.replace('/result');
      }}
    />
  );
}
