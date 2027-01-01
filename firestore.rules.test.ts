/**
 * Security Rule Verification Scenarios for VICHARA360 (Dirty Dozen TDD)
 *
 * Run against Firebase Emulator Suite when installed locally:
 *   assertFails / assertSucceeds verify every invariant from security_spec.md.
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Unauthenticated article creation',
    collection: 'articles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email spoofing super-admin',
    collection: 'articles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Non-admin list query exposing drafts',
    collection: 'articles',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Disallowed category injection (international/crime)',
    collection: 'articles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field (isVerified: true) injection',
    collection: 'articles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'ID poisoning (>128 chars or illegal chars)',
    collection: 'articles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Author UID spoofing',
    collection: 'articles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client timestamp forgery on createdAt',
    collection: 'articles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Tags array overflow (>10 items)',
    collection: 'articles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Cross-user PII read on /users/{otherUid}',
    collection: 'users',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Self-assigned super_admin privilege escalation',
    collection: 'admins',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Immutable createdAt/authorId tampering on update',
    collection: 'articles',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
  },
] as const;
