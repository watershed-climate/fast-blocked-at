/*
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/.
 */
const fs = require('fs');
const path = require('path');

// Installs never compile, so load the prebuilt binary for this platform and
// Node ABI; see "Prebuilt binaries" in README.md. Without one (for example on a
// new Node major before its binaries are added), block detection is turned off
// rather than failing every process that imports this package.
const target = `${process.platform}-${process.arch}`;
const abi = process.versions.modules;
const binary = path.join(__dirname, 'prebuilds', target, `node.abi${abi}.node`);
const addon = fs.existsSync(binary) ? require(binary) : null;

module.exports = function (callback, options) {
    const {interval, threshold} = options;
    if (typeof callback !== 'function') {
        throw new TypeError('callback must be a function');
    }
    if (typeof interval !== 'number' || interval <= 0 || interval > Number.MAX_SAFE_INTEGER) {
        throw new Error("invalid value for interval");
    }
    if (typeof threshold !== 'number' || threshold <= 0 || threshold > Number.MAX_SAFE_INTEGER) {
        throw new Error("invalid value for threshold");
    }
    if (!addon) {
        console.warn(
            `fast-blocked-at: no prebuilt binary for ${target} on Node ABI ${abi} (Node ${process.version}), ` +
            'so event-loop block detection is off. See "Prebuilt binaries" in its README.md.'
        );
        return;
    }
    if (!addon.startWatchdog(callback, interval, threshold)) {
        throw new Error("attempted to start addon twice");
    }
    setInterval(addon.heartbeat, interval).unref();
};
