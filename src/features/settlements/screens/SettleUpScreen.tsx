// VIEW: record a payment between two members, or edit an existing one (new neo design).
import React, { useLayoutEffect } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { RootStackScreenProps } from '@/navigation/types';
import { PAYMENT_METHODS, useSettleUp } from '../hooks/useSettleUp';
import { paymentSentence, speak } from '../speakPayment';
import { ErrorView } from '@/components/ui/StateViews';
import { ErrorBox, NeoButton, NeoCard, neoShadow, neoShadowSm } from '@/components/ui/Neo';
import Avatar from '@/components/ui/Avatar';
import { formatMoney } from '@/theme/tokens';

type Props = RootStackScreenProps<'SettleUp'>;

const labelClass = 'mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500';

// Small hint under each payment method.
const METHOD_HINTS: Record<string, string> = {
  Cash: '💵 Hand-to-hand',
  InstaPay: '⚡ Instant',
  'Vodafone Cash': '📱 Wallet',
  'Bank transfer': '🏦 IBAN',
};

export default function SettleUpScreen({ route, navigation }: Props) {
  const { groupId, from, to, amount, paymentId } = route.params;
  const vm = useSettleUp(groupId, { from, to, amount, paymentId });

  // Show "Edit Payment" in the top bar when editing.
  useLayoutEffect(() => {
    navigation.setOptions({ title: vm.isEdit ? 'Edit Payment' : 'Record Payment' });
  }, [navigation, vm.isEdit]);

  if (!vm.group) return <ErrorView message="This group was not found." />;
  if (vm.paymentMissing) return <ErrorView message="This payment was not found. It may have been deleted." />;

  const onSave = async () => {
    const ok = await vm.save();
    if (ok) {
      // The phone reads the saved payment out loud (device feature: expo-speech).
      speak(paymentSentence(vm.memberName(vm.from), vm.memberName(vm.to), Number(vm.amount)));
      navigation.goBack();
    }
  };

  // A row of member pills; the selected one is dark with lime text.
  const memberPicker = (selectedId: string, onPick: (id: string) => void) => (
    <View className="flex-row flex-wrap gap-2">
      {vm.members.map((m, i) => {
        const selected = selectedId === m.id;
        return (
          <Pressable
            key={m.id}
            onPress={() => onPick(m.id)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            className={`flex-row items-center gap-1.5 rounded-xl border-2 px-3 py-2 ${
              selected ? 'border-slate-900 bg-slate-900' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <Avatar name={m.name} index={i} size="sm" />
            <Text className={`text-xs font-extrabold ${selected ? 'text-lime-400' : 'text-slate-700'}`}>
              {m.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View className="flex-1 bg-background">
      <ScrollView contentContainerClassName="gap-4 px-4 pb-6 pt-3" keyboardShouldPersistTaps="handled">
        {/* Dark summary banner */}
        <View
          className="flex-row items-center justify-between rounded-3xl border-2 border-slate-900 bg-slate-900 p-4"
          style={neoShadow}
        >
          <View className="flex-1 pr-3">
            <Text className="text-base font-extrabold text-lime-400">
              {vm.from && vm.to
                ? `${vm.memberName(vm.from)} pays ${vm.memberName(vm.to)}`
                : 'Who paid whom?'}
            </Text>
            <Text className="mt-0.5 text-xs text-slate-300">
              {!vm.from
                ? 'Choose the payer and the receiver below.'
                : vm.owed > 0
                  ? `${vm.memberName(vm.from)} owes ${formatMoney(vm.owed)} in total`
                  : `${vm.memberName(vm.from)} is currently settled`}
            </Text>
          </View>
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-white/10">
            <Text className="text-xl">🤝</Text>
          </View>
        </View>

        {vm.error ? <ErrorBox message={vm.error} /> : null}

        {/* Who paid and who received */}
        <NeoCard small>
          <Text className={labelClass}>From (payer)</Text>
          {memberPicker(vm.from, vm.setFrom)}
          <Text className={`${labelClass} mt-4`}>To (receiver)</Text>
          {memberPicker(vm.to, vm.setTo)}
        </NeoCard>

        {/* Amount */}
        <NeoCard small>
          <Text className={labelClass}>Amount (EGP)</Text>
          <View className="flex-row items-center rounded-2xl border-2 border-slate-200 bg-slate-50 px-3.5">
            <Text className="mr-2 text-sm font-extrabold text-slate-400">EGP</Text>
            <TextInput
              className="flex-1 py-3 text-xl font-extrabold text-slate-900"
              placeholder="0"
              placeholderTextColor="#94A3B8"
              keyboardType="decimal-pad"
              value={vm.amount}
              onChangeText={vm.setAmount}
              accessibilityLabel="Amount in Egyptian pounds"
            />
          </View>
        </NeoCard>

        {/* Payment method: 2 × 2 grid */}
        <NeoCard small>
          <Text className={labelClass}>Paid with</Text>
          <View className="flex-row flex-wrap justify-between gap-y-2">
            {PAYMENT_METHODS.map((p) => {
              const selected = vm.note === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => vm.setNote(p)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  className={`w-[48%] rounded-2xl border-2 p-3 ${
                    selected ? 'border-slate-900 bg-lime-200' : 'border-slate-200 bg-slate-50'
                  }`}
                  style={selected ? neoShadowSm : undefined}
                >
                  <Text className="text-xs font-extrabold text-slate-900">{p}</Text>
                  <Text className="mt-0.5 text-[10px] font-bold text-slate-500">{METHOD_HINTS[p] ?? ''}</Text>
                </Pressable>
              );
            })}
          </View>
        </NeoCard>
      </ScrollView>

      <View className="px-4 pb-8 pt-2">
        <NeoButton
          label={vm.isEdit ? '🔊 Save changes' : '🔊 Confirm payment'}
          onPress={onSave}
          loading={vm.saving}
        />
      </View>
    </View>
  );
}
