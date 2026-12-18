import { describe, expect, it } from "vitest";
import { StatusRenewals } from "./status-renewals.js";

const INSECURITY = "recurring-insecurity";

describe("StatusRenewals (#5421)", () => {
  it("marks nothing renewed while an end only holds still", () => {
    const watch = new StatusRenewals();
    expect(watch.read("a", [{ id: INSECURITY, endsAt: 20 }], 10).get(INSECURITY)).toBeNull();
    expect(watch.read("a", [{ id: INSECURITY, endsAt: 20.2 }], 11).get(INSECURITY)).toBeNull();
  });

  it("marks the clock a status's end jumped a second or more forward, and keeps it", () => {
    const watch = new StatusRenewals();
    watch.read("a", [{ id: INSECURITY, endsAt: 20 }], 19.9);
    expect(watch.read("a", [{ id: INSECURITY, endsAt: 30 }], 20).get(INSECURITY)).toBe(20);
    expect(watch.read("a", [{ id: INSECURITY, endsAt: 30 }], 21).get(INSECURITY)).toBe(20);
  });

  it("starts afresh for a status worn again after it was gone", () => {
    const watch = new StatusRenewals();
    watch.read("a", [{ id: INSECURITY, endsAt: 20 }], 10);
    watch.read("a", [{ id: INSECURITY, endsAt: 30 }], 11);
    watch.read("a", [], 12);
    expect(watch.read("a", [{ id: INSECURITY, endsAt: 40 }], 13).get(INSECURITY)).toBeNull();
  });

  it("keeps each body apart, and forgets one on request", () => {
    const watch = new StatusRenewals();
    watch.read("a", [{ id: INSECURITY, endsAt: 20 }], 10);
    watch.read("b", [{ id: INSECURITY, endsAt: 25 }], 10);
    expect(watch.read("b", [{ id: INSECURITY, endsAt: 25 }], 11).get(INSECURITY)).toBeNull();
    watch.forget("a");
    expect(watch.read("a", [{ id: INSECURITY, endsAt: 30 }], 12).get(INSECURITY)).toBeNull();
  });

  it("never counts an endless status as renewed", () => {
    const watch = new StatusRenewals();
    watch.read("a", [{ id: INSECURITY, endsAt: null }], 10);
    expect(watch.read("a", [{ id: INSECURITY, endsAt: 30 }], 11).get(INSECURITY)).toBeNull();
  });
});
