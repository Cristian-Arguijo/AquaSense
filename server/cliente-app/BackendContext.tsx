import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { startDemoSession, type ApiTank, type AuthMethod } from '@/services/api';
import { useAuth } from '@/context/AuthContext';

interface Value {
  /** false mientras se abre la sesión en el servidor (o en el respaldo local) */
  ready: boolean;
  /** true si el servidor no respondió y se está usando el respaldo local */
  offline: boolean;
  /** id del usuario en SQLite (o local si el servidor está apagado) */
  userId: string | null;
  /** tanques guardados de ese usuario */
  tanks: ApiTank[];
}

interface Loaded { forUser: string; userId: string | null; tanks: ApiTank[]; offline: boolean }
const Ctx = createContext<Value | null>(null);

const asEmail = (contact: string) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) ? contact : `${contact.replace(/\D/g, '') || 'sin-contacto'}@telefono.local`);

/**
 * Conecta la sesión local con el backend: por cada usuario (correo, Google simulado o invitado)
 * crea o recupera su usuario en SQLite y trae sus tanques. Si el servidor está apagado la app
 * sigue funcionando con el respaldo local de `services/api.ts`.
 */
export function BackendProvider({ children }: React.PropsWithChildren) {
  const { user } = useAuth();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const uid = user?.id ?? null;
  const name = user?.name ?? '';
  const contact = user?.contact ?? '';
  const provider = user?.provider;

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    const authMethod: AuthMethod = provider === 'google' ? 'google' : provider === 'guest' ? 'guest' : 'email';
    startDemoSession({ name: name || 'Usuario AquaSense', email: authMethod === 'guest' ? '' : asEmail(contact), authMethod })
      .then((r) => alive && setLoaded({ forUser: uid, userId: r.user.id, tanks: r.tanks, offline: r.offline }))
      // error inesperado del servidor (p. ej. 400): se sigue sin backend en vez de bloquear la app
      .catch(() => alive && setLoaded({ forUser: uid, userId: null, tanks: [], offline: true }));
    return () => { alive = false; };
  }, [uid, name, contact, provider]);

  const current = loaded && loaded.forUser === uid ? loaded : null;
  const value = useMemo<Value>(
    () => ({ ready: !uid || !!current, offline: current?.offline ?? false, userId: current?.userId ?? null, tanks: current?.tanks ?? [] }),
    [uid, current]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBackend(): Value {
  const v = useContext(Ctx);
  if (!v) throw new Error('useBackend requiere BackendProvider');
  return v;
}
