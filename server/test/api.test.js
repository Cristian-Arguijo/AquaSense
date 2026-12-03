import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { openDb } from '../src/db.js';

let server;
let base;
before(async () => {
  server = createApp(openDb(':memory:')).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

const call = async (method, path, body) => {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
};

const tankBody = (user_id, extra = {}) => ({
  user_id, name: 'Cisterna Principal', capacity_liters: 2500, current_percent: 65, low_alert_threshold: 20,
  source_type: 'red_municipal', turn_schedule: 'Lun / Mié / Vie · 06:00 - 10:00', measurement_mode: 'sensor', ...extra,
});

test('flujo completo: sesión → tanque → sensor simulado → lecturas', async () => {
  const session = await call('POST', '/auth/demo-session', { name: 'Maxuel Vega', email: 'Usuario.Demo@example.com', auth_method: 'google' });
  assert.equal(session.status, 200);
  assert.equal(session.data.user.email, 'usuario.demo@example.com');
  assert.deepEqual(session.data.tanks, []);

  const again = await call('POST', '/auth/demo-session', { name: 'Otro nombre', email: 'usuario.demo@example.com', auth_method: 'google' });
  assert.equal(again.data.user.id, session.data.user.id, 'misma persona = mismo usuario');

  const tank = await call('POST', '/tanks', tankBody(session.data.user.id));
  assert.equal(tank.status, 201);
  assert.equal((await call('GET', `/tanks/${session.data.user.id}`)).data.length, 1);

  const link = await call('POST', '/sensors/link', { sensor_code: 'AQ-2026-041', tank_id: tank.data.id });
  assert.equal(link.status, 201);
  assert.equal(link.data.mode, 'simulated');

  const r1 = await call('POST', '/sensors/readings', { sensor_code: 'AQ-2026-041', water_percent: 40 });
  assert.equal(r1.status, 201);
  assert.equal(r1.data.source, 'simulator');
  assert.equal(r1.data.liters, 1000);

  const list = await call('GET', `/sensors/readings/${tank.data.id}`);
  assert.equal(list.data.length, 1);
  assert.equal((await call('GET', `/tanks/${session.data.user.id}`)).data[0].current_percent, 40, 'la lectura actualiza el nivel del tanque');
});

test('sensor físico: mismo endpoint, source = hardware', async () => {
  const { data } = await call('POST', '/auth/demo-session', { name: 'Elena', email: 'elena@example.com', auth_method: 'email' });
  const tank = await call('POST', '/tanks', tankBody(data.user.id, { name: 'Tinaco', capacity_liters: 1100 }));
  await call('POST', '/sensors/link', { sensor_code: 'ESP32-0001', tank_id: tank.data.id, mode: 'physical' });
  const r = await call('POST', '/sensors/readings', { sensor_code: 'ESP32-0001', water_percent: 50, liters: 550 });
  assert.equal(r.data.source, 'hardware');
});

test('validaciones y errores', async () => {
  assert.equal((await call('POST', '/auth/demo-session', { name: 'X', email: 'no-es-correo', auth_method: 'email' })).status, 400);
  assert.equal((await call('POST', '/auth/demo-session', { name: 'X', email: 'a@b.co', auth_method: 'password' })).status, 400);
  assert.equal((await call('GET', '/tanks/no-existe')).status, 404);
  assert.equal((await call('POST', '/tanks', tankBody('no-existe'))).status, 404);

  const { data } = await call('POST', '/auth/demo-session', { name: 'Invitado', email: '', auth_method: 'guest' });
  assert.equal((await call('POST', '/tanks', tankBody(data.user.id, { current_percent: 140 }))).status, 400);
  const tank = await call('POST', '/tanks', tankBody(data.user.id));
  const other = await call('POST', '/tanks', tankBody(data.user.id, { name: 'Otro' }));

  assert.equal((await call('POST', '/sensors/link', { sensor_code: 'AQ-9999', tank_id: 'nope' })).status, 404);
  assert.equal((await call('POST', '/sensors/link', { sensor_code: 'AQ-9999', tank_id: tank.data.id })).status, 201);
  assert.equal((await call('POST', '/sensors/link', { sensor_code: 'AQ-9999', tank_id: tank.data.id })).status, 200, 'repetir el vínculo es idempotente');
  assert.equal((await call('POST', '/sensors/link', { sensor_code: 'AQ-9999', tank_id: other.data.id })).status, 409);

  assert.equal((await call('POST', '/sensors/readings', { sensor_code: 'SIN-VINCULAR', water_percent: 10 })).status, 404);
  assert.equal((await call('POST', '/sensors/readings', { sensor_code: 'AQ-9999', water_percent: 101 })).status, 400);
  assert.equal((await call('GET', '/sensors/readings/no-existe')).status, 404);
});

test('los tanques incluyen sensor_code y sensor_mode; PATCH cambia la modalidad', async () => {
  const { data } = await call('POST', '/auth/demo-session', { name: 'Luis', email: 'luis@example.com', auth_method: 'email' });
  const tank = await call('POST', '/tanks', tankBody(data.user.id));
  assert.equal(tank.data.sensor_code, null, 'sin sensor todavía');

  await call('POST', '/sensors/link', { sensor_code: 'AQ-JOIN-1', tank_id: tank.data.id });
  let tanks = (await call('GET', `/tanks/${data.user.id}`)).data;
  assert.equal(tanks.length, 1, 'el JOIN no duplica tanques');
  assert.deepEqual([tanks[0].sensor_code, tanks[0].sensor_mode], ['AQ-JOIN-1', 'simulated']);
  assert.equal((await call('POST', '/auth/demo-session', { name: 'Luis', email: 'luis@example.com', auth_method: 'email' })).data.tanks[0].sensor_code, 'AQ-JOIN-1');

  await call('POST', '/sensors/link', { sensor_code: 'AQ-JOIN-1', tank_id: tank.data.id, mode: 'physical' });
  assert.equal((await call('GET', `/tanks/${data.user.id}`)).data[0].sensor_mode, 'physical');

  const patched = await call('PATCH', `/tanks/${tank.data.id}/mode`, { measurement_mode: 'manual' });
  assert.equal(patched.data.measurement_mode, 'manual');
  assert.equal((await call('PATCH', `/tanks/${tank.data.id}/mode`, { measurement_mode: 'otro' })).status, 400);
  assert.equal((await call('PATCH', '/tanks/no-existe/mode', { measurement_mode: 'manual' })).status, 404);

  // tank_id opcional en las lecturas: si no coincide con el del sensor → 409
  assert.equal((await call('POST', '/sensors/readings', { sensor_code: 'AQ-JOIN-1', tank_id: tank.data.id, water_percent: 30 })).status, 201);
  assert.equal((await call('POST', '/sensors/readings', { sensor_code: 'AQ-JOIN-1', tank_id: 'otro', water_percent: 30 })).status, 409);
});
