import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { NewPipaRequest, PipaRequest, Rating } from '@/types/pipa';
import { pipasService } from '@/services/pipas/pipasService';

type PipasValue = { requests: PipaRequest[]; hydrated: boolean; refresh: () => Promise<void>; createRequest: (data: NewPipaRequest) => Promise<PipaRequest>; cancelRequest: (id: string) => Promise<PipaRequest>; confirmDelivery: (id: string) => Promise<PipaRequest>; reportProblem: (id: string, reason: string) => Promise<PipaRequest>; rateProvider: (id: string, rating: Rating) => Promise<PipaRequest>; simulateProviderAdvance: (id: string) => Promise<PipaRequest>; respondToRequest: (id: string, accept: boolean) => Promise<PipaRequest> };
const Context = createContext<PipasValue | null>(null);
export function PipasProvider({ children }: React.PropsWithChildren) {
  const [requests, setRequests] = useState<PipaRequest[]>([]); const [hydrated, setHydrated] = useState(false);
  const refresh = useCallback(async () => { const items = await pipasService.listRequests(); setRequests(items); }, []);
  useEffect(() => { const timer = setTimeout(() => { void refresh().finally(() => setHydrated(true)); }, 0); return () => clearTimeout(timer); }, [refresh]);
  const run = useCallback(async (operation: () => Promise<PipaRequest>) => { const item = await operation(); await refresh(); return item; }, [refresh]);
  const value = useMemo<PipasValue>(() => ({ requests, hydrated, refresh, createRequest: (data) => run(() => pipasService.createRequest(data)), cancelRequest: (id) => run(() => pipasService.cancelRequest(id)), confirmDelivery: (id) => run(() => pipasService.confirmDelivery(id)), reportProblem: (id, reason) => run(() => pipasService.reportProblem(id, reason)), rateProvider: (id, rating) => run(() => pipasService.rateProvider(id, rating)), simulateProviderAdvance: (id) => run(() => pipasService.simulateProviderAdvance(id)), respondToRequest: (id, accept) => run(() => pipasService.respondToRequest(id, accept)) }), [requests, hydrated, refresh, run]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function usePipas() { const value = useContext(Context); if (!value) throw new Error('usePipas requiere PipasProvider'); return value; }
