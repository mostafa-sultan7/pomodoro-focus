import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { TOUCH_TARGET, type TypographyVariant } from '@/theme/tokens';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function tap() {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => undefined);
}

/* ------------------------------------------------------------------ Text */

type Tone = 'default' | 'muted' | 'subtle' | 'primary' | 'success' | 'danger' | 'warning' | 'onPrimary';

export interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  tone?: Tone;
  color?: string;
  align?: TextStyle['textAlign'];
  weight?: TextStyle['fontWeight'];
}

export function AppText({ variant = 'body', tone = 'default', color, align, weight, style, ...rest }: AppTextProps) {
  const { colors, typography } = useTheme();
  const toneColor: Record<Tone, string> = {
    default: colors.text,
    muted: colors.textMuted,
    subtle: colors.textSubtle,
    primary: colors.primary,
    success: colors.success,
    danger: colors.danger,
    warning: colors.warning,
    onPrimary: colors.onPrimary,
  };
  const font = typography[variant];
  return (
    <Text
      {...rest}
      style={[
        font,
        variant === 'mono' && { fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
        { color: color ?? toneColor[tone], textAlign: align },
        weight ? { fontWeight: weight } : null,
        style,
      ]}
    />
  );
}

/* ---------------------------------------------------------------- Screen */

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Add bottom inset padding (when there is no tab bar below). */
  bottomInset?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  footer?: React.ReactNode;
  refreshControl?: React.ComponentProps<typeof ScrollView>['refreshControl'];
}

export function Screen({ children, scroll = true, padded = true, bottomInset = false, contentStyle, footer, refreshControl }: ScreenProps) {
  const { colors, spacing } = useTheme();
  const insets = useSafeAreaInsets();
  const pad: ViewStyle = {
    padding: padded ? spacing.lg : 0,
    paddingBottom: (padded ? spacing.xxl : 0) + (bottomInset ? insets.bottom : 0),
    gap: spacing.lg,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  };
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[pad, contentStyle]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View
          style={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: spacing.md + insets.bottom,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
            backgroundColor: colors.surface,
          }}
        >
          <View style={{ width: '100%', maxWidth: 760, alignSelf: 'center' }}>{footer}</View>
        </View>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ Card */

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  padded?: boolean;
  tone?: 'default' | 'primary' | 'alt';
}

export function Card({ children, onPress, style, accessibilityLabel, padded = true, tone = 'default' }: CardProps) {
  const { colors, radius, spacing, isDark } = useTheme();
  const bg = tone === 'primary' ? colors.primary : tone === 'alt' ? colors.surfaceAlt : colors.surface;
  const base: ViewStyle = {
    backgroundColor: bg,
    borderRadius: radius.lg,
    padding: padded ? spacing.lg : 0,
    borderWidth: isDark || tone !== 'default' ? StyleSheet.hairlineWidth : 0,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOpacity: isDark ? 0 : 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: isDark ? 0 : 1,
    overflow: 'hidden',
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] }, style]}
    >
      {children}
    </Pressable>
  );
}

/* ---------------------------------------------------------------- Button */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  title: string;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  size?: 'md' | 'sm' | 'lg';
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
}

export function Button({ title, variant = 'primary', icon, loading, size = 'md', style, disabled, fullWidth, onPress, ...rest }: ButtonProps) {
  const { colors, radius, spacing } = useTheme();
  const palette: Record<ButtonVariant, { bg: string; fg: string; border: string }> = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: colors.primary },
    secondary: { bg: colors.primarySoft, fg: colors.primary, border: colors.primarySoft },
    ghost: { bg: 'transparent', fg: colors.text, border: colors.border },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: colors.dangerSoft },
  };
  const p = palette[variant];
  const height = size === 'sm' ? 36 : size === 'lg' ? 56 : 48;
  const isDisabled = disabled || loading;
  return (
    <Pressable
      {...rest}
      onPress={(e) => {
        tap();
        onPress?.(e);
      }}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={rest.accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      hitSlop={size === 'sm' ? 6 : 0}
      style={({ pressed }) => [
        {
          minHeight: height,
          paddingHorizontal: size === 'sm' ? spacing.md : spacing.lg,
          borderRadius: radius.md,
          backgroundColor: p.bg,
          borderWidth: 1,
          borderColor: p.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: spacing.sm,
          opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? 'stretch' : undefined,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={p.fg} /> : null}
          <AppText variant={size === 'sm' ? 'label' : 'subheading'} color={p.fg}>
            {title}
          </AppText>
        </>
      )}
    </Pressable>
  );
}

interface IconButtonProps {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  color?: string;
  size?: number;
  filled?: boolean;
  disabled?: boolean;
}

export function IconButton({ icon, onPress, accessibilityLabel, color, size = 22, filled, disabled }: IconButtonProps) {
  const { colors, radius } = useTheme();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={({ pressed }) => ({
        width: TOUCH_TARGET,
        height: TOUCH_TARGET,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: filled ? colors.surfaceAlt : 'transparent',
        opacity: disabled ? 0.4 : pressed ? 0.6 : 1,
      })}
    >
      <Ionicons name={icon} size={size} color={color ?? colors.text} />
    </Pressable>
  );
}

/* ------------------------------------------------------------- TextField */

interface TextFieldProps extends TextInputProps {
  label?: string;
  error?: string;
  helper?: string;
  prefix?: string;
  suffix?: string;
  containerStyle?: StyleProp<ViewStyle>;
  inputRef?: React.Ref<React.ComponentRef<typeof TextInput>>;
}

export function TextField({ label, error, helper, prefix, suffix, containerStyle, style, multiline, inputRef, ...rest }: TextFieldProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={[{ gap: spacing.xs }, containerStyle]}>
      {label ? (
        <AppText variant="label" tone="muted">
          {label}
        </AppText>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          minHeight: multiline ? 96 : 50,
          borderRadius: radius.md,
          borderWidth: 1.5,
          borderColor: error ? colors.danger : focused ? colors.primary : colors.border,
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.md,
          gap: spacing.xs,
        }}
      >
        {prefix ? <AppText tone="muted">{prefix}</AppText> : null}
        <TextInput
          ref={inputRef}
          placeholderTextColor={colors.textSubtle}
          multiline={multiline}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            typography.body,
            {
              flex: 1,
              color: colors.text,
              paddingVertical: multiline ? spacing.md : spacing.sm,
              textAlignVertical: multiline ? 'top' : 'center',
            },
            style,
          ]}
        />
        {suffix ? <AppText tone="muted">{suffix}</AppText> : null}
      </View>
      {error ? (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="caption" tone="subtle">
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------ SegmentedControl */

interface SegmentedProps<T extends string> {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  label?: string;
}

export function SegmentedControl<T extends string>({ value, options, onChange, label }: SegmentedProps<T>) {
  const { colors, radius, spacing } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      {label ? (
        <AppText variant="label" tone="muted">
          {label}
        </AppText>
      ) : null}
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: 3 }}
      >
        {options.map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={o.label}
              onPress={() => {
                tap();
                onChange(o.value);
              }}
              style={{
                flex: 1,
                minHeight: 38,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: radius.sm + 2,
                backgroundColor: active ? colors.surface : 'transparent',
                paddingHorizontal: spacing.xs,
              }}
            >
              <AppText variant="label" tone={active ? 'default' : 'muted'} numberOfLines={1}>
                {o.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ Chip */

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  color?: string;
}

export function Chip({ label, selected, onPress, icon, color }: ChipProps) {
  const { colors, radius, spacing } = useTheme();
  const accent = color ?? colors.primary;
  return (
    <Pressable
      onPress={
        onPress
          ? () => {
              tap();
              onPress();
            }
          : undefined
      }
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.xs,
        minHeight: 36,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: selected ? accent : colors.border,
        backgroundColor: selected ? accent + '22' : colors.surface,
      }}
    >
      {icon ? <Ionicons name={icon} size={14} color={selected ? accent : colors.textMuted} /> : null}
      <AppText variant="label" color={selected ? accent : colors.textMuted}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  const { spacing } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: 2 }}>
      {children}
    </ScrollView>
  );
}

/* ------------------------------------------------------------ EmptyState */

interface EmptyStateProps {
  icon: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, message, actionLabel, onAction }: EmptyStateProps) {
  const { colors, spacing, radius } = useTheme();
  return (
    <FadeIn>
      <View style={{ alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg, gap: spacing.md }}>
        <View
          style={{
            width: 72,
            height: 72,
            borderRadius: radius.pill,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon} size={32} color={colors.primary} />
        </View>
        <AppText variant="heading" align="center">
          {title}
        </AppText>
        {message ? (
          <AppText tone="muted" align="center" style={{ maxWidth: 320 }}>
            {message}
          </AppText>
        ) : null}
        {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} icon="add" /> : null}
      </View>
    </FadeIn>
  );
}

/* ----------------------------------------------------------- ProgressBar */

export function ProgressBar({ value, color, height = 8, track }: { value: number; color?: string; height?: number; track?: string }) {
  const { colors, radius } = useTheme();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
  const anim = useRef(new Animated.Value(clamped)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: clamped, duration: 450, useNativeDriver: false }).start();
  }, [anim, clamped]);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{ height, borderRadius: radius.pill, backgroundColor: track ?? colors.surfaceAlt, overflow: 'hidden' }}
    >
      <Animated.View
        style={{
          height,
          borderRadius: radius.pill,
          backgroundColor: color ?? colors.primary,
          width: anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
        }}
      />
    </View>
  );
}

/* -------------------------------------------------------------- StatCard */

interface StatCardProps {
  label: string;
  value: string;
  icon?: IconName;
  tone?: Tone;
  hint?: string;
}

export function StatCard({ label, value, icon, tone = 'default', hint }: StatCardProps) {
  const { colors, spacing } = useTheme();
  return (
    <Card style={{ flex: 1, minWidth: 140 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginBottom: spacing.xs }}>
        {icon ? <Ionicons name={icon} size={16} color={colors.textMuted} /> : null}
        <AppText variant="caption" tone="muted" numberOfLines={1}>
          {label}
        </AppText>
      </View>
      <AppText variant="heading" tone={tone} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      {hint ? (
        <AppText variant="caption" tone="subtle" numberOfLines={1}>
          {hint}
        </AppText>
      ) : null}
    </Card>
  );
}

export function Row({ children, gap, style, wrap }: { children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean }) {
  const { spacing } = useTheme();
  return <View style={[{ flexDirection: 'row', gap: gap ?? spacing.md, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

/* --------------------------------------------------------------- ListRow */

interface ListRowProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  rightText?: string;
  rightTone?: Tone;
  icon?: IconName;
  iconColor?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  chevron?: boolean;
  leading?: React.ReactNode;
  accessibilityLabel?: string;
}

export function ListRow({ title, subtitle, right, rightText, rightTone, icon, iconColor, onPress, onLongPress, chevron, leading, accessibilityLabel }: ListRowProps) {
  const { colors, spacing, radius } = useTheme();
  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 56, paddingVertical: spacing.sm }}>
      {leading ??
        (icon ? (
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: radius.md,
              backgroundColor: (iconColor ?? colors.primary) + '22',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name={icon} size={20} color={iconColor ?? colors.primary} />
          </View>
        ) : null)}
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="subheading" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
      {rightText ? (
        <AppText variant="subheading" tone={rightTone}>
          {rightText}
        </AppText>
      ) : null}
      {chevron ? <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} /> : null}
    </View>
  );
  if (!onPress && !onLongPress) return content;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, rightText].filter(Boolean).join(', ')}
      style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
    >
      {content}
    </Pressable>
  );
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
}

/* --------------------------------------------------------- SectionHeader */

export function SectionHeader({ title, actionLabel, onAction }: { title: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 32 }}>
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={actionLabel} hitSlop={12}>
          <AppText variant="label" tone="primary">
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------- FAB */

export function Fab({ icon = 'add', onPress, accessibilityLabel }: { icon?: IconName; onPress: () => void; accessibilityLabel: string }) {
  const { colors, radius } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => ({
        position: 'absolute',
        right: 20,
        bottom: 20 + Math.max(0, insets.bottom - 34),
        width: 58,
        height: 58,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: colors.shadow,
        shadowOpacity: 0.25,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 6 },
        elevation: 6,
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}
    >
      <Ionicons name={icon} size={28} color={colors.onPrimary} />
    </Pressable>
  );
}

/* ------------------------------------------------------------- SwitchRow */

export function SwitchRow({ label, description, value, onValueChange, disabled }: { label: string; description?: string; value: boolean; onValueChange: (v: boolean) => void; disabled?: boolean }) {
  const { colors, spacing } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 52 }}>
      <View style={{ flex: 1 }}>
        <AppText variant="subheading">{label}</AppText>
        {description ? (
          <AppText variant="caption" tone="muted">
            {description}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={(v) => {
          tap();
          onValueChange(v);
        }}
        disabled={disabled}
        accessibilityLabel={label}
        trackColor={{ true: colors.primary, false: colors.border }}
        thumbColor={Platform.OS === 'android' ? colors.surface : undefined}
      />
    </View>
  );
}

/* ---------------------------------------------------------------- FadeIn */

export function FadeIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translate = useRef(new Animated.Value(8)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 280, delay, useNativeDriver: true }),
      Animated.timing(translate, { toValue: 0, duration: 280, delay, useNativeDriver: true }),
    ]).start();
  }, [delay, opacity, translate]);
  return <Animated.View style={[{ opacity, transform: [{ translateY: translate }] }, style]}>{children}</Animated.View>;
}

/* ----------------------------------------------------------------- Badge */

export function Badge({ label, tone = 'primary' }: { label: string; tone?: 'primary' | 'success' | 'danger' | 'warning' | 'muted' }) {
  const { colors, radius, spacing } = useTheme();
  const map = {
    primary: [colors.primarySoft, colors.primary],
    success: [colors.successSoft, colors.success],
    danger: [colors.dangerSoft, colors.danger],
    warning: [colors.warningSoft, colors.warning],
    muted: [colors.surfaceAlt, colors.textMuted],
  } as const;
  const [bg, fg] = map[tone];
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <AppText variant="caption" color={fg} weight="600">
        {label}
      </AppText>
    </View>
  );
}

export function IconCircle({ icon, color, size = 40 }: { icon: IconName; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color + '22', alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={size * 0.5} color={color} />
    </View>
  );
}

export function LoadingView() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}
