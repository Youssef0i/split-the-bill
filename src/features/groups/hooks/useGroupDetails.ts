// VIEWMODEL for the Group Details screen.
import { useMemo, useState } from 'react';
import { useAppContext } from '@/context/AppContext';
import { selectGroup } from '@/lib/selectGroup';
import { openInMaps } from '@/services/location';

export function useGroupDetails(groupId: string) {
  const { data, status, error, reload, deleteGroup } = useAppContext();
  // This group's data; recalculated only when the data changes.
  const view = useMemo(() => selectGroup(data, groupId), [data, groupId]);

  // Deleting needs two taps: the first asks "are you sure?", the second deletes.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Opens the group's saved location in Google Maps.
  const [mapError, setMapError] = useState<string | null>(null);
  const openLocation = async () => {
    const location = view.group?.location;
    // No location -> nothing to open.
    if (!location) return;
    setMapError(null);
    try {
      await openInMaps(location);
    } catch (e) {
      setMapError(e instanceof Error ? e.message : 'Could not open Maps.');
    }
  };

  /** Returns true when the group was deleted. */
  const onDeletePress = async () => {
    // 1st tap: only show "Delete this group?".
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return false;
    }
    // 2nd tap (Yes, delete): delete for real.
    setDeleting(true);
    try {
      // Also deletes its expenses and payments (AppContext).
      await deleteGroup(groupId);
      return true;
    } catch {
      setDeleteError('Could not delete the group. Try again.');
      return false;
    } finally {
      setDeleting(false);
    }
  };

  return {
    ...view,
    status,
    error,
    reload,
    confirmingDelete,
    // Cancel closes the box without deleting.
    cancelDelete: () => setConfirmingDelete(false),
    deleting,
    deleteError,
    onDeletePress,
    openLocation,
    mapError,
  };
}
