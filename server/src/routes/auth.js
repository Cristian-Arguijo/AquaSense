import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { bad, isText, oneOf } from '../http.js';
import { TANK_WITH_SENSOR } from '../queries.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sesión SIMULADA (sin OAuth real ni contraseñas). Quien conozca el user_id puede
 * consultar sus tanques: sirve para el prototipo, no para producción.
 */
export function authRoutes(db) {
  const r = Router();
  const byEmail = db.prepare('SELECT * FROM users WHERE email = ?');
  const insert = db.prepare('INSERT INTO users (id, name, email, auth_method) VALUES (?, ?, ?, ?)');
  const tanksOf = db.prepare(`${TANK_WITH_SENSOR} WHERE t.user_id = ? ORDER BY t.created_at`);

  r.post('/demo-session', (req, res) => {
    const { name, auth_method } = req.body ?? {};
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!isText(name)) throw bad('name es obligatorio.');
    if (!oneOf(auth_method, ['google', 'email', 'guest'])) throw bad("auth_method debe ser 'google', 'email' o 'guest'.");
    if (auth_method !== 'guest' && !EMAIL.test(email)) throw bad('email no es válido.');

    // el invitado comparte un único usuario local
    const key = auth_method === 'guest' ? 'invitado@local' : email;
    let user = byEmail.get(key);
    if (!user) {
      insert.run(randomUUID(), name.trim(), key, auth_method);
      user = byEmail.get(key);
    }
    res.json({ user, tanks: tanksOf.all(user.id) });
  });

  return r;
}
