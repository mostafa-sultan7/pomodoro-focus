import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { FlatList, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText, Button, type IconName } from './primitives';

export interface OnboardingSlide {
  icon: IconName;
  title: string;
  body: string;
}

export function Onboarding({ slides, onDone, extra }: { slides: readonly OnboardingSlide[]; onDone: () => void; extra?: React.ReactNode }) {
  const { colors, spacing, radius } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const list = useRef<FlatList<OnboardingSlide>>(null);
  const last = index === slides.length - 1;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
    if (i !== index) setIndex(i);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom + spacing.lg }}>
      <View style={{ alignItems: 'flex-end', paddingHorizontal: spacing.lg, minHeight: 48, justifyContent: 'center' }}>
        {!last ? <Button title="Skip" variant="ghost" size="sm" onPress={onDone} style={{ borderWidth: 0 }} /> : null}
      </View>
      <FlatList
        ref={list}
        data={slides}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyExtractor={(s) => s.title}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={{ width, paddingHorizontal: spacing.xxl, alignItems: 'center', justifyContent: 'center', gap: spacing.lg }}>
            <View
              style={{
                width: 132,
                height: 132,
                borderRadius: radius.pill,
                backgroundColor: colors.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: spacing.lg,
              }}
            >
              <Ionicons name={item.icon} size={60} color={colors.primary} />
            </View>
            <AppText variant="title" align="center" accessibilityRole="header">
              {item.title}
            </AppText>
            <AppText tone="muted" align="center" style={{ maxWidth: 380 }}>
              {item.body}
            </AppText>
          </View>
        )}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: spacing.sm, marginBottom: spacing.lg }}>
        {slides.map((s, i) => (
          <View
            key={s.title}
            style={{ width: i === index ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i === index ? colors.primary : colors.border }}
          />
        ))}
      </View>
      <View style={{ paddingHorizontal: spacing.xl, gap: spacing.md, width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        {last && extra ? extra : null}
        <Button
          title={last ? 'Get started' : 'Next'}
          size="lg"
          icon={last ? 'checkmark' : 'arrow-forward'}
          onPress={() => {
            if (last) onDone();
            else {
              list.current?.scrollToOffset({ offset: width * (index + 1), animated: true });
              setIndex(index + 1);
            }
          }}
        />
      </View>
    </View>
  );
}
