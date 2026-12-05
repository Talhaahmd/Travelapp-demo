import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { buildCards, marketplace } from './store/selectors';
import { recipientOf, useStore } from './store/useStore';

const useCatalogue = () =>
  useStore(useShallow((s) => ({ trips: s.trips, vendors: s.vendors, packages: s.packages, departures: s.departures, bookings: s.bookings, reviews: s.reviews, settings: s.settings })));

/** Card models for every trip, regardless of status (vendor and admin views). */
export function useCards() {
  const data = useCatalogue();
  return useMemo(() => buildCards(data), [data]);
}

/** Card models customers are allowed to discover. */
export function useMarketplace() {
  const data = useCatalogue();
  return useMemo(() => marketplace(data), [data]);
}

export const useUnread = () => useStore((s) => s.notifications.reduce((n, x) => n + (!x.read && x.recipientId === recipientOf(s.session) ? 1 : 0), 0));
