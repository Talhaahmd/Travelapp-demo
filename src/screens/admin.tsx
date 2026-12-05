import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { ReviewCard } from '../components/reviews';
import { Badge, Button, Card, ChipRow, EmptyState, Field, Grid, Icon, Info, MenuItem, Note, Photo, Row, Screen, Section, Sheet, Stat, statusLabel, T } from '../components/ui';
import { useCards, useUnread } from '../hooks';
import { ledger, totals } from '../store/selectors';
import { useStore } from '../store/useStore';
import { confirm, toast } from '../store/useUI';
import { colors, radius, space } from '../theme';
import { BookingStatus, Settings, Vendor, VendorDocument } from '../types';
import { compactMoney, formatDate, money } from '../utils/format';
import { BookingCard, RefundActions } from './bookings';
import { Bell } from './discover';
import { DemoSwitcher, signOut } from './shared';

const Search = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <View style={{ paddingHorizontal: space.md }}><Field label="Search" icon="search" value={value} onChangeText={onChange} placeholder={placeholder} autoCapitalize="none" /></View>
);

/** Searchable, filterable list shared by the admin index screens. */
function AdminList<I extends { id: string }, F extends string>({ title, tab, data, filters, match, text, placeholder, render, empty, initial }: {
  title: string; tab?: boolean; data: I[]; filters: readonly F[]; match: (i: I, f: F) => boolean; text: (i: I) => string; placeholder: string; render: (i: I) => React.ReactElement; empty: string; initial?: F;
}) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<F>(initial ?? filters[0]);
  const list = data.filter((i) => match(i, filter) && text(i).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Screen tab={tab} scroll={false} title={title} subtitle={`${list.length} shown`} right={tab ? <Bell /> : undefined}>
      <View style={{ gap: space.xs, paddingBottom: space.xs }}>
        <Search value={q} onChange={setQ} placeholder={placeholder} />
        {filters.length > 1 && <ChipRow options={filters} value={filter} onChange={setFilter} />}
      </View>
      <FlatList data={list} keyExtractor={(i) => i.id} contentContainerStyle={{ padding: space.md, gap: space.sm }} renderItem={({ item }) => render(item)} keyboardDismissMode="on-drag" ListEmptyComponent={<EmptyState icon="search-outline" title={empty} message="Adjust the search or filter." />} />
    </Screen>
  );
}

export function AdminDashboardScreen() {
  const nav = useNavigation<any>();
  const s = useStore();
  const rows = ledger(s);
  const t = totals(rows);
  const earned = s.commissions.reduce((n, c) => n + c.amount, 0);
  const pendingVendors = s.vendors.filter((v) => v.status === 'pending');
  const openRefunds = s.refunds.filter((r) => ['pending', 'approved', 'processing'].includes(r.status)).length;
  const openReports = s.reports.filter((r) => r.status === 'open').length + s.complaints.filter((c) => c.status !== 'resolved').length;
  const statuses: BookingStatus[] = ['pending', 'approved', 'awaiting_payment', 'confirmed', 'cancelled', 'rejected', 'refund_requested', 'refunded'];
  const counts = statuses.map((st) => ({ st, n: s.bookings.filter((b) => b.status === st).length }));
  const max = Math.max(1, ...counts.map((c) => c.n));

  return (
    <Screen tab title="Admin" subtitle="Marketplace overview" right={<Bell />}>
      <Card style={{ backgroundColor: colors.primary, borderColor: colors.primary, gap: 4 }} onPress={() => nav.navigate('AdminTransactions')}>
        <T v="label" color="rgba(255,255,255,0.7)">Total platform revenue (net of refunds)</T>
        <T v="hero" color="#fff">{money(t.commission)}</T>
        <T v="small" color="rgba(255,255,255,0.7)">{money(t.gross)} net booking value</T>
      </Card>
      <Grid>
        <Stat icon="people-outline" label="Registered customers" value={s.customers.length} onPress={() => nav.navigate('AdminCustomers')} />
        <Stat icon="business-outline" label="Registered vendors" value={s.vendors.length} onPress={() => nav.navigate('Vendors')} />
        <Stat icon="hourglass-outline" label="Pending applications" value={pendingVendors.length} onPress={() => nav.navigate('Vendors')} />
        <Stat icon="shield-checkmark-outline" label="Approved vendors" value={s.vendors.filter((v) => v.status === 'approved').length} onPress={() => nav.navigate('Vendors')} />
        <Stat icon="map-outline" label="Total trip listings" value={s.trips.length} onPress={() => nav.navigate('Trips')} />
        <Stat icon="flash-outline" label="Active trips" value={s.trips.filter((x) => x.status === 'published' && s.vendors.find((v) => v.id === x.vendorId)?.status === 'approved').length} onPress={() => nav.navigate('Trips')} />
        <Stat icon="ticket-outline" label="Total bookings" value={s.bookings.length} onPress={() => nav.navigate('Bookings')} />
        <Stat icon="checkmark-circle-outline" label="Confirmed bookings" value={s.bookings.filter((b) => b.status === 'confirmed').length} onPress={() => nav.navigate('Bookings')} />
        <Stat icon="pie-chart-outline" label="Total commission earned" value={compactMoney(earned)} onPress={() => nav.navigate('AdminSettings')} />
        <Stat icon="return-down-back-outline" label="Open refunds" value={openRefunds} onPress={() => nav.navigate('AdminRefunds')} />
      </Grid>
      {openReports > 0 && <Button variant="secondary" icon="flag-outline" label={`${openReports} reports and complaints need attention`} onPress={() => nav.navigate('AdminReports')} />}
      <Section title="Bookings by status">
        <Card>
          {counts.map(({ st, n }) => (
            <Row key={st} gap={space.xs}>
              <T v="small" style={{ width: 118 }}>{statusLabel(st)}</T>
              <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.chip }}><View style={{ height: 8, borderRadius: 4, width: `${(n / max) * 100}%`, backgroundColor: colors.primary }} /></View>
              <T v="label" style={{ width: 22, textAlign: 'right' }}>{n}</T>
            </Row>
          ))}
        </Card>
      </Section>
      <Section title="Applications awaiting review">
        {pendingVendors.length ? pendingVendors.map((v) => <VendorRow key={v.id} vendor={v} />) : <Note icon="checkmark-done-outline" tone={colors.success}>No applications waiting.</Note>}
      </Section>
    </Screen>
  );
}

function VendorRow({ vendor: v }: { vendor: Vendor }) {
  const nav = useNavigation<any>();
  return (
    <Card onPress={() => nav.navigate('AdminVendor', { vendorId: v.id })}>
      <Row between><T v="title" style={{ flex: 1 }}>{v.business}</T><Badge status={v.status} /></Row>
      <T v="small" muted>{v.owner} · applied {formatDate(v.appliedAt, true)} · {v.documents.length} document(s)</T>
    </Card>
  );
}

const V_FILTERS = ['All', 'Applications', 'Approved', 'Rejected', 'Suspended'] as const;
export function AdminVendorsScreen() {
  const vendors = useStore((s) => s.vendors);
  return (
    <AdminList tab title="Vendors" data={vendors} filters={V_FILTERS} placeholder="Business, owner or email" empty="No vendors found"
      match={(v, f) => f === 'All' || v.status === (f === 'Applications' ? 'pending' : f.toLowerCase())}
      text={(v) => `${v.business} ${v.owner} ${v.email}`} render={(v) => <VendorRow vendor={v} />} />
  );
}

export function AdminVendorScreen() {
  const nav = useNavigation<any>();
  const { vendorId } = useRoute<any>().params;
  const v = useStore((s) => s.vendors.find((x) => x.id === vendorId));
  const trips = useStore((s) => s.trips);
  const bookings = useStore((s) => s.bookings);
  const settings = useStore((s) => s.settings);
  const [doc, setDoc] = useState<VendorDocument | null>(null);
  const [rate, setRate] = useState(String(v?.commissionRate ?? settings.commissionRate));
  if (!v) return <Screen title="Vendor"><EmptyState icon="business-outline" title="Not found" message="" /></Screen>;
  const set = useStore.getState().setVendorStatus;
  const approve = (label: string) => confirm({ title: `${label} ${v.business}?`, confirmLabel: label, onConfirm: () => { set(v.id, 'approved'); toast(`Vendor ${label === 'Approve' ? 'approved' : 'reactivated'}`); } });
  const deny = (status: 'rejected' | 'suspended') => confirm({
    title: status === 'rejected' ? 'Reject application?' : 'Suspend vendor?',
    message: status === 'suspended' ? 'Their listings are hidden from customers while suspended.' : undefined,
    confirmLabel: status === 'rejected' ? 'Reject' : 'Suspend', destructive: true, input: { placeholder: 'Reason shown to the vendor', required: true },
    onConfirm: (r) => { set(v.id, status, r); toast(`Vendor ${status}`); },
  });
  return (
    <Screen title="Vendor details" footer={
      v.status === 'pending' ? (
        <Row gap={space.xs}><Button label="Reject" variant="danger" onPress={() => deny('rejected')} style={{ flex: 1 }} /><Button label="Approve" variant="success" onPress={() => approve('Approve')} style={{ flex: 1 }} /></Row>
      ) : v.status === 'approved' ? (
        <Button label="Suspend vendor" variant="danger" onPress={() => deny('suspended')} />
      ) : v.status === 'suspended' ? (
        <Button label="Reactivate vendor" variant="success" onPress={() => approve('Reactivate')} />
      ) : (
        <Button label="Approve anyway" variant="secondary" onPress={() => approve('Approve')} />
      )
    }>
      <Row between><T v="h1" style={{ flex: 1 }}>{v.business}</T><Badge status={v.status} /></Row>
      {!!v.statusReason && <Note icon="alert-circle" tone={colors.error}>{v.statusReason}</Note>}
      <Card>
        <Info label="Representative" value={v.owner} />
        <Info label="Email" value={v.email} />
        <Info label="Phone" value={v.phone} />
        <Info label="Address" value={v.address} />
        <Info label="Applied" value={formatDate(v.appliedAt, true)} />
        <T muted>{v.description}</T>
      </Card>
      <Section title="Verification documents">
        {v.documents.map((d) => (
          <Card key={d.id} onPress={() => setDoc(d)}>
            <Row gap={space.sm}><Icon name="document-text-outline" size={20} color={colors.text} /><View style={{ flex: 1 }}><T v="title">{d.type}</T><T v="small" muted>{d.fileName}</T></View><Icon name="eye-outline" size={18} color={colors.textMuted} /></Row>
          </Card>
        ))}
      </Section>
      <Grid>
        <Stat icon="map-outline" label="Trips" value={trips.filter((t) => t.vendorId === v.id).length} />
        <Stat icon="ticket-outline" label="Bookings" value={bookings.filter((b) => b.vendorId === v.id).length} />
      </Grid>
      <Section title="Commission">
        {settings.commissionMode === 'vendor' ? (
          <Row gap={space.xs} style={{ alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}><Field label="Vendor rate (%)" keyboardType="decimal-pad" value={rate} onChangeText={setRate} /></View>
            <Button label="Save" onPress={() => { const n = Number(rate); if (!(n >= 0 && n <= 100) || rate === '') return toast('Enter a rate from 0 to 100', 'error'); useStore.getState().setVendorRate(v.id, n); toast('Commission updated'); }} />
          </Row>
        ) : (
          <Note>Global rate of {settings.commissionRate}% applies. Switch to per-vendor rates in Commission settings.</Note>
        )}
      </Section>
      <Button variant="secondary" label="View public profile and trips" onPress={() => nav.navigate('VendorPublic', { vendorId: v.id })} />
      <Sheet visible={!!doc} onClose={() => setDoc(null)} title={doc?.type ?? ''}>
        <View style={{ height: 220, borderRadius: radius.md, backgroundColor: colors.bgAlt, alignItems: 'center', justifyContent: 'center', gap: space.xs }}>
          <Icon name="document-text-outline" size={48} color={colors.textMuted} />
          <T v="title">{doc?.fileName}</T>
          <T v="small" muted>Uploaded {doc && formatDate(doc.uploadedAt, true)}</T>
        </View>
        <Note>Mock document preview. No real verification is performed.</Note>
      </Sheet>
    </Screen>
  );
}

const T_FILTERS = ['All', 'Published', 'Reported', 'Cancelled', 'Removed', 'Gilgit-Baltistan', 'Azad Kashmir'] as const;
export function AdminTripsScreen() {
  const nav = useNavigation<any>();
  const cards = useCards();
  const reports = useStore((s) => s.reports);
  const data = useMemo(() => cards.map((c) => ({ ...c, id: c.trip.id, reported: reports.filter((r) => r.tripId === c.trip.id && r.status === 'open').length })), [cards, reports]);
  return (
    <AdminList tab title="Trips" data={data} filters={T_FILTERS} placeholder="Trip, destination or vendor" empty="No trips found"
      match={(c, f) => f === 'All' || (f === 'Reported' ? c.reported > 0 : f === 'Gilgit-Baltistan' || f === 'Azad Kashmir' ? c.trip.region === f : c.trip.status === f.toLowerCase())}
      text={(c) => `${c.trip.title} ${c.trip.destination} ${c.vendorName} ${c.trip.category}`}
      render={(c) => (
        <Card onPress={() => nav.navigate('TripDetails', { tripId: c.trip.id })}>
          <Row gap={space.sm}>
            <Photo uri={c.trip.images[0]} style={{ width: 64, height: 64, borderRadius: radius.md }} />
            <View style={{ flex: 1, gap: 3 }}>
              <T v="title" numberOfLines={1}>{c.trip.title}</T>
              <T v="small" muted numberOfLines={1}>{c.vendorName} · {money(c.fromPrice)}</T>
              <Row gap={6}><Badge status={c.trip.status} />{c.reported > 0 && <Badge status="open" label={`${c.reported} report(s)`} />}</Row>
            </View>
          </Row>
        </Card>
      )} />
  );
}

const B_FILTERS = ['All', 'Pending', 'Approved', 'Awaiting payment', 'Confirmed', 'Rejected', 'Cancelled', 'Refund requested', 'Refunded'] as const;
export function AdminBookingsScreen() {
  const bookings = useStore((s) => s.bookings);
  const data = useMemo(() => [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [bookings]);
  return (
    <AdminList tab title="Bookings" data={data} filters={B_FILTERS} placeholder="Booking reference, e.g. TK-24101" empty="No bookings found"
      match={(b, f) => f === 'All' || statusLabel(b.status) === f}
      text={(b) => `${b.ref} ${b.contactName}`} render={(b) => <BookingCard booking={b} who="customer" />} />
  );
}

export function AdminMoreScreen() {
  const nav = useNavigation<any>();
  const s = useStore();
  const unread = useUnread();
  return (
    <Screen tab title="More" right={<Bell />}>
      <Card><T v="h2">{s.admins.find((a) => a.id === s.session?.id)?.name}</T><T v="small" muted>{s.admins.find((a) => a.id === s.session?.id)?.role}</T></Card>
      <View>
        <MenuItem icon="people-outline" label="Customers" value={s.customers.length} onPress={() => nav.navigate('AdminCustomers')} />
        <MenuItem icon="swap-horizontal-outline" label="Transactions" value={s.payments.length} onPress={() => nav.navigate('AdminTransactions')} />
        <MenuItem icon="return-down-back-outline" label="Refunds" value={s.refunds.filter((r) => r.status === 'pending').length} onPress={() => nav.navigate('AdminRefunds')} />
        <MenuItem icon="settings-outline" label="Settings and commission" onPress={() => nav.navigate('AdminSettings')} />
        <MenuItem icon="star-outline" label="Review moderation" value={s.reviews.length} onPress={() => nav.navigate('AdminReviews')} />
        <MenuItem icon="flag-outline" label="Reports and complaints" value={s.reports.filter((r) => r.status === 'open').length + s.complaints.filter((c) => c.status !== 'resolved').length} onPress={() => nav.navigate('AdminReports')} />
        <MenuItem icon="notifications-outline" label="Notifications" value={unread} onPress={() => nav.navigate('Notifications')} />
        <MenuItem icon="log-out-outline" label="Sign out" danger onPress={signOut} />
      </View>
      <DemoSwitcher />
    </Screen>
  );
}

export function AdminCustomersScreen() {
  const nav = useNavigation<any>();
  const customers = useStore((s) => s.customers);
  return (
    <AdminList title="Customers" data={customers} filters={['All', 'Active', 'Suspended'] as const} placeholder="Name, email or phone" empty="No customers found"
      match={(c, f) => f === 'All' || c.status === f.toLowerCase()} text={(c) => `${c.name} ${c.email} ${c.phone}`}
      render={(c) => (
        <Card onPress={() => nav.navigate('AdminCustomer', { customerId: c.id })}>
          <Row between><T v="title">{c.name}</T><Badge status={c.status} /></Row>
          <T v="small" muted>{c.email} · joined {formatDate(c.joinedAt, true)}</T>
        </Card>
      )} />
  );
}

export function AdminCustomerScreen() {
  const { customerId } = useRoute<any>().params;
  const c = useStore((s) => s.customers.find((x) => x.id === customerId));
  const bookings = useStore((s) => s.bookings);
  if (!c) return <Screen title="Customer"><EmptyState icon="person-outline" title="Not found" message="" /></Screen>;
  const list = bookings.filter((b) => b.customerId === c.id);
  const suspended = c.status === 'suspended';
  return (
    <Screen title="Customer details" footer={<Button variant={suspended ? 'success' : 'danger'} label={suspended ? 'Reactivate account' : 'Suspend account'} onPress={() => confirm({ title: `${suspended ? 'Reactivate' : 'Suspend'} ${c.name}?`, message: suspended ? undefined : 'They will not be able to sign in.', destructive: !suspended, onConfirm: () => { useStore.getState().setCustomerStatus(c.id, suspended ? 'active' : 'suspended'); toast('Account updated'); } })} />}>
      <Row between><T v="h1" style={{ flex: 1 }}>{c.name}</T><Badge status={c.status} /></Row>
      <Card>
        <Info label="Email" value={c.email} />
        <Info label="Phone" value={c.phone || '—'} />
        <Info label="Location" value={[c.city, c.country].filter(Boolean).join(', ')} />
        <Info label="Sign-in method" value={statusLabel(c.provider)} />
        <Info label="Joined" value={formatDate(c.joinedAt, true)} />
      </Card>
      <Section title={`Booking history (${list.length})`}>
        {list.length ? list.map((b) => <BookingCard key={b.id} booking={b} who="vendor" />) : <Note>No bookings yet.</Note>}
      </Section>
    </Screen>
  );
}

export function AdminTransactionsScreen() {
  const nav = useNavigation<any>();
  const s = useStore();
  const t = totals(ledger(s));
  const data = useMemo(() => [...s.payments].sort((a, b) => b.at.localeCompare(a.at)), [s.payments]);
  const ref = (id: string) => s.bookings.find((b) => b.id === id)?.ref ?? '';
  const vendor = (id: string) => s.vendors.find((v) => v.id === id)?.business ?? '';
  return (
    <AdminList title="Transactions" data={data} filters={['All', 'Success', 'Failed'] as const} placeholder={`Reference or vendor · revenue ${compactMoney(t.commission)}`} empty="No transactions"
      match={(p, f) => f === 'All' || p.status === f.toLowerCase()} text={(p) => `${ref(p.bookingId)} ${vendor(p.vendorId)} ${p.receiptNo}`}
      render={(p) => {
        const c = s.commissions.find((x) => x.bookingId === p.bookingId);
        return (
          <Card onPress={() => nav.navigate('BookingDetails', { bookingId: p.bookingId })}>
            <Row between><T v="price">{money(p.amount)}</T><Badge status={p.status} /></Row>
            <T v="small" muted>{ref(p.bookingId)} · {vendor(p.vendorId)} · {formatDate(p.at, true)}</T>
            <T v="small" muted>{p.method}</T>
            {p.status === 'success' && c && (
              <>
                <Info label={`Commission ${c.rate}%`} value={money(c.amount)} />
                <Info label="Vendor earnings" value={money(c.vendorEarnings)} />
                <Row between>
                  <Badge status={c.payoutStatus} label={`Payout ${c.payoutStatus}`} />
                  {c.payoutStatus !== 'paid' && <Button small variant="secondary" label={c.payoutStatus === 'pending' ? 'Start payout' : 'Mark paid'} onPress={() => { s.setPayoutStatus(c.id, c.payoutStatus === 'pending' ? 'processing' : 'paid'); toast('Payout updated'); }} />}
                </Row>
              </>
            )}
          </Card>
        );
      }} />
  );
}

export function AdminRefundsScreen() {
  const nav = useNavigation<any>();
  const s = useStore();
  return (
    <AdminList title="Refunds" data={s.refunds} filters={['All', 'Pending', 'Approved', 'Processing', 'Refunded', 'Rejected'] as const} placeholder="Booking reference" empty="No refund requests"
      match={(r, f) => f === 'All' || r.status === f.toLowerCase()} text={(r) => `${s.bookings.find((b) => b.id === r.bookingId)?.ref} ${s.customers.find((c) => c.id === r.customerId)?.name}`}
      render={(r) => {
        const b = s.bookings.find((x) => x.id === r.bookingId)!;
        return (
          <Card>
            <Row between><T v="title">{b.ref} · {s.customers.find((c) => c.id === r.customerId)?.name}</T><Badge status={r.status} /></Row>
            <T v="small" muted>{s.trips.find((t) => t.id === b.tripId)?.title} · requested {formatDate(r.requestedAt, true)}</T>
            <Info label="Amount paid" value={money(s.payments.find((p) => p.bookingId === b.id && p.status === 'success')?.amount ?? 0)} />
            <Info label="Refund amount" value={money(r.amount)} bold />
            <T>“{r.reason}”</T>
            <Button small variant="secondary" label="View booking details" onPress={() => nav.navigate('BookingDetails', { bookingId: b.id })} />
            <RefundActions refundId={r.id} />
          </Card>
        );
      }} />
  );
}

type NumKey = { [K in keyof Settings]: Settings[K] extends number ? K : never }[keyof Settings];
const NUMBERS: { k: NumKey; label: string; id: string; max: number }[] = [
  { k: 'commissionRate', label: 'Global commission rate (%)', id: 'D-04', max: 100 },
  { k: 'vendorResponseHours', label: 'Vendor response time (hours)', id: 'D-01', max: 720 },
  { k: 'paymentDeadlineHours', label: 'Payment deadline after approval (hours)', id: 'D-03', max: 720 },
  { k: 'payoutDays', label: 'Vendor payout timing (days after trip)', id: 'D-06', max: 120 },
  { k: 'fullRefundDays', label: 'Full refund if cancelled this many days before', id: 'D-07', max: 365 },
  { k: 'partialRefundDays', label: 'Partial refund if cancelled this many days before', id: 'D-07', max: 365 },
  { k: 'partialRefundPercent', label: 'Partial refund (%)', id: 'D-07', max: 100 },
];

export function AdminSettingsScreen() {
  const nav = useNavigation<any>();
  const s = useStore();
  const settings = s.settings;
  const [draft, setDraft] = useState(() => Object.fromEntries(NUMBERS.map((n) => [n.k, String(settings[n.k])])) as Record<NumKey, string>);
  const [errors, setErrors] = useState<Partial<Record<NumKey, string>>>({});
  const rows = ledger(s);
  const save = () => {
    const e: Partial<Record<NumKey, string>> = {};
    NUMBERS.forEach((n) => { const v = Number(draft[n.k]); if (draft[n.k].trim() === '' || !(v >= 0 && v <= n.max)) e[n.k] = `Enter a number from 0 to ${n.max}.`; });
    if (!e.partialRefundDays && Number(draft.partialRefundDays) > Number(draft.fullRefundDays)) e.partialRefundDays = 'Must not exceed the full refund window.';
    setErrors(e);
    if (Object.keys(e).length) return toast('Please fix the highlighted values', 'error');
    s.updateSettings(Object.fromEntries(NUMBERS.map((n) => [n.k, Number(draft[n.k])])) as Partial<Settings>);
    toast('Settings saved');
  };
  const toggle = (label: string, id: string, value: string, options: string[], onChange: (v: string) => void) => (
    <View style={{ gap: space.xs }}>
      <T v="label">{label} · {id}</T>
      <ChipRow wrap options={options} value={value} onChange={onChange} />
    </View>
  );
  return (
    <Screen title="Settings" subtitle="Commission and pending decisions" footer={<Button label="Save settings" onPress={save} />}>
      <Section title="Commission">
        {toggle('Commission model', 'D-05', settings.commissionMode === 'global' ? 'Fixed for all' : 'Vendor specific', ['Fixed for all', 'Vendor specific'], (v) => s.updateSettings({ commissionMode: v === 'Fixed for all' ? 'global' : 'vendor' }))}
        <T v="small" muted>Rate changes apply to future payments only.</T>
        {settings.commissionMode === 'vendor' && s.vendors.filter((v) => v.status === 'approved').map((v) => (
          <Card key={v.id} onPress={() => nav.navigate('AdminVendor', { vendorId: v.id })}><Info label={v.business} value={`${v.commissionRate ?? settings.commissionRate}%`} /></Card>
        ))}
      </Section>
      {NUMBERS.map((n) => <Field key={n.k} label={`${n.label} · ${n.id}`} keyboardType="decimal-pad" value={draft[n.k]} onChangeText={(v) => setDraft((d) => ({ ...d, [n.k]: v }))} error={errors[n.k]} />)}
      {toggle('Reserve seats', 'D-02', settings.holdSeatsOn === 'payment' ? 'On payment' : 'On approval', ['On payment', 'On approval'], (v) => s.updateSettings({ holdSeatsOn: v === 'On payment' ? 'payment' : 'approval' }))}
      {toggle('Reviews allowed from', 'D-08', settings.reviewsRequireCompleted ? 'Completed bookings' : 'Any customer', ['Completed bookings', 'Any customer'], (v) => s.updateSettings({ reviewsRequireCompleted: v === 'Completed bookings' }))}
      {toggle('Editing booked trips', 'D-09', settings.allowEditingBookedTrips ? 'Allowed' : 'Blocked', ['Allowed', 'Blocked'], (v) => s.updateSettings({ allowEditingBookedTrips: v === 'Allowed' }))}
      <Note>D-10 admin interface: included in the mobile app. D-11 persistence: data is saved on this device and survives restarts.</Note>
      <Section title="Commission per booking">
        {rows.map((r) => (
          <Card key={r.id} onPress={() => nav.navigate('BookingDetails', { bookingId: r.bookingId })}>
            <Info label={`${r.booking?.ref} · ${r.rate}%`} value={money(r.commission)} />
          </Card>
        ))}
        <Card><Info label="Total platform commission" value={money(totals(rows).commission)} bold /></Card>
      </Section>
      <Button variant="danger" label="Reset demo data" onPress={() => confirm({ title: 'Reset all demo data?', message: 'Every change made in this prototype is discarded and you are signed out.', confirmLabel: 'Reset', destructive: true, onConfirm: () => { s.resetDemo(); nav.reset({ index: 0, routes: [{ name: 'Main' }] }); toast('Demo data reset'); } })} />
    </Screen>
  );
}

export function AdminReviewsScreen() {
  const reviews = useStore((s) => s.reviews);
  const trips = useStore((s) => s.trips);
  const act = useStore.getState;
  return (
    <AdminList title="Review moderation" data={reviews} filters={['All', 'Visible', 'Hidden', 'Low rated'] as const} placeholder="Customer, title or text" empty="No reviews"
      match={(r, f) => f === 'All' || (f === 'Low rated' ? r.rating <= 2 : r.status === f.toLowerCase())} text={(r) => `${r.customerName} ${r.title} ${r.text}`}
      render={(r) => (
        <ReviewCard review={r} tripTitle={trips.find((t) => t.id === r.tripId)?.title}>
          <Row gap={space.xs}>
            <Badge status={r.status} />
            <View style={{ flex: 1 }} />
            <Button small variant="secondary" label={r.status === 'visible' ? 'Hide' : 'Restore'} onPress={() => { act().setReviewStatus(r.id, r.status === 'visible' ? 'hidden' : 'visible'); toast('Review updated'); }} />
            <Button small variant="danger" label="Delete" onPress={() => confirm({ title: 'Delete this review?', message: 'This cannot be undone. Hide it instead to keep a record.', confirmLabel: 'Delete', destructive: true, onConfirm: () => { act().deleteReview(r.id); toast('Review deleted'); } })} />
          </Row>
        </ReviewCard>
      )} />
  );
}

export function AdminReportsScreen() {
  const nav = useNavigation<any>();
  const s = useStore();
  const [view, setView] = useState<'Reported listings' | 'Complaints'>('Reported listings');
  const name = (id: string) => s.customers.find((c) => c.id === id)?.name ?? '';
  return (
    <Screen title="Reports and complaints">
      <ChipRow wrap options={['Reported listings', 'Complaints'] as const} value={view} onChange={setView} />
      {view === 'Reported listings' ? (
        s.reports.length ? s.reports.map((r) => (
          <Card key={r.id}>
            <Row between><T v="title" style={{ flex: 1 }}>{s.trips.find((t) => t.id === r.tripId)?.title}</T><Badge status={r.status} /></Row>
            <T v="small" muted>{name(r.customerId)} · {formatDate(r.at, true)}</T>
            <T>{r.reason}</T>
            <Button small variant="secondary" label="View listing" onPress={() => nav.navigate('TripDetails', { tripId: r.tripId })} />
            {r.status === 'open' && (
              <Row gap={space.xs}>
                <Button small variant="secondary" label="Dismiss" onPress={() => { s.dismissReport(r.id); toast('Report dismissed'); }} style={{ flex: 1 }} />
                <Button small variant="danger" label="Remove listing" style={{ flex: 1 }} onPress={() => confirm({ title: 'Remove this listing?', message: 'Upcoming bookings are cancelled with refund eligibility.', confirmLabel: 'Remove', destructive: true, input: { placeholder: 'Reason for removal', required: true }, onConfirm: (t) => { s.removeTrip(r.tripId, t); toast('Listing removed'); } })} />
              </Row>
            )}
          </Card>
        )) : <EmptyState icon="flag-outline" title="No reports" message="Listings reported by customers appear here." />
      ) : s.complaints.length ? (
        s.complaints.map((c) => (
          <Card key={c.id}>
            <Row between><T v="title" style={{ flex: 1 }}>{c.subject}</T><Badge status={c.status} /></Row>
            <T v="small" muted>{name(c.customerId)} vs {s.vendors.find((v) => v.id === c.vendorId)?.business} · {formatDate(c.at, true)}</T>
            <T>{c.text}</T>
            {!!c.resolution && <Note icon="checkmark-circle-outline" tone={colors.success}>{c.resolution}</Note>}
            {!!c.bookingId && <Button small variant="secondary" label="View booking" onPress={() => nav.navigate('BookingDetails', { bookingId: c.bookingId })} />}
            {c.status !== 'resolved' && (
              <Row gap={space.xs}>
                {c.status === 'open' && <Button small variant="secondary" label="Start review" onPress={() => { s.updateComplaint(c.id, 'in_review'); toast('Marked in review'); }} style={{ flex: 1 }} />}
                <Button small label="Resolve" style={{ flex: 1 }} onPress={() => confirm({ title: 'Resolve complaint', input: { placeholder: 'Resolution shared with the customer', required: true }, confirmLabel: 'Resolve', onConfirm: (t) => { s.updateComplaint(c.id, 'resolved', t); toast('Complaint resolved'); } })} />
              </Row>
            )}
          </Card>
        ))
      ) : (
        <EmptyState icon="chatbox-outline" title="No complaints" message="Customer complaints appear here." />
      )}
    </Screen>
  );
}
