// VIEW: spending statistics for one group.
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { RootStackScreenProps } from '@/navigation/types';
import { useStatistics } from '../hooks/useStatistics';
import { ErrorView, Loader } from '@/components/ui/StateViews';
import Avatar from '@/components/ui/Avatar';
import { NeoCard } from '@/components/ui/Neo';
import { colors, formatMoney } from '@/theme/tokens';

type Props = RootStackScreenProps<'Statistics'>;

const categoryIcon: Record<string, keyof typeof Ionicons.glyphMap> = {
  Food: 'restaurant',
  Transport: 'car',
  Stay: 'bed',
  Shopping: 'bag-handle',
  Other: 'sparkles',
};

// Bar color for each category, so the chart is easy to read.
const categoryBar: Record<string, string> = {
  Food: 'bg-orange-500',
  Transport: 'bg-sky-500',
  Stay: 'bg-violet-600',
  Shopping: 'bg-pink-500',
  Other: 'bg-slate-500',
};

const sectionLabel = 'mb-3 text-[11px] font-extrabold uppercase tracking-wider text-slate-500';

export default function StatisticsScreen({ route }: Props) {
  const vm = useStatistics(route.params.groupId);

  if (vm.status === 'loading') return <Loader message="Calculating statistics..." />;
  if (vm.status === 'error') return <ErrorView message={vm.error ?? ''} onRetry={vm.reload} />;
  if (!vm.group) return <ErrorView message="This group was not found." />;

  if (vm.count === 0) {
    return (
      <View className="flex-1 bg-background px-4 pt-6">
        <View className="items-center rounded-3xl border-2 border-dashed border-slate-300 bg-white p-8">
          <View className="mb-3 h-14 w-14 items-center justify-center rounded-2xl border-2 border-slate-900 bg-lime-200">
            <Ionicons name="bar-chart" size={26} color={colors.dark} />
          </View>
          <Text className="text-base font-extrabold text-slate-900">No stats yet</Text>
          <Text className="mt-1 text-center text-xs text-slate-500">
            Add a few expenses and your spending breakdown will show up here.
          </Text>
        </View>
      </View>
    );
  }

  const topPaid = vm.byPayer[0]?.paid ?? 0;

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-4 pb-10 pt-2">
      {/* Summary numbers */}
      <View className="mb-4 flex-row gap-2">
        {[
          { label: 'Total', value: formatMoney(vm.total) },
          { label: 'Per person', value: formatMoney(vm.perPerson) },
          { label: 'Expenses', value: String(vm.count) },
        ].map((s) => (
          <NeoCard key={s.label} small className="flex-1 items-center px-2 py-3">
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">{s.label}</Text>
            <Text className="mt-1 text-sm font-extrabold text-slate-900" numberOfLines={1}>
              {s.value}
            </Text>
          </NeoCard>
        ))}
      </View>

      {/* Biggest expense */}
      {vm.biggest && (
        <View className="mb-4 flex-row items-center justify-between rounded-3xl border-2 border-slate-900 bg-slate-900 p-4">
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-1">
              <Ionicons name="trophy" size={14} color="#A3E635" />
              <Text className="text-[10px] font-extrabold uppercase tracking-wider text-lime-400">Biggest expense</Text>
            </View>
            <Text className="mt-1 text-base font-extrabold text-white" numberOfLines={1}>
              {vm.biggest.title}
            </Text>
            <Text className="text-xs text-slate-400">{vm.biggest.category ?? 'Other'}</Text>
          </View>
          <View className="rounded-2xl bg-lime-400 px-3 py-2">
            <Text className="text-sm font-extrabold text-slate-950">{formatMoney(vm.biggest.amount)}</Text>
          </View>
        </View>
      )}

      {/* By category */}
      <NeoCard className="mb-4">
        <Text className={sectionLabel}>Spending by category</Text>
        <View className="gap-4">
          {vm.byCategory.map((c) => (
            <View key={c.category}>
              <View className="mb-1.5 flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name={categoryIcon[c.category] ?? 'sparkles'} size={14} color={colors.dark} />
                  <Text className="text-xs font-extrabold text-slate-800">{c.category}</Text>
                </View>
                <Text className="text-xs font-extrabold text-slate-900">
                  {formatMoney(c.amount)} <Text className="text-slate-400">({Math.round(c.percent * 100)}%)</Text>
                </Text>
              </View>
              <View className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <View
                  className={`h-2.5 rounded-full ${categoryBar[c.category] ?? 'bg-slate-500'}`}
                  style={{ width: `${Math.max(4, c.percent * 100)}%` }}
                />
              </View>
            </View>
          ))}
        </View>
      </NeoCard>

      {/* Who paid most */}
      <NeoCard>
        <Text className={sectionLabel}>Who paid most</Text>
        <View className="gap-4">
          {vm.byPayer.map((p, i) => {
            const width = topPaid > 0 ? (p.paid / topPaid) * 100 : 0;
            return (
              <View key={p.id}>
                <View className="mb-1.5 flex-row items-center gap-2">
                  <Avatar name={p.name} index={p.index} size="sm" />
                  <Text className="flex-1 text-xs font-extrabold text-slate-800">{p.name}</Text>
                  {i === 0 && p.paid > 0 && (
                    <View className="rounded-lg bg-lime-200 px-2 py-0.5">
                      <Text className="text-[10px] font-extrabold text-slate-900">TOP</Text>
                    </View>
                  )}
                  <Text className="text-xs font-extrabold text-slate-900">{formatMoney(p.paid)}</Text>
                </View>
                <View className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <View className="h-2.5 rounded-full bg-slate-900" style={{ width: `${Math.max(p.paid > 0 ? 4 : 0, width)}%` }} />
                </View>
              </View>
            );
          })}
        </View>
      </NeoCard>
    </ScrollView>
  );
}