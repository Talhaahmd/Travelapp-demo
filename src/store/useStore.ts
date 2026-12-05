import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { createSeed, DEMO_PASSWORD, SeedData } from '../data/seed';
import {
  AppNotification, AuthProvider, Booking, BookingStatus, Complaint, Departure, NotificationType, PayoutStatus, RefundStatus,
  Review, Session, Settings, Trip, TripPackage, Vendor, VendorStatus,
} from '../types';
import { formatDate, money } from '../utils/format';
import { canCancel, daysUntil, isFuture, refundQuote, seatsLeft, wasPaid } from './selectors';

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const now = () => new Date().toISOString();
const fail = (error: string) => ({ ok: false as const, error });

type VendorApplication = Pick<Vendor, 'business' | 'owner' | 'email' | 'phone' | 'password' | 'address' | 'description' | 'documents'>;
export type TripDraft = Omit<Trip, 'id' | 'vendorId' | 'status' | 'createdAt' | 'popularity' | 'featured'>;

interface Actions {
  finishWelcome(): void;
  login(email: string, password: string): Result<{ session: NonNullable<Session> }>;
  socialLogin(provider: AuthProvider, profile: { name: string; email: string }): Result<{ session: NonNullable<Session> }>;
  register(data: { name: string; email: string; phone: string; password: string }): Result;
  registerVendor(data: VendorApplication): Result;
  resubmitVendor(id: string, data: Partial<VendorApplication>): void;
  logout(): void;
  updateCustomer(id: string, patch: Partial<SeedData['customers'][number]>): Result;
  updateVendor(id: string, patch: Partial<Vendor>): void;

  toggleFavourite(tripId: string): boolean;

  createBooking(input: { tripId: string; departureId: string; packageId: string; seats: number; contactName: string; contactPhone: string; notes?: string }): Result<{ id: string }>;
  acceptBooking(id: string): Result;
  rejectBooking(id: string, reason: string): void;
  openPayment(id: string): void;
  pay(id: string, method: string, succeed: boolean): Result<{ paymentId: string }>;
  cancelBooking(id: string): Result;
  requestRefund(bookingId: string, reason: string): Result;
  setRefundStatus(id: string, status: RefundStatus, note?: string): void;
  setPayoutStatus(commissionId: string, status: PayoutStatus): void;

  addReview(input: Pick<Review, 'tripId' | 'rating' | 'title' | 'text' | 'images' | 'tags'>): Result;
  setReviewStatus(id: string, status: Review['status']): void;
  deleteReview(id: string): void;

  saveTrip(draft: TripDraft, departures: Departure[], packages: TripPackage[], tripId?: string): Result<{ id: string }>;
  saveDeparture(dep: Departure): Result;
  removeDeparture(id: string): Result;
  cancelDeparture(id: string): void;
  savePackage(pkg: TripPackage): Result;
  removePackage(id: string): Result;
  cancelTrip(id: string): void;

  setVendorStatus(id: string, status: VendorStatus, reason?: string): void;
  setVendorRate(id: string, rate: number): void;
  setCustomerStatus(id: string, status: 'active' | 'suspended'): void;
  removeTrip(id: string, reason: string): void;
  restoreTrip(id: string): void;
  reportTrip(tripId: string, reason: string): void;
  dismissReport(id: string): void;
  fileComplaint(input: Pick<Complaint, 'vendorId' | 'bookingId' | 'subject' | 'text'>): void;
  updateComplaint(id: string, status: Complaint['status'], resolution?: string): void;
  updateSettings(patch: Partial<Settings>): void;

  sendMessage(customerId: string, vendorId: string, from: 'customer' | 'vendor', text: string, bookingId?: string): void;
  markRead(id: string): void;
  markAllRead(recipientId: string): void;
  resetDemo(): void;
}

export type State = SeedData & { session: Session; welcomed: boolean; hydrated: boolean } & Actions;

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const notify = (recipientId: string, type: NotificationType, title: string, message: string, extra: Partial<AppNotification> = {}) =>
        set((s) => ({ notifications: [{ id: uid('n'), recipientId, type, title, message, read: false, at: now(), ...extra }, ...s.notifications] }));

      const tripTitle = (id: string) => get().trips.find((t) => t.id === id)?.title ?? 'your trip';
      const custName = (id: string) => get().customers.find((c) => c.id === id)?.name ?? 'A customer';

      const patchBooking = (id: string, status: BookingStatus, note?: string, extra: Partial<Booking> = {}) =>
        set((s) => ({ bookings: s.bookings.map((b) => (b.id === id ? { ...b, ...extra, status, history: [...b.history, { status, at: now(), note }] } : b)) }));

      /** Cancels every live booking on the given departures after an operator or admin cancellation. */
      const cancelAffected = (departureIds: string[], by: 'vendor' | 'admin', why: string) => {
        const live = get().bookings.filter((b) => departureIds.includes(b.departureId) && ['pending', 'approved', 'awaiting_payment', 'confirmed'].includes(b.status));
        for (const b of live) {
          const dep = get().departures.find((d) => d.id === b.departureId);
          if (dep && !isFuture(dep.date)) continue;
          const paid = b.status === 'confirmed';
          patchBooking(b.id, 'cancelled', why, { cancelledBy: by });
          notify(b.customerId, 'trip', 'Departure cancelled', `${tripTitle(b.tripId)}: ${why}.${paid ? ' You can now request a full refund.' : ''}`, { bookingId: b.id });
        }
      };

      const emailTaken = (email: string) => {
        const e = email.trim().toLowerCase();
        const s = get();
        return [...s.customers, ...s.vendors, ...s.admins].some((u) => u.email.toLowerCase() === e);
      };

      return {
        ...createSeed(),
        session: null,
        welcomed: false,
        hydrated: false,

        finishWelcome: () => set({ welcomed: true }),

        login(email, password) {
          const e = email.trim().toLowerCase();
          const s = get();
          const match = <T extends { email: string; password: string }>(l: T[]) => l.find((u) => u.email.toLowerCase() === e && u.password === password);
          const c = match(s.customers);
          const v = match(s.vendors);
          const a = match(s.admins);
          if (c?.status === 'suspended') return fail('This account has been suspended. Contact support for help.');
          const session: Session = c ? { role: 'customer', id: c.id } : v ? { role: 'vendor', id: v.id } : a ? { role: 'admin', id: a.id } : null;
          if (!session) return fail('Incorrect email or password. Please try again.');
          set({ session, welcomed: true });
          return { ok: true, session };
        },

        socialLogin(provider, profile) {
          let c = get().customers.find((x) => x.email.toLowerCase() === profile.email.toLowerCase());
          if (c?.status === 'suspended') return fail('This account has been suspended.');
          if (!c) {
            if (emailTaken(profile.email)) return fail('That email belongs to a business account. Sign in with a password.');
            c = { id: uid('c'), name: profile.name, email: profile.email, phone: '', password: DEMO_PASSWORD, city: 'Islamabad', country: 'Pakistan', status: 'active', provider, joinedAt: now() };
            const created = c;
            set((s) => ({ customers: [...s.customers, created] }));
          }
          const session: Session = { role: 'customer', id: c.id };
          set({ session, welcomed: true });
          return { ok: true, session };
        },

        register(data) {
          if (emailTaken(data.email)) return fail('An account with this email already exists.');
          const id = uid('c');
          set((s) => ({
            customers: [...s.customers, { ...data, email: data.email.trim(), id, city: '', country: 'Pakistan', status: 'active', provider: 'password', joinedAt: now() }],
            session: { role: 'customer', id },
            welcomed: true,
          }));
          notify(id, 'booking', 'Welcome to TripKaro', 'Your account is ready. Start exploring Gilgit and Kashmir.');
          return { ok: true };
        },

        registerVendor(data) {
          if (emailTaken(data.email)) return fail('An account with this email already exists.');
          const id = uid('v');
          set((s) => ({ vendors: [...s.vendors, { ...data, email: data.email.trim(), id, status: 'pending', appliedAt: now() }], session: { role: 'vendor', id }, welcomed: true }));
          notify('admin', 'vendor', 'New vendor application', `${data.business} applied to join the marketplace.`);
          return { ok: true };
        },

        resubmitVendor(id, data) {
          set((s) => ({ vendors: s.vendors.map((v) => (v.id === id ? { ...v, ...data, status: 'pending', statusReason: undefined, appliedAt: now() } : v)) }));
          notify('admin', 'vendor', 'Vendor application resubmitted', `${get().vendors.find((v) => v.id === id)?.business} sent an updated application.`);
        },

        logout: () => set({ session: null }),

        updateCustomer(id, patch) {
          const email = patch.email?.trim().toLowerCase();
          const current = get().customers.find((c) => c.id === id);
          if (email && email !== current?.email.toLowerCase() && emailTaken(email)) return fail('An account with this email already exists.');
          set((s) => ({ customers: s.customers.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
          return { ok: true };
        },
        updateVendor: (id, patch) => set((s) => ({ vendors: s.vendors.map((v) => (v.id === id ? { ...v, ...patch } : v)) })),

        toggleFavourite(tripId) {
          const s = get();
          if (s.session?.role !== 'customer') return false;
          const customerId = s.session.id;
          const has = s.favourites.some((f) => f.customerId === customerId && f.tripId === tripId);
          set({ favourites: has ? s.favourites.filter((f) => !(f.customerId === customerId && f.tripId === tripId)) : [{ customerId, tripId }, ...s.favourites] });
          return !has;
        },

        createBooking(i) {
          const s = get();
          if (s.session?.role !== 'customer') return fail('Sign in as a customer to book.');
          const trip = s.trips.find((t) => t.id === i.tripId);
          const dep = s.departures.find((d) => d.id === i.departureId);
          const pkg = s.packages.find((p) => p.id === i.packageId && p.active);
          if (!trip || trip.status !== 'published' || s.vendors.find((v) => v.id === trip.vendorId)?.status !== 'approved') return fail('This trip is no longer accepting bookings.');
          if (!dep || dep.status !== 'open' || !isFuture(dep.date)) return fail('This departure is no longer available.');
          if (!pkg) return fail('Please choose an available package.');
          const left = seatsLeft(s, dep);
          if (i.seats < 1 || i.seats > left) return fail(left ? `Only ${left} seats are left on this date.` : 'This departure is sold out.');
          const id = uid('b');
          const ref = `TK-${Math.floor(30000 + Math.random() * 69999)}`;
          const booking: Booking = {
            id, ref, customerId: s.session.id, vendorId: trip.vendorId, tripId: trip.id, departureId: dep.id,
            item: { packageId: pkg.id, packageName: pkg.name, seats: i.seats, unitPrice: pkg.price }, total: pkg.price * i.seats,
            status: 'pending', createdAt: now(), contactName: i.contactName, contactPhone: i.contactPhone, notes: i.notes,
            history: [{ status: 'pending', at: now() }],
          };
          set({ bookings: [booking, ...s.bookings] });
          notify(booking.customerId, 'booking', 'Booking request submitted', `${trip.title} (${ref}) is waiting for vendor approval.`, { bookingId: id });
          notify(trip.vendorId, 'booking', 'New booking request', `${i.contactName} requested ${i.seats} ${pkg.name} seat(s) on ${trip.title}.`, { bookingId: id });
          return { ok: true, id };
        },

        acceptBooking(id) {
          const s = get();
          const b = s.bookings.find((x) => x.id === id);
          const dep = s.departures.find((d) => d.id === b?.departureId);
          if (!b || !dep || b.status !== 'pending') return fail('This request can no longer be accepted.');
          if (dep.status !== 'open' || !isFuture(dep.date)) return fail('This departure is closed.');
          if (seatsLeft(s, dep, id) < b.item.seats) return fail(`Not enough seats. Only ${seatsLeft(s, dep, id)} left.`);
          patchBooking(id, 'approved');
          notify(b.customerId, 'booking', 'Booking approved', `${tripTitle(b.tripId)} was approved. Pay ${money(b.total)} within ${s.settings.paymentDeadlineHours} hours to confirm.`, { bookingId: id });
          return { ok: true };
        },

        rejectBooking(id, reason) {
          const b = get().bookings.find((x) => x.id === id);
          if (!b || b.status !== 'pending') return;
          patchBooking(id, 'rejected', reason);
          notify(b.customerId, 'booking', 'Booking rejected', `${tripTitle(b.tripId)} was declined: ${reason} No payment was taken.`, { bookingId: id });
        },

        openPayment(id) {
          if (get().bookings.find((b) => b.id === id)?.status === 'approved') patchBooking(id, 'awaiting_payment');
        },

        pay(id, method, succeed) {
          const s = get();
          const b = s.bookings.find((x) => x.id === id);
          const dep = s.departures.find((d) => d.id === b?.departureId);
          if (!b || !dep || !['approved', 'awaiting_payment'].includes(b.status)) return fail('This booking is not awaiting payment.');
          if (dep.status !== 'open' || !isFuture(dep.date)) return fail('This departure is closed.');
          if (seatsLeft(s, dep, id) < b.item.seats) return fail('The remaining seats on this date have just sold out.');
          const paymentId = uid('pay');
          const payment = { id: paymentId, bookingId: id, customerId: b.customerId, vendorId: b.vendorId, amount: b.total, method, at: now() };
          if (!succeed) {
            set({ payments: [{ ...payment, status: 'failed', receiptNo: '—' }, ...s.payments] });
            if (b.status === 'approved') patchBooking(id, 'awaiting_payment');
            notify(b.customerId, 'payment', 'Payment failed', `Your payment for ${tripTitle(b.tripId)} was declined. No money was taken.`, { bookingId: id });
            return fail('Your card was declined. Try another payment method.');
          }
          const vendor = s.vendors.find((v) => v.id === b.vendorId);
          const rate = s.settings.commissionMode === 'vendor' ? (vendor?.commissionRate ?? s.settings.commissionRate) : s.settings.commissionRate;
          const commission = Math.round((b.total * rate) / 100);
          set({
            payments: [{ ...payment, status: 'success', receiptNo: `RCPT-${Math.floor(100000 + Math.random() * 899999)}` }, ...s.payments],
            commissions: [{ id: uid('com'), bookingId: id, vendorId: b.vendorId, rate, bookingAmount: b.total, amount: commission, vendorEarnings: b.total - commission, payoutStatus: 'pending', at: now() }, ...s.commissions],
          });
          patchBooking(id, 'confirmed', 'Payment received');
          const title = tripTitle(b.tripId);
          notify(b.customerId, 'payment', 'Payment successful', `${money(b.total)} received for ${title}.`, { bookingId: id });
          notify(b.customerId, 'booking', 'Booking confirmed', `You're going! ${title} departs ${formatDate(dep.date)}.`, { bookingId: id });
          if (daysUntil(dep.date) <= 14) notify(b.customerId, 'trip', 'Departure reminder', `${title} departs in ${daysUntil(dep.date)} days.`, { bookingId: id });
          notify(b.vendorId, 'payment', 'Booking paid', `${custName(b.customerId)} paid ${money(b.total)} for ${title}.`, { bookingId: id });
          return { ok: true, paymentId };
        },

        cancelBooking(id) {
          const s = get();
          const b = s.bookings.find((x) => x.id === id);
          if (!b || !canCancel(b, s.departures.find((d) => d.id === b.departureId))) return fail('This booking can no longer be cancelled.');
          patchBooking(id, 'cancelled', 'Cancelled by customer', { cancelledBy: 'customer' });
          notify(b.customerId, 'booking', 'Booking cancelled', `${tripTitle(b.tripId)} (${b.ref}) has been cancelled.`, { bookingId: id });
          notify(b.vendorId, 'booking', 'Booking cancellation', `${custName(b.customerId)} cancelled ${b.ref} on ${tripTitle(b.tripId)}.`, { bookingId: id });
          return { ok: true };
        },

        requestRefund(bookingId, reason) {
          const s = get();
          const b = s.bookings.find((x) => x.id === bookingId);
          if (!b || b.status !== 'cancelled' || !wasPaid(s, bookingId)) return fail('Refunds are available for cancelled, paid bookings.');
          if (s.refunds.some((r) => r.bookingId === bookingId)) return fail('A refund request already exists for this booking.');
          const quote = refundQuote(s, b);
          if (!quote.amount) return fail('This booking is outside the refund window in the cancellation policy.');
          set({ refunds: [{ id: uid('r'), bookingId, customerId: b.customerId, vendorId: b.vendorId, amount: quote.amount, reason, status: 'pending', requestedAt: now(), history: [{ status: 'pending', at: now() }] }, ...s.refunds] });
          patchBooking(bookingId, 'refund_requested');
          notify('admin', 'refund', 'New refund request', `${custName(b.customerId)} requested ${money(quote.amount)} on ${b.ref}.`, { bookingId });
          notify(b.vendorId, 'refund', 'Customer refund request', `${custName(b.customerId)} requested a refund on ${b.ref}.`, { bookingId });
          notify(b.customerId, 'refund', 'Refund status updated', `Your refund request for ${b.ref} is Pending.`, { bookingId });
          return { ok: true };
        },

        setRefundStatus(id, status, note) {
          const r = get().refunds.find((x) => x.id === id);
          if (!r) return;
          set((s) => ({ refunds: s.refunds.map((x) => (x.id === id ? { ...x, status, adminNote: note ?? x.adminNote, history: [...x.history, { status, at: now() }] } : x)) }));
          if (status === 'refunded') patchBooking(r.bookingId, 'refunded', 'Refund completed');
          if (status === 'rejected') patchBooking(r.bookingId, 'cancelled', note ? `Refund rejected: ${note}` : 'Refund rejected');
          const ref = get().bookings.find((b) => b.id === r.bookingId)?.ref;
          notify(r.customerId, 'refund', 'Refund status updated', `Your refund for ${ref} is now ${status[0].toUpperCase() + status.slice(1)}.`, { bookingId: r.bookingId });
        },

        setPayoutStatus(commissionId, status) {
          set((s) => ({ commissions: s.commissions.map((c) => (c.id === commissionId ? { ...c, payoutStatus: status } : c)) }));
        },

        addReview(input) {
          const s = get();
          if (s.session?.role !== 'customer') return fail('Sign in to write a review.');
          const me = s.customers.find((c) => c.id === s.session!.id)!;
          const trip = s.trips.find((t) => t.id === input.tripId)!;
          const completed = s.bookings.find((b) => b.customerId === me.id && b.tripId === trip.id && b.status === 'confirmed' && new Date(s.departures.find((d) => d.id === b.departureId)?.returnDate ?? 0).getTime() < Date.now() && !!s.departures.find((d) => d.id === b.departureId));
          if (s.settings.reviewsRequireCompleted && !completed) return fail('You can review a trip after completing a booking on it.');
          if (s.reviews.some((r) => r.customerId === me.id && r.tripId === trip.id)) return fail('You have already reviewed this trip.');
          set({ reviews: [{ ...input, id: uid('rv'), customerId: me.id, customerName: me.name, location: me.country, vendorId: trip.vendorId, bookingId: completed?.id, date: now(), verified: !!completed, status: 'visible' }, ...s.reviews] });
          notify(trip.vendorId, 'review', 'New customer review', `${me.name} rated ${trip.title} ${input.rating} stars.`, { tripId: trip.id });
          return { ok: true };
        },
        setReviewStatus: (id, status) => set((s) => ({ reviews: s.reviews.map((r) => (r.id === id ? { ...r, status } : r)) })),
        deleteReview: (id) => set((s) => ({ reviews: s.reviews.filter((r) => r.id !== id) })),

        saveTrip(draft, deps, pkgs, tripId) {
          const s = get();
          if (s.session?.role !== 'vendor') return fail('Only vendors can publish trips.');
          const vendor = s.vendors.find((v) => v.id === s.session!.id);
          if (vendor?.status !== 'approved') return fail('Your vendor account must be approved first.');
          const existing = s.trips.find((t) => t.id === tripId);
          if (existing && existing.vendorId !== vendor.id) return fail('You can only edit your own trips.');
          const live = !!existing && s.bookings.some((b) => b.tripId === existing.id && ['pending', 'approved', 'awaiting_payment', 'confirmed'].includes(b.status));
          if (live && !s.settings.allowEditingBookedTrips) return fail('Editing booked trips is currently disabled by the administrator.');
          const id = existing?.id ?? uid('t');
          const trip: Trip = existing ? { ...existing, ...draft } : { ...draft, id, vendorId: vendor.id, status: 'published', createdAt: now(), popularity: 0, featured: false };
          set({
            trips: existing ? s.trips.map((t) => (t.id === id ? trip : t)) : [trip, ...s.trips],
            departures: [...s.departures.filter((d) => d.tripId !== id), ...deps.map((d) => ({ ...d, tripId: id }))],
            packages: [...s.packages.filter((p) => p.tripId !== id), ...pkgs.map((p) => ({ ...p, tripId: id }))],
          });
          if (existing) {
            const affected = new Set(get().bookings.filter((b) => b.tripId === id && ['pending', 'approved', 'awaiting_payment', 'confirmed'].includes(b.status)).map((b) => b.customerId));
            affected.forEach((c) => notify(c, 'trip', 'Trip updated', `${vendor.business} updated details for ${trip.title}.`, { tripId: id }));
          }
          notify(vendor.id, 'trip', existing ? 'Trip updated' : 'Trip published', `${trip.title} is ${existing ? 'updated' : 'now live in the marketplace'}.`, { tripId: id });
          return { ok: true, id };
        },

        saveDeparture(dep) {
          const s = get();
          const existing = s.departures.find((d) => d.id === dep.id);
          if (existing) {
            const taken = s.bookings.filter((b) => b.departureId === dep.id && b.status === 'confirmed').reduce((n, b) => n + b.item.seats, 0) + dep.offlineBooked;
            if (dep.capacity < taken) return fail(`Capacity cannot be lower than the ${taken} seats already booked.`);
          }
          set({ departures: existing ? s.departures.map((d) => (d.id === dep.id ? dep : d)) : [...s.departures, dep] });
          return { ok: true };
        },
        removeDeparture(id) {
          if (get().bookings.some((b) => b.departureId === id)) return fail('This departure has booking records. Cancel it instead.');
          set((s) => ({ departures: s.departures.filter((d) => d.id !== id) }));
          return { ok: true };
        },
        cancelDeparture(id) {
          const dep = get().departures.find((d) => d.id === id);
          if (!dep) return;
          set((s) => ({ departures: s.departures.map((d) => (d.id === id ? { ...d, status: 'cancelled' } : d)) }));
          cancelAffected([id], 'vendor', `the ${formatDate(dep.date)} departure was cancelled by the operator`);
        },
        savePackage(pkg) {
          const exists = get().packages.some((p) => p.id === pkg.id);
          set((s) => ({ packages: exists ? s.packages.map((p) => (p.id === pkg.id ? pkg : p)) : [...s.packages, pkg] }));
          return { ok: true };
        },
        removePackage(id) {
          const s = get();
          const pkg = s.packages.find((p) => p.id === id);
          if (!pkg) return fail('Package not found.');
          if (s.packages.filter((p) => p.tripId === pkg.tripId && p.active && p.id !== id).length === 0) return fail('A trip needs at least one package.');
          const used = s.bookings.some((b) => b.item.packageId === id);
          set({ packages: used ? s.packages.map((p) => (p.id === id ? { ...p, active: false } : p)) : s.packages.filter((p) => p.id !== id) });
          return { ok: true };
        },
        cancelTrip(id) {
          const ids = get().departures.filter((d) => d.tripId === id && isFuture(d.date)).map((d) => d.id);
          set((s) => ({
            trips: s.trips.map((t) => (t.id === id ? { ...t, status: 'cancelled' } : t)),
            departures: s.departures.map((d) => (ids.includes(d.id) ? { ...d, status: 'cancelled' } : d)),
          }));
          cancelAffected(ids, 'vendor', 'the trip was cancelled by the operator');
        },

        setVendorStatus(id, status, reason) {
          set((s) => ({ vendors: s.vendors.map((v) => (v.id === id ? { ...v, status, statusReason: reason } : v)) }));
          const title = status === 'approved' ? 'Account approved' : status === 'rejected' ? 'Application rejected' : status === 'suspended' ? 'Account suspended' : 'Application pending';
          notify(id, 'vendor', title, status === 'approved' ? 'You can now create and publish trips.' : (reason ?? title));
        },
        setVendorRate: (id, rate) => set((s) => ({ vendors: s.vendors.map((v) => (v.id === id ? { ...v, commissionRate: rate } : v)) })),
        setCustomerStatus: (id, status) => set((s) => ({ customers: s.customers.map((c) => (c.id === id ? { ...c, status } : c)) })),

        removeTrip(id, reason) {
          const trip = get().trips.find((t) => t.id === id);
          if (!trip) return;
          const ids = get().departures.filter((d) => d.tripId === id && isFuture(d.date)).map((d) => d.id);
          set((s) => ({
            trips: s.trips.map((t) => (t.id === id ? { ...t, status: 'removed', statusReason: reason } : t)),
            reports: s.reports.map((r) => (r.tripId === id ? { ...r, status: 'removed' } : r)),
          }));
          cancelAffected(ids, 'admin', 'the listing was removed by the marketplace');
          notify(trip.vendorId, 'trip', 'Listing removed', `${trip.title} was removed: ${reason}`, { tripId: id });
        },
        restoreTrip(id) {
          const trip = get().trips.find((t) => t.id === id);
          if (!trip) return;
          set((s) => ({ trips: s.trips.map((t) => (t.id === id ? { ...t, status: 'published', statusReason: undefined } : t)) }));
          notify(trip.vendorId, 'trip', 'Listing restored', `${trip.title} is visible again.`, { tripId: id });
        },
        reportTrip(tripId, reason) {
          const s = get();
          if (s.session?.role !== 'customer') return;
          set({ reports: [{ id: uid('rep'), tripId, customerId: s.session.id, reason, status: 'open', at: now() }, ...s.reports] });
          notify('admin', 'report', 'Listing reported', `${tripTitle(tripId)}: ${reason}`, { tripId });
        },
        dismissReport: (id) => set((s) => ({ reports: s.reports.map((r) => (r.id === id ? { ...r, status: 'dismissed' } : r)) })),
        fileComplaint(input) {
          const s = get();
          if (s.session?.role !== 'customer') return;
          set({ complaints: [{ ...input, id: uid('cmp'), customerId: s.session.id, status: 'open', at: now() }, ...s.complaints] });
          notify('admin', 'report', 'Customer complaint', `${custName(s.session.id)}: ${input.subject}`, { bookingId: input.bookingId });
        },
        updateComplaint(id, status, resolution) {
          const c = get().complaints.find((x) => x.id === id);
          if (!c) return;
          set((s) => ({ complaints: s.complaints.map((x) => (x.id === id ? { ...x, status, resolution: resolution ?? x.resolution } : x)) }));
          notify(c.customerId, 'report', status === 'resolved' ? 'Complaint resolved' : 'Complaint under review', resolution || c.subject, { bookingId: c.bookingId });
        },
        updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

        sendMessage(customerId, vendorId, from, text, bookingId) {
          set((s) => ({ messages: [...s.messages, { id: uid('m'), customerId, vendorId, bookingId, from, text, at: now() }] }));
          const vendor = get().vendors.find((v) => v.id === vendorId)?.business ?? 'Vendor';
          notify(from === 'customer' ? vendorId : customerId, 'message', `Message from ${from === 'customer' ? custName(customerId) : vendor}`, text);
        },
        markRead: (id) => set((s) => ({ notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) })),
        markAllRead: (rid) => set((s) => ({ notifications: s.notifications.map((n) => (n.recipientId === rid ? { ...n, read: true } : n)) })),
        resetDemo: () => set({ ...createSeed(), session: null, welcomed: false }),
      };
    },
    {
      name: 'tripkaro-v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated, ...rest }) => rest,
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
    },
  ),
);

/** Id used to address notifications for the signed-in user. */
export const recipientOf = (s: Session) => (s ? (s.role === 'admin' ? 'admin' : s.id) : '');
