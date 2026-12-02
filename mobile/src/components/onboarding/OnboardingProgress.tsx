import { View } from 'react-native';
import { useAquaSense } from '@/context/AquaSenseContext';

export function OnboardingProgress({ currentStep, totalSteps = 5 }: { currentStep: number; totalSteps?: number }) {
  const { palette: p } = useAquaSense();
  const safeStep = Math.max(1, Math.min(currentStep, totalSteps));

  return (
    <View accessibilityLabel={`Paso ${safeStep} de ${totalSteps}`} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 4 }}>
      {Array.from({ length: totalSteps }, (_, index) => {
        const step = index + 1;
        const active = step === safeStep;
        return <View key={step} style={{ width: active ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: step <= safeStep ? p.accent : p.border }} />;
      })}
    </View>
  );
}
