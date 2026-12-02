/** Perfiles ficticios del prototipo (sin backend ni Google real) */
export interface DemoGoogleAccount {
  userId: string;
  name: string;
  email: string;
  avatarInitial: string;
  avatarColor: string;
  hasPreconfiguredTanks?: boolean;
}

export const GUEST_USER_ID = 'usr_guest';

export const DEMO_GOOGLE_ACCOUNTS: DemoGoogleAccount[] = [
  { userId: 'demo_google_new', name: 'Maxuel Vega', email: 'usuario.demo@example.com', avatarInitial: 'M', avatarColor: '#0077CC', hasPreconfiguredTanks: false },
  { userId: 'demo_google_existing', name: 'Elena Ríos', email: 'elena.demo@example.com', avatarInitial: 'E', avatarColor: '#2E7D32', hasPreconfiguredTanks: true },
];

export const DEMO_EMAIL_EXISTING_USER = { userId: 'demo_email_existing', name: 'Carlos Méndez', email: 'demo.tanques@example.com' };
export const DEMO_EMAIL_NEW_USER = { userId: 'demo_email_new', name: 'Sofía Navarro', email: 'nuevo.demo@example.com' };
export const DEMO_PASSWORD = 'Demo1234!';

/** Cuentas que entran directo al Dashboard porque ya "tienen tanques" */
export const PRECONFIGURED_USER_IDS = ['demo-existing', 'demo_email_existing', 'demo_google_existing'];
