# Changelog

All notable changes to this project are documented here.

## [Unreleased]

- **A safe value can be written in any cell state:** a writable Modbus register may declare `"safeValue"` in the map (for example `false` for an output). Writing exactly that value goes through even when the cell is not `READY` or cannot be read; the role, the two steps, the read back and the audit stay. A register without it behaves as before. It is not a safety function. Tested against the simulated device, never a real PLC.
### Fixed

- A confirmed write is waited for according to the device, not to the `timeoutMs` of the caller; one whose result is unknown answers `write_in_doubt` (not "timeout" or "unreachable"), and a late result is added to the audit chain.
- A last audit record cut short by a power cut no longer stops the start: it is moved aside and noted. Each record is forced to disk.
- `GET /status` uses the Modbus map read at the start, so editing the file no longer breaks it.
- The cell state accepts the verdict of HYDRA-UMC-SAFETY-ZONES `GET /state` and refuses a health answer.
- The Docker setup passes every optional setting (`gateway.env`, `./config`), and the environment template is complete.
- Quick start and API guide: the secret, the token, the listen address and Modbus.
- A Modbus write whose rounded value leaves the range of the register is refused, and a `tolerance` larger than a step stops the start.
- A commit whose own audit record cannot be written is not sent.
- The command journal keeps the value that was written, not 1.
- An MQTT publish can no longer reach `hydra/` outside `hydra/gateway/`, nor `uagv/`.
- The OPC UA target example uses `ns=2`.

### Changed

- The README files in the eight languages state the current number of automated tests, 323.

### Added

- A screenshot in the README, in the eight languages, from a real run with made-up sample data.

- READMEs: the safety note says which real machines motion commands have moved (a 3D printer and a pick and place machine, not a CNC or a laser).

## [0.2.5] - Strict listen port and semver advisory fix

### Fixed

- **A listen port is read as plain decimal digits only:** `HYDRA_UMC_GATEWAY_PORT` and `PORT` went through `Number()`, which also reads `0x50`, `1e3`, `80.0` and `+80` as ports. Such a value now falls back like any other invalid one. Tests for the exact limits and these forms in `tests/portConfig.test.ts`.

### Added

- Measure the test coverage in CI.

### Changed

- The lock of the shared tools records the current text of `tools/status_lights.py` and `tools/universal_readme_check.py`.
- The name and e-mail of the author are now in the file headers.

- **semver is at 7.8.6 or later:** the JSON web token library brought an older one with a known advisory; an override in `package.json` holds the fixed version.

## [0.2.4] - Current shared tools and README, no scheduled workflows

- **The shared project tool is refreshed:** `doctor` counts a CHANGELOG note written right under the version heading, and the ecosystem release check reports a clear problem when `repositories` is not a list.
- **The README is regenerated from its source:** the iOS app is listed as SwiftUI in the related repositories, in the eight languages.

- **The shared tool lock no longer names the removed workflow:** `tools/shared_tools.lock.json` drops `dashboard-dispatch.yml`, which is not part of the repository any more.

- **No workflow runs on a timer any more:** the scheduled triggers (and the notice sent to the central dashboard, where there was one) are removed, so GitHub Actions only works on the software of this repository when it changes or when a person starts it.

## [0.2.3] - Hardening and fixes

- **A web page can no longer use this service through the browser of its own machine:** with no token configured, a page opened on the same computer could point its domain at 127.0.0.1 (DNS rebinding) and reach the HTTP API. While the service listens on loopback with no token, a request whose `Host` or `Origin` header does not name this machine now gets `421`; `HYDRA_UMC_GATEWAY_INDUSTRIAL_ALLOWED_HOSTS` lists other names to accept (comma separated). A service with a token is not affected.

- **A Modbus write that got no answer is no longer reported as simply failed:** the PLC may have applied it. The register is now read back: when it holds the value written the answer is verified, otherwise it says `inDoubt: true`. The write is never repeated. The answer of a write is also checked to repeat the address and value that were sent.

## [0.2.2] - `GATEWAY_REQUIRE_TLS_FOR_AUTH` covers every route

- **`GATEWAY_REQUIRE_TLS_FOR_AUTH` covers every route:** with the switch on, a request that carries an `Authorization` header over plain HTTP from another machine is refused on the status, health, metrics, journal and write audit routes too, as on `POST /command`.
- **A write confirmation is tied to its protocol:** a `modbus:` node can no longer be prepared as OPC-UA (nor an OPC-UA node as Modbus), the commit is refused when it names another protocol than the preparation, and the audit record says which protocol was prepared.
- **A token to read the state of the cell:** `GATEWAY_CELL_STATE_TOKEN_FILE` (unset by default) sends it as a bearer credential; with it no redirection is followed and a plain `http://` URL to another machine stops the start unless `GATEWAY_CELL_STATE_ALLOW_PLAINTEXT=1`.
- **Reading a Modbus register no longer needs the admin role when the writes are on:** the role check of the write gate was made for every operation of the protocol, so with the writes switched on a token with only the read scope was refused (and the refusal was written to the audit chain of the writes) while the same read worked with the writes off. The gate now sees only `write` and `write_commit`; a read goes straight to the usual path. Test added with an operator token.

## [0.2.1]

- **Comments describe what the code does, not what it used to do:** the notes in the source and the tests say the present behaviour and the reason for it. Comments only: no behaviour changes.
- **The SDK pin and the shared tools are up to date:** the SDK dependency names the newest release tag, and the shared tools are the canonical copies again.
- **The development and build scripts no longer stop on npm 10:** `dev` and `build` (`.sh` and `.bat`) called `npm install-scripts approve --all`, a command that only the newest npm has, so the run ended with "Unknown command" before it started; they now ask `npm install-scripts --help` first and go on without it. A test reads the four scripts and fails if the call comes back unguarded.
- **README: the platform statement:** a note says that where the README speaks of the CM5 it means the pilot bench that runs today, and that the target platform of HYDRA-UMC, an NVIDIA Jetson Orin NX 16 GB, is a design that has not been built or tested.
- **107 new tests for the modules that had none of their own:** `tests/targets.test.ts` (the format of an OPC-UA NodeId, an MTConnect path and a Modbus target: tables of accepted and refused values with their limits, a fixed-seed fuzz that nothing with a control character gets in, the `GATEWAY_STRICT_TARGETS` switch), `tests/metrics.test.ts` (the Prometheus text: HELP and TYPE lines, counters, alphabetical outcomes, the children of the last round only, escaping of labels so a name cannot add a line, the `GATEWAY_METRICS` switch) and `tests/writeAuditStore.test.ts` (the key file and its length, a missing, empty or blank-lined audit file, the line that is not JSON, the cap of 1000 records read back and a chain that starts after 1, a record taken out, swapped or repeated, a signature missing or a wrong key, the owner-only file and a failing sink). 294 tests pass in CI.
- **Dependencies updated:** the npm dependencies move to their latest compatible releases (express 5.3, supertest 7.3, tsx 4.23 and the Node and supertest type definitions).

- Build version synchronized with `hydra-umc.project.json` and the repository-native version source.

## [0.2.0] - The build test of the repository compiles only on CI or when allowed: for the stacks that compile (rust, go, android, flutter, firmware-c), tools/buildtest.py prints BUILDTEST=SKIPPED with exit status 2 on a plain PC, never a... (and 2 more changes)

- **The build test of the repository compiles only on CI or when allowed:** for the stacks that compile (`rust`, `go`, `android`, `flutter`, `firmware-c`), `tools/build_test.py` prints `BUILD_TEST=SKIPPED` with exit status 2 on a plain PC, never a pass; `ALLOW_LOCAL_BUILD=1` allows it and a CI runner always may. The `python` and `node` stacks are not locked.

- **The common identity of the family on the gateway, off by default (`GATEWAY_IDENTITY_KEY_FILE`):** the file holds the signing key of HYDRA-UMC-SERVER, and with it on nothing is open. `GET /health`, `/status`, `/status/stream` and `/metrics` need a signed token of the SERVER (`401` with none, `403` for an invalid one, loopback included), `POST /command` takes the caller from the token (a viewer reads, an operator or administrator commands), `GATEWAY_JWT_SECRET` becomes optional, and what an identity may run is `GATEWAY_IDENTITY_SCOPES` (by default only the operations the allowlist already gives). The container health probe is now `dist/healthcheck.cjs`, which signs a short-lived token of its own when the identity is on. Without the key nothing changes. 10 tests.

- **Bench test script:** `docs/BENCH_TESTS.md` lists the write-gate checks that need a real Modbus device, all marked not executed.

## [0.1.9] - Modbus TCP behind a signed write gate, a journal of commands, a status stream and a manifest for the hub

- **A Modbus TCP adapter (off until a map is given).** `GATEWAY_MODBUS_MAP_FILE` names a declarative map of devices and registers (`docs/MODBUS.md`); `POST /command` with the protocol `Modbus` then reads a register by its name (`modbus:<device>/<register>`): holding and input registers, coils and discrete inputs, 16 and 32 bit integers, 32 bit floats and booleans, scaled to engineering units. Only registers of the map can be touched, and each device of the map appears in `GET /status`. The map is validated at the start and an entry that is not usable stops it.
- **Writing to a Modbus controller goes through the write gate and nothing less.** It needs `GATEWAY_WRITES=1` (off by default), a register the map lists as writable with its own `min` and `max` (a writable register without a range is a map the gateway refuses), the two steps of the gate (`write`, then `write_commit` with the confirmation id) with the safety state of the cell READY at both, and the `admin` role in the token (`role` or `roles`; `GATEWAY_CERT_ROLES` for a client certificate). The value is read back from the device after the write and compared with the tolerance of the register: a value that does not come back is the outcome `write_unverified` (HTTP 502), never `accepted`, and a failed write is not repeated. Every decision, the refusal for the role included, is in the signed audit chain (`GET /command/write-audit`). The gateway has not been tried against a real PLC; the tests use a simulated Modbus TCP device.
- **Change journal of the orders (off by default).** With `GATEWAY_JOURNAL_URL` (a HYDRA-UMC-DATALAKE; `GATEWAY_JOURNAL_TOKEN` or `GATEWAY_JOURNAL_TOKEN_FILE`) every order that reaches the dispatcher is sent to the lake as a queryable timeline, so HYDRA-UMC-PRODUCTION-REPORTS can read it like any series: `sourceId` `gw:<caller>`, `kind` `cmd.<protocol>.<operation>`, the fields `<target>` (the value written or read), `status.<outcome>` and `latencyMs`. It goes through a bounded queue and never delays an order. `GATEWAY_JOURNAL=1` keeps only the list in memory, and `GET /command/journal` (behind the same login as `POST /command`) lists the newest orders.
- **`GET /status/stream` (off by default).** With `GATEWAY_STATUS_STREAM=1` a Server-Sent Events stream sends the whole status first (event `status`) and then an event `change` only when a service changed reachability, instead of making STUDIO and SUITE poll; one ticker serves every client (`GATEWAY_STATUS_STREAM_MS`, 250 to 60000, default 2000), at most `GATEWAY_STATUS_STREAM_MAX` clients (default 8, then `503`).
- **`docs/adapter-manifest.json` describes the Modbus adapter for the connector hub.**

- **The audit chain of the write gate is signed and can be kept on disk.** With writes on, every record carries an HMAC-SHA256 signature of its hash (`GATEWAY_WRITE_AUDIT_KEY_FILE`; `GATEWAY_WRITE_AUDIT_SIGNING=off` keeps an unsigned chain on purpose), `GET /command/write-audit` answers the head of the chain so that a cut tail can be noticed, and `GATEWAY_WRITE_AUDIT_FILE` keeps the records across restarts (the start refuses a file that does not verify, and no write is accepted once a record cannot be written). The contract that the first real executor must keep is written in `docs/API.md`.
- **Development tools brought to their current major versions:** Vitest 5, TypeScript 7 and Node.js 22 for the tests and the CI. The typecheck, the 146 tests and the bundle pass.

## [0.1.8] - A gate for writes to a controller, off by default, and updated dependencies

- **Dependencies with known vulnerabilities are updated:** the request-body parser, the query-string parser and the proxy-address check move to their patched releases inside the same major version (a spoofing fix for trusted proxies and denial-of-service fixes); only the lock file changes.
- **A gate for writes to a controller, off by default.** OPC-UA `write` and `write_commit` exist only with `GATEWAY_WRITES=1` (and then the start needs the node rules and a source of the cell state). A write needs a rule for its exact node (type, range or listed values), is prepared first and released by a second request with a one-use confirmation id that expires and belongs to the caller who asked, is refused unless the safety state of the cell is a fresh READY at both steps, needs its own scopes, and every decision goes into a hash chain listed by `GET /command/write-audit`. There is still no executor that writes to a PLC: `GATEWAY_WRITE_SIMULATED=1` uses an in-memory controller, and otherwise a committed write ends as `probe_only` (`src/writeGate.ts`).

## [0.1.7] - A variable of its own for the listen port, the test count out of the manifest notes and the universal README

- **The listen port has a variable of its own:** `HYDRA_UMC_GATEWAY_PORT` wins over the shared `PORT`, which several services of one machine read (a shared environment file could silently move this service onto another one's port). `PORT` still works as a last resort and prints a warning; the container health check follows the same order.

- **The notes of the project manifest no longer carry a hand-written test count:** the counts went out of date at every change; the number of tests is stated by the README, which is checked against the code.
- **README in the universal layout:** the README and its seven translations follow the layout that the four families share (22 sections in a fixed order), with an architecture picture and a repository-structure picture drawn from `docs/architecture.json` and `docs/structure.json`; the CI validator checks both pictures and the file tree.

- **The layout of the README is checked in the CI:** the validator runs `tools/universal_readme_check.py` and lists, as a warning, what differs from the universal layout of the README.

## [0.1.6] - Scopes per protocol and operation and the compose file publishes the MQTT broker over TLS only

### Firmware and protocol

- **Scopes per protocol and operation.** A token must name what it may do in `scope` (or `scopes` / `scp`): `mqtt:publish`, `opc-ua:read`, `mtconnect:read`, `<protocol>:*` or `*`. A valid token without the scope of the command is refused with 403 (`rejected_scope`); the allowlist still applies after it. `GATEWAY_REQUIRE_SCOPES=0` restores the old behaviour, and `GATEWAY_CERT_SCOPES` gives scopes to a listed client certificate (none by default).
- `GATEWAY_PROBE_MODE=protocol` makes `GET /status` check each service in its own protocol (an OPC UA Hello must be acknowledged, an MQTT CONNECT must be answered, the MTConnect `/probe` must be a device document) instead of only opening a TCP connection; the default stays the TCP and HTTP check. Checked against the real services.

### Tests, builds and checks

- `GATEWAY_STRICT_TARGETS=1` checks that an OPC-UA target is a NodeId and an MTConnect target a path of the agent, with a clear 400 otherwise; off by default.
- The READMEs no longer say that the gateway translates robotic state into OPC-UA, MQTT or MTConnect (it does not yet), and the test list in their directory tree is complete.
- Building no longer changes the version; raising it is the explicit `bump` command (`python tools/hydra_project_tool.py bump`). The build scripts only report the version they built, and CI fails if a build script runs a bump.
- Added `tools/hydra_project_tool.py`: the same `validate`, `test`, `version`, `status` and `bump` commands in every repository. The checks run with `HYDRA_UMC_CI=1` and fail if the version changes; only `bump` changes it.

### Other changes

- **The compose file publishes the MQTT broker over TLS only.** Port 8883 is published with the certificate in `MQTT_TLS_DIR`; the plain listener stays on the compose network for the gateway's probe, because a production broker no longer starts with it open beyond its machine and no TLS.
- `GATEWAY_REQUIRE_TLS_FOR_AUTH=1` refuses an Authorization header over plain HTTP from another machine; off by default.
- `GATEWAY_CERT_ALLOWED_CN` lets a verified client certificate with a listed common name command without a token, recorded as the caller in the audit log; it needs mutual TLS and is off by default.
- `GATEWAY_METRICS=1` serves `GET /metrics` with the commands by outcome and the last probe of each service.
- Every answer carries security headers, and a SIGTERM closes the listener and flushes the audit log before exiting.
- The banner follows the animated style of the ecosystem banners, with the name, the kind and the technologies of the project.

## [0.1.5] - Maturity lowered to functional

- Build version synchronized with `hydra-umc.project.json` and the repository-native version source.
- The licence is written as GPL-3.0-or-later in every header and in the package metadata.
- Maturity is functional: nothing here has been verified on real hardware yet.

## [0.1.4] - Authentication in every environment, validated commands, a /status that cannot flood the plant

- **The gateway refuses to start without `GATEWAY_JWT_SECRET` in any environment**, not only with `NODE_ENV=production`; `GATEWAY_ALLOW_ANONYMOUS=1` still says on purpose that it is an open lab gateway. It now listens on `127.0.0.1` unless `GATEWAY_BIND_HOST` says otherwise (the container image sets `0.0.0.0`; the development scripts set `GATEWAY_ALLOW_ANONYMOUS=1`).
- A token must carry `exp` (a token that never expires is valid for ever once it leaks) and `sub`, and carry `aud` when `GATEWAY_JWT_AUDIENCE` is set, so a token minted for another service that shares the secret is not accepted.
- `POST /command` validates its body: `protocol` must be exactly `OPC-UA`, `MQTT` or `MTConnect` (`"constructor"` and `"__proto__"` used to cause a `500` with a stack trace), `operation` and `target` have a maximum length, and `timeoutMs` at most 30000 (a bigger value used to overflow the timer and time out at once). Any unexpected failure, or a malformed JSON body, answers a plain JSON error without a stack trace or a server path.
- `GET /status` reuses its answer for `GATEWAY_STATUS_CACHE_MS` (default 1500 ms) and concurrent calls share one probe round, so a loop of requests no longer opens a connection to every plant service per request; the probe of the MTConnect adapter releases its response.
- The audit trail records the peer address, user agent, duration and mutual-TLS client certificate subject, and an attempt whose client hung up before the answer is recorded too (`aborted`); it no longer calls `stat()` on every record. The rate limiter drops its oldest entries past a ceiling and no longer scans every key on every request.
- An MQTT `publish` can no longer reach the AMR command topics (`vda5050/...`).
- The version is read once, and also found when the process starts from another directory.
- **Container and compose:** the image installs from the lockfile, bundles with `npm run bundle` (an image build no longer bumps the version it reports), runs as an unprivileged user on Node 24 and checks its own `/health`; `docker-compose.yml` passes through the settings of the OPC-UA server (administrator, certificate trust, host name, roster source) and of the MTConnect adapter (machine source), which the stack never configured, keeps the OPC-UA certificates and the audit trail in volumes, and gives the gateway a healthcheck.
- **CI:** a smoke test starts the real bundle and checks that `/health` reports the repository's version, that it refuses to start without a secret and that `POST /command` asks for a token; `tools/verify_compose.py` checks the structure of the compose file and the Dockerfile, and `docker compose config` validates the compose file.
- Documentation: the examples of `docs/API.md` no longer show a version the package does not have, the README no longer says that a production start is the only one that needs a secret and marks the state mapping as planned, and the manifest counts 85 tests. 85 tests.

## [0.1.3] - Production policy, honest probe-only outcome and restricted MQTT publish topics

- A production start (`NODE_ENV=production`, which the compose file sets) refuses to run without a real `GATEWAY_JWT_SECRET` (at least 32 characters, not an example, not repetitive); `GATEWAY_ALLOW_ANONYMOUS=1` states on purpose that it is an open lab gateway.
- The default executor only probes the child, so it no longer answers `accepted` (`200`): a reachable child gets `501` with outcome `probe_only` ("nothing was executed"), and an unreachable one still gets `502`.
- An MQTT `publish` may only target a concrete topic inside the gateway's own namespace (`hydra/gateway/#`, or the filters of `GATEWAY_MQTT_PUBLISH_TOPICS`); a wildcard topic, a bridge command topic (`hydra/bridges/...`) and `$SYS` are always refused with `403`.
- New `GATEWAY_BIND_HOST` chooses the interface the gateway binds to.
- `docker-compose.yml` now requires `GATEWAY_JWT_SECRET`, `MQTT_AUTH_JSON` and `MQTT_ACL_JSON` (from a `.env`, see `.env.example`) instead of starting a production gateway and broker open.
- Tests for the probe-only outcome, the refused topics and the production policy (64 tests); `docs/API.md`, `.env.example` and the 7 READMEs describe it, plus a Portuguese README.

## [0.1.2] - Rate limiting and an immutable audit trail for POST /command

- **Rate limiting:** `POST /command` had no volumetric protection at all
  beyond `CommandDispatcher`'s own concurrency backpressure (which only
  bounds requests in flight right now, not the rate a caller is allowed
  to send them at over time). A hand-rolled, in-memory, per-caller
  fixed-window limiter (`src/rateLimit.ts`) now returns 429 once a caller
  exceeds `GATEWAY_COMMAND_RATE_MAX` requests (default 60) within
  `GATEWAY_COMMAND_RATE_WINDOW_MS` (default 60s) - no new dependency,
  matching this project's own dependency-light `package.json`.
- **Immutable audit trail:** every real `POST /command` attempt - accepted,
  allowlist-rejected, rate-limited, unauthenticated, an invalid request
  body - is now logged as a real, append-only JSON line
  (`src/audit.ts`, default `logs/command-audit.log`): timestamp, caller
  identity when authenticated, protocol/operation/target, the real
  specific outcome, and the resulting HTTP status. Mirrors
  HYDRA-UMC-SERVER's own `industrialLog()` convention: one persistent
  write stream kept open for the process lifetime, append-mode, with the
  same size-based single-file rotation.

## [0.1.1] - Real per-command caller authentication

- **Real per-command caller authentication:** `POST /command` now supports
  opt-in `GATEWAY_JWT_SECRET`. Set, every request needs a valid HS256
  `Authorization: Bearer <token>` or it is rejected (`401` missing, `403`
  invalid/wrong algorithm) before it ever reaches the allowlist. Unset,
  behavior is unchanged from before - the startup banner says so in plain
  text either way. Independent of, and complementary to, mTLS.
- **Timeout-safe backpressure:** a `POST /command` timeout now ends only the
  caller's response budget. Its in-flight capacity stays reserved until the
  real executor settles, so an uncooperative downstream cannot create
  unbounded abandoned work by repeatedly timing out. Late executor failures
  are observed and cannot become unhandled promise rejections.
- **API contract clarification:** `docs/API.md` now documents the exact
  `504` boundary and the intentionally read-oriented v0 command surface.

## [0.1.0] - Real TLS/mTLS on the gateway's own HTTP API

- Found on code review: this project's
  own README already advertised a "Security: mTLS / TLS 1.3" badge and
  "Mutual TLS (mTLS) and certificate-based authentication for all factory
  connections" as a delivered Key Feature, but `src/server.ts` was, for
  real, plain HTTP (bare `app.listen()`) with zero TLS code anywhere - a
  real gap between a public security claim and the actual behavior.
- **`src/tls.ts`** (new) - `resolveTlsConfig()` reads real, optional env
  vars: `TLS_CERT_PATH`/`TLS_KEY_PATH` switch the gateway to real HTTPS
  (`minVersion: "TLSv1.2"` - TLS 1.0/1.1 are never negotiated); adding
  `TLS_CLIENT_CA_PATH` turns that into real mutual TLS (`requestCert:
  true, rejectUnauthorized: true`), refusing the TLS handshake itself for
  any client without a certificate signed by that CA. Deliberately fails
  loud: a configured-but-unreadable path throws at startup rather than
  silently falling back to plaintext HTTP - only the complete absence of
  both TLS_CERT_PATH and TLS_KEY_PATH means "TLS not configured yet".
- **`src/server.ts`** - `main()` now calls `resolveTlsConfig()` and
  creates `https.createServer(tlsConfig, app)` instead of a bare
  `app.listen()` when TLS is configured; the startup banner gained a
  `SECURITY:` line reporting which of the three real modes (plain HTTP /
  TLS / mutual TLS) is active.
- **`tests/tls.test.ts`** (new, 9 tests) - real X.509 material generated
  fresh via the real `openssl` binary in a temp directory (never a
  committed fixture): config-resolution edge cases, plus a genuine
  end-to-end mTLS handshake test against a real `https.Server` - proving
  a client presenting a CA-signed certificate connects successfully, and
  a client presenting none is refused at the TLS handshake itself, not a
  later application-level check.
- **`.env.example`**/**`docs/API.md`** (new "Security: TLS / mutual TLS"
  section)/README (all 7 languages) - badge corrected from the unpinned
  "TLS 1.3" claim to the real "TLS 1.2+" floor this implementation
  actually enforces; the Key Features bullet now describes the real,
  opt-in, gateway-only scope instead of implying mTLS already covers
  "all factory connections" (the three protocol children are still
  reachability-probed over their own native transports, unchanged).
- Verified: `npm run typecheck`, full `npm test` (42/42, including the
  new suite), `npm run build`.

## [0.0.8] - Fixed the Docker image: MODULE_NOT_FOUND on every real run

- **`Dockerfile`'s runtime stage never installed dependencies** - real bug
  found live building and running this image (and its 3 real children -
  HYDRA-UMC-OPCUA-SERVER, HYDRA-UMC-MQTT-BROKER,
  HYDRA-UMC-MTCONNECT-ADAPTER, same fix applied to each) for the first
  time via this repo's own `docker-compose.yml`: the build stage bundles
  with esbuild's own `--packages=external` (deliberate - keeps real npm
  dependencies as real `require()` calls rather than inlining them), so
  the runtime stage needed them installed separately - it never was, so
  every container crashed immediately with `MODULE_NOT_FOUND` on every
  real start. Now copies `package-lock.json` too and runs
  `npm ci --omit=dev` in the runtime stage, the same pattern
  HYDRA-UMC-OS's own `install_server.sh` already uses for
  HYDRA-UMC-SERVER (also esbuild + `--packages=external`). Verified
  live: `docker compose up -d --build` now brings up all 4 containers
  and stays up, and this repo's own `GET /status` reports
  `"allReachable":true` for all 3 children with real measured
  latencies.

## [0.0.7] - Fast /health, separate from the real deep /status diagnostic

- **`GET /health`** (new) - answers 200 immediately, with no downstream
  child probes. Found live while running the whole ecosystem to check it
  end-to-end: `/status` is a genuine deep diagnostic (a real reachability
  probe against every configured child, each with its own real connect
  timeout that legitimately takes ~2s when a child is down) - pointed at
  that as its `health_path`, HYDRA-UMC-SERVER's own ecosystem-wide
  `/api/ecosystem/status` scanner (which budgets only 800ms per probe)
  reported this gateway as DOWN whenever its children were unreachable,
  even though the gateway process itself was perfectly healthy. `/status`
  itself is unchanged - still the real per-child diagnostic, just no
  longer doing double duty as a liveness probe too.
- `hydra-umc.project.json`'s own `service.health_path` updated from
  `/status` to `/health` to match.
- Verified: 2 new tests (`tests/server.test.ts`, one proving `/health`
  answers in well under the scanner's own 800ms budget, one proving it
  stays 200 with every child stand-in closed) - 33/33 passing. Also
  verified live against a real running instance: `/api/ecosystem/status`
  flipped from `live: false` to `live: true` for this project after the
  fix, with no other project's probe affected.

## [0.0.6] - Fixed a real version drift, again

- Re-hit the exact same class of bug 0.0.3's own changelog entry already
  documented and fixed in `build.sh`/`build.bat`: calling
  `bump_manifest_version.py` directly (bypassing those scripts) before
  ever running a real `npm run build` left `package.json` one step
  behind once `npm run build`'s own wired-in `scripts/bump-version.mjs`
  ran and bumped it again. Reconciled with `bump_manifest_version.py
  --sync`, matching the real intended order those build scripts already
  encode. 30/30 tests still passing.

## [0.0.5] - Real ecosystem live-status opt-in

- **`hydra-umc.project.json`** declares its real `service.port` (8000)
  and `health_path` (`/status`) - HYDRA-UMC-SERVER's ecosystem status
  endpoint now does a real HTTP GET against it (expecting 2xx) instead
  of only reporting static manifest metadata.

## [0.0.4] - Found on code review: masked-timeout fix and a dangling private-file reference

- **`src/command.ts`** - fixed `withTimeout()`: the `promise.then((value) => {...})` chain had no rejection handler and the wrapping `new Promise((resolve) => {...})` never called `reject`, so an executor that throws/rejects instead of resolving would hang silently until `timeoutMs` elapsed (masking a real executor error as `status: "timeout"`) and would also leave an unhandled promise rejection - which crashes the process by default under modern Node. `withTimeout()` now uses `promise.then(onResolve, onReject)` so whichever of the executor or the timer settles first resolves/rejects the returned promise, and the other becomes a no-op rather than firing late. `CommandDispatcher.dispatch()` now catches a rejecting executor and reports it as a new `"executor_error"` outcome (mapped to HTTP `500` in `server.ts`) instead of letting the exception propagate. The current default executor (`probeTcp`/`probeHttp`-backed, see `probes.ts`) never actually rejects today, so this was latent - but it is exactly the failure mode a future real protocol-level write executor would hit.
- **3 new tests** (`tests/command.test.ts`) using a deliberately-throwing executor: asserts the outcome is `"executor_error"` (never `"timeout"`), asserts no `unhandledRejection` fires via a real `process.on("unhandledRejection", ...)` listener, and asserts the in-flight capacity slot is still freed after the executor rejects. 30 tests total, all passing.
- **`src/probes.ts`** - reworded two comments to remove dead references and
  make their technical scope self-contained, without changing behaviour.
- Both issues were found on code review across the HYDRA-UMC repos, not from a user-reported failure.

## [0.0.3] - Real v0: command allowlist, backpressure and timeout

- **`src/command.ts`** (new) - `CommandDispatcher`: the real decision layer in front of relaying a command to a protocol bridge. `DEFAULT_ALLOWLIST` is default-deny per protocol - v0 only allows read-like/publish operations (`OPC-UA: read`, `MQTT: publish`, `MTConnect: read`); nothing that could alter a live PLC's state is allowlisted yet. `dispatch()` checks authorization first (never influenced by load), then enforces backpressure (no more than `maxConcurrent`, default 4, commands run at once - anything beyond that is rejected immediately, never queued unboundedly), then runs the command's executor under a timeout (default 2000ms). The default executor (wired in `server.ts`) reuses this project's own real reachability probes (`probes.ts`) - a command cannot be relayed to a child that isn't there; honest about not yet performing an actual protocol-level write.
- **`src/server.ts`** - new `POST /command` endpoint: validates `{ protocol, operation, target, timeoutMs? }`, dispatches through a single app-scoped `CommandDispatcher` (shared across requests, so backpressure means something), and maps the outcome to real HTTP status codes (`200` accepted, `403` unauthorized, `429` backpressure, `504` timeout, `502` downstream unreachable, `400` malformed body). `buildApp()` accepts an injectable `commandDispatcher` for tests.
- 18 new tests (12 unit tests for `CommandDispatcher` covering authorization precedence over capacity, backpressure claiming/freeing slots, timeout freeing its slot without leaking capacity, and downstream failure reporting; 6 integration tests for `POST /command` including a real reachability probe against a live/dead child and a real concurrent-request backpressure race). 27 tests total.
- Fixed `build.sh`/`build.bat`: both called `bump_manifest_version.py` (no `--sync`) before `npm run build`, which bumps `package.json`'s native version a second time via `scripts/bump-version.mjs` - left native one step ahead of the manifest. Reordered: `npm run build` bumps the native version first, then `bump_manifest_version.py --sync` runs after.
- Real verification beyond the test suite: ran the compiled `dist/server.cjs` and issued real `POST /command` requests - an allowlisted `OPC-UA read` against a not-actually-running child correctly returned `502 downstream_unreachable` (real TCP timeout), an `OPC-UA write` correctly returned `403 rejected_unauthorized`, and a malformed body correctly returned `400`.

## [0.0.2] - Real reachability checks against all three siblings

- **`src/probes.ts`** - real network probes: `probeTcp()` (a real TCP connect, used for OPC-UA and MQTT - both raw TCP protocols) and `probeHttp()` (a real HTTP GET, used for MTConnect since it's already an HTTP service and a real `/probe` call is a stronger, application-level signal than a bare TCP connect). Neither performs a full protocol handshake yet (a real OPC-UA Hello or MQTT CONNECT) - documented explicitly as real, deferred scope rather than silently implied by the word "reachable".
- **`GET /status` now makes a real, live check on every request** instead of returning the static children list it used to - each child's `reachable`, `latencyMs` and (on failure) `error` come from an actual probe made at request time, not a cached or assumed value. `allReachable` is `true` only when all three real checks pass.
- **Host/port/URL configurable via env vars** (`OPCUA_HOST`/`OPCUA_PORT`, `MQTT_HOST`/`MQTT_PORT`, `MTCONNECT_URL`), defaulting to the exact service names `docker-compose.yml` already uses (`opcua-server`, `mqtt-broker`, `mtconnect-adapter`) so the Docker stack needs zero extra configuration, while local (non-Docker) development can point them at `127.0.0.1`.
- **9 new tests** (`tests/probes.test.ts`, `tests/server.test.ts`) - real TCP/HTTP stand-in servers started and then genuinely closed mid-test, proving `/status` flips a specific child to `reachable:false` on the very next request rather than caching an earlier "all up" result.
- **Real end-to-end integration verified**: all three real siblings (HYDRA-UMC-OPCUA-SERVER, HYDRA-UMC-MQTT-BROKER, HYDRA-UMC-MTCONNECT-ADAPTER) were started for real via `tsx src/server.ts`, this Gateway was pointed at them over real localhost sockets, and `GET /status` correctly reported `allReachable:true`; one sibling was then actually killed and the very next `GET /status` correctly flipped it to `reachable:false` with a real `ECONNREFUSED` error message, while the other two stayed `true`. This is the concrete cross-service proof behind this release, not just unit-level test coverage.
- **`src/version.ts`** - `version` in `GET /status`'s response now reads `package.json`'s real, current version at runtime instead of the hardcoded `"0.0.0"` placeholder string.
- **`build.sh`/`build.bat`** - now run the real test suite (`npm test`) as a required step before compiling; a failing test fails the build.

## [0.0.1] - Automatic version bump on build

- Added `scripts/bump-version.mjs` (copied/adapted from HYDRA-UMC-SERVER's
  own) and wired it into `package.json`'s `build` script - this project
  no longer relies on a manual version edit before each real build, like
  every other Node project in the ecosystem.

## [0.0.0] - Initial scaffolding

- **`src/server.ts`** - minimal real entry point (prints identity/version, exits 0 after a health-check listener comes up). No protocol-translation logic yet - the industrial-gateway routing between OPC-UA/MQTT/MTConnect and this ecosystem's own REST/WebSocket API lands in a later pass.
- **`package.json`** - project metadata, no runtime dependencies yet.
- **`build.sh` / `build.bat`** - `npm install && npm run build`.
- **`dev.sh` / `dev.bat`** - run against source directly (no build step) for local development.

## Earlier history

### Documentation - Real HTTP API reference

- **`docs/API.md`** (new) - `GET /status` documented from the actual
  `server.ts`/`probes.ts` code: full real example response, every field's
  exact meaning, and the env vars that configure each child probe.
  Cross-checked against the existing real integration test suite
  (`tests/server.test.ts`, `tests/probes.test.ts` - 9/9 passing).
  Documentation-only - no code changed, no version bump.
