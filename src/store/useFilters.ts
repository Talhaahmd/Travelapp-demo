import { create } from 'zustand';
import { toDay } from '../components/pickers';
import { TripCardData } from './selectors';

export interface Filters {
  query: string;
  destination: string;
  departureCity: string;
  from?: string;
  to?: string;
  duration: 'Any' | '1 day' | '2–3 days' | '4–5 days' | '6+ days';
  minPrice: string;
  maxPrice: string;
  category: string;
  packageType: string;
  vendor: string;
}

export const emptyFilters: Filters = { query: '', destination: '', departureCity: '', from: undefined, to: undefined, duration: 'Any', minPrice: '', maxPrice: '', category: '', packageType: '', vendor: '' };

const byDate = (c: TripCardData) => c.nextDate ?? '9999';
export const SORTS = {
  'Most Popular': (a: TripCardData, b: TripCardData) => b.trip.popularity - a.trip.popularity,
  'Price: Low to High': (a: TripCardData, b: TripCardData) => a.fromPrice - b.fromPrice,
  'Price: High to Low': (a: TripCardData, b: TripCardData) => b.fromPrice - a.fromPrice,
  'Earliest Departure': (a: TripCardData, b: TripCardData) => byDate(a).localeCompare(byDate(b)),
  'Highest Rated': (a: TripCardData, b: TripCardData) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  'Recently Added': (a: TripCardData, b: TripCardData) => b.trip.createdAt.localeCompare(a.trip.createdAt),
};
export type SortKey = keyof typeof SORTS;

const inDuration = (days: number, d: Filters['duration']) =>
  d === 'Any' || (d === '1 day' ? days === 1 : d === '2–3 days' ? days >= 2 && days <= 3 : d === '4–5 days' ? days >= 4 && days <= 5 : days >= 6);

/** All filters combine with AND. Always returns a new array. */
export function applyFilters(cards: TripCardData[], f: Filters) {
  const q = f.query.trim().toLowerCase();
  return cards.filter((c) => {
    const t = c.trip;
    if (q && !`${t.title} ${t.destination} ${t.region} ${c.vendorName} ${t.category}`.toLowerCase().includes(q)) return false;
    if (f.destination && t.destination !== f.destination) return false;
    if (f.departureCity && t.departureCity !== f.departureCity) return false;
    if ((f.from || f.to) && !c.upcoming.some((d) => (!f.from || toDay(d.date) >= toDay(f.from)) && (!f.to || toDay(d.returnDate) <= toDay(f.to)))) return false;
    if (!inDuration(t.days, f.duration)) return false;
    if (f.minPrice && c.fromPrice < Number(f.minPrice)) return false;
    if (f.maxPrice && c.fromPrice > Number(f.maxPrice)) return false;
    if (f.category && t.category !== f.category && !t.extraCategories.includes(f.category as never)) return false;
    if (f.packageType && !c.packageNames.includes(f.packageType)) return false;
    if (f.vendor && c.vendorName !== f.vendor) return false;
    return true;
  });
}

export const countFilters = (f: Filters) =>
  [f.destination, f.departureCity, f.from, f.to, f.duration !== 'Any', f.minPrice, f.maxPrice, f.category, f.packageType, f.vendor].filter(Boolean).length;

export const useFilters = create<{ filters: Filters; sort: SortKey; set(p: Partial<Filters>): void; replace(f: Filters): void; setSort(s: SortKey): void }>((set) => ({
  filters: emptyFilters,
  sort: 'Most Popular',
  set: (p) => set((s) => ({ filters: { ...s.filters, ...p } })),
  replace: (filters) => set({ filters }),
  setSort: (sort) => set({ sort }),
}));
