import { SeedData } from '../data/seed';
import { Booking, Departure, Trip } from '../types';

type D = SeedData;
export const DAY_MS = 86400000;

export const isFuture = (iso: string) => new Date(iso).getTime() > Date.now();
export const hoursSince = (iso: string) => (Date.now() - new Date(iso).getTime()) / 3600000;
export const daysUntil = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / DAY_MS);

/** Seats taken on a departure. Which statuses hold a seat is configurable (FRD D-02). */
export function bookedSeats(d: Pick<D, 'bookings' | 'settings'>, dep: Departure, excludeBookingId?: string) {
  return d.bookings.reduce((sum, b) => {
    if (b.departureId !== dep.id || b.id === excludeBookingId) return sum;
    const holds = b.status === 'confirmed' || (d.settings.holdSeatsOn === 'approval' && (b.status === 'approved' || b.status === 'awaiting_payment'));
    return holds ? sum + b.item.seats : sum;
  }, dep.offlineBooked);
}

export const seatsLeft = (d: Pick<D, 'bookings' | 'settings'>, dep: Departure, excludeBookingId?: string) =>
  Math.max(0, dep.capacity - bookedSeats(d, dep, excludeBookingId));

export type Availability = 'Available' | 'Few seats' | 'Sold out' | 'No dates' | 'Cancelled';

export interface TripCardData {
  trip: Trip;
  vendorName: string;
  fromPrice: number;
  upcoming: (Departure & { left: number })[];
  nextDate?: string;
  availability: Availability;
  seats: number;
  rating: number;
  reviewCount: number;
  packageNames: string[];
}

/** Builds every card model in one pass so lists stay cheap to render. */
export function buildCards(d: Pick<D, 'trips' | 'vendors' | 'packages' | 'departures' | 'bookings' | 'reviews' | 'settings'>): TripCardData[] {
  const held = new Map<string, number>();
  for (const b of d.bookings) {
    if (b.status === 'confirmed' || (d.settings.holdSeatsOn === 'approval' && (b.status === 'approved' || b.status === 'awaiting_payment'))) {
      held.set(b.departureId, (held.get(b.departureId) ?? 0) + b.item.seats);
    }
  }
  const now = Date.now();
  return d.trips.map((trip) => {
    const pk = d.packages.filter((p) => p.tripId === trip.id && p.active);
    const upcoming = d.departures
      .filter((x) => x.tripId === trip.id && x.status === 'open' && new Date(x.date).getTime() > now)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((x) => ({ ...x, left: Math.max(0, x.capacity - x.offlineBooked - (held.get(x.id) ?? 0)) }));
    const open = upcoming.find((x) => x.left > 0);
    const seats = upcoming.reduce((s, x) => s + x.left, 0);
    const rs = d.reviews.filter((r) => r.tripId === trip.id && r.status === 'visible');
    return {
      trip,
      vendorName: d.vendors.find((v) => v.id === trip.vendorId)?.business ?? 'Unknown vendor',
      fromPrice: pk.length ? Math.min(...pk.map((p) => p.price)) : 0,
      upcoming,
      nextDate: (open ?? upcoming[0])?.date,
      availability: trip.status === 'cancelled' ? 'Cancelled' : !upcoming.length ? 'No dates' : !open ? 'Sold out' : open.left <= 4 && seats <= 6 ? 'Few seats' : 'Available',
      seats,
      rating: rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0,
      reviewCount: rs.length,
      packageNames: pk.map((p) => p.name),
    };
  });
}

/** Trips customers can discover: published, from an approved vendor. */
export function marketplace(d: Parameters<typeof buildCards>[0]) {
  const approved = new Set(d.vendors.filter((v) => v.status === 'approved').map((v) => v.id));
  return buildCards(d).filter((c) => c.trip.status === 'published' && approved.has(c.trip.vendorId));
}

export const isCompleted = (b: Booking, dep?: Departure) => b.status === 'confirmed' && !!dep && new Date(dep.returnDate).getTime() < Date.now();

export type BookingSegment = 'Upcoming' | 'Pending' | 'Awaiting payment' | 'Confirmed' | 'Cancelled' | 'Past' | 'Refunds';
export const BOOKING_SEGMENTS: BookingSegment[] = ['Upcoming', 'Pending', 'Awaiting payment', 'Confirmed', 'Cancelled', 'Past', 'Refunds'];

export function inSegment(d: Pick<D, 'departures' | 'refunds'>, b: Booking, s: BookingSegment) {
  const dep = d.departures.find((x) => x.id === b.departureId);
  const past = !!dep && new Date(dep.returnDate).getTime() < Date.now();
  switch (s) {
    case 'Upcoming':
      return !past && ['pending', 'approved', 'awaiting_payment', 'confirmed'].includes(b.status);
    case 'Pending':
      return b.status === 'pending';
    case 'Awaiting payment':
      return b.status === 'approved' || b.status === 'awaiting_payment';
    case 'Confirmed':
      return b.status === 'confirmed' && !past;
    case 'Cancelled':
      return b.status === 'cancelled' || b.status === 'rejected';
    case 'Past':
      return past && b.status === 'confirmed';
    case 'Refunds':
      return d.refunds.some((r) => r.bookingId === b.id);
  }
}

export const canCancel = (b: Booking, dep?: Departure) =>
  ['pending', 'approved', 'awaiting_payment', 'confirmed'].includes(b.status) && !!dep && isFuture(dep.date);

/** Refund owed under the configurable policy (FRD D-07). Operator cancellations refund in full. */
export function refundQuote(d: Pick<D, 'settings' | 'departures'>, b: Booking, cancelledBy = b.cancelledBy) {
  if (cancelledBy === 'vendor' || cancelledBy === 'admin') return { percent: 100, amount: b.total };
  const dep = d.departures.find((x) => x.id === b.departureId);
  const at = b.history.filter((h) => h.status === 'cancelled').pop()?.at;
  const days = dep ? (new Date(dep.date).getTime() - (at ? new Date(at).getTime() : Date.now())) / DAY_MS : 0;
  const percent = days >= d.settings.fullRefundDays ? 100 : days >= d.settings.partialRefundDays ? d.settings.partialRefundPercent : 0;
  return { percent, amount: Math.round((b.total * percent) / 100) };
}

export const wasPaid = (d: Pick<D, 'payments'>, bookingId: string) => d.payments.some((p) => p.bookingId === bookingId && p.status === 'success');

/** Commission rows net of completed refunds. */
export function ledger(d: Pick<D, 'commissions' | 'refunds' | 'bookings'>, vendorId?: string) {
  return d.commissions
    .filter((c) => !vendorId || c.vendorId === vendorId)
    .map((c) => {
      const refunded = d.refunds.filter((r) => r.bookingId === c.bookingId && r.status === 'refunded').reduce((s, r) => s + r.amount, 0);
      const gross = Math.max(0, c.bookingAmount - refunded);
      const commission = Math.round((gross * c.rate) / 100);
      const booking = d.bookings.find((b) => b.id === c.bookingId);
      const onHold = booking?.status === 'cancelled' || booking?.status === 'refund_requested';
      return { ...c, booking, refunded, gross, commission, net: gross - commission, onHold };
    })
    .sort((a, b) => b.at.localeCompare(a.at));
}

export function totals(rows: ReturnType<typeof ledger>) {
  return rows.reduce(
    (t, r) => ({
      gross: t.gross + r.gross,
      commission: t.commission + r.commission,
      net: t.net + r.net,
      paidOut: t.paidOut + (r.payoutStatus === 'paid' ? r.net : 0),
    }),
    { gross: 0, commission: 0, net: 0, paidOut: 0 },
  );
}
