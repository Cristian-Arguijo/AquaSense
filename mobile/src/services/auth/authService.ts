import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { Session, SignUpData, User } from '@/types/auth';
import { AuthError } from '@/types/auth';
import { isStrongPassword, normalizeContact, isValidContact } from '@/utils/validation';
import { DEMO_EMAIL_EXISTING_USER, DEMO_EMAIL_NEW_USER, DEMO_PASSWORD } from './demoProfiles';

const SESSION_KEY = 'aquasense_auth_session_v1';
const USERS_KEY = 'aquasense_mock_users_v1';
type Account = User & { passwordHash: string };
let webValues: Record<string, string> = {};
let failures = 0;
let blockedUntil = 0;
const wait = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms));
const storageGet = (key: string) => Platform.OS === 'web' ? Promise.resolve(webValues[key] ?? null) : SecureStore.getItemAsync(key);
const storageSet = (key: string, value: string) => Platform.OS === 'web' ? (webValues[key] = value, Promise.resolve()) : SecureStore.setItemAsync(key, value);
const storageDelete = (key: string) => Platform.OS === 'web' ? (delete webValues[key], Promise.resolve()) : SecureStore.deleteItemAsync(key);
// Hash determinista solo para el mock local. La API real deberá usar hashing del lado servidor.
function hash(value: string): string { let h = 2166136261; for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619); return `mock-${(h >>> 0).toString(16)}`; }
async function readAccounts(): Promise<Account[]> {
  const raw = await storageGet(USERS_KEY);
  const accounts: Account[] = raw ? JSON.parse(raw) as Account[] : [];
  // Cuentas de demostración (siempre disponibles, sin tocar las que ya existan)
  const seeds: Account[] = [
    { id: 'demo-existing', name: 'Usuario AquaSense', contact: 'existente@aquasense.test', zone: '', provider: 'email', passwordHash: hash('AquaSense123') },
    { id: DEMO_EMAIL_EXISTING_USER.userId, name: DEMO_EMAIL_EXISTING_USER.name, contact: DEMO_EMAIL_EXISTING_USER.email, zone: '', provider: 'email', passwordHash: hash(DEMO_PASSWORD) },
    { id: DEMO_EMAIL_NEW_USER.userId, name: DEMO_EMAIL_NEW_USER.name, contact: DEMO_EMAIL_NEW_USER.email, zone: '', provider: 'email', passwordHash: hash(DEMO_PASSWORD) },
  ];
  const missing = seeds.filter((seed) => !accounts.some((user) => user.contact === seed.contact));
  if (missing.length > 0) {
    accounts.push(...missing);
    await storageSet(USERS_KEY, JSON.stringify(accounts));
  }
  return accounts;
}
async function saveAccounts(accounts: Account[]) { await storageSet(USERS_KEY, JSON.stringify(accounts)); }
function publicUser({ passwordHash: _secret, ...user }: Account): User { return user; }

export interface AuthService {
  signUp(data: SignUpData): Promise<Session>;
  signIn(contact: string, password: string): Promise<Session>;
  signInWithProfile(profile: { id: string; name: string; contact: string; provider: 'google' | 'guest' }): Promise<Session>;
  signOut(): Promise<void>;
  restoreSession(): Promise<Session | null>;
  requestPasswordReset(contact: string): Promise<void>;
  resetPassword(contact: string, code: string, newPassword: string): Promise<void>;
  deleteAccount(password: string): Promise<void>;
  updateProfile(data: Pick<User, 'name' | 'contact' | 'zone'>): Promise<User>;
}

export const authService: AuthService = {
  async signUp(data) {
    await wait();
    if (!isValidContact(data.contact)) throw new Error('Ingresa un correo válido o un teléfono hondureño de 8 dígitos.');
    if (!isStrongPassword(data.password)) throw new Error('La contraseña debe tener al menos 8 caracteres, letras y números.');
    const contact = normalizeContact(data.contact);
    const accounts = await readAccounts();
    if (accounts.some((user) => user.contact === contact)) throw new AuthError('ACCOUNT_EXISTS', 'Ese correo o teléfono ya tiene una cuenta.');
    const account: Account = { id: `user-${Date.now()}`, name: data.name.trim(), contact, zone: data.zone.trim(), provider: 'email', passwordHash: hash(data.password) };
    await saveAccounts([...accounts, account]);
    const session = { token: `mock-session-${Date.now()}-${Math.random().toString(36).slice(2)}`, user: publicUser(account) };
    await storageSet(SESSION_KEY, JSON.stringify(session));
    return session;
  },
  async signIn(rawContact, password) {
    await wait();
    const seconds = Math.ceil((blockedUntil - Date.now()) / 1000);
    if (seconds > 0) throw new AuthError('TOO_MANY_ATTEMPTS', `Por seguridad, intenta de nuevo en ${seconds} segundos.`, seconds);
    const contact = normalizeContact(rawContact);
    if (contact === '+50499999999') throw new AuthError('NETWORK', 'No pudimos conectar. Revisa tu conexión e intenta de nuevo.');
    const account = (await readAccounts()).find((user) => user.contact === contact);
    if (!account || account.passwordHash !== hash(password)) {
      failures += 1;
      if (failures >= 5) { failures = 0; blockedUntil = Date.now() + 30_000; throw new AuthError('TOO_MANY_ATTEMPTS', 'Se bloquearon los intentos por 30 segundos.'); }
      throw new AuthError('INVALID_CREDENTIALS', 'Los datos no coinciden.');
    }
    failures = 0; blockedUntil = 0;
    const session = { token: `mock-session-${Date.now()}-${Math.random().toString(36).slice(2)}`, user: publicUser(account) };
    await storageSet(SESSION_KEY, JSON.stringify(session));
    return session;
  },
  // Google simulado e invitado: no piden contraseña (el prototipo no usa OAuth real).
  async signInWithProfile(profile) {
    await wait(300);
    const accounts = await readAccounts();
    const contact = profile.provider === 'guest' ? 'invitado@local' : normalizeContact(profile.contact);
    let account = accounts.find((user) => user.id === profile.id || (profile.provider !== 'guest' && user.contact === contact));
    if (!account) {
      account = { id: profile.id, name: profile.name, contact, zone: '', provider: profile.provider, passwordHash: '' };
      await saveAccounts([...accounts, account]);
    }
    const session = { token: `mock-session-${Date.now()}-${Math.random().toString(36).slice(2)}`, user: publicUser(account) };
    await storageSet(SESSION_KEY, JSON.stringify(session));
    return session;
  },
  async signOut() { await storageDelete(SESSION_KEY); },
  async restoreSession() {
    const raw = await storageGet(SESSION_KEY);
    if (!raw) return null;
    try { const session = JSON.parse(raw) as Session; return session.token && session.user?.id ? session : null; } catch { await storageDelete(SESSION_KEY); return null; }
  },
  async requestPasswordReset(contact) { await wait(); if (normalizeContact(contact) === '+50499999999') throw new AuthError('NETWORK', 'No pudimos conectar. Intenta de nuevo.'); },
  async resetPassword(rawContact, code, newPassword) {
    await wait();
    if (code !== '123456') throw new AuthError('INVALID_CODE', 'El código no es válido o ya venció.');
    if (!isStrongPassword(newPassword)) throw new Error('La contraseña debe tener al menos 8 caracteres, letras y números.');
    const contact = normalizeContact(rawContact); const accounts = await readAccounts(); const index = accounts.findIndex((user) => user.contact === contact);
    if (index >= 0) { accounts[index] = { ...accounts[index], passwordHash: hash(newPassword) }; await saveAccounts(accounts); }
  },
  async deleteAccount(password) {
    await wait();
    const raw = await storageGet(SESSION_KEY); const session = raw ? JSON.parse(raw) as Session : null;
    if (!session) throw new AuthError('INVALID_CREDENTIALS', 'Los datos no coinciden.');
    const accounts = await readAccounts(); const account = accounts.find((user) => user.id === session.user.id);
    if (!account || account.passwordHash !== hash(password)) throw new AuthError('INVALID_CREDENTIALS', 'Los datos no coinciden.');
    await saveAccounts(accounts.filter((user) => user.id !== session.user.id)); await storageDelete(SESSION_KEY);
  },
  async updateProfile(data) {
    await wait();
    const raw = await storageGet(SESSION_KEY); const session = raw ? JSON.parse(raw) as Session : null;
    if (!session) throw new AuthError('INVALID_CREDENTIALS', 'Inicia sesión de nuevo para actualizar tus datos.');
    if (!data.name.trim() || !isValidContact(data.contact)) throw new Error('Revisa tu nombre y correo o teléfono.');
    const contact = normalizeContact(data.contact); const accounts = await readAccounts();
    if (accounts.some((account) => account.contact === contact && account.id !== session.user.id)) throw new AuthError('ACCOUNT_EXISTS', 'Ese correo o teléfono ya tiene una cuenta.');
    const index = accounts.findIndex((account) => account.id === session.user.id);
    if (index < 0) throw new AuthError('INVALID_CREDENTIALS', 'Inicia sesión de nuevo para actualizar tus datos.');
    accounts[index] = { ...accounts[index], name: data.name.trim(), contact, zone: data.zone.trim() };
    await saveAccounts(accounts); const user = publicUser(accounts[index]);
    await storageSet(SESSION_KEY, JSON.stringify({ ...session, user })); return user;
  },
};
