# Timestamp display rules: proposal (revision 2, 2026-12-06)

Source of truth: `S/bk-sw/` (stable copy, read 2026-12-06). `S` = the local scratch folder of the UI work.
Each location names the element by a unique snippet. A line number is a hint only, because builders edit the files in parallel.
Companion proposals: `S/review/action-align-proposal.md` (card zones, batches C1 to B6, gate G) and `S/review/status-icon-proposal.md` (StatusIcon, batch 0, builder H). This proposal uses their card zones, batch names and owners.

Owner ruling (Ulrich, 2026-12-06, verbatim):

> "Along with action-alignment, we need rule for timestamp displayment too. For now the timestamp is placed randomly and it make human hard to lookup at it. Be careful with the rule because there are many type of timestamp and they need different rule. For example, timestamp when the card is appear (agent did it or system did), timestamp of the object the card represent, timestamp of the work agent did or will do and so on"

Ruled facts that this proposal builds on (from `workbench-service.md`, Chats, Status, Schedule):

- Every message comes from an agent. A card that KanthorD builds from state carries the chat agent as its sender, and ends with the footer "From KanthorD state at `<time>`". A status group carries no footer: its sender line holds the time.
- A receipt reads `<Result> · <time>`.
- A status card is a snapshot with its time. A newer `/status` does not change an older card.
- The status group title reads "`<n>` need you (`<k>` new) · `<m>` run now · `<c>` completed since `<time>`".
- A Reminder line in Today's schedule reads "`<time>` · Reminder · `<text>` · due · in Needs you".
- Ruled 2026-12-06 (relayed by the coordinator): the Schedule card (StatusBlock `sched`) has two sections only, "Passed" (status at row end, oldest first) and "Next" (rest of today, then later days).
- The client resolves each typed time in the local zone of the browser. The server computes in UTC. A repeat item shows its UTC pattern.
- The Workbench keeps the latest `day_start` in the Daily chat record. The local day ends at `day_start` plus 24 hours.
- While a run is active, the chat shows that the agent works, with the seconds since the run started.
- The UI shows no muted and no secondary text.
- The preview boards simulate the local zone as UTC+7 (`this.zoneOffset = 7` in Main, SchedulePage, SlashSchedule, DailyAgents) on the day Sat 5 Dec 2026.

Decisions of Aelita applied in this revision:

- StatusIcon carries the state word and non-time detail only. Every time renders after the StatusIcon import as its own `<time datetime data-ts>` from separate fields (`time`, `dt`). The status-icon designer applies the same rule.
- `day_start` decides the sections of the Today card. Local midnight decides the row format. Aelita records this on `workbench-service.md`.

---

## 0. Revision 2: changes after the Opus review

Every review item is applied.

- B1: StatusIcon holds no time. Each time is a separate `<time>` after the import (2.7, rows RS1, CH1, CH2, AS1, HC2, HC3, SB1, DD8, AG2, SH5, SH9, PG4). ResultCard drops "· 16:10". The chip keeps the visible "works 1m 40s".
- B2: H1 merges `<time>` into text segments `[{ text } | { time: { attrs, text } }]` with `.text` joined. A component always renders `<time>`. A missing `dt` gives an empty `datetime`, which fails TS1. Optional parts are precomputed strings, not `sc-if` fallbacks (2.7).
- B3: the anchor that a board uses is the simulated board clock day (`state.clock`, `now()`) at post time (2.3). H13, H14 and H21 have new expected values.
- B4: `data-divider` on each divider root. The gate anchor is the nearest `[data-divider]` above in the same transcript, else the live clock day. Probe P8 covers a back link above a divider (6.2).
- B5: the baseline expects TS0 failures only, with a recorded count. New probes for TS2 and TS5. `data-msg` on each message root (6.2).
- B6: TS0 patterns as listed in 6.1. Probes `ends 19 Dec` and `since Fri`.
- B7: W2 applies only when the same card shows the post time in a SenderLine. H7 expects `Set by Yumi 16:11`. AG2 and DS2 are rewritten.
- B8: `day_start` decides the Today card sections, local midnight decides the row format (2.5).
- B9: a day page shows a midnight divider inside its window (2.8). "closed at 23:59" against `day_start` goes to HANDOFF under Diary (7).
- B10: MN10, ST9 and DD6 are OBJ. The popover state line is a SINCE position. TS2 accepts `since your last message at `. ST5 uses `label(m)` for `from=last`. PR6 reads `since Tue 1 Dec`.
- B11: new position "ACT at the end of a Passed row, after the status" (2.2, 2.5). DD14 is Next only, snapshot at 07:05. The W3 example comes from SlashSchedule.
- B12: Q5 is decided. No time on Ulrich lines in PlanResume, the MissionChat digest and Team. IN2 keeps its time. "Several humans" means that more than one human posts in the transcript.
- S1: 4.2 lists by file. The 9 combined components get one pass (action, status, timestamp). StatusBlock SB1 to SB3 are in that pass. Prerequisites: T0, T1, StatusIcon batch 0. `S/h_edit_due.js` order: SlashSchedule, SchedulePage, Main.
- S2: new harness rows H23 to H26. H22 expects `Fri 08:45 · Reminder · …`. New row SH24.
- S3: a group `aria-label` that repeats the visible sender line is exempt from F6.
- S4: new rows EV1, PC1, DH7, DA14. The SchedulePage header `Sat 5 Dec · local zone` is product text. Only the `now` clock is harness.
- S5: the weekday row wins within 6 days. The year shows only in the full form.
- S6: from one hour, a duration reads `Nh Nm Ns`.
- S7: `Today ·` shows only on the divider of the current local day.
- S8: W1 counts per message line, per receipt and per list row.
- S9: `data-bubble="human"` on each human bubble.
- S10: a footer outside a transcript uses the live-day anchor.
- S11: the `label(m)` claim is corrected (2.3). `whenOf` gives the full form after the anchor day.
- S12: TS2 has rules for OBJ, PLAN and DAY positions (6.1).
- S13: TS2 exempts the E1 line (`data-request-line`).

---

## 1. Taxonomy

Eight types. Each displayed time belongs to exactly one type.

| Code | Type | Definition | Example from the boards |
|---|---|---|---|
| POST | Post time | When the message appeared in the chat. An agent posted it, or KanthorD posted it for the chat agent. | SenderLine `Yumi · 16:10 · handoff` |
| STATE | State time | The time of the KanthorD state that the card was built from. | StateFooter `From KanthorD state at 16:10` |
| ACT | Act time | When an act happened that a human did, approved or scheduled. It includes the result of that act (KanthorD ran the scheduled act, created the chat). | Receipt `Approved · 16:12`, SlashSchedule `Paused · 18:00`, SlashPlan `Chat created · 16:10` |
| OBJ | Object time | When the thing that the card represents happened or was created, or when it expires. | DaySummary `blocked at 16:40`, ResumeBrief `answered Sat 11:30`, EvidenceCard `recorded: 'Wed 13:28'`, `The last run ended at 01:40` |
| PLAN | Planned work time | When planned work will run or was due: due time, next run, run list, snooze target. | ScheduleCard `Reminder · Mon 7 Dec 09:00`, `Next: Mon 7 Dec 08:30 · …`, button `Snooze to 14:00` |
| RUN | Run time | When a run of an agent started, how long it works, when it ended, as a live state. | AgentChip `works 1:40`, `started 16:08`, HandoffCard step `Result · 16:14` |
| SINCE | Wait and window start | The start of a span that lasts until the card time: the wait start of an open item, or the start of a count window. | NeedsRow `since 08:41`, `Waits for you since 16:10`, StatusGroup `11 completed since Fri 16:52`, ResumeBrief `Since Tue 1 Dec` |
| DAY | Day and marker | A date that names a day (day divider, day page, diary entry, a summary of a day), or a transcript marker for a chat event. | `Today · Sat 5 Dec`, `Summary of Fri 4 Dec`, `Fresh context at 16:10.` |

Notes:

- The brief's "relative times" type (g) merges into SINCE. The boards show no "N min ago" text.
- The brief's "work time" type (c) splits into PLAN and RUN. They need different labels and positions.
- A past run end in a KanthorD sentence about a node (`The last run ended at 01:40 on box-mac`, `Result at 08:39`) is OBJ: it dates an event of the object, not the live state of a run.
- DAY covers dividers (f) and transcript markers (fresh context, compaction, join, day close).
- Not a timestamp (type NONE): an input value, an example in a hint, a command echo, a completion row, a recurrence wording (`every weekday 08:30`, `at 08:30 on Mon, Wed, Fri`), a cron or UTC pattern, model text, quoted external text, a preview harness control, a meter value, data that the board counts but does not show (SlashStatus `'Tue 09:10|Crash symbol upload|Paused'`).

---

## 2. Rules per type

### 2.1 Card zones (from the action-align proposal)

A chat message, top to bottom: sender line, text, cards, state footer (outside the card). A card, top to bottom: header strip (title and meta), content blocks, secondary link line, action row, receipt.

### 2.2 Positions

| Type | Positions | Label word | Form |
|---|---|---|---|
| POST | The sender line only, directly after the sender name. | none | `<agent> · <time>[ · <kind>]` |
| STATE | The state footer only. The footer holds nothing after the time. A page or panel with no sender line puts its state footer at its end. | `From KanthorD state at` | `From KanthorD state at <time>` |
| ACT | (1) The receipt (`role="status"`), as its last part. (2) The end of a Passed row of the Schedule card, after the status. (3) Exception E1: the KanthorD request line of a called session (ruled: "One KanthorD line before it names the caller and the approval time"). | none | `<Result> · <time>` |
| OBJ | In the line that names the object or the event, after the event. In a sentence: `at`. In a line of parts joined by ` · `: the last part of that event. A transcript digest line and a time-sorted event list may lead with it. | the event verb (`blocked at`, `answered`, `joined`, `ends`, `Set`, `recorded`) | `<event> at <time>` or `<event> · <time>` |
| PLAN | (1) First in a schedule list row, with no label (ruled line form). (2) The first body line of an item card, `<Kind> · <when>`. (3) A preview or a fact, with a label. (4) An act label or an approval title, after `to`. | `due`, `next`, `Next:`, `Runs`, `to` | `<time> · <what>`, `Reminder · <time>`, `due <time>` |
| RUN | The progress row of a hand-off card, the agent chip, or the popover state line. The time follows the StatusIcon import of its state. | `works`, `started`, `last answer`; an end word before ` · ` | `works 1m 40s`, `Works 1m 40s · started 16:08`, `Result · 16:14` |
| SINCE | (1) The end of the first line of a Needs you row, in its own span. (2) The popover state line (`Waits for you since 16:10`). (3) The line that states a count or a window, also a title (exception E2). | `since` (`Since` at the start of a line), `since your last message at` | `since 08:41`, `11 completed since Fri 16:52` |
| DAY | A day divider between messages, a page header, a nav list entry, a back link, or a title that names a day. A marker is a centered line between messages. | marker: `at` | `Today · Sat 5 Dec`, `Fresh context at 16:10.` |

Title rule (W4): a title row and a header strip hold no time of type POST, STATE, ACT, RUN or OBJ.

- Exception E2: a SINCE window start in a count title or a window title (ruled status group title; ResumeBrief `Since Tue 1 Dec`).
- Exception E3: a DAY date with no clock that names the object (`Summary of Fri 4 Dec`, `Schedule · Sat 5 Dec`, a diary entry date).
- Exception E4: a PLAN time after `to` in an act phrase that is the title of an approval (`Snooze Issue 117 to Mon 7 Dec 09:00`).

### 2.3 Format

Anchor day:

- In a transcript: the day of the nearest day divider (`[data-divider]`) above the element in the same transcript.
- Elsewhere (Needs you live list, Schedule page, agent chip and popover, Diary, page header, a footer outside a transcript): the live clock day.
- A board computes the anchor as the simulated board clock day (`state.clock`, `now()`) at the post time of the card. A card posted now therefore uses the clock day. A snapshot card keeps its text (ruled), so its anchor stays the day it was posted, which is the day of its divider.

| Case | Format | Example |
|---|---|---|
| Same day as the anchor | `HH:MM` | `16:10` |
| 1 to 6 days before the anchor | `Ddd HH:MM` (no year, also across a year end) | `Fri 16:52` |
| After the anchor day, or 7 or more days before | `Ddd D Mon HH:MM` | `Mon 7 Dec 09:00` |
| Full form in another year than the anchor | `Ddd D Mon YYYY HH:MM` | `Fri 1 Jan 2027 09:00` |
| Date only (DAY, a day-only source, an expiry) | `Ddd D Mon` (year rule as for the full form) | `Sat 19 Dec`, `Tue 2 Nov 2027` |
| Duration under one hour (RUN) | `Ns`, `Nm Ns` | `40s`, `1m 40s` |
| Duration from one hour (RUN) | `Nh Nm Ns` | `1h 5m 3s` |

Format rules:

- F1 24-hour clock with a leading zero. Local zone of the browser. No zone text, except the Schedule page header (`Sat 5 Dec · local zone`, product text) and the ruled UTC pattern line.
- F2 Each transcript has a day divider before the first message of each day, also for an older day (Team, Plan, PlanResume, the MissionChat digest get one). So POST and STATE always read `HH:MM`.
- F3 No `Today`, `yesterday` or `tomorrow` word before a clock in displayed text. These words stay valid as typed input (`/schedule tomorrow 10:00`). `Today · <date>` shows only on the divider of the current local day; the divider of an earlier day shows the date alone.
- F4 No relative age (`5 min ago`, `just now`). A card is a snapshot (ruled). The only live counter is the RUN duration of an active run.
- F5 A duration never uses `M:SS`. `works 1:40` reads like the clock 01:40, and the gate cannot tell a duration from a clock.
- F6 An `aria-label` uses the full form (`Mon 7 Dec 09:00`, also for today), because a screen reader reads it with no divider context. Exception (S3): a group `aria-label` that repeats the visible sender line (`Yumi · 08:05 · all projects`) keeps the sender line form.
- F7 The separator is ` · `. A label word precedes its time with one space and no separator (`since 08:41`, `due Fri 08:45`).
- F8 A date-only source shows the full date form: `PR 51 merged Thu 3 Dec`, not `merged Thu`. A wait start shows its clock: `since Fri 16:40`, not `since Fri`.
- F9 Each board replaces `longOf(ms)` in displayed text with `whenOf(ms, anchorMs)`, which applies the table: same day `HH:MM`, 1 to 6 days before `Ddd HH:MM`, every later day and every older day the full form. `longOf` stays for `aria-label` (F6).

About SlashStatus `label(m)`: it already gives `HH:MM` for the fixed day `this.today` and `Ddd HH:MM` for 1 to 6 days before. It differs from the table in three points: it anchors on the fixed `this.today` and not on the card day, it gives `Ddd HH:MM` also for a later day of the week (`this.today - day <= 6` is true for a negative difference), and it has no year rule. B4 fixes `label(m)` with the anchor and the later-day case in its pass (row ST4).

The brief offered `4 Dec 09:12` for an older time. This proposal keeps the weekday (`Fri 4 Dec 09:12`). See Q1.

### 2.4 When a time shows

- W1 One time per type per message line, per receipt and per list row. A run list (`Next: a · b · c`) is one PLAN fact.
- W2 A time does not show again when the same card shows the same post time in its SenderLine. Exceptions: the state footer and the receipt, because Ulrich ruled their text. A place with no SenderLine for the card (a list row form, the Schedule page) keeps the time. Examples: ResultCard `Stopped · 16:10` becomes `Stopped`; `Set Sat 5 Dec 16:11 in Daily` on a card becomes `Set in Daily`; the same fact in a list row form reads `Set by Yumi 16:11`.
- W3 A row never repeats its lead time. Example: SlashSchedule `occRowText` builds `07:30 · Resume Crash detail screen · Not run · 07:30 · KanthorD was not running …`; the second `07:30` goes. A second time in a row is allowed only when it has another type, for example the ACT time at the end of a Passed row.
- W4 Title rule (2.2).
- W5 A SINCE wait start and a PLAN due time hide after the item closes (NeedsRow already does: `hasSince: !!d.since && !isDone`).
- W6 A time in model text or in quoted external text stays as written. KanthorD does not reformat it and marks its container `data-not-ts`.

### 2.5 The Schedule card (Passed and Next)

- The sections follow the Daily day: `day_start` to `day_start` plus 24 hours. A row whose due time is before the card time is Passed. A row after it is Next. Next lists the rest of the Daily day first, then later days.
- The row format follows local midnight (2.3), with the anchor of the status group.
- A Passed row reads `<time> · <what> · <status>[ · <act time>]`, oldest first. The lead time is the due time (PLAN). The status is a StatusIcon at the row end (status-icon C5). When the status is the result of an act, its ACT time follows the StatusIcon as its own `<time data-ts="act">` (`09:00 · Reminder · “Send the sprint notes to the team” · Done · 09:02`).
- A Next row reads `<time> · <what>[ · <repeat>]` and has no status.
- Examples with the anchor Sat 5 Dec: today `07:30`, Fri `Fri 08:45`, a later day `Mon 7 Dec 09:00`.
- The two section titles hold no time.

### 2.6 No secondary text

- A time is primary text. It uses the color, size and weight of its line. It never gets its own gray, smaller size or opacity.
- A role color stays allowed when the line has it: the green of a receipt (`#1f6f5c`), the amber of a wait start (`#9a5b12`), the warn color of a not-run line.

### 2.7 Markup and data

- Each displayed time of the 8 types renders as `<time datetime="…" data-ts="<type>">` with the short visible text.
- `datetime` holds the full instant with the offset (`2026-12-05T16:10+07:00`), a date (`2026-12-19`), a duration (`PT1M40S`) or a week (`2026-W48`).
- `data-ts` is one of `post`, `state`, `act`, `obj`, `plan`, `run`, `since`, `day`.
- A component always renders the `<time>` element. A missing `dt` gives an empty `datetime`, and TS1 fails. There is no plain-text fallback.
- Optional text around a time is a precomputed string from the data, not an `sc-if` branch. Example SenderLine: `<strong>{{ s.agent }}</strong> · <time datetime="{{ s.dt }}" data-ts="post">{{ s.time }}</time>{{ s.rest }}`, where `rest` is `' · handoff'` or `''`.
- Each time comes from two separate fields: `time` (visible text) and `dt` (ISO value). A component never splits a time out of a joined string.
  - SenderLine data: `{ agent, time, dt, rest, tag }`.
  - StateFooter data: `{ at, dt }`.
  - Receipt data: `{ head, time, dt }`. It renders `{{ head }} · <time …>`.
  - StatusIcon (status-icon proposal) holds the word and the non-time detail only. The time renders after the import from `time` and `dt` on the parent row, for example `<dc-import name="StatusIcon" …> · <time datetime="{{ r.dt }}" data-ts="act">{{ r.time }}</time>`.
  - A board that switches to SenderLine and StateFooter passes `senderLine` and `footer` objects and drops its `sender`, `senderRest` and string `footer` fields in that pass (harness H27 to H31).
- A time inside an `aria-label` gets no element. It follows F6.
- Markers, added in the same pass:
  - `data-sender` on the SenderLine root, `data-footer` on the StateFooter root.
  - `data-divider` on each day divider root, `data-msg` on each message root.
  - `data-zone="title"` on each card title element that is not `h1` to `h6`.
  - `data-progress` on the HandoffCard progress row.
  - `data-request-line` on the AgentSession request line (E1).
  - `data-bubble="human"` on each human bubble (AgentSession has it today; the other boards add it).
  - `data-row="passed"` on each Passed row of the Schedule card and on each Completed tab row of the Schedule page (TS2 `act` position 2). Decided by Aelita after the K7 review.
  - `data-row="decided"` on each decided row of a past Needs you card: `[StatusIcon ·] <what> · <receipt head> · <act time>`, the act time at the row end (TS2 `act` position 3). A `passed` row needs its StatusIcon directly before the act time; a `decided` row needs its receipt head. Decided by Aelita after the S3 and H7 reviews.
  - SH5 and the late part of D31 have no reachable state: a late act always becomes `missed`, and a reminder or a status posts no `fired` turn. The late line is deleted (K6 review S1).
  - `data-marker` on each transcript marker line that holds a `day` time with a clock (TS2 `day`).
  - `data-not-ts` on a container of model text, quoted external text, examples or command echoes.
- Every sender line above a card is the shared SenderLine, and every state footer is the shared StateFooter (decided 2026-12-06, HANDOFF). The boards that write them inline (DailyDay, Invite, Team, Main, Plan, PlanFresh, DailyHandoff, SlashStatus, SlashSchedule, SlashPlan, DailyAgents) switch in their pass.
- Each board computes `dt` with its own helper, as it owns `clockOf` and `longOf`. Boards with a ms clock: `new Date(ms).toISOString().slice(0, 16) + '+07:00'` (the ms values hold the local wall clock). Boards with a minute clock build the date from the preview day. Static boards write the attribute as a literal.

### 2.8 Day pages

- A day page (DailyDay) shows the window from `day_start` to `day_start` plus 24 hours.
- When the window crosses local midnight, the page shows a day divider at midnight. The messages after it use the new day as their anchor.

---

## 3. Inventory

Columns: ID, file, snippet, type, position now, format now, change. Zone: local wall clock with no zone text, except the rows that say otherwise. "OK" = conforms; the row gets only the `<time>` markup, `dt` and the markers.

### 3.1 Components

| ID | File | Snippet | Type | Position now | Format now | Change |
|---|---|---|---|---|---|---|
| SL1 | SenderLine | `<strong>{{ sender.agent }}</strong> {{ after }}`, sample `time: 'Fri 16:40'` | POST | sender | `HH:MM`, sample `Ddd HH:MM` | data `{ agent, time, dt, rest, tag }` (2.7); `data-sender`; sample `16:40` |
| SF1 | StateFooter | `From KanthorD state at {{ footer.at }}` | STATE | footer | `HH:MM` | data `{ at, dt }`; `data-footer` |
| RC1 | Receipt | `{{ receipt.text }}`, sample `'Attempt 3 opened · 09:13'` | ACT | receipt | `<Result> · HH:MM` | data `{ head, time, dt }` |
| RS1 | ResultCard | `title: 'Stopped · 16:10'`, `'Failed · 16:11'`, `'Not started · 16:10'` | ACT | title | `· HH:MM` | W2, W4: StatusIcon word only (status-icon C10), no time; `data-zone="title"` |
| HC1 | HandoffCard | `line: '09:40 · Daily created this chat'` (received variant, header strip) | OBJ | header strip | lead `HH:MM` | W2, W4: `Daily created this chat` |
| HC2 | HandoffCard | `step2Label: 'Works 0:01'` | RUN | progress | `M:SS` | StatusIcon `Works`, then `<time data-ts="run">1s</time>`; `data-progress` |
| HC3 | HandoffCard | `{{ h.step3Label }}` (boards pass `Result · 16:14`) | RUN | progress | `<end> · HH:MM` | StatusIcon end word, then ` · <time data-ts="run">` from `step3Time`, `step3Dt` |
| CH1 | AgentChip | `text: 'Reviewer · re@1 · works 1:40'` | RUN | chip | `M:SS` | name, StatusIcon `works`, then visible `<time datetime="PT1M40S">1m 40s</time>` |
| CH2 | AgentChip | `stateLine: 'Works 1:40 · started 16:08'`; boards pass `'Waits for you since 16:10'`, `'Idle · last answer 16:12'` | RUN, SINCE | popover state line | `M:SS`, `HH:MM` | StatusIcon word, then `1m 40s · started 16:08`, `since 16:10`, `last answer 16:12`, each time from its own fields |
| AS1 | AgentStrip | `'Reviewer · re@1 · works 1:40'`, `works 0:40`, `works 0:20` | RUN | chip | `M:SS` | as CH1: `1m 40s`, `40s`, `20s` |
| AP1 | ApplyCard | `'Preview: this world applies draft v1 at Tue 09:48.'` | NONE | harness line | - | `data-harness` (action-align) |
| AP2 | ApplyCard | `'3 nodes added to Acme Platform · Tue 09:48'` | ACT | done line | `Ddd HH:MM` | render as Receipt; anchor = post day: `· 09:48` |
| AC1 | ApprovalCard | `decide('Approved · 16:12')`, `'Rejected · 16:12'`, `'Approved · 16:10'` | ACT | receipt | OK | Receipt data fields |
| AC2 | ApprovalCard | `'Snooze Issue 117 to Mon 7 Dec 09:00'` | PLAN | body | full | OK (E4 when a title) |
| DS1 | DaySummary | `title: 'Summary of Fri 4 Dec'` | DAY | title | date | OK (E3) |
| DS2 | DaySummary | `byline: 'written by Yumi at 23:59 · from KanthorD state at 23:59 · the diary entry'` | POST + STATE | header strip | two `HH:MM` | W4: byline `the diary entry`. DailyDay places the card in a message after the `Fri 4 Dec` divider, with SenderLine `Yumi · 23:59` and StateFooter `From KanthorD state at 23:59` |
| DS3 | DaySummary | `'Carried to Sat 5 Dec'`, `'carry to Sat 5 Dec'` | DAY | body | date | OK |
| DS4 | DaySummary | `'blocked at 16:40, round 3 of 3 failed'` | OBJ | body sentence | `HH:MM` | OK. The standalone sample reads `Fri 16:40` (live-day anchor). DailyDay (DD17) passes `16:40` under its `Fri 4 Dec` divider. |
| DS5 | DaySummary | `'due 08:45, still open'` | PLAN | body sentence | `HH:MM` | OK. The standalone sample reads `Fri 08:45` (live-day anchor). DailyDay (DD17) passes `08:45` under its `Fri 4 Dec` divider. |
| DE1 | DiaryEntry | `date: 'Fri 4 Dec'` | DAY | nav title | date | OK |
| EV1 | EvidenceCard | `{{ g.subject }} · {{ g.by }} · {{ g.recorded }} · <code>`, `recorded: 'Wed 13:28'`, `'Thu 10:38'` | OBJ | finding line | `Ddd HH:MM`, no label | `<subject> · <by> · recorded 13:28 · <id>` with the anchor of the card; label `recorded` |
| IC1 | ItemCard | `receipt: 'Attempt 3 opened · 09:13'` | ACT | receipt | OK | render as Receipt |
| ML1 | MemberList | `scope: '… · ends 19 Dec'` | OBJ | table cell | `D Mon` | `ends Sat 19 Dec` |
| NR1 | NeedsRow | `{{ r.since }}`, `since: 'since 08:41'`, `'since 09:00'`, `'since 16:10'` | SINCE | row first line end | `HH:MM` | `since <time>` from `sinceTime`, `sinceDt` |
| NR2 | NeedsRow | `receipt: 'Done · 09:12'`, `'Snoozed to 14:00 · 09:12'`, `'Approved · 16:12'` | ACT | receipt | OK | Receipt data fields |
| NR3 | NeedsRow | `title: 'Snooze Issue 117 to Mon 7 Dec 09:00'` | PLAN | row title | full | OK (E4) |
| NR4 | NeedsRow | `label: 'Snooze to 14:00'` | PLAN | button | `HH:MM` | OK |
| SB1 | StatusBlock | sched rows `'07:30 · Resume Crash detail screen · Not run · in Needs you'`, `'08:00 · Status · posted below'`, `'18:00 · Reminder · …'`, `'Fri 4 Dec 08:45 · Reminder · …'` | PLAN, ACT | row lead, row end | `HH:MM`, full | Passed and Next (2.5); `Fri 08:45`; StatusIcon at the row end, ACT time after it |
| SB2 | StatusBlock | `since: 'since Fri'` | SINCE | row end | weekday only | `since Fri 16:40` (F8) |
| SB3 | StatusBlock | `'Done · 09:12'` | ACT | receipt | OK | Receipt data fields |
| SG1 | StatusGroup | `title: '16 need you (13 new) · 3 run now · 11 completed since Fri 16:52'` | SINCE | h3 title | `Ddd HH:MM` | OK (E2) |
| SG2 | StatusGroup | `aria: 'Yumi · 08:05 · all projects'` | POST | aria-label | `HH:MM` | OK (F6 exception, S3) |
| PL1 | PageLink | `title: 'Schedule · Sat 5 Dec'` | DAY | title | date | OK (E3) |
| PL2 | PageLink | `built {{ page.built }}`, `built: '07:00'` | STATE | body line | `HH:MM` | W2: drop `built <time>` when the message StateFooter shows it |
| PC1 | ProgressCard | meters `valueText: m.now + ' of ' + m.max + … 'min'` (`18 of 60 min`) | NONE | meter | - | none (a quantity, not a time) |
| RB1 | ResumeBrief | `title: 'Since Tue 1 Dec'` | SINCE | title | date | OK (E2) |
| RB2 | ResumeBrief | `kind: 'jira_issue · answered Sat 11:30'` | OBJ | row line | `Ddd HH:MM` | anchor = post day Sat: `answered 11:30` |
| RB3 | ResumeBrief | `'No change since Tue 1 Dec.'` | SINCE | sentence | date | OK |
| SS1 | SessionSummary | `title: 'Where we stopped · Tue 1 Dec'` | OBJ | title | date | W4: `Where we stopped`; the compaction marker above holds the time |
| SC1 | ScheduleCard | `lines: [{ text: 'Reminder · Mon 7 Dec 09:00' }` | PLAN | first body line | full | OK |
| SC2 | ScheduleCard | `receipt: 'Cancelled · 16:09'` | ACT | receipt | OK | Receipt data fields (the word becomes `Canceled`, status-icon C22) |
| SE1 | ScheduleEditForm | `aria: 'Edit the reminder for Mon 7 Dec 09:00'` | PLAN | aria-label | full | OK (F6) |
| SE2 | ScheduleEditForm | `when: 'mon 09:00'`, `whenHint: 'Examples: 14:00, tomorrow 10:00, …'` | NONE | input, hint | - | `data-not-ts` on the hint |
| SE3 | ScheduleEditForm | `{{ p.text }}` previews from boards (`Runs Mon 7 Dec 09:00.`, `Due …`, `Next: …`) | PLAN | form preview | full | boards apply F9 (live anchor) |
| CO1 | Components | catalog prose `footer From KanthorD state at <time>`, `Yumi writes it at 23:59 from KanthorD state` | NONE | catalog text | - | `data-not-ts` on the description cell |

CapacityTable, ExternalThread, ChatHeader, HandoffPicker, PlanDraft, QuestionCard, ResourceRequest, StatTile: no time in `bk-sw`. ResourcePanel: no own time; PlanResume passes PR7.

### 3.2 Boards

| ID | File | Snippet | Type | Position now | Format now | Change |
|---|---|---|---|---|---|---|
| MN1 | Main | `Sat 5 Dec · the orchestrator` | DAY | page header | date | OK |
| MN2 | Main | `Fri 4 Dec · 41 messages · 2 items carried to today` | DAY | day link | date | OK |
| MN3 | Main | `Today · Sat 5 Dec` divider | DAY | divider | date | `data-divider` |
| MN4 | Main | `<strong style="color:#1d2421">Yumi</strong> · 08:05` and `· 09:14` | POST | inline sender | `HH:MM` | SenderLine |
| MN5 | Main | `From KanthorD state at {{ freshAt }}`, fresh divider | STATE, DAY | divider footer | `HH:MM` | StateFooter |
| MN6 | Main | needs data `since: 'since Fri'` (×3), `'since 09:00'`, `'since 07:30'` | SINCE | row end | weekday only | `since Fri 16:40` (b1), `since Fri 18:05` (mention), `since Fri 08:45` (LA7 run) |
| MN7 | Main | `facts: ['Set Fri 4 Dec 17:30 in Bakery client › Site refresh.']` | OBJ | fact | full | `Set Fri 17:30 in …` |
| MN8 | Main | `'Repeats every weekday 08:45. Next run Mon 7 Dec 08:45.'` | PLAN | fact | full | OK |
| MN9 | Main | `'KanthorD was not running at 07:30. It started at 07:50.'` | PLAN (07:30, due) and OBJ (07:50) | fact sentence | `HH:MM` | OK |
| MN10 | Main | `'The last run ended at 01:40 on box-mac.'` | OBJ | fact sentence | `HH:MM` | OK |
| MN11 | Main | `act('Snooze to 14:00', 'Snoozed to Sat 5 Dec 14:00')` | PLAN in ACT | button, receipt | full for today | receipt head `Snoozed to 14:00` |
| MN12 | Main | `result + ' · ' + t`; `'Opened on GitHub at ' + t`; `'Checked at ' + t + ': no merge yet.'`; `'Changed · ' + t` | ACT | receipt, sentence | mixed | receipts `Opened on GitHub · 09:13` and `Checked, no merge yet · 09:13`; the rest of each sentence on its own line |
| MN13 | Main | `stripCompact: 'Compacted 3 times · last at 08:52. …'` | OBJ | popover line | `HH:MM` | OK |
| MN14 | Main | Today card rows `'07:30 · Resume Crash detail screen · Not run' + inNeeds…`, `'Fri 4 Dec 08:45 · Reminder · …'` | PLAN | row lead | mixed | Passed and Next (2.5); `Fri 08:45` |
| MN15 | Main | `title: cardCount + ' need you (13 new) · … · 11 completed since Fri 16:52'`, `aria: 'Yumi · 08:05 · all projects'` | SINCE, POST | title, aria | OK | OK |
| MN16 | Main | `'Due ' + this.longOf(check.at)`, `'Runs ' + this.longOf(…)` (edit previews), `'Changed to ' + …` | PLAN | form preview, receipt | `Sat 5 Dec 09:00` for today | F9: `Due 09:00`, `Changed to 15:00 · 09:13` |
| MN17 | Main | `now()` time-travel clock | NONE | harness | - | none |
| RL1 | Rail | `<span style="font-weight:600">{{ today }}</span>`, `today: (() => { const d = new Date(); …` | DAY | rail | real date | fixed preview day `Sat 5 Dec` |
| DI1 | Diary | `date: 'Today · Sat 5 Dec'`, `'Fri 4 Dec'` … `'Mon 30 Nov'`, `'Week 48 · 23 to 29 Nov'` | DAY | nav list | date | OK; week `datetime="2026-W48"` |
| DI2 | Diary | `meta: 'summary at 23:59'` | PLAN | list line | `HH:MM` | OK |
| DI3 | Diary | `meta: '… · 2 carried to Sat'` | DAY | list line | weekday only | `carried to Sat 5 Dec` |
| DI4 | Diary | `Yumi writes the summary of a day at 23:59 from KanthorD state.` | NONE | rule prose | - | `data-not-ts` |
| DD1 | DailyDay | `<title>KanthorD · Daily · Fri 4 Dec</title>` | DAY | document title | date | OK (outside `x-dc`) |
| DD2 | DailyDay | `Fri 4 Dec</span>` + `closed at 23:59 · read only` | DAY, OBJ | page header | date, `HH:MM` | OK; the day end against `day_start` goes to HANDOFF (7) |
| DD3 | DailyDay | `‹ Thu 3 Dec` | DAY | header link | date | OK |
| DD4 | DailyDay | inline sender lines `Yumi</strong> · 07:05`, `· 08:30`, `· 08:31 · handoff`, `· 09:00 · scheduled act`, `· 10:21 · action`, `· 10:22 · receipt`, `· 14:05 · feature status · …`, `· 16:40 · escalation · …` (8) | POST | inline sender | `HH:MM` | SenderLine; divider `Fri 4 Dec` at the top of the transcript (2.8) |
| DD5 | DailyDay | `From KanthorD state at 08:31`, `09:00`, `10:21`, `10:22`, `16:40` (5) | STATE | inline footer | `HH:MM` | StateFooter |
| DD6 | DailyDay | `Sent · Picked up · Result at 08:39: “Passkey API revision 5 …”` | OBJ | body sentence | `HH:MM` | OK |
| DD7 | DailyDay | `Resume Crash list screen · Not run · 09:00 · Crash list screen is Executing` | PLAN | body line | `HH:MM` after status | `Not run · due 09:00` |
| DD8 | DailyDay | `<span style="font-weight:600">Discarded · 10:22</span>` | ACT | bold title | receipt form in title | a Receipt (`role="status"`): StatusIcon `Discarded`, then ` · <time data-ts="act">10:22</time>` |
| DD9 | DailyDay | `Carried to Needs you of Sat 5 Dec.` | DAY | sentence | date | OK |
| DD10 | DailyDay | `23:59 · Yumi wrote the summary of the day from KanthorD state at 23:59. The day closed.` | DAY marker | marker | two `HH:MM` | `The day closed at 23:59. Yumi wrote the summary of the day.` |
| DD11 | DailyDay | `Ask about Fri 4 Dec` label and placeholder | NONE | input | - | none |
| DD12 | DailyDay | queue receipts `'Attempt 2 opened with the change · 07:10'` … `'Done · 08:20'` (6) | ACT | past Needs you row end (TS2 act position 3) | OK | Receipt data fields |
| DD13 | DailyDay | `group('daily', 'Yumi · 07:05 · all projects', '… 12 completed since Thu 17:45'` | POST, SINCE | aria, title | OK | OK |
| DD14 | DailyDay | sched rows `'08:30 · Status · …'`, `'08:45 · Reminder · … · carried to Sat 5 Dec'`, `'09:00 · Reminder · … · Done · 09:02'`, … (6) | PLAN + ACT | row lead, row end | `HH:MM` | Next only: the card is a snapshot at 07:05 and every row is after it. The rows drop their end status and receipt (Next rows have no status) |
| DD15 | DailyDay | `note: 'All decided by 08:20.'` | OBJ | component note | `HH:MM` | OK |
| DD16 | DailyDay | `group('fired', 'Yumi · 08:30 · KanthorD › Worker V3 build'` | POST | aria | OK | OK |
| DD17 | DailyDay | DaySummary data (`byline` …) | as DS1 to DS5 | | | as DS2 |
| IN2 | Invite | `Ulrich</strong> · admin (planned) · Sat 5 Dec 09:10` | POST | human sender line | date at line end | two humans post (Ulrich, Hoa), so the time stays: `Ulrich · 09:10 · admin (planned)`; divider `Today · Sat 5 Dec` |
| IN3 | Invite | `Jeremy</strong> · 09:10 · invite`, `· 09:25 · sign-off request`, `· 09:40 · escalation`, `· 09:41 · members` | POST | inline sender | `HH:MM` | SenderLine |
| IN4 | Invite | `From KanthorD state at 09:10`, `09:25`, `09:40`, `09:41` | STATE | inline footer | `HH:MM` | StateFooter |
| IN6 | Invite | `Signed off · 09:31 · Hoa (guest, planned)` | ACT | receipt | time not last | `Signed off by Hoa (guest, planned) · 09:31` |
| IN7 | Invite | data `'… · ends 19 Dec'` | OBJ | via ML1 | | as ML1 |
| TM1 | Team | `Jeremy</strong> · Wed 13:30 · evidence`, footer `Wed 13:30`; `Jeremy</strong> · Sat 08:05 · link update`, footer `Sat 08:05` | POST, STATE | inline | `Ddd HH:MM` | dividers `Wed 2 Dec` and `Today · Sat 5 Dec`; `13:30`, `08:05`; SenderLine, StateFooter |
| TM2 | Team | `Ulrich</strong> · 16:04`, `Jeremy</strong> · 16:04 · capacity`, footer `16:04` | POST, STATE | inline | `HH:MM` | Ulrich line: no time (one human posts); Jeremy: SenderLine, StateFooter |
| PN1 | Plan | `Jeremy</strong> · Tue 09:48 · Apply`, footer `Tue 09:48` | POST, STATE | inline | `Ddd HH:MM` | divider `Tue 1 Dec`; `09:48`; SenderLine, StateFooter |
| PN2 | Plan | `'6 nodes added to Acme Platform · Tue 09:48'`; `'Preview: this world applies draft v1 at Tue 09:48.'` | ACT; NONE | done line; harness | `Ddd HH:MM` | Receipt `· 09:48`; harness line unchanged |
| PF1 | PlanFresh | `Jeremy</strong> · {{ m.time }} · {{ m.tag }}`, `From KanthorD state at {{ m.time }}` | POST, STATE | inline | `HH:MM` | SenderLine, StateFooter |
| PF2 | PlanFresh | `'Preview: Data export holds no nodes at Sat 16:10.'` | NONE | harness | - | none |
| PR1 | PlanResume | `LEGAL-88 got its answer Sat 5 Dec 11:30.` | OBJ | page banner | full for today | `got its answer at 11:30` |
| PR2 | PlanResume | digest `Handoff from Daily</strong> · Tue 09:40 ·`, `Ulrich</strong> · 09:44 ·`, `· 09:47 ·`, `Jeremy</strong> · 09:52 ·` | POST | digest lines | mixed | divider `Tue 1 Dec` before the digest; `Handoff from Daily · 09:40`, `Jeremy · 09:52`; Ulrich lines no time (one human posts) |
| PR3 | PlanResume | `Context compacted Tue 1 Dec 18:00 · the session summary below replaces…` | DAY marker | marker | full | `Context compacted at 18:00. The session summary below replaces …` |
| PR4 | PlanResume | `Jeremy</strong> · Sat 5 Dec 16:10 · resume brief`, footer `Sat 5 Dec 16:10` | POST, STATE | inline | full | divider `Today · Sat 5 Dec`; `16:10`; SenderLine, StateFooter |
| PR5 | PlanResume | `appliedAt: 'Sat 5 Dec 16:14'` in `' nodes added to Acme Platform · ' + s.appliedAt` | ACT | done line | full | Receipt `· 16:14` |
| PR6 | PlanResume | `kind: 'repository binding · PR 51 merged Thu'`; `' · last visit Tue 1 Dec'` | OBJ, SINCE | row line, status line | weekday only, date | `PR 51 merged Thu 3 Dec`; `since Tue 1 Dec` |
| PR7 | PlanResume | `note: 're-read Sat 5 Dec 16:10'` (ResourcePanel) | STATE | panel header | full | StateFooter `From KanthorD state at 16:10` at the panel end (live anchor, S10) |
| PR8 | PlanResume | `'Show 38 earlier messages · Tue 1 Dec'` | DAY | timeline control | date | OK |
| MC1 | MissionChat | `Plan · Tue 1 Dec`, `Applied · Wed 2 Dec · 28 nodes` | DAY | page header | date | OK |
| MC2 | MissionChat | digest `Ulrich</strong> · Tue 09:12 ·`, `Jeremy</strong> · Tue 09:20 ·`, `Ulrich</strong> · Wed 11:04 ·` | POST | digest lines | `Ddd HH:MM` | dividers `Tue 1 Dec`, `Wed 2 Dec`; `Jeremy · 09:20`; Ulrich lines no time |
| MC3 | MissionChat | `28 nodes added to Acme Platform · Wed 11:05` | ACT | marker | `Ddd HH:MM` | Receipt `· 11:05` under the Wed divider |
| MC4 | MissionChat | side list `{{ d.time }} · {{ d.meta }}`, `time: 'Fri 16:40'`, `'Sat 06:50'` …; approval `time: 'Passkey sign-in › Jeremy', meta: 'since 16:11'` | SINCE | row second line lead | `Ddd HH:MM` | NeedsRow form: `since Fri 16:40` at the end of the first line, live anchor (`since 06:50` for Sat); approval: sub `Passkey sign-in › Jeremy`, `since 16:11` |
| MC5 | MissionChat | SenderLine data `answer: { agent: 'Jeremy', time: '16:04' …` to `result: { … time: '16:14' }`; footers `{ at: '16:04' }` … | POST, STATE | sender, footer | `HH:MM` | add `dt`, `rest` |
| MC6 | MissionChat | `receipt: 'Approved · 16:12'`, `'Rejected · 16:12'`, `'Moved to the composer · 16:12'` | ACT | receipt | OK | Receipt data fields |
| MC7 | MissionChat | `agStoppedText: 'Stopped · 16:13. Reviewer · re@1 ended.'` | RUN | result text | mid-text | W2: StatusIcon `Stopped`, text `Reviewer · re@1 ended.` |
| MC8 | MissionChat | `step2Label: … 'Works 0:01'`, `step3Label: 'Result · 16:14'`, `'Stopped · 16:13'` | RUN | progress | `M:SS` | as HC2, HC3 |
| MC9 | MissionChat | chips `' · works 0:01'`, `'Waits for you since 16:11'`, `'Works 0:01 · started 16:12'` | RUN, SINCE | chip, popover | `M:SS` | as CH1, CH2 |
| MC10 | MissionChat | `waitText: 'Opened on GitHub at ' + v.t + '. Waits for the merge.'` | ACT | sentence | mid-text | Receipt `Opened on GitHub · <t>`, then line `Waits for the merge.` |
| MC11 | MissionChat | `'Planning phase · 46 messages · Tue 1 to Wed 2 Dec'` | DAY | timeline control | range | OK |
| AG1 | AgentSession | `senderLine: { agent: who, time: '', kind: x.sender }` with `sender: 'Request from Yumi · Approved · 16:11'` | ACT | request line | `· HH:MM` inside `kind` | E1: own element `data-request-line`, head `Request from Yumi · Approved`, then `· <time data-ts="act">` from `time`, `dt` |
| AG2 | AgentSession | entries `text: 'Result · 16:12'`, `'Stopped · 16:10'`, `'Failed · 16:11. The run ended with an error.'`, `title: 'Refused · 16:13'`; `footer: { at: ((x.sender \|\| x.title \|\| x.text …).match(/\d\d:\d\d/)` | ACT | bold title | `· HH:MM` | each entry carries `time`, `dt`, a `note` with its flag `hasNote`. SenderLine gets `time`, `dt`; the footer gets `at`, `dt` from the same fields (no regex). The title shows the word only (W2): `Result`, `Stopped`, `Failed`, `Refused`; the note line `The run ended with an error.` |
| AG3 | AgentSession | `' · works 0:01'`, `'Works 0:01 · started '`, `'Waits for you since '`, `'Idle · last answer '` | RUN, SINCE | chip, popover | `M:SS` | as CH1, CH2 |
| AG4 | AgentSession | `approvalReceipt: receiptWord + ' · ' + ap.decidedAt` | ACT | receipt | OK | Receipt data fields |
| AG5 | AgentSession | `compactLine: 'Compacted ' + times + ' · last at ' + s.last` | OBJ | popover | `HH:MM` | OK |
| AG6 | AgentSession | `'Back to Fri 4 Dec'` (also in the back maps of MissionChat, Plan, PlanFresh, PlanResume, Team, Invite) | DAY | back link | date | OK (no `data-divider`) |
| DH1 | DailyHandoff | `Today · Sat 5 Dec` | DAY | page header | date | OK |
| DH2 | DailyHandoff | `Yumi</strong> · {{ m.time }}`, `· {{ m.time }} · handoff`, `{{ m.sender }}</strong> · {{ m.time }} · {{ m.rest }}`, `· {{ m.time }} · refusal` | POST | inline sender | `HH:MM` | SenderLine |
| DH3 | DailyHandoff | `From KanthorD state at {{ m.time }}` (4) | STATE | inline footer | `HH:MM` | StateFooter |
| DH4 | DailyHandoff | `Fresh context at {{ m.time }}.` | DAY marker | divider | `HH:MM` | OK |
| DH5 | DailyHandoff | `'Reviewer · re@1 · works 0:01'`, `'Works 0:01 · started ' + s.re.started`, step `'Works 0:01'` | RUN | chip, popover, progress | `M:SS` | as CH1, CH2, HC2 |
| DH6 | DailyHandoff | `compactLine: 'Compacted 3 times · last at 08:52.'` | OBJ | popover | `HH:MM` | OK |
| DH7 | DailyHandoff | result text `'Stopped · ' + m.time + '. Reviewer · re@1 gave no result. …'` | ACT | result text | `· HH:MM` mid-text | like RS1: StatusIcon `Stopped`, no time (the card's SenderLine shows it) |
| DA1 | DailyAgents | `Sat 5 Dec · the orchestrator`, `Today · Sat 5 Dec` | DAY | header, divider | date | OK |
| DA2 | DailyAgents | `senderRest: this.stamp(x.time)` [`+ ' · handoff'`, `' · approval'`, `' · schedule'`, `t + ' · result from ' + name`] | POST | inline sender | `HH:MM` | SenderLine data `{ agent, time, dt, rest }` |
| DA3 | DailyAgents | `fromState(x.time)` | STATE | inline footer | `HH:MM` | StateFooter data `{ at, dt }` |
| DA4 | DailyAgents | `step2 = 'Works ' + this.mss(s.sec)`; `step3 = 'Result · ' + t` | RUN | progress | `M:SS` | as HC2, HC3 |
| DA5 | DailyAgents | `title: 'Stopped · ' + t`, `'Failed · ' + t`, `'Not started · ' + t` | ACT | ResultCard title | `· HH:MM` | W2: word only |
| DA6 | DailyAgents | `sub: (… 'Daily › ' + this.label(s)) + ' · since ' + this.stamp(a.time)` | SINCE | row sub | `HH:MM` | move to the NeedsRow `since` slot |
| DA7 | DailyAgents | `stateWord`: `'works ' + this.mss(s.sec)`; `stateLine` `'Works … · started '`, `'Waits for you since '` | RUN, SINCE | chip, popover | `M:SS` | as CH1, CH2 |
| DA8 | DailyAgents | `'Canceled · '`, `'Ended · ' + t`, `'Changed · '`, `receiptOf` | ACT | receipt | OK | Receipt data fields |
| DA9 | DailyAgents | `title: 'Reminder · Mon 7 Dec 09:00'` → `lines: [x.title, …]` of ScheduleCard | PLAN | first body line | full | OK |
| DA10 | DailyAgents | `{ text: 'Set by ' + x.who + ' ' + this.longOf(…) }` | OBJ | form fact in the card | full | W2 (the card shows the SenderLine): `Set by Yumi` |
| DA11 | DailyAgents | Yumi texts `'Mon 7 Dec 10:00, from the Release 2.4 calendar.'`, `'retired since 10:22'`, `'Hoa agreed on Fri 4 Dec'` | NONE | model text | - | `data-not-ts` (W6) |
| DA12 | DailyAgents | `'Fresh context at ' + this.stamp(st.clock)`, `compactedText('15:12')` | DAY marker | divider, marker | `HH:MM` | OK |
| DA13 | DailyAgents | `'Due ' + this.longOf(check.at)`, `'Runs ' + this.longOf(check.at)` | PLAN | form preview | full | F9 |
| DA14 | DailyAgents | Yumi message `stopText: 'Stopped · ' + x.stopped` | ACT | live line | `· HH:MM` | like RS1: StatusIcon `Stopped`; the stop time differs from the post time, so W2 does not apply: Receipt ` · <time data-ts="act">` from `stopTime`, `stopDt` |
| SP1 | SlashPlan | `Today · Sat 5 Dec`, `chatSub: 'Sat 5 Dec · the orchestrator'` | DAY | divider, header | date | `data-divider` |
| SP2 | SlashPlan | `senderRest: tm + ' · handoff'`, `' · plan'`, `this.hhmm(t.t) + ' · plan'` | POST | inline sender | `HH:MM` | SenderLine |
| SP3 | SlashPlan | `footer: 'From KanthorD state at ' + tm + ' · Jeremy works in the new chat'` | STATE | footer | text after time | StateFooter; `Jeremy works in the new chat.` into the card body |
| SP4 | SlashPlan | `receipt: 'Chat created · ' + tm` | ACT | receipt | OK | Receipt data fields |
| SP5 | SlashPlan | `freshText: 'Fresh context at ' + tm` | DAY marker | divider | `HH:MM` | OK |
| SP6 | SlashPlan | `compactLine: 'Compacted 3 times · last at 15:12.'` | OBJ | popover | `HH:MM` | OK |
| ST1 | SlashStatus | `Today · Sat 5 Dec`, `chatSub: … 'Sat 5 Dec · the orchestrator'` | DAY | divider, header | date | `data-divider` |
| ST2 | SlashStatus | `senderRest: tm + ' · status · from=' + typed`, `tm + ' · choice'`, `tm + ' · status · ' + g.name` | POST | inline sender | `HH:MM` | SenderLine; drop ` · from=<typed>` (the command bubble shows it) |
| ST3 | SlashStatus | `footer: 'From KanthorD state at ' + tm` | STATE | footer | `HH:MM` | StateFooter |
| ST4 | SlashStatus | `counts.push(sum.completed + ' completed since ' + w.short)` with `label(m)` | SINCE | group title | close to 2.3 | OK (E2); fix `label(m)` (2.3) |
| ST5 | SlashStatus | `from=last`: `const label = … ? this.hhmm(start) : this.absolute(start)`; completion `'your last message · ' + lastLabel`; `friendly` → `'Today ' + hhmm` | SINCE | completion menu, sentence | `Today HH:MM`, `absolute` | `label(m)` for `from=last` and the completions (F3): `16:10`, `Fri 17:45` |
| ST6 | SlashStatus | `windowText: 'since your last message at ' + label` | SINCE | sentence | full for an older day | `label(m)` |
| ST7 | SlashStatus | `act.result + ' · ' + tm`; `'Opened on GitHub at ' + tm + '. Each node completes…'`; `'Checked at ' + tm + ': no merge yet.'` | ACT | receipt, sentence | mixed | as MN12 |
| ST8 | SlashStatus | needs data `since: 'since Fri'` (b1, mn) | SINCE | row end | weekday only | `since Fri 16:40`, `since Fri 18:05` |
| ST9 | SlashStatus | `' paused since ' + pj.since`, `'The first returns at ' + …until`, `'The last run ended at 01:40 on box-mac.'` | OBJ | KanthorD sentences | `HH:MM` | OK |
| ST10 | SlashStatus | `rows: lines(['18:00 · Reminder · “Send the capacity numbers to Minh”'])` | PLAN | row lead | `HH:MM` | Next section (2.5) |
| ST11 | SlashStatus | `dividerText: 'Fresh context at ' + tm + …` | DAY marker | divider | `HH:MM` | OK |
| ST12 | SlashStatus | node data `'Tue 09:10|Crash symbol upload|Paused'` … | NONE | data | - | none |
| ST13 | SlashStatus | `compactLine: 'Compacted 3 times · last at 15:12.'` | OBJ | popover | `HH:MM` | OK |
| ST14 | SlashStatus | `timeRows = ['last', '12:00', …, '-30m']`; `'from= takes a past time, such as from=12:00, …'` | NONE | completion, error example | - | `data-not-ts` |
| SH1 | SlashSchedule | `kind: 'divider', text: this.dayOf(turn.t)`; `Today · Sat 5 Dec` | DAY | divider | date | `data-divider`; `Today ·` only for the current day (F3) |
| SH2 | SlashSchedule | `senderRest: tm(t.t) + ' · schedule'` (and `' · status · '`, `' · scheduled status · '`) | POST | inline sender | `HH:MM` | SenderLine |
| SH3 | SlashSchedule | `senderRest: tm(t.t) + ' · today · ' + this.dayOf(t.t)` | DAY in sender | sender | date | `rest` ` · today` (the divider gives the day) |
| SH4 | SlashSchedule | `senderRest: tm(t.t) + ' · summary since your last message · ' + this.longOf(t.since)` | SINCE in sender | sender | full | `rest` ` · summary`; card title `Since your last message at <whenOf(since)>` (E2) |
| SH5 | SlashSchedule | `lateText = … 'late · missed ' + occ.missed + ' times · last due ' + longOf` / `'late · due ' + tm(occ.due)` (chip in the sender line) | PLAN in sender | sender chip | mixed | first card line: StatusIcon `late` (status-icon D31), then `due <time data-ts="plan">` or `missed 3 times · last due <time>` |
| SH6 | SlashSchedule | `cardTitle` `'Reminder · ' + …longOf(item.at)`, `'Status · ' + item.targetLabel + ' · ' + …`, act `head` `… · ' + longOf(item.at)` | PLAN | title | full, recurrence | W4: title `Reminder set`, `Status set`, `Act scheduled`; the old title text becomes card line 1 |
| SH7 | SlashSchedule | `setMeta = 'Set ' + (by…) + this.longOf(item.setAt) + ' in '`; `'Scheduled ' + this.longOf(item.setAt) + ' in '`; form fact `'Set by ' + item.by + ' ' + this.longOf(item.setAt)` | OBJ | body line, form fact | full | W2 in a card with its SenderLine: `Set in Daily`, `Scheduled in Daily`, `Set by Yumi`. In a list row form: `Set by Yumi 16:11` (F9) |
| SH8 | SlashSchedule | `nextLine` `Next: Mon 7 Dec 08:30 · …`, `utcLine`, `'Runs until your token expires on ' + this.tokenExpiry` | PLAN, OBJ | body | full | OK |
| SH9 | SlashSchedule | fired `this.doneWord(item) + ' · ' + tm(occ.due)` (`Paused · 18:00`); `{ text: 'Not run · ' + tm(occ.due), style: warnStyle }` | ACT; PLAN | receipt; warn line | `HH:MM` | receipt data fields; warn line StatusIcon `Not run` (status-icon D32), then `· due <time data-ts="plan">` |
| SH10 | SlashSchedule | `occRowText`: `head.concat(['Not run', this.clockOf(occ.due), occ.msg])` | PLAN | row | lead time repeated | W3: drop the second `clockOf` |
| SH11 | SlashSchedule | Today rows `withDay ? this.longOf(occ.due) : this.clockOf(occ.due)` | PLAN | row lead | full for an earlier day | Passed and Next (2.5); F9 |
| SH12 | SlashSchedule | `'Nothing is scheduled today. Next: ' + this.longOf(upcoming[0].at)` | PLAN | body | full | F9 |
| SH13 | SlashSchedule | summary lines `(this.dk(e.t) === key ? this.clockOf(e.t) : this.longOf(e.t)) + ' · ' + e.text` | OBJ | row lead (time list) | full | F9 |
| SH14 | SlashSchedule | `'Nothing ended since your last message at ' + sinceText` | SINCE | sentence | full | F9 |
| SH15 | SlashSchedule | receipts `'Next run posted · ' + longOf(due)`, `'Posted · ' + longOf(due)`, `'Not run · ' + clockOf(due)`, `'Changed · '`, `'Canceled · '` | ACT | receipt | full | Receipt data fields; F9 |
| SH16 | SlashSchedule | `'KanthorD started at ' + this.clockOf(ev.t) + '. Items that were du…'` | DAY marker | banner | `HH:MM` | OK |
| SH17 | SlashSchedule | `'Fresh context at ' + tm(t.t)` | DAY marker | divider | `HH:MM` | OK |
| SH18 | SlashSchedule | list rows `[this.longOf(item.at), …]`, `[this.longOf(occ.due), …]` | PLAN | row lead | full | F9 |
| SH19 | SlashSchedule | needs rows `'since ' + sinceOf(occ)` (`this.dayNames[…]` for an earlier day) | SINCE | row end | weekday only | F9: `since Fri 08:45` |
| SH20 | SlashSchedule | `'Example: /schedule mon 09:00 Call Hoa.'`, completions `['14:00', 'mon', '+2h', 'tomorrow 09:00'…]` | NONE | error, completion | - | `data-not-ts` |
| SH21 | SlashSchedule | `'Edit the reminder for ' + this.longOf(…)` | PLAN | aria-label | full | OK (F6) |
| SH22 | SlashSchedule | `compactLine: 'Compacted 3 times · last at 15:12.'` | OBJ | popover | `HH:MM` | OK |
| SH23 | SlashSchedule | statusCard `footer: 'From KanthorD state at ' + tm(t.t)` | STATE | footer | `HH:MM` | StateFooter |
| SH24 | SlashSchedule | `snoozeTarget(now)`: `label: 'tomorrow 09:00'` → button `Snooze to tomorrow 09:00` | PLAN | button | `tomorrow` | F3: `Snooze to Sun 6 Dec 09:00` |
| PG1 | SchedulePage | `Pre-built page · {{ zoneLabel }}`, `'Sat 5 Dec · local zone'` | DAY + zone | page header | date | OK (product text) |
| PG2 | SchedulePage | `clockLabel: 'now ' + this.longOf(s.clock)` | NONE | harness clock | - | `data-harness` |
| PG3 | SchedulePage | `whenMain = this.longOf(i.at)`; `'due ' + this.longOf(dueOf(i))`; `whenSub … ' · next ' + this.longOf(i.at)` | PLAN | row lead | full for today | F9 (live anchor): Today group `18:00`, open `due Fri 08:45`, next OK |
| PG4 | SchedulePage | completed `whenMain: this.longOf(i.at)`, `resultLine = … '· ' + (sameDay ? this.clockOf(r.at) : this.longOf(r.at))` | PLAN + ACT | row lead, row end | full | F9 for both; StatusIcon of the result (status-icon D28), then ` · <time data-ts="act">` |
| PG5 | SchedulePage | `note: 'KanthorD was not running at 07:30. It started at 07:50.'` | PLAN (07:30, due) and OBJ (07:50) | row note | `HH:MM` | OK |
| PG6 | SchedulePage | Receipt `'Changed · 09:13'`, `'Changed to Sat 5 Dec 19:00 · 18:01'` | ACT + PLAN | receipt | full for today | head `Changed to 19:00`, time `18:01` |
| PG7 | SchedulePage | `footerState: 'From KanthorD state at ' + this.clockOf(s.clock) + '.'` + `Text that a model wrote shows as plain text.` | STATE | page footer | `HH:MM.` | StateFooter at the page end (live anchor); the second sentence on its own line |
| PG8 | SchedulePage | `Completed items stay here for 7 days.` | NONE | rule text | - | none |
| PG9 | SchedulePage | preview pill `['morning', 'Sat 09:12']`; `fireLabel: 'Preview: ' + this.clockOf(i.at) + ' arrives'` | NONE | harness | - | `data-harness` |
| PG10 | SchedulePage | `'Edit the ' + word + ' for ' + this.longOf(…)`, `'Cancel the ' + word + ' for ' + at` | PLAN | aria-label | full | OK (F6) |
| PG11 | SchedulePage | `'Runs until your token expires on Tue 2 Nov 2027.'` | OBJ | confirm line | full + year | OK |
| PG12 | SchedulePage | `snoozeTarget`: `label: 'tomorrow 09:00'` → `Snooze to tomorrow 09:00` | PLAN | button | `tomorrow` | F3: `Snooze to Sun 6 Dec 09:00` |

### 3.3 Counts

- Inventory rows: 201 (components 47, boards 154). One row can stand for several literals of the same slot.
- By type: ACT 35, DAY 35, PLAN 33, OBJ 30, POST 23, SINCE 22, STATE 19, RUN 12, NONE 15. A row with two types counts in both.
- Rows that conform (markup, `dt` and markers only): 58.
- Rows with a change (text, position, component switch, data fields): 129.
  - Title-row fixes (W4): 9 (RS1, HC1, DS2, SS1, DD8, AG2, DA5, SH6, MC7).
  - Duplicate-time fixes (W2, W3): 13 (RS1, HC1, PL2, DA5, DA10, SH7, SH10, AG2, MC7, DH7, DD10, TM2, PR2).
- Rows of type NONE only: 14.
- Harness assertions that break: 31 (H1 to H31), of which 4 are structural (T0).
- The `bk-sw` scan found 460 lines with a time pattern in the 51 files. The rows above group them by slot.

---

## 4. Changes per file and builder batches

### 4.1 Prerequisites and order

1. T0 harness core (H1 to H4). It changes no board. Every harness passes unchanged after it. Owner: builder H (the status-icon proposal gives `S/h_core.js`, `S/h_edit_due.js` and `S/lens/checks.js` to builder H).
2. StatusIcon batch 0 (status-icon proposal), alone.
3. T1 shared time components: SenderLine, StateFooter, Receipt, DaySummary, DiaryEntry, SessionSummary, MemberList, StatusGroup. No other batch owns them. NewChat (new block setup) gets its times in a T1 follow-up after its review, through these components.
4. Each other file gets one combined pass: action-alignment rows, then StatusIcon rows, then the timestamp rows of 4.2. One owner per file per round. One parity snapshot before and after the pass. The gates run in the order G, status gate, GT (report mode until GT).
5. GT, the timestamp gate (section 6), last.
6. T1 cleanup (after B1-B6, C1-C4 and T2 migrate): remove `noTime`, `receipt.text` fallback, `sender.kind` fallback and the `hasTime` branch in SenderLine and Receipt. Keep StatusGroup `noSince` and DaySummary `isPlain` until all boards send structured data.

The 9 combined components (rows in all three proposals): ApprovalCard, ItemCard, ScheduleCard, NeedsRow, StatusBlock, AgentStrip, ResultCard, AgentChip, HandoffCard. StatusBlock SB1 to SB3 run in its combined pass, after builder G lands the Passed and Next card.

`S/h_edit_due.js` has one owner (builder H). Order of its edits: SlashSchedule, SchedulePage, Main.

### 4.2 Table by file

| File | Batch | Busy | Proposals in the pass | Timestamp rows |
|---|---|---|---|---|
| AgentChip | C4 | builder A | action, status, timestamp | CH1, CH2 |
| AgentSession | B2 | yes | action, status, timestamp | AG1 to AG6 |
| AgentStrip | C2 | free | action, status, timestamp | AS1 |
| ApplyCard | C1 | free | action, timestamp | AP2 |
| ApprovalCard | C1 | free | action, status, timestamp | AC1, AC2 |
| Components | B6 | owner to confirm | status, timestamp | CO1 |
| DailyAgents | B3 | yes | action, status, timestamp | DA1 to DA14 |
| DailyDay | T2 | free of action edits | status, timestamp | DD1 to DD17 |
| DailyHandoff | B3 | yes | action, status, timestamp | DH1 to DH7 |
| DaySummary | T1 | free | timestamp | DS1 to DS5 |
| Diary | B6 | owner to confirm | status, timestamp | DI1 to DI4 |
| DiaryEntry | T1 | free | timestamp | DE1 |
| EvidenceCard | C3 | EvidenceCard agent | action, status, timestamp | EV1 |
| HandoffCard | C4 | builder A | action, status, timestamp | HC1 to HC3 |
| Invite | T2 | free of action edits | timestamp | IN1 to IN7 |
| ItemCard | C1 | free | action, status, timestamp | IC1 |
| Main | B6 | owner to confirm | action, status, timestamp | MN1 to MN16 |
| MemberList | T1 | free | timestamp | ML1 |
| MissionChat | B2 | yes | action, status, timestamp | MC1 to MC11 |
| NeedsRow | C2 | free | action, status, timestamp | NR1 to NR4 |
| PageLink | C3 | free | action, timestamp | PL1, PL2 |
| Plan | B1 | yes | action, timestamp | PN1, PN2 |
| PlanFresh | B1 | yes | action, timestamp | PF1 |
| PlanResume | B1 | yes | action, timestamp | PR1 to PR6, PR8 |
| Rail | B6 | owner to confirm | action, timestamp | RL1 |
| Receipt | T1 | free | timestamp | RC1 |
| ResourcePanel | C2 | free | action, timestamp | PR7 (panel state footer slot) |
| ResultCard | C3 | free | action, status, timestamp | RS1 |
| ResumeBrief | C2 | free | action, timestamp | RB1 to RB3 |
| ScheduleCard | C1 | free | action, status, timestamp | SC1, SC2 |
| ScheduleEditForm | C1 | free | action, timestamp | SE1 to SE3 |
| SchedulePage | B5 | builder E | action, status, timestamp | PG1 to PG12 |
| SenderLine | T1 | free | timestamp | SL1 |
| SessionSummary | T1 | free | timestamp | SS1 |
| SlashPlan | B3 | yes | action, status, timestamp | SP1 to SP6 |
| SlashSchedule | B5 | builder E | action, status, timestamp | SH1 to SH24 |
| SlashStatus | B4 | builder E | action, status, timestamp | ST1 to ST11, ST13, ST14 |
| StateFooter | T1 | free | timestamp | SF1 |
| StatusBlock | C2 | builder G now | action, status, timestamp | SB1 to SB3 |
| StatusGroup | T1 | free | timestamp | SG1, SG2 |
| Team | B1 | yes | action, status, timestamp | TM1, TM2 |

Rules for each builder:

- Replace `longOf` in displayed text with `whenOf(ms, anchor)` (F9). Keep `longOf` for aria labels.
- Give each displayed time its own `time` and `dt` fields (2.7).
- Switch an inline sender line to SenderLine and an inline footer to StateFooter.
- Add the markers of 2.7.
- Run the harness of section 5 for the board. Fix only the assertions that section 5 gives to the batch.

---

## 5. Harness impact

The harness reads data values from `renderVals()` (most assertions) and rendered text from `h_core.parse` trees (h_sender, h_status, h_gallery, the h_edit_due render walk, lens). The `<time>` element affects the second. The text, position and data-field changes affect the first.

### 5.1 Structural (T0, before any board edit)

| # | File and snippet | Breaks because | Fix |
|---|---|---|---|
| H1 | `S/h_core.js` `function parse(t)`: each tag starts a new text node | `Yumi · <time>16:10</time> · handoff` becomes 3 text nodes. The line walkers (`out.lines.push(t)` in `S/h_sender.js`, `S/h_edit_due.js`, `S/h_status.js`, `S/cl/blocks_status.js`) see `·`, `16:10`, `· handoff`. The lens checks that need `n.kids.every((k) => k.text !== undefined)` (`Approved · 16:11`, `^Approved · \d{1,2}:\d{2}$`, `^Idle · last answer `, `Decided in Daily.`) fail. | `parse` merges each `<time …>X</time>` with its neighbor text into one text node with `segments: [{ text } \| { time: { attrs, text } }]` and `text` = the joined text. The walkers then see one line, as today. |
| H2 | `S/lens/h_nav.js` `function expand(n, scope, out)`: `out.push({ text: String(interpolate(n.text, scope) ?? '') })` | the gate needs the time data | interpolate each segment (`text`, `time.attrs`, `time.text`), keep `segments` on the output node, and join `text`. `serialize` writes `<time …>` back for `html(c)`. The parity snapshot (`S/parity/snapshot.js`) shows the joined text. |
| H3 | `S/h_core.js` `function walk(n,scope,miss,stats)` (hole coverage) | holes in a time segment (`datetime="{{ s.dt }}"`) are not counted | count the holes of each segment in the text branch |
| H4 | `S/lens/checks.js` `if (/Not started · /.test(t))` and `/Stopped · /.test(t) ? 'stopped' : /Failed · /.test(t)` | RS1, DA5, DH7, MC7 drop the time from the result word | `/\bNot started\b/`, `/\bStopped\b/`, `/\bFailed\b/`. This form passes before and after, so it lands in T0. |

### 5.2 Assertions that the text and data changes break

| # | File and snippet | Board | Row | Fix |
|---|---|---|---|---|
| H5 | `S/h_edit_due.js` `eq(card.cardTitle, 'Reminder · Mon 7 Dec 10:00', 'title')` | SlashSchedule | SH6 | `eq(card.cardTitle, 'Reminder set')` and `eq(card.cardLines[0].text, 'Reminder · Mon 7 Dec 10:00')` |
| H6 | `S/h_edit_due.js` `f.facts.some((x) => x.text === 'Set by Yumi Sat 5 Dec 16:11')` (check S6, form inside the card `Scheduled by Yumi`) | SlashSchedule | SH7 | `x.text === 'Set by Yumi'` (W2: the card shows its SenderLine) |
| H7 | `S/h_cron.js` `formRow.form.facts.some((f) => f.text === 'Set by Yumi Sat 5 Dec 16:11')` (list row form) | SlashSchedule | SH7 | `'Set by Yumi 16:11'` (no SenderLine for the card in that row) |
| H8 | `S/h_cron.js` `/Pause Acme Mobile · every weekday 19:00 · 0 19 \* \* 1-5/.test(t.cardTitle)` | SlashSchedule | SH6 | test `t.cardLines[0].text`; `t.cardTitle === 'Act scheduled'` |
| H9 | `S/h_cron.js` `t.cardTitle === 'Reminder · at 08:30 on Mon, Wed, Fri · 30 8 * * 1,3,5' && t.cardLines[0].text === 'Next: …'` | SlashSchedule | SH6 | `t.cardTitle === 'Reminder set'`, `cardLines[0]` the old title, `cardLines[1]` the Next line |
| H10 | `S/h_cron.js` `t.cardTitle === 'Status · Acme Mobile · every Friday 17:00 · 0 17 * * 5'` | SlashSchedule | SH6 | `t.cardLines[0].text === …`; `t.cardTitle === 'Status set'` |
| H11 | `S/h_cron.js` `const texts = sc.renderVals().turns.map((x) => x.cardTitle \|\| …)` then `texts.some((x) => x === 'Status · Acme Mobile · every weekday 08:30 · …')` | SlashSchedule | SH6 | map `x.isCard && x.cardLines.length ? x.cardLines[0].text : …` |
| H12 | `S/h_cron.js` `t.cardLines.map((l) => l.text).slice(0, 2).join('\|') === 'Next: Mon 7 Dec 08:30 · …\|UTC pattern 30 1 * * 1,3,5'` | SlashSchedule | SH6 | `.slice(1, 3)` |
| H13 | `S/h_rev.js` `/Nothing ended since your last message at Sat 5 Dec 16:10\. Nothing new needs you\./` | SlashSchedule | SH14 | the card posts after the jump, under the next day: `at Sat 16:10\.` |
| H14 | `S/h_rev.js` (live) `/Passed\n\s+Sun 6 Dec 08:30 · Status/` | SlashSchedule | SH11 | the Today card posts on Mon (anchor Mon): `/Passed\n\s+Sun 08:30 · Status/` |
| H15 | `S/h_page.js` `new RegExp('Set Sat 5 Dec 16:11 in '+ctx)` | SlashSchedule | SH7 | `'Set in '+ctx` |
| H16 | `S/h_scn.js` `(t.hasLate?' · '+t.lateText:'')` and `t.sender + ' · ' + t.senderRest` in the dump | SlashSchedule | SH5, 2.7 | dump `t.senderLine` and the late line from `cardLines` (diagnostic, not a gate) |
| H17 | `S/h_edit_due.js` `eq(rowOf(c, 'r2').receipt.text, 'Changed to Sat 5 Dec 19:00 · 18:01', 'receipt')` | SchedulePage | PG6 | `eq(rowOf(c, 'r2').receipt.head, 'Changed to 19:00')`, `receipt.time === '18:01'` |
| H18 | `S/h_edit_due.js` `r.form.preview[0].text, 'Due Sat 5 Dec 09:00. It waits in Needs you.'` (check M4) | Main | MN16 | `'Due 09:00. It waits in Needs you.'` |
| H19 | `S/h_edit_due.js` `eq(rowOf().receipt, 'Changed to Sat 5 Dec 15:00 · 09:13', 'receipt')` | Main | MN16 | read `head` `'Changed to 15:00'` and `time` `'09:13'` |
| H20 | `S/h_status.js` `r1.text.includes('Set Fri 4 Dec 17:30')` (check N3a) | Main | MN7 | `'Set Fri 17:30'` |
| H21 | `S/h_edit_due.js` `allRows(c).find((r) => /^Sun 6 Dec 09:00 · Reminder/.test(r.text))` | SlashSchedule | SH18 | the list card posts after the clock passes Sun: `/^Sun 09:00 · Reminder/` |
| H22 | `S/h_edit_due.js` `today.text.includes('07:30 · Resume Crash detail screen · Not run · in Needs you')` and the other Today rows (Main Today card) | Main | MN14, Passed ruling | the earlier-day row reads `Fri 08:45 · Reminder · …`; builder G owns the section titles |
| H23 | `S/h_gallery.js` G5 signature `StateFooter: 'From KanthorD state at {{ footer.at }}'` | StateFooter | SF1 | applied: `data-ts="state">{{ footer.at }}</time>` |
| H24 | `S/h_da.js` `sched.sender === 'Yumi' && sched.footer === 'From KanthorD state at 16:09'` | DailyAgents | DA2, DA3 | `sched.senderLine.agent === 'Yumi' && sched.footer.at === '16:09'` |
| H25 | `S/h_more.js` `clickBtn(c, 'Snooze to tomorrow 09:00')` | SlashSchedule | SH24 | `clickBtn(c, 'Snooze to Sun 6 Dec 09:00')` (diagnostic script) |
| H26 | `S/h_sender.js` `/^Yumi · \d\d:\d\d · /.test(hole(n.attrs, 'aria-label', scope) …)` (status group aria) | Main, SlashStatus, DailyDay | SG2 | stays valid by the F6 exception (S3). Breaks if a builder applies F6 to the group aria |
| H27 | `S/h_cron.js` `at.sender === 'Yumi' && /^From KanthorD state at \d\d:\d\d$/.test(at.footer)` | SlashSchedule | 2.7 | `at.senderLine.agent === 'Yumi' && /^\d\d:\d\d$/.test(at.footer.at)` |
| H28 | `S/h_rev.js` `/^From KanthorD state at \d\d:\d\d$/.test(last(c).footer) && last(c).sender==='Yumi'` (S5) | SlashSchedule | 2.7 | as H27 |
| H29 | `S/h_rev.js` `t.senderRest==='16:11'` (S6) | SlashSchedule | 2.7 | `t.senderLine.time==='16:11' && t.senderLine.rest===''` |
| H30 | `S/h_rev.js` `t.senderRest.endsWith('status · Acme Mobile')` (S16) | SlashSchedule | 2.7 | `t.senderLine.rest.endsWith('status · Acme Mobile')` |
| H31 | `S/h_edit_due.js` `eq(next && next.senderRest, '10:12 · scheduled status · Acme Mobile', 'sender rest')` | SlashSchedule | 2.7 | `next.senderLine.time === '10:12'`, `rest === ' · scheduled status · Acme Mobile'` |

Assertions that stay valid (checked): `S/h_sender.js` `footerTimeMisses` and `^From KanthorD state at (?:\w{3} )?(\d\d:\d\d)$` (after H1); `S/h_status.js` titles `… completed since Fri 16:52` and `… since 15:00`; `S/h_edit_due.js` `'Changed to Mon 7 Dec 15:00 · 09:01'` (a data string of the SlashSchedule needs row; it becomes `head` and `time` in the same pass, so B5 adjusts it with H31), `'Next run posted · Mon 7 Dec 09:00'`, `'Due Mon 7 Dec 09:00. …'`, `whenMain 'Mon 7 Dec 11:00'`, `Snooze to 14:00` labels; `S/h_cron.js` and `S/h_tabs.js` run lists `Next: Mon 7 Dec 08:30 · …`, `Fri 1 Jan 2027 09:00`, recurrence readings, `whenSub 'repeats …'`, agent card lines `Reminder · Mon 7 Dec 09:00|…`; `S/h_rev.js` `Paused · 18:00`, `Paused · 18:30` (dump text), `KanthorD was not running at 09:00. It started at 09:40.`; `S/lens/checks.js` `Request from Engineer · swe@1 · Approved · 16:11` (E1, text joined); `S/h_edit_due.js` `clockLabel 'now Sat 5 Dec 18:00 · local zone'` (harness clock).

Receipt data assertions: each assertion that compares a receipt string (`'Done · 09:12'`, `'Changed · 16:11'`, `'Canceled · 16:12'`, `'Approved · 16:12'`) reads `head + ' · ' + time` after the Receipt data change. The builder of each batch changes the read in the same pass. H17 and H19 show the form.

`S/cl/blocks_*.js` are the sources of checks already in `S/h_edit_due.js` and `S/h_status.js`. They are not run. `S/builderb/static.js` has no time assertion. Coverage (`node S/cov.js`): `<time>` adds holes (`dt`). Each builder reports the count change; Aelita records.

Note for builder H: `lens/ts_checks.js` mounts each `sample(kind)` variant of each component by passing the variant name in the `sample` prop. Builder H does not edit `lens/ts_checks.js` now; this row records the behavior for the GT pass.

Ownership: builder H owns H1 to H4 (T0) and every `S/h_edit_due.js` and `S/lens/checks.js` edit, in the order SlashSchedule, SchedulePage, Main. B5 owns H7 to H16, H21, H25, H27 to H30 outside `S/h_edit_due.js`. B3 owns H24. T1 owns H23. B6 owns H20.

---

## 6. Gate

File: `S/lens/ts_checks.js` (separate from `S/lens/checks.js` and the status gate). It mounts every board and every component with `mount` and `dom` of `S/lens/h_nav.js`, in the default state and in each state set that D10 uses. It reads the `segments` of each text node (H1, H2).

### 6.1 Checks

- TS0 Coverage. A text segment fails when it matches one of these patterns and no time segment covers the match:
  - `\b\d{1,2}:\d\d\b`
  - `\b\d+[hms]\b`
  - `\b\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b`
  - `\b(since|to|merged|on) (Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b(?! \d)`
  - Exempt: an ancestor `input`, `textarea`, `code`, `[data-not-ts]`, `[data-harness]`, `[data-bubble="human"]`; a recurrence wording (`every (day|weekday|\w+day) \d\d:\d\d`, `at \d\d:\d\d on `); a cron or UTC pattern.
- TS1 Markup. Each `<time>` has `data-ts` in the 8 types and a non-empty `datetime`. A clock time has `^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?([+-]\d\d:\d\d|Z)$`. A date-only time has `^\d{4}-\d\d-\d\d$` or `^\d{4}-W\d\d$`. A duration has `^PT(\d+H)?(\d+M)?(\d+S)?$`. The visible clock equals the `datetime` clock. A visible weekday equals the `datetime` weekday.
- TS2 Position.
  - `post`: only inside `[data-sender]`. Each `[data-sender]` holds exactly one.
  - `state`: only inside `[data-footer]`. The footer text is exactly `From KanthorD state at <time>`.
  - `act`: inside `[role="status"]` as its last segment, or at the end of a Passed row after its StatusIcon, or at the end of a `data-row="decided"` row after its receipt head, or inside `[data-request-line]` (E1, exempt from the other TS2 rules).
  - `since`: the text directly before it ends with `since `, `Since ` or `since your last message at `.
  - `run`: inside `[data-progress]`, an agent chip or a popover state line, directly after a StatusIcon, `works `, `started `, `last answer ` or `<end word> · `.
  - `obj`: not inside `[data-sender]`, `[data-footer]` or `[role="status"]`. The text before it in the same line is not empty (an event precedes it), except at the start of a time-sorted list row or a digest line.
  - `plan`: not inside `[data-sender]` or `[data-footer]`. Inside `[role="status"]` it is not the last segment (`Snoozed to 14:00 · 09:12`).
  - `day`: inside `[data-divider]`, a page header (`header`), a nav list, a link, a title (E3) or a marker line. A `day` with a clock (marker) is only in a marker line.
  - The review checks the rest of each position (for example "the line that names the object"), because no marker can prove it.
- TS3 Title. No `<time>` of type `post`, `state`, `act`, `run` or `obj` inside `h1` to `h6` or `[data-zone="title"]`. A `plan` time there passes only after ` to ` (E4). A `since` time passes (E2). A `day` time passes when it has no clock (E3).
- TS4 Format. Anchor: the `day` time of the nearest `[data-divider]` above in the same transcript, else the live clock day of the board. `post` and `state` match `^\d\d:\d\d$`. Each other clock time matches the row of 2.3 that its `datetime` and the anchor select.
- TS5 One per type. Inside one `[data-msg]`: at most one `post` and one `state`. Inside one receipt: one `act`. Inside one list row or one message line: at most one time per type, except `plan` (run lists).
- TS6 Duration. A `run` duration matches `^\d+s$|^\d+m \d+s$|^\d+h \d+m \d+s$`.
- TS7 No relative age. A text segment outside the TS0 exemptions fails on `\b\d+ ?(min|minutes?|hours?|h|m|s) ago\b`, `\bjust now\b`, `\bToday \d\d:\d\d\b`, `\btomorrow \d\d:\d\d\b`.

Gate behavior (built in T0, `S/lens/ts_checks.js`):

- Default is report mode. It exits 1 only on a failed probe or a mount error. `--strict` also exits 1 on any check failure or unmet floor. GT switches to strict.
- Transcript scope is the nearest `<main>`. The anchor is the latest `[data-divider]` day in that scope, else `TS_LIVE_DAY` (default `2026-12-05`).
- A date-only `day` time passes in any place. A `day` time with a clock needs `[data-marker]`.
- TS2 `obj` with no text before it passes only in `li`, `tr` or `td`. TS5 counts per merged text node, per `li` or `tr` row, per `[data-msg]` and per receipt.
- Floors stay at the values of 6.2 until the first passing run sets them.

### 6.2 Non-vacuity

1. Probes. The gate builds synthetic trees and runs each check on them. It fails when a check passes its probe.
   - P1 a ResultCard title `Stopped · 16:10` with no `<time>` (TS0).
   - P2 a footer `<time data-ts="state" datetime="">16:10</time>` (TS1).
   - P3 a `post` time inside `[data-zone="title"]` (TS3).
   - P4 a chip `works 1:40` (TS0, TS6).
   - P5 a line `5 min ago` (TS7).
   - P6 a sender line `Yumi · Fri 16:40` under a Sat divider (TS4).
   - P7 a `since` time after `at ` (TS2), and an `act` time outside `[role="status"]` (TS2).
   - P8 a back link `Back to Fri 4 Dec`, then a Sat `[data-divider]`, then a sender line `16:10`: this tree must pass TS4. A tree with the same link and no divider and a board day of Sat must also pass.
   - P9 two `post` times in one `[data-msg]` (TS5).
   - P10 the text `ends 19 Dec` and the text `since Fri` with no `<time>` (TS0).
2. Floors. Fail when fewer than these are checked: 150 `post`, 90 `state`, 60 `act`, 40 `plan`, 20 `since`, 15 `run`, 30 `day`. Set the exact floors from the first passing run and record them in the check.
3. Baseline. Run the gate with `KD_DIR=S/bk-sw/`. No `<time>` exists there, so only TS0 fails, and the other checks see nothing. Record the TS0 failure count in the report of batch GT. The probes prove the other checks.
4. During the batches, the gate runs in report mode. It becomes strict in GT.

---

## 7. Open questions and handoff

- Q1 Older-time format. Aelita wants `Fri 4 Dec 09:12` (weekday kept), because repeat items name weekdays and this form exists in 4 boards and about 30 harness assertions.
  - Option: `4 Dec 09:12` (the brief's example). It is shorter. It changes each `dayOf` and `longOf` and about 30 assertions.
- Q3 Footer equal to the sender time. On every KanthorD card the state footer equals the post time (`S/h_sender.js` `footerTimeMisses` checks it). The card shows the same clock twice. Aelita wants to keep both, because Ulrich ruled the footer text.
  - Option: the footer drops the clock when it equals the post time (`From KanthorD state`). One time less per card. It changes a ruled text.
- Q4 Zone text (missing fact). No ruled fact says if the UI names the zone. Aelita wants no zone text (the `datetime` attribute carries the offset), except the Schedule page header and the ruled UTC pattern line.
  - Option: a zone name in each page header (`UTC+07:00`). Clear for a team across zones, one more fact on each page.

Decided in this revision (no question):

- Q2: `day_start` decides the Today card sections, local midnight decides the row format (Aelita records it on `workbench-service.md`).
- Q5: a human message shows no time when only one human posts in the transcript (PlanResume, the MissionChat digest, Team). When more than one human posts in the transcript, a human line uses the SenderLine form with its time (Invite IN2).

For HANDOFF under Diary (Aelita records it): a day page reads "closed at 23:59", but the Daily day ends at `day_start` plus 24 hours. The day end and the diary summary time do not match `day_start`. Decide which time the day page and the diary show.

Other decisions:

- Eight types, fixed positions (2.2), one format table (2.3).
- Durations read `1m 40s` and `1h 5m 3s`, never `1:40` (F5, S6).
- No relative age (F4).
- A schedule item card puts its planned time in line 1 and its kind word in the title (SH6), as ScheduleCard does.
- The gate lives in its own file, `S/lens/ts_checks.js`.


## Rows added after C4 (Aelita, 2026-12-06)

- CH3 (OBJ): the AgentChip compaction row reads `<n> times · last at <time data-ts="obj">` from `compactText`, `compactTime`, `compactDt`. Boards send the fields in their B2, B3 or K pass.
- CH2 and HC2-HC3 data shapes: see status-icon-proposal.md, "Build contract after C4".

## Rulings from the B2 review (Aelita, 2026-12-06)
- MC11: the planning toggle reads "from Tue 1 Dec". A range puts two day times in one line (W1); the end day shows in the divider below.
- AgentSession: the transcript starts with the day divider "Today · Sat 5 Dec" (F2).
- Ruling (M2 review, Aelita): a due fact may use the label "at" ("not running at 07:30"); its time is PLAN. The start time in the same row stays OBJ.
