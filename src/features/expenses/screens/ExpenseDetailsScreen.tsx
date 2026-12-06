// VIEW: one expense — amount, who paid, each member's share and the receipt photo.
import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { RootStackScreenProps } from '@/navigation/types';
import { useExpenseDetails } from '../hooks/useExpenseDetails';
import { ErrorView, Loader } from '@/components/ui/StateViews';
import Avatar from '@/components/ui/Avatar';
import { ErrorBox, NeoButton, NeoCard } from '@/components/ui/Neo';
import { categoryTint } from '@/lib/categories';
import { colors, formatMoney } from '@/theme/tokens';

type Props = RootStackScreenProps<'ExpenseDetails'>;

const categoryIcon: Record<string, keyof typeof Ionicons.glyphMap> = {
  Food: 'restaurant',
  Transport: 'car',
  Stay: 'bed',
  Shopping: 'bag-handle',
  Other: 'sparkles',
};

const sectionLabel = 'text-[11px] font-extrabold uppercase tracking-wider text-slate-500';

export default function ExpenseDetailsScreen({ route, navigation }: Props) {
  const vm = useExpenseDetails(route.params.expenseId);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [showFull, setShowFull] = useState(false);

  useEffect(() => {
    if (vm.expense) navigation.setOptions({ title: vm.expense.title });
  }, [vm.expense, navigation]);

  if (vm.status === 'loading') return <Loader />;
  if (!vm.expense) return <ErrorView message="This expense was not found. It may have been deleted." />;

  const e = vm.expense;
  const category = e.category ?? 'Other';
  const date = new Date(e.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const onDelete = async () => {
    const deleted = await vm.onDeletePress();
    if (deleted) navigation.goBack();
  };

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="px-4 pb-6 pt-2">
        {/* Summary */}
        <NeoCard className="mb-4 items-center py-6">
          <View
            className={`flex-row items-center gap-1.5 rounded-full border px-3 py-1 ${
              categoryTint[category] ?? categoryTint.Other
            }`}
          >
            <Ionicons name={categoryIcon[category] ?? 'sparkles'} size={14} color={colors.dark} />
            <Text className="text-xs font-extrabold text-slate-900">{category}</Text>
          </View>
          <Text className="mt-3 text-xl font-extrabold text-slate-900">{e.title}</Text>
          <Text className="mt-1 text-4xl font-extrabold text-slate-900">{formatMoney(e.amount)}</Text>
          <View className="mt-3 flex-row items-center gap-2">
            <Avatar name={vm.memberName(e.paidBy)} index={vm.memberIndex(e.paidBy)} size="sm" />
            <Text className="text-xs font-semibold text-slate-500">
              Paid by <Text className="font-extrabold text-slate-900">{vm.memberName(e.paidBy)}</Text> · {date}
            </Text>
          </View>
        </NeoCard>

        {/* Split */}
        <NeoCard className="mb-4">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className={sectionLabel}>Split breakdown</Text>
            <View className="rounded-lg bg-slate-900 px-2.5 py-1">
              <Text className="text-xs font-extrabold text-lime-400">
                {e.splitType === 'equal' ? 'Equally' : 'Custom'}
              </Text>
            </View>
          </View>
          {e.shares.map((s, i) => (
            <View
              key={s.memberId}
              className={`flex-row items-center gap-3 py-2.5 ${i > 0 ? 'border-t border-slate-100' : ''}`}
            >
              <Avatar name={vm.memberName(s.memberId)} index={vm.memberIndex(s.memberId)} size="sm" />
              <Text className="flex-1 text-sm font-bold text-slate-800">{vm.memberName(s.memberId)}</Text>
              <Text className="text-sm font-extrabold text-slate-900">{formatMoney(s.amount)}</Text>
            </View>
          ))}
        </NeoCard>

        {/* Receipt */}
        {e.receiptUri && (
          <NeoCard className="mb-4">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className={sectionLabel}>Receipt</Text>
              {!photoFailed && (
                <Pressable
                  onPress={() => setShowFull(true)}
                  accessibilityRole="button"
                  accessibilityLabel="View full receipt photo"
                  className="min-h-[36px] flex-row items-center gap-1 px-1"
                >
                  <Ionicons name="expand" size={14} color={colors.dark} />
                  <Text className="text-xs font-extrabold text-slate-900">View full</Text>
                </Pressable>
              )}
            </View>
            {photoFailed ? (
              <View className="flex-row items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-4">
                <Ionicons name="image-outline" size={18} color={colors.muted} />
                <Text className="flex-1 text-xs font-bold text-slate-500">
                  Receipt photo not available. It may have been deleted from the phone.
                </Text>
              </View>
            ) : (
              <Pressable onPress={() => setShowFull(true)} accessibilityRole="imagebutton" accessibilityLabel="Receipt photo">
                <Image
                  source={{ uri: e.receiptUri }}
                  className="h-44 w-full rounded-2xl"
                  resizeMode="cover"
                  onError={() => setPhotoFailed(true)}
                />
              </Pressable>
            )}
          </NeoCard>
        )}

        {vm.error && <ErrorBox message={vm.error} />}
      </ScrollView>

      {/* Actions */}
      <View className="px-4 pb-8 pt-2">
        {vm.confirming ? (
          <>
            <Text className="mb-2 text-center text-sm font-bold text-rose-600">
              Delete this expense? Balances will be recalculated.
            </Text>
            <View className="flex-row gap-3">
              <NeoButton label="Cancel" variant="white" onPress={vm.cancelDelete} className="flex-1" />
              <NeoButton label="Yes, delete" variant="danger" loading={vm.deleting} onPress={onDelete} className="flex-1" />
            </View>
          </>
        ) : (
          <View className="flex-row gap-3">
            <NeoButton
              label="Edit expense"
              onPress={() => navigation.navigate('AddExpense', { groupId: e.groupId, expenseId: e.id })}
              className="flex-1"
            />
            <NeoButton label="Delete" variant="danger" onPress={onDelete} className="flex-1" />
          </View>
        )}
      </View>

      {/* Full receipt photo */}
      <Modal visible={showFull} transparent animationType="fade" onRequestClose={() => setShowFull(false)}>
        <View className="flex-1 justify-center bg-black/90 p-4">
          <Pressable
            onPress={() => setShowFull(false)}
            accessibilityRole="button"
            accessibilityLabel="Close receipt photo"
            className="absolute right-4 top-14 z-10 h-11 w-11 items-center justify-center rounded-full bg-white/20"
          >
            <Ionicons name="close" size={22} color="white" />
          </Pressable>
          {e.receiptUri && <Image source={{ uri: e.receiptUri }} className="h-[80%] w-full" resizeMode="contain" />}
        </View>
      </Modal>
    </View>
  );
}