import type { SensorInfo, WifiNetwork } from '@/types/sensor';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export const sensorService = {
  async scanQr(): Promise<SensorInfo> { await delay(900); return { id: 'AQS-000123', model: 'AquaSense Nivel v1' }; },
  async listWifiNetworks(): Promise<WifiNetwork[]> { await delay(700); return [{ ssid: 'Casa_AquaSense', strength: 'Excelente', secured: true }, { ssid: 'Tigo-Home-2.4G', strength: 'Buena', secured: true }, { ssid: 'Red_Invitados', strength: 'Baja', secured: false }]; },
  async provisionWifi(_ssid: string, password: string): Promise<void> { await delay(1800); if (password === 'fallo123') throw new Error('No se pudo enviar la contraseña. Revisa los datos e intenta de nuevo.'); },
  async verifyConnection(sensorId: string): Promise<{ levelPct: number }> { await delay(1600); if (sensorId === 'AQS-SIN-SENAL') throw new Error('No recibimos respuesta. Revisa la señal WiFi del sensor.'); return { levelPct: 68 }; },
  async linkSensor(sensorId: string): Promise<void> { await delay(400); if (!/^AQS-[A-Z0-9-]{4,}$/.test(sensorId) || sensorId === 'AQS-INVALIDO') throw new Error('El código no es válido. Revisa el ID de tu sensor.'); if (sensorId === 'AQS-VINCULADO') throw new Error('Este sensor ya está vinculado a otra cuenta.'); },
};
