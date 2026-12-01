// Module 6, Step 2: what the live commentator is told. Each time it finishes
// a line, the app sums up what happened since (lib/cast/events.ts) and sends
// this text to the commentator, who answers it out loud in its own words.
//
// Rules (specs/module-6/spec.md section 1): start with the energy tag, name
// both players, at most 60 words, the score only when showScore, the best one
// or two facts since the last update, a different opening on each line, and
// nothing about the result before the last turn.
import { ENERGY_TAGS } from "@/lib/cast/events";
import type { LiveState, LiveUpdate } from "@/lib/cast/events";
import type { Side, Standing } from "@/lib/cast/types";

const MAX_WORDS = 60;

/** Picks one item, rotating with the line number so the wording changes. */
const pick = <T>(items: readonly T[], line: number): T =>
  items[((line % items.length) + items.length) % items.length];

const nameOf = (state: LiveState, side: Side) =>
  side === "red" ? state.red : state.blue;
const otherOf = (state: LiveState, side: Side) =>
  side === "red" ? state.blue : state.red;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n: number, word: string) =>
  `${n} ${word}${Math.abs(n) === 1 ? "" : "s"}`;

/** "Ada 140, Bo 120": the score now, with both names. */
const scoreLine = (state: LiveState) =>
  `${state.red} ${state.score.red}, ${state.blue} ${state.score.blue}`;

/** " (seed 1, 14-0-1, 42 points)", or "" when the record is unknown. */
const record = (s: Standing | null) =>
  s ? ` (seed ${s.rank}, ${s.w}-${s.d}-${s.l}, ${s.points} points)` : "";

/** Keeps the update under the word limit, cutting whole words if needed. */
function clip(text: string): string {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length <= MAX_WORDS) return words.join(" ");
  return (
    words
      .slice(0, MAX_WORDS)
      .join(" ")
      .replace(/[,;:]$/, "") + "."
  );
}

function pregame(state: LiveState, line: number): string {
  const { red, blue, stakes } = state;
  const intro = pick(
    [
      `On red, ${red}${record(stakes.red)}. On blue, ${blue}${record(stakes.blue)}.`,
      `Tonight ${red}${record(stakes.red)} takes red against ${blue}${record(stakes.blue)} on blue.`,
    ],
    line,
  );
  return `${intro} Both bots want the points. Set the stage.`;
}

function start(state: LiveState, line: number): string {
  const { red, blue } = state;
  return pick(
    [
      `We are under way: ${red} on red, ${blue} on blue, and the board is wide open.`,
      `Here we go! ${red} and ${blue} race out from their crystals.`,
      `The first moves are in, ${red} on red against ${blue} on blue.`,
    ],
    line,
  );
}

/** A story from the running stats when nothing new happened. */
function story(state: LiveState, line: number): string {
  const { red, blue } = state;
  const toGo = Math.max(0, state.lastTurn - state.turn);
  const options: string[] = [];
  if (state.stalled) {
    const s = state.stalled.side;
    options.push(
      `${nameOf(state, s)} has not added a square in ${state.stalled.turns} turns, and ${otherOf(state, s)} can smell it.`,
    );
  }
  if (state.momentum.red !== state.momentum.blue) {
    const s: Side = state.momentum.red > state.momentum.blue ? "red" : "blue";
    const o: Side = s === "red" ? "blue" : "red";
    options.push(
      `Momentum is with ${nameOf(state, s)} lately, ${state.momentum[s]} squares to ${state.momentum[o]} for ${otherOf(state, s)}.`,
    );
  }
  if (state.longestLead) {
    const s = state.longestLead.side;
    options.push(
      `${nameOf(state, s)} has held the longest lead so far, ${state.longestLead.turns} turns, while ${otherOf(state, s)} hunts for a way back.`,
    );
  }
  options.push(
    `A quiet stretch: ${red} and ${blue} have painted ${Math.round(state.painted)} percent of the board, with ${toGo} turns to go.`,
  );
  return pick(options, line);
}

/** The best one or two facts since the last update, most important first. */
function playFacts(update: LiveUpdate, state: LiveState): string[] {
  const facts: string[] = [];
  const line = update.line;

  if (update.comeback) {
    const s = update.comeback.side;
    const behind = plural(update.comeback.behind, "square");
    facts.push(
      pick(
        [
          `What a comeback! ${nameOf(state, s)} was ${behind} behind and now leads ${otherOf(state, s)}.`,
          `${nameOf(state, s)} climbs out of a ${behind} hole and takes the lead from ${otherOf(state, s)}!`,
        ],
        line,
      ),
    );
  } else if (update.leadChanges.length > 0) {
    const s = update.leadChanges[update.leadChanges.length - 1].side;
    const times =
      update.leadChanges.length > 1
        ? ` The lead changed hands ${update.leadChanges.length} times.`
        : "";
    facts.push(
      pick(
        [
          `${nameOf(state, s)} moves in front of ${otherOf(state, s)}!${times}`,
          `New leader: ${nameOf(state, s)} pushes past ${otherOf(state, s)}.${times}`,
          `The lead flips to ${nameOf(state, s)}, and ${otherOf(state, s)} must answer.${times}`,
        ],
        line,
      ),
    );
  }

  if (update.swing) {
    const s = update.swing.side;
    const n = update.swing.amount;
    facts.push(
      pick(
        [
          `${nameOf(state, s)} swings the gap by ${n} squares in a few turns against ${otherOf(state, s)}.`,
          `A ${n} square swing for ${nameOf(state, s)}, and ${otherOf(state, s)} is reeling.`,
          `Look at that run: ${nameOf(state, s)} moves the gap ${n} squares on ${otherOf(state, s)}.`,
        ],
        line,
      ),
    );
  }

  if (facts.length < 2 && (update.bombs > 0 || update.flipped > 0)) {
    const parts: string[] = [];
    if (update.bombs > 0)
      parts.push(`${plural(update.bombs, "bomb")} went off`);
    if (update.flipped > 0)
      parts.push(`${plural(update.flipped, "square")} changed color`);
    facts.push(
      pick(
        [
          `Chaos on the board: ${parts.join(" and ")} between ${state.red} and ${state.blue}.`,
          `${capital(parts.join(" and "))} as ${state.red} and ${state.blue} trade blows.`,
        ],
        line,
      ),
    );
  }

  if (facts.length === 0) {
    const r = update.gained.red;
    const b = update.gained.blue;
    if (r !== 0 || b !== 0) {
      const gapNow = state.score.red - state.score.blue;
      const gap =
        gapNow === update.gapThen
          ? "and the gap holds"
          : `and the gap moves from ${Math.abs(update.gapThen)} to ${Math.abs(gapNow)}`;
      facts.push(
        pick(
          [
            `${state.red} adds ${plural(r, "square")}, ${state.blue} adds ${plural(b, "square")}, ${gap}.`,
            `Since we last looked, ${state.red} gained ${r} and ${state.blue} gained ${b}, ${gap}.`,
            `Steady work: ${state.blue} picks up ${b}, ${state.red} picks up ${r}, ${gap}.`,
          ],
          line,
        ),
      );
    } else {
      facts.push(story(state, line));
    }
  }
  return facts.slice(0, 2);
}

function finalUpdate(state: LiveState): string {
  const winner = state.result?.winner ?? state.leader;
  const scores = scoreLine(state);
  if (winner === "red" || winner === "blue") {
    return `That is the game, it is over! ${nameOf(state, winner)} wins against ${otherOf(state, winner)}. Final board: ${scores}.`;
  }
  return `That is the game, it is over! ${state.red} and ${state.blue} finish level. Final board: ${scores}.`;
}

function postgame(state: LiveState): string {
  const winner = state.result?.winner ?? state.leader;
  const head =
    winner === "red" || winner === "blue"
      ? `Wrap it up: ${nameOf(state, winner)} won it against ${otherOf(state, winner)}.`
      : `Wrap it up: ${state.red} and ${state.blue} could not be split.`;
  const fact = state.biggestSwing
    ? `The biggest swing was ${state.biggestSwing.amount} squares by ${nameOf(state, state.biggestSwing.side)}.`
    : `The lead changed hands ${plural(state.leadChanges, "time")}.`;
  return `${head} ${fact} Sign off.`;
}

/**
 * One short update about `update`, in plain English, starting with its
 * energy tag. Uses only `update` and `state` (what has happened so far).
 */
export function describeUpdate(update: LiveUpdate, state: LiveState): string {
  let body: string;
  switch (update.kind) {
    case "pregame":
      body = pregame(state, update.line);
      break;
    case "start":
      body = start(state, update.line);
      break;
    case "final":
      body = finalUpdate(state);
      break;
    case "postgame":
      body = postgame(state);
      break;
    default:
      body = playFacts(update, state).join(" ");
  }
  // The score goes in only when the app asks for it (the final has it already).
  if (update.showScore && update.kind !== "final") {
    body += pick(
      [
        ` The board now: ${scoreLine(state)}.`,
        ` It stands ${scoreLine(state)}.`,
      ],
      update.line,
    );
  }
  // The tag goes first and whole; no other brackets in the text.
  return `${ENERGY_TAGS[update.energy]} ${clip(body.replace(/[[\]{}]/g, ""))}`;
}
