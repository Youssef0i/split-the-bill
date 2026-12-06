// VIEW: suggested payments, every member's balance, and an AI summary (new neo design).
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import type { RootStackScreenProps } from '@/navigation/types';
import { useBalances } from '../hooks/useBalances';
import { ErrorView, Loader } from '@/components/ui/StateViews';
import { ErrorBox, NeoButton, NeoCard, neoShadow } from '@/components/ui/Neo';
import Avatar from '@/components/ui/Avatar';
import { formatMoney } from '@/theme/tokens';

type Props = RootStackScreenProps<'Balances'>;

const sectionClass = 'text-xs font-extrabold uppercase tracking-wider text-slate-500';

export default function BalancesScreen({ route, navigation }: Props) {
  const groupId = route.params.groupId;
  const vm = useBalances(groupId);

  if (vm.status === 'loading') return <Loader message="Calculating settlements..." />;
  if (vm.status === 'error') return <ErrorView message={vm.error ?? ''} onRetry={vm.reload} />;
  if (!vm.group) return <ErrorView message="This group was not found." />;

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-3">
        {/* Suggested payments, or a celebration when nobody owes anything */}
        {vm.allSettled ? (
          <View className="items-center rounded-3xl border-2 border-slate-900 bg-lime-300 p-6" style={neoShadow}>
            <Text className="text-4xl">🎉</Text>
            <Text className="mt-2 text-lg font-extrabold text-slate-950">Everyone is settled up!</Text>
            <Text className="mt-1 text-center text-xs font-semibold text-slate-800">
              Zero debts remaining in {vm.group.name}. Clean slate!
            </Text>
          </View>
        ) : (
          <NeoCard>
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-xs font-extrabold uppercase tracking-wider text-violet-700">
                ⚡ Suggested payments
              </Text>
              <Text className="text-[11px] font-bold text-slate-400">
                {vm.transfers.length} {vm.transfers.length === 1 ? 'transfer' : 'transfers'}
              </Text>
            </View>
            <View className="gap-2.5">
              {vm.transfers.map((t) => (
                <View
                  key={`${t.from}-${t.to}`}
                  className="flex-row items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3"
                >
                  <View className="flex-1">
                    <Text className="text-xs font-extrabold text-slate-900" numberOfLines={1}>
                      <Text className="text-rose-600">{vm.memberName(t.from)}</Text> pays{' '}
                      <Text className="text-emerald-700">{vm.memberName(t.to)}</Text>
                    </Text>
                    <Text className="mt-0.5 text-sm font-extrabold text-slate-900">{formatMoney(t.amount)}</Text>
                  </View>
                  <NeoButton
                    label="Mark paid"
                    small
                    onPress={() =>
                      navigation.navigate('SettleUp', { groupId, from: t.from, to: t.to, amount: t.amount })
                    }
                  />
                </View>
              ))}
            </View>

            {/* NEW: share the plan to WhatsApp or any app (AI summary if there is one) */}
            <NeoButton
              className="mt-4"
              variant="white"
              label={vm.summary ? '📤 Share AI summary' : '📤 Share with group'}
              onPress={vm.onShare}
            />
            {vm.shareError ? (
              <View className="mt-3">
                <ErrorBox message={vm.shareError} />
              </View>
            ) : null}
          </NeoCard>
        )}

        {/* Net balance of every member */}
        <NeoCard small>
          <Text className={`${sectionClass} mb-2`}>Net member balances</Text>
          {vm.members.map((m, i) => {
            const b = vm.balances[m.id] ?? 0;
            const badge =
              b > 0
                ? { text: `gets back ${formatMoney(b)}`, box: 'bg-emerald-100', color: 'text-emerald-700' }
                : b < 0
                  ? { text: `owes ${formatMoney(-b)}`, box: 'bg-rose-100', color: 'text-rose-700' }
                  : { text: 'settled', box: 'bg-slate-100', color: 'text-slate-500' };
            return (
              <View key={m.id} className="flex-row items-center justify-between py-1.5">
                <View className="flex-1 flex-row items-center gap-2.5">
                  <Avatar name={m.name} index={i} />
                  <Text className="text-sm font-bold text-slate-900" numberOfLines={1}>
                    {m.name}
                  </Text>
                </View>
                <View className={`rounded-xl px-3 py-1 ${badge.box}`}>
                  <Text className={`text-xs font-extrabold ${badge.color}`}>{badge.text}</Text>
                </View>
              </View>
            );
          })}
        </NeoCard>

        {/* AI summary (Google Gemini) + read aloud (expo-speech). Only when someone owes money. */}
        {!vm.allSettled && (
          <NeoCard small>
            <Text className="mb-2 text-xs font-extrabold uppercase tracking-wider text-violet-700">
              ✨ AI summary
            </Text>
            {vm.summary ? (
              <Text className="text-[15px] leading-6 text-slate-900">{vm.summary}</Text>
            ) : (
              <Text className="text-xs text-slate-500">
                Let Gemini write a short message of who pays whom, ready to send to the group.
              </Text>
            )}
            {vm.summaryError ? (
              <View className="mt-3">
                <ErrorBox message={vm.summaryError} />
              </View>
            ) : null}
            {vm.summary ? (
              <NeoButton
                className="mt-4"
                variant="dark"
                label={vm.speaking ? '⏹ Stop' : '🔊 Read aloud'}
                onPress={vm.toggleSpeak}
              />
            ) : null}
            <NeoButton
              className="mt-3"
              variant={vm.summary || vm.summaryError ? 'white' : 'lime'}
              label={vm.summary || vm.summaryError ? '↻ Try again' : '✨ Summarize with AI'}
              loading={vm.summaryLoading}
              onPress={vm.requestSummary}
            />
          </NeoCard>
        )}
      </ScrollView>

      <View className="px-4 pb-8 pt-2">
        <NeoButton
          variant="dark"
          label="🕘 Payment history"
          onPress={() => navigation.navigate('PaymentHistory', { groupId })}
        />
      </View>
    </View>
  );
}