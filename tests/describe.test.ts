// @vitest-environment node
// Step 2: describeUpdate() on all 45 real games, played the way the app plays
// them: the pre-game, an update every stretch of turns, the final, the wrap-up.
import { describe, expect, it } from "vitest";
import { describeUpdate } from "@/lib/cast/describe";
import {
  ENERGY_TAGS,
  postgameUpdate,
  pregameUpdate,
  stateAt,
  summarizeSince,
} from "@/lib/cast/events";
import { listGames, loadGame } from "@/lib/cast/game";
import type { Game } from "@/lib/cast/types";

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const opening = (s: string) =>
  s
    .replace(/^\[[^\]]*\]\s*/, "")
    .split(/\s+/)
    .slice(0, 3)
    .join(" ");
const SPOILER = /\bwins?\b|\bwon\b|\bfinal\b|\bbeats?\b/i;

/** Every update a broadcast of `game` sends, with its kind. */
function broadcast(game: Game, step: number) {
  const last = game.turns.length - 1;
  const out: {
    kind: string;
    text: string;
    showScore: boolean;
    score: string[];
  }[] = [];
  let line = 1;
  const push = (u: ReturnType<typeof pregameUpdate>, i: number) => {
    const s = stateAt(game, i);
    out.push({
      kind: u.kind,
      text: describeUpdate(u, s),
      showScore: u.showScore,
      score: [String(s.score.red), String(s.score.blue)],
    });
  };
  push(pregameUpdate(game), 0);
  let from = 0;
  for (
    let to = 0;
    to <= last;
    to = to === last ? last + 1 : Math.min(last, to + step)
  ) {
    push(summarizeSince(game, from, to, ++line), to);
    from = to;
  }
  push(postgameUpdate(game, ++line), last);
  return out;
}

describe("describeUpdate on the real games", () => {
  it("follows the rules on every update of all 45 games", async () => {
    for (const summary of listGames()) {
      const game = await loadGame(summary.id);
      for (const step of [37, 90]) {
        const lines = broadcast(game, step);
        lines.forEach((l, n) => {
          const label = `${game.id} step ${step} line ${n + 1} (${l.kind})`;
          expect(
            Object.values(ENERGY_TAGS).some((t) => l.text.startsWith(t + " ")),
            `${label}: starts with a tag`,
          ).toBe(true);
          expect(
            words(l.text),
            `${label}: at most 60 words`,
          ).toBeLessThanOrEqual(60);
          expect(l.text, `${label}: names red`).toContain(game.red);
          expect(l.text, `${label}: names blue`).toContain(game.blue);
          expect(l.text.replace(/^\[[^\]]*\]/, ""), label).not.toMatch(
            /[{}[\]]/,
          );
          if (l.showScore) {
            expect(l.text, `${label}: the score`).toContain(l.score[0]);
            expect(l.text, `${label}: the score`).toContain(l.score[1]);
          }
          if (l.kind !== "final" && l.kind !== "postgame") {
            expect(l.text, `${label}: no spoiler`).not.toMatch(SPOILER);
          }
          if (n > 0) {
            expect(opening(l.text), `${label}: a new opening`).not.toBe(
              opening(lines[n - 1].text),
            );
          }
        });
        expect(lines.at(-2)?.kind).toBe("final");
        expect(lines.at(-2)?.text).toMatch(/\bover\b/);
      }
    }
  });

  it("gives both records before the game", async () => {
    const game = await loadGame(listGames()[0].id);
    const text = describeUpdate(pregameUpdate(game), stateAt(game, 0));
    for (const s of [game.stakes?.red, game.stakes?.blue]) {
      if (s) expect(text).toContain(`${s.w}-${s.d}-${s.l}`);
    }
  });
});
