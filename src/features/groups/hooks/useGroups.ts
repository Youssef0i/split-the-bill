// VIEWMODEL for the Home and Create Group screens.
import { useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { validateGroup } from '../validateGroup';
import { getCurrentCoords } from '@/services/location';
import { getPlaceName } from '@/services/placeName';
import type { GroupLocation } from '@/models/types';

export function useGroups() {
  const { data, status, error, reload, addGroup } = useAppContext();
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Optional group location (device GPS).
  const [location, setLocation] = useState<GroupLocation | undefined>();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const groups = data.groups.map((g) => {
    const groupExpenses = data.expenses.filter((e) => e.groupId === g.id);
    return {
      ...g,
      expenseCount: groupExpenses.length,
      total: groupExpenses.reduce((sum, e) => sum + e.amount, 0),
    };
  });

  // Numbers for the summary card on the Home screen.
  const summary = {
    total: groups.reduce((sum, g) => sum + g.total, 0),
    groupCount: groups.length,
    expenseCount: groups.reduce((sum, g) => sum + g.expenseCount, 0),
  };

  /** Reads the phone's current position and keeps it for the new group. */
  const fetchMyLocation = async () => {
    setLocationError(null);
    setLocating(true);
    try {
      const coords = await getCurrentCoords();
      setLocation(coords);

      // Google API: replace the numbers with a place name. If it fails,
      // the group still keeps the coordinates, so we only show a message.
      try {
        const label = await getPlaceName(coords);
        setLocation({ ...coords, label });
      } catch (e) {
        setLocationError(e instanceof Error ? e.message : 'Could not get the place name.');
      }
    } catch (e) {
      setLocationError(e instanceof Error ? e.message : 'Could not get your location.');
    } finally {
      setLocating(false);
    }
  };

  /** Asks Google again for the place name of the location we already have. */
  const retryPlaceName = async () => {
    if (!location) return;
    setLocationError(null);
    setLocating(true);
    try {
      const label = await getPlaceName(location);
      setLocation({ ...location, label });
    } catch (e) {
      setLocationError(e instanceof Error ? e.message : 'Could not get the place name.');
    } finally {
      setLocating(false);
    }
  };

  const clearLocation = () => {
    setLocation(undefined);
    setLocationError(null);
  };

  /** Validates the form, then saves. Returns the new group id or null. */
  const createGroup = async (name: string, memberNames: string[]) => {
    const members = memberNames.map((m) => m.trim()).filter(Boolean);
    const problem = validateGroup(name, members);
    if (problem) {
      setFormError(problem);
      return null;
    }

    setFormError(null);
    setSaving(true);
    try {
      const group = await addGroup(name, members, location);
      return group.id;
    } catch {
      setFormError('Could not save the group. Try again.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  return {
    groups, summary, status, error, reload, createGroup, saving, formError,
    location, locating, locationError, fetchMyLocation, retryPlaceName, clearLocation,
  };
}
