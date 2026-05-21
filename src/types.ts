export interface Location {
  id: string;
  name: string;
  lat: number;
  lng: number;
  category: 'Bienestar' | 'Gastronomía' | 'Compras' | 'Salud' | 'Servicios';
  description: string;
  address: string;
  phone: string;
  rating: number;
  featured?: boolean;
}
