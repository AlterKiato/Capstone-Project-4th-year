/* eslint-disable @typescript-eslint/no-require-imports */
// Test-only ID allocation for the RAE-03 rollback harness. No connection or writes on import.
const assert = require('node:assert/strict');
const notificationColumns = '(announcement_id, user_id, title, message)';
function rollbackAnnouncementClient(client, options, reserveNotifications) {
    return new Proxy(client, {
        get(target, key) {
            if (key === 'options') return options;
            // Drizzle uses begin for the first transaction and savepoint for nested ones.
            // Both must return wrapped clients; otherwise raw notification inserts allocate IDs.
            if (key === 'begin' || key === 'savepoint') return (...args) => {
                const work = args.pop();
                assert.equal(typeof work, 'function');
                return target.savepoint(...args, inner => work(rollbackAnnouncementClient(inner, options, reserveNotifications)));
            };
            if (key === 'unsafe') return (query, ...args) => {
                if (/^\s*insert\s+into\s+(?:"?public"?\.)?"?notifications"?\s*\(/i.test(query)) {
                    assert(query.includes(notificationColumns), 'Unreviewed notification INSERT shape: use a disposable database');
                    assert(/select (\$\d+),/.test(query), 'Unreviewed notification SELECT: use a disposable database');
                    const { base, capacity } = reserveNotifications();
                    assert(Number.isSafeInteger(base) && base >= 700000000);
                    assert(Number.isSafeInteger(capacity) && capacity > 0 && base + capacity <= 2147483647);
                    // A too-small reservation fails NOT NULL; it never falls back to a sequence.
                    const id = `(case when row_number() over () <= ${capacity} then ${base} + row_number() over () end)::integer`;
                    query = query.replace(notificationColumns, '(id, announcement_id, user_id, title, message)')
                        .replace(/select (\$\d+),/, (_match, parameter) => `select ${id}, ${parameter},`);
                }
                return target.unsafe(query, ...args);
            };
            const value = Reflect.get(target, key);
            return typeof value === 'function' ? value.bind(target) : value;
        },
    });
}
module.exports = { rollbackAnnouncementClient };
