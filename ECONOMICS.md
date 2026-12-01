# Color Wars Cast: economics

## 1. What one viewer costs

Where the numbers come from: Langfuse project `color-wars-cast`, session (broadcast) ids `a94fbf5a-cace-41d2-b12a-48fe45423a75` (Fenrir) and `089538e0-6adb-4944-a3bb-eab84db668dd` (Puck).
Game: `r01-s01` (red `Bot 4` vs blue `Bot 1`). Voice: `Fenrir`. Persona: `Peter`.

| Number                                   | Value   | Where I found it                              |
| ---------------------------------------- | ------- | --------------------------------------------- |
| Lines in the broadcast                   | 17      | Langfuse: generations in the trace            |
| Cost per line (average)                  | $0.0106 | Langfuse: trace cost / lines ($0.179602 / 17) |
| Cost per game (one 2-minute broadcast)   | $0.1796 | Langfuse: the trace's total cost              |
| Latency (update to first audio, average) | 965 ms  | Langfuse: the generations' `latencyMs`        |
| Audio seconds per game                   | 152.2 s | Langfuse metadata `audioSeconds`              |
| Cost per viewer-hour                     | $4.09   | $0.1796 x (60 / 2.63 game minutes)            |

Which part costs the most: text in, audio in, text out (thinking) or audio out?
Audio in costs the most: $0.108 of the $0.180 game (60%). Each new line, the model hears its own past lines again, so input audio keeps growing during the game. Audio out is next (26%), then text in (9%) and thinking (4%).

## 2. Two voices or two personas

I compared: two voices, Fenrir and Puck, with the same persona (Peter), on the same game.

|                               | Option A: Fenrir                                     | Option B: Puck                  |
| ----------------------------- | ---------------------------------------------------- | ------------------------------- |
| Cost per game                 | $0.1796                                              | $0.1887                         |
| Cost per line                 | $0.0106                                              | $0.0105                         |
| Audio seconds per game        | 152.2                                                | 155.8                           |
| Latency (average)             | 965 ms                                               | 993 ms                          |
| Which sounded better, and why | Better: its excitable style fits Peter's big moments | Fine, but less of a sports feel |

Which is cheaper? Which is better? Is the better one worth its cost?
Fenrir is cheaper by about $0.009 a game (5%) and a little faster, and it sounded better to me. Puck said one more line (18 vs 17), which is most of the difference: the cost per line is almost the same. So Fenrir wins on both, and I keep it.

## 3. My price

Model (pick one): subscription (a monthly pass).

|                                       | Value            |
| ------------------------------------- | ---------------- |
| Price                                 | $14.99 per month |
| Cost to serve that unit               | $8.08            |
| Gross margin = (price - cost) / price | 46%              |

How I worked out the cost of one unit:
A fan watches all 45 tournament games once a month: 45 x $0.1796 = $8.08 (about 2 hours, so about $4.09 per viewer-hour).

Why a customer would pay this price:
Players and fans want to relive their games with a live voice that explains the big moments. $14.99 is less than one sports streaming subscription.

What a viewer sees on the pricing page:
"Color Wars Cast Pass: $14.99 a month. Watch every tournament game with Peter calling the big moments live."

## 4. One residual risk

Heavy viewers: a fan who rewatches games costs more, because every game costs $0.18 and input audio grows with each line. At 83 games a month, one viewer costs more than $14.99 and we lose money. I would add a fair-use limit (for example 60 games a month) and watch the cost per viewer in Langfuse each week.
