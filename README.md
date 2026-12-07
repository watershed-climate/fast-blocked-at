# fast-blocked-at

Detect event loop blockages and get a stack trace; fast enough for production.

## Installation

Install a tagged release from GitHub, for example with pnpm:

```
pnpm add github:watershed-climate/fast-blocked-at#v0.1.0
```

Installing never compiles anything: the package ships prebuilt binaries (see
[Prebuilt binaries](#prebuilt-binaries)). It currently supports Node 24.

## Usage

```javascript
const blocked = require('fast-blocked-at');
blocked((durationMs, stack) => {
    console.log(`Blocked for ${durationMs}ms:\n${stack}`);
}, {
    // Frequency with which the event loop is checked in ms
    // (Report event loop blockages which have taken longer than this)
    threshold: 200 /* milliseconds */,
    // How often to "heartbeat" to the "watchdog" (see below)
    // Lower values use more resources but makes it more accurate
    interval: 50 /* milliseconds */,
})
```

## Description

This module sets a timer which runs every `interval` milliseconds on the
event loop. A separate "watchdog" thread is started which polls every
`threshold` milliseconds. If the event loop has been blocked for longer
than `threshold` milliseconds (i.e., since the last watchdog poll), then
a stack trace is captured and the callback will be invoked when the
event loop is unblocked.

This differs from [blocked-at][ba] in two important ways:

1. It is low-overhead and so suitable for production use.
2. It captures the stack trace somewhere between `threshold` and `2 *
   threshold` milliseconds after the start of the event loop cycle,
   unlike blocked-at which tries to get the stack trace at the "start"
   of the blockage.

While we currently just capture a stack trace, future versions of this package
may include more advanced functionality like automatically starting the CPU
profiler.

[ba]: https://github.com/naugtur/blocked-at

## Prebuilt binaries

The native addon lives in `src/`. Instead of compiling it during install, the
package ships prebuilt binaries in `prebuilds/<platform>-<arch>/node.abi<N>.node`,
where `N` is the Node ABI version (`process.versions.modules`; 137 for Node 24).
`index.js` loads the file matching the running platform and Node, so installing
this package runs no install script and needs no compiler.

Shipped platforms: `darwin-arm64`, `darwin-x64`, `linux-x64`, `linux-arm64`.
The Linux binaries are built in `manylinux_2_28` containers and need glibc 2.28
or newer, the same as Node 24 itself (Debian 10+, Ubuntu 20.04+, RHEL 8+).
There are no builds for musl (Alpine) or Windows. On those, or on a Node
version with no matching binary, calling the exported function logs a warning
naming the missing platform and ABI and does nothing else, so block detection
is off but the process keeps running.

### When to rebuild

- When moving to a new Node major version. Binaries for one major work on any
  release of that major, so minor and patch upgrades don't need a rebuild.
- When `src/native.cc` or `src/binding.gyp` changes. `index.js` only loads the
  binaries in `prebuilds/`, so rebuild them before running `npm test` against
  a change.

### How to rebuild

Release binaries are built in CI, by the "Build prebuilt binaries" workflow
(`.github/workflows/prebuilds.yml`). It builds each platform on a GitHub-hosted
runner (Linux in `manylinux_2_28` containers), smoke-tests it, records build
provenance, and commits the binaries to the branch it ran on.

1. On a branch, update `.node-version` if you're moving to a new Node major, and
   bump `version` in `package.json`.
2. Push the branch and run the workflow on it:
   `gh workflow run prebuilds.yml --ref <branch>`. The run's summary lists the
   binaries' SHA-256 checksums. When moving to a new Node major, the previous
   major's files stay in `prebuilds/` until you remove them; keep them until
   every consumer has upgraded.
3. Open a PR. Never push to `main`.
4. After the PR merges, tag the merged commit with the new version, e.g.
   `v0.2.0`.
5. Update the tag in the consumer, e.g. `fast-blocked-at` in ghg's
   `pnpm-workspace.yaml`.

To check where a binary came from: `gh attestation verify
prebuilds/<platform>/node.abi<N>.node --repo watershed-climate/fast-blocked-at`.

To try a change to `src/` locally before running the workflow, run
`npm run build:prebuilds` on an Apple Silicon Mac with Docker running. It builds
and smoke-tests all four binaries the same way, without provenance. Don't commit
its output; let the workflow rebuild them.

## Contributing

We're not accepting contributions at this time.