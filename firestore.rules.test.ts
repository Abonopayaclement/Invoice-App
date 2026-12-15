/**
 * Security Rules Specification Verification Suite (Dirty Dozen)
 *
 * Documents the 12 adversarial test cases that MUST return PERMISSION_DENIED
 * against firestore.rules when executed in the Firebase Rules Emulator.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  actorUid: string;
  emailVerified: boolean;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Create',
    actorUid: 'alice',
    emailVerified: true,
    operation: 'create',
    path: '/users/alice/invoices/inv_001',
    payload: { ownerId: 'bob', invoiceNumber: 'INV-001', status: 'draft' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-Tenant PII Read',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'get',
    path: '/users/alice/invoices/inv_001',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-Tenant Query Scraping',
    actorUid: 'bob',
    emailVerified: true,
    operation: 'list',
    path: '/users/alice/invoices',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    actorUid: 'alice',
    emailVerified: false,
    operation: 'create',
    path: '/users/alice/invoices/inv_002',
    payload: { ownerId: 'alice', invoiceNumber: 'INV-002', status: 'draft' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Field Injection',
    actorUid: 'alice',
    emailVerified: true,
    operation: 'create',
    path: '/users/alice/invoices/inv_003',
    payload: { ownerId: 'alice', invoiceNumber: 'INV-003', isAdmin: true },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Terminal Paid Invoice Tampering',
    actorUid: 'alice',
    emailVerified: true,
    operation: 'update',
    path: '/users/alice/invoices/inv_paid',
    payload: { status: 'draft', total: 1 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Paid Invoice Line-Item Tampering',
    actorUid: 'alice',
    emailVerified: true,
    operation: 'update',
    path: '/users/alice/invoices/inv_paid/items/item_1',
    payload: { rate: 99999 },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Orphaned Line Item Create',
    actorUid: 'alice',
    emailVerified: true,
    operation: 'create',
    path: '/users/alice/invoices/nonexistent_inv/items/item_1',
    payload: { ownerId: 'alice', invoiceId: 'nonexistent_inv', description: 'Ghost' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Resource Poisoning (Oversized ID)',
    actorUid: 'alice',
    emailVerified: true,
    operation: 'create',
    path: `/users/alice/invoices/${'a'.repeat(200)}`,
    payload: { ownerId: 'alice', invoiceNumber: 'INV-LONG' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Value Poisoning (Oversized String / Bad Type)',
    actorUid: 'alice',
    emailVerified: true,
    operation: 'update',
    path: '/users/alice/invoices/inv_001',
    payload: { notes: 'x'.repeat(2000), taxRate: '50' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Timestamp Backdating',
    actorUid: 'alice',
    emailVerified: true,
    operation: 'create',
    path: '/users/alice/invoices/inv_004',
    payload: { ownerId: 'alice', createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Immutable Field Mutation',
    actorUid: 'alice',
    emailVerified: true,
    operation: 'update',
    path: '/users/alice/invoices/inv_001',
    payload: { ownerId: 'charlie' },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];
