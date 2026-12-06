# Status icon proposal (revision 3, 2026-12-06)

Author: Aelita (sub-agent, read only). Source copy: S/bk-sw/ (stable). `S` = the local scratch folder of the UI work. Each element has a short unique snippet. A line number is a hint only, because builders edit the files in parallel.

Companion proposals: S/review/action-align-proposal.md (card zones, batches C1 to C4, B1 to B6, gate G) and S/review/timestamp-proposal.md (time types, `<time>` markup, batch T0 to T2, gate GT). This proposal uses their batch names.

## 0a. Revision 3: times leave StatusIcon (timestamp review B1)

Decision by Aelita: StatusIcon carries the state word and non-time detail only. Every time renders after the import, as its own `<time datetime data-ts>`, from separate data fields `time` and `dt`. The timestamp pass adds these elements. Rows changed: C5, C10, C11 (now C11a and C11b), C12, C14, C15, D4, D5, D17, D21, D28, D31, D32, H2, H4, H15, Z4, sections 3.3 and 3.4.

- ResultCard: no detail. The title is "Stopped".
- AgentChip: "works 1m 40s" stays visible. The import shows the word "works", and the duration renders after it as `<time>`.
- A duration never goes into `detail`.

## 0. Revision 2: changes after the Opus review

Every review item is applied.

- B1: the enum keys are model names where a model state exists. There are 12 node states, 3 schedule item states and 4 schedule results. Discarded has its own glyph. Waiting, Evaluating, External.Success and External.Failed have glyphs. Eight UI-only states have the mark "UI only". Every other UI word has an explicit map row (3.1).
- B2: StatusIcon owns one palette. Every icon, legend swatch and bar uses it. The legend places are StatusBlock, Main (teammate, list only), SlashStatus, DailyDay and EvidenceCard (3.2, C7, D43, C28).
- B3: new row C28 for EvidenceCard. The dot becomes an unlabeled StatusIcon, size 12, mapped from `ev.state`.
- B4: R1 has an order of precedence (1). C5 is NOT. D32 is REQ. D18 is REQ and leaves the Z6 probe list.
- B5, B6: one owner per file per round. Each file gets one combined pass: action alignment, then StatusIcon, then timestamp. The three gates run in that order, with one parity snapshot before and after. Batch 0 runs first and alone. S/h_edit_due.js and S/lens/checks.js have one named owner, builder H, who edits them in sequence. The gate has per-file floors of `[data-status-icon]` per state. Z6 flags a NOT-row text node whose leading token is a status word, with or without pill style. A probe that deletes an icon must fail Z7 (6, 7).
- S1: ready and stopped have different outlines. Compacts has a new mark. A headless 12px grayscale pixel-diff check (Z3b) replaces probe P0.
- S2: SVG works in the runtime (React `createElement`). `focusable` and the CSS fallback are gone.
- S3: each import carries `style="display:inline-flex;vertical-align:middle"`. The parent flex edits are gone.
- S4: `title` sits on the `role="img"` span only.
- S5: legends render labeled StatusIcons with their counts.
- S6: the gallery counts change from 42/8 to 43/9, including G4 at h_gallery.js:210. Harness row H9 covers the D32 lines in h_scn.js:14. Z2 notes the limit of the walker.
- S7: batch C2 splits the StatusBlock rows into `{ text, status }` itself. H8 names h_status.js:381, cl/blocks_status.js:279, h_edit_due.js:375 and cl/blocks_edit2.js:41.
- S8: the word "Cancelled" is gone from the enum.
- S9: the term "stepper" is replaced by "progress row", as in the timestamp proposal.
- S10: the Nodes bar has 7 states (8 in SlashStatus, with Paused).
- S11: Z2 reads the palette object of StatusIcon.
- Verdict O3: PlanDraft marks and ResourcePanel facts stay text. R6 names "resolved" and "stale" with the reason.
- Verdict O4: the word is "Canceled". ScheduleCard fixes its 5 "Cancelled" in its round (C1).
- Timestamp alignment (replaced by revision 3, section 0a): durations use `1m 40s` (timestamp F5). A time that equals the post time drops (timestamp W2).

## 1. Rule as applied

Owner ruling (Ulrich, 2026-12-06): "Prioritize icon with color (need a shared component) to represent status. Status by text like `Completed` or `Blocked` should not use until it's required".

Follow-up ruling (Ulrich, 2026-12-06): the Schedule card (StatusBlock sched) has two sections, "Passed" and "Next". Each Passed row ends with its status: Done, Not run, posted below, due · in Needs you.

Earlier rulings that stay: no muted or secondary text. Action rows align left (action-align proposal). Timestamp rules (timestamp proposal).

Precedence (apply the first rule that matches):

1. Sentence. The word sits inside a sentence. REQ. It stays plain text with no icon.
2. Event with its time. The time directly follows the state word ("Not run · 09:00"), and the element is its own line or heading. REQ.
3. Other required text. REQ when one of these is true:
   - The word labels a count or a chart legend ("Completed 11", stat "Blocked 1").
   - The word is a table cell value or a key-value fact in a details popover.
   - The word is a step label in the progress row of a hand-off card.
   - The word is the heading of a card that records a run end (ResultCard).
   - The word is the "planned" marker of a feature that is not built yet.
4. Label of a named item. Something next to the word already names the item: a title, a row text or a chip name. NOT. The word goes away. StatusIcon shows the state, and the accessible name holds the word. Facts after the word (reason, time, count, place) stay as `detail`. This includes a list row that ends with "Done · 09:02", because the row names the item and the time does not follow a standalone state line.

Rendering rules:

- R4 A REQ word that is its own element (pill, chip, heading, cell, label, legend entry) renders through StatusIcon with `labeled: true`. A REQ word inside a sentence (rule 1) stays plain text.
- R5 A receipt records a human act (Done, Approved, Rejected, Snoozed, Canceled, Attempt 3 opened). It stays text in Receipt or its card, with no icon.
- R7 StatusIcon holds the state word and non-time detail only. Each time renders after the import as its own `<time datetime="…" data-ts="…">` from the fields `time` and `dt` of the same data object (timestamp proposal 2.7). A text between the import and a time (" · started ", " since ") belongs to the parent markup, not to `detail`.
- R6 These are not states, and they stay out of the enum:
  - Roles: admin, guest, teammate.
  - Counts.
  - Kinds of request: Merge, Question, Reminder, Mention, Follow-up, Inbox, Approval, Link update. A kind stays as `detail` after the state icon.
  - Draft diff marks: new, changed, moved, dropped, stale. "stale" marks a draft row whose source changed since the draft. The human reads it as a diff fact during review, so the word stays.
  - Resource change facts: 23 commits, no change, 4 new, resolved. "resolved" is the state of an outside Jira issue as KanthorD read it. It is an external fact, not a KanthorD state, so the word stays.

## 2. Inventory

Verdicts: REQ (rules 1 to 3), NOT (rule 4), DATA (a board builds the data that a component row renders), OUT (R6).

### 2.1 Shared components

| ID | File | Snippet | Status values | Verdict | Reason |
|---|---|---|---|---|---|
| C1 | NeedsRow | `<span style="{{ badgeStyle }}">{{ r.badge }}</span>` | Blocked, Blocked · review limit, Paused · environment × 2, Not run · scheduled act; kinds Merge × 2, Question, Reminder, Approval, Inbox, Mention, Follow-up × 2; done row | NOT | Rule 4: the title names the item. The reason or kind stays as detail. |
| C2 | StatusBlock (node) | `<span style="{{ c.nBadgeStyle }}">{{ c.nBadge }}</span>` | node states; "Blocked · review limit" | NOT | Rule 4: the heading "Node · <name>" names the item. |
| C3 | StatusBlock (node sample) | `nMeta: 'Blocked · attempt 1 · api-repo'` | Blocked | NOT | Duplicate of C2. |
| C4 | StatusBlock (sched) | `<sc-if value="{{ c.isPlanned }}" hint-placeholder-val="{{ false }}"><span style="font-size:11.5px` | planned | REQ | Rule 3: planned marker. |
| C5 | StatusBlock (sched, Passed rows) | `overflow-wrap:anywhere">{{ r.text }}</li>` | Done, Done · 09:02, Not run · in Needs you, posted below, due · in Needs you | NOT | Rule 4: the row names the item. Places stay as detail. The act time "09:02" renders after the import as `<time>` (R7). Next rows show no status. |
| C6 | StatusBlock (past) | `text-decoration:line-through">{{ q.title }}</span>` | "Blocked · Passkey registration API", "Blocked · merge conflict · Crash grouping" (data from DailyDay) | NOT | Rule 4: prefix before a name. |
| C7 | StatusBlock (states) | `<span style="{{ b.dot }}"></span>{{ b.label }} {{ b.count }}`, bar `title="{{ b.label }}"` | 7 states (8 in SlashStatus, with Paused), with counts | REQ | Rule 3: legend with counts. Labeled icons; the bar uses the palette. |
| C8 | ItemCard | `<span style="font-weight:600">{{ it.kind }} · {{ it.title }}</span>` | Blocked (kind); Merge, Link update, Follow-up | NOT | Rule 4. Other kinds stay as detail (R6). |
| C9 | ItemCard | `hint-placeholder-val="{{ true }}"><span>{{ it.meta }}</span></sc-if></div>` | External.Requested; Completed · comment on the node; Passkey screen on web · Executing, attempt 1 | NOT | Rule 4. |
| C10 | ResultCard | `<div style="font-weight:600">{{ r.title }}</div>` | Stopped, Failed, Not started | REQ | Rule 3: heading of a card that records a run end. No detail. The time drops by timestamp W2, so the title reads "Stopped". |
| C11a | AgentChip (trigger) | `<span>{{ c.text }}</span></button>` | suffix "· works 1m 40s" | REQ | Rule 2: the duration directly follows the word. The word "works" stays visible through the labeled import; the duration renders after it as `<time>`. |
| C11b | AgentChip (trigger) | `<span>{{ c.text }}</span></button>` | suffix "· waits for you", "· compacts" | NOT | Rule 4: the chip names the agent, and no time follows. |
| C12 | AgentChip (popover) | `{ k: 'State', v: raw.stateLine` | Works 1m 40s · started 16:08; Waits for you since 16:11; Idle; Idle · last answer 16:20; Compacts its context. | REQ | Rule 3: popover fact. The labeled import shows the word; the times and the text between them render after it (R7). |
| C13 | AgentChip (popover) | `{{ c.popTitle }}</span><span style="font-size:11.5px` | planned | REQ | Rule 3: planned marker. |
| C14 | AgentStrip | `<span style="overflow-wrap:anywhere">{{ m.text }}</span>` | works 40s, works 20s | REQ | Rule 2: the duration directly follows the word, as in C11a. |
| C15 | HandoffCard | `<div style="{{ bar2 }}"></div>{{ h.step2Label }}`, `{{ h.step3Label }}`, `<span>{{ h.steps }}</span>` | Picked up, Works 1s, No result yet, Result · t, Stopped · t, Failed · t, Not started · t; "Sent · Picked up" | REQ | Rule 3: progress row labels. The labeled import shows the word; each time renders after it (R7). |
| C16 | ProgressCard | `<span style="font-size:12.5px">{{ ph.stateText }}</span>` | done, current, to do | NOT | Rule 4: the phase label names the step. |
| C17 | CapacityTable | `<td style="{{ r.cell }}">{{ r.now }}</td>` | Idle, Executing · <node>, Not connected | REQ | Rule 3: table cell. |
| C18 | ApprovalCard (node) | `hint-placeholder-val="{{ true }}"><span>{{ a.meta }}</span></sc-if></div>` | ios-app · Pending | NOT | Rule 4. |
| C19 | ApprovalCard (node) | `'… · Pending, attempt 0'` line | Pending | REQ | Rule 1: sentence. No change. |
| C20 | ChatHeader | `<sc-if value="{{ p.isPill }}"` with part `{ type: 'pill', text: 'planned', tone: 'warn' }` | planned | REQ | Rule 3: planned marker. |
| C21 | ChatHeader | `<span style="color:#9a5b12">(planned)</span>` | planned | REQ | Rule 1: inside a header line. No change. |
| C22 | Receipt, NeedsRow `{{ r.receipt }}`, ApprovalCard, ItemCard, ScheduleCard, StatusBlock `{{ q.receipt }}` | `role="status"` lines | Done, Approved, Rejected, Snoozed, Canceled, Attempt 3 opened | REQ | R5: act record. No change. ScheduleCard changes "Cancelled" to "Canceled" (O4). |
| C23 | StatTile | `{{ stat.label }}` | Blocked + value 1 | REQ | Rule 3: count. No change. |
| C24 | MemberList | `<span style="{{ m.badge }}">{{ m.role }}</span>` | admin, guest, teammate | OUT | R6: role. |
| C25 | PlanDraft `{{ n.mark }}`, ResourcePanel `{{ i.badge }}` | marks and badges | new, changed, moved, dropped, stale; 23 commits, resolved, no change | OUT | R6: diff and change facts. |
| C26 | ApplyCard | `Node 1 is `Available`` notes, retired line `· Pending, attempt 0` | Available, Pending | REQ | Rule 1: sentence. No change. |
| C27 | Components (gallery) | `<span style="{{ c.badgeStyle }}">{{ c.status }}</span>` | built data, planned | REQ | Rule 3: catalog marker. |
| C28 | EvidenceCard | bk-sw: `· {{ ev.state }}</div>`. Current file: `<span role="img" aria-label="{{ stateLabel }}" data-state="{{ ev.state }}" style="{{ stateStyle }}">` with `const states = { Completed: '#1f6f5c', Blocked: '#b7700f' };` | Completed, Blocked | NOT | Rule 4: the title names the evidence. The dot is a legend swatch with its own colors. |

### 2.2 Boards

| ID | File | Snippet | Status values | Verdict | Reason |
|---|---|---|---|---|---|
| D1 | AgentSession | `sender="{{ approvalSender }}" hint-size="100%,24px"></dc-import><span style=` | planned | REQ | Planned marker. |
| D2 | AgentSession | `parts: [{ type: 'pill', text: 'planned', tone: 'warn' }, { type: 'strip', strip }]` | planned | REQ | Feeds C20. |
| D3 | AgentSession | `const word = s.run === 'works'`; `stateLine: s.run === 'works'` | works, waits for you, Idle | DATA | Feeds C11, C12. |
| D4 | AgentSession | `data-entry="result"` then `<div style="font-weight:600">{{ e.text }}</div>` | Stopped · 16:10; Failed · 16:11. The run ended with an error. | REQ | Rule 2: event with its time. |
| D5 | AgentSession | `title: 'Refused · 16:13'` in the `e.isRefused` block | Refused · 16:13 | REQ | Rule 2. |
| D6 | DailyAgents | `Agents · planned</span>` | planned | REQ | Planned marker. |
| D7 | DailyAgents | `<sc-if value="{{ t.planned }}" hint-placeholder-val="{{ true }}"><span style="font-size:11.5px` | planned | REQ | Planned marker. |
| D8 | DailyAgents | `{{ r.badge }}</span><span style="font-weight:600;overflow-wrap:anywhere">{{ r.title }}` | Approval · <agent> | NOT | Rule 4. The kind stays as detail. |
| D9 | DailyAgents | `stateWord(s) {`, `chipText(s) {`, `const stateLine = s.state === 'works'` | works, waits for you, compacts, Idle | DATA | Feeds C11, C12. |
| D10 | DailyAgents | `stopped: { title: 'Stopped · ' + t` (3 kinds) | Stopped, Failed, Not started | DATA | Feeds C10. |
| D11 | DailyAgents | `step3 = 'Stopped · ' + t; tone3 = 'warn';` (3 lines) | Stopped, Failed, Not started | DATA | Feeds C15. |
| D12 | DailyAgents, SlashPlan, SlashSchedule, SlashStatus | `<span style="color:#9a5b12"> · planned</span>` | planned | REQ | Rule 1: inside a menu option text. No change. |
| D13 | DailyHandoff | `<sc-if value="{{ m.isAgent }}" hint-placeholder-val="{{ false }}"><span style="font-size:11.5px` (2 places) | planned | REQ | Planned marker. |
| D14 | DailyHandoff | `text: 'Reviewer · re@1 · works 0:01'`, `stateLine: 'Idle'` | works, Idle | DATA | Feeds C11, C12. |
| D15 | DailyHandoff | `m.status === 'stopped' ? 'Stopped · ' + m.endTime : 'No result yet'` | Result, Stopped, No result yet | DATA | Feeds C15. |
| D16 | DailyHandoff, MissionChat | `'Stopped · ' + m.time + '. Reviewer · re@1 gave no result.`, `agStoppedText:` | Stopped | REQ | Rule 1: sentence. No change. |
| D17 | DailyDay | `<span style="font-weight:600">Discarded · 10:22</span>` | Discarded | REQ | Rule 2: event with its time. |
| D18 | DailyDay | `<strong style="color:#7a470c">Blocked · Add recovery codes</strong>` | Blocked | REQ | Rule 1: the start of the sentence "… · round 3 of 3 failed in attempt 1. Carried to Needs you of Sat 5 Dec." No change. |
| D19 | DailyDay | `title: 'Blocked · Passkey registration API'` (3 rows) | Blocked | DATA | Feeds C6. |
| D20 | DailyDay | `<div>Resume Crash list screen · Not run · 09:00 ·` | Not run, Executing, Paused, Done | REQ | Rule 1: sentence. No change. |
| D21 | MissionChat | `<nav aria-label="Phase of this chat"` with 3 pills `Plan · Tue 1 Dec`, `Applied · Wed 2 Dec · 28 nodes`, `Executing · 11 of 28 completed` | Plan, Applied, Executing | REQ | Rule 3: progress row of the chat phases, with dates and counts. |
| D22 | MissionChat | `<span style="{{ d.kindStyle }}">{{ d.kind }}</span>` | Blocked, Merge, Link update, Follow-up, Approval · Jeremy; done | NOT | Rule 4. The kind stays as detail. |
| D23 | MissionChat | `sender="{{ sn.approval }}"` and `sender="{{ sn.handoff }}"` then `>planned</span>` | planned | REQ | Planned marker. |
| D24 | MissionChat | `agentView('advisor', 'Jeremy' + (a.phase === 'asked' ? ' · waits for you'` | works, waits for you, Idle | DATA | Feeds C11, C12. |
| D25 | MissionChat | `meta: 'External.Requested'`, `meta: 'Completed · comment on the node'`, `meta: 'ios-app · Pending'`, `step3Label: a.phase === 'result'` | see C9, C15, C18 | DATA | Feeds C9, C15, C18. |
| D26 | SchedulePage | `<span style="font-weight:600;font-size:16px">Schedule</span><span style=` | planned | REQ | Planned marker. |
| D27 | SchedulePage | `<sc-if value="{{ r.hasState }}" hint-placeholder-val="{{ true }}"><span style="{{ r.stateStyle }}">` | Set, Open, Not run, Turned off | NOT | Rule 4: the row names the item. |
| D28 | SchedulePage | `<span style="{{ e.stateStyle }}">{{ e.stateLabel }}</span><span>{{ e.resultLine }}</span>` | Done, Canceled, Not run, Posted, Ran | REQ | Rule 2: the result time follows the word. The completed tab has no other record. |
| D29 | SlashPlan | `/plan · planned</span>`; sender `<sc-if value="{{ t.planned }}"` pill | planned | REQ | Planned marker. |
| D30 | SlashPlan, SlashSchedule, SlashStatus | `stateLine: !feature ? 'Idle'`, `stateLine: inDaily ? 'Idle'`, `stateLine: !narrow ? 'Idle'` | Idle | DATA | Feeds C12. |
| D31 | SlashSchedule | `/schedule · planned</span>`; sender planned pill; `{{ t.lateText }}</span>` | planned; late · due 09:00; late · missed N times · last due … | REQ | Planned marker; rule 2 for late (the due time follows). |
| D32 | SlashSchedule | `{ text: 'Not run · ' + tm(occ.due), style: warnStyle }` rendered by `<div style="{{ l.style }}">{{ l.text }}</div>` | Not run · 09:00 | REQ | Rule 2: event with its time, its own card line. |
| D33 | SlashStatus | `nBadge: special ? special.badge : n[2], nBadgeStyle:` | node states, special badges | DATA | Feeds C2. |
| D34 | SlashStatus | `badge: 'Blocked · review limit'` and the other `badge:` rows (rowDefs, node acts) | Blocked ·, Paused ·, Merge × 3, Question · planned, Mention, Follow-up × 2 | DATA | Feeds C1. |
| D35 | Team | `now: 'Not connected'`, `now: 'Idle'`, `now: 'Executing · …'` | Idle, Executing, Not connected | DATA | Feeds C17. |
| D36 | Invite | `Waiting for Hoa (planned).`, `Signed off · 09:31`, header role pills, sender `(planned)` | waiting, signed off, planned | REQ | Sentence, receipt, role label. No change. |
| D37 | Main | `<div style="font-size:13px;font-weight:500">{{ stripState }}</div>` | Idle | REQ | Rule 3: popover fact. |
| D38 | Main | `{{ stripTitle }}</span><span style="font-size:11.5px` | planned | REQ | Planned marker. |
| D39 | Main | `badge: 'Blocked · review limit'` … `badge: 'Not run · scheduled act'` (13 rows) | as D34 plus Reminder, Not run | DATA | Feeds C1. |
| D40 | Diary | `<span style="{{ d.tagStyle }}">{{ d.tag }}</span>` with `tag: 'live'` | live | NOT | Rule 4: "Today · Sat 5 Dec" names the entry. Other tags are counts and stay. |
| D41 | Rail | `{{ c.tag }}</span></sc-if></a>` | count | REQ | Count. No change. |
| D42 | Plan, PlanFresh, PlanResume | ChatHeader `{ type: 'note', … planned: true }`, PlanDraft marks | planned (inline), diff marks | OUT | Inline marker and R6 diff facts. No change. |
| D43 | DailyDay `const colors = { Completed: '#1f6f5c'`, SlashStatus `this.stateDefs = [['Completed', '#1f6f5c']`, Main `const states = [['Completed', '#1f6f5c']` | legend and bar | node states with counts | REQ | Rule 3: legend. Labeled icons and palette colors. Main is a list-only row for its teammate owner. |
| D44 | SlashSchedule, DailyDay, StatusBlock sample | sched row text `'07:30 · Resume Crash detail screen · Not run · in Needs you'` | Not run, due, Done, posted | DATA | Feeds C5. |

Counts: 73 rows. 29 component rows (C11 is now C11a and C11b), 44 board rows. REQ 40, NOT 15, DATA 15, OUT 3. Of the 40 REQ rows, 29 get a labeled StatusIcon and 11 stay text with no change.

## 3. StatusIcon design

### 3.1 Enum (27 keys) and map rows

Kind "model" means the key is the name of a model state. Kind "UI only" means no model state exists. A UI word maps to a key only through a row of the map table. `word` must be one of the words of its key.

| Key | Kind | Model source | Words (first is the default) |
|---|---|---|---|
| Completed | model | node state | Completed, completed, done, Result, Applied, built |
| Executing | model | node state | Executing, current, live |
| Available | model | node state | Available |
| Pending | model | node state | Pending, to do, No result yet |
| Waiting | model | node state (steps ended, waits for its evaluation) | Waiting |
| Evaluating | model | node state | Evaluating |
| Blocked | model | node state | Blocked |
| Paused | model | node state | Paused |
| Discarded | model | node state | Discarded |
| External.Requested | model | node state | External.Requested |
| External.Success | model | node state | External.Success |
| External.Failed | model | node state | External.Failed |
| scheduled | model | schedule item state | Scheduled, Set |
| open | model | schedule item state | Open, due |
| off | model | schedule item state | Turned off, Not connected |
| done | model | schedule result `done`, `posted`, `ran` | Done, Posted, posted, Ran |
| canceled | model | schedule result `canceled` | Canceled |
| not_run | model | schedule result `not_run`, `approval_invalid` | Not run |
| missed | model | schedule result `missed`, occurrence flag `late` | Late, late, missed |
| works | UI only | agent session runs | Works, works, Picked up |
| waits | UI only | agent session waits for a human | Waits for you, waits for you |
| compacts | UI only | agent session compacts its context | Compacts, compacts |
| idle | UI only | agent session or instance with no run | Idle |
| stopped | UI only | a human stopped the session | Stopped |
| failed | UI only | the session ended with an error | Failed |
| notstarted | UI only | the runtime refused to start, or a policy refused a call | Not started, Refused |
| planned | UI only | preview marker | planned |

Explicit map rows for UI words:

| UI word (source) | Key | Reason |
|---|---|---|
| done (ProgressCard phase) | Completed | The phase ended. |
| current (ProgressCard phase) | Executing | The phase runs now. |
| to do (ProgressCard phase) | Pending | The phase waits for the earlier phases. |
| Result (HandoffCard step 3) | Completed | The session ended with a result. |
| No result yet (HandoffCard step 3) | Pending | Nothing ended yet. |
| Picked up (HandoffCard step 2) | works | The receiving agent took the request. |
| Applied (MissionChat phase) | Completed | The apply phase ended. |
| live (Diary today) | Executing | The day is in progress. |
| built (gallery tag) | Completed | The component exists. |
| due, Open (Passed row, SchedulePage) | open | The item fired and waits in Needs you. |
| posted, Posted, Ran (Passed row, SchedulePage) | done | Result codes `posted` and `ran`. |
| late (SlashSchedule) | missed | The occurrence was missed and runs late. |
| Not connected (CapacityTable, UI only) | off | The instance is off for KanthorD. |
| Refused (AgentSession) | notstarted | A policy refused the call, so it did not start. |

Kind to key for Needs you rows and cards: Blocked → Blocked; Paused → Paused; Not run → not_run; Merge → External.Requested; Question, Reminder, Approval, Inbox, Mention, Follow-up, Link update → waits. A done row or a resolved card → Completed. A schedule row in Needs you uses its schedule key.

Agent session words (works, waits, compacts, idle, stopped, failed, notstarted) never map to node keys. "waits for you" is not the node state Waiting.

### 3.2 Palette, glyphs, contrast

StatusIcon owns `palette()`, one hex per key. Every icon, legend swatch and bar reads these values. The eight bar keys use the values from the review:

| Key | Hex | Ratio vs #fff |
|---|---|---|
| Completed | #1f6f5c | 6.02 |
| Executing | #2d5878 | 7.56 |
| Blocked | #b7700f | 3.93 |
| Available | #3f77a3 | 4.80 |
| External.Requested | #2f7f6c | 4.80 |
| Pending | #6b746f | 4.82 |
| Paused | #a0640f | 4.86 |
| Discarded | #6b736e | 4.88 |
| Waiting, Evaluating | #5b3f78 | 8.65 |
| External.Success, done | #1f6f5c | 6.02 |
| External.Failed, failed | #8a2d1f | 8.48 |
| scheduled | #6b746f | 4.82 |
| open, waits, planned | #9a5b12 | 5.41 |
| off, canceled, stopped | #6b736e | 4.88 |
| not_run, missed | #a0640f | 4.86 |
| notstarted | #7a470c | 7.68 |
| works, compacts | #2d5878 | 7.56 |
| idle | #3f77a3 | 4.80 |

Every value is 3.93:1 or more, so every graphic passes WCAG 1.4.11. No value is a muted text tone, because the icon is a graphic. Pending, Discarded, Available, External.Requested and Paused have about the same luminance. In grayscale only their shape tells them apart. Z3b checks this.

viewBox 0 0 16 16. Bases:

- `disc` = `M8 1a7 7 0 1 0 0 14a7 7 0 1 0 0-14z`
- `ring` = `M8 1.75a6.25 6.25 0 1 0 0 12.5a6.25 6.25 0 1 0 0-12.5z`
- `sqo` (square outline) = `M3.5 1.75h9a1.75 1.75 0 0 1 1.75 1.75v9a1.75 1.75 0 0 1-1.75 1.75h-9a1.75 1.75 0 0 1-1.75-1.75v-9A1.75 1.75 0 0 1 3.5 1.75z`
- `sqf` (square filled) = `M3.5 1h9A2.5 2.5 0 0 1 15 3.5v9a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 1 12.5v-9A2.5 2.5 0 0 1 3.5 1z`
- `octf` (octagon filled) = `M5.1 1h5.8L15 5.1v5.8L10.9 15H5.1L1 10.9V5.1z`

Paint: `fill` uses the key color. `stroke` uses the key color, width 1.5 for a base and 2 for a mark. `white` is a #fff stroke, width 2. `whitefill` is a #fff fill.

| Key | Base | Mark | Mark 2 | Silhouette |
|---|---|---|---|---|
| Completed | disc fill | `M4.75 8.25l2.25 2.25 4.25-4.5` white | none | disc + check |
| Executing | ring stroke | `M6 4.5v7l6-3.5z` fill | none | ring + play |
| Available | ring stroke | `M8 4.25a3.75 3.75 0 1 0 0 7.5a3.75 3.75 0 1 0 0-7.5z` fill | none | ring + dot |
| Pending | ring stroke, dash `2 2.1` | none | none | dashed ring |
| Waiting | ring stroke | `M8 3.75a4.25 4.25 0 0 1 0 8.5z` fill | none | ring + filled right half |
| Evaluating | `M7 2.25a4.75 4.75 0 1 0 0 9.5a4.75 4.75 0 1 0 0-9.5z` stroke | `M10.5 10.5l3.5 3.5` stroke | none | magnifier |
| Blocked | octf fill | `M4.5 8h7` white | none | filled octagon + bar |
| Paused | ring stroke | `M6 4.5v7` stroke | `M10 4.5v7` stroke | ring + two bars |
| Discarded | ring stroke | `M5.5 5.5l5 5` stroke | `M10.5 5.5l-5 5` stroke | ring + cross |
| External.Requested | sqo stroke | `M6 10l4-4` stroke | `M7 6h3v3` stroke | square + arrow out |
| External.Success | sqf fill | `M4.75 8.25l2.25 2.25 4.25-4.5` white | none | filled square + check |
| External.Failed | sqf fill | `M5.5 5.5l5 5` white | `M10.5 5.5l-5 5` white | filled square + cross |
| scheduled | ring stroke | `M8 4.75V8l2.25 1.5` stroke | none | ring + clock hands |
| open | `M8 2.5a3.5 3.5 0 0 0-3.5 3.5v3L3 11h10l-1.5-2V6A3.5 3.5 0 0 0 8 2.5z` fill | `M6.75 12.5a1.25 1.25 0 0 0 2.5 0` fill | none | bell |
| off | `M5 3.9a5.25 5.25 0 1 0 6 0` stroke | `M8 1.75v5` stroke | none | power symbol |
| done | ring stroke | `M4.75 8.25l2.25 2.25 4.25-4.5` stroke | none | ring + check |
| canceled | ring stroke | `M3.5 8h9` stroke | none | ring + bar |
| not_run | ring stroke | `M3.6 12.4L12.4 3.6` stroke | none | ring + slash |
| missed | disc fill | `M8 4.5V8l2.5 1.75` white | none | disc + clock hands |
| works | disc fill | `M6 4.5v7l6-3.5z` whitefill | none | disc + play |
| waits | `M3.75 1.5h8.5v1.5l-3.5 5 3.5 5v1.5h-8.5V13l3.5-5-3.5-5z` fill | none | none | hourglass |
| compacts | ring stroke | `M8 3.25v3.25M6.25 4.75L8 6.5l1.75-1.75` stroke | `M8 12.75V9.5M6.25 11.25L8 9.5l1.75 1.75` stroke | ring + two arrows to the center |
| idle | `M9.5 1.9a6.25 6.25 0 1 0 4.6 9.6A5 5 0 0 1 9.5 1.9z` fill | none | none | crescent |
| stopped | octf fill | `M5.5 5.5h5v5h-5z` whitefill | none | filled octagon + white square |
| failed | disc fill | `M5.5 5.5l5 5` white | `M10.5 5.5l-5 5` white | disc + cross |
| notstarted | disc fill | `M4.5 11.5l7-7` white | none | disc + slash |
| planned | `M8 1.25L14.75 8 8 14.75 1.25 8z` stroke, dash `2 1.6` | none | none | dashed diamond |

Color is never the only cue (WCAG 1.4.1). Available (ring + dot) and stopped (filled octagon + white square) have different outlines. Compacts has two arrows that point to the center, which no other key uses.

### 3.3 API

- File: `StatusIcon.dc.html`. Scope shared. No `uid`, because the component holds no id.
- Props (`data-props`):
  - `status` (`editor: null`): `{ state, word, size, labeled, detail, decorative }`.
    - `state`: one of the 27 keys.
    - `word`: optional. It must be one of the words of that key. An unknown word falls back to the default, and Z7 fails.
    - `size`: 12, 16 or 20. The default is 16.
    - `labeled`: true shows the word.
    - `detail`: optional plain text with no time: a reason, a kind, a count or a place (R7). A time or a duration never goes into `detail`.
    - `decorative`: optional. True gives the img span `aria-hidden="true"`, with no role, no aria-label, no title and no word. Only the detail text shows.
  - `sample` (`enum`): `all` plus the 27 keys. The default is `all`. `all` renders a size strip (Completed at 12, 16, 20, unlabeled and labeled), then one cell per key in 2 columns: unlabeled 12, 16, 20 and labeled 16. A single key renders the icon alone.
  - `$preview`: width 640, height 414 (measured).
- Visible text: `labeled` gives `word + ' ' + detail`. Unlabeled gives `detail` only. StatusIcon renders no `<time>` element.
- Accessible name:
  - Unlabeled: the img span has `role="img"`, `aria-label` set to the word, and `title` set to the word. Only the img span has the `title` (S4). The detail stays outside the img span, so a screen reader reads "Blocked review limit".
  - Labeled: the img span has `aria-hidden="true"`, with no role and no title. The visible word is the name.
  - The svg has `aria-hidden="true"`.
- Text style: `font:inherit;color:inherit`. The word and the detail sit in one text node.
- Each import carries `style="display:inline-flex;vertical-align:middle"` on the `dc-import` element (S3). The runtime host keeps the icon inline. No parent needs a flex edit for this.
- The board and component data passes only the status object. It never passes a style string.

### 3.4 Markup sketch

Template (inside `<x-dc>`, after the helmet with the font link and `body{margin:0}`):

```html
<span style="{{ wrapStyle }}"><sc-for list="{{ groups }}" as="g" hint-placeholder-count="1"><span style="{{ g.style }}"><sc-for list="{{ g.icons }}" as="s" hint-placeholder-count="1"><span data-status-icon="{{ s.state }}" style="{{ s.boxStyle }}"><span role="{{ s.role }}" aria-label="{{ s.aria }}" aria-hidden="{{ s.hidden }}" title="{{ s.tip }}" style="display:inline-flex;flex:none"><svg aria-hidden="true" width="{{ s.px }}" height="{{ s.px }}" viewBox="0 0 16 16" style="display:block"><path d="{{ s.base.d }}" fill="{{ s.base.fill }}" stroke="{{ s.base.stroke }}" stroke-width="{{ s.base.width }}" stroke-dasharray="{{ s.base.dash }}" stroke-linecap="round" stroke-linejoin="round"/><path d="{{ s.mark.d }}" fill="{{ s.mark.fill }}" stroke="{{ s.mark.stroke }}" stroke-width="{{ s.mark.width }}" stroke-dasharray="{{ s.mark.dash }}" stroke-linecap="round" stroke-linejoin="round"/><path d="{{ s.mark2.d }}" fill="{{ s.mark2.fill }}" stroke="{{ s.mark2.stroke }}" stroke-width="{{ s.mark2.width }}" stroke-dasharray="{{ s.mark2.dash }}" stroke-linecap="round" stroke-linejoin="round"/></svg></span><sc-if value="{{ s.hasText }}" hint-placeholder-val="{{ false }}"><span style="font:inherit;color:inherit;overflow-wrap:anywhere">{{ s.text }}</span></sc-if></span></sc-for></span></sc-for></span>
```

The svg holds three fixed `<path>` elements and no `sc-for`. The template groups icons in `groups`, so the `all` sample lays out one cell per key. An unused mark has `d=""` and draws nothing.

Script:

```js
class Component extends DCLogic {
  palette() {
    return {
      Completed: '#1f6f5c', Executing: '#2d5878', Available: '#3f77a3', Pending: '#6b746f', Waiting: '#5b3f78', Evaluating: '#5b3f78',
      Blocked: '#b7700f', Paused: '#a0640f', Discarded: '#6b736e', 'External.Requested': '#2f7f6c', 'External.Success': '#1f6f5c', 'External.Failed': '#8a2d1f',
      scheduled: '#6b746f', open: '#9a5b12', off: '#6b736e', done: '#1f6f5c', canceled: '#6b736e', not_run: '#a0640f', missed: '#a0640f',
      works: '#2d5878', waits: '#9a5b12', compacts: '#2d5878', idle: '#3f77a3', stopped: '#6b736e', failed: '#8a2d1f', notstarted: '#7a470c', planned: '#9a5b12'
    };
  }
  table() {
    const disc = 'M8 1a7 7 0 1 0 0 14a7 7 0 1 0 0-14z';
    const ring = 'M8 1.75a6.25 6.25 0 1 0 0 12.5a6.25 6.25 0 1 0 0-12.5z';
    const sqo = 'M3.5 1.75h9a1.75 1.75 0 0 1 1.75 1.75v9a1.75 1.75 0 0 1-1.75 1.75h-9a1.75 1.75 0 0 1-1.75-1.75v-9A1.75 1.75 0 0 1 3.5 1.75z';
    const sqf = 'M3.5 1h9A2.5 2.5 0 0 1 15 3.5v9a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 1 12.5v-9A2.5 2.5 0 0 1 3.5 1z';
    const octf = 'M5.1 1h5.8L15 5.1v5.8L10.9 15H5.1L1 10.9V5.1z';
    const check = 'M4.75 8.25l2.25 2.25 4.25-4.5';
    const play = 'M6 4.5v7l6-3.5z';
    const hands = 'M8 4.75V8l2.25 1.5';
    const s = (d, dash) => ({ d, paint: 'stroke', dash });
    const f = (d) => ({ d, paint: 'fill' });
    const w = (d) => ({ d, paint: 'white' });
    const wf = (d) => ({ d, paint: 'whitefill' });
    return {
      Completed: { words: ['Completed', 'completed', 'done', 'Result', 'Applied', 'built'], base: f(disc), mark: w(check) },
      Executing: { words: ['Executing', 'current', 'live'], base: s(ring), mark: f(play) },
      Available: { words: ['Available'], base: s(ring), mark: f('M8 4.25a3.75 3.75 0 1 0 0 7.5a3.75 3.75 0 1 0 0-7.5z') },
      Pending: { words: ['Pending', 'to do', 'No result yet'], base: s(ring, '2 2.1') },
      Waiting: { words: ['Waiting'], base: s(ring), mark: f('M8 3.75a4.25 4.25 0 0 1 0 8.5z') },
      Evaluating: { words: ['Evaluating'], base: s('M7 2.25a4.75 4.75 0 1 0 0 9.5a4.75 4.75 0 1 0 0-9.5z'), mark: s('M10.5 10.5l3.5 3.5') },
      Blocked: { words: ['Blocked'], base: f(octf), mark: w('M4.5 8h7') },
      Paused: { words: ['Paused'], base: s(ring), mark: s('M6 4.5v7'), mark2: s('M10 4.5v7') },
      Discarded: { words: ['Discarded'], base: s(ring), mark: s('M5.5 5.5l5 5'), mark2: s('M10.5 5.5l-5 5') },
      'External.Requested': { words: ['External.Requested'], base: s(sqo), mark: s('M6 10l4-4'), mark2: s('M7 6h3v3') },
      'External.Success': { words: ['External.Success'], base: f(sqf), mark: w(check) },
      'External.Failed': { words: ['External.Failed'], base: f(sqf), mark: w('M5.5 5.5l5 5'), mark2: w('M10.5 5.5l-5 5') },
      scheduled: { words: ['Scheduled', 'Set'], base: s(ring), mark: s(hands) },
      open: { words: ['Open', 'due'], base: f('M8 2.5a3.5 3.5 0 0 0-3.5 3.5v3L3 11h10l-1.5-2V6A3.5 3.5 0 0 0 8 2.5z'), mark: f('M6.75 12.5a1.25 1.25 0 0 0 2.5 0') },
      off: { words: ['Turned off', 'Not connected'], base: s('M5 3.9a5.25 5.25 0 1 0 6 0'), mark: s('M8 1.75v5') },
      done: { words: ['Done', 'Posted', 'posted', 'Ran'], base: s(ring), mark: s(check) },
      canceled: { words: ['Canceled'], base: s(ring), mark: s('M3.5 8h9') },
      not_run: { words: ['Not run'], base: s(ring), mark: s('M3.6 12.4L12.4 3.6') },
      missed: { words: ['Late', 'late', 'missed'], base: f(disc), mark: w('M8 4.5V8l2.5 1.75') },
      works: { words: ['Works', 'works', 'Picked up'], base: f(disc), mark: wf(play) },
      waits: { words: ['Waits for you', 'waits for you'], base: f('M3.75 1.5h8.5v1.5l-3.5 5 3.5 5v1.5h-8.5V13l3.5-5-3.5-5z') },
      compacts: { words: ['Compacts', 'compacts'], base: s(ring), mark: s('M8 3.25v3.25M6.25 4.75L8 6.5l1.75-1.75'), mark2: s('M8 12.75V9.5M6.25 11.25L8 9.5l1.75 1.75') },
      idle: { words: ['Idle'], base: f('M9.5 1.9a6.25 6.25 0 1 0 4.6 9.6A5 5 0 0 1 9.5 1.9z') },
      stopped: { words: ['Stopped'], base: f(octf), mark: wf('M5.5 5.5h5v5h-5z') },
      failed: { words: ['Failed'], base: f(disc), mark: w('M5.5 5.5l5 5'), mark2: w('M10.5 5.5l-5 5') },
      notstarted: { words: ['Not started', 'Refused'], base: f(disc), mark: w('M4.5 11.5l7-7') },
      planned: { words: ['planned'], base: s('M8 1.25L14.75 8 8 14.75 1.25 8z', '2 1.6') }
    };
  }
  icon(status) {
    const t = this.table()[status.state];
    const color = this.palette()[status.state];
    const word = t.words.includes(status.word) ? status.word : t.words[0];
    const size = [12, 16, 20].includes(Number(status.size)) ? Number(status.size) : 16;
    const decorative = !!status.decorative;
    const labeled = !decorative && !!status.labeled;
    const detail = typeof status.detail === 'string' ? status.detail : '';
    const text = (labeled ? word + (detail ? ' ' + detail : '') : detail);
    const paint = (m, markWidth) => ({
      d: m ? m.d : '',
      fill: m && m.paint === 'fill' ? color : m && m.paint === 'whitefill' ? '#fff' : 'none',
      stroke: !m || m.paint === 'fill' || m.paint === 'whitefill' ? 'none' : m.paint === 'white' ? '#fff' : color,
      width: m && m.paint === 'white' ? '2' : markWidth || '1.5',
      dash: m && m.dash ? m.dash : 'none'
    });
    return {
      state: status.state, px: String(size), base: paint(t.base), mark: paint(t.mark, '2'), mark2: paint(t.mark2, '2'),
      role: labeled || decorative ? null : 'img', aria: labeled || decorative ? null : word, hidden: labeled || decorative ? 'true' : null, tip: labeled || decorative ? null : word,
      hasText: text.length > 0, text,
      boxStyle: 'display:inline-flex;align-items:center;vertical-align:middle;gap:' + (size === 12 ? '4px' : '6px')
    };
  }
  renderVals() {
    const pick = this.props.sample ?? 'all';
    const all = !this.props.status && pick === 'all';
    const cell = 'display:flex;align-items:center;gap:10px';
    const sizes = [12, 16, 20];
    const strip = [{ style: cell + ';grid-column:1/-1', icons: sizes.map((size) => ({ state: 'Completed', size })).concat(sizes.map((size) => ({ state: 'Completed', size, labeled: true }))).map((x) => this.icon(x)) }];
    const keyed = Object.keys(this.table()).map((state) => ({ style: cell, icons: sizes.map((size) => ({ state, size })).concat([{ state, labeled: true }]).map((x) => this.icon(x)) }));
    const one = all ? [] : [{ style: cell, icons: [this.icon(this.props.status ?? { state: pick })] }];
    return {
      groups: all ? strip.concat(keyed) : one,
      wrapStyle: all ? "display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 24px;font-family:'IBM Plex Sans',sans-serif;font-size:13px;line-height:1.55;color:#1d2421" : 'display:inline-flex'
    };
  }
}
```

Each time renders outside the component, after the import (R7).

### 3.5 Gallery entry (Shared components, scope shared)

- `list` row: `['Status icon', 'built data', 'One state as an icon with its own shape and color. The word shows only where the text is required. A screen reader hears the state name.', 'the state of a node, an agent session, a schedule item, a schedule result or an instance', 'none', 'every component that shows a state']`.
- `home`: `'Status icon': ['shared', 'Daily, feature chats, Team, Schedule page, Agent session']`.
- `wired`: `'Status icon': { components: ['StatusIcon'], variant: 'all' }`.
- `slots`: add `'StatusIcon'`. Add the slot `<sc-if value="{{ c.is.StatusIcon }}" hint-placeholder-val="{{ false }}"><div style="min-width:0"><dc-import name="StatusIcon" sample="{{ c.variant }}" hint-size="100%,414px"></dc-import></div></sc-if>`.
- The tag of each entry renders through StatusIcon (C27).

## 4. Replacement plan per file

Notation: `SI{key, word, size, labeled, detail}` is the status object. `+time(field, ts)` means: after the import, the parent renders `<time datetime="{{ x.dt }}" data-ts="ts">{{ x.time }}</time>` from separate fields in the timestamp pass (R7). Import markup: `<dc-import name="StatusIcon" status="{{ x.status }}" style="display:inline-flex;vertical-align:middle" hint-size="16px,16px"></dc-import>`. Use `hint-size="100%,20px"` when the icon is labeled.

Transition rule: each component accepts the new `status` field next to its legacy field, until the last file of that component switches. The cleanup of a component's legacy field runs in the pass of its last caller (section 6). `main` works after each step.

### 4.1 Components

- StatusIcon (new): section 3.
- NeedsRow (C1):
  - Replace `<span style="{{ badgeStyle }}">{{ r.badge }}</span>` with an import of `status`. renderVals sets `status = r.isDone ? SI{Completed} : r.status`, size 16.
  - `r.status = SI{key, detail}`. The detail is the old badge without the state word: `SI{Blocked, detail:'review limit'}`, `SI{Paused, detail:'environment × 2'}`, `SI{not_run, detail:'scheduled act'}`, `SI{External.Requested, detail:'Merge × 2'}`, `SI{waits, detail:'Reminder'}`.
  - For "Question · planned": `SI{waits, detail:'Question'}` plus a labeled `SI{planned, labeled, size:12}` under the flag `r.planned`.
  - Samples: blocked `SI{Blocked}`, reminder `SI{waits, detail:'Reminder'}`, approval `SI{waits, detail:'Approval'}`, inbox `SI{waits, detail:'Inbox'}`.
  - Delete `tone`, `badgeStyle` and `r.badge` in the cleanup.
- StatusBlock:
  - C2: replace `<span style="{{ c.nBadgeStyle }}">{{ c.nBadge }}</span>` with an import of `c.nStatus` = `SI{key, detail: reason}`. The node sample uses `SI{Blocked}`.
  - C3: the sample nMeta becomes `'attempt 1 · api-repo'`.
  - C4: replace the planned pill with `SI{planned, labeled, size:12}`. Keep the `c.isPlanned` flag.
  - C5: StatusBlock splits each Passed row into `{ text, status }` itself (S7). It does not wait for builder G to add a field. `text` ends before the status. The `li` renders `{{ r.text }}`, then the import of `r.status` under `sc-if r.hasStatus`. Mapping:
    - "Done" → `SI{done}`. "Done · 09:02" → `SI{done}` `+time(r.time '09:02', act)`. The row gets the fields `time` and `dt`.
    - "Not run · in Needs you" → `SI{not_run, detail:'in Needs you'}`.
    - "posted below" → `SI{done, 'posted', detail:'below'}`.
    - "due · in Needs you" → `SI{open, 'due', detail:'in Needs you'}`.
    - Next rows have no status.
  - C6: past rows get `q.status` = `SI{Blocked, detail:'merge conflict'}` and `q.title` = the name only. The import goes before the title.
  - C7 (S5): the legend renders `b.status` = `SI{key, labeled, size:12, detail:' ' + count}`, which reads "Completed 11". Delete `b.dot`. The bar and the grid read the palette hex per key. The sample `defs` colors become the palette values.
- ItemCard (C8, C9):
  - Head: import of `it.status`, then `{{ it.title }}`. Per kind: blocked → `SI{Blocked}`; merge → `SI{External.Requested, detail:'Merge'}`; linkupdate → `SI{waits, detail:'Link update'}`; followup → `SI{waits, detail:'Follow-up'}`; resolved → `SI{Completed}`.
  - Meta: `it.meta` stays text. A new optional `it.metaStatus` renders after it: `SI{External.Requested}`, `SI{Completed, detail:'comment on the node'}`, or `SI{Executing, detail:'attempt 1'}` with meta `'Passkey screen on web'`.
  - Drop `{{ it.kind }} ·` in the cleanup.
- ResultCard (C10): `r.status` = `SI{stopped|failed|notstarted, labeled}` replaces `r.title`. No detail. The old "· 16:10" drops (timestamp W2), so the title reads "Stopped". Render the import inside the `font-weight:600` div.
- AgentChip (C11, C12, C13):
  - Trigger: `{{ c.text }}` holds the name only. Then the import of `c.status` under `sc-if c.hasStatus`. C11a: `SI{works, labeled, size:12}` `+time(c.time '1m 40s', run)`, so the chip still reads "works 1m 40s". C11b: `SI{waits, 'waits for you', size:12}` or `SI{compacts, size:12}`, unlabeled.
  - The button gets `aria-label="{{ c.aria }}"`. `c.aria` is the full text in the timestamp aria form, for example "Reviewer · re@1 · works 1m 40s".
  - The identity dot (`dotColor`) stays. It marks the agent, not the state. The amber chip background for waits stays.
  - Popover State row: the value cell renders `r.status` labeled, size 12:
    - `SI{works,'Works'}` `+time(r.time '1m 40s', run)`, then the text " · started " and `+time(r.startTime '16:08', run)`.
    - `SI{waits,'Waits for you'}`, then " since " and `+time(r.time '16:11', since)`.
    - `SI{idle}`
    - `SI{idle,'Idle'}`, then " · last answer " and `+time(r.time '16:20', run)`.
    - `SI{compacts,'Compacts',detail:'its context. The work continues after it.'}`
    - Data fields `stateStatus` plus the time fields, legacy `stateLine`.
  - Popover title planned pill → `SI{planned, labeled, size:12}`.
- AgentStrip (C14): more rows get `m.name` plus `m.status` = `SI{works, labeled, size:12}` `+time(m.time '40s', run)`.
- HandoffCard (C15): the progress row renders `h.step2Status` and `h.step3Status`, labeled, size 12, each followed by its own time. Examples: `SI{works,'Picked up'}`; `SI{works,'Works'}` `+time('1s', run)`; `SI{Pending,'No result yet'}`; `SI{Completed,'Result'}` then " · " and `+time('16:14', run)`; `SI{stopped,'Stopped'}` then " · " and `+time('16:13', run)`; `SI{failed,…}`; `SI{notstarted,'Not started',…}`. The bars stay. "Sent" stays text.
- ProgressCard (C16): replace `{{ ph.stateText }}` with an import of `ph.status` = `SI{Completed,'done'}`, `SI{Executing,'current'}` or `SI{Pending,'to do'}`, unlabeled, size 16. Delete the `text` map.
- CapacityTable (C17): the `now` cell renders `r.nowStatus` labeled, size 12: `SI{idle}`, `SI{Executing, detail:'· Passkey screen on web'}`, `SI{off,'Not connected'}`.
- ApprovalCard (C18): `a.meta` = `'ios-app'` plus a new optional `a.metaStatus` = `SI{Pending}`, unlabeled, size 12. C19 has no change.
- ChatHeader (C20): new part type `status`: `{ type: 'status', status: SI{planned, labeled, size:12} }`. Add `isStatus` and an `sc-if` slot with the import. The session sample uses it. C21 has no change.
- EvidenceCard (C28): replace the dot span (`<span role="img" aria-label="{{ stateLabel }}" data-state="{{ ev.state }}"`) with an import of `stateStatus` = `SI{ev.state, size:12}`, unlabeled. Delete `states`, `fill`, `stateLabel` and `stateStyle`. In the bk-sw shape, `· {{ ev.state }}` becomes the import after the link.
- ScheduleCard (C22): change its 5 "Cancelled" to "Canceled" (O4). No icon.
- Components (C27): replace `<span style="{{ c.badgeStyle }}">{{ c.status }}</span>` with an import of `c.tag` = `SI{Completed,'built',labeled,size:12,detail:'data'}` or `SI{planned,labeled,size:12}`. Delete the `built` and `planned` style strings. Add the gallery entry (3.5).

### 4.2 Boards

- AgentSession:
  - D1: replace the pill after `sender="{{ approvalSender }}"` with `SI{planned,labeled,size:12}`.
  - D2: the part becomes `{ type: 'status', status: SI{planned,labeled,size:12} }`.
  - D3: chip `text: who`, `status` from `s.run`, `aria`, and `stateStatus` from `stateLine`.
  - D4: result entries get `e.status` = `SI{stopped|failed, labeled}`, then " · " and `+time(e.time '16:10', act)`. Failed adds the text ". The run ended with an error." after the time. The div renders all three.
  - D5: refused title → `SI{notstarted,'Refused',labeled}`, then " · " and `+time(e.time '16:13', act)`.
- DailyAgents:
  - D6: `<span>Agents</span>` + `SI{planned,labeled,size:12}`.
  - D7: same on the sender line. The `t.planned` flag stays.
  - D8: needRows `status: SI{waits, detail:'Approval · ' + short}`. Delete `badge`.
  - D9: `chipText` returns the label only. Add `status` and `aria`. `stateStatus` replaces `stateLine`. Delete `stateWord`.
  - D10: resultCard `status` replaces `title`.
  - D11: handoffCard `step3Status` replaces `step3`.
  - D12: no change.
- DailyHandoff:
  - D13: both picker pills → `SI{planned,labeled,size:12}`.
  - D14: chip data as D9.
  - D15: `step3Status`.
  - D16: no change.
- DailyDay:
  - D17: `SI{Discarded,labeled}`, then " · " and `+time('10:22', obj)` in the bold span.
  - D18, D20: no change.
  - D19: past rows `{ status: SI{Blocked, detail}, title: name }`.
  - D43: legend `SI{key, labeled, size:12, detail:' ' + count}`; `colors` values become the palette values (Pending #6b746f).
  - D44 follows C5.
- MissionChat:
  - D21: the nav keeps three items with no pill backgrounds: `SI{Completed, detail:'Plan · Tue 1 Dec'}`, `SI{Completed, detail:'Applied · Wed 2 Dec · 28 nodes'}`, `SI{Executing,labeled,detail:'· 11 of 28 completed · Needs you · N in Passkey sign-in'}`. Each date renders after the import as `<time data-ts="day">` in the timestamp pass; `detail` holds only "Plan", "Applied · 28 nodes" and "· 11 of 28 completed · Needs you · N in Passkey sign-in".
  - D22: `d.status` (kind map in 3.1, Completed when done) replaces `d.kind` and `kindStyle`.
  - D23: both pills → `SI{planned,labeled,size:12}`.
  - D24: chip data as D9.
  - D25: items get `metaStatus`; approval meta `'ios-app'` + `metaStatus SI{Pending}`; `step3Status`.
- SchedulePage:
  - D26: header pill → `SI{planned,labeled,size:12}`.
  - D27: `r.status` = `SI{scheduled}`, `SI{open}`, `SI{not_run}` or `SI{off}`, unlabeled, size 16. Delete `chips`, `stateStyle` and `stateLabel`.
  - D28: `e.status` = `SI{done,'Done'|'Posted'|'Ran'}`, `SI{canceled}`, `SI{not_run}`, or `SI{missed,'missed'}` for result code `missed`, labeled, size 12, no detail. The resultLine renders after the import as `+time(e.time, act)`.
- SlashPlan: D29 header → `<span>/plan</span>` + `SI{planned,labeled,size:12}`; sender pill same. D30: `stateStatus SI{idle,labeled,size:12}`.
- SlashSchedule:
  - D31: header as D29. Sender planned pill → StatusIcon. The late pill → `t.late` = `SI{missed,'late',labeled,size:12}`, then " · due " and `+time(t.time '09:00', plan)`. Delete `hasLate` and `lateText`.
  - D32: card lines get an optional `status`: `{ status: SI{not_run,labeled}, time, dt }`. The line renders the import, then " · " and `+time(l.time '09:00', plan)`, in place of `{{ l.text }}`. Timestamp W3 drops this time when the card line repeats a lead time; the word stays.
  - D30: as SlashPlan.
- SlashStatus: D33 `nStatus` replaces `nBadge` and `nBadgeStyle`. Delete `badgeTones` and `badgeBase`. D34: each row gets `status` and `badge` → `status.detail`. D30 as SlashPlan. D43: `stateDefs` values become the palette values; the legend renders labeled icons.
- Team: D35 rows get `nowStatus`.
- Invite, Plan, PlanFresh, PlanResume, Rail: no change (D36, D41, D42).
- Main (list only, for its teammate owner): D37 → `SI{idle,labeled,size:12}`; D38 → `SI{planned,labeled,size:12}`; D39: 13 rows get `status` (kind map) and `badge` → detail; D43: `states` values become the palette values, labeled legend.
- Diary: D40 → for key `today`, `tag: ''` and `status: SI{Executing,'live',size:12}`. Other tags stay. DiaryEntry has no change.

## 5. Harness impact

Owner of the shared harness files: builder H owns S/h_edit_due.js and S/lens/checks.js for all three proposals. Builder H applies their rows in batch order, one batch at a time. The builder of a batch owns every other harness file that the batch names.

- H1 `lens/checks.js:383` `if (!chip || !text(chip).includes('works'))`. Fix (builder H): assert that `chip.attrs['aria-label']` includes "works" and that the chip holds `[data-status-icon="works"]`. Batch B2.
- H2 `lens/checks.js:212-220` (`/Not started · /`, `/Stopped · /`, `/Failed · /`). The Result card title is the labeled import with no detail and no time: "Stopped", "Failed", "Not started". The regexes need " · " and no longer match. Fix (builder H, with the timestamp row of the same batch): read `[data-status-icon]` inside the Result card and branch on the key (`notstarted`, `stopped`, `failed`). Batch C3.
- H3 `lens/checks.js:338` `/Completed/.test(t)` on AgentSession. The check reads text only, and AgentSession shows no labeled Completed icon. No change.
- H4 `lens/checks.js:390` `/^Idle · last answer /` on a node with text kids only. The value cell now holds the import, the text " · last answer " and a `<time>`. Fix (builder H): match the cell text with the timestamp T0 text helper, plus `[data-status-icon="idle"]` in the cell. Batch C4.
- H5 `h_edit_due.js:342` and `cl/blocks_edit2.js:11` `x.badge === 'Not run · scheduled act'`. Fix: `x.status.state === 'not_run' && x.status.detail === 'scheduled act'`, and the reminder count reads `x.status.detail === 'Reminder'`. h_edit_due.js: builder H. cl/blocks_edit2.js: the B6 builder. Batch B6.
- H6 `h_da.js:12` `v.needRows[0].badge === 'Approval · …'`. Fix: read `v.needRows[0].status.detail` and assert `status.state === 'waits'`. Batch B3.
- H7 `h_tabs.js:46` and `h_edit_due.js:280` `e.stateLabel`. Fix: `e.status.word`, with the expected list 'Canceled,Done,Done,Done,Done,Posted,Canceled'. h_edit_due.js: builder H. Batch B5.
- H8 Schedule row text at `h_status.js:381`, `cl/blocks_status.js:279`, `h_edit_due.js:375`, `cl/blocks_edit2.js:41` (for example `'07:30 · Resume Crash detail screen · Not run · in Needs you'`). Fix: assert `r.text` plus `r.status.state` and `r.status.detail`. In rendered text, the status word is in the `aria-label`. h_edit_due.js: builder H. Batch C2.
- H9 `h_scn.js:14` prints `l.text` of the card lines, and `h_scn.js:11` prints `t.hasLate`/`t.lateText`. Debug prints, not assertions. Change them to print `l.status` (word and detail) and `t.late`. Batch B5.
- H10 `h_rev.js:24` `!t.planned`. The `planned` flag stays. No change.
- H11 `h_ui.js:2` menu `m.planned`. D12 has no change. No change.
- H12 `h_cron.js:107,117`, `h_da.js:17`, `h_tabs.js:72` read receipts ("Canceled · 16:12"). R5 keeps receipts. No change.
- H13 `h_gallery.js` (batch 0):
  - G1a at :171: 42 → 43.
  - G4 at :210: `probe.articles.length === 42 && r.articles.length === 42` → 43.
  - `PER_SCOPE.shared` at :161: 8 → 9.
  - `EXPECT['Status icon'] = ['StatusIcon']`.
  - `SIGNATURES.StatusIcon = 'data-status-icon="{{ s.state }}"'`, so G5 finds it only in StatusIcon.dc.html.
  - G6 and G6b scan the new file. It holds no muted tone.
- H14 `h_core.js` `LIBRARY`: add `'StatusIcon'` (batch 0). Without it, every import expands to null.
- H15 `cl/static_changed.js` `files`: add `'StatusIcon'` (batch 0). `<path …/>` self-closes, and `svg` pairs. StatusIcon holds no `<time>`.
- H16 `builderb/harness.js` reads every `*.dc.html` of the project, so it renders StatusIcon with sample `all`. No change.
- H17 parity: one snapshot before and one after each combined pass. List the intended text diffs per file: state words leave the visible text, and `aria-label` keeps them in the snapshot attributes.
- H18 `cov.js`: counts move. Builders never record. Aelita records each drop with its cause.
- No change: `h_gram.js:22,24`, `h_status.js:264` (sentences), `lens/h_nav.js`, `fixtures/nest_test.js`.

## 6. Batches

One owner per file per round. Each file gets one combined pass: the action-alignment rows, then the StatusIcon rows, then the timestamp rows. Then the action-align gate G (report mode during the batches), then status_gate.js, then the timestamp gate GT. One parity snapshot before the pass and one after it.

Busy marks follow the action-align proposal: AgentChip and HandoffCard (builder A); SlashStatus, SlashSchedule, SchedulePage (builder E); StatusBlock sched (builder G). Main, Rail and Diary wait for an owner.

| Order | Batch | Files | StatusIcon rows | Notes |
|---|---|---|---|---|
| 1 | 0 (alone) | StatusIcon.dc.html (new), Components.dc.html, h_core.js, cl/static_changed.js, h_gallery.js, status_gate.js (new) | section 3, C27, H13 to H15 | Runs first and alone. Aelita adds the canvas.json entry (column 3240, below ItemCard, w 640) and records the baseline. |
| 2 | C1 | ApprovalCard, ApplyCard, ItemCard, ScheduleCard, ScheduleEditForm | C8, C9, C18, C22 (Canceled) | ApplyCard and ScheduleEditForm have no StatusIcon row. |
| 2 | C2 | NeedsRow, StatusBlock, ResumeBrief, AgentStrip, ResourcePanel | C1, C2 to C7, C14 | StatusBlock starts after builder G lands the Passed/Next card. H8. |
| 2 | C3 | ExternalThread, ProgressCard, PageLink, ResourceRequest, ResultCard, EvidenceCard, CapacityTable, ChatHeader | C10, C16, C17, C20, C28 | EvidenceCard, CapacityTable and ChatHeader join C3. H2. |
| 3 | C4 | AgentChip, HandoffCard | C11 to C13, C15 | After builder A. H4. |
| 4 | B1 | Plan, PlanResume, PlanFresh, Team | D35 | Plan boards have no StatusIcon row. |
| 4 | B2 | MissionChat, AgentSession | D1 to D5, D21 to D25 | H1. |
| 4 | B3 | DailyAgents, DailyHandoff, SlashPlan | D6 to D15, D29, D30 | H6. |
| 4 | B4 | SlashStatus | D30, D33, D34, D43 | After builder E. |
| 4 | B5 | SlashSchedule, SchedulePage | D26 to D28, D30 to D32 | After builder E. H7, H9. |
| 4 | T2 | DailyDay, Invite | D17, D19, D43 | Invite has no StatusIcon row. |
| 5 | B6 | Main, Rail, Diary | D37 to D40, D43 | After the owner is confirmed. Main is list only for its teammate. H5. |

Batches with the same order number have disjoint files and can run in parallel. The cleanup of a component's legacy field runs in the pass of the last board that feeds it (for example NeedsRow `badge` in B6, after Main). status_gate.js Z6 becomes strict for each file when its pass lands.

## 7. Gate

New script: S/status_gate.js. It prints `[status gate] checks=N passes=N` for `cov.js measure()` and ends with `passes N fails M`. Aelita adds it to `COMMANDS`.

Walker limit: the h_core walker resolves bindings and imports. It computes no CSS and draws no pixels. So Z2 reads the palette and the glyph table from the component object (`new C({}).palette()`, `.table()`), and Z3b does the visual check.

- Z1 enum: the `sample` options of StatusIcon, minus `all`, equal the gate list of 27 keys. The keys of `table()` and `palette()` equal the same list.
- Z2 per key (S11): `palette()[key]` is a hex with contrast 3:1 or more against #fff, computed by the gate. Render `sample=<key>` through h_core. Expect one `svg` and a non-empty base `d`. Expect the img span with `role="img"`, `aria-label` equal to the default word, and `title` equal to the word. Expect no `title` on any other element. Every non-#fff `fill` or `stroke` equals `palette()[key]`.
- Z3 shapes: the signature `base.d|base.dash|base.paint|mark.d|mark.paint|mark2.d` is unique over the 27 keys.
- Z3b pixels (S1): for each key, write the svg from `table()` at 12×12 px. Convert it with `rsvg-convert -w 12 -h 12` and `magick … -colorspace Gray`. For each pair, `magick compare -metric RMSE` gives a normalized value of 0.10 or more. The check lists each pair that is too close.
- Z4 labeled: render `status={state, labeled:true, detail:'x'}`. Expect `aria-hidden="true"` on the img span, no `role`, no `title`, and the text "Word x". Z4b: no `<time>` element exists inside any `[data-status-icon]` in any rendered board or sample, and no `detail` in the walk matches a clock (`\b\d{1,2}:\d{2}\b`) or a duration (`\b\d+[hms]\b`). Probe P9: a copy of a board with a detail `'· 16:10'` fails Z4b.
- Z5 words: for each word in the WORDS map of 3.1, `status={state, word}` gives `aria-label` = word. No word belongs to two keys.
- Z6 no status text outside StatusIcon:
  - Mount every board (plain scenario, builderb scenarios, lens stateSets) and each component sample with lens/h_nav.js.
  - Skip each element inside `[data-status-icon]`, each `role="status"` element, and each text that a REQ row with no change names (sentences, receipts, counts, D12, D18, D20).
  - In a NOT row place (C1, C2, C3, C5, C6, C8, C9, C11b, C16, C18, C28, D8, D22, D27, D40), flag a text node whose leading token is a status word of 3.1, with or without pill style.
  - Anywhere, flag an element whose own text is a status word (alone, or followed by ` ·` or a digit) and whose style has `border-radius` and a background other than #fff or transparent.
  - Flag an AgentChip trigger (`[data-popup] button[aria-expanded]`) whose text outside `[data-status-icon]` matches `· (works|waits for you|compacts)\b`. The word "works" is valid only inside the labeled import (C11a, C14).
  - Transition: a `DONE` list names the files whose pass landed. Z6 fails only for files on that list, and it prints the count for the others.
- Z7 data and floors:
  - Every StatusIcon import in the walk has `state` in the enum and `word`, when given, in WORDS[state].
  - Per-file floors: status-floors.json holds, for each file on the `DONE` list, the minimum count of `[data-status-icon="<key>"]` per key in its plain render. Aelita records the floor when the pass of the file lands. A count below its floor fails.
- Z8 one palette: the bar and legend colors of StatusBlock (`defs`), SlashStatus (`stateDefs`), DailyDay (`colors`), Main (`states`) and EvidenceCard equal `palette()` for the same key. The check reads them from each `renderVals` output.
- Probes (non-vacuous). A probe that does not fail ends the gate with a non-zero exit.
  - P1: the Z6 detector flags the fixture `<span style="font-size:11.5px;border-radius:10px;padding:1px 8px;background:#f6ead9;color:#7a470c">Blocked</span>`, and it flags a plain `<span>Blocked</span>` in a NeedsRow badge place.
  - P2: Z6 on S/bk-sw/ (`KD_DIR`) finds 10 or more hits, at least NeedsRow "Blocked", StatusBlock node "Blocked", and the SchedulePage chips.
  - P3: a labeled `SI{stopped, labeled}` is not flagged.
  - P4: a copy of StatusIcon with one `words` list emptied fails Z2.
  - P5: a copy with two equal glyphs fails Z3. A copy where one glyph differs from another only by a 0.25-unit shift fails Z3b.
  - P6: a copy with a 28th sample option and no table entry fails Z1.
  - P7: a copy of a DONE file with one StatusIcon import deleted fails Z7.
  - P8: a copy of SlashStatus with one `stateDefs` color changed fails Z8.

## 8. Open questions

- O1 Main, Rail and Diary need an owner for batch B6. Main stays list only until then.
- O2 The Nodes bar uses #6b746f for Pending. The old #d3d8d3 had less than 3:1. The bar keeps the same hue family, but it looks darker. Ulrich confirms the look at the first B4 parity.
- O3 Aelita records both rulings, the review verdicts and this design on their owning page in docs/brainstorm/ (the UI preview HANDOFF), as the Sync brainstorm rule requires.

## Build contract after C4 (recorded by Aelita, 2026-12-06)

- AgentChip (C11a, C12): `text` holds the name only. `status`, `time`, `dt` and `aria` give the trigger. The popover State row takes `stateStatus` plus `stateParts: [{ text, time, dt, ts }]`, where `text` is the lead-in before the time (" since ", " · started ", " · last answer "). The compaction row takes `compactText`, `compactTime`, `compactDt` (timestamp row CH3, OBJ).
- HandoffCard (C15): step rows take `step2Status`/`step3Status` (StatusIcon data, labeled, size 12) with `step2Time`/`step2Dt`/`step2Sep` and `step3Time`/`step3Dt`/`step3Sep`. The received header takes `stepsLead` plus `stepsStatus`.
- Words added (rev 4): "Worked" under Completed (step 2, the run ended); "Waiting for the chat" under Pending (step 2, before pickup). A step 2 that never started maps to Pending.
- Each StatusIcon import inside a text span sits in `<span style="display:inline-flex;vertical-align:middle">`. The runtime renders the import host as a block, so a bare import breaks the line. lens/icon_inline.js checks it.

## Rulings from the B2 review (Aelita, 2026-12-06)
- For MissionChat, timestamp row MC7 replaces D16: a StatusIcon `Stopped`, then the text "Reviewer · re@1 ended.".
- A chip trigger uses the lower-case word with the duration (C11a) or `waits` with no label (C11b). Capitalized labeled words show only in the popover state row.
- A NOT place (ItemCard meta, C9) never takes `labeled`; an enum key is never display text.
