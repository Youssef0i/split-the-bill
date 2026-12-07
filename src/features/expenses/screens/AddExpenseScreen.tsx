// VIEW: Add / Edit Expense screen. All logic lives in useAddExpense (ViewModel).
import React, { useEffect } from 'react';
import {
  ActivityIndicator, Image, Linking, Pressable, ScrollView, Text, TextInput, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { RootStackScreenProps } from '@/navigation/types';
import { CATEGORIES, useAddExpense } from '../hooks/useAddExpense';
import { ErrorView } from '@/components/ui/StateViews';
import Avatar from '@/components/ui/Avatar';
import { ErrorBox, NeoButton, NeoCard, neoShadowSm } from '@/components/ui/Neo';
import { colors } from '@/theme/tokens';

type Props = RootStackScreenProps<'AddExpense'>;

// One icon per category instead of emoji.
const categoryIcon: Record<string, keyof typeof Ionicons.glyphMap> = {
  Food: 'restaurant',
  Transport: 'car',
  Stay: 'bed',
  Shopping: 'bag-handle',
  Other: 'sparkles',
};

const sectionLabel = 'mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500';

export default function AddExpenseScreen({ route, navigation }: Props) {
  const vm = useAddExpense(route.params.groupId, route.params.expenseId);

  useEffect(() => {
    if (vm.isEdit) navigation.setOptions({ title: 'Edit Expense' });
  }, [vm.isEdit, navigation]);

  if (!vm.group) return <ErrorView message="This group was not found." />;

  const onSave = async () => {
    const ok = await vm.save();
    if (ok) navigation.goBack();
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="px-4 pb-6 pt-2" keyboardShouldPersistTaps="handled">

                <NeoCard className="mb-4">
          <Text className={sectionLabel}>Amount (EGP)</Text>
          <View className="flex-row items-center rounded-2xl border-2 border-slate-200 bg-slate-50 px-4">
            <Text className="mr-2 font-extrabold text-slate-400">EGP</Text>
            <TextInput
              className="flex-1 py-3 text-xl font-extrabold text-slate-900"
              placeholder="0.00"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              value={vm.amount}
              onChangeText={vm.setAmount}
              accessibilityLabel="Amount in Egyptian pounds"
            />
          </View>

          <Text className={`${sectionLabel} mt-4`}>Title</Text>
          <TextInput
            className="rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3 font-bold text-slate-900"
            placeholder="e.g. Dinner"
            placeholderTextColor={colors.muted}
            value={vm.title}
            onChangeText={vm.setTitle}
            maxLength={40}
            accessibilityLabel="Expense title"
          />
        </NeoCard>

                <NeoCard className="mb-4">
          <Text className={sectionLabel}>Paid by</Text>
          <View className="flex-row flex-wrap gap-2">
            {vm.members.map((m, i) => {
              const on = vm.paidBy === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => vm.setPaidBy(m.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`Paid by ${m.name}`}
                  className={`min-h-[44px] flex-row items-center gap-2 rounded-xl border-2 px-3 ${
                    on ? 'border-slate-900 bg-slate-900' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <Avatar name={m.name} index={i} size="sm" />
                  <Text className={`text-xs font-extrabold ${on ? 'text-lime-400' : 'text-slate-700'}`}>
                    {m.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </NeoCard>

        <NeoCard className="mb-4">
          <Text className={sectionLabel}>Category</Text>
          <View className="flex-row flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const on = vm.category === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => vm.setCategory(c)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`Category ${c}`}
                  className={`min-h-[56px] w-[31%] items-center justify-center gap-1 rounded-2xl border-2 ${
                    on ? 'border-slate-900 bg-lime-200' : 'border-slate-200 bg-slate-50'
                  }`}
                  style={on ? neoShadowSm : undefined}
                >
                  <Ionicons name={categoryIcon[c]} size={18} color={on ? colors.dark : colors.muted} />
                  <Text className={`text-xs font-extrabold ${on ? 'text-slate-950' : 'text-slate-600'}`}>{c}</Text>
                </Pressable>
              );
            })}
          </View>
        </NeoCard>

                <NeoCard className="mb-4">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Split</Text>
            <View className="flex-row rounded-xl border border-slate-200 bg-slate-100 p-1">
              {(['equal', 'custom'] as const).map((type) => {
                const on = vm.splitType === type;
                return (
                  <Pressable
                    key={type}
                    onPress={() => vm.setSplitType(type)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    className={`min-h-[36px] justify-center rounded-lg px-3 ${on ? 'bg-slate-900' : ''}`}
                  >
                    <Text className={`text-xs font-extrabold ${on ? 'text-lime-400' : 'text-slate-600'}`}>
                      {type === 'equal' ? 'Equally' : 'Custom'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="gap-2">
            {vm.members.map((m, i) => {
              const isOn = vm.selected.includes(m.id);
              return (
                <View
                  key={m.id}
                  className="flex-row items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-2.5"
                >
                  <Pressable
                    onPress={() => vm.toggleMember(m.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isOn }}
                    accessibilityLabel={m.name}
                    className="min-h-[44px] flex-1 flex-row items-center gap-2"
                  >
                    <View
                      className={`h-6 w-6 items-center justify-center rounded-lg border-2 border-slate-900 ${
                        isOn ? 'bg-lime-400' : 'bg-white'
                      }`}
                    >
                      {isOn && <Ionicons name="checkmark" size={14} color={colors.dark} />}
                    </View>
                    <Avatar name={m.name} index={i} size="sm" />
                    <Text className={`text-sm font-bold ${isOn ? 'text-slate-800' : 'text-slate-400 line-through'}`}>
                      {m.name}
                    </Text>
                  </Pressable>

                  {isOn && vm.splitType === 'custom' ? (
                    <TextInput
                      className="w-24 rounded-xl border-2 border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs font-extrabold text-slate-900"
                      placeholder="0"
                      placeholderTextColor={colors.muted}
                      keyboardType="decimal-pad"
                      value={vm.customAmounts[m.id] ?? ''}
                      onChangeText={(v) => vm.setCustomAmount(m.id, v)}
                      accessibilityLabel={`${m.name} share`}
                    />
                  ) : (
                    <Text className={`text-xs font-extrabold ${isOn ? 'text-slate-900' : 'text-slate-400'}`}>
                      {isOn && vm.preview[m.id] !== undefined ? `EGP ${vm.preview[m.id].toFixed(2)}` : '—'}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        </NeoCard>

        <NeoCard className="mb-4">
          <View className="mb-2 flex-row items-center gap-1.5">
            <Ionicons name="receipt" size={14} color={colors.dark} />
            <Text className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Receipt</Text>
          </View>

          {vm.receiptUri && (
            <View className="mb-2 overflow-hidden rounded-2xl border-2 border-slate-900">
              <Image source={{ uri: vm.receiptUri }} className="h-40 w-full" resizeMode="cover" />
              <Pressable
                onPress={vm.removeReceipt}
                accessibilityRole="button"
                accessibilityLabel="Remove receipt photo"
                className="absolute right-2 top-2 min-h-[36px] justify-center rounded-xl bg-rose-600 px-3"
              >
                <Text className="text-xs font-bold text-white">Remove</Text>
              </Pressable>
            </View>
          )}

          {vm.scanning ? (
            // One full-width box while the photo is being read, so nothing can be pressed twice.
            <View
              accessibilityRole="progressbar"
              accessibilityLabel="Reading receipt"
              accessibilityState={{ disabled: true, busy: true }}
              className="min-h-[56px] flex-row items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-400 bg-slate-100 opacity-60"
            >
              <ActivityIndicator color={colors.dark} />
              <Text className="text-xs font-bold text-slate-700">Reading receipt...</Text>
            </View>
          ) : (
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => vm.scanReceipt('camera')}
                accessibilityRole="button"
                accessibilityLabel="Take a photo of the receipt with the camera"
                className="min-h-[56px] flex-1 flex-row items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-400 bg-slate-100"
              >
                <Ionicons name="camera" size={18} color={colors.dark} />
                <Text className="text-xs font-bold text-slate-700">Camera</Text>
              </Pressable>
              <Pressable
                onPress={() => vm.scanReceipt('library')}
                accessibilityRole="button"
                accessibilityLabel="Choose a receipt photo from the gallery"
                className="min-h-[56px] flex-1 flex-row items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-400 bg-slate-100"
              >
                <Ionicons name="images" size={18} color={colors.dark} />
                <Text className="text-xs font-bold text-slate-700">Gallery</Text>
              </Pressable>
            </View>
          )}

          {vm.notice && (
            <View className="mt-2 flex-row items-start gap-2 rounded-2xl border-2 border-slate-900 bg-lime-100 p-3">
              <Ionicons name="information-circle" size={16} color={colors.dark} />
              <Text className="flex-1 text-xs font-bold text-slate-900">{vm.notice}</Text>
            </View>
          )}

          {vm.cameraBlocked && (
            <NeoButton
              label="Open settings"
              variant="white"
              small
              onPress={() => Linking.openSettings()}
              className="mt-2"
            />
          )}
        </NeoCard>

      </ScrollView>

            <View className="px-4 pb-8 pt-2">
        {vm.error && (
          <View className="mb-2">
            <ErrorBox message={vm.error} />
          </View>
        )}
        <NeoButton
          label={vm.isEdit ? 'Save changes' : 'Save expense'}
          onPress={onSave}
          loading={vm.saving}
          disabled={vm.scanning}
        />
      </View>
    </View>
  );
}