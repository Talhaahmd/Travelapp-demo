import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DateField, toDay } from '../components/pickers';
import { GridCard, HeroCard } from '../components/TripCard';
import { Button, Chip, ChipRow, EmptyState, Field, Header, Icon, IconButton, Photo, Row, Screen, Section, Sheet, T } from '../components/ui';
import { destinationPhoto, photos } from '../data/images';
import { useMarketplace, useUnread } from '../hooks';
import { TripCardData } from '../store/selectors';
import { applyFilters, countFilters, emptyFilters, Filters, SORTS, useFilters } from '../store/useFilters';
import { useStore } from '../store/useStore';
import { APP_MAX_WIDTH, colors, font, radius, space } from '../theme';
import { CATEGORIES, DEPARTURE_CITIES, DESTINATIONS } from '../types';

const MAX_W = Platform.OS === 'web' ? APP_MAX_WIDTH : 760;
export const useContentWidth = () => Math.min(useWindowDimensions().width, MAX_W);

function useExplore() {
  const nav = useNavigation<any>();
  return (patch: Partial<Filters> = {}) => {
    useFilters.getState().replace({ ...emptyFilters, ...patch });
    nav.navigate('Main', { screen: 'Explore' });
  };
}

export function Bell() {
  const nav = useNavigation<any>();
  const unread = useUnread();
  const signedIn = useStore((s) => !!s.session);
  return <IconButton icon="notifications-outline" label="Notifications" badge={unread} onPress={() => nav.navigate(signedIn ? 'Notifications' : 'Login')} />;
}

function Rail({ items, width, height }: { items: TripCardData[]; width: number; height?: number }) {
  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={(c) => c.trip.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.md }}
      snapToInterval={width + space.sm}
      decelerationRate="fast"
      initialNumToRender={2}
      renderItem={({ item }) => <HeroCard data={item} width={width} height={height} />}
    />
  );
}

export function HomeScreen() {
  const nav = useNavigation<any>();
  const explore = useExplore();
  const width = useContentWidth();
  const cards = useMarketplace();
  const user = useStore((s) => s.customers.find((c) => c.id === s.session?.id));
  const favourites = useStore((s) => s.favourites);

  const { featured, popular, recent, recommended, destinations } = useMemo(() => {
    const liked = new Set(cards.filter((c) => favourites.some((f) => f.customerId === user?.id && f.tripId === c.trip.id)).map((c) => c.trip.category));
    const score = (c: TripCardData) => c.rating + (liked.has(c.trip.category) ? 3 : 0) + (c.availability === 'Sold out' ? -5 : 0);
    const counts = new Map<string, number>();
    cards.forEach((c) => counts.set(c.trip.destination, (counts.get(c.trip.destination) ?? 0) + 1));
    return {
      featured: cards.filter((c) => c.trip.featured),
      popular: [...cards].sort((a, b) => b.trip.popularity - a.trip.popularity).slice(0, 5),
      recent: [...cards].sort((a, b) => b.trip.createdAt.localeCompare(a.trip.createdAt)).slice(0, 4),
      recommended: [...cards].sort((a, b) => score(b) - score(a)).slice(0, 4),
      destinations: DESTINATIONS.map((name) => ({ name, count: counts.get(name) ?? 0 })).sort((a, b) => b.count - a.count),
    };
  }, [cards, favourites, user?.id]);

  const pairs = (list: TripCardData[]) => (
    <View style={s.grid}>
      {list.map((c) => (
        <View key={c.trip.id} style={{ width: (width - space.md * 2 - space.sm) / 2 }}><GridCard data={c} /></View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Row between style={{ paddingHorizontal: space.md, height: 56 }}>
        <Row gap={space.xs}>
          <View style={s.logo}><Icon name="paper-plane" size={15} color={colors.coral} /></View>
          <T v="h2">TripKaro</T>
        </Row>
        <Row gap={2}>
          <IconButton icon="heart-outline" label="Favourites" onPress={() => nav.navigate('Main', { screen: 'Favourites' })} />
          <IconButton icon="ticket-outline" label="My bookings" onPress={() => nav.navigate('Main', { screen: 'Bookings' })} />
          <Bell />
          <Pressable accessibilityRole="button" accessibilityLabel="Profile" onPress={() => nav.navigate('Main', { screen: 'Profile' })} style={s.avatar}>
            {user ? <T v="title" color="#fff">{user.name[0]}</T> : <Icon name="person" size={16} color="#fff" />}
          </Pressable>
        </Row>
      </Row>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: space.xl, paddingBottom: space.xxl, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}>
        <View style={{ paddingHorizontal: space.md, gap: space.sm }}>
          <T v="hero">{user ? `Salam, ${user.name.split(' ')[0]}.\nWhere to next?` : 'Discover Gilgit\nand Kashmir.'}</T>
          <Pressable accessibilityRole="search" onPress={() => explore()} style={s.search}>
            <Icon name="search" size={18} color={colors.text} />
            <T muted style={{ flex: 1 }}>Search destinations, trips, agencies</T>
            <View style={s.searchGo}><Icon name="options-outline" size={17} color="#fff" /></View>
          </Pressable>
        </View>

        <Section title="Destinations" bleed>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.md }}>
            {destinations.map((d) => (
              <Pressable key={d.name} accessibilityRole="button" onPress={() => explore({ destination: d.name })} style={{ alignItems: 'center', gap: 6, width: 76 }}>
                <Photo uri={destinationPhoto[d.name] ?? photos.peaks} style={s.circle} />
                <T v="label" numberOfLines={1}>{d.name.replace(/ (Valley|Plains|Pass|Lake)$/, '')}</T>
              </Pressable>
            ))}
          </ScrollView>
        </Section>

        <ChipRow options={CATEGORIES} onChange={(category) => explore({ category })} />

        <Section title="Featured trips" action="See all" onAction={() => explore()} bleed>
          <Rail items={featured} width={Math.min(width * 0.76, 340)} height={360} />
        </Section>

        <Section title="Popular destinations" bleed>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.md }}>
            {popular.map((c) => (
              <Pressable key={c.trip.id} accessibilityRole="button" accessibilityLabel={c.trip.destination} onPress={() => explore({ destination: c.trip.destination })} style={s.popular}>
                <Photo uri={c.trip.images[1] ?? c.trip.images[0]} style={StyleSheet.absoluteFill} />
                <LinearGradient colors={['transparent', 'rgba(0,0,0,0.7)']} style={s.popularShade}>
                  <T v="h2" color="#fff" numberOfLines={1}>{c.trip.destination}</T>
                  <T v="small" color="#fff">{c.trip.region}</T>
                </LinearGradient>
              </Pressable>
            ))}
          </ScrollView>
        </Section>

        <Section title="Recommended for you" action="See all" onAction={() => explore()} bleed>{pairs(recommended)}</Section>
        <Section title="Recently added" action="See all" onAction={() => { explore(); useFilters.getState().setSort('Recently Added'); }} bleed>{pairs(recent)}</Section>
      </ScrollView>
    </SafeAreaView>
  );
}

const DURATIONS: Filters['duration'][] = ['Any', '1 day', '2–3 days', '4–5 days', '6+ days'];

function FilterSheet({ onClose }: { onClose: () => void }) {
  const cards = useMarketplace();
  const [draft, setDraft] = useState(useFilters.getState().filters);
  const set = (patch: Partial<Filters>) => setDraft((d) => ({ ...d, ...patch }));
  const toggle = (k: 'destination' | 'departureCity' | 'category' | 'packageType' | 'vendor') => (v: string) => set({ [k]: draft[k] === v ? '' : v } as Partial<Filters>);
  const packageTypes = useMemo(() => Array.from(new Set(cards.flatMap((c) => c.packageNames))), [cards]);
  const vendors = useMemo(() => Array.from(new Set(cards.map((c) => c.vendorName))), [cards]);
  const [vendorQuery, setVendorQuery] = useState('');
  const count = useMemo(() => applyFilters(cards, draft).length, [cards, draft]);
  const priceError = draft.minPrice && draft.maxPrice && Number(draft.minPrice) > Number(draft.maxPrice) ? 'Minimum is above maximum.' : undefined;

  const group = (label: string, children: React.ReactNode) => (
    <View style={{ gap: space.xs }}>
      <T v="title">{label}</T>
      {children}
    </View>
  );

  return (
    <Sheet
      visible
      onClose={onClose}
      title="Filters"
      footer={
        <Row gap={space.xs}>
          <Button label="Clear all" variant="secondary" onPress={() => setDraft({ ...emptyFilters, query: draft.query })} style={{ flex: 1 }} />
          <Button label={`Show ${count} trip${count === 1 ? '' : 's'}`} disabled={!!priceError} onPress={() => { useFilters.getState().replace(draft); onClose(); }} style={{ flex: 1.6 }} />
        </Row>
      }>
      {group('Destination', <ChipRow wrap options={DESTINATIONS} value={draft.destination} onChange={toggle('destination')} />)}
      {group('Departure city', <ChipRow wrap options={DEPARTURE_CITIES} value={draft.departureCity} onChange={toggle('departureCity')} />)}
      <Row gap={space.xs} style={{ alignItems: 'flex-start' }}>
        <DateField label="Depart from" clearable value={draft.from} onChange={(from) => set({ from })} />
        <DateField label="Return by" clearable value={draft.to} min={draft.from} onChange={(to) => set({ to })} />
      </Row>
      {group('Duration', <ChipRow wrap options={DURATIONS} value={draft.duration} onChange={(duration) => set({ duration })} />)}
      <Row gap={space.xs} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}><Field label="Min price (PKR)" keyboardType="number-pad" value={draft.minPrice} onChangeText={(v) => set({ minPrice: v.replace(/\D/g, '') })} placeholder="0" error={priceError} /></View>
        <View style={{ flex: 1 }}><Field label="Max price (PKR)" keyboardType="number-pad" value={draft.maxPrice} onChangeText={(v) => set({ maxPrice: v.replace(/\D/g, '') })} placeholder="Any" /></View>
      </Row>
      {group('Trip category', <ChipRow wrap options={CATEGORIES} value={draft.category} onChange={toggle('category')} />)}
      {group('Package type', <ChipRow wrap options={packageTypes} value={draft.packageType} onChange={toggle('packageType')} />)}
      {group('Vendor', (
        <>
          <Field label="Search agencies" icon="business-outline" value={vendorQuery} onChangeText={setVendorQuery} placeholder="Agency name" />
          <ChipRow wrap options={vendors.filter((v) => v.toLowerCase().includes(vendorQuery.toLowerCase()))} value={draft.vendor} onChange={toggle('vendor')} />
        </>
      ))}
    </Sheet>
  );
}

export function ExploreScreen() {
  const cards = useMarketplace();
  const filters = useFilters((s) => s.filters);
  const sort = useFilters((s) => s.sort);
  const [sheet, setSheet] = useState<'filter' | 'sort' | null>(null);
  const deferred = useDeferredValue(filters);
  const results = useMemo(() => {
    const list = applyFilters(cards, deferred);
    return list.sort(SORTS[sort]);
  }, [cards, deferred, sort]);
  const active = countFilters(filters);
  const set = useFilters.getState().set;

  const chips: [string, Partial<Filters>][] = [];
  if (filters.destination) chips.push([filters.destination, { destination: '' }]);
  if (filters.departureCity) chips.push([`From ${filters.departureCity}`, { departureCity: '' }]);
  if (filters.from) chips.push([`After ${toDay(filters.from)}`, { from: undefined }]);
  if (filters.to) chips.push([`Back by ${toDay(filters.to)}`, { to: undefined }]);
  if (filters.duration !== 'Any') chips.push([filters.duration, { duration: 'Any' }]);
  if (filters.minPrice) chips.push([`Min ${filters.minPrice}`, { minPrice: '' }]);
  if (filters.maxPrice) chips.push([`Max ${filters.maxPrice}`, { maxPrice: '' }]);
  if (filters.category) chips.push([filters.category, { category: '' }]);
  if (filters.packageType) chips.push([filters.packageType, { packageType: '' }]);
  if (filters.vendor) chips.push([filters.vendor, { vendor: '' }]);

  return (
    <Screen tab scroll={false} title="Discover trips" subtitle={`${results.length} organised trip${results.length === 1 ? '' : 's'}`} right={<Bell />}>
      <View style={{ gap: space.xs, paddingBottom: space.xs }}>
        <View style={[s.search, { marginHorizontal: space.md }]}>
          <Icon name="search" size={18} color={colors.text} />
          <TextInput accessibilityLabel="Search trips" value={filters.query} onChangeText={(query) => set({ query })} placeholder="Destination, trip or agency" placeholderTextColor="#A3A3A0" style={s.input} returnKeyType="search" />
          {!!filters.query && <IconButton icon="close-circle" label="Clear search" size={30} color={colors.textMuted} onPress={() => set({ query: '' })} />}
        </View>
        <Row style={{ paddingHorizontal: space.md }} gap={space.xs}>
          <Button small label={active ? `Filters (${active})` : 'Filters'} icon="options-outline" onPress={() => setSheet('filter')} />
          <Button small label={sort} icon="swap-vertical" variant="secondary" onPress={() => setSheet('sort')} style={{ flexShrink: 1 }} />
        </Row>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: space.xs, paddingHorizontal: space.md }}>
          {chips.map(([label, patch]) => <Chip key={label} label={`${label}  ✕`} selected onPress={() => set(patch)} />)}
          {active > 0 && <Chip label="Clear all" onPress={() => useFilters.getState().replace(emptyFilters)} />}
          {!active && CATEGORIES.map((c) => <Chip key={c} label={c} onPress={() => set({ category: c })} />)}
        </ScrollView>
      </View>
      <FlatList
        data={results}
        numColumns={2}
        keyExtractor={(c) => c.trip.id}
        columnWrapperStyle={{ gap: space.sm }}
        contentContainerStyle={{ padding: space.md, gap: space.lg, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}
        renderItem={({ item, index }) => (
          <>
            <GridCard data={item} />
            {index === results.length - 1 && results.length % 2 === 1 && <View style={{ flex: 1 }} />}
          </>
        )}
        initialNumToRender={6}
        windowSize={7}
        keyboardDismissMode="on-drag"
        ListEmptyComponent={<EmptyState icon="compass-outline" title="No trips match" message="Try a different search or remove some filters. International tours are not available at launch." action="Clear all filters" onAction={() => useFilters.getState().replace(emptyFilters)} />}
      />
      {sheet === 'filter' && <FilterSheet onClose={() => setSheet(null)} />}
      <Sheet visible={sheet === 'sort'} onClose={() => setSheet(null)} title="Sort by">
        {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map((k) => (
          <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: k === sort }} onPress={() => { useFilters.getState().setSort(k); setSheet(null); }}>
            <Row between style={{ paddingVertical: space.xs }}>
              <T v="title">{k}</T>
              <Icon name={k === sort ? 'radio-button-on' : 'radio-button-off'} size={20} color={k === sort ? colors.coral : colors.textMuted} />
            </Row>
          </Pressable>
        ))}
      </Sheet>
    </Screen>
  );
}

export function SignInGate({ title, message }: { title: string; message: string }) {
  const nav = useNavigation<any>();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <Header title={title} back={false} />
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <EmptyState icon="lock-closed-outline" title="Sign in to continue" message={message} action="Sign in" onAction={() => nav.navigate('Login')} />
        <Pressable accessibilityRole="button" onPress={() => nav.navigate('Register')}><T v="title" center>Create an account</T></Pressable>
      </View>
    </SafeAreaView>
  );
}

export function FavouritesScreen() {
  const explore = useExplore();
  const cards = useMarketplace();
  const id = useStore((s) => s.session?.id);
  const favourites = useStore((s) => s.favourites);
  const list = useMemo(() => favourites.filter((f) => f.customerId === id).map((f) => cards.find((c) => c.trip.id === f.tripId)).filter((c): c is TripCardData => !!c), [favourites, cards, id]);
  if (!id) return <SignInGate title="Favourites" message="Save trips and find them here later." />;
  return (
    <Screen tab scroll={false} title="Favourites" subtitle={`${list.length} saved`}>
      <FlatList
        data={list}
        numColumns={2}
        keyExtractor={(c) => c.trip.id}
        columnWrapperStyle={{ gap: space.sm }}
        contentContainerStyle={{ padding: space.md, gap: space.lg, width: '100%', maxWidth: MAX_W, alignSelf: 'center' }}
        renderItem={({ item, index }) => (
          <>
            <GridCard data={item} />
            {index === list.length - 1 && list.length % 2 === 1 && <View style={{ flex: 1 }} />}
          </>
        )}
        ListEmptyComponent={<EmptyState icon="heart-outline" title="No favourites yet" message="Tap the heart on any trip to save it." action="Explore trips" onAction={() => explore()} />}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  logo: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginLeft: 4 },
  search: { flexDirection: 'row', alignItems: 'center', gap: space.xs, backgroundColor: colors.bgAlt, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingLeft: space.md, paddingRight: 6, height: 52 },
  searchGo: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, fontFamily: font.regular, fontSize: 14, color: colors.text, height: 50 },
  circle: { width: 68, height: 68, borderRadius: 34 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, rowGap: space.lg, paddingHorizontal: space.md },
  popular: { width: 168, height: 128, borderRadius: radius.lg, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#DCDCD6' },
  popularShade: { padding: space.sm, paddingTop: space.xl },
});
