// =============================================================================
// HYDRA-UMC GATEWAY INDUSTRIAL - tests/write-range.test.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
//
// The range of what is really written, the audit record of a commit, the value
// the journal keeps and the topics a publish may never reach.
// =============================================================================

import { describe, expect, it } from "vitest";
import { CommandDispatcher, mqttPublishTopicProblem } from "../src/command.js";
import { createModbusExecutor, parseModbusMap } from "../src/modbus.js";
import { WriteGate } from "../src/writeGate.js";

const mapWith = (extra: Record<string, unknown>) =>
  JSON.stringify({ devices: [{ id: "plc", host: "127.0.0.1", port: 1, registers: [{ name: "sp", table: "holding", address: 0, type: "uint16", scale: 4, writable: true, min: 0, max: 14, ...extra }] }] });

const TARGET = "ns=2;s=Line1.Setpoint";
const gateWith = (sink?: (record: { event: string }) => void) =>
  new WriteGate({
    enabled: true,
    rules: [{ target: TARGET, type: "number", min: 0, max: 100 }],
    cellState: async () => ({ state: "READY", atMs: Date.now() }),
    ...(sink ? { auditSink: sink as never } : {}),
  });

describe("the value that is really written", () => {
  it("has to be inside the range once it is rounded to a step of the register", async () => {
    const execute = createModbusExecutor(parseModbusMap(mapWith({})));
    const result = await execute({ protocol: "Modbus", operation: "write", target: "modbus:plc/sp", value: 14 } as never);
    expect(result).toMatchObject({ ok: false, detail: expect.stringContaining("would be written as 16") });
  });

  it("is not checked with a tolerance larger than a step", () => {
    expect(() => parseModbusMap(mapWith({ tolerance: 100 }))).toThrow(/tolerance/);
  });
});

describe("a commit", () => {
  it("does not leave when its own audit record cannot be written", async () => {
    const gate = gateWith((record) => {
      if (record.event === "write_committed") throw new Error("disk full");
    });
    const prepared = await gate.prepare("tech", TARGET, 42);
    if (!prepared.ok) throw new Error(prepared.reason);
    expect(await gate.commit("tech", prepared.confirmId)).toEqual({ ok: false, reason: expect.stringContaining("not sent") });
  });

  it("tells the journal the value that was released", async () => {
    const dispatcher = new CommandDispatcher({ executor: async () => ({ ok: true }), writeGate: gateWith() });
    const prepared = await dispatcher.dispatch({ protocol: "OPC-UA", operation: "write", target: TARGET, value: 42 });
    if (prepared.status !== "write_prepared") throw new Error(prepared.status);
    const outcome = await dispatcher.dispatch({ protocol: "OPC-UA", operation: "write_commit", target: TARGET, confirmId: prepared.confirmId });
    expect(outcome.written).toBe(42);
  });
});

describe("the topics of the ecosystem", () => {
  it("are closed to a publish, but for the gateway's own, whatever is configured", () => {
    for (const topic of ["hydra/swarm/safety/estop", "hydra/anything", "uagv/v2/m/s/order"]) expect(mqttPublishTopicProblem(topic, ["#"]), topic).toMatch(/never publishes/);
    expect(mqttPublishTopicProblem("hydra/gateway/ping", ["#"])).toBeNull();
    expect(mqttPublishTopicProblem("factory/line1", ["#"])).toBeNull();
  });
});
