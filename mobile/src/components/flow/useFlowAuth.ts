import { useCallback, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { GUEST_USER_ID, type DemoGoogleAccount } from '@/services/auth/demoProfiles';

/**
 * Acciones de acceso compartidas por Bienvenida, Crear cuenta, Registro y Login.
 * Al iniciarse la sesión, el guardián de rutas del layout raíz lleva al usuario a
 * `/` y de ahí al Dashboard o a la configuración inicial.
 */
export function useFlowAuth() {
  const auth = useAuth();
  const [googleOpen, setGoogleOpen] = useState(false);

  const selectGoogleAccount = useCallback(
    async (account: DemoGoogleAccount) => {
      await auth.signInWithProfile({ id: account.userId, name: account.name, contact: account.email, provider: 'google' });
      setGoogleOpen(false);
    },
    [auth]
  );

  const continueAsGuest = useCallback(async () => {
    await auth.signInWithProfile({ id: GUEST_USER_ID, name: 'Invitado', contact: '', provider: 'guest' });
  }, [auth]);

  return { googleOpen, openGoogle: () => setGoogleOpen(true), closeGoogle: () => setGoogleOpen(false), selectGoogleAccount, continueAsGuest };
}
