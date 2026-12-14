import { validateGroup } from '@/features/groups/validateGroup';

// Each test gives an input and checks the expected result.
describe('validateGroup (Manage Group, FR-01)', () => {
  test('rejects an empty group name', () => {
    // Only spaces counts as an empty name.
    expect(validateGroup('   ', ['Mido', 'Sara'])).toBe('Enter a group name');
  });

  test('rejects a group with fewer than 2 members', () => {
    // '  ' is removed, so only 1 member is left.
    expect(validateGroup('Dahab', ['Mido', '  '])).toBe('Add at least 2 members');
  });

  test('rejects duplicate member names (case-insensitive) and accepts a valid group', () => {
    // Same name, different capital letters.
    expect(validateGroup('Dahab', ['Mido', 'mido'])).toBe('Member names must be different');
    // A valid group returns null (no error).
    expect(validateGroup('Dahab', ['Mido', 'Sara', 'Boda'])).toBeNull();
  });
});
