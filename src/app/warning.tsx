import { router } from 'expo-router';

import { WarningLightModal } from '@/components/revcheck/WarningLightModal';
import { useRevCheck } from '@/context/RevCheckContext';
import { goBack } from '@/lib/goBack';

export default function Screen() {
  const { recordDiagnostic } = useRevCheck();
  return (
    <WarningLightModal
      onClose={goBack}
      onDiagnosticDetected={(d) => {
        recordDiagnostic(d);
        router.replace('/result');
      }}
    />
  );
}
