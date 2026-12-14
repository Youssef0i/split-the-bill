// Shared "neo" look of the new design: white boxes with a thick dark border
// and a hard shadow. Every screen uses these, so the app looks the same everywhere.
import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

export const neoShadow = { boxShadow: '4px 4px 0px 0px #0F172A' } as const;
export const neoShadowSm = { boxShadow: '2px 2px 0px 0px #0F172A' } as const;

/** A white card with a dark border. Pass onPress to make it tappable. */
export function NeoCard({
  children,
  className = '',
  small = false,
  onPress,
}: {
  children: React.ReactNode;
  className?: string;
  small?: boolean;
  onPress?: () => void;
}) {
  const box = `rounded-3xl border-2 border-slate-900 bg-white p-4 ${className}`;
  // Shadow in style (not className) to avoid a NativeWind crash.
  const style = small ? neoShadowSm : neoShadow;
  // Tappable card -> Pressable. Otherwise a plain View.
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" className={`${box} active:opacity-80`} style={style}>
        {children}
      </Pressable>
    );
  }
  return (
    <View className={box} style={style}>
      {children}
    </View>
  );
}

// The 4 button colours.
type Variant = 'lime' | 'dark' | 'white' | 'danger';

const variantBox: Record<Variant, string> = {
  lime: 'bg-lime-400 border-2 border-slate-900',
  dark: 'bg-slate-900 border-2 border-slate-900',
  white: 'bg-white border-2 border-slate-900',
  danger: 'bg-rose-600 border-2 border-slate-900',
};
const variantText: Record<Variant, string> = {
  lime: 'text-slate-950',
  dark: 'text-lime-400',
  white: 'text-slate-900',
  danger: 'text-white',
};

/** The main button of the new design. */
export function NeoButton({
  label,
  onPress,
  variant = 'lime',
  loading = false,
  disabled = false,
  small = false,
  className = '',
}: {
  label: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  className?: string;
}) {
  // Small or big button.
  const size = small ? 'px-3.5 py-2 rounded-xl' : 'px-5 py-4 rounded-2xl';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      className={`items-center justify-center ${size} ${variantBox[variant]} ${
        disabled || loading ? 'opacity-50' : 'active:opacity-80'
      } ${className}`}
      style={variant === 'dark' ? undefined : neoShadowSm}
    >
      {/* Loading -> spinner instead of the text. */}
      {loading ? (
        <ActivityIndicator color={variant === 'lime' || variant === 'white' ? '#0F172A' : '#fff'} />
      ) : (
        <Text className={`font-extrabold ${small ? 'text-xs' : 'text-sm'} ${variantText[variant]}`}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

/** Red box for form and API errors. */
export function ErrorBox({ message, children }: { message: string; children?: React.ReactNode }) {
  return (
    <View className="rounded-2xl border-2 border-rose-500 bg-rose-50 p-3.5">
      <Text className="text-xs font-bold text-rose-700">⚠️ {message}</Text>
      {children}
    </View>
  );
}
