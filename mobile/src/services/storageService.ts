import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AquaSensePersistedState } from '../types/aquasense';

const STORAGE_KEY = 'copanbyte_aquasense_mvp_v2';
const keyFor = (userId?: string | null) => userId ? `${STORAGE_KEY}_${userId}` : STORAGE_KEY;

export const storageService = {
  async loadState(userId?: string | null): Promise<AquaSensePersistedState | null> {
    try {
      const raw = await AsyncStorage.getItem(keyFor(userId));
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

  async saveState(state: AquaSensePersistedState, userId?: string | null): Promise<void> {
    try {
      await AsyncStorage.setItem(keyFor(userId), JSON.stringify(state));
    } catch {
      // Ignorar errores de almacenamiento
    }
  },

  async clearState(userId?: string | null): Promise<void> {
    try {
      await AsyncStorage.removeItem(keyFor(userId));
    } catch {
      // Ignorar errores de almacenamiento
    }
  },
};
