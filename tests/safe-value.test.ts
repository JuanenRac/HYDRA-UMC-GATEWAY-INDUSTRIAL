// =============================================================================
// HYDRA-UMC GATEWAY INDUSTRIAL - tests/safe-value.test.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
//
// The `safeValue` of a Modbus register: writing exactly that value does not ask for the state of the cell; everything else is held as before.
// =============================================================================
import { describe, expect, it } from "vitest";
import { modbusWriteRules, parseModbusMap } from "../src/modbus.js";
import { WriteGate } from "../src/writeGate.js";

const map = (registers: unknown[]) => parseModbusMap(JSON.stringify({ devices: [{ id: "plc1", host: "127.0.0.1", registers }] }));
const OUTPUT = { name: "fan", table: "coil", address: 5, writable: true, safeValue: false };
const SPEED = { name: "speed", table: "holding", address: 20, type: "uint16", scale: 0.1, writable: true, min: 0, max: 90, safeValue: 0 };
const PLAIN = { name: "door", table: "coil", address: 6, writable: true };

const gate = (state: string | null) =>
  new WriteGate({ enabled: true, rules: modbusWriteRules(map([OUTPUT, SPEED, PLAIN])), cellState: async () => (state === null ? null : { state, atMs: Date.now() }) });

describe("a declared safe value", () => {
  it("is written in any state of the cell, also an unreadable one, through both steps", async () => {
    for (const state of ["FAULT", "SAFE_STOP", "INHIBITED", null]) {
      for (const [target, value] of [["modbus:plc1/fan", false], ["modbus:plc1/speed", 0]] as const) {
        const g = gate(state);
        const prepared = await g.prepare("tech", target, value, "Modbus");
        expect(prepared.ok, `${state} ${target}`).toBe(true);
        expect(await g.commit("tech", (prepared as { confirmId: string }).confirmId, "Modbus")).toEqual({ ok: true, target, value });
        expect(g.auditChain().map((r) => r.detail).join(" ")).toContain("the cell state was not asked");
      }
    }
  });

  it("opens nothing else: another value, or a register without one, needs READY", async () => {
    const g = gate("FAULT");
    for (const [target, value] of [["modbus:plc1/fan", true], ["modbus:plc1/speed", 0.1], ["modbus:plc1/door", false]] as const) {
      expect(await g.prepare("tech", target, value, "Modbus")).toEqual({ ok: false, reason: expect.stringContaining("FAULT") });
    }
  });

  it("is still refused while writes are off", async () => {
    const off = new WriteGate({ rules: modbusWriteRules(map([OUTPUT])) });
    expect((await off.prepare("tech", "modbus:plc1/fan", false, "Modbus")).ok).toBe(false);
  });

  it("must fit the register, or the start is refused", () => {
    for (const bad of [
      { ...SPEED, safeValue: 91 },
      { ...SPEED, safeValue: "0" },
      { ...OUTPUT, safeValue: 0 },
      { name: "temp", table: "input", address: 1, safeValue: 0 },
    ]) {
      expect(() => map([bad])).toThrow(/safeValue/);
    }
  });
});
