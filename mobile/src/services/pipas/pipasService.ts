import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NewPipaRequest, PipaRequest, Provider, ProviderFilters, Rating, RequestStatus } from '@/types/pipa';

const STORAGE_KEY = 'aquasense_pipa_requests_v1';
let ownerId: string | null = null;
const storageKey = () => ownerId ? `${STORAGE_KEY}_${ownerId}` : STORAGE_KEY;
const wait = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));
const now = () => new Date().toISOString();
let scenario: 'normal' | 'empty' | 'error' = 'normal';

export const mockProviders: Provider[] = [
  { id: 'pipa-01', name: 'Aguas del Valle', capacitiesLiters: [2500, 5000], coverage: ['Centro', 'Palmira', 'La Granja'], hours: 'Lun–Sáb · 7:00 a. m.–6:00 p. m.', rating: 4.8, reviewCount: 46, available: true, priceReference: 'Desde L 850 · precio definido por el proveedor', phone: '+50499910001', comments: [{ author: 'María G.', text: 'Llegó a la hora acordada y fue muy amable.', rating: 5 }, { author: 'Carlos R.', text: 'Buen servicio.', rating: 4 }] },
  { id: 'pipa-02', name: 'Pipas Rápidas HN', capacitiesLiters: [3000, 8000], coverage: ['Comayagüela', 'Loarque', 'El Carrizal'], hours: 'Todos los días · 6:00 a. m.–8:00 p. m.', rating: 4.5, reviewCount: 31, available: true, priceReference: 'Desde L 1,000 · precio definido por el proveedor', phone: '+50499910002', comments: [{ author: 'Rosa M.', text: 'Buena comunicación por WhatsApp.', rating: 5 }] },
  { id: 'pipa-03', name: 'Servicio El Tanque', capacitiesLiters: [1500, 3000], coverage: ['Kennedy', 'Miraflores', 'Hato de Enmedio'], hours: 'Lun–Dom · 8:00 a. m.–5:00 p. m.', rating: 3.2, reviewCount: 18, available: true, priceReference: 'Desde L 700 · precio definido por el proveedor', phone: '+50499910003', comments: [{ author: 'José A.', text: 'El servicio estuvo bien, tardó un poco.', rating: 3 }] },
  { id: 'pipa-04', name: 'Agua Segura Tegus', capacitiesLiters: [5000, 10000], coverage: ['Valle de Ángeles', 'Santa Lucía', 'El Hatillo'], hours: 'Lun–Vie · 7:00 a. m.–4:00 p. m.', rating: 4.9, reviewCount: 52, available: true, priceReference: 'Desde L 1,400 · precio definido por el proveedor', phone: '+50499910004', comments: [{ author: 'Ana P.', text: 'Muy buen servicio y puntual.', rating: 5 }] },
  { id: 'pipa-05', name: 'Pipas La Esperanza', capacitiesLiters: [2500, 5000], coverage: ['Centro', 'La Granja', 'Comayagüela'], hours: 'Lun–Sáb · 8:00 a. m.–5:00 p. m.', rating: 2.6, reviewCount: 9, available: true, priceReference: 'Desde L 800 · precio definido por el proveedor', phone: '+50499910005', comments: [{ author: 'Luis D.', text: 'Tuve que reprogramar la entrega.', rating: 2 }] },
  { id: 'pipa-06', name: 'Pipas El Roble', capacitiesLiters: [3000, 6000], coverage: ['Centro', 'Palmira'], hours: 'Lun–Vie · 9:00 a. m.–3:00 p. m.', rating: 4.1, reviewCount: 14, available: false, priceReference: 'Desde L 900 · precio definido por el proveedor', phone: '+50499910006', comments: [{ author: 'Elena F.', text: 'Atención cordial.', rating: 4 }] },
];

async function load(): Promise<PipaRequest[]> { try { const raw = await AsyncStorage.getItem(storageKey()); return raw ? JSON.parse(raw) as PipaRequest[] : []; } catch { return []; } }
async function save(requests: PipaRequest[]) { await AsyncStorage.setItem(storageKey(), JSON.stringify(requests)); }
const active = (status: RequestStatus) => ['enviada', 'aceptada', 'en_camino', 'entregada'].includes(status);
const providerById = (id: string) => mockProviders.find((provider) => provider.id === id);
async function transitionRequest(id: string, next: RequestStatus): Promise<PipaRequest> {
  const requests = await load(); const index = requests.findIndex((request) => request.id === id); const item = requests[index];
  const valid: Record<RequestStatus, RequestStatus[]> = { enviada: ['aceptada', 'rechazada', 'cancelada'], aceptada: ['en_camino', 'cancelada'], en_camino: ['entregada'], entregada: ['confirmada'], confirmada: [], rechazada: [], cancelada: [] };
  if (!item || !valid[item.status].includes(next)) throw new Error('Ese cambio de estado no está permitido.');
  const timestamp = now();
  const updated: PipaRequest = { ...item, status: next, updatedAt: timestamp, ...(next === 'entregada' ? { deliveredAt: timestamp } : {}), ...(next === 'confirmada' ? { confirmedAt: timestamp } : {}) };
  requests[index] = updated; await save(requests); return updated;
}

export interface PipasService {
  listProviders(filters?: ProviderFilters): Promise<Provider[]>;
  getProvider(id: string): Promise<Provider | null>;
  createRequest(data: NewPipaRequest): Promise<PipaRequest>;
  getRequest(id: string): Promise<PipaRequest | null>;
  listRequests(): Promise<PipaRequest[]>;
  cancelRequest(id: string): Promise<PipaRequest>;
  confirmDelivery(id: string): Promise<PipaRequest>;
  reportProblem(id: string, reason: string): Promise<PipaRequest>;
  rateProvider(requestId: string, rating: Rating): Promise<PipaRequest>;
  simulateProviderAdvance(requestId: string): Promise<PipaRequest>;
  respondToRequest(requestId: string, accept: boolean): Promise<PipaRequest>;
}

export const pipasService: PipasService & { setScenario: (next: 'normal' | 'empty' | 'error') => void; setOwner: (userId: string | null) => void } = {
  setOwner(userId: string | null) { ownerId = userId; },
  setScenario(next) { scenario = next; },
  async listProviders(filters = {}) {
    await wait();
    if (scenario === 'error') throw new Error('No pudimos cargar los proveedores. Revisa tu conexión e intenta de nuevo.');
    if (scenario === 'empty') return [];
    return mockProviders.filter((provider) => {
      const zone = filters.zone?.toLocaleLowerCase();
      const zoneMatch = !zone || zone.includes('tegucigalpa') || zone.includes('comayag') || provider.coverage.some((area) => area.toLocaleLowerCase().includes(zone) || zone.includes(area.toLocaleLowerCase()));
      return zoneMatch && (!filters.minCapacity || provider.capacitiesLiters.some((capacity) => capacity >= filters.minCapacity!)) && (!filters.availableOnly || provider.available) && (!filters.minRating || provider.rating >= filters.minRating);
    });
  },
  async getProvider(id) { await wait(250); return providerById(id) ?? null; },
  async createRequest(data) {
    await wait(700);
    if (!(data.liters > 0) || !data.colony.trim() || !data.reference.trim()) throw new Error('Revisa los litros, la colonia y el punto de referencia.');
    if (!data.asap) {
      const date = new Date(`${data.desiredDate}T00:00:00`);
      if (!data.desiredDate || Number.isNaN(date.getTime()) || date < new Date(new Date().toDateString())) throw new Error('La fecha de entrega no puede estar en el pasado.');
    }
    const requests = await load();
    if (requests.some((request) => request.tankId === data.tankId && active(request.status))) throw new Error('Ya tienes una solicitud activa para este tanque. Puedes abrir su estado.');
    const provider = providerById(data.providerId);
    if (!provider) throw new Error('No encontramos ese proveedor.');
    const request: PipaRequest = { ...data, id: `pipa-${Date.now()}`, providerName: provider.name, status: 'enviada', createdAt: now(), updatedAt: now() };
    await save([request, ...requests]); return request;
  },
  async getRequest(id) { await wait(150); return (await load()).find((request) => request.id === id) ?? null; },
  async listRequests() { await wait(350); return (await load()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); },
  async cancelRequest(id) {
    const requests = await load(); const index = requests.findIndex((request) => request.id === id); const item = requests[index];
    if (!item || !['enviada', 'aceptada'].includes(item.status)) throw new Error('Esta solicitud ya no se puede cancelar.');
    const updated = { ...item, status: 'cancelada' as const, updatedAt: now() }; requests[index] = updated; await save(requests); return updated;
  },
  async confirmDelivery(id) { return transitionRequest(id, 'confirmada'); },
  async respondToRequest(id, accept) { return transitionRequest(id, accept ? 'aceptada' : 'rechazada'); },
  async reportProblem(id, reason) {
    const requests = await load(); const index = requests.findIndex((request) => request.id === id); const item = requests[index];
    if (!item || item.status !== 'entregada') throw new Error('Solo puedes reportar un problema de una entrega pendiente de confirmar.');
    if (!reason.trim()) throw new Error('Describe brevemente el problema.');
    const updated = { ...item, problem: reason.trim(), updatedAt: now() }; requests[index] = updated; await save(requests); return updated;
  },
  async rateProvider(requestId, rating) {
    const requests = await load(); const index = requests.findIndex((request) => request.id === requestId); const item = requests[index];
    if (!item || item.status !== 'confirmada') throw new Error('Solo puedes calificar un pedido confirmado.');
    if (item.rating) throw new Error('Este pedido ya tiene una calificación.');
    if (!Number.isInteger(rating.stars) || rating.stars < 1 || rating.stars > 5 || rating.comment.length > 400) throw new Error('La calificación debe tener de 1 a 5 estrellas y un comentario de hasta 400 caracteres.');
    const updated = { ...item, rating, updatedAt: now() }; requests[index] = updated; await save(requests); return updated;
  },
  async simulateProviderAdvance(id) {
    const request = await this.getRequest(id);
    if (!request) throw new Error('No encontramos la solicitud.');
    if (request.status === 'enviada') {
      if (request.providerId === 'pipa-05') {
        const requests = await load(); const index = requests.findIndex((item) => item.id === id); const updated = { ...request, status: 'rechazada' as const, updatedAt: now() }; requests[index] = updated; await save(requests); return updated;
      }
      return transitionRequest(id, 'aceptada');
    }
    if (request.status === 'aceptada') return transitionRequest(id, 'en_camino');
    if (request.status === 'en_camino') return transitionRequest(id, 'entregada');
    throw new Error('La solicitud ya no tiene pasos pendientes del proveedor.');
  },
};
