// @vitest-environment node
// Step 4: traceLine() with a fake Langfuse: no keys, no network.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TracedLine } from "@/lib/live/report";

type Call = {
  name: string;
  attributes: Record<string, unknown>;
  opts: {
    asType?: string;
    startTime?: Date;
    parentSpanContext?: { traceId: string };
  };
  trace: Record<string, unknown>;
  endedAt?: Date;
};
const calls: Call[] = [];
let current: Record<string, unknown> = {};

vi.mock("@langfuse/tracing", () => ({
  startObservation: (
    name: string,
    attributes: Record<string, unknown>,
    opts: Call["opts"],
  ) => {
    const call: Call = { name, attributes, opts, trace: { ...current } };
    calls.push(call);
    return { end: (at?: Date) => void (call.endedAt = at) };
  },
  propagateAttributes: <T>(attrs: Record<string, unknown>, fn: () => T): T => {
    const before = current;
    current = { ...current, ...attrs };
    try {
      return fn();
    } finally {
      current = before;
    }
  },
}));

let configured = true;
vi.mock("@/lib/ai/langfuse", () => ({
  isLangfuseConfigured: () => configured,
  traceParent: async (id: string) => ({
    traceId: `trace-${id}`,
    spanId: "s",
    traceFlags: 1,
  }),
}));

const { traceLine } = await import("@/lib/cast/trace");

function line(
  broadcastId: string,
  n: number,
  firstAudioAt: string | null,
): TracedLine {
  return {
    broadcastId,
    gameId: "r01-s01",
    line: n,
    kind: "play",
    energy: "HUGE",
    update: "[HUGE MOMENT, go wild] Bot 1 swings it.",
    transcript: "What a swing!",
    usage: {},
    sentAt: "2026-12-01T10:00:00.000Z",
    firstAudioAt,
    endedAt: "2026-12-01T10:00:04.000Z",
    latencyMs: firstAudioAt ? 900 : null,
    audioSeconds: 3.2,
    model: "gemini-3.8-live",
    voice: "Fenrir",
    persona: "Peter",
    tokens: {
      input: 100,
      output: 80,
      total: 180,
      input_text: 100,
      input_audio: 0,
      output_text: 0,
      output_audio: 80,
      thoughts: 0,
    },
    cost: { input: 0.0001, output: 0.0009, total: 0.001 },
  };
}

beforeEach(() => {
  calls.length = 0;
  configured = true;
});
afterEach(() => vi.clearAllMocks());

describe("traceLine", () => {
  it("sends nothing without Langfuse keys", async () => {
    configured = false;
    await traceLine(line("b1", 1, "2026-12-01T10:00:00.900Z"));
    expect(calls).toHaveLength(0);
  });

  it("sends one commentary-line generation with the model, usage, cost, times and metadata", async () => {
    await traceLine(line("b1", 2, "2026-12-01T10:00:00.900Z"));
    expect(calls).toHaveLength(1);
    const [c] = calls;
    expect(c.name).toBe("commentary-line");
    expect(c.opts.asType).toBe("generation");
    expect(c.opts.startTime?.toISOString()).toBe("2026-12-01T10:00:00.000Z");
    expect(c.trace).toMatchObject({ sessionId: "b1", traceName: "broadcast" });
    expect(c.attributes).toMatchObject({
      model: "gemini-3.8-live",
      input: "[HUGE MOMENT, go wild] Bot 1 swings it.",
      output: "What a swing!",
      usageDetails: { input: 100, output: 80, total: 180 },
      costDetails: { total: 0.001 },
      metadata: {
        gameId: "r01-s01",
        line: 2,
        energy: "HUGE",
        persona: "Peter",
        voice: "Fenrir",
        latencyMs: 900,
        audioSeconds: 3.2,
      },
    });
    expect((c.attributes.completionStartTime as Date).toISOString()).toBe(
      "2026-12-01T10:00:00.900Z",
    );
    expect(c.endedAt?.toISOString()).toBe("2026-12-01T10:00:04.000Z");
  });

  it("puts every line of a broadcast in one trace, and a new broadcast in a new one", async () => {
    await traceLine(line("b1", 1, null));
    await traceLine(line("b1", 2, null));
    await traceLine(line("b2", 1, null));
    const ids = calls.map((c) => c.opts.parentSpanContext?.traceId);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[2]).not.toBe(ids[0]);
    expect(calls[0].attributes).not.toHaveProperty("completionStartTime");
  });
});
