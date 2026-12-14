// VIEW: form to create a group, add its members and (optionally) its location.
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import type { RootStackScreenProps } from '@/navigation/types';
import { useGroups } from '../hooks/useGroups';
import { ErrorBox, NeoButton, NeoCard } from '@/components/ui/Neo';
import { avatarColors, avatarTextColors } from '@/theme/tokens';

type Props = RootStackScreenProps<'CreateGroup'>;

const labelClass = 'text-xs font-extrabold uppercase tracking-wider text-slate-700';
const inputClass =
  'rounded-2xl border-2 border-slate-200 bg-slate-50 px-3.5 py-3 text-sm font-bold text-slate-900';

export default function CreateGroupScreen({ navigation }: Props) {
  // All logic comes from the ViewModel (useGroups).
  const {
    createGroup, saving, formError,
    location, locating, locationError, fetchMyLocation, retryPlaceName, clearLocation,
  } = useGroups();
  // Form state: starts with 2 empty member fields.
  const [name, setName] = useState('');
  const [members, setMembers] = useState<string[]>(['', '']);

  // Change one member name / remove one member.
  const updateMember = (i: number, value: string) =>
    setMembers((prev) => prev.map((m, idx) => (idx === i ? value : m)));
  const removeMember = (i: number) => setMembers((prev) => prev.filter((_, idx) => idx !== i));

  // Saved -> go to Group Details. replace = Back does not return to this form.
  const onSave = async () => {
    const id = await createGroup(name, members);
    if (id) navigation.replace('GroupDetails', { groupId: id });
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="gap-5 px-4 pb-10 pt-3"
      keyboardShouldPersistTaps="handled"
    >
      <Text className="text-xs text-slate-500">Set up your trip or hangout group</Text>

      {/* Group name */}
      <NeoCard small className="gap-2">
        <Text className={labelClass}>Group name</Text>
        <TextInput
          className={inputClass}
          placeholder="e.g. Sahel Weekend 🌊"
          placeholderTextColor="#94A3B8"
          value={name}
          onChangeText={setName}
        />
      </NeoCard>

      {/* Members */}
      <NeoCard small className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text className={labelClass}>Members ({members.length})</Text>
          <Pressable
            onPress={() => setMembers((prev) => [...prev, ''])}
            className="rounded-xl bg-violet-100 px-3 py-1.5 active:opacity-70"
            accessibilityRole="button"
          >
            <Text className="text-xs font-extrabold text-violet-700">👤＋ Add member</Text>
          </Pressable>
        </View>

        {/* One row per member: letter, name field, bin (only if more than 2). */}
        {members.map((m, i) => (
          <View key={i} className="flex-row items-center gap-2">
            <View
              className="h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: avatarColors[i % avatarColors.length] }}
            >
              <Text className="text-xs font-extrabold" style={{ color: avatarTextColors[i % avatarTextColors.length] }}>
                {m.trim() ? m.trim().charAt(0).toUpperCase() : i + 1}
              </Text>
            </View>
            <TextInput
              className={`${inputClass} flex-1 py-2.5`}
              placeholder={`Member ${i + 1} name`}
              placeholderTextColor="#94A3B8"
              value={m}
              onChangeText={(v) => updateMember(i, v)}
            />
            {members.length > 2 && (
              <Pressable
                onPress={() => removeMember(i)}
                className="h-9 w-9 items-center justify-center rounded-xl bg-rose-50 active:opacity-70"
                accessibilityLabel="Remove member"
              >
                <Text className="text-sm">🗑️</Text>
              </Pressable>
            )}
          </View>
        ))}
      </NeoCard>

      {/* Location (optional): GPS + place name from Google Gemini */}
      <NeoCard small className="gap-3">
        <Text className={labelClass}>Location (optional)</Text>

        {/* Has a location -> green chip with ✕. No location -> GPS button. */}
        {location ? (
          <View className="flex-row items-center justify-between rounded-2xl border-2 border-slate-900 bg-lime-100 p-3">
            <Text className="flex-1 text-xs font-extrabold text-slate-900" numberOfLines={1}>
              📍 {location.label ?? `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`}
            </Text>
            <Pressable
              onPress={clearLocation}
              className="ml-2 h-6 w-6 items-center justify-center rounded-lg bg-slate-900"
              accessibilityLabel="Remove location"
            >
              <Text className="text-xs text-white">✕</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable
            onPress={fetchMyLocation}
            disabled={locating}
            className="flex-row items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-slate-100 px-4 py-3 active:opacity-70"
            accessibilityRole="button"
          >
            {locating ? <ActivityIndicator color="#7C3AED" /> : <Text className="text-sm">🧭</Text>}
            <Text className="text-xs font-bold text-slate-800">Use my current location</Text>
          </Pressable>
        )}

        {/* Waiting for Gemini to return the place name. */}
        {location && !location.label && locating && !locationError && (
          <View className="flex-row items-center gap-2.5 rounded-2xl border border-violet-200 bg-violet-50 p-3">
            <ActivityIndicator size="small" color="#7C3AED" />
            <Text className="text-xs font-bold text-violet-700">Finding the place name (Google)...</Text>
          </View>
        )}

        {/* GPS or Gemini error. "Try again" if we have the numbers but no name. */}
        {locationError && (
          <ErrorBox message={locationError}>
            {location && !location.label && (
              <Pressable onPress={retryPlaceName} disabled={locating} className="mt-2">
                <Text className="text-xs font-extrabold text-violet-700">
                  {locating ? 'Trying again...' : '↻ Try again to get the place name'}
                </Text>
              </Pressable>
            )}
          </ErrorBox>
        )}
      </NeoCard>

      {/* Validation message from validateGroup. */}
      {formError && <ErrorBox message={formError} />}

      {/* Shows a spinner while saving. */}
      <NeoButton label="Create group" onPress={onSave} loading={saving} />
    </ScrollView>
  );
}
