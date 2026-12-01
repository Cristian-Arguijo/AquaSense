import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AquaSensePersistedState } from '../types/aquasense';

const STORAGE_KEY = 'copanbyte_aquasense_mvp_v2';

export const storageService = {
  async loadState(): Promise<AquaSensePersistedState | null> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AquaSensePersistedState;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        parsed.version !== 2 ||
        !Array.isArray(parsed.tanks) ||
        parsed.tanks.length === 0
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },

  async saveState(state: AquaSensePersistedState): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignorar errores de almacenamiento
    }
  },

  async clearState(): Promise<void> {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignorar errores de almacenamiento
    }
  },
};
