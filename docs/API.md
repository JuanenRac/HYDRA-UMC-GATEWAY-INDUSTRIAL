# HTTP API Reference

Real Express server implemented in
[`src/server.ts`](../src/server.ts). One endpoint, one job: aggregate a
live reachability check of the three protocol bridges this Gateway
fronts (HYDRA-UMC-OPCUA-SERVER, HYDRA-UMC-MQTT-BROKER,
HYDRA-UMC-MTCONNECT-ADAPTER) into a single status surface.

Listens on `127.0.0.1:8000` by default (`HYDRA_UMC_GATEWAY_PORT` changes the port,
`GATEWAY_BIND_HOST` the interface; the container image sets `0.0.0.0`).
`GET /health` and `GET /status` have no application-level authentication unless
`GATEWAY_IDENTITY_KEY_FILE` is set. `POST /command` needs a token: the gateway
does not start without `GATEWAY_JWT_SECRET` (or one of the other identities
below) unless `GATEWAY_ALLOW_ANONYMOUS=1`.

---

## Security: TLS / mutual TLS

Plain HTTP by default (fine for local development or a deployment behind
its own reverse proxy/VPN). Setting `TLS_CERT_PATH`/`TLS_KEY_PATH`
switches this server to real HTTPS; additionally setting
`TLS_CLIENT_CA_PATH` turns that into real mutual TLS - the TLS handshake
itself is refused for any client that doesn't present a certificate
signed by that CA, before any request is even parsed. See
[`src/tls.ts`](../src/tls.ts) for the real implementation and
[`.env.example`](../.env.example) for the three variables. A configured-
but-unreadable path is a real startup error, never a silent fall-back to
plaintext HTTP - see the real startup banner's own `SECURITY:` line for
which of the three modes (plain HTTP / TLS / mutual TLS) is active.

---

## Security: per-command caller authentication (`POST /command`)

`GATEWAY_JWT_SECRET` (32 characters or more). The gateway refuses to start without
it unless `GATEWAY_ALLOW_ANONYMOUS=1` states that this is an open lab gateway, or an
identity key or a client-certificate list takes its place (see the table below). With it,
every `POST /command` request must carry `Authorization: Bearer <token>`,
a JWT signed with that same secret using HS256 (the algorithm is pinned
explicitly in [`src/auth.ts`](../src/auth.ts), never left to the
library's default, as defense-in-depth against algorithm-confusion
attacks). Missing header is `401`; an invalid, expired, or wrong-algorithm
token is `403` - both checked before the request ever reaches the
allowlist. This is independent of mTLS: mTLS (when configured) identifies
the TLS peer, this identifies who issued the specific command.

---

## `GET /health`

A fast liveness probe, deliberately separate from `/status` below: it answers
"is the gateway process itself up" and never waits on a child. No downstream
probe is made, so it stays fast (well under the ~800ms budget
HYDRA-UMC-SERVER's ecosystem-wide `/api/ecosystem/status` scanner allows per
project) even when all three children are unreachable - `hydra-umc.project.json`'s
own `service.health_path` points at this route rather than `/status` for
exactly that reason.

**Response** - always `200`:

```json
{ "gateway": "HYDRA-UMC-GATEWAY-INDUSTRIAL", "version": "X.Y.Z", "status": "ok" }
```

---

## `GET /status`

Runs a **real network probe** against each child - a TCP connect for OPC-UA/MQTT (`probeTcp()`), a real HTTP `GET` for MTConnect (`probeHttp()`), both in [`src/probes.ts`](../src/probes.ts). It is not a static list - kill a child process and the next probe round reflects it. Every probe round opens a connection to each child, so an answer is reused for `GATEWAY_STATUS_CACHE_MS` (default 1500 ms) and callers that arrive while a round is running share its answer: a loop of requests cannot turn into a connection flood against the plant services. The answer names the children's hosts and ports and the underlying error text, and the route has no authentication of its own: keep the port on a trusted network.

**Response** - always `200`:

```json
{
  "gateway": "HYDRA-UMC-GATEWAY-INDUSTRIAL",
  "version": "X.Y.Z",
  "allReachable": true,
  "children": [
    {
      "name": "HYDRA-UMC-OPCUA-SERVER",
      "protocol": "OPC-UA",
      "endpoint": "opc.tcp://opcua-server:4840/HYDRA-UMC-OPCUA-SERVER",
      "reachable": true,
      "latencyMs": 4
    },
    {
      "name": "HYDRA-UMC-MQTT-BROKER",
      "protocol": "MQTT",
      "endpoint": "mqtt://mqtt-broker:1883",
      "reachable": true,
      "latencyMs": 2
    },
    {
      "name": "HYDRA-UMC-MTCONNECT-ADAPTER",
      "protocol": "MTConnect",
      "endpoint": "http://mtconnect-adapter:5000/probe",
      "reachable": false,
      "latencyMs": 2001,
      "error": "connect ECONNREFUSED"
    }
  ]
}
```

**Fields**

- `gateway` - fixed identity string.
- `version` - this service's own `package.json` version.
- `allReachable` - `true` only if every child's `reachable` is `true`.
- `children[]` - one entry per bridge, in this fixed order (OPC-UA, MQTT, MTConnect):
  - `name` - the sibling repo's name.
  - `protocol` - `"OPC-UA"` / `"MQTT"` / `"MTConnect"`.
  - `endpoint` - the exact address probed (host/port/URL - configurable per child, see below).
  - `reachable` - result of the real probe for *this* request.
  - `latencyMs` - how long the probe took; on a timeout this is close to `PROBE_TIMEOUT_MS` (default `2000`).
  - `error` - present only when `reachable` is `false`: the underlying connection/HTTP error message.
  - `detail` - present only in protocol mode, for a child that is up but needs attention (an MQTT broker that refused the probe's credentials).

**Configuration** (env vars, all optional - defaults match `docker-compose.yml`'s service names):

| Var | Default | Affects |
|---|---|---|
| `HYDRA_UMC_GATEWAY_PORT` | `8000` | This server's own listen port. It wins over `PORT`. |
| `PORT` | - | Last resort for the listen port when the variable above is not set (a warning is printed): several services of one machine read it, so prefer the specific variable. |
| `PROBE_TIMEOUT_MS` | `2000` | Timeout for every child probe. |
| `GATEWAY_STATUS_CACHE_MS` | `1500` | How long a `/status` answer is reused. |
| `OPCUA_HOST` / `OPCUA_PORT` | `opcua-server` / `4840` | OPC-UA TCP probe target. |
| `MQTT_HOST` / `MQTT_PORT` | `mqtt-broker` / `1883` | MQTT TCP probe target. |
| `MTCONNECT_URL` | `http://mtconnect-adapter:5000/probe` | MTConnect HTTP probe target. |
| `GATEWAY_PROBE_MODE` | `tcp` | `protocol` makes every probe speak the protocol of its child (see below). Any other value stops the start. |
| `GATEWAY_MQTT_PROBE_USERNAME` / `GATEWAY_MQTT_PROBE_PASSWORD` / `GATEWAY_MQTT_PROBE_CLIENT_ID` | unset | The account the MQTT probe connects with in protocol mode (a broker with authentication needs a read-only account of its own; the client ID must start with that account's prefix). Without them the probe connects anonymously with a random `hydra-gateway-probe-...` ID. |

### Probe modes

`tcp` (the default) opens a TCP connection to OPC-UA and MQTT and GETs the MTConnect URL expecting a 2xx. That proves a port is open, not that the service behind it works: a web server on 4840 would be "reachable".

`protocol` says the first words of each protocol, so "reachable" means what it says:

- **OPC-UA**: an OPC UA TCP `Hello` is sent and an `Acknowledge` must come back. An `Error` message, silence or another protocol is unreachable.
- **MQTT**: an MQTT 3.1.1 `CONNECT` is sent and a `CONNACK` must come back. Return code 0 is reachable; 4 and 5 (the broker wants credentials) are reachable with a `detail` that says so; any other code, silence or another protocol is unreachable. The probe disconnects at once. Every `/status` round connects to the broker once (at most once per `GATEWAY_STATUS_CACHE_MS`).
- **MTConnect**: the body of the URL must be an `MTConnectDevices` document (at most 256 KiB are read); an `MTConnectError`, an HTML page or an empty body is unreachable.

All three were checked against the real HYDRA-UMC-OPCUA-SERVER, HYDRA-UMC-MQTT-BROKER and HYDRA-UMC-MTCONNECT-ADAPTER, and against small servers that accept the connection and say nothing.

## Headers, metrics and shutdown

Every answer carries `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY` and `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`; `X-Powered-By` is off.

With `GATEWAY_METRICS=1`, `GET /metrics` serves the Prometheus text format: `hydra_gateway_uptime_seconds`, `hydra_gateway_status_probes_total`, `hydra_gateway_commands_total{outcome="..."}` (every `POST /command` attempt by its audit outcome, whichever step answered it) and, for the last probe of each child, `hydra_gateway_child_reachable` and `hydra_gateway_child_probe_latency_milliseconds`. It carries numbers and the three child names, and is open like `GET /status`.

On `SIGTERM` or `SIGINT` the gateway stops accepting connections, closes the idle ones and waits for the audit log to be written to disk before it exits (after five seconds at most).

---

## `POST /command`

The v0 command surface is deliberately read-oriented: only explicitly
allowlisted operations are accepted (`read` for OPC-UA/MTConnect, `publish`
for MQTT and, with `GATEWAY_MODBUS_MAP_FILE`, `read` for Modbus). It rejects other operations with `403`, applies bounded shared
concurrency (`429`), and returns `504` when an executor exceeds its request
budget. A `504` means the caller's response budget expired; it does **not**
claim that a downstream operation was cancelled. The dispatcher keeps that
capacity slot reserved until the underlying executor actually settles, so a
slow or stuck child cannot repeatedly time out and bypass backpressure.

Modbus is the only protocol whose operations are really performed (see
[MODBUS.md](MODBUS.md)). For the other three the default executor makes the
same real reachability probe used by `GET /status`: when the target child is
reachable it answers `501` with outcome `probe_only` (the child answered, but
**nothing was executed** - a caller must not read it as a carried-out order), and
otherwise `502`. `accepted` (`200`) is reserved for an executor that really
performs the operation.

An MQTT `publish` may only target a concrete topic (no wildcards) inside the topics
this gateway is allowed to publish to: `hydra/gateway/#` by default, or the filters
of `GATEWAY_MQTT_PUBLISH_TOPICS`. Of the ecosystem's `hydra/` namespace only
`hydra/gateway/` can ever be published to, and the VDA 5050 prefixes (`vda5050/`,
`uagv/`) never. The bridges' command topics (`hydra/bridges/...`)
and `$SYS` are never reachable through the gateway, whatever is configured: a free
publish there would be an unauthenticated order to a machine. A refused topic is
`403` (`rejected_unauthorized`).

| Var | Default | Affects |
|---|---|---|
| `GATEWAY_JWT_SECRET` | unset | Signs the `Authorization: Bearer` token `POST /command` requires. The gateway refuses to start, in any environment, without a secret of at least 32 characters that is not an example value. A token needs `exp` (it must expire) and `sub` (who issued the command; it is the `caller` of the audit trail). |
| `GATEWAY_IDENTITY_KEY_FILE` | unset | The common identity of the family (off by default). A file with the signing key of HYDRA-UMC-SERVER (at least 32 characters). With it on nothing is open: `GET /health`, `/status`, `/status/stream`, `/metrics` and `POST /command` need `Authorization: Bearer <token of the SERVER>` (HS256, `exp`, `username`, `role`); `viewer` reads, `operator` and `admin` also command; `401` with no token, `403` for an invalid one or a viewer on `POST /command`. `GATEWAY_JWT_SECRET` is then optional (a token of that secret is still accepted on `POST /command`). |
| `GATEWAY_IDENTITY_SCOPES` | `opc-ua:read mqtt:publish mtconnect:read modbus:read` | What an operator or administrator identity may run on `POST /command` (`<protocol>:<operation>`, `<protocol>:*` or `*`). The default is exactly what the allowlist gives without configuration: an identity adds no power the allowlist did not already give. Writes still go through the write gate. |
| `GATEWAY_JWT_AUDIENCE` | unset | When set, the token must also carry this `aud`. |
| `GATEWAY_REQUIRE_SCOPES` | on | A token must carry a `scope` (space separated; or a `scopes` / `scp` array) naming `<protocol>:<operation>` (`mqtt:publish`, `opc-ua:read`, `mtconnect:read`), `<protocol>:*` or `*`; a valid token without the scope of the command is answered 403 (`rejected_scope`). `0` accepts any valid token for any allowlisted operation. A gateway without caller authentication is not judged. |
| `GATEWAY_CERT_SCOPES` | none | The scopes of a client certificate whose CN is in `GATEWAY_CERT_ALLOWED_CN` (comma separated). |
| `GATEWAY_ALLOW_ANONYMOUS` | unset | `1` states, on purpose, that this is an open lab gateway: it starts without a secret and `POST /command` has no caller authentication beyond the allowlist. |
| `GATEWAY_MQTT_PUBLISH_TOPICS` | `hydra/gateway/#` | Comma-separated MQTT filters an MQTT `publish` may target. |
| `GATEWAY_BIND_HOST` | `127.0.0.1` | The interface the gateway binds to (the container image sets `0.0.0.0`). |
| `GATEWAY_STRICT_TARGETS` | unset | `1` checks the format of `target`: an OPC-UA target must be a NodeId (`ns=2;s=Line1.Status`, `i=2253`, `g=...`, `b=...`), an MTConnect target a path of the agent (`/current`, `/sample?from=10&count=5`, `/HydraNode_1/probe`); anything else is a `400` that says what was expected. MQTT topics have their own check. Off, any text within the length limits is accepted, as before. |
| `GATEWAY_REQUIRE_TLS_FOR_AUTH` | unset | `1` refuses (`403`, outcome `auth_plain_http`) a request that carries an `Authorization` header over plain HTTP from another machine, before the token is looked at. Over TLS, and from loopback (a reverse proxy that terminates TLS on the same machine), it is accepted. |
| `GATEWAY_CERT_ALLOWED_CN` | unset | Comma-separated common names. With mutual TLS on (`TLS_CLIENT_CA_PATH`), a client whose verified certificate has one of these CNs may command without a token and is recorded as the caller `cert:<CN>`. Any other client still needs a valid token when `GATEWAY_JWT_SECRET` is set (`401`) and is refused with `403` when it is not. The list without mutual TLS stops the start. With the list and mutual TLS the secret is no longer required to start (a secret that is set is still checked). |
| `GATEWAY_METRICS` | unset | `1` serves `GET /metrics`. |
| `GATEWAY_COMMAND_RATE_MAX`, `GATEWAY_COMMAND_RATE_WINDOW_MS` | `60`, `60000` | Rate limit of `POST /command` per caller: an in-memory, fixed-window limiter answers `429` once a caller sends more than the maximum requests within the window (60 per minute by default). It bounds the rate over time; the concurrency limit above bounds what is in flight at once. |

**Request validation.** `protocol` must be exactly `OPC-UA`, `MQTT`, `MTConnect` or `Modbus`, `operation` (at most 64 characters) and `target` (at most 512) must not be empty, and `timeoutMs`, when present, must be a positive number of at most 30000: anything else is a `400` with a JSON body (a malformed JSON body too, and an unexpected failure is a plain `500 {"error":"internal error"}`: an answer never carries a stack trace or a server path). The bridges' command topics (`hydra/bridges/...`, `vda5050/...`) and `$SYS` are never reachable through an MQTT `publish`.

**Audit trail.** Every attempt is logged (`logs/command-audit.log`, rotated at 10 MiB) with its outcome, the caller, the peer address, the user agent, the duration and, on a mutual-TLS connection, the client certificate subject; an attempt whose client hung up before the answer is logged too, with `aborted: true`.

## Writes to a controller (`write`, `write_commit`)

Off by default: with `GATEWAY_WRITES` unset, `write` and `write_commit` are not operations of the gateway (`403`, `rejected_unauthorized`), for any protocol. OPC-UA and Modbus have them. `GATEWAY_WRITES=1` also needs
`GATEWAY_CELL_STATE_URL` and rules (`GATEWAY_WRITE_RULES_FILE`, or a Modbus map with writable registers), and the gateway refuses to start without them (it would either refuse everything or write blind); the start announces that writes are on.

1. **A rule for every node.** `GATEWAY_WRITE_RULES_FILE` is a JSON list; each rule names one exact NodeId (no wildcards), its `type` (`number`, `boolean`, `string`) and, for a number, `min` and `max` (an unbounded setpoint is not a rule) or `values`. A node with no rule cannot be written; a bad rule stops the start.
2. **Two steps.** `{"protocol": "OPC-UA", "operation": "write", "target": "ns=2;s=Line1.Setpoint", "value": 42}` checks the node, the value and the cell, writes nothing, and answers `202` with `{"status": "write_prepared", "confirmId", "expiresAtMs"}`.
   `{"operation": "write_commit", "target": ..., "confirmId": ...}` releases it: the id lasts `GATEWAY_WRITE_CONFIRM_TTL_MS` (default 30000, at most 300000), can be used once and only by the caller it was handed to (the `sub` of the token); a wrong try burns it. The confirmation is also tied to the protocol of the first step: a `modbus:` node is only prepared with `Modbus`, and a commit that names another protocol is refused. A refusal is `403` `rejected_write` with the reason.
3. **The state of the cell.** Both steps read `GATEWAY_CELL_STATE_URL` (a GET answering the `SafetyState` of the SDK: `{"state": "READY", "timestamp_utc": "..."}`). Only a READY not older than `GATEWAY_CELL_STATE_MAX_AGE_MS` (default 2000) lets a write through; INHIBITED, FAULT, SAFE_STOP, an old reading, an unreadable one or no source refuse (the one exception is the `safeValue` a Modbus register may declare, below). The URL to use is `GET /state` of HYDRA-UMC-SAFETY-ZONES (`http://<host>:<port>/state`, with its token in `GATEWAY_CELL_STATE_TOKEN_FILE`): the state is read from its `sdkSafetyState`; its signature is not checked. Do not point it at a `/health` route (HYDRA-UMC-SERVER's says READY about its own process, not about the cell): an answer with `service` or `checks` is refused as not being a cell state. When that service asks for a credential, `GATEWAY_CELL_STATE_TOKEN_FILE` names a file with the token, which is sent as `Authorization: Bearer` (unset by default: no header). With a token no redirection is followed, and the gateway refuses to start if the URL is plain `http://` to another machine, unless `GATEWAY_CELL_STATE_ALLOW_PLAINTEXT=1`.
4. **Scopes.** A token needs `opc-ua:write` for the first step and `opc-ua:write_commit` for the second (or `opc-ua:*`).
5. **A signed chain of decisions.** Every decision is recorded with the SHA-256 of the previous record and, unless `GATEWAY_WRITE_AUDIT_SIGNING=off`, an HMAC-SHA256 signature of that hash with the key in `GATEWAY_WRITE_AUDIT_KEY_FILE` (at least 32 characters; the start fails without it, so an unsigned chain is a choice made on purpose). `GET /command/write-audit` (same authentication as `POST /command`) lists the last 1000 records and answers `chainIntact`, `signed` and `head` (`seq`, `hash`, `sig` of the newest record). A record edited or removed in the middle breaks the chain; without the key nobody can rebuild it with valid signatures; a verifier that keeps an earlier `head` notices a cut tail when a later answer no longer holds that record. `GATEWAY_WRITE_AUDIT_FILE` keeps the records on disk (one JSON line each, owner-only permissions): the start reads the file back and refuses to run from one that does not verify (only a last record cut short by a power cut is moved to `<file>.torn-<time>` and noted in the chain), and if a record cannot be written no write is accepted until the gateway is restarted.

### Contract for a real write executor

The gate is complete and has no consumer that writes to a PLC yet. The first real executor (a `CommandExecutor` for OPC-UA, Modbus or S7) must keep these rules:

- It receives a write only from the second step, after the gate released it: `{protocol, operation: "write", target, value, caller}`. It must never be reachable by any other path, and it performs nothing for an operation other than `write`.
- It writes exactly the node and the value it was given, with the data type of the rule (no conversion that changes the value), and reads the value back when the protocol allows it.
- It answers `{ok: true}` only when the controller confirmed the write, `{ok: false, detail}` when it did not, and `executed: false` for anything it only probed. A timeout is an answer too: the gateway records every outcome in the chain (`write_executed`).
- It holds no credentials in the repository or in the logs; they come from the environment or a file with owner-only permissions.
- It brings a test with the simulated controller (`createSimulatedController`) as the model, and the tests of the gate keep passing with it.

The adapter for the URTC tool heads is meant to be a connector of this gateway (read only first, through HYDRA-UMC-CONNECTOR-HUB); its writes will follow this same gate.

Modbus and S7 follow the same gate once their executors exist: a rule names the register or the data block address as the `target`, with the same type and range.

A committed write is waited for as long as the device needs (65 s at most; `timeoutMs` does not shorten it). When it was sent and nobody knows whether it was applied, the answer is `502` `write_in_doubt`: read the value before repeating it; a result that arrives later is added to the chain.

No executor that writes OPC-UA, MQTT or S7 exists: with the default executor a committed write ends as `probe_only` (`501`) and nothing was written. `GATEWAY_WRITE_SIMULATED=1` sends the writes to an in-memory controller to try the whole path without a PLC.

---

## Modbus TCP (`protocol: "Modbus"`)

Off unless `GATEWAY_MODBUS_MAP_FILE` points at a map. The target of a command is `modbus:<device>/<register>`, with the names of the map.

```json
{"devices": [{
  "id": "plc1", "host": "10.0.0.20", "port": 502, "unitId": 1, "timeoutMs": 1500,
  "registers": [
    {"name": "temp", "table": "input", "address": 10, "type": "int16", "scale": 0.1},
    {"name": "setpoint", "table": "holding", "address": 20, "type": "uint16", "scale": 0.1, "writable": true, "min": 0, "max": 90},
    {"name": "fan", "table": "coil", "address": 5, "writable": true}
  ]}]}
```

`table` is `holding`, `input`, `coil` or `discrete`; `type` is `uint16`, `int16`, `uint32`, `int32`, `float32` or `bool` (the bit tables are `bool`); `scale` and `offset` give the engineering value `raw * scale + offset`; `wordOrder` (`big` or `little`) is the order of the two words of a 32 bit value; `tolerance` is how far the value read back may be from the one written (default half a step of the scale). `unitId` 0 (the broadcast) is refused.

- `operation: "read"` answers `{"status": "accepted", "result": <value>}`. The caller needs the scope `modbus:read`.
- `operation: "write"` prepares a write and `operation: "write_commit"` with the `confirmId` executes it. Both need `GATEWAY_WRITES=1`, the `admin` role, and the scopes `modbus:write` and `modbus:write_commit`; the gate checks the rule derived from the map (the writable registers, each with its `min` and `max`), the type of the value and the safety state of the cell. After the write the register is read back: `{"status": "accepted", "result": <value read back>}` when it matches, `{"status": "write_unverified", "reason": ..., "readBack": ...}` (HTTP 502) when it does not.
- A writable register may declare `safeValue` (`true`/`false` for a coil, a number inside `min` and `max` for a register), for example `{"name": "fan", "table": "coil", "address": 5, "writable": true, "safeValue": false}`. Writing exactly that value does not ask for the state of the cell, so it can be done with the cell in `FAULT`, stopped or unreadable; the role, the scopes, the two steps, the read back and the audit record stay. Without `safeValue` nothing changes. The gateway never writes it by itself. **It is not a safety function**: use the emergency stop and the safety PLC to stop equipment.
- A target that is not in the map, a device that does not answer within its `timeoutMs` and a device that answers with a Modbus exception are `downstream_unreachable` (HTTP 502) with the reason.

## `GET /command/journal`

Only with `GATEWAY_JOURNAL=1` or `GATEWAY_JOURNAL_URL`, behind the same login as `POST /command`. `?limit=N` (up to 200). Answers `{"entries": [...], "toLake", "sent", "dropped", "failed", "queued", "kept"}`; each entry has `atMs`, `protocol`, `operation`, `target`, `caller`, `outcome`, and `latencyMs` and `value` when known.

## `GET /status/stream`

Only with `GATEWAY_STATUS_STREAM=1`. `text/event-stream`: an event `status` with the body of `GET /status` when the stream opens, an event `change` with the same body whenever a service changed reachability, and a comment line every 15 seconds. Like `/status` it has no authentication of its own.
