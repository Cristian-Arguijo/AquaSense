import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '@/services/auth/authService';
import type { Session, SignUpData, User } from '@/types/auth';

type AuthValue = { user: User | null; status: 'cargando' | 'sin sesión' | 'con sesión'; isAuthenticated: boolean; signIn: (contact: string, password: string) => Promise<void>; signUp: (data: SignUpData) => Promise<void>; signInWithProfile: (profile: { id: string; name: string; contact: string; provider: 'google' | 'guest' }) => Promise<void>; isGuest: boolean; signOut: () => Promise<void>; requestPasswordReset: (contact: string) => Promise<void>; resetPassword: (contact: string, code: string, password: string) => Promise<void>; deleteAccount: (password: string) => Promise<void>; updateProfile: (data: Pick<User, 'name' | 'contact' | 'zone'>) => Promise<void> };
const Context = createContext<AuthValue | null>(null);
export function AuthProvider({ children }: React.PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null); const [status, setStatus] = useState<AuthValue['status']>('cargando');
  useEffect(() => { let alive = true; authService.restoreSession().then((saved) => { if (alive) { setSession(saved); setStatus(saved ? 'con sesión' : 'sin sesión'); } }).catch(() => { if (alive) setStatus('sin sesión'); }); return () => { alive = false; }; }, []);
  const signIn = useCallback(async (contact: string, password: string) => { const value = await authService.signIn(contact, password); setSession(value); setStatus('con sesión'); }, []);
  const signUp = useCallback(async (data: SignUpData) => { const value = await authService.signUp(data); setSession(value); setStatus('con sesión'); }, []);
  const signInWithProfile = useCallback(async (profile: { id: string; name: string; contact: string; provider: 'google' | 'guest' }) => { const value = await authService.signInWithProfile(profile); setSession(value); setStatus('con sesión'); }, []);
  const signOut = useCallback(async () => { await authService.signOut(); setSession(null); setStatus('sin sesión'); }, []);
  const deleteAccount = useCallback(async (password: string) => { const id = session?.user.id; await authService.deleteAccount(password); if (id) await AsyncStorage.multiRemove([`aquasense_sensor_onboarding_v1_${id}`, `copanbyte_aquasense_mvp_v2_${id}`, `aquasense_pipa_requests_v1_${id}`]); setSession(null); setStatus('sin sesión'); }, [session]);
  const requestPasswordReset = useCallback((contact: string) => authService.requestPasswordReset(contact), []);
  const resetPassword = useCallback((contact: string, code: string, password: string) => authService.resetPassword(contact, code, password), []);
  const updateProfile = useCallback(async (data: Pick<User, 'name' | 'contact' | 'zone'>) => { const user = await authService.updateProfile(data); setSession((current) => current ? { ...current, user } : current); }, []);
  const value = useMemo(() => ({ user: session?.user ?? null, status, isAuthenticated: status === 'con sesión', isGuest: session?.user.provider === 'guest', signInWithProfile, signIn, signUp, signOut, requestPasswordReset, resetPassword, deleteAccount, updateProfile }), [session, status, signInWithProfile, signIn, signUp, signOut, requestPasswordReset, resetPassword, deleteAccount, updateProfile]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error('useAuth requiere AuthProvider'); return value; }
