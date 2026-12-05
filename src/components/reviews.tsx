import React, { memo, ReactNode, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space } from '../theme';
import { Review } from '../types';
import { monthYear } from '../utils/format';
import { Chip, Icon, IconButton, Photo, Row, Stars, T } from './ui';

export function Lightbox({ images, index, onClose }: { images: string[]; index: number | null; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [page, setPage] = useState(0);
  if (index === null) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} onShow={() => setPage(index)} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#0B0B0B' }}>
        <ScrollView
          horizontal
          pagingEnabled
          contentOffset={{ x: index * width, y: 0 }}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={64}
          onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}>
          {images.map((u, i) => (
            <View key={u + i} style={{ width, height, justifyContent: 'center' }}>
              <Photo uri={u} style={{ width, height: height * 0.62, backgroundColor: 'transparent' }} />
            </View>
          ))}
        </ScrollView>
        <Row between style={[s.bar, { top: insets.top + space.xs }]}>
          <T v="label" color="#fff">{page + 1} / {images.length}</T>
          <IconButton icon="close" label="Close preview" filled onPress={onClose} />
        </Row>
      </View>
    </Modal>
  );
}

export function Thumbs({ images, size = 72 }: { images: string[]; size?: number }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!images.length) return null;
  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.xs }}>
        {images.map((u, i) => (
          <Pressable key={u + i} accessibilityRole="imagebutton" accessibilityLabel={`Open photo ${i + 1}`} onPress={() => setOpen(i)}>
            <Photo uri={u} style={{ width: size, height: size, borderRadius: radius.md }} />
          </Pressable>
        ))}
      </ScrollView>
      <Lightbox images={images} index={open} onClose={() => setOpen(null)} />
    </>
  );
}

export const ReviewCard = memo(function ReviewCard({ review, tripTitle, children }: { review: Review; tripTitle?: string; children?: ReactNode }) {
  return (
    <View style={s.review}>
      <T v="small" muted>{monthYear(review.date)}</T>
      <Row between>
        <T v="title" style={{ flex: 1 }} numberOfLines={1}>{review.customerName}{review.location ? ` from ${review.location}` : ''}</T>
        {review.verified && (
          <Row gap={4}>
            <T v="label" color={colors.info}>Verified booking</T>
            <Icon name="checkmark-circle" size={15} color={colors.info} />
          </Row>
        )}
      </Row>
      <Stars value={review.rating} />
      <T v="h2">{review.title}</T>
      <T>{review.text}</T>
      {!!tripTitle && <T v="small" muted>Trip: {tripTitle}</T>}
      <Row style={{ flexWrap: 'wrap' }} gap={6}>{review.tags.map((t) => <Chip key={t} label={t} />)}</Row>
      <Thumbs images={review.images} />
      {children}
    </View>
  );
});

const s = StyleSheet.create({
  bar: { position: 'absolute', left: space.md, right: space.md },
  review: { gap: space.xs, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: colors.border },
});
