import { createApp } from './app.js';
import { openDb } from './db.js';

const port = Number(process.env.PORT) || 4000;
const db = openDb();
// 0.0.0.0: el teléfono (Expo Go) y un ESP32 en la misma red WiFi pueden alcanzar el servidor
createApp(db).listen(port, '0.0.0.0', () => console.log(`AquaSense API en http://localhost:${port}/api/health`));
