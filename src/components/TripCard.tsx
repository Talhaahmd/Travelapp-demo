import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { TripCardData } from '../store/selectors';
import { useStore } from '../store/useStore';
import { toast } from '../store/useUI';
import { colors, radius, space } from '../theme';
import { duration, formatDate, money } from '../utils/format';
import { Badge, Icon, IconButton, Photo, Row, T } from './ui';

export function FavouriteButton({ tripId, size = 34 }: { tripId: string; size?: number }) {
  const nav = useNavigation<any>();
  const on = useStore((s) => s.session?.role === 'customer' && s.favourites.some((f) => f.tripId === tripId && f.customerId === s.session!.id));
  const role = useStore((s) => s.session?.role);
  if (role && role !== 'customer') return null;
  return (
    <IconButton
      filled
      size={size}
      icon={on ? 'heart' : 'heart-outline'}
      color={on ? colors.coral : colors.text}
      label={on ? 'Remove from favourites' : 'Add to favourites'}
      onPress={() => {
        if (!role) {
          toast('Sign in to save favourites', 'info');
          return nav.navigate('Login');
        }
        toast(useStore.getState().toggleFavourite(tripId) ? 'Saved to favourites' : 'Removed from favourites');
      }}
    />
  );
}

const Availability = ({ data }: { data: TripCardData }) => (
  <Badge solid status={data.availability} label={data.availability === 'Few seats' ? `${data.seats} seats left` : data.availability} />
);

/** Compact card for the two-column discovery grid (FRD 4.4). */
export const GridCard = memo(function GridCard({ data }: { data: TripCardData }) {
  const nav = useNavigation<any>();
  const { trip } = data;
  return (
    <View style={{ flex: 1 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={trip.title} onPress={() => nav.navigate('TripDetails', { tripId: trip.id })} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, gap: 6 })}>
        <View>
          <Photo uri={trip.images[0]} style={s.gridImg} />
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.62)']} style={s.shade}>
            <Row gap={3}>
              <Icon name="location" size={11} color="#fff" />
              <T v="label" color="#fff" numberOfLines={1} style={{ flex: 1 }}>{trip.destination}</T>
            </Row>
          </LinearGradient>
          <View style={s.topLeft}><Availability data={data} /></View>
        </View>
        <View style={{ gap: 2, paddingHorizontal: 2 }}>
          <T v="title" numberOfLines={2} style={{ minHeight: 40 }}>{trip.title}</T>
          <Row gap={4}>
            <Icon name="star" size={12} color={colors.warning} />
            <T v="small">{data.rating ? data.rating.toFixed(1) : 'New'}</T>
            <T v="small" muted numberOfLines={1} style={{ flex: 1 }}>· {data.vendorName}</T>
          </Row>
          <T v="small" muted numberOfLines={1}>{duration(trip.days, trip.nights)}</T>
          <T v="small" muted numberOfLines={1}>From {trip.departureCity} · {data.nextDate ? formatDate(data.nextDate) : 'No dates'}</T>
          <T v="price" numberOfLines={1}>{money(data.fromPrice)}</T>
        </View>
      </Pressable>
      <View style={s.heart}><FavouriteButton tripId={trip.id} /></View>
    </View>
  );
});

/** Large photo-led card, used in carousels and featured lists. */
export const HeroCard = memo(function HeroCard({ data, width, height = 330 }: { data: TripCardData; width: number; height?: number }) {
  const nav = useNavigation<any>();
  const { trip } = data;
  return (
    <View style={{ width }}>
      <Pressable accessibilityRole="button" accessibilityLabel={trip.title} onPress={() => nav.navigate('TripDetails', { tripId: trip.id })} style={({ pressed }) => [s.hero, { height, opacity: pressed ? 0.9 : 1 }]}>
        <Photo uri={trip.images[0]} style={StyleSheet.absoluteFill} />
        <LinearGradient colors={['rgba(0,0,0,0.18)', 'transparent', 'rgba(0,0,0,0.78)']} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} />
        <Row style={s.heroTop}>
          <View style={s.pill}>
            <Icon name="star" size={12} color={colors.warning} />
            <T v="label">{data.rating ? data.rating.toFixed(1) : 'New'}</T>
          </View>
          <View style={s.pill}><T v="label">From {money(data.fromPrice)}</T></View>
        </Row>
        <View style={{ padding: space.md, gap: 6 }}>
          <T v="h1" color="#fff" numberOfLines={2}>{trip.title}</T>
          <T v="small" color="rgba(255,255,255,0.88)" numberOfLines={2}>{data.vendorName} · {trip.departureCity} departure · {data.nextDate ? `Next ${formatDate(data.nextDate)}` : 'No dates'}</T>
          <Row style={{ flexWrap: 'wrap' }} gap={6}>
            <View style={s.glass}><T v="label" color="#fff">{duration(trip.days, trip.nights)}</T></View>
            <View style={s.glass}><T v="label" color="#fff">{data.availability === 'Few seats' ? `${data.seats} seats left` : data.availability}</T></View>
          </Row>
        </View>
      </Pressable>
      <View style={s.heroHeart}><FavouriteButton tripId={trip.id} /></View>
    </View>
  );
});

const s = StyleSheet.create({
  gridImg: { width: '100%', aspectRatio: 0.9, borderRadius: radius.lg },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.xs, paddingTop: space.xl, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  topLeft: { position: 'absolute', left: space.xs, top: space.xs },
  heart: { position: 'absolute', right: 8, top: 40 },
  hero: { borderRadius: radius.xl, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: '#DCDCD6' },
  heroTop: { position: 'absolute', top: space.sm, left: space.sm, right: space.sm },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.94)', paddingHorizontal: 11, height: 28, borderRadius: radius.pill },
  glass: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 11, height: 28, borderRadius: radius.pill, justifyContent: 'center' },
  heroHeart: { position: 'absolute', right: space.sm, top: 48 },
});
