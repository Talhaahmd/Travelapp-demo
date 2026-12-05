import { useNavigation, useRoute } from '@react-navigation/native';
import React, { memo, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Badge, Button, Card, ChipRow, EmptyState, Icon, IconName, Info, Note, Photo, Row, Screen, Section, statusLabel, T } from '../components/ui';
import { BOOKING_SEGMENTS, BookingSegment, canCancel, hoursSince, inSegment, isCompleted, refundQuote } from '../store/selectors';
import { useStore } from '../store/useStore';
import { confirm, toast } from '../store/useUI';
import { colors, radius, space } from '../theme';
import { Booking, RefundStatus } from '../types';
import { dateRange, formatDate, money, timeAgo } from '../utils/format';
import { SignInGate } from './discover';

export const BookingCard = memo(function BookingCard({ booking, who, children }: { booking: Booking; who?: 'customer' | 'vendor'; children?: React.ReactNode }) {
  const nav = useNavigation<any>();
  const trip = useStore((s) => s.trips.find((t) => t.id === booking.tripId));
  const dep = useStore((s) => s.departures.find((d) => d.id === booking.departureId));
  const other = useStore((s) => (who === 'customer' ? s.customers.find((c) => c.id === booking.customerId)?.name : who === 'vendor' ? s.vendors.find((v) => v.id === booking.vendorId)?.business : undefined));
  return (
    <Card onPress={() => nav.navigate('BookingDetails', { bookingId: booking.id })}>
      <Row gap={space.sm} style={{ alignItems: 'flex-start' }}>
        <Photo uri={trip?.images[0]} style={s.thumb} />
        <View style={{ flex: 1, gap: 3 }}>
          <T v="title" numberOfLines={1}>{trip?.title}</T>
          <T v="small" muted numberOfLines={1}>{booking.ref}{other ? ` · ${other}` : ''}</T>
          <T v="small" muted>{dep ? dateRange(dep.date, dep.returnDate) : ''} · {booking.item.seats} × {booking.item.packageName}</T>
          <Row between>
            <T v="price">{money(booking.total)}</T>
            <Badge status={isCompleted(booking, dep) ? 'completed' : booking.status} />
          </Row>
        </View>
      </Row>
      {children}
    </Card>
  );
});

export function BookingsScreen() {
  const nav = useNavigation<any>();
  const id = useStore((s) => s.session?.id);
  const bookings = useStore((s) => s.bookings);
  const departures = useStore((s) => s.departures);
  const refunds = useStore((s) => s.refunds);
  const [segment, setSegment] = useState<BookingSegment>('Upcoming');
  const list = useMemo(() => bookings.filter((b) => b.customerId === id && inSegment({ departures, refunds }, b, segment)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [bookings, departures, refunds, id, segment]);
  if (!id) return <SignInGate title="Bookings" message="Your requests, payments and receipts live here." />;
  return (
    <Screen tab scroll={false} title="My bookings">
      <View style={{ paddingBottom: space.xs }}><ChipRow options={BOOKING_SEGMENTS} value={segment} onChange={setSegment} /></View>
      <FlatList
        data={list}
        keyExtractor={(b) => b.id}
        contentContainerStyle={{ padding: space.md, gap: space.sm }}
        renderItem={({ item }) => <BookingCard booking={item} who="vendor" />}
        ListEmptyComponent={<EmptyState icon="ticket-outline" title={`No ${segment.toLowerCase()} bookings`} message="Bookings will appear here as their status changes." action="Explore trips" onAction={() => nav.navigate('Explore')} />}
      />
    </Screen>
  );
}

const REFUND_NEXT: Partial<Record<RefundStatus, RefundStatus[]>> = { pending: ['approved', 'rejected'], approved: ['processing'], processing: ['refunded'] };

/** Admin controls to move a refund through Pending → Approved → Processing → Refunded. */
export function RefundActions({ refundId }: { refundId: string }) {
  const refund = useStore((s) => s.refunds.find((r) => r.id === refundId));
  const next = refund && REFUND_NEXT[refund.status];
  if (!refund || !next) return null;
  const set = useStore.getState().setRefundStatus;
  return (
    <Row gap={space.xs}>
      {next.includes('rejected') && <Button small variant="danger" label="Reject" style={{ flex: 1 }} onPress={() => confirm({ title: 'Reject refund request?', confirmLabel: 'Reject', destructive: true, input: { placeholder: 'Reason shown to the customer', required: true }, onConfirm: (n) => { set(refund.id, 'rejected', n); toast('Refund rejected'); } })} />}
      <Button small variant="success" label={next[0] === 'approved' ? 'Approve' : next[0] === 'processing' ? 'Mark processing' : 'Mark refunded'} style={{ flex: 1 }} onPress={() => confirm({ title: `Mark refund as ${next[0]}?`, message: `${money(refund.amount)} · simulated, no money moves.`, onConfirm: () => { set(refund.id, next[0]); toast(`Refund ${next[0]}`); } })} />
    </Row>
  );
}

export function BookingDetailsScreen() {
  const nav = useNavigation<any>();
  const { bookingId } = useRoute<any>().params;
  const state = useStore();
  const { session, settings } = state;
  const b = state.bookings.find((x) => x.id === bookingId);
  if (!b || !session || (session.role === 'customer' && session.id !== b.customerId) || (session.role === 'vendor' && session.id !== b.vendorId)) {
    return <Screen title="Booking"><EmptyState icon="ticket-outline" title="Booking unavailable" message="You do not have access to this booking." /></Screen>;
  }
  const trip = state.trips.find((t) => t.id === b.tripId)!;
  const dep = state.departures.find((d) => d.id === b.departureId)!;
  const vendor = state.vendors.find((v) => v.id === b.vendorId)!;
  const customer = state.customers.find((c) => c.id === b.customerId);
  const payments = state.payments.filter((p) => p.bookingId === b.id);
  const success = payments.find((p) => p.status === 'success');
  const commission = state.commissions.find((c) => c.bookingId === b.id);
  const refund = state.refunds.find((r) => r.bookingId === b.id);
  const completed = isCompleted(b, dep);
  const quote = refundQuote(state, b);
  const reviewed = state.reviews.some((r) => r.customerId === b.customerId && r.tripId === b.tripId);
  const payable = b.status === 'approved' || b.status === 'awaiting_payment';
  const approvedAt = b.history.find((h) => h.status === 'approved')?.at;
  const payBy = approvedAt && new Date(new Date(approvedAt).getTime() + settings.paymentDeadlineHours * 3600000).toISOString();
  const waitingHours = hoursSince(b.createdAt);

  const cancel = () => {
    const q = refundQuote(state, b, 'customer');
    confirm({
      title: 'Cancel this booking?',
      message: `${trip.cancellationPolicy}\n\n${success ? `If you cancel now you can request a ${q.percent}% refund (${money(q.amount)}).` : 'No payment has been taken.'}`,
      confirmLabel: 'Cancel booking',
      destructive: true,
      onConfirm: () => {
        const r = state.cancelBooking(b.id);
        toast(r.ok ? 'Booking cancelled' : r.error, r.ok ? 'success' : 'error');
      },
    });
  };

  const askRefund = () =>
    confirm({
      title: `Request ${money(quote.amount)} refund`,
      message: 'An administrator will review your request.',
      confirmLabel: 'Send request',
      input: { placeholder: 'Reason for refund', required: true },
      onConfirm: (reason) => {
        const r = state.requestRefund(b.id, reason);
        toast(r.ok ? 'Refund requested' : r.error, r.ok ? 'success' : 'error');
      },
    });

  const accept = () => confirm({ title: 'Accept this booking?', message: `${b.item.seats} seat(s) · ${money(b.total)}. The customer will be asked to pay.`, confirmLabel: 'Accept', onConfirm: () => { const r = state.acceptBooking(b.id); toast(r.ok ? 'Booking accepted' : r.error, r.ok ? 'success' : 'error'); } });
  const reject = () => confirm({ title: 'Reject this booking?', message: 'The customer is notified and no payment is taken.', confirmLabel: 'Reject', destructive: true, input: { placeholder: 'Reason for rejection', required: true }, onConfirm: (t) => { state.rejectBooking(b.id, t); toast('Booking rejected'); } });

  return (
    <Screen title={`Booking ${b.ref}`}>
      <Card onPress={() => nav.navigate('TripDetails', { tripId: trip.id })}>
        <Photo uri={trip.images[0]} style={{ height: 150, borderRadius: radius.md }} />
        <Row between>
          <T v="h2" style={{ flex: 1 }}>{trip.title}</T>
          <Badge status={completed ? 'completed' : b.status} />
        </Row>
        <T v="small" muted>{vendor.business} · {trip.departureCity} departure</T>
      </Card>

      {session.role === 'customer' && b.status === 'pending' && <Note icon="time-outline" tone={colors.warning}>Waiting for {vendor.business} to respond (target: {settings.vendorResponseHours} hours).</Note>}
      {session.role === 'vendor' && b.status === 'pending' && waitingHours > settings.vendorResponseHours && <Note icon="alert-circle" tone={colors.warning}>This request has passed the {settings.vendorResponseHours}-hour response target.</Note>}
      {session.role === 'customer' && payable && <Note icon="card-outline" tone={colors.success}>Approved. Pay {money(b.total)}{payBy ? ` by ${formatDate(payBy)}` : ''} to confirm your seats. Seats are {settings.holdSeatsOn === 'payment' ? 'secured only after payment' : 'held while you pay'}.</Note>}
      {b.status === 'rejected' && <Note icon="close-circle-outline" tone={colors.error}>{b.history.filter((h) => h.status === 'rejected').pop()?.note ?? 'The vendor declined this request.'} No payment was taken.</Note>}
      {dep.status === 'cancelled' && <Note icon="alert-circle" tone={colors.error}>This departure was cancelled.</Note>}

      <Card>
        <Info label="Departure" value={dateRange(dep.date, dep.returnDate)} />
        <Info label="Package" value={b.item.packageName} />
        <Info label="Seats" value={b.item.seats} />
        <Info label="Price per person" value={money(b.item.unitPrice)} />
        <Info label="Total amount" value={money(b.total)} bold />
      </Card>

      <Section title={session.role === 'vendor' ? 'Customer details' : 'Contact details'}>
        <Card onPress={session.role === 'admin' ? () => nav.navigate('AdminCustomer', { customerId: b.customerId }) : undefined}>
          <Info label="Name" value={b.contactName} />
          <Info label="Phone" value={b.contactPhone} />
          <Info label="Email" value={customer?.email ?? '—'} />
          {!!b.notes && <Info label="Notes" value={b.notes} />}
        </Card>
        {session.role === 'admin' && (
          <Card onPress={() => nav.navigate('AdminVendor', { vendorId: vendor.id })}>
            <Info label="Vendor" value={vendor.business} />
            <Info label="Vendor phone" value={vendor.phone} />
          </Card>
        )}
      </Section>

      {payments.length > 0 && (
        <Section title="Payment records">
          {payments.map((p) => (
            <Card key={p.id} onPress={p.status === 'success' ? () => nav.navigate('Receipt', { paymentId: p.id }) : undefined}>
              <Row between><T v="title">{money(p.amount)}</T><Badge status={p.status} /></Row>
              <T v="small" muted>{p.method} · {formatDate(p.at, true)}{p.status === 'success' ? ` · ${p.receiptNo} · view receipt` : ''}</T>
            </Card>
          ))}
        </Section>
      )}

      {commission && session.role !== 'customer' && (
        <Section title="Commission">
          <Card>
            <Info label="Booking amount" value={money(commission.bookingAmount)} />
            <Info label={`Platform commission (${commission.rate}%)`} value={money(commission.amount)} />
            <Info label="Vendor earnings" value={money(commission.vendorEarnings)} bold />
            <Info label="Payout" value={<Badge status={commission.payoutStatus} />} />
          </Card>
        </Section>
      )}

      {refund && (
        <Section title="Refund">
          <Card>
            <Info label="Booking reference" value={b.ref} />
            <Info label="Trip" value={trip.title} />
            <Info label="Amount paid" value={money(success?.amount ?? 0)} />
            <Info label="Refund amount" value={money(refund.amount)} />
            <Info label="Status" value={<Badge status={refund.status} />} />
            <T v="small" muted>Reason: {refund.reason}</T>
            {!!refund.adminNote && <T v="small" color={colors.error}>Admin note: {refund.adminNote}</T>}
            {refund.history.map((h, i) => <T key={i} v="small" muted>{statusLabel(h.status)} · {formatDate(h.at, true)}</T>)}
            {session.role === 'admin' && <RefundActions refundId={refund.id} />}
          </Card>
        </Section>
      )}

      <Section title="Cancellation policy"><Note>{trip.cancellationPolicy}</Note></Section>

      <Section title="History">
        {b.history.map((h, i) => (
          <Row key={i} gap={space.sm} style={{ alignItems: 'flex-start' }}>
            <View style={[s.dot, i === b.history.length - 1 && { backgroundColor: colors.coral }]} />
            <View style={{ flex: 1 }}>
              <T v="title">{statusLabel(h.status)}</T>
              <T v="small" muted>{timeAgo(h.at)}{h.note ? ` · ${h.note}` : ''}</T>
            </View>
          </Row>
        ))}
      </Section>

      {session.role === 'customer' && (
        <View style={{ gap: space.xs }}>
          {payable && <Button label={`Pay ${money(b.total)}`} icon="card-outline" onPress={() => { state.openPayment(b.id); nav.navigate('Checkout', { bookingId: b.id }); }} />}
          {success && <Button label="View receipt" variant="secondary" icon="receipt-outline" onPress={() => nav.navigate('Receipt', { paymentId: success.id })} />}
          {b.status === 'cancelled' && success && !refund && (quote.amount ? <Button label="Request refund" onPress={askRefund} /> : <Note>This cancellation falls outside the refund window.</Note>)}
          {completed && !reviewed && <Button label="Rate and review" icon="star-outline" onPress={() => nav.navigate('WriteReview', { tripId: trip.id })} />}
          <Button label="Contact vendor" variant="secondary" icon="chatbubble-outline" onPress={() => nav.navigate('Chat', { customerId: b.customerId, vendorId: b.vendorId, bookingId: b.id })} />
          <Button label="Report a problem" variant="secondary" icon="alert-circle-outline" onPress={() => nav.navigate('Complaint', { bookingId: b.id })} />
          {canCancel(b, dep) && <Button label="Cancel booking" variant="danger" onPress={cancel} />}
        </View>
      )}
      {session.role === 'vendor' && (
        <View style={{ gap: space.xs }}>
          {b.status === 'pending' && (
            <Row gap={space.xs}>
              <Button label="Reject" variant="danger" onPress={reject} style={{ flex: 1 }} />
              <Button label="Accept" variant="success" onPress={accept} style={{ flex: 1 }} />
            </Row>
          )}
          <Button label="Message customer" variant="secondary" icon="chatbubble-outline" onPress={() => nav.navigate('Chat', { customerId: b.customerId, vendorId: b.vendorId, bookingId: b.id })} />
        </View>
      )}
    </Screen>
  );
}

const METHODS: { label: string; hint: string; icon: IconName; ok: boolean }[] = [
  { label: 'Visa •••• 4242', hint: 'Test card — succeeds', icon: 'card', ok: true },
  { label: 'Mastercard •••• 4444', hint: 'Test card — succeeds', icon: 'card-outline', ok: true },
  { label: 'Mobile wallet (demo)', hint: 'Simulated wallet — succeeds', icon: 'phone-portrait-outline', ok: true },
  { label: 'Test card (declines) •••• 0002', hint: 'Use to simulate a failed payment', icon: 'close-circle-outline', ok: false },
];

/** Simulated Stripe-style checkout. No card details are collected and no money moves. */
export function CheckoutScreen() {
  const nav = useNavigation<any>();
  const { bookingId } = useRoute<any>().params;
  const state = useStore();
  const b = state.bookings.find((x) => x.id === bookingId);
  const [method, setMethod] = useState(METHODS[0]);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!b || state.session?.id !== b.customerId) return <Screen title="Checkout"><EmptyState icon="card-outline" title="Nothing to pay" message="This booking is unavailable." /></Screen>;
  const trip = state.trips.find((t) => t.id === b.tripId)!;
  const dep = state.departures.find((d) => d.id === b.departureId)!;
  const vendor = state.vendors.find((v) => v.id === b.vendorId)!;
  const payable = b.status === 'approved' || b.status === 'awaiting_payment';

  const pay = () => {
    setProcessing(true);
    setError('');
    timer.current = setTimeout(() => {
      const r = useStore.getState().pay(b.id, method.label, method.ok);
      setProcessing(false);
      if (!r.ok) {
        setError(r.error);
        return toast('Payment failed', 'error');
      }
      toast('Payment successful');
      nav.replace('Receipt', { paymentId: r.paymentId, success: true });
    }, 1600);
  };

  return (
    <Screen title="Secure checkout" subtitle="Simulated Stripe · test mode" footer={<Button label={processing ? 'Processing…' : `Confirm payment · ${money(b.total)}`} icon="lock-closed" loading={processing} disabled={!payable} onPress={pay} />}>
      {!!error && <Note icon="close-circle" tone={colors.error}>Payment failed. {error}</Note>}
      <Card>
        <Info label="Trip" value={trip.title} />
        <Info label="Vendor" value={vendor.business} />
        <Info label="Departure" value={dateRange(dep.date, dep.returnDate)} />
        <Info label="Package" value={b.item.packageName} />
        <Info label="Seats" value={b.item.seats} />
        <Info label="Price per person" value={money(b.item.unitPrice)} />
        <Info label="Total amount" value={money(b.total)} bold />
      </Card>
      <Section title="Payment method">
        {METHODS.map((m) => (
          <Pressable key={m.label} accessibilityRole="radio" accessibilityState={{ checked: m === method }} onPress={() => { setMethod(m); setError(''); }} style={[s.method, m === method && { borderColor: colors.primary }]}>
            <Icon name={m.icon} size={22} color={m.ok ? colors.text : colors.error} />
            <View style={{ flex: 1 }}><T v="title">{m.label}</T><T v="small" muted>{m.hint}</T></View>
            <Icon name={m === method ? 'radio-button-on' : 'radio-button-off'} size={20} color={m === method ? colors.coral : colors.textMuted} />
          </Pressable>
        ))}
      </Section>
      <Note icon="shield-checkmark-outline" tone={colors.success}>This is a prototype. No real card is charged and no card details are requested.</Note>
    </Screen>
  );
}

export function ReceiptScreen() {
  const nav = useNavigation<any>();
  const { paymentId, success } = useRoute<any>().params;
  const state = useStore();
  const p = state.payments.find((x) => x.id === paymentId);
  const b = state.bookings.find((x) => x.id === p?.bookingId);
  if (!p || !b) return <Screen title="Receipt"><EmptyState icon="receipt-outline" title="Receipt unavailable" message="No payment record was found." /></Screen>;
  const trip = state.trips.find((t) => t.id === b.tripId)!;
  const dep = state.departures.find((d) => d.id === b.departureId)!;
  return (
    <Screen title="Payment receipt">
      <View style={{ alignItems: 'center', gap: space.xs, paddingVertical: space.md }}>
        <Icon name="checkmark-circle" size={64} color={colors.success} />
        <T v="h1" center>{success ? 'Booking confirmed' : 'Payment received'}</T>
        <T muted center>{money(p.amount)} paid on {formatDate(p.at, true)}</T>
      </View>
      <Card>
        <Info label="Receipt number" value={p.receiptNo} />
        <Info label="Booking reference" value={b.ref} />
        <Info label="Trip" value={trip.title} />
        <Info label="Vendor" value={state.vendors.find((v) => v.id === b.vendorId)?.business ?? ''} />
        <Info label="Departure" value={dateRange(dep.date, dep.returnDate)} />
        <Info label="Package" value={`${b.item.seats} × ${b.item.packageName}`} />
        <Info label="Paid with" value={p.method} />
        <Info label="Amount" value={money(p.amount)} bold />
      </Card>
      <Note>Simulated receipt. No actual financial transaction occurred.</Note>
      <Button label="View booking" onPress={() => (success ? nav.replace('BookingDetails', { bookingId: b.id }) : nav.goBack())} />
    </Screen>
  );
}

/** Customer payment history and refund requests. */
export function PaymentsScreen() {
  const nav = useNavigation<any>();
  const tab = useRoute<any>().params?.tab;
  const state = useStore();
  const [view, setView] = useState<'Transactions' | 'Refunds'>(tab ?? 'Transactions');
  const id = state.session?.id;
  const title = (bid: string) => state.trips.find((t) => t.id === state.bookings.find((b) => b.id === bid)?.tripId)?.title ?? '';
  const payments = state.payments.filter((p) => p.customerId === id).sort((a, b) => b.at.localeCompare(a.at));
  const refunds = state.refunds.filter((r) => r.customerId === id);
  return (
    <Screen title="Payments & refunds">
      <ChipRow wrap options={['Transactions', 'Refunds'] as const} value={view} onChange={setView} />
      {view === 'Transactions' ? (
        payments.length ? payments.map((p) => (
          <Card key={p.id} onPress={() => (p.status === 'success' ? nav.navigate('Receipt', { paymentId: p.id }) : nav.navigate('BookingDetails', { bookingId: p.bookingId }))}>
            <Row between><T v="title" style={{ flex: 1 }}>{title(p.bookingId)}</T><Badge status={p.status} /></Row>
            <Row between><T v="small" muted>{p.method} · {formatDate(p.at, true)}</T><T v="price">{money(p.amount)}</T></Row>
          </Card>
        )) : <EmptyState icon="card-outline" title="No transactions" message="Payments you make appear here." />
      ) : refunds.length ? (
        refunds.map((r) => (
          <Card key={r.id} onPress={() => nav.navigate('BookingDetails', { bookingId: r.bookingId })}>
            <Row between><T v="title">{state.bookings.find((b) => b.id === r.bookingId)?.ref}</T><Badge status={r.status} /></Row>
            <T>{title(r.bookingId)}</T>
            <Info label="Amount paid" value={money(state.payments.find((p) => p.bookingId === r.bookingId && p.status === 'success')?.amount ?? 0)} />
            <Info label="Refund amount" value={money(r.amount)} />
            <T v="small" muted>Reason: {r.reason}</T>
          </Card>
        ))
      ) : (
        <EmptyState icon="return-down-back-outline" title="No refund requests" message="Refund requests for cancelled bookings appear here." />
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  thumb: { width: 78, height: 92, borderRadius: radius.md },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary, marginTop: 5 },
  method: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: space.sm },
});
