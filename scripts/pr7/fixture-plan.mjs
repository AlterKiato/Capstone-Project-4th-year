// Offline plan only. No database imports, connections, passwords or mutations.
import { COUNTS } from './contracts.mjs';
const run = process.argv[2];
if (!/^[a-z0-9-]{8,40}$/.test(run || '')) throw new Error('Supply a unique 8-40 character lowercase run namespace.');
const accounts = Object.entries(COUNTS).flatMap(([role, count]) => Array.from({ length: count }, (_, i) => ({
  slot: `${role}-${i + 1}`, role, proposedEmail: `pr7-${run}-${role}-${i + 1}@example.invalid`,
  operation: role === 'student' ? 'lookup-before-create' : 'reuse-current-authorized-synthetic-account',
  group: role === 'student' ? Math.floor(i / 4) + 1 : null,
})));
console.log(JSON.stringify({ run, environment: 'preview', executable: false, accounts,
  studentProvisioningProposal: {
    status: 'Requires explicit owner fixture-bootstrap exception; no execution authority inferred from this plan.',
    count: 32, roleId: 3, isActive: true, passwordHashing: 'existing bcrypt cost 12; unique generated password per account',
    emailNamespace: `pr7-${run}-student-N@example.invalid`, emailVerificationRequired: false,
    emailVerifiedAt: null, institutionConfirmedAt: null, institutionConfirmedBy: null,
    googleSubject: null, aiConsent: 'none', aiEligibility: 'not certified',
    restriction: 'New marked synthetic fixture rows only; not public registration, real accounts or a global auth setting.',
    preservation: 'Pinned Preview target/TLS, current actor IDs, exact 38-entry ledger, no existing account updates, no overwrite/upsert, private manifest, single additive transaction and independent readback.',
    alternative: 'Reuse 32 already eligible synthetic Students with owner-supplied private credentials; do not change their verification state.',
  },
  groups: Array.from({ length: 8 }, (_, i) => ({ slot: i + 1, name: `PR7_${run}_${i + 1}`, mra: 'mra-1', ra: `ra-${i % 2 + 1}` })),
  rules: ['No hosted provisioning in PR7.1.', 'One current MRA; two current RA positions, never replace designations for a test.',
    'Resolve current catalog/cohort IDs, active Student membership and verified eligibility before creation.',
    'Provision only under separate owner authorization using existing Admin/MRA workflows and bcrypt-12 account creation.',
    'Use synthetic PDF versions and Tracker data through existing application workflows; never fabricate academic decisions.',
    'No resetting/reassigning existing historical fixtures; persist a private ID manifest and preserve history.',
    'Production reuse requires a new namespace, target evidence and authorization; never copy sessions or targets.'] }, null, 2));
