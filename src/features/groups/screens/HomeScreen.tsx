// VIEW: the list of groups. All logic lives in useGroups (ViewModel).
import React from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RootStackScreenProps } from '@/navigation/types';
import { useGroups } from '../hooks/useGroups';
import { ErrorView, Loader } from '@/components/ui/StateViews';
import { NeoButton, NeoCard, neoShadow, neoShadowSm } from '@/components/ui/Neo';
import Avatar from '@/components/ui/Avatar';
import { formatMoney } from '@/theme/tokens';

type Props = RootStackScreenProps<'Home'>;

export default function HomeScreen({ navigation }: Props) {
  // All data comes from the ViewModel.
  const { groups, summary, status, error, reload } = useGroups();
  const openCreate = () => navigation.navigate('CreateGroup');

  // 3 states: loading, error, or the list.
  if (status === 'loading') return <Loader message="Loading your groups..." />;
  if (status === 'error') return <ErrorView message={error ?? ''} onRetry={reload} />;

  const header = (
    <View className="gap-5">
      {/* Brand bar */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <View
            className="h-10 w-10 items-center justify-center rounded-2xl border-2 border-slate-900 bg-lime-400"
            style={neoShadowSm}
          >
            <Text className="text-lg">💸</Text>
          </View>
          <View>
            <Text className="text-xl font-extrabold text-slate-900">Split the Bill</Text>
            <Text className="text-[11px] font-semibold text-slate-500">Fair share, every time</Text>
          </View>
        </View>
        <NeoButton label="＋ New group" variant="dark" small onPress={openCreate} />
      </View>

      {/* Summary of all groups */}
      <View className="rounded-3xl border-2 border-slate-900 bg-slate-900 p-5" style={neoShadow}>
        <View className="self-start rounded-full bg-white/10 px-2.5 py-1">
          <Text className="text-[11px] font-bold text-lime-300">📈 Total spent across groups</Text>
        </View>
        <Text className="mt-2 text-3xl font-extrabold text-white">{formatMoney(summary.total)}</Text>
        <View className="mt-4 flex-row gap-3 border-t border-slate-800 pt-4">
          <View className="flex-1 rounded-2xl bg-slate-800 p-3">
            <Text className="text-[11px] font-medium text-slate-400">Active groups</Text>
            <Text className="mt-0.5 text-lg font-extrabold text-lime-400">{summary.groupCount}</Text>
          </View>
          <View className="flex-1 rounded-2xl bg-slate-800 p-3">
            <Text className="text-[11px] font-medium text-slate-400">Total expenses</Text>
            <Text className="mt-0.5 text-lg font-extrabold text-violet-300">{summary.expenseCount}</Text>
          </View>
        </View>
      </View>

      {groups.length > 0 && (
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-extrabold uppercase tracking-wider text-slate-800">Your groups</Text>
          <Text className="text-xs font-bold text-slate-400">{groups.length} total</Text>
        </View>
      )}
    </View>
  );

  // Shown when there are no groups yet.
  const empty = (
    <View className="mt-4 items-center rounded-3xl border-2 border-dashed border-slate-300 bg-white p-7">
      <View className="h-16 w-16 items-center justify-center rounded-3xl bg-violet-100">
        <Text className="text-3xl">🧾</Text>
      </View>
      <Text className="mt-3 text-base font-extrabold text-slate-900">No groups yet!</Text>
      <Text className="mt-2 text-center text-xs leading-5 text-slate-500">
        Going to Dahab, Sahel, or just splitting Friday shawarma? Start your first group now.
      </Text>
      <NeoButton label="⊕ Create your first group" small onPress={openCreate} className="mt-4" />
    </View>
  );

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      {/* List of group cards; "empty" shows when there are none. */}
      <FlatList
        data={groups}
        keyExtractor={(g) => g.id}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerClassName="px-4 pb-8 pt-2"
        ItemSeparatorComponent={() => <View className="h-3" />}
        ListHeaderComponentStyle={{ marginBottom: 12 }}
        renderItem={({ item }) => (
          <NeoCard small onPress={() => navigation.navigate('GroupDetails', { groupId: item.id })}>
            <View className="flex-row items-start justify-between gap-2">
              <View className="flex-1">
                <Text className="text-base font-extrabold text-slate-900">{item.name}</Text>
                <Text className="mt-0.5 text-xs font-medium text-slate-500">
                  {item.members.length} members • {item.expenseCount}{' '}
                  {item.expenseCount === 1 ? 'expense' : 'expenses'}
                </Text>
                {/* Place name, only if the group has one. */}
                {item.location?.label && (
                  <Text className="mt-0.5 text-xs text-slate-400" numberOfLines={1}>
                    📍 {item.location.label}
                  </Text>
                )}
              </View>
              <View className="rounded-xl border border-lime-300 bg-lime-100 px-2.5 py-1">
                <Text className="text-xs font-extrabold text-slate-900">{formatMoney(item.total)}</Text>
              </View>
            </View>

            <View className="mt-4 flex-row items-center justify-between border-t border-slate-100 pt-3">
              <View className="flex-row">
                {item.members.slice(0, 5).map((m, i) => (
                  <View key={m.id} className={i === 0 ? '' : '-ml-2'}>
                    <Avatar name={m.name} index={i} />
                  </View>
                ))}
              </View>
              <Text className="text-xs font-bold text-violet-600">Open →</Text>
            </View>
          </NeoCard>
        )}
      />
    </SafeAreaView>
  );
}
