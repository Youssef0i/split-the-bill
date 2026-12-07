// VIEW: every payment in a group, newest first. Each one can be edited or deleted (new neo design).
import React from 'react';
import { FlatList, Modal, Pressable, Text, View } from 'react-native';
import type { RootStackScreenProps } from '@/navigation/types';
import { usePaymentHistory } from '../hooks/usePaymentHistory';
import { ErrorView, Loader } from '@/components/ui/StateViews';
import { ErrorBox, NeoButton, NeoCard, neoShadow, neoShadowSm } from '@/components/ui/Neo';
import { formatMoney } from '@/theme/tokens';

type Props = RootStackScreenProps<'PaymentHistory'>;

export default function PaymentHistoryScreen({ route, navigation }: Props) {
  const groupId = route.params.groupId;
  const vm = usePaymentHistory(groupId);

  if (vm.status === 'loading') return <Loader message="Loading payments..." />;
  if (vm.status === 'error') return <ErrorView message={vm.error ?? ''} onRetry={vm.reload} />;
  if (!vm.group) return <ErrorView message="This group was not found." />;

  // The payment waiting in the delete pop-up (if any).
  const confirming = vm.payments.find((p) => p.id === vm.confirmingId);

  const header = (
    <View className="gap-4">
      {/* Summary strip */}
      <View className="flex-row gap-3">
        <View className="flex-1 rounded-3xl border-2 border-slate-900 bg-white p-3.5" style={neoShadowSm}>
          <Text className="text-[11px] font-bold text-slate-500">Total payments</Text>
          <Text className="mt-0.5 text-xl font-extrabold text-slate-900">{vm.payments.length}</Text>
        </View>
        <View className="flex-1 rounded-3xl border-2 border-slate-900 bg-white p-3.5" style={neoShadowSm}>
          <Text className="text-[11px] font-bold text-slate-500">Total settled</Text>
          <Text className="mt-0.5 text-xl font-extrabold text-emerald-600" numberOfLines={1}>
            {formatMoney(vm.totalPaid)}
          </Text>
        </View>
      </View>
      {vm.deleteError ? <ErrorBox message={vm.deleteError} /> : null}
    </View>
  );

  const empty = (
    <View className="items-center rounded-3xl border-2 border-dashed border-slate-300 bg-white p-8">
      <Text className="text-4xl">💸</Text>
      <Text className="mt-2 text-base font-extrabold text-slate-900">No payments recorded yet</Text>
      <Text className="mt-1 text-center text-xs text-slate-500">
        When members pay back with InstaPay or cash, the payments will show up here.
      </Text>
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={vm.payments}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={{ marginBottom: 16 }}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={() => <View className="h-3" />}
        contentContainerClassName="px-4 pb-10 pt-3"
        renderItem={({ item }) => {
          const date = new Date(item.createdAt).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
          return (
            <NeoCard small>
              <View className="flex-row items-start justify-between gap-2">
                <View className="flex-1">
                  <Text className="text-sm font-extrabold text-slate-900">
                    <Text className="text-violet-700">{vm.memberName(item.from)}</Text> paid{' '}
                    <Text className="text-emerald-700">{vm.memberName(item.to)}</Text>
                  </Text>
                  <View className="mt-1 flex-row items-center gap-2">
                    {item.note ? (
                      <View className="rounded-lg bg-slate-100 px-2 py-0.5">
                        <Text className="text-[11px] font-bold text-slate-700">{item.note}</Text>
                      </View>
                    ) : null}
                    <Text className="text-[11px] font-medium text-slate-400">{date}</Text>
                  </View>
                </View>
                <Text className="text-base font-extrabold text-emerald-600">{formatMoney(item.amount)}</Text>
              </View>

              {/* Edit & delete */}
              <View className="mt-3 flex-row items-center justify-end gap-2 border-t border-slate-100 pt-3">
                <Pressable
                  onPress={() => navigation.navigate('SettleUp', { groupId, paymentId: item.id })}
                  accessibilityRole="button"
                  accessibilityLabel="Edit payment"
                  className="rounded-xl bg-slate-100 px-3 py-1.5 active:opacity-70"
                >
                  <Text className="text-xs font-bold text-slate-800">✏️ Edit</Text>
                </Pressable>
                <Pressable
                  onPress={() => vm.onDeletePress(item.id)}
                  accessibilityRole="button"
                  accessibilityLabel="Delete payment"
                  className="rounded-xl bg-rose-50 px-3 py-1.5 active:opacity-70"
                >
                  <Text className="text-xs font-bold text-rose-600">🗑️ Delete</Text>
                </Pressable>
              </View>
            </NeoCard>
          );
        }}
      />

      {/* Delete confirmation: first tap opens it, "Yes, delete" deletes (same as Delete group). */}
      <Modal visible={Boolean(confirming)} transparent animationType="fade" onRequestClose={vm.cancelDelete}>
        <View className="flex-1 justify-end bg-slate-950/60 p-4">
          <View className="rounded-3xl border-2 border-slate-900 bg-white p-5" style={neoShadow}>
            <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-rose-100">
              <Text className="text-2xl">🗑️</Text>
            </View>
            <Text className="text-lg font-extrabold text-slate-900">Delete this payment?</Text>
            <Text className="mb-5 mt-1 text-sm text-slate-500">
              {confirming
                ? `${vm.memberName(confirming.from)} paid ${vm.memberName(confirming.to)} ${formatMoney(confirming.amount)}. `
                : ''}
              The balances will be updated.
            </Text>
            <View className="flex-row gap-3">
              <Pressable
                onPress={vm.cancelDelete}
                className="flex-1 items-center rounded-2xl bg-slate-100 px-4 py-3 active:opacity-70"
              >
                <Text className="text-sm font-bold text-slate-800">Cancel</Text>
              </Pressable>
              <NeoButton
                label="Yes, delete"
                variant="danger"
                onPress={() => confirming && vm.onDeletePress(confirming.id)}
                className="flex-1 py-3"
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}