// The card deck. Each card is one thing a person can write in an issue.
//
// How the deck was picked is written down in research/cards.md.
// seen:  share of 108 real issues that had this in the body (percent). null = not counted.
// guess: a rough position from vague (0) to detailed (100). Only the pretend
//        teammates in practice mode use it. Real players never see it.
// core:  in the deck by default. The facilitator can switch any card on or off.
// All examples are made up.

export const AXIS_NAMES = { biz: 'Business', tech: 'Technical' };

export const BUILTIN_CARDS = [
  // ---- Business: what and why ----
  { id: 'b-who', axis: 'biz', name: 'Who needs it', hint: 'The person or role with the problem.', example: 'The trader on duty.', seen: 39, guess: 12, core: true },
  { id: 'b-want', axis: 'biz', name: 'Wanted result', hint: 'What should be true when this is done.', example: 'The report opens on last week by default.', seen: 84, guess: 16, core: true },
  { id: 'b-why', axis: 'biz', name: 'Why it matters', hint: 'What it costs to leave it as it is.', example: 'A late bid means the plant sells nothing that day.', seen: 83, guess: 20, core: true },
  { id: 'b-now', axis: 'biz', name: 'What happens today', hint: 'How it works, or fails, right now.', example: 'Today the invoice shows the fee in the wrong currency.', seen: 79, guess: 26, core: true },
  { id: 'b-repro', axis: 'biz', name: 'Steps to reproduce', hint: 'Click by click, how to see the bug.', example: '1. Open the invoice list. 2. Pick no dates. 3. Press Search.', seen: 17, guess: 40, core: true },
  { id: 'b-numbers', axis: 'biz', name: 'Real example numbers', hint: 'One real case with dates and amounts.', example: 'Week 14, price area North: volume is off by 3.2 MWh.', seen: 37, guess: 44, core: true },
  { id: 'b-open', axis: 'biz', name: 'Open questions listed', hint: 'What nobody knows yet, written down.', example: 'Not checked: does the exchange accept a price of zero?', seen: 20, guess: 46, core: true },
  { id: 'b-done', axis: 'biz', name: 'Done-when checklist', hint: 'A list you can tick off to say it is finished.', example: '[ ] A price of 0 can be saved and is sent as 0.', seen: 55, guess: 52, core: true },
  { id: 'b-scope', axis: 'biz', name: 'What is left out', hint: 'Things this issue will not do.', example: 'Not included: the monthly report.', seen: 47, guess: 56, core: true },
  { id: 'b-edge', axis: 'biz', name: 'Edge cases', hint: 'The odd cases and what should happen in each.', example: 'A 25-hour day: the extra hour gets its own bid.', seen: 19, guess: 66, core: true },
  { id: 'b-rule', axis: 'biz', name: 'Business rule or formula', hint: 'The exact rule the system must follow.', example: 'Fee = volume x daily rate x 0.4 %.', seen: 16, guess: 72, core: true },
  { id: 'b-place', axis: 'biz', name: 'Where buttons go', hint: 'Which page, and where on the page.', example: 'A Send button to the right of Save, above the table.', seen: 12, guess: 82, core: true },
  { id: 'b-text', axis: 'biz', name: 'Exact screen text', hint: 'The words on labels, buttons and messages.', example: 'Button says "Send bid". Error says "Price is missing".', seen: 8, guess: 88, core: true },
  { id: 'b-pixel', axis: 'biz', name: 'Exact layout and colours', hint: 'A finished design: sizes, spacing, colours.', example: 'Table rows 32 px high, late bids in red #d33.', seen: 3, guess: 96, core: true },
  { id: 'b-links', axis: 'biz', name: 'Related issues linked', hint: 'The parent, the blockers, the follow-ups.', example: 'Part of #812, blocked by #790.', seen: 59, guess: 30, core: false },
  { id: 'b-deadline', axis: 'biz', name: 'Deadline or priority', hint: 'When it is needed and how urgent it is.', example: 'Must be live before the new price areas on 1 March.', seen: 7, guess: 32, core: false },
  { id: 'b-alt', axis: 'biz', name: 'Other options rejected', hint: 'What was thought about and dropped, and why.', example: 'Rejected: raising the limit. It only moves the problem.', seen: 15, guess: 62, core: false },
  { id: 'b-mock', axis: 'biz', name: 'Sketch or mockup', hint: 'A rough drawing of the screen.', example: 'A photo of a whiteboard drawing of the new page.', seen: 5, guess: 76, core: false },

  // ---- Technical: how ----
  { id: 't-system', axis: 'tech', name: 'Which app or system', hint: 'Where the change is made, in plain words.', example: 'This is in the trading backend, not the portal.', seen: 11, guess: 10, core: true },
  { id: 't-area', axis: 'tech', name: 'Area of the code', hint: 'The part of the code, without naming files.', example: 'The invoice export code.', seen: 13, guess: 22, core: true },
  { id: 't-ext', axis: 'tech', name: 'Other systems involved', hint: 'Outside services or libraries this touches.', example: 'The order API at the exchange answers with a timeout.', seen: 44, guess: 30, core: true },
  { id: 't-approach', axis: 'tech', name: 'Rough approach', hint: 'One or two lines on how to solve it.', example: 'Add a field to the export job. No new service.', seen: null, guess: 34, core: true },
  { id: 't-cause', axis: 'tech', name: 'Root cause found', hint: 'Why the bug happens, already worked out.', example: 'The date range starts 1 January, so week 1 is turned around.', seen: 20, guess: 42, core: true },
  { id: 't-api', axis: 'tech', name: 'Named API endpoints', hint: 'The address and verb of each call.', example: 'GET /api/v3/area-prices', seen: 18, guess: 50, core: true },
  { id: 't-tables', axis: 'tech', name: 'Database tables', hint: 'Which tables are read or changed.', example: 'Reads bid_rounds, writes to sent_bids.', seen: 10, guess: 58, core: true },
  { id: 't-file', axis: 'tech', name: 'Named files', hint: 'File paths to open.', example: 'app/services/bid_curve_builder.rb', seen: 62, guess: 60, core: true },
  { id: 't-flag', axis: 'tech', name: 'Config or flag names', hint: 'Settings and switches by name.', example: 'Behind the flag auto_bid_send, off by default.', seen: 26, guess: 62, core: true },
  { id: 't-tests', axis: 'tech', name: 'Tests to write', hint: 'Which tests must exist when it is done.', example: 'A test that pins the default range on 1 January.', seen: 19, guess: 66, core: true },
  { id: 't-class', axis: 'tech', name: 'Class names', hint: 'Classes or modules by name.', example: 'InvoiceLineBuilder owns the rounding.', seen: 41, guess: 70, core: true },
  { id: 't-columns', axis: 'tech', name: 'Column names and types', hint: 'New or changed columns, with their type.', example: 'bid_rounds.confirmed_at, timestamp, can be empty.', seen: 16, guess: 76, core: true },
  { id: 't-method', axis: 'tech', name: 'Service/Model methods', hint: 'Methods by name.', example: 'VolumeRollup#sum_for_day treats empty as 0.', seen: 31, guess: 78, core: true },
  { id: 't-plan', axis: 'tech', name: 'Step-by-step plan', hint: 'The order to do the work in.', example: '1. Add the column. 2. Fill old rows. 3. Switch the report.', seen: 32, guess: 86, core: true },
  { id: 't-code', axis: 'tech', name: 'Code or SQL snippet', hint: 'Real code pasted into the issue.', example: 'A pasted method with the faulty line marked.', seen: 17, guess: 94, core: true },
  { id: 't-trace', axis: 'tech', name: 'Error message or trace', hint: 'The error text as the system printed it.', example: 'NoMethodError in the nightly report at 02:10.', seen: 9, guess: 36, core: false },
  { id: 't-perf', axis: 'tech', name: 'Speed numbers', hint: 'Measured time or load, today and wanted.', example: 'The page takes 14 s today. It should take under 2 s.', seen: 11, guess: 48, core: false },
  { id: 't-job', axis: 'tech', name: 'Job schedule time', hint: 'Which background job, and when it runs.', example: 'BidSendJob runs at 10:30 and 11:30.', seen: 19, guess: 56, core: false },
  { id: 't-fields', axis: 'tech', name: 'Request/response fields', hint: 'The names and types of what is sent and returned.', example: 'Returns { area: text, price: number, hour: 0 to 23 }.', seen: 11, guess: 68, core: false },
  { id: 't-deploy', axis: 'tech', name: 'Rollout steps', hint: 'How it gets to production, in order.', example: 'Run the migration, then turn the flag on for one plant.', seen: 6, guess: 74, core: false },
  { id: 't-line', axis: 'tech', name: 'File and line number', hint: 'The exact line to change.', example: 'hourly_report.rb:83', seen: 20, guess: 84, core: false },
  { id: 't-sig', axis: 'tech', name: 'Method arguments', hint: 'The full shape of a method: name, inputs, output.', example: 'sum_for_day(plant, date, round: true) returns a number.', seen: 4, guess: 92, core: false },
];

export const DEFAULT_DECK = BUILTIN_CARDS.filter((c) => c.core).map((c) => c.id);
