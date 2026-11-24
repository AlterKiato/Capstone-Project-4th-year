/* eslint-disable @typescript-eslint/no-require-imports */
// Offline operator guards only: importing the runner never loads credentials or connects.
const assert = require('node:assert/strict'), { test } = require('node:test');
const operator = require('../scripts/migrate-local-group-leadership.cjs');

test('0024 source is pinned and execution requires exact local target/source arguments', () => {
    assert.equal(operator.pending().length, 25);
    assert.equal(operator.pending()[24].hash, operator.MIGRATION);
    assert.equal(operator.argumentsFor(['--inspect']), 'inspect');
    assert.equal(operator.argumentsFor(['--execute', '--confirm-target', operator.TARGET, '--confirm-source', operator.SOURCE]), 'execute');
    for (const args of [[], ['--execute'], ['--execute', '--confirm-target', 'preview', '--confirm-source', operator.SOURCE],
        ['--execute', '--confirm-target', operator.TARGET, '--confirm-source', 'wrong'], ['--inspect', '--execute']]) {
        assert.throws(() => operator.argumentsFor(args));
    }
});

test('ledger accepts only the exact 24-entry baseline or exact 25-entry result', () => {
    const ledger = operator.pending().map((m, i) => ({ id: i + 1, hash: m.hash, created_at: String(m.folderMillis) }));
    operator.ledgerMatches(ledger.slice(0, 24), 24); operator.ledgerMatches(ledger, 25);
    assert.throws(() => operator.ledgerMatches(ledger, 24));
    assert.throws(() => operator.ledgerMatches(ledger.slice(0, 23), 23));
    const altered = structuredClone(ledger); altered[10].hash = 'wrong'; assert.throws(() => operator.ledgerMatches(altered, 25));
    const duplicate = structuredClone(ledger); duplicate[24].id = duplicate[23].id; assert.throws(() => operator.ledgerMatches(duplicate, 25));
});

test('preservation rejects changed identity, data, IDs, sequences, catalog, privileges or old ledger', () => {
    const before = { target: operator.TARGET, source: operator.SOURCE, identity: { database: 'synthetic' }, legacy: { columns: [] },
        rows: { research_groups: { count: 1, hash: 'synthetic-record-digest', min_id: '1', max_id: '1' } }, sequences: { synthetic: 1 },
        permissions: { schemas: [] }, duplicates: 0, ledger: [{ id: 1, hash: 'synthetic-ledger' }] };
    operator.preserve(before, { ...structuredClone(before), ledger: [...before.ledger, { id: 2 }] });
    for (const key of ['target', 'source', 'identity', 'legacy', 'rows', 'sequences', 'permissions', 'duplicates', 'ledger']) {
        const changed = structuredClone(before); changed[key] = 'changed'; assert.throws(() => operator.preserve(before, changed), key);
    }
});
