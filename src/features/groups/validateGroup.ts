// Pure validation for the Create Group form (no React, so it can be unit tested).
// Returns an error message, or null when the form is valid.
export function validateGroup(name: string, memberNames: string[]): string | null {
  const members = memberNames.map((m) => m.trim()).filter(Boolean);

  if (!name.trim()) return 'Enter a group name';
  if (members.length < 2) return 'Add at least 2 members';

  const unique = new Set(members.map((m) => m.toLowerCase()));
  if (unique.size !== members.length) return 'Member names must be different';

  return null;
}
