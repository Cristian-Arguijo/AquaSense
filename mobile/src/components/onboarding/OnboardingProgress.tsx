import { View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useAquaSense } from '@/context/AquaSenseContext';

export function OnboardingProgress({ currentStep, totalSteps = 5 }: { currentStep: number; totalSteps?: number }) {
  const { palette: p } = useAquaSense();
  const safeStep = Math.max(1, Math.min(currentStep, totalSteps));

  return (
    <View accessibilityLabel={`Paso ${safeStep} de ${totalSteps}`} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 4 }}>
      {Array.from({ length: totalSteps }, (_, index) => {
        const step = index + 1;
        const active = step === safeStep;
        if (step === safeStep - 1) {
          return <View key={step} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: p.accent, alignItems: 'center', justifyContent: 'center' }}><Check size={11} color="#FFFFFF" strokeWidth={3} /></View>;
        }
        return <View key={step} style={{ width: active ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: step < safeStep ? p.accent : p.border }} />;
      })}
    </View>
  );
}
