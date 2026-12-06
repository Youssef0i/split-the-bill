import { validateGroup } from '@/features/groups/validateGroup';

describe('validateGroup (Manage Group, FR-01)', () => {
  test('rejects an empty group name', () => {
    expect(validateGroup('   ', ['Mido', 'Sara'])).toBe('Enter a group name');
  });

  test('rejects a group with fewer than 2 members', () => {
    expect(validateGroup('Dahab', ['Mido', '  '])).toBe('Add at least 2 members');
  });

  test('rejects duplicate member names (case-insensitive) and accepts a valid group', () => {
    expect(validateGroup('Dahab', ['Mido', 'mido'])).toBe('Member names must be different');
    expect(validateGroup('Dahab', ['Mido', 'Sara', 'Boda'])).toBeNull();
  });
});
