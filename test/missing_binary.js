const t = require('tap');

// Simulate a platform or Node ABI with no prebuilt binary.
const fastBlockedAt = t.mock('../index.js', {
    fs: {...require('fs'), existsSync: () => false},
});

const warnings = [];
const originalWarn = console.warn;
console.warn = (message) => warnings.push(message);
t.teardown(() => { console.warn = originalWarn; });

t.doesNotThrow(() => fastBlockedAt(() => t.fail(), {interval: 100, threshold: 200}));
t.match(warnings, [/no prebuilt binary .* block detection is off/]);

// Invalid arguments are still rejected.
t.throws(() => fastBlockedAt('foo', {interval: 100, threshold: 200}), 'callback');
t.throws(() => fastBlockedAt(() => {}, {interval: 0, threshold: 200}), 'interval');
