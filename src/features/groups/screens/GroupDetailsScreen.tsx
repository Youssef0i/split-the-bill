// VIEW: one group — summary, location, members' balances and its expenses.
import React, { useEffect } from 'react';
import { FlatList, Modal, Pressable, Text, View } from 'react-native';
import type { RootStackScreenProps } from '@/navigation/types';
import { useGroupDetails } from '../hooks/useGroupDetails';
import { ErrorView, Loader } from '@/components/ui/StateViews';
import { NeoButton, NeoCard, neoShadow, neoShadowSm } from '@/components/ui/Neo';
import Avatar from '@/components/ui/Avatar';
import { categoryEmoji, categoryTint } from '@/lib/categories';
import { formatMoney } from '@/theme/tokens';

type Props = RootStackScreenProps<'GroupDetails'>;

const sectionClass = 'text-xs font-extrabold uppercase tracking-wider text-slate-500';

export default function GroupDetailsScreen({ route, navigation }: Props) {
  // Data and actions come from the ViewModel.
  const vm = useGroupDetails(route.params.groupId);
  const { group, expenses, balances, memberName, total, status, error, reload } = vm;

  // Show the group name in the header.
  useEffect(() => {
    if (group) navigation.setOptions({ title: group.name });
  }, [group, navigation]);

  if (status === 'loading') return <Loader message="Loading group..." />;
  if (status === 'error') return <ErrorView message={error ?? ''} onRetry={reload} />;
  if (!group) return <ErrorView message="This group was not found." />;

  // First tap opens the confirm box, "Yes, delete" deletes.
  const onDelete = async () => {
    const deleted = await vm.onDeletePress();
    if (deleted) navigation.goBack();
  };

  // Total divided by the number of members.
  const perPerson = group.members.length ? total / group.members.length : 0;
  const goTo = (screen: 'Balances' | 'Statistics' | 'PaymentHistory') =>
    navigation.navigate(screen, { groupId: group.id });

  const header = (
    <View className="gap-4">
      {/* Summary card */}
      <View className="rounded-3xl border-2 border-slate-900 bg-violet-600 p-4" style={neoShadow}>
        <View className="flex-row gap-2">
          {[
            { label: 'Total', value: formatMoney(total), color: 'text-white' },
            { label: 'Per person', value: formatMoney(perPerson), color: 'text-lime-300' },
            { label: 'Expenses', value: String(expenses.length), color: 'text-white' },
          ].map((s) => (
            <View key={s.label} className="flex-1 items-center rounded-2xl bg-white/10 p-2.5">
              <Text className="text-[10px] font-bold uppercase tracking-wider text-violet-200">{s.label}</Text>
              <Text className={`mt-0.5 text-sm font-extrabold ${s.color}`} numberOfLines={1}>
                {s.value}
              </Text>
            </View>
          ))}
        </View>

        {/* Location (only if the group has one) — opens Google Maps */}
        {group.location && (
          <View className="mt-3 flex-row items-center justify-between gap-2 border-t border-white/15 pt-3">
            <Text className="flex-1 text-xs font-medium text-violet-100" numberOfLines={1}>
              📍 {group.location.label ??
                `${group.location.latitude.toFixed(4)}, ${group.location.longitude.toFixed(4)}`}
            </Text>
            <Pressable
              onPress={vm.openLocation}
              accessibilityRole="button"
              className="rounded-xl bg-lime-400 px-2.5 py-1 active:opacity-80"
            >
              <Text className="text-[11px] font-extrabold text-slate-950">Open in Maps ↗</Text>
            </Pressable>
          </View>
        )}
      </View>
      {/* Error if Maps could not open. */}
      {vm.mapError && <Text className="text-sm font-semibold text-rose-600">{vm.mapError}</Text>}

      {/* Quick links */}
      <View className="flex-row gap-2.5">
        {[
          { label: '⚖️ Balances', onPress: () => goTo('Balances') },
          { label: '📊 Stats', onPress: () => goTo('Statistics') },
          { label: '🕘 History', onPress: () => goTo('PaymentHistory') },
        ].map((link) => (
          <Pressable
            key={link.label}
            onPress={link.onPress}
            accessibilityRole="button"
            className="flex-1 items-center rounded-2xl border-2 border-slate-900 bg-white py-2.5 active:bg-lime-50"
            style={neoShadowSm}
          >
            <Text className="text-xs font-extrabold text-slate-900">{link.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Member balances */}
      <NeoCard small>
        <Text className={`${sectionClass} mb-2`}>Member balances</Text>
        {group.members.map((m, i) => {
          // + gets money back (green), − owes (red), 0 = Settled.
          const b = balances[m.id] ?? 0;
          const badge =
            b > 0
              ? { text: `+${formatMoney(b)}`, box: 'bg-emerald-100', color: 'text-emerald-800' }
              : b < 0
                ? { text: `−${formatMoney(-b)}`, box: 'bg-rose-100', color: 'text-rose-700' }
                : { text: 'Settled', box: 'bg-slate-100', color: 'text-slate-600' };
          return (
            <View key={m.id} className="flex-row items-center justify-between py-1.5">
              <View className="flex-row items-center gap-2.5">
                <Avatar name={m.name} index={i} />
                <Text className="text-sm font-bold text-slate-800">{m.name}</Text>
              </View>
              <View className={`rounded-xl px-2.5 py-1 ${badge.box}`}>
                <Text className={`text-xs font-extrabold ${badge.color}`}>{badge.text}</Text>
              </View>
            </View>
          );
        })}
      </NeoCard>

      {/* Expenses title + add button */}
      <View className="flex-row items-center justify-between pt-1">
        <Text className="text-sm font-extrabold uppercase tracking-wider text-slate-900">Expenses</Text>
        <NeoButton
          label="＋ Add expense"
          small
          onPress={() => navigation.navigate('AddExpense', { groupId: group.id })}
        />
      </View>
    </View>
  );

  const empty = (
    <View className="items-center rounded-3xl border-2 border-dashed border-slate-300 bg-white p-6">
      <Text className="text-3xl">🍕</Text>
      <Text className="mt-2 text-sm font-extrabold text-slate-800">No expenses recorded yet</Text>
      <Text className="mt-1 text-center text-xs text-slate-500">
        Tap “Add expense” when someone pays for food, rides or tickets.
      </Text>
    </View>
  );

  // Bottom: delete link, plus an error if deleting failed.
  const footer = (
    <View className="items-center pb-2 pt-6">
      {vm.deleteError && <Text className="mb-2 text-sm text-rose-600">{vm.deleteError}</Text>}
      <Pressable onPress={onDelete} accessibilityRole="button" className="active:opacity-60">
        <Text className="text-xs font-bold text-rose-600">🗑️ Delete group</Text>
      </Pressable>
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <FlatList
        data={expenses}
        keyExtractor={(e) => e.id}
        ListHeaderComponent={header}
        ListHeaderComponentStyle={{ marginBottom: 12 }}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        ItemSeparatorComponent={() => <View className="h-2.5" />}
        contentContainerClassName="px-4 pb-6 pt-3"
        renderItem={({ item }) => {
          const category = item.category ?? 'Other';
          return (
            <NeoCard
              small
              className="flex-row items-center justify-between gap-3 p-3.5"
              onPress={() => navigation.navigate('ExpenseDetails', { expenseId: item.id })}
            >
              <View className="flex-1 flex-row items-center gap-3">
                <View
                  className={`h-11 w-11 items-center justify-center rounded-2xl border ${categoryTint[category] ?? categoryTint.Other}`}
                >
                  <Text className="text-xl">{categoryEmoji[category] ?? '💸'}</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-extrabold text-slate-900" numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text className="mt-0.5 text-xs font-medium text-slate-500">
                    Paid by <Text className="font-bold text-slate-700">{memberName(item.paidBy)}</Text> •{' '}
                    {item.splitType === 'equal' ? 'Equally' : 'Custom'}
                  </Text>
                </View>
              </View>
              <View className="items-end">
                <Text className="text-sm font-extrabold text-slate-900">{formatMoney(item.amount)}</Text>
                <Text className="text-[10px] font-bold text-slate-400">
                  {new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </Text>
              </View>
            </NeoCard>
          );
        }}
      />

      {/* Delete confirmation */}
      <Modal visible={vm.confirmingDelete} transparent animationType="fade" onRequestClose={vm.cancelDelete}>
        <View className="flex-1 justify-end bg-slate-950/60 p-4">
          <View className="rounded-3xl border-2 border-slate-900 bg-white p-5" style={neoShadow}>
            <View className="mb-3 h-12 w-12 items-center justify-center rounded-2xl bg-rose-100">
              <Text className="text-2xl">🗑️</Text>
            </View>
            <Text className="text-lg font-extrabold text-slate-900">Delete this group?</Text>
            <Text className="mb-5 mt-1 text-sm text-slate-500">
              “{group.name}” with all its expenses, balances and payments will be deleted.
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
                loading={vm.deleting}
                onPress={onDelete}
                className="flex-1 py-3"
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
