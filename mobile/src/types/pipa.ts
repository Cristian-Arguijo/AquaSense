export type RequestStatus = 'enviada' | 'aceptada' | 'en_camino' | 'entregada' | 'confirmada' | 'rechazada' | 'cancelada';

export interface Provider {
  id: string;
  name: string;
  capacitiesLiters: number[];
  coverage: string[];
  hours: string;
  rating: number;
  reviewCount: number;
  available: boolean;
  priceReference: string;
  phone: string;
  comments: { author: string; text: string; rating: number }[];
}

export interface Rating {
  stars: number;
  comment: string;
  fulfilled: boolean;
  createdAt: string;
}

export interface PipaRequest {
  id: string;
  providerId: string;
  providerName: string;
  tankId: string;
  tankName: string;
  liters: number;
  colony: string;
  reference: string;
  desiredDate: string;
  timeSlot: string;
  asap: boolean;
  note: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  deliveredAt?: string;
  confirmedAt?: string;
  problem?: string;
  rating?: Rating;
}

export interface NewPipaRequest {
  providerId: string;
  tankId: string;
  tankName: string;
  liters: number;
  colony: string;
  reference: string;
  desiredDate: string;
  timeSlot: string;
  asap: boolean;
  note: string;
}

export interface ProviderFilters {
  minCapacity?: number;
  availableOnly?: boolean;
  minRating?: number;
  zone?: string;
}
