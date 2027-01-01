// =============================================================================
// HYDRA-UMC GATEWAY INDUSTRIAL - tests/write-outcomes.test.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
//
// What the gateway says about a slow or unconfirmed write, about a torn audit
// record and about the answers it takes for the state of the cell.
// =============================================================================

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CommandDispatcher, type CommandExecutor } from "../src/command.js";
import { WriteGate } from "../src/writeGate.js";
import { fileAuditSink, loadAuditFile, repairTornAuditTail } from "../src/writeAuditStore.js";
import { cellStateFromBody } from "../src/server.js";

const TARGET = "ns=2;s=Line1.Setpoint";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function gate(sink?: (record: never) => void) {
  return new WriteGate({
    enabled: true,
    rules: [{ target: TARGET, type: "number", min: 0, max: 100 }],
    cellState: async () => ({ state: "READY", atMs: Date.now() }),
    ...(sink ? { auditSink: sink } : {}),
  });
}

async function write(writeGate: WriteGate, executor: CommandExecutor, writeTimeoutMs?: number) {
  const dispatcher = new CommandDispatcher({ executor, writeGate, ...(writeTimeoutMs ? { writeTimeoutMs } : {}) });
  const prepared = await dispatcher.dispatch({ protocol: "OPC-UA", operation: "write", target: TARGET, value: 42 });
  if (prepared.status !== "write_prepared") throw new Error(prepared.status);
  return dispatcher.dispatch({ protocol: "OPC-UA", operation: "write_commit", target: TARGET, confirmId: prepared.confirmId, timeoutMs: 5 });
}

describe("a slow or unconfirmed write", () => {
  it("is not cut short by the timeout of the caller", async () => {
    const outcome = await write(gate(), async () => {
      await sleep(40);
      return { ok: true };
    });
    expect(outcome.status).toBe("accepted");
  });

  it("is in doubt when the device budget runs out, and its late result is recorded", async () => {
    const writeGate = gate();
    const outcome = await write(writeGate, async () => {
      await sleep(40);
      return { ok: true };
    }, 10);
    expect(outcome.status).toBe("write_in_doubt");
    await sleep(80);
    expect(writeGate.auditChain().at(-1)?.detail).toBe("late result: accepted");
  });

  it("keeps the doubt the adapter reports", async () => {
    const outcome = await write(gate(), async () => ({ ok: false, inDoubt: true, detail: "sent and not confirmed" }));
    expect(outcome.status).toBe("write_in_doubt");
  });
});

describe("a torn audit record", () => {
  it("is set aside and the rest of the chain still loads", () => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "gw-audit-"));
    try {
      const file = path.join(folder, "audit.jsonl");
      const writeGate = gate(fileAuditSink(file));
      writeGate.deny("a", TARGET, "no");
      writeGate.deny("b", TARGET, "no");
      fs.appendFileSync(file, '{"seq":3,"at":"20');
      const aside = repairTornAuditTail(file);
      expect(aside && fs.readFileSync(aside, "utf8")).toBe('{"seq":3,"at":"20');
      expect(loadAuditFile(file)).toHaveLength(2);
      expect(repairTornAuditTail(file)).toBeUndefined();
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  });
});

describe("the state of the cell", () => {
  const timestamp_utc = "2026-01-01T00:00:00+00:00";
  it("is read from a SafetyState or from the verdict of SAFETY-ZONES", () => {
    expect(cellStateFromBody({ state: "READY", timestamp_utc })?.state).toBe("READY");
    expect(cellStateFromBody({ sdkSafetyState: { state: "INHIBITED", timestamp_utc }, reason: "x" })?.state).toBe("INHIBITED");
  });
  it("is never read from a health answer", () => {
    expect(cellStateFromBody({ service: "s", state: "READY", timestamp_utc })).toBeNull();
    expect(cellStateFromBody({ state: "READY", timestamp_utc, checks: [] })).toBeNull();
  });
});
