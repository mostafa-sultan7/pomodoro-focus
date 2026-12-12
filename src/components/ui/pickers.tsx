import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  addMonths,
  daysInMonth,
  formatDate,
  formatMonth,
  parts,
  todayKey,
  weekday,
  WEEKDAY_SHORT,
  type DateKey,
} from '@/lib/date';
import { useTheme } from '@/theme/ThemeProvider';
import { SWATCHES } from '@/theme/tokens';

import { AppText, Button, IconButton, tap, TextField, type IconName } from './primitives';

/* ------------------------------------------------------------ BottomSheet */

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const { colors, radius, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: colors.overlay }} onPress={onClose} accessibilityLabel="Close" />
      <View
        style={{
          backgroundColor: colors.surface,
          borderTopLeftRadius: radius.xl,
          borderTopRightRadius: radius.xl,
          paddingBottom: insets.bottom + spacing.md,
          maxHeight: '85%',
        }}
      >
        <View style={{ alignItems: 'center', paddingTop: spacing.sm }}>
          <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>
          <AppText variant="heading" style={{ flex: 1 }} accessibilityRole="header">
            {title}
          </AppText>
          <IconButton icon="close" onPress={onClose} accessibilityLabel="Close" />
        </View>
        {children}
      </View>
    </Modal>
  );
}

/* ------------------------------------------------------------ SelectField */

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  icon?: IconName;
  color?: string;
}

interface SelectFieldProps<T extends string> {
  label: string;
  value: T | null;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  error?: string;
  searchable?: boolean;
  footer?: React.ReactNode;
}

export function SelectField<T extends string>({ label, value, options, onChange, placeholder = 'Select…', error, searchable, footer }: SelectFieldProps<T>) {
  const { colors, radius, spacing } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find((o) => o.value === value);
  const filtered = useMemo(
    () => (query ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase())) : options),
    [options, query],
  );
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label" tone="muted">
        {label}
      </AppText>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? 'not selected'}`}
        style={{
          minHeight: 50,
          borderRadius: radius.md,
          borderWidth: 1.5,
          borderColor: error ? colors.danger : colors.border,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
        }}
      >
        {selected?.icon ? <Ionicons name={selected.icon} size={18} color={selected.color ?? colors.primary} /> : null}
        <AppText style={{ flex: 1 }} tone={selected ? 'default' : 'subtle'} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </AppText>
        <Ionicons name="chevron-down" size={18} color={colors.textSubtle} />
      </Pressable>
      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : null}
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {searchable ? (
          <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
            <TextField placeholder="Search" value={query} onChangeText={setQuery} autoCorrect={false} />
          </View>
        ) : null}
        <FlatList
          data={filtered}
          keyExtractor={(o) => o.value}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: spacing.lg }}
          ListEmptyComponent={
            <AppText tone="muted" style={{ padding: spacing.lg }} align="center">
              No matches
            </AppText>
          }
          renderItem={({ item }) => {
            const active = item.value === value;
            return (
              <Pressable
                onPress={() => {
                  tap();
                  onChange(item.value);
                  setOpen(false);
                  setQuery('');
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  minHeight: 52,
                  opacity: pressed ? 0.6 : 1,
                })}
              >
                {item.icon ? <Ionicons name={item.icon} size={20} color={item.color ?? colors.primary} /> : null}
                <View style={{ flex: 1 }}>
                  <AppText variant="subheading">{item.label}</AppText>
                  {item.description ? (
                    <AppText variant="caption" tone="muted">
                      {item.description}
                    </AppText>
                  ) : null}
                </View>
                {active ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} /> : null}
              </Pressable>
            );
          }}
        />
        {footer ? <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.sm }}>{footer}</View> : null}
      </Sheet>
    </View>
  );
}

/* -------------------------------------------------------------- MonthGrid */

interface MonthGridProps {
  year: number;
  month: number;
  selected?: DateKey | null;
  onSelect?: (key: DateKey) => void;
  /** Map of date key -> marker color (or intensity 0..1 when `heat` is set). */
  markers?: Record<DateKey, string>;
  heat?: Record<DateKey, number>;
  minDate?: DateKey;
  maxDate?: DateKey;
  weekStartsOn?: number;
}

export function MonthGrid({ year, month, selected, onSelect, markers, heat, minDate, maxDate, weekStartsOn = 0 }: MonthGridProps) {
  const { colors, radius, spacing } = useTheme();
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  const lead = (weekday(first) - weekStartsOn + 7) % 7;
  const total = daysInMonth(year, month);
  const cells: (DateKey | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: total }, (_, i) => `${year}-${String(month).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`),
  ];
  while (cells.length % 7) cells.push(null);
  const today = todayKey();
  const headers = Array.from({ length: 7 }, (_, i) => WEEKDAY_SHORT[(i + weekStartsOn) % 7]!);
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row' }}>
        {headers.map((h) => (
          <AppText key={h} variant="caption" tone="subtle" align="center" style={{ flex: 1 }}>
            {h.slice(0, 2)}
          </AppText>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {cells.slice(row * 7, row * 7 + 7).map((key, i) => {
            if (!key) return <View key={`e${i}`} style={{ flex: 1, aspectRatio: 1 }} />;
            const disabled = (minDate && key < minDate) || (maxDate && key > maxDate);
            const isSel = key === selected;
            const isToday = key === today;
            const marker = markers?.[key];
            const h = heat?.[key];
            const day = parts(key).day;
            return (
              <Pressable
                key={key}
                disabled={!onSelect || !!disabled}
                onPress={() => {
                  tap();
                  onSelect?.(key);
                }}
                accessibilityRole={onSelect ? 'button' : 'text'}
                accessibilityLabel={`${formatDate(key, 'long')}${marker || h ? ', has entries' : ''}`}
                accessibilityState={{ selected: isSel, disabled: !!disabled }}
                style={{ flex: 1, aspectRatio: 1, padding: 2 }}
              >
                <View
                  style={{
                    flex: 1,
                    borderRadius: radius.sm,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isSel
                      ? colors.primary
                      : h !== undefined && h > 0
                        ? colors.primary + alphaHex(0.15 + 0.75 * Math.min(1, h))
                        : 'transparent',
                    borderWidth: isToday && !isSel ? 1.5 : 0,
                    borderColor: colors.primary,
                    opacity: disabled ? 0.3 : 1,
                  }}
                >
                  <AppText variant="label" color={isSel ? colors.onPrimary : h && h > 0.6 ? colors.onPrimary : colors.text}>
                    {day}
                  </AppText>
                  {marker ? (
                    <View style={{ position: 'absolute', bottom: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: isSel ? colors.onPrimary : marker }} />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

function alphaHex(a: number): string {
  return Math.round(Math.max(0, Math.min(1, a)) * 255)
    .toString(16)
    .padStart(2, '0');
}

export function MonthNavigator({ year, month, onChange }: { year: number; month: number; onChange: (year: number, month: number) => void }) {
  const go = (delta: number) => {
    const k = addMonths(`${year}-${String(month).padStart(2, '0')}-01`, delta);
    const p = parts(k);
    onChange(p.year, p.month);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconButton icon="chevron-back" onPress={() => go(-1)} accessibilityLabel="Previous month" />
      <AppText variant="subheading" accessibilityRole="header">
        {formatMonth(year, month)}
      </AppText>
      <IconButton icon="chevron-forward" onPress={() => go(1)} accessibilityLabel="Next month" />
    </View>
  );
}

/* -------------------------------------------------------------- DateField */

interface DateFieldProps {
  label: string;
  value: DateKey | null;
  onChange: (key: DateKey) => void;
  minDate?: DateKey;
  maxDate?: DateKey;
  error?: string;
  placeholder?: string;
  clearable?: boolean;
  onClear?: () => void;
}

export function DateField({ label, value, onChange, minDate, maxDate, error, placeholder = 'Pick a date', clearable, onClear }: DateFieldProps) {
  const { colors, radius, spacing } = useTheme();
  const [open, setOpen] = useState(false);
  const initial = parts(value ?? todayKey());
  const [view, setView] = useState({ year: initial.year, month: initial.month });
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label" tone="muted">
        {label}
      </AppText>
      <Pressable
        onPress={() => {
          const p = parts(value ?? todayKey());
          setView({ year: p.year, month: p.month });
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ? formatDate(value, 'long') : 'not set'}`}
        style={{
          minHeight: 50,
          borderRadius: radius.md,
          borderWidth: 1.5,
          borderColor: error ? colors.danger : colors.border,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
        }}
      >
        <Ionicons name="calendar-outline" size={18} color={colors.textMuted} />
        <AppText style={{ flex: 1 }} tone={value ? 'default' : 'subtle'}>
          {value ? formatDate(value, 'long') : placeholder}
        </AppText>
        {clearable && value ? <IconButton icon="close-circle" size={18} onPress={() => onClear?.()} accessibilityLabel={`Clear ${label}`} color={colors.textSubtle} /> : null}
      </Pressable>
      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : null}
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          <MonthNavigator year={view.year} month={view.month} onChange={(year, month) => setView({ year, month })} />
          <MonthGrid
            year={view.year}
            month={view.month}
            selected={value}
            minDate={minDate}
            maxDate={maxDate}
            onSelect={(k) => {
              onChange(k);
              setOpen(false);
            }}
          />
          <Button
            title="Today"
            variant="secondary"
            icon="today-outline"
            disabled={(!!minDate && todayKey() < minDate) || (!!maxDate && todayKey() > maxDate)}
            onPress={() => {
              onChange(todayKey());
              setOpen(false);
            }}
          />
        </ScrollView>
      </Sheet>
    </View>
  );
}

/* -------------------------------------------------------------- TimeField */

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export function TimeField({ label, value, onChange }: { label: string; value: string | null; onChange: (value: string) => void }) {
  const { colors, radius, spacing } = useTheme();
  const [open, setOpen] = useState(false);
  const [h, m] = (value ?? '09:00').split(':').map(Number);
  const [hour, setHour] = useState(h ?? 9);
  const [minute, setMinute] = useState(m ?? 0);
  const fmt = (x: number) => String(x).padStart(2, '0');
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label" tone="muted">
        {label}
      </AppText>
      <Pressable
        onPress={() => {
          setHour(h ?? 9);
          setMinute(m ?? 0);
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? 'not set'}`}
        style={{
          minHeight: 50,
          borderRadius: radius.md,
          borderWidth: 1.5,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.md,
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
        }}
      >
        <Ionicons name="time-outline" size={18} color={colors.textMuted} />
        <AppText tone={value ? 'default' : 'subtle'}>{value ?? 'Pick a time'}</AppText>
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        <View style={{ paddingHorizontal: spacing.lg, gap: spacing.md }}>
          <AppText variant="display" align="center">
            {fmt(hour)}:{fmt(minute)}
          </AppText>
          <AppText variant="label" tone="muted">
            Hour
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {HOURS.map((x) => (
              <TimeCell key={x} label={fmt(x)} active={x === hour} onPress={() => setHour(x)} />
            ))}
          </View>
          <AppText variant="label" tone="muted">
            Minute
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {MINUTES.map((x) => (
              <TimeCell key={x} label={fmt(x)} active={x === minute} onPress={() => setMinute(x)} />
            ))}
          </View>
          <Button
            title="Set time"
            onPress={() => {
              onChange(`${fmt(hour)}:${fmt(minute)}`);
              setOpen(false);
            }}
          />
        </View>
      </Sheet>
    </View>
  );
}

function TimeCell({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
      style={{
        width: 48,
        height: 40,
        borderRadius: radius.sm,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? colors.primary : colors.surfaceAlt,
      }}
    >
      <AppText variant="label" color={active ? colors.onPrimary : colors.text}>
        {label}
      </AppText>
    </Pressable>
  );
}

/* ------------------------------------------------------- Color/Icon picker */

export function ColorPicker({ value, onChange, label = 'Color' }: { value: string; onChange: (c: string) => void; label?: string }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label" tone="muted">
        {label}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {SWATCHES.map((c) => {
          const active = c.toLowerCase() === value.toLowerCase();
          return (
            <Pressable
              key={c}
              onPress={() => {
                tap();
                onChange(c);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Color ${c}`}
              accessibilityState={{ selected: active }}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: c,
                borderWidth: active ? 3 : 0,
                borderColor: colors.text,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {active ? <Ionicons name="checkmark" size={20} color="#fff" /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function IconPicker({ value, onChange, icons, color, label = 'Icon' }: { value: string; onChange: (i: IconName) => void; icons: readonly IconName[]; color?: string; label?: string }) {
  const { colors, radius, spacing } = useTheme();
  const accent = color ?? colors.primary;
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label" tone="muted">
        {label}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {icons.map((i) => {
          const active = i === value;
          return (
            <Pressable
              key={i}
              onPress={() => {
                tap();
                onChange(i);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Icon ${String(i).replace(/-/g, ' ')}`}
              accessibilityState={{ selected: active }}
              style={{
                width: 46,
                height: 46,
                borderRadius: radius.md,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: active ? accent + '22' : colors.surfaceAlt,
                borderWidth: active ? 2 : 0,
                borderColor: accent,
              }}
            >
              <Ionicons name={i} size={22} color={active ? accent : colors.textMuted} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
