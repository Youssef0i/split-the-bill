// Pure validation for the Create Group form (no React, so it can be unit tested).
// Returns an error message, or null when the form is valid.
export function validateGroup(name: string, memberNames: string[]): string | null {
  // Clean the list: remove spaces and empty names.
  const members = memberNames.map((m) => m.trim()).filter(Boolean);

  // Rule 1: the group must have a name.
  if (!name.trim()) return 'Enter a group name';
  // Rule 2: at least 2 members.
  if (members.length < 2) return 'Add at least 2 members';

  // Rule 3: no repeated names (Mido = mido). A Set keeps no duplicates.
  const unique = new Set(members.map((m) => m.toLowerCase()));
  if (unique.size !== members.length) return 'Member names must be different';

  // All rules passed.
  return null;
}
