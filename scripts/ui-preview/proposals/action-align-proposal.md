# Action alignment, CTA placement and link CTAs: proposal, revision 2

Revision 2 (2026-12-06) applies the Opus review (B2 to B11, S1 to S13) and the Aelita decisions on Q1, Q2 and B10. The change list is in section 8.

Sources. `S` = the local scratch folder of the UI work.

- Most rows: the stable copy `S/bk-sw/`.
- The Schedule card rows (SB1, SH3 to SH9, DailyDay, SlashStatus): the live files `S/kd-ui/project/`, read 2026-12-06.

Each location names the element by a unique snippet. A line number is a hint only, because builders edit the files in parallel.

Owner rulings (Ulrich, 2026-12-06):

- R-ALIGN (verbatim): "every actions should be align from the left, especially buttons. The most impactful action will be righ-most. For example in delete case, the delete button will be placed in the right. Or in the approve case the approve button will be in the right"
- R-PLACE (verbatim): "Who did the refactor of CTA need to think about why some card has button inside the card body, some has them in footer. It's not consistent and confuse so that it needs to fix it too".
- R-LINK: the main CTA of a card is never a text link. It is a button control in the action row of the card. A text link in a card is only for a reference to another object or an outside system. Example from Ulrich: the main CTA "Open finding" of the Evidence card is a button.
- R-SCHED: the Schedule card has two sections, Passed and Next. It is live now in StatusBlock, SlashSchedule, DailyDay and SlashStatus. It follows P1 and L2.

---

## 1. The rules

### 1.1 Alignment

1. Every action row starts at the left edge of its container.
2. An action row uses `justify-content` `flex-start`, or no `justify-content`.
3. Remove each push that moves acts to the right: `justify-content:space-between|flex-end|end|center|space-around|space-evenly`, `margin-left:auto`, `float:right`, `text-align:right`, `flex-direction:row-reverse`.
4. A list row that holds text and acts uses `display:flex;flex-direction:column;align-items:flex-start`. The text comes first. The act group is the next line. No text span grows (`flex:1`, `flex-grow:1`, `flex:1 1 320px`).
5. Change the order in the DOM and in the data arrays. Do not use CSS `order` or `row-reverse`. Keyboard order and screen reader order then match the visual order.

Exceptions to 1.1 (the gate skips them, section 6):

- The composer (`data-acts="composer"`). Send sits directly after the input, and the input grows. The row starts at the left. Send is the commit act, so it is the right-most act. No push exists in any composer today.
- Page headers (`data-acts="header"`), see 3.1.
- Timeline controls (`data-acts="timeline"`), see 3.1.

### 1.2 Order: the impact ranking

Put the acts of one row from rank 1 (left) to rank 5 (right).

Precedence (apply in this order):

1. The next step that the row asks for is rank 4, even if it only shows something (example: `Preview the import`).
2. Rank 5 is an act that ends or removes something and cannot be undone.
3. A decline that writes a receipt or a message is rank 3 (example: `Reject`, `Keep the draft`, `Not now` in PlanFresh, `Do not schedule`).
4. Rank 1 closes or defers and records nothing.
5. All other acts that only open or show are rank 2.

| Rank | Name | Test | Labels in the boards |
|---|---|---|---|
| 1 | Dismiss | It closes or defers. It records nothing. | Cancel (bare label only), Close, Skip for now, Stop editing |
| 2 | Look | It opens or shows. It changes no state. It is not the next step of the row. | Open …, Go to the approval, Show all, Edit (opens a form), Edit the draft, Edit the request, Edit in …, Export plan files, Reply in the thread (planned), Check now, Open the project page (planned), Fix the plan in …, Split in … |
| 3 | Side act | It makes a reversible change, or a decline that writes a receipt or a message. | Snooze …, Reject, Keep the draft, Keep ip_address, Ask for changes, Send summary to Daily, Turn off, Turn on, Pin as page, Not now (PlanFresh), Add web-app only, Do not schedule, Do not retire, Cancel the invite (exact label: a decline; it wins over the prefix `Cancel the <word>`) |
| 4 | Commit | It moves the item forward. It is the next step that the row asks for. | Approve, Apply, Done, Save, Send, Schedule, Confirm, Unblock with this change, Update node for the next attempt, Preview the import, Add both, Binding added, attach it, Start fresh, Start a fresh context, Sign off as Hoa, Contribute my machine, Review, Copy command, Resume …, Run now, Restart from main, Continue on the node branch, Drop ip_address, Start attempt 2, Try again |
| 5 | Final | It ends or removes. It cannot be undone. | Discard, Delete, Retire and apply, Override as success, Stop, ■ (stop), Stop Yumi, Cancel the reminder, Cancel the <word>, Cancel this run, Confirm discard, Confirm override, Update, then restart (…) |

Label lookup: match the exact label first. If no exact label matches, use the longest matching prefix. Example: `Snooze to 14:00` matches the prefix `Snooze`.

Tie rule: inside one rank, the act with the larger effect goes right. If the effects are equal, keep the current order.

- `Continue on the node branch` (keeps the branch) goes before `Restart from main` (drops the branch).
- `Not now` and `Add web-app only` (rank 3) go before `Add both` (rank 4). `Not now` has the smaller effect, so it goes first.
- `Override as success` goes before `Discard`. Both are final. Discard removes the work.

### 1.3 The label Cancel (B10)

A bare `Cancel` is always rank 1. It closes a confirm or a form and records nothing.

Rename each `Cancel` that does more. Use the verb of its aria text.

| File | Snippet | Handler | New label | Rank |
|---|---|---|---|---|
| ScheduleCard | sample `{ isPlain: true, isToggle: false, id: '', aria: 'Cancel', … label: 'Cancel' }` | `cancelled: true` | Cancel the reminder (aria the same) | 5 |
| DailyAgents | `sBtn('Cancel', () => this.cancelSched(x.id))` | `cancelSched` | Cancel the reminder | 5 |
| SchedulePage | `btn('Cancel', () => this.cancelItem(i.id), 'Cancel the ' + word)` and the two other `cancelItem` buttons | `cancelItem` | `'Cancel the ' + word` | 5 |
| SlashSchedule | `itemButtons` `out.push(btn('Cancel', () => this.cancelItem(item.id, place)` | `cancelItem` | `'Cancel the ' + word` | 5 |
| SlashSchedule | `agentButtons` `btn('Cancel', () => this.cancelItem(item.id, place), 'Cancel the reminder for '` | `cancelItem` | Cancel the reminder | 5 |
| SlashSchedule | `occButtons` two `btn('Cancel', () => this.occCancel(occ.id, place)` | `occCancel` | Cancel this run | 5 |
| Main | item `sm1` `act('Cancel', 'Canceled')` | cancels the scheduled act | Cancel this run | 5 |
| SchedulePage | `btn('Cancel', () => this.declineOn(i.id), 'Do not schedule: ' + word)` | writes `Not scheduled` | Do not schedule | 3 |
| SlashSchedule | `btn('Cancel', () => this.declineConfirm(t.id), 'Cancel: ' + first)` | writes `Not scheduled` | Do not schedule | 3 |
| MissionChat | retire `{ label: 'Cancel', primary: false, fn: () => this.decide8('canceled') }` | writes `Canceled · <time>` | Do not retire | 3 |
| ApplyCard | sample `withdraw.buttons` `{ label: 'Cancel', primary: false` | sample of the retire stage | Do not retire | 3 |

These keep the bare label `Cancel` (rank 1): AgentChip `c.onNo`, Main `stripNo`, StatusBlock `c.nConfirmNo`, NeedsRow `r.confirmNo`, ItemCard `it.cancelConfirm`, MissionChat `d.cancelConfirm`.

### 1.4 Primary style (B7)

1. The primary (filled) style stays on the same act as today. The reorder changes the position, not the emphasis.
2. Replace each index rule `k === 0 ? primary : second` with an explicit `primary` flag.
3. Set the flag at the call site, on the act that is first in the array today. Never set it on the shared `override` or `discard` constants.
4. The index rules are at: Main `acts: x.acts.map((a, k) =>` (bk-sw line 625), MissionChat `acts: x.acts.map((a, k) => ({ label: a[0], primary: k === 0` (236), NeedsRow `acts: d.acts.map((a, k) =>` (89), SlashStatus `nActs: acts.map((a, k) =>` (821) and `acts: x.acts.map((a, k) =>` (865).
5. MissionChat uses tuples. Give the first act of each tuple array a fifth element `{ primary: true }`. Read it as `primary: !!(a[4] && a[4].primary)`.
6. ItemCard already reads `a.primary`. It needs no flag edit.

### 1.5 CTA placement (R-PLACE)

Rule P1: the acts of a card sit in one action row. The action row is the last block inside the card body. It uses the body padding. It has no tinted background and no `border-top`. There is no separate footer bar. A card has at most one action row in each state.

Why: most cards in a chat stream are one padded body (Apply, Invite, Item, Result, External thread). A tinted footer bar adds a second band to every card in the stream. With P1, a receipt takes the place of the action row after a decision, at the same position.

Order inside a card, top to bottom:

1. Header strip, if the card has one (title and meta).
2. Content blocks (for the Schedule card: the Passed section, then the Next section).
3. Reference link line, if any (rule L2).
4. Action row.
5. Receipt, confirm group or preview control, when present. Each one replaces the action row or follows it directly.

Order inside a chat message, top to bottom:

1. Sender line.
2. Text.
3. Cards. Each card ends with its own action row.
4. The state footer `From KanthorD state at <time>`, directly under the card that it stamps. It sits outside the card. It is not an action row.
5. A message act row, if any (exception X3).

Card classes:

- Decision card: it asks for a decision on its own object, or it offers its next step. Approval, Apply, Item, ResourceRequest, Schedule item, Schedule card, Invite, Result, Progress, PageLink, External thread, schedule turn cards, status line cards. Its acts sit inside the card (P1).
- Content card: it shows content and asks nothing. PlanDraft, SessionSummary, DaySummary, CapacityTable, MemberList. It has no action row. The acts of the message sit in a message act row (X3).

Placement exceptions (narrow):

- X1 List row: an act group inside one row of a list (Needs you rows, ResumeBrief change rows, StatusBlock rows, SlashSchedule list rows, AgentStrip "More agents" rows, MissionChat side list). The acts sit in the row, under the row text (1.1 rule 4). Alignment and order rules apply. Rule L2 does not apply inside an X1 row.
- X2 Popover footer: the footer of an anchored popover (AgentChip popover, Main agent strip popover). It keeps its band. Alignment and order rules apply.
- X3 Message act row: the acts of an agent message that hold no decision card, or only content cards. Plan "Preview the import" row, PlanResume "next step" row, Team "Contribute my machine" row, PlanFresh draft and question rows, and "Send summary to Daily" in PlanFresh and PlanResume. The row is the last block of the message, left aligned.
- X4 Inline link in a sentence: a link inside running text that names another object ("Open Main", "Show", "from <chat>"). It is not an action row.
- X5 Panel header act: a Close button in the header of a panel (Needs you panels). It stays in the header, directly after the title (left aligned, not pushed right).
- X6 Form submit row: the submit row of a form (ScheduleEditForm). It is the last block of the form.

### 1.6 Links in cards (R-LINK, Q1 decided)

Rule L1, main or reference:

- Main CTA: the next step on the card's own object. Examples: decide it, open its session, read its finding, open its page, open its trace.
- Reference link: a link to another object or to an outside system. Examples: another page, GitHub, Slack, another item, a source chat. The card still works without it.

Rule L2:

- A main CTA that opens a page is an `<a href>` with a button frame (`min-height`, `padding`, `border`, `border-radius`) in the action row. It keeps `href`, `data-nav` and `data-board`, so the canvas navigation and the lens checks D10 to D15 keep working.
- A main CTA that changes state is a `<button type="button">`.
- A reference link stays a text link. Style: the body font size of the card, color `#1f6f5c`, `text-decoration:underline`, no frame. It sits in a reference link line (`data-links="ref"`) above the action row.
- One act: when a card has one act, that act is the main CTA. It is framed in the action row. A link keeps its `<a>` element with the button frame.
- The reference link line exists only when the action row holds a framed act.
- An act that changes state is never `<a href="#">`. It is a `<button type="button">` with a text style. This applies to: Team "Pin as page", Rail "New block", NeedsRow reason "Edit", StatusBlock reason "Edit".

---

## 2. Inventory and decision table

Columns:

- Place: where the act group sits today. Values: body, body end, footer bar, header, inline, row, popover, message, composer, form, menu, harness.
- Align: the push today.
- Order now and order new: the labels.
- Main: the most impactful act (rank 5, else rank 4).
- M: the marker to add (section 6.1). `auto` = auto-exempt, no marker. `n/a` = not an act group.
- Change: every edit for the builder in one pass.

Change types: A = alignment, O = order, P = placement, L = link, S = primary flag, M = marker, N = rename (1.3), X = other fix. `M only` = the row conforms and needs only its marker. `none` = not an act group.

### 2.1 Components

#### ApprovalCard.dc.html (combined pass K1)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| AC1 | `padding:12px 16px;background:#fbfcfb;border-top:1px solid #eef1ee;display:flex;flex-wrap:wrap;gap:8px` with `hint-placeholder-count="3"` (agent variant) | footer bar | left | sample: Approve, Reject | Reject, Approve | Approve | card | O, P, M. Move the row into the body div `padding:12px 16px;display:flex;flex-direction:column;gap:6px` as its last child. Drop the background and `border-top`. Move the `a.hasReceipt` receipt after `a.notes`, so that the receipt sits where the row was. Swap both sample arrays `[{ label: 'Approve' … }, { label: 'Reject' … }]`. |
| AC2 | `padding:10px 16px;border-top:1px solid #eef1ee;display:flex;flex-wrap:wrap;gap:8px;align-items:center` (node variant) | footer bar (border, no tint) | left | sample: Approve, Reject | Reject, Approve | Approve | card | O, P, M. Drop `border-top`. Padding `10px 16px 12px`. It is the last block after the diff. |
| AC3 | node header `justify-content:space-between` (`a.title`, `a.meta`) | header | space-between | no acts | n/a | n/a | n/a | none |

#### ApplyCard.dc.html (C1, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| AP1 | `<sc-if value="{{ showButtons }}"` row `display:flex;gap:8px` | body end | left | sample: Apply, Edit the draft | Edit the draft, Apply | Apply | card | O, M |
| AP2 | `retireButtons` row | body end | left | sample: Retire and apply, Cancel | Do not retire, Retire and apply | Retire and apply | card | O, N, M |
| AP3 | `outsideButtons` row | body end | left | Edit the draft | same | n/a | card | M only. It replaces AP2 in its state, so the card still has one action row per state. |
| AP4 | reason `edit` button after `Reason:` | inline | left | edit | same | n/a | auto | none |
| AP5 | `r.toggle` dashed `Preview: the draft also edits an outside node` | body end | n/a | harness | same | n/a | harness | M only (it may follow the row) |

#### ItemCard.dc.html (combined pass K3)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| IC1 | `<sc-if value="{{ it.hasActs }}"` row `display:flex;flex-wrap:wrap;gap:8px` | body middle (before `it.hasNote`) | left | blocked: Unblock with this change, Override as success, Discard | same | Discard | card | P, M. Move the `it.hasActs` block after the `it.hasNote` block. |
| IC2 | same row, merge sample | body middle | left | Open on GitHub (button) | same | n/a | card | P, M (same move) |
| IC3 | same row, linkupdate sample | body middle | left | Update node for the next attempt, Reply in the thread (planned) | Reply in the thread (planned), Update node for the next attempt | Update node | card | O, M. `primary: true` stays on Update node. |
| IC4 | confirm row `{{ it.confirmText }} <button … onClick="{{ it.doConfirm }}"` | body | left | Confirm label, Cancel | Cancel, Confirm label | Confirm | confirm | O, M. Add `role="group" aria-label="Confirm …"` (the confirm label). |
| IC5 | `it.simulate` dashed `Preview: the merge arrives` | body | left | harness | same | n/a | harness | M only |
| IC6 | header `headStyle` `justify-content:space-between` | header | space-between | no acts | n/a | n/a | n/a | none |

#### ScheduleCard.dc.html (combined pass K2)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| SC1 | `padding:12px 16px;background:#fbfcfb;border-top:1px solid #eef1ee;display:flex;flex-wrap:wrap;gap:8px` with `list="{{ buttons }}" as="b"` | footer bar | left | Edit, Cancel | Edit, Cancel the reminder | Cancel the reminder | card | P, N, M, X. Drop the background and `border-top`. Padding `0 16px 12px`. Hide the row while `s.hasForm`: the form has its own Save and Stop editing. When the form closes, move focus back to the Edit button. |

#### ScheduleEditForm.dc.html (C1, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| SF1 | `<button type="submit" … >Save</button><button type="button" onClick="{{ form.onStop }}"` | form end | left | Save, Stop editing | Stop editing, Save | Save | form | O, M |
| SF2 | `form.onFire` dashed button | form | n/a | harness | same | n/a | harness | M only |

#### NeedsRow.dc.html (combined pass K4)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| NR1 | proposals row `display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;border:1px solid #eef1ee` | row (X1) | space-between | Approve, Reject | Reject, Approve | Approve | row | A, O, M. Use `flex-direction:column;align-items:flex-start` (1.1 rule 4). DOM swap of `pp.approve` and `pp.reject`. |
| NR2 | confirm group `onClick="{{ r.confirmYes }}"` … `Cancel` | row | left | Confirm label, Cancel | Cancel, Confirm label | Confirm | confirm | O, M. Add `role="group" aria-label="Confirm …"`. |
| NR3 | `<sc-if value="{{ r.showActs }}"` row with `list="{{ r.acts }}"` and `Skip for now` | row (X1) | left | acts…, Skip for now | Skip for now, acts… | last act | row | O, M. Move the `Skip for now` button before `sc-for list="{{ r.acts }}"`. |
| NR4 | sample `reminder: { badge: 'Reminder'` acts | row | left | Done, Snooze to 14:00, Edit | Edit, Snooze to 14:00, Done | Done | row | O, S (`primary: true` on Done) |
| NR5 | sample `approval: { badge: 'Approval'` acts | row | left | Approve, Reject | Reject, Approve | Approve | row | O, S (on Approve) |
| NR6 | sample `inbox: { badge: 'Inbox'` acts | row | left | Done, Snooze | Snooze, Done | Done | row | O, S (on Done) |
| NR7 | `acts: d.acts.map((a, k) =>` with `style: k === 0 ? primary : second` | n/a | n/a | n/a | n/a | n/a | n/a | S. Use `a.primary` (1.4). |
| NR8 | `Reason: “{{ r.reason }}” · <a href="#"` `Edit` | inline | n/a | Edit as link | Edit as `<button type="button">` with a text style | n/a | auto | L |
| NR9 | `r.focus` full-width row button | menu | n/a | one act | same | n/a | auto | none |
| NR10 | `r.arrive` dashed `Preview: the merges arrive` | row | n/a | harness | same | n/a | harness | M only |

#### StatusBlock.dc.html (combined pass K5; Schedule card rows from the live file)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| SB1 | Schedule card (`c.isSched`, sections Passed and Next): `<div style="padding:10px 16px;background:#fbfcfb"><a href="SchedulePage.dc.html" style="color:#1f6f5c">Open the Schedule page</a></div>` | footer band | left | single text link | single framed `<a>` in the action row | Open the Schedule page | card | P, L, M. The link is the main CTA of the Schedule card (its full list). Drop the tint. Give it the button frame. It is the last block after the Next section (or after `c.isEmpty`). |
| SB2 | Schedule card section titles `{{ sec.title }}` and `<li … {{ r.text }}` rows | content | n/a | no acts | n/a | n/a | n/a | none |
| SB3 | Needs you header `padding:12px 16px;border-bottom:1px solid #eef1ee;display:flex;flex-wrap:wrap;justify-content:space-between` (heading, Project filter) | header | space-between | filter control | same | n/a | n/a | none (form control, not an act) |
| SB4 | `c.hasMore` line `<span>{{ c.moreText }}</span><button … Show all` | body | left | Show all | same | n/a | row | M only |
| SB5 | node header `justify-content:space-between` with `c.showViews` | header | space-between | view toggle (`aria-pressed`) | same | n/a | auto | none |
| SB6 | `Open node table` `<a href="#" style="min-height:36px;padding:0 12px` | body end of the Nodes block | left | single main CTA, framed | same | n/a | card | M only |
| SB7 | node act header (third `justify-content:space-between`, with `c.showClose` `Close`) | panel header (X5) | space-between | heading, Close | same | Close | panel-head | A, M. Remove `justify-content:space-between`. |
| SB8 | confirm `onClick="{{ c.nConfirmYes }}"` … `Cancel` | row | left | Confirm label, Cancel | Cancel, Confirm label | Confirm | confirm | O, M. Add `role="group" aria-label="Confirm …"`. |
| SB9 | `c.nShowActs` row `list="{{ c.nActs }}"` | row (X1) | left | data from boards | per board | per board | row | M only |
| SB10 | sample `showActs: true, acts: [{ … label: 'Done'` | row | left | Done | same | n/a | row | none (the NeedsRow template carries the marker) |
| SB11 | `Reason sent with the act: … <a href="#"` `Edit` | inline | n/a | Edit as link | Edit as `<button type="button">` with a text style | n/a | auto | L |
| SB12 | `c.emptyLinkLabel` inline link | inline (X4) | n/a | reference | same | n/a | auto | none |

#### ResumeBrief.dc.html (C2, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| RB1 | `onClick="{{ c.apply }}"` then `Keep the draft` | row (X1) | left | applyLabel, Keep the draft | Keep the draft, applyLabel | applyLabel | row | O, M. Primary stays on `c.apply`. |
| RB2 | change row header `justify-content:space-between` (source, kind) | header | space-between | no acts | n/a | n/a | n/a | none |

#### AgentStrip.dc.html (C2, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| AS1 | more row `padding:8px 16px;border-bottom:1px solid #eef1ee;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between` | row (X1) in a popover | space-between | Open the session, ■ | same | ■ | row | A, M. Use `flex-direction:column;align-items:flex-start`. |
| AS2 | root `role="group" aria-label="{{ strip.groupLabel }}"` (chips and `strip.onMore`) | strip | left | chips, More | same | n/a | strip | M only |

#### ResourcePanel.dc.html (C2, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| RP1 | `display:flex;justify-content:space-between;align-items:center"><span style="font-weight:600">{{ p.title }}` with `+ Add` | panel header (X5) | space-between | + Add | same | + Add | panel-head | A, M. Remove `justify-content:space-between`. Add `gap:8px`. |
| RP2 | the other two `justify-content:space-between` (context row, item name and badge) | content | space-between | no acts | n/a | n/a | n/a | none |

#### ResultCard.dc.html (C3, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| RC1 | `<div style="display:flex;flex-wrap:wrap;gap:8px"><sc-for list="{{ links }}"` | body end | left | per sample: Open the session, Open the chat, Open the agent page (all framed) | `isSession` link: framed `<a>` in the action row. `isChat` and `isPlain` links: reference link line above the row. When a card holds only one link, that link is the main CTA: a framed `<a>` in the action row, with no reference link line. | Open the session | card, ref | P, L, M |

#### ExternalThread.dc.html (C3, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| ET1 | `<sc-for list="{{ links }}" as="l"` row | body end | left | Open the update in Passkey sign-in (framed), Open in Slack (text) | action row: Open the update in Passkey sign-in. Reference link line above it: Open in Slack. | Open the update | card, ref | P, L, M. Split `links` into the action row (`isNav`) and the reference link line (`isPlain`). Style the Slack link per L2. |

#### ProgressCard.dc.html (C3, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| PC1 | `<div style="font-size:13px"><a href="{{ p.href }}" style="color:#1f6f5c">{{ p.linkLabel }}</a></div>` (`Open the trace`) | body end, text link | left | single main CTA | framed `<a>` in the action row | Open the trace | card | L, M |

#### PageLink.dc.html (C3, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| PL1 | `built {{ page.built }} · <a href="{{ page.href }}" style="color:#1f6f5c">Open page</a>` | inline in the meta line | left | single main CTA | `built …` stays text. `Open page` is a framed `<a>` in the action row, the last block. | Open page | card | P, L, M |

#### ResourceRequest.dc.html (C3, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| RR1 | `<section aria-label="Resource request"` (no acts today) | n/a | n/a | the acts sit outside the card in PlanFresh | add an optional `buttons` prop and an action row, the last block | per event | card | P, M. It is a decision card. PlanFresh passes the request acts (PF2 to PF4). |
| RR2 | row `justify-content:space-between` (name, kind) | content | space-between | no acts | n/a | n/a | n/a | none |

#### HandoffPicker.dc.html (C3, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| HP1 | `const base = 'width:100%;min-height:40px;border:0;border-bottom:1px solid #eef1ee;text-align:left;padding:6px 14px;` | menu | n/a | one act per row | same | n/a | auto | X. Add `box-sizing:border-box;` to `base`. The `r.isLink` row (`No agent is enabled` · `Open the agents page`) is a `div` with `width:100%` plus 28px padding. At 760px it overflows by about 28px (scrollWidth 786) and the root `overflow:hidden` clips it. |

#### ChatHeader.dc.html (C3, can start now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| HD1 | `<div style="{{ sideStyle }}"><sc-for list="{{ parts }}"` (pills, `isButton`, `isLink`, strip, back link) | page header | space-between on the `<header>` | side parts, back link | same | n/a | header | M only (exception 3.1) |
| HD2 | `<nav aria-label="Breadcrumb">` | breadcrumb | n/a | links | same | n/a | auto | none |

#### EvidenceCard.dc.html

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| EV1 | `<a href="{{ ev.href }}" style="color:#1f6f5c">{{ ev.linkLabel }}</a> · {{ ev.state }}` (`Read the findings`) | inline | n/a | main CTA as a text link | main CTA in the action row | Read the findings | card | Handled by the EvidenceCard redesign agent. Not in these batches. The gate covers it. |

#### AgentChip.dc.html (C4, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| CH1 | `<sc-if value="{{ c.hasButtons }}"` row `display:flex;flex-wrap:wrap;gap:8px` | popover footer (X2) | left | Stop, Go to the approval, Open the session, Start a fresh context | Go to the approval, Open the session, Start a fresh context, Stop | Stop | popover | O, M. Move the `c.hasStopBtn` block to the end of the row. |
| CH2 | `role="group" aria-label="Confirm a fresh context"` inner row | popover footer | left | Start fresh, Cancel | Cancel, Start fresh | Start fresh | confirm | O, M |
| CH3 | pill: trigger, then `c.hasStop` `■` | strip | left | trigger, ■ | same | ■ | strip | M only |
| CH4 | `Open the session` `<a … data-nav="session"`, framed | popover footer | left | main CTA | same | n/a | popover | none (covered by CH1) |

#### HandoffCard.dc.html (C4, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| HC1 | chat target `<sc-if value="{{ h.hasLink }}"><div style="padding:10px 16px;border-top:1px solid #eef1ee">` | footer (border) | left | `h.linkText`, framed | same | the link | card | P, M. Drop `border-top`. Padding `0 16px 12px`. |
| HC2 | agent target `{{ h.step2Label }}<sc-if value="{{ h.hasGo }}"><button … Go to the approval` | inline in a progress step | left | Go to the approval | moves into the action row | Go to the approval | card | P, M. Move the button out of the step column into one action row at the end of the card. |
| HC3 | agent target `h.hasSession` and `h.hasChat` blocks with `border-top:1px solid #eef1ee` | footer (border) | left | Open the session or Open the chat | one action row: Go to the approval, Open the session or Open the chat | n/a (rank 2) | card | P, M. One row, no `border-top`. |
| HC4 | detail toggle `onClick="{{ toggle }}" aria-expanded="{{ openStr }}"` | body | n/a | disclosure | same | n/a | auto | none |
| HC5 | received header `justify-content:space-between` (title, steps) | header | space-between | no acts | n/a | n/a | n/a | none |

#### Components that need no edit

CapacityTable, DaySummary, DiaryEntry, MemberList, PlanDraft (node rows are select buttons, `auto`), QuestionCard (option list, `auto`), Receipt, SenderLine, SessionSummary, StateFooter, StatTile, StatusGroup.

### 2.2 Boards

#### Plan.dc.html (B1, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| PN1 | `<sc-if value="{{ draft }}"` row: `Preview the import`, `Ask for changes`, `Export plan files` | message act row (X3) | left | Preview the import, Ask for changes, Export plan files | Export plan files (2), Ask for changes (3), Preview the import (4, next step) | Preview the import | message | O, M |
| PN2 | `applyCard` data `buttons: [{ label: 'Apply'` | ApplyCard | left | Apply, Edit the draft | Edit the draft, Apply | Apply | (ApplyCard) | O |
| PN3 | composer `<input id="ask2"` then `Send` | composer | left, input grows | Send | same | Send | composer | M only |

#### PlanResume.dc.html (B1, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| PR1 | banner `justify-content:space-between;gap:8px;padding:8px 28px;background:#eef1ee` with `{{ backLabel }}` | banner | space-between | back link | same | n/a | auto | A. Remove `justify-content:space-between`. The back link follows the sentence (inline link). |
| PR2 | `canPreview` / `canSend` row | message act row (X3) | left | Preview the import, Send summary to Daily | Send summary to Daily (3), Preview the import (4, next step) | Preview the import | message | O, M |
| PR3 | `buttons: [{ label: 'Apply', primary: true, fn: () => this.applyDraft()` | ApplyCard | left | Apply, Edit the draft | Edit the draft, Apply | Apply | (ApplyCard) | O |
| PR4 | composer `+ Resource`, input, `Send` | composer | left | + Resource, Send | same | Send | composer | M only |
| PR5 | ChatHeader part `{ type: 'button', text: 'Reset preview'` | header | n/a | harness | same | n/a | (ChatHeader) | none |
| PR6 | `toggleEarlier` centered pill | timeline | center | n/a | same | n/a | timeline | M only |

#### PlanFresh.dc.html (B1, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| PF1 | banner `justify-content:space-between` with `{{ backLabel }}` | banner | space-between | back link | same | n/a | auto | A (as PR1) |
| PF2 | `e.id === 'reqRepos' && s.repoAsk` | outside the ResourceRequest card | left | Add both, Add web-app only, Not now | Not now (3), Add web-app only (3), Add both (4) | Add both | (ResourceRequest) | O, P. When `m.hasReq`, pass the acts into ResourceRequest `buttons` (RR1). |
| PF3 | `e.id === 'reqStart' && s.startAsk` | outside the card | left | Add both | same | n/a | (ResourceRequest) | P |
| PF4 | `e.id === 'reqBind' && s.bindAsk` | outside the card | left | Open the project page (planned), Binding added, attach it, Not now | Open the project page (planned) (2), Not now (3, writes a user message), Binding added, attach it (4) | Binding added | (ResourceRequest) | O, P |
| PF5 | `e.id === 'askJobs' && s.jobsAsk` | message act row (X3) | left | In data-jobs, In api-repo | same (equal answers) | n/a | message | M only |
| PF6 | `e === lastDraft` | message act row (X3) after PlanDraft | left | Preview the import, Ask for changes | Ask for changes (3), Preview the import (4, next step) | Preview the import | message | O, M |
| PF7 | `e.id === 'preview'` | outside ApplyCard, after `From KanthorD state at {{ m.time }}` | left | Apply, Edit the draft, Send summary to Daily | ApplyCard `buttons`: Edit the draft, Apply. Message act row after the state footer: Send summary to Daily. | Apply | message | O, P, M. Pass Apply and Edit the draft as `applyCard.buttons` (today `buttons: []`). The state footer then follows the card. Send summary to Daily stays an X3 row. |
| PF8 | resource menu `<button type="button" onClick="{{ o.fn }}" style="display:flex;justify-content:space-between` | menu | n/a | one act per row | same | n/a | auto | none |
| PF9 | composer `+ Resource`, input, `Send` | composer | left | same | same | Send | composer | M only |

#### Team.dc.html (B1, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| TM1 | `Contribute my machine` then `<a href="#" … >Pin as page</a>` | message act row (X3) | left | Contribute my machine, Pin as page | Pin as page (3), Contribute my machine (4) | Contribute my machine | message | O, L, M. `Pin as page` becomes `<button type="button">`. |
| TM2 | `thread` data `links:` | ExternalThread | left | see ET1 | see ET1 | n/a | (ExternalThread) | none |
| TM3 | composer | composer | left | Send | same | Send | composer | M only |

#### Invite.dc.html (B1, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| IN1 | `role="group" aria-label="Preview as"` | harness | left | role tabs | same | n/a | harness | M only |
| IN2 | `escalation` `acts: admin ? [{ label: 'Edit in Passkey sign-in'` | ItemCard | left | Edit in…, Unblock…, Override…, Discard (planned) | same | Discard | (ItemCard) | none. The ItemCard move (IC1) reaches it. |
| IN3 | `Sign off as Hoa` row inside `aria-label="Release checklist"` | body end | left | single | same | Sign off | card | M only |
| IN4 | composer | composer | left | Send | same | Send | composer | M only |

#### MissionChat.dc.html (B2, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| MC1 | item `acts: [['Unblock with this change'` (blocked) | ItemCard, side list | left | Unblock, Override, Discard | same | Discard | (ItemCard), row | S (`{ primary: true }` on Unblock) |
| MC2 | `acts: [['Override as success', …], ['Discard'` | same | left | Override, Discard | same | Discard | same | S (on Override, in this tuple array) |
| MC3 | two `acts: [['Approve', 'New node created'], ['Reject', 'Rejected']]` | same | left | Approve, Reject | Reject, Approve | Approve | same | O, S (on Approve) |
| MC4 | `acts: [['Update node for the next attempt'` | ItemCard | left | Update node, Update then restart, Reply (planned) | Reply in the thread (planned), Update node for the next attempt, Update, then restart (…) | Update, then restart | (ItemCard) | O, S (on Update node) |
| MC5 | `acts: x.acts.map((a, k) => ({ label: a[0], primary: k === 0, style: k === 0 ? primary : second` | n/a | n/a | n/a | n/a | n/a | n/a | S. Read `primary: !!(a[4] && a[4].primary)` (1.4). The `Open on GitHub` tuples get `{ primary: true }` too. |
| MC6 | `const dailyView = (x) => { … acts: r.acts.slice(0, 2) }` | n/a | n/a | first two acts | unchanged result | n/a | n/a | none for these orders (blocked keeps Unblock, Override). It is an index rule. If a later reorder touches a `list: true` item with three acts, replace `slice(0, 2)` with a filter that drops the final acts. |
| MC7 | side list `<sc-for list="{{ d.acts }}"` row | row (X1) | left | per item | per item | n/a | row | M only |
| MC8 | side confirm `{{ d.confirmText }} <button … {{ d.doConfirm }}` … `Cancel` | row | left | Confirm label, Cancel | Cancel, Confirm label | Confirm | confirm | O, M. Add `role="group" aria-label="Confirm …"`. |
| MC9 | `acts: [{ label: 'Approve', style: primary, fn: () => this.agDecide('approve') }, { label: 'Reject'` | side list | left | Approve, Reject | Reject, Approve | Approve | row | O |
| MC10 | `buttons: [{ id: 'card-1611-approve'` (handoff approval) | ApprovalCard | left | Approve, Edit the request, Reject | Edit the request, Reject, Approve | Approve | (ApprovalCard) | O |
| MC11 | `buttons: s.edit ? [] : [{ label: 'Approve', primary: true, fn: () => this.decideEdit('saved')` | ApprovalCard node | left | Approve, Reject | Reject, Approve | Approve | (ApprovalCard) | O |
| MC12 | `buttons: [{ label: 'Retire and apply', primary: true, fn: () => this.decide8('applied')` | ApplyCard retire | left | Retire and apply, Cancel | Do not retire, Retire and apply | Retire and apply | (ApplyCard) | O, N |
| MC13 | deps rows `justify-content:space-between` (name, repo) | content | space-between | no acts | n/a | n/a | n/a | none |
| MC14 | dashed `Preview: the result arrives`, the `fillTry` button, `Reset preview` | harness | n/a | n/a | same | n/a | harness | M only |
| MC15 | `togglePlan` pill | timeline | center | n/a | same | n/a | timeline | M only |
| MC16 | picker `onClick="{{ r.pick }}" aria-disabled="{{ r.disabled }}"` | menu | n/a | n/a | same | n/a | auto | none |
| MC17 | composer | composer | left | Send | same | Send | composer | M only |

#### AgentSession.dc.html (B2, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| SE1 | `<sc-if value="{{ approvalOpen }}"` row `padding:12px 16px;background:#fbfcfb;border-top:1px solid #eef1ee` | footer bar | left | Approve, Reject | Reject, Approve | Approve | card | O, P, M. Move into the body block as the last child. Drop the tint and `border-top`. |
| SE2 | composer: input, `canSend` Send, `runOpen` Stop | composer | left | Send, Stop | same | Stop | composer | M only |
| SE3 | `scenarios` pills, `controls` (`Answer arrives`, `Decided in Daily`) | harness | left | n/a | same | n/a | harness | M only |

#### DailyAgents.dc.html (B3, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| DA1 | header with `name="AgentStrip"` and `id="needspill"` | page header | space-between | strip, pill | same | n/a | header | M only |
| DA2 | `id="needsclose"` row `justify-content:space-between` | panel header (X5) | space-between | title, Close | same | Close | panel-head | A, M |
| DA3 | needRows `buttons: [btn('Approve', 'approve', true), btn('Reject', 'reject', false)]` | row (X1) | left | Approve, Reject | Reject, Approve | Approve | row | O, M |
| DA4 | `const buttons = a.kind === 'handoff' ? [btn('Approve', 'approve', true), btn('Edit the request', 'edit', false), btn('Reject', 'reject', false)] : [btn('Approve', 'approve', true), btn('Reject', 'reject', false)];` | ApprovalCard | left | Approve, Edit the request, Reject / Approve, Reject | Edit the request, Reject, Approve / Reject, Approve | Approve | (ApprovalCard) | O |
| DA5 | sched card `buttons: open ? [sEdit, sBtn('Cancel', () => this.cancelSched(x.id))]` | ScheduleCard | left | Edit, Cancel | Edit, Cancel the reminder | Cancel the reminder | (ScheduleCard) | N |
| DA6 | composer `onStopDaily` `Stop Yumi`, then `Send` | composer | left | Stop Yumi, Send | Send, Stop Yumi | Stop Yumi | composer | O, M (same as AgentSession SE2) |
| DA7 | `scenarios`, `subs`, `controls` | harness | left | n/a | same | n/a | harness | M only |
| DA8 | menu `onClick="{{ m.pick }}" style="width:100%` and HandoffPicker | menu | n/a | n/a | same | n/a | auto | none |
| DA9 | composer chip `onChipRemove` `×` | composer | left | chip, × | same | n/a | composer | none (inside the composer group) |

#### DailyHandoff.dc.html (B3, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| DH1 | `<header style="position:relative;z-index:20;display:flex;flex-wrap:wrap;justify-content:space-between` (AgentStrip, `Needs you · 17`) | page header | space-between | strip, pill | same | n/a | header | M only |
| DH2 | `<span id="needshead"` … `id="needsclose"` row `justify-content:space-between` | panel header (X5) | space-between | title, Close | same | Close | panel-head | A, M |
| DH3 | `Open Main`, `Show` inline links | inline (X4) | n/a | reference | same | n/a | auto | none |
| DH4 | suggestion chips `onClick="{{ t.fill }}"` | chips | left | equal | same | n/a | chips | M only |
| DH5 | composer | composer | left | Send | same | Send | composer | M only |

#### SlashPlan.dc.html (B3, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| SP1 | page header with `name="AgentStrip"` | page header | space-between | strip, pill | same | n/a | header | M only |
| SP2 | `id="needsclose"` row | panel header (X5) | space-between | title, Close | same | Close | panel-head | A, M |
| SP3 | handoff turn row `padding:10px 16px;border-top:1px solid #eef1ee;display:flex;flex-wrap:wrap;align-items:center;gap:8px` with `t.showToPicked` and `t.showChatLink` | footer (border) | left | Preview (harness), Open the chat (framed) | Open the chat; the harness button follows | Open the chat | card | P, M. Drop `border-top`. Padding `0 16px 12px`. Put the `t.showChatLink` link first and the dashed preview button after it (mark it `data-harness`). |
| SP4 | `t.npButtons` project picks | body end | left | equal | same | n/a | card | M only |
| SP5 | `t.exOpenHref` link, framed | body end | left | single main CTA | same | n/a | card | M only |
| SP6 | `scenarios`, `runIn` pills | harness | n/a | n/a | same | n/a | harness | M only |
| SP7 | menus `m.pick`, `r.pick` | menu | n/a | n/a | same | n/a | auto | none |
| SP8 | composer | composer | left | Send | same | Send | composer | M only |

#### SlashStatus.dc.html (combined pass K8, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| SS1 | page header with `name="AgentStrip"` | page header | space-between | strip, pill | same | n/a | header | M only |
| SS2 | `id="needsclose"` row | panel header (X5) | space-between | title, Close | same | Close | panel-head | A, M |
| SS3 | `<section aria-label="{{ t.lineAria }}" … justify-content:space-between` with `t.hasLineLink`, `t.hasLineChat` | body (one-line card) | space-between | text, link(s) | text, then the action row under it | the link | card | A, P, M. The card becomes a column. The links form the action row, the last block. |
| SS4 | `<section aria-label="Read failed" … justify-content:space-between` with `Try again` | body (one-line card) | space-between | text, Try again | text, then the action row | Try again | card | A, P, M (as SS3) |
| SS5 | item `acts: [act('Resume both', …), chat('Open worker box-mac', 'Team.dc.html'), discard(…)]` | row (X1) | left | Resume both, Open worker, Discard | Open worker box-mac, Resume both, Discard | Discard | (StatusBlock row) | O, S (on Resume both) |
| SS6 | item `acts: [act('Drop ip_address', …), act('Keep ip_address', …), chat('Open the chat', 'PlanResume.dc.html')]` | row | left | Drop, Keep, Open the chat | Open the chat, Keep ip_address, Drop ip_address | Drop ip_address | (row) | O, S (on Drop) |
| SS7 | item `acts: [act('Done', 'Done'), act('Snooze to Mon 7 Dec', …), external('Open on GitHub')]` | row | left | Done, Snooze, Open on GitHub | Open on GitHub, Snooze to Mon 7 Dec, Done | Done | (row) | O, S (on Done) |
| SS8 | node acts `acts: [act('Restart from main', …), act('Continue on the node branch', …), discard]` | row | left | Restart, Continue, Discard | Continue on the node branch, Restart from main, Discard | Discard | (row) | O, S (on Restart) |
| SS9 | node acts `acts: [act('Resume', 'Resumed · Available'), chat('Open worker box-mac', 'Team.dc.html'), discard]` | row | left | Resume, Open worker, Discard | Open worker box-mac, Resume, Discard | Discard | (row) | O, S (on Resume) |
| SS10 | the other item and node acts (`chat('Edit in Passkey sign-in'), act('Unblock with this change'`, `chat('Open in Passkey sign-in'), override, discard`, `act('Start attempt 2'…), override, discard`, `chat('Split in Crash triage'…`, `chat('Fix the plan in Worker V3 build'…`, `{ type: 'github', label: 'Open 3 on GitHub' }, { type: 'check'`) | row | left | conform | same | n/a | (row) | S (on the first act at the call site, never on `override` or `discard`) |
| SS11 | `nActs: acts.map((a, k) =>` and `acts: x.acts.map((a, k) =>` with `k === 0 ? linkPrimary : linkSecond, style: k === 0 ? primary : second` | n/a | n/a | n/a | n/a | n/a | n/a | S (1.4) |
| SS12 | Schedule card `isSched: true, isPlanned: true, heading: 'Schedule · 1'` (live, section Next) | StatusBlock Schedule card | left | Open the Schedule page | see SB1 | n/a | (StatusBlock) | none. SB1 reaches it. |
| SS13 | `scenarios`, `runIn` | harness | n/a | n/a | same | n/a | harness | M only |
| SS14 | menus | menu | n/a | n/a | same | n/a | auto | none |
| SS15 | composer | composer | left | Send | same | Send | composer | M only |

#### SlashSchedule.dc.html (combined pass K6, busy now; rows from the live file)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| SH1 | page header with `name="AgentStrip"` | page header | space-between | strip, pill | same | n/a | header | M only |
| SH2 | `id="needsclose"` row | panel header (X5) | space-between | title, Close | same | Close | panel-head | A, M |
| SH3 | needRows `<sc-for list="{{ needRows }}" as="r" hint-placeholder-count="4"><div style="padding:8px 28px;border-bottom:1px solid #eef1ee;font-size:13px;display:flex;flex-wrap:wrap;justify-content:space-between` | row (X1) | space-between | per `occButtons` | per `occButtons` | n/a | row | A, M. Use `flex-direction:column;align-items:flex-start`. |
| SH4 | turn card row `padding:12px 16px;background:#fbfcfb;border-top:1px solid #eef1ee;display:flex;flex-wrap:wrap;align-items:center;gap:8px` with `list="{{ t.buttons }}"` | footer bar | left | per builder | per builder | n/a | card | P, L, M. Move into the card body as the last block. Drop the tint and `border-top`. Render `t.links` (SH8) in a reference link line above the row when the row holds a framed act. Else render the link framed as the action row. Hide the row while `t.hasForm`. |
| SH5 | Schedule card (`kind: 'today'`, `section('Passed', …)`, `section('Next', …)`): group rows `padding:10px 16px;border-bottom:1px solid #eef1ee;display:flex;flex-wrap:wrap;justify-content:space-between` and the text span `flex:1 1 320px` | row (X1) | space-between and grow | per builder | per builder | n/a | row | A, M. Use `flex-direction:column;align-items:flex-start`. Remove the grow on the text span. |
| SH6 | Schedule card `t.hasPageLink` footer `padding:10px 16px;background:#fbfcfb;border-top:1px solid #eef1ee"><a href="{{ t.pageLinkHref }}">{{ t.pageLinkLabel }}` | footer band | left | single text link (`Open the Schedule page` or `All items on the Schedule page`) | framed `<a>` in the action row | the page link | card | P, L, M (same as SB1). Drop the tint and `border-top`. |
| SH7 | `itemButtons`: `editBtn`, `Turn off`/`Turn on`, `Cancel` (`cancelItem`), then `chatLinks(…)` | card, row | left | Edit, Turn off, Cancel, chat links | Edit, chat links, Turn off, Cancel the <word> | Cancel the <word> | card or row | O, N. Chat links stay with the acts (main for an X1 row). |
| SH8 | `const buttons = (live ? itemButtons(item, place) : chatLinks(…)).concat(inDaily ? [pageLink()] : [])` and `agentButtons = … [editBtn(…), btn('Cancel', …)] … .concat(inDaily ? [pageLink()] : [])` | turn card | left | Edit, Cancel, Open the Schedule page | buttons: Edit, Cancel the reminder. `links`: Open the Schedule page. | Cancel the reminder | card, ref | L, N. Move `pageLink()` out of `buttons` into a new `links` field, in every state. When `buttons` is empty, the page link is the one act of the card: render it as a framed `<a>` in the action row, with no reference link line. |
| SH9 | `occButtons` reminder: `chatLinks`, `Done`, `Snooze to …`, `editBtn` | row, card | left | chat links, Done, Snooze, Edit | chat links, Edit, Snooze, Done | Done | row or card | O |
| SH10 | `occButtons` missed `runNow`: `btn(this.actWord(item), …, true), btn('Cancel', () => this.occCancel(…))` | row | left | Resume/Pause, Cancel | Resume/Pause, Cancel this run | Cancel this run | row | N |
| SH11 | `occButtons` missed: `btn('Run now', …), btn('Cancel', () => this.occCancel(…))` | row | left | Run now, Cancel | Run now, Cancel this run | Cancel this run | row | N |
| SH12 | confirm card `const buttons = open ? [schedule, btn('Cancel', () => this.declineConfirm(t.id)` | card | left | Schedule, Cancel | Do not schedule (3), Schedule (4) | Schedule | card | O, N |
| SH13 | `role="group" aria-label="Time travel"`, `scenarios`, `runIn` | harness | n/a | n/a | same | n/a | harness | M only |
| SH14 | menus | menu | n/a | n/a | same | n/a | auto | none |
| SH15 | reason `t.reasonCanEdit` inline button | inline | n/a | n/a | same | n/a | auto | none |
| SH16 | source `from <a href="{{ r.sourceHref }}"` | inline (X4) | n/a | reference | same | n/a | auto | none |
| SH17 | composer | composer | left | Send | same | Send | composer | M only |

#### SchedulePage.dc.html (combined pass K7, busy now)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| PG1 | `<header style="display:flex;flex-wrap:wrap;justify-content:space-between` (clock, `Back to Daily`) | page header | space-between | nav | same | n/a | header | M only |
| PG2 | title block and `Chat` filter `justify-content:space-between;align-items:flex-end` | page head | space-between | filter control | same | n/a | n/a | none |
| PG3 | `previews` pills | harness | n/a | n/a | same | n/a | harness | M only |
| PG4 | `if (i.askOn) return [btn('Schedule', () => this.confirmOn(i.id), …, true), btn('Cancel', () => this.declineOn(i.id)` | row | left | Schedule, Cancel | Do not schedule (3), Schedule (4) | Schedule | row | O, N, M |
| PG5 | `if (i.runNow) return [btn(i.act === 'pause' ? 'Pause' : 'Resume', …, true), btn('Cancel', () => this.cancelItem(i.id)` | row | left | Resume/Pause, Cancel | Resume/Pause, Cancel the <word> | Cancel the <word> | row | N, M |
| PG6 | `return [btn('Run now', …), btn('Cancel', () => this.cancelItem(i.id)` | row | left | Run now, Cancel | Run now, Cancel the <word> | Cancel the <word> | row | N, M |
| PG7 | `const open = [btn('Done', …), btn('Snooze to ' + target, …)]; return i.kind === 'reminder' ? open.concat([editBtn(…)])` | row | left | Done, Snooze, Edit | Edit, Snooze to …, Done | Done | row | O, M |
| PG8 | `out`: `Done` (if `i.lastOpen`), `editBtn`, `Turn on`/`Turn off`, `Cancel` | row | left | Done, Edit, Turn off, Cancel | Edit, Turn off, Done, Cancel the <word> | Cancel the <word> | row | O, N, M |
| PG9 | `tabs` (`role="tab"`) | tabs | n/a | n/a | same | n/a | auto | none |
| PG10 | ended row `<a href="{{ e.linkHref }}" data-nav="chat"` | inline (X4) | n/a | reference | same | n/a | auto | none |

#### DailyDay.dc.html (B4, after the live Schedule card and K5)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| DD1 | `<header style="display:flex;flex-wrap:wrap;justify-content:space-between` with `‹ Thu 3 Dec` and `Back to today` | page header | space-between | nav links | same | n/a | header | M only |
| DD2 | Schedule card `isSched: true, isPlanned: false, heading: 'Schedule · 5'` (live, section Next) | StatusBlock Schedule card | left | Open the Schedule page | see SB1 | n/a | (StatusBlock) | none. SB1 reaches it. Verify. |
| DD3 | handoff record `… <a href="Plan.dc.html?from=DailyDay.dc.html%23card-0831" data-nav="chat">Open the chat</a>` | inline (X4) | n/a | reference | same | n/a | auto | none |
| DD4 | `actCard` `buttons: []` | ApprovalCard node | n/a | none | n/a | n/a | n/a | none |
| DD5 | composer `Ask in today` | composer | left | single | same | n/a | composer | M only |

#### Main.dc.html (B6: rows listed only, excluded from the gate until an owner exists)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| MN1 | `<header style="position:relative;z-index:20;display:flex;flex-wrap:wrap;justify-content:space-between` (strip, `Needs you · {{ openCount }}`) | page header | space-between | strip, pill | same | n/a | header | M only |
| MN2 | strip popover `stripShowStart` row: `stripGo` `Go to the approval`, `stripAsk` `Start a fresh context` | popover footer (X2) | left | Go to, Start a fresh context | same | Start a fresh context | popover | M only |
| MN3 | `aria-label="Confirm a fresh context"` row: `stripYes` `Start fresh`, `stripNo` `Cancel` | popover footer | left | Start fresh, Cancel | Cancel, Start fresh | Start fresh | confirm | O, M |
| MN4 | item `acts: [act('Resume both', …), chat('Open worker box-mac', 'Team.dc.html'), discard(…)]` | NeedsRow (X1) | left | Resume both, Open worker, Discard | Open worker box-mac, Resume both, Discard | Discard | (NeedsRow) | O, S (on Resume both) |
| MN5 | item `acts: [act('Restart from main', …), act('Continue on the node branch', …), discard(…)]` | NeedsRow | left | Restart, Continue, Discard | Continue on the node branch, Restart from main, Discard | Discard | (NeedsRow) | O, S (on Restart) |
| MN6 | item `acts: [act('Drop ip_address', …), act('Keep ip_address', …), chat('Open the chat', 'PlanResume.dc.html')]` | NeedsRow | left | Drop, Keep, Open the chat | Open the chat, Keep ip_address, Drop ip_address | Drop ip_address | (NeedsRow) | O, S (on Drop) |
| MN7 | item `acts: [act('Done', 'Done'), act('Snooze to Mon 7 Dec', …), external('Open on GitHub')]` | NeedsRow | left | Done, Snooze, Open on GitHub | Open on GitHub, Snooze to Mon 7 Dec, Done | Done | (NeedsRow) | O, S (on Done) |
| MN8 | items `sr1` and `sr6` `acts: [act('Done', 'Done'), act('Snooze to 14:00', …), { type: 'edit', label: 'Edit' }, chat('Open the chat', '#')]` | NeedsRow | left | Done, Snooze, Edit, Open the chat | Edit, Open the chat, Snooze to 14:00, Done | Done | (NeedsRow) | O, S (on Done) |
| MN9 | item `sm1` `acts: [act('Run now', …, 'Resume'), act('Cancel', 'Canceled')]` | NeedsRow | left | Run now, Cancel | Run now, Cancel this run | Cancel this run | (NeedsRow) | N, S (on Run now) |
| MN10 | the other items (`b1`, `b2`, plan defect, `pr`, `tb`, merge `Open 2 on GitHub`/`Check now`, `Approve with change in …`) | NeedsRow | left | conform | same | n/a | (NeedsRow) | S (on the first act at the call site, never on `override` or `discard`) |
| MN11 | `acts: x.acts.map((a, k) =>` with `linkStyle: k === 0 ? linkPrimary : linkSecond, style: k === 0 ? primary : second` | n/a | n/a | n/a | n/a | n/a | n/a | S (1.4) |
| MN12 | `Fri 4 Dec · 41 messages … Open the day` pill link | timeline | center | single | same | n/a | timeline | M only |
| MN13 | composer | composer | left | Send | same | Send | composer | M only |

#### Rail.dc.html (B6: rows listed only, excluded from the gate)

| # | Snippet | Place | Align | Order now | Order new | Main | M | Change |
|---|---|---|---|---|---|---|---|---|
| RL1 | `display:flex;justify-content:space-between;align-items:center;padding:0 8px` with `Blocks` and `<a href="#" …>New block</a>` | panel header | space-between | New block | same | New block | panel-head | A, L, M. Remove `justify-content:space-between`. Add `gap:8px`. `New block` becomes `<button type="button">` with a text style. |
| RL2 | chat rows `row = 'display:flex;justify-content:space-between'` (name, count badge) | nav list | space-between | one link per row | same | n/a | auto | none |
| RL3 | Daily link `dailyBase` space-between | nav | space-between | single link | same | n/a | auto | none |

#### Diary.dc.html (B6: listed only)

No act group. Two `justify-content:space-between` rows hold text only. No change.

#### Components.dc.html

The catalog renders the component samples. It needs no edit. A0 skips it (section 6). The other checks run on the component instances in it.

### 2.3 Counts

Counted from the table rows above. One row can carry more than one change type.

- Rows: 195 (components 65, boards 130). 41 rows are not act groups or are auto-exempt (M `n/a` or `auto`).
- Change types: A 16, O 54, P 23, L 12, S 24, M 108, N 14, X 2.
- Rows that need only a marker: 51.

---

## 3. Exceptions

### 3.1 Not action rows for alignment

These keep their alignment. Each one carries a marker or is auto-exempt, so A0 can classify it.

1. Page headers (`data-acts="header"`, mandatory). ChatHeader, and the `<header>` of DailyDay, DailyHandoff, DailyAgents, SlashPlan, SlashStatus, SlashSchedule, SchedulePage, Main. Identity sits at the left; status, the agent strip and back links sit at the right. The batch that owns the file adds the marker: ChatHeader in C3, DailyDay in B4, DailyHandoff, DailyAgents and SlashPlan in B3, SlashStatus in K8, SlashSchedule in K6, SchedulePage in K7, Main in B6.
2. Breadcrumbs (`auto`).
3. Agent chip strips (`data-acts="strip"`): AgentStrip root, AgentChip pill.
4. Tabs and toggle groups (`auto`): `role="tab"`, groups where each button has `aria-pressed`.
5. Filters and other form controls in a header (not act groups).
6. Menus and pickers with one act per full-width row (`auto`).
7. Preview harness controls (`data-harness`): scenario pills, `runIn` pills, `Preview as` role tabs, `Time travel`, `Reset preview`, dashed `Preview: …` buttons, `controls`. They are not product acts.
8. Navigation lists (`auto`): Rail chat rows, Diary entries.
9. Timeline controls (`data-acts="timeline"`): `toggleEarlier`, `togglePlan`, the `Open the day` pill.
10. Inline links and inline disclosure buttons inside a sentence (`auto`).
11. Prompt suggestion chips (`data-acts="chips"`).
12. The composer (`data-acts="composer"`), see 1.1.

---

## 4. Harness impact

Fix each assertion in the batch of the board that it tests. Batch H (section 5) holds the files that span boards.

| # | File and snippet | Board | Breaks because | Fix |
|---|---|---|---|---|
| H1 | `S/h_edit_due.js` `eq(row ? labels(row.buttons) : '', 'Done,Snooze to 14:00,Edit', 'buttons')` | SlashSchedule | SH9 | expect `'Edit,Snooze to 14:00,Done'` |
| H2 | `S/h_edit_due.js` `eq(row ? labels(row.buttons) : '', 'Done,Snooze to 14:00,Edit', 'row buttons')` | SlashSchedule | SH9 | expect `'Edit,Snooze to 14:00,Done'` |
| H3 | `S/h_edit_due.js` `eq(labels(rowOf(c, 'r1').buttons), 'Done,Snooze to 14:00,Edit', 'r1'), eq(labels(rowOf(c, 'r6').buttons), 'Done,Edit,Turn off,Cancel', 'r6')` | SchedulePage | PG7, PG8 | expect `'Edit,Snooze to 14:00,Done'` and `'Edit,Turn off,Done,Cancel the <word of r6>'` |
| H4 | `S/h_edit_due.js` `'Done,Snooze to 14:00,Edit,Open the chat', 'row acts'` | Main | MN8 | expect `'Edit,Open the chat,Snooze to 14:00,Done'` (with B6) |
| H5 | `S/h_edit_due.js` `eq(acts, 'Done,Snooze to 14:00,Edit,Open the chat', 'sr6 acts')` | Main | MN8 | same as H4 (with B6) |
| H6 | `S/h_edit_due.js` check `K2`: `'A Reminder at its due time posts no message. Its row in Needs you offers Done, Snooze and Edit, and Edit opens the form in the row.'` | canvas note `s1` | SH9 order | Aelita edits the canvas note `s1` in `canvas.json` to "offers Edit, Snooze and Done". Change the K2 string in the same edit. |
| H7 | `S/h_cron.js` `at.buttons.map((b) => b.label).join() === 'Edit,Cancel,Open the Schedule page'` | SlashSchedule | SH8, N | expect `buttons` `'Edit,Cancel the reminder'` and `links` `'Open the Schedule page'` |
| H8 | `S/h_cron.js` `buttons.some((b) => b.isLink && b.href === 'SchedulePage.dc.html'), 'agent card links to the Schedule page'` | SlashSchedule | SH8 | read `links` |
| H9 | `S/h_cron.js` `clickBtn(c, 'Cancel', 0)` (two calls, before `'Canceled · 16:12'` and before `'cancelled agent card lists no future runs'`) | SlashSchedule | N | click `'Cancel the reminder'` |
| H10 | `S/h_cron.js` `at.buttons.length === 1 && at.buttons[0].label === 'Open the Schedule page'` (after cancel) | SlashSchedule | SH8 | expect `buttons.length === 0` and the page link in `links` |
| H11 | `S/h_scope.js` `t.buttons.some(b=>b.isLink && b.label==='Open the Schedule page' && b.href==='SchedulePage.dc.…` | SlashSchedule | SH8 | read `t.links` |
| H12 | `S/h_scope.js` line 26: `ok(last(c).buttons.some(b=>b.label==='Open the Schedule page'),'status card page link')` and `ok(last(c).buttons.some(b=>b.label==='Open the Schedule page'),'act card page link')` | SlashSchedule | SH8 | read `links` in both asserts |
| H13 | `S/h_scope.js` `!last(c).buttons.some(b=>b.label==='Open the Schedule page'),'chat set card no page link'` | SlashSchedule | passes with no meaning after SH8 | check both `buttons` and `links` |
| H14 | `S/h_rev.js` `last(c).buttons[0].label==='Schedule' && true,'B3 button present'` | SlashSchedule | SH12 | select by label: `buttons.some((b) => b.label === 'Schedule')` |
| H15 | `S/h_rev.js` S16 | SlashSchedule | Corrected after the K6 review: the status card holds no page link. "Open the full card" is its main act (L1), framed in the action row (L2) | assert `t.buttons.concat(t.links).some((b) => b.label === 'Open the full card')` (builder H) |
| H16 | `S/h_last.js` `list.groups[0].rows[0].buttons[1].fn()` | SlashSchedule | SH9 (Done, Edit becomes Edit, Done) | select by label (`find((b) => b.label === 'Edit')`). Diagnostic script, not a gate. |
| H17 | `S/h_scn.js` `clickBtn(c, 'Cancel')` (6 calls) | SlashSchedule | N | use the new labels (`Cancel the reminder`, `Cancel the <word>`, `Cancel this run`, `Do not schedule`). Scenario print script, not a gate. |
| H18 | `S/cl/blocks_edit.js` (`'Done,Snooze to 14:00,Edit'`, two asserts) and `S/cl/blocks_edit2.js` (`'Done,Snooze to 14:00,Edit,Open the chat'`) | stale copies of `h_edit_due.js` blocks | H1, H2, H4 | do not run them. Delete them, or mark them stale in the same batch as H. |

Assertions that stay valid:

- `S/h_da.js` `sched.scheduleCard.buttons[1].fn()` (index 1 is still the cancel button).
- `S/h_da.js` `'Edit,Cancel'`: change it to `'Edit,Cancel the reminder'` (DA5, N) in batch B3.
- `S/h_rev.js` `.map(b=>b.label).join()==='Done'` (one button).
- `S/lens/checks.js` D10 to D15: main CTAs stay `<a href>` elements (Q1 decided).

---

## 5. Builder batches

Each batch owns disjoint files. A builder makes every change of a row in one pass: alignment, order, placement, link, primary flag, marker and rename. After each batch, run `node S/lens/checks.js`, the harness files of section 4 and the gate in report mode. The batch is done when they pass.

### 5.1 Act-only components (can start now, in parallel)

- C1: ApplyCard, ScheduleEditForm. Rows AP1 to AP3, AP5, SF1, SF2.
- C2: ResumeBrief, AgentStrip, ResourcePanel. Rows RB1, AS1, AS2, RP1.
- C3: ExternalThread, PageLink, ProgressCard, ResultCard, ResourceRequest, HandoffPicker, ChatHeader. Rows ET1, PL1, PC1, RC1, RR1, HP1, HD1.

### 5.2 Combined passes (S13)

One builder pass per file. Each pass applies the alignment work of this proposal, the status icon and the timestamp change together, with one parity snapshot per file. A pass starts when the status icon and timestamp spec for that file is ready.

- K1 ApprovalCard: AC1, AC2.
- K2 ScheduleCard: SC1.
- K3 ItemCard: IC1 to IC5.
- K4 NeedsRow: NR1 to NR8, NR10.
- K5 StatusBlock: SB1, SB4, SB6 to SB9, SB11.
- K6 SlashSchedule (busy now, wait): SH1 to SH13, SH17. Harness H1, H2, H7 to H17 move with it, through batch H.
- K7 SchedulePage (busy now, wait): PG1, PG3 to PG8. Harness H3 through batch H.
- K8 SlashStatus (busy now, wait): SS1 to SS11, SS13, SS15.

### 5.3 Boards and busy components (wait for the muted-sweep builders)

- C4: AgentChip, HandoffCard. Rows CH1 to CH3, HC1 to HC3.
- B1: Plan, PlanResume, PlanFresh, Team, Invite. Rows PN1 to PN3, PR1 to PR4, PR6, PF1 to PF7, PF9, TM1, TM3, IN1, IN3, IN4. Starts after C1, C3, C4, K1 and K3.
- B2: MissionChat, AgentSession. Rows MC1 to MC5, MC7 to MC12, MC14, MC15, MC17, SE1 to SE3. Starts after C1, C3, C4, K1 and K3.
- B3: DailyAgents, DailyHandoff, SlashPlan, and `S/h_da.js`. Rows DA1 to DA7, DH1, DH2, DH4, DH5, SP1 to SP6, SP8. Starts after C1, C3, C4, K1 and K2.
- B4: DailyDay. Rows DD1, DD5, verify DD2. Starts after K5 and the live Schedule card work.
- H: the harness files that span boards: `S/h_edit_due.js`, `S/h_cron.js`, `S/h_scope.js`, `S/h_rev.js`, `S/h_last.js`, `S/h_scn.js`, `S/cl/blocks_edit.js`, `S/cl/blocks_edit2.js`. One builder, after K6 and K7. Aelita edits the canvas note `s1` (H6) in the same step. H4 and H5 wait for B6.

### 5.4 Separate, owner to confirm

- B6: Main, Rail, Diary. Rows MN1 to MN13, RL1. The rows are listed only. The gate excludes these three files until an owner exists.

### 5.5 Last

- GATE: the checks of section 6 in `S/lens/checks.js`, after all batches except B6. During the batches, run them in report mode only.

---

## 6. Gate

Add the checks to `S/lens/checks.js`. Scope: every board and component in `KD_DIR`, except Main, Rail and Diary (until an owner exists). A0 also skips `Components.dc.html`.

### 6.1 Markers

The builder adds one marker on each act group in the same pass.

| Marker | Group |
|---|---|
| `data-acts="card"` | the action row of a card |
| `data-acts="row"` | the act group of a list row (X1) |
| `data-acts="popover"` | a popover footer row (X2) |
| `data-acts="message"` | a message act row (X3) |
| `data-acts="panel-head"` | a panel header act (X5) |
| `data-acts="form"` | a form submit row (X6) |
| `data-acts="composer"` | the composer row |
| `data-acts="confirm"` | a confirm group; it also carries `role="group" aria-label="Confirm …"` |
| `data-acts="header"` | the act zone of a page header (mandatory) |
| `data-acts="strip"` | an agent chip strip or a chip pill |
| `data-acts="timeline"` | a timeline control |
| `data-acts="chips"` | prompt suggestion chips |
| `data-links="ref"` | a reference link line |
| `data-harness` | a preview harness control or group |

Auto-exempt with no marker: `role="tab"`; groups where each button has `aria-pressed`; buttons with `width:100%` (menus); an inline act or link with a text sibling and no frame; a lone unframed disclosure button with `aria-expanded`.

### 6.2 States

Run the checks on each state:

1. The default mount.
2. Each `stateSets` state (pressed buttons and seeds), as D10 does.
3. From the default mount, each `aria-expanded="false"` button clicked one at a time, each on a fresh mount.
4. Each act that opens a confirm, clicked one at a time on a fresh mount (each rank 5 label, and each act with confirm data).
5. Each sample kind of NeedsRow (blocked, reminder, approval, inbox), ItemCard (blocked, merge, linkupdate, each open and resolved) and ApprovalCard (agent, node).

### 6.3 Checks

A detected act group: an element with one or more direct act children, through `data-sc-host` wrappers. An act child is a `button`, or an `a` with a button frame.

- A0 Classified: each detected act group carries a marker or is auto-exempt. A `data-harness` group fails when it holds an act that is not a harness control (harness control: dashed border, or a label in the harness list of 3.1 item 7).
- A1 Align: on every detected act group, marked or not, except `composer`, `header` and `timeline`. The group and its flex parent have no `justify-content` in {`flex-end`, `end`, `right`, `center`, `space-between`, `space-around`, `space-evenly`}. No `flex-direction:row-reverse`. No `margin-left:auto` or `float:right` on the group or an act. A list row (`data-acts="row"` parent) that holds a text child and the group uses `flex-direction:column`. No sibling text span has `flex-grow` of 1 or more.
- A2 Order: on every detected act group, marked or not. Map each label to a rank with 1.2 (exact label first, then the longest prefix). A bare `Cancel` is rank 1. Skip unknown labels. Fail when the known ranks are not in non-decreasing order.
- A3 Placement: in each state, each card (a `section` with a border radius) holds at most one `data-acts="card"` group. The group is the last visible block of the card. Only these may follow it: `role="status"`, a Receipt host, `data-acts="confirm"`, `data-harness`. The group has no `background` other than the card background and no `border-top`. A `data-links="ref"` line comes before the group, never after it. A card with a `data-links="ref"` line and no framed act in its card group fails.
- A4 Link CTA: an `a` inside a `data-acts="card"` group has the button frame. Each `a` in a `data-links="ref"` line has no frame, color `#1f6f5c` and `text-decoration:underline`. An `a` with `href="#"`, no `data-nav` and no external marker fails when it has an `onClick` or an act label (Pin, New, Edit). A card with no `data-acts="card"` group fails when it holds an `a` that is not inline.
- A5 Primary: for each group in each state, the set of labels with the filled style (`background:#1f6f5c` or `#9a5b12` with `color:#fff`) equals the set from the same group and state in a run with `KD_DIR=S/bk-sw/`. Match groups by file, state and label set. The renames of 1.3 map to their old labels.

### 6.4 Non-vacuity

1. Probes: build synthetic DOM trees in the check and run the same predicates on them. Each probe must fail.
   - P-A0a: an act group with no marker.
   - P-A0b: an Approve and Reject group hidden under `data-harness`.
   - P-A1: a row with `justify-content:space-between`.
   - P-A2: Approve before Reject.
   - P-A3: a card with a tinted action row followed by a text block.
   - P-A4a: a card with a stand-alone text link and no action row.
   - P-A4b: `<a href="#">Pin as page</a>`.
   - P-A4c: a card whose only act is an unframed `<a>` in its action row.
   - P-A5: a group whose filled style moved from Approve to Reject.
2. Floors per marker type: fail when a run sees fewer groups than the floor. Set each floor from the first passing run and record it in the check. Expected order of size: `card` 25 or more, `row` 15, `composer` 10, `header` 8, `confirm` 5, `panel-head` 5, `message` 5, `popover` 2, `form` 1, `harness` 10.
3. Baseline: run the gate with `KD_DIR=S/bk-sw/`. It must fail on A0 (no markers), A1 (for example NR1), A2 (for example AC1) and A3 (for example SC1). Record the baseline failure count in the GATE report.

---

## 7. Decisions

Ulrich rulings: R-ALIGN, R-PLACE, R-LINK, R-SCHED (top of this page).

Aelita decisions (inside the UI preview, no breaking change):

- Q1: a main CTA that opens a page is an `<a href>` with a button frame in the action row (L2).
- Q2: page headers are exceptions with the mandatory marker `data-acts="header"` (3.1).
- A bare `Cancel` is rank 1. Every other cancel takes the verb of its aria text (1.3).
- The composer keeps Send directly after the growing input. Stop sits after Send in every composer (DA6).
- The panel Close button follows the panel title (X5).
- The primary style stays on the same act as today, through an explicit flag at the call site (1.4).
- The Schedule card page link is the main CTA of the Schedule card. Turn cards keep their page link in `links` as a reference link (SB1, SH6, SH8).
- ScheduleCard and the SlashSchedule turn card hide their action row while the edit form is open (SC1, SH4).
- Main, Rail and Diary stay out of the gate until an owner exists.

Record: these rulings need an owning page in `docs/brainstorm/` (or a HANDOFF entry under the UI preview component) when the batches land.

---

## 8. Change list, revision 2

- Q1 decided: framed `<a href>` for main CTAs. Removed all waits for Q1, the option B note and the old link harness rows. RC1 moved into C3.
- Q2 decided: page headers are exceptions with a mandatory `header` marker. Each header row is "M only" in the batch that owns its file (B2).
- B3: added the M column and change type M on every act-group row, including composer and harness rows. Invite moved to B1. DailyDay moved to B4, after the live Schedule card. A0 skips the Components catalog.
- B4: A1 and A2 run on every detected group, marked or not. Added probes P-A0a, P-A0b and P-A4b.
- B5: added gate states (each `aria-expanded="false"` button, each act that opens a confirm, each sample kind) and floors per marker type.
- B6: added `data-acts="confirm"` and `role="group" aria-label="Confirm …"` to IC4, NR2, SB8 (was SB7) and MC8.
- B7: primary flag rule at the call site, never on shared `override`/`discard`. The five index rules are listed. ItemCard removed from that list.
- B8: added A5 (filled style equals the bk-sw run).
- B9: ScheduleCard hides its action row while `hasForm` (also the SlashSchedule turn card).
- A3: at most one card group per card per state.
- B10: rank 5 cancels renamed (Cancel the reminder, Cancel the <word>, Cancel this run). Receipt-writing declines renamed to Do not schedule and Do not retire. The bare Cancel list is explicit.
- B11: precedence rule in 1.2. Rechecked PN1, PR2 and PF6 (no change). PF4 changed: Open the project page, Not now, Binding added, attach it.
- S1: table fixes (columns, AC2 padding, IC3 flag, counts recomputed).
- S2: column flex for NR1, AS1, SH3, SH5, and the A1 list-row rule.
- S3: SB1 and SH6 are framed `<a>` in the action row. In RC1, the session link is the main CTA, and chat and agent page links go to the reference link line. L2 does not apply in X1 rows.
- S5: B1 to B3 start after C1, C3, C4 and the needed K passes.
- S6: added `S/h_scope.js` line 26, `h_edit_due` K2 with the canvas note, the stale `S/cl/blocks_edit*.js` copies, `S/h_scn.js`, and the H15 guard. The page link always stays in `links`.
- S7: `type="button"` for TM1, RL1, NR8 and SB11 (was SB10).
- S8: ResourceRequest is a decision card. "Send summary to Daily" stays an X3 row in PlanFresh and PlanResume.
- S9: "secondary link line" is now "reference link line", with its style (body size, `#1f6f5c`, underline). A4 checks it.
- S11: label lookup is exact label first, then the longest prefix.
- S12: MC5 uses a `{ primary: true }` object as the fifth tuple element.
- S13: combined passes K1 to K8 for the files with status icon and timestamp work. Act-only files stay in C1 to C3. Main, Rail and Diary are listed only and excluded from the gate.
- R-SCHED: the Schedule card rule (Passed and Next) was added, and SB1 and SH3 to SH9 were re-inventoried from the live files.
- HandoffPicker: added HP1 (`box-sizing:border-box` on the row base style; fixes the 28px clip at 760px).
- The gate batch is renamed GATE.
- Fix after the C1 to C3 review: the single-act exception is removed. A card with one act frames it as the main CTA in the action row. The reference link line exists only next to a framed act (L2, RC1, SH4, SH8, A3, A4, probe P-A4c).
