import type { VehicleType } from '@/data/revcheck';

/**
 * Vehicle catalogue for the make/model selector. Local list for now; the
 * shape matches what a vehicle-database API would return later.
 */
export interface VehicleModel {
  id: string;
  make: string;
  model: string;
  kind: VehicleType;
  /** Licensed photo, if we have one. Most models fall back to an icon. */
  photoKey?: 'gtc4lusso';
}

export const VEHICLE_CATALOGUE: VehicleModel[] = [
  // Cars
  { id: 'ferrari-gtc4lusso', make: 'Ferrari', model: 'GTC4Lusso', kind: 'car', photoKey: 'gtc4lusso' },
  { id: 'maruti-swift', make: 'Maruti Suzuki', model: 'Swift', kind: 'car' },
  { id: 'maruti-baleno', make: 'Maruti Suzuki', model: 'Baleno', kind: 'car' },
  { id: 'maruti-dzire', make: 'Maruti Suzuki', model: 'Dzire', kind: 'car' },
  { id: 'hyundai-creta', make: 'Hyundai', model: 'Creta', kind: 'car' },
  { id: 'hyundai-i20', make: 'Hyundai', model: 'i20', kind: 'car' },
  { id: 'tata-nexon', make: 'Tata', model: 'Nexon', kind: 'car' },
  { id: 'tata-punch', make: 'Tata', model: 'Punch', kind: 'car' },
  { id: 'mahindra-xuv700', make: 'Mahindra', model: 'XUV700', kind: 'car' },
  { id: 'mahindra-thar', make: 'Mahindra', model: 'Thar', kind: 'car' },
  { id: 'honda-city', make: 'Honda', model: 'City', kind: 'car' },
  { id: 'toyota-innova', make: 'Toyota', model: 'Innova Crysta', kind: 'car' },
  { id: 'kia-seltos', make: 'Kia', model: 'Seltos', kind: 'car' },
  { id: 'mercedes-c-class', make: 'Mercedes-Benz', model: 'C-Class', kind: 'car' },
  { id: 'bmw-3-series', make: 'BMW', model: '3 Series', kind: 'car' },
  // Bikes
  { id: 're-classic-350', make: 'Royal Enfield', model: 'Classic 350', kind: 'bike' },
  { id: 're-hunter-350', make: 'Royal Enfield', model: 'Hunter 350', kind: 'bike' },
  { id: 'honda-activa', make: 'Honda', model: 'Activa 6G', kind: 'bike' },
  { id: 'honda-shine', make: 'Honda', model: 'Shine', kind: 'bike' },
  { id: 'bajaj-pulsar-ns200', make: 'Bajaj', model: 'Pulsar NS200', kind: 'bike' },
  { id: 'tvs-apache-160', make: 'TVS', model: 'Apache RTR 160', kind: 'bike' },
  { id: 'hero-splendor', make: 'Hero', model: 'Splendor Plus', kind: 'bike' },
  { id: 'yamaha-r15', make: 'Yamaha', model: 'R15 V4', kind: 'bike' },
  { id: 'ktm-duke-390', make: 'KTM', model: '390 Duke', kind: 'bike' },
];

export const DEFAULT_VEHICLE_ID = 'ferrari-gtc4lusso';

export function findVehicle(id: string | null | undefined): VehicleModel | undefined {
  return VEHICLE_CATALOGUE.find((v) => v.id === id);
}

export const VEHICLE_PHOTOS = {
  gtc4lusso: require('@/assets/images/hero-gtc4lusso.jpg'),
} as const;
