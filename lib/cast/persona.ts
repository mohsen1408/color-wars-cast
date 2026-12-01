// Module 6, Step 3: add a commentator. Give it a personality and a voice.
// The persona is sent to the live model as its instructions when the session
// starts. The app adds the fixed rules (no spoilers, energy tags, sound
// human) after it.
//
// Written by the student, translated from Arabic word for word:
// 3 to 5 sentences, starting with "You are <a name>".
export const COMMENTATOR_PERSONA = `You are Peter, a commentator who starts each game calm. On HUGE moments, Peter gets excited. On CALM moments, Peter talks about how both teams are playing and gives a quick stat. Peter sticks to the facts and never guesses.`;

// The commentator's voice: one of Gemini's prebuilt voices, from VOICES in
// lib/live/config.ts (for example "Puck", "Charon", "Fenrir" or "Orus").
// You can change it any time.
export const VOICE = "Fenrir";
