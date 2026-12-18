# Definition of Ready: patterns and sources

Research notes for the DoR workshop game. All pages below were opened and read on 2026-12-18. Quotes are short and were checked against the page text. Two sites blocked that check (Agile Alliance and Age of Product), so their quotes come from a single read through a fetch tool. Pages that could not be opened are not cited.

## 1. Where DoR comes from

**It is not in the Scrum Guide.** The Scrum Guide (2020) never uses the term "Definition of Ready". It says only this: "Product Backlog items that can be Done by the Scrum Team within one Sprint are deemed ready for selection in a Sprint Planning event." ([Scrum Guide](https://scrumguides.org/scrum-guide.html))

**It came from the Scrum community around 2008.** Agile Alliance dates the first mentions to early 2008 and the first formal description to October 2008. It says the criteria are "generally based on the INVEST matrix". It names two benefits: the team avoids starting work with no clear completion criteria, and the team gets an agreement that lets it "push back" on unclear features. ([Agile Alliance glossary](https://www.agilealliance.org/glossary/definition-of-ready/)) The Scrum patterns site credits Richard Kronfält with the first formal description, in a 2008 post on "Ready-ready". ([Scrum patterns: Definition of Ready](https://sites.google.com/a/scrumplop.org/published-patterns/value-stream/product-backlog/definition-of-ready))

**The 3 C's (Ron Jeffries, 2001).** A story is Card, Conversation, Confirmation. "The card does not contain all the information that makes up the requirement." "The card is a token representing the requirement." The details come from conversation. The confirmation is the acceptance test. ([Ron Jeffries](https://ronjeffries.com/xprog/articles/expcardconversationconfirmation/))

**INVEST (Bill Wake, 2003).** Independent, Negotiable, Valuable, Estimable, Small, Testable. On Negotiable: "It is not an explicit contract for features." Details are "co-created by the customer and programmer during development". ([Bill Wake, XP123](https://xp123.com/articles/invest-in-good-stories-and-smart-tasks/))

**Atlassian.** DoR is the set of criteria that tells if a backlog item is ready for a sprint. Atlassian builds it on INVEST. It also lists what the team must know first: target customers, goals, required tasks, technical requirements ("Do they understand the technical approach or solution? Can you test it?"), time estimates, and the definition of done. It quotes its coach Mark Cruth: "the DoR is created for the team, by the team". ([Atlassian: Definition of Ready](https://www.atlassian.com/agile/project-management/definition-of-ready)) Atlassian says of user stories: "They don't go into detail. Requirements are added later, once agreed upon by the team." ([Atlassian: User stories](https://www.atlassian.com/agile/project-management/user-stories))

**Scrum.org.** Joanna Płaskonka (2023) says the Scrum Guide does not mention DoR, so it is an optional, complementary practice. She warns that it "can be weaponized". ([Scrum.org: Ready or Not?](https://www.scrum.org/resources/blog/ready-or-not-demystifying-definition-ready-scrum)) Ian Mitchell (2017) offers INVEST as a DoR. He says refinement must make the scope and probable size of an item clear, and no more: "Any more refinement than that is waste, while any less will not be enough." ([Scrum.org: Walking Through a Definition of Ready](https://www.scrum.org/resources/blog/walking-through-definition-ready))

**Mountain Goat Software (Mike Cohn).** The warning: with strict rules, "the definition of ready becomes a huge step towards a sequential, stage-gate approach". A stage gate is "another way of describing a waterfall process". The advice: "Favor guidelines rather than rules on your Definition of Ready." ([Mountain Goat: The Dangers of a Definition of Ready](https://www.mountaingoatsoftware.com/blog/the-dangers-of-a-definition-of-ready))

**Kanban.** Kanban has a commitment point: "The point at which the decision is made to start activities to deliver a work item." Before it, items are options, and many get discarded. The guide talks about "pull criteria" and items that fulfil the "ready for delivery" criteria. It does not use the term "Definition of Ready". ([Kanban University: Official Guide v2.1](https://kanban.university/kanban-guide/)) Agile Alliance gives the same idea: the commitment point is where a team "agrees to do a specific work item". Explicit policies should be "sparse, simple, well-defined, visible, always applied". ([Agile Alliance: Kanban](https://www.agilealliance.org/glossary/kanban/)) John Coleman lists "Exit criteria or entry criteria per column" as an example of an explicit policy. ([Scrum.org: Definition of Workflow in Kanban](https://www.scrum.org/resources/blog/definition-workflow-kanban))

**Shape Up (Basecamp).** Work is shaped before a team gets it. Shaping must hit "the right level of abstraction: not too vague and not too concrete". Wireframes are too concrete: "they define too much detail too early". Words are too abstract: "nobody knows what it means". Shaped work is rough, solved and bounded. ([Shape Up: Principles of Shaping](https://basecamp.com/shapeup/1.1-chapter-02)) A fat marker sketch is "a sketch made with such broad strokes that adding detail is difficult or impossible". ([Shape Up: Find the Elements](https://basecamp.com/shapeup/1.3-chapter-04)) A pitch has five parts: Problem, Appetite, Solution, Rabbit holes, No-gos. Appetite is how much time the team wants to spend, not an estimate. ([Shape Up: Write the Pitch](https://basecamp.com/shapeup/1.5-chapter-06))

**Last responsible moment.** Mary and Tom Poppendieck define it as "the moment at which failing to make a decision eliminates an important alternative". Quoted by Jeff Atwood. ([Coding Horror](https://blog.codinghorror.com/the-last-responsible-moment/))

**Just enough, just in time.** "Not everything in the product backlog deserves the same level of detail." Items far away stay light. Items coming soon get refined. ([Mountain Goat: Just in Time and Just Enough](https://www.mountaingoatsoftware.com/articles/writing-the-product-backlog-just-in-time-and-just-enough))

## 2. Published DoR checklists

**Scrum.org, Joanna Płaskonka** ([source](https://www.scrum.org/resources/blog/ready-or-not-demystifying-definition-ready-scrum)):
- "Product Backlog Item is INVEST"
- "Acceptance criteria defined"
- "Estimated (when the team is using estimation techniques)"
- "Not bigger than <put_your_constraint_here>"
- "External dependencies identified and resolved if possible"

**Scrum patterns, "Definition of Ready"** ([source](https://sites.google.com/a/scrumplop.org/published-patterns/value-stream/product-backlog/definition-of-ready)):
- "The work is immediately actionable by the team."
- "The planned deliverable has value."
- "The Product Owner and the Development Team have discussed it."
- "The Development Team has estimated it."
- "It is testable, and the Product Owner has specified tests for it."
- "The Scrum Team has sized the pieces appropriately"

**Mountain Goat Software, Mike Cohn's example DoR** ([source](https://www.mountaingoatsoftware.com/blog/the-dangers-of-a-definition-of-ready)):
- Acceptance criteria "have been fully identified for the story".
- "The story has been estimated and is under a certain size." The limit is often about half the team's velocity.
- The designer "has mocked up, or even fully designed, any screens affected by the story".
- "All external dependencies have been resolved".

Cohn has no objection to the size rule. He accepts the dependency rule for teams that have been let down before. He rewrites the mockup rule: rough mockups are "just far enough along that the team can resolve remaining open issues during the iteration".

**Atlassian, example for a bug fix** ([source](https://www.atlassian.com/agile/project-management/definition-of-ready)): the team finds it actionable, shares one understanding of it, knows its value, has set criteria and a timeline, and believes it is testable.

**Xebia, Serge Beaumont** ([source](https://xebia.com/blog/the-definition-of-ready/)): three questions. Why (goals, context, value). What (outcome). How (implementation strategy, cost, small enough). The single test: "READY is when the team says: "Ah, we get it"".

**Roman Pichler** ([source](https://www.romanpichler.com/blog/the-definition-of-ready/)): a ready item is clear, feasible and testable. Rule of thumb: three to five acceptance criteria per story. It should be clear "what the user interface design roughly looks like". Put the design on a piece of paper and attach it.

## 3. Anti-patterns

**DoR as a gate.** A rule that something must be 100% done before work starts turns the process into waterfall. Cohn's example of a bad rule: "Each story must be accompanied by a detailed mock up of all new screens before we start work." ([Mountain Goat](https://www.mountaingoatsoftware.com/blog/the-dangers-of-a-definition-of-ready))

**DoR as a contract or weapon.** Warning signs from Płaskonka: "Paralysis during Sprint Planning", "Blaming games and upholding silos", "DoR owned by Product Owner or Analyst only", "once ready no changes allowed". ([Scrum.org](https://www.scrum.org/resources/blog/ready-or-not-demystifying-definition-ready-scrum)) Stefan Wolpers calls DoR "training wheels" and says to remove them as soon as possible. ([Age of Product](https://age-of-product.com/product-backlog-anti-patterns/))

**Over-specified tickets.** Too much detail wastes time, and developers may feel "artificially constrained". ([Mountain Goat: How Detailed Should a User Story Be?](https://www.mountaingoatsoftware.com/blog/how-to-add-the-right-amount-of-detail-to-user-stories)) "Work that's too fine, too early commits everyone to the wrong details." ([Shape Up](https://basecamp.com/shapeup/1.1-chapter-02))

**The "how" written into the issue.** Acceptance criteria "must use simple language and be non-implementation specific". "If technical details appear in ACs, your story may be too technical to begin with." ([GOV.UK technology blog](https://technology.blog.gov.uk/2015/03/04/creating-better-acceptance-criteria-for-user-stories/)) "Fully specifying the How? would lead you back to waterfall". ([Xebia](https://xebia.com/blog/the-definition-of-ready/)) Acceptance criteria describe what must be true, "not every implementation step". ([Mountain Goat: Acceptance Criteria](https://www.mountaingoatsoftware.com/agile/user-stories/acceptance-criteria))

**Under-specified tickets.** Too little detail means the team spends the sprint asking questions, builds the wrong thing, and estimates badly. ([Mountain Goat](https://www.mountaingoatsoftware.com/blog/how-to-add-the-right-amount-of-detail-to-user-stories)) "When a project is defined in a few words, nobody knows what it means." ([Shape Up](https://basecamp.com/shapeup/1.1-chapter-02))

**Tasks and code details planned up front that turn out wrong.** No source I read talks about wrong class or method names in tickets. The closest is Shape Up on imagined tasks: "Splitting the project into tasks up front is like putting the pitch through a paper shredder." "Teams discover tasks by doing real work." The details found during the work "make up the true bulk of the project". ([Shape Up: Hand Over Responsibility](https://basecamp.com/shapeup/3.1-chapter-09))

**Too many spikes.** "Overusing spikes is a common mistake." ([Mountain Goat: Spikes](https://www.mountaingoatsoftware.com/blog/spikes))

## 4. What open source projects ask for

**GitLab, bug template** ([source](https://gitlab.com/gitlab-org/gitlab/-/raw/master/.gitlab/issue_templates/Bug.md)): Summary. Steps to reproduce. Example Project. What is the current bug behavior? What is the expected correct behavior? Relevant logs and/or screenshots. Output of checks. Possible fixes (optional: link to the line of code).

**GitLab, feature proposal template** ([source](https://gitlab.com/gitlab-org/gitlab/-/raw/master/.gitlab/issue_templates/Feature%20proposal%20-%20detailed.md)): Release notes. Problem to solve. Intended users. User experience goal. Proposal. Further details. Permissions and Security. Documentation. Availability & Testing. Available Tier. Feature Usage Metrics. What does success look like, and how can we measure that? Links / references.

**Django** ([source](https://docs.djangoproject.com/en/dev/internals/contributing/bugs-and-features/)): Bugs: "Do write complete, reproducible, specific bug reports." A clear description, steps to replicate, and debug information (code snippets, test cases, backtraces, screenshots). A small test case is best. Features: say what is missing and "how you'd like to see it implemented", explain why, and give a minimal use case. Features are discussed before any ticket is made.

**Mozilla (Firefox)** ([source](https://bugzilla.mozilla.org/page.cgi?id=bug-writing.html)): Summary. Component (required). Steps to reproduce ("the most important part of any bug report"). Expected results. Actual results. Version, OS, build ID. Facts kept apart from guesses.

**Linux kernel** ([source](https://docs.kernel.org/admin-guide/reporting-issues.html)): kernel version (latest, unpatched), distribution, how to reproduce, build config and kernel log, error output. For a regression: last working version and first broken version, or the commit.

**Chromium** ([source](https://www.chromium.org/for-testers/bug-reporting-guidelines/)): tested on latest build. High-level problem description. Detailed steps. Expected behaviour. Result in other browsers. Screenshots. A simplified test case.

**The pattern.** Bug reports ask for facts: where, steps, expected, actual, version. Feature requests ask for problem, user and why. None of the bug templates require a solution. GitLab's "Possible fixes" is optional. Django asks for an implementation idea, but only as a start for discussion.

## 5. Readiness as a range

**Plain answer.** I found no source that draws DoR as a band with a MUST line and a CAN line. Every published DoR I read is a yes/no list. The game's model is new, as far as these sources go.

Sources that come close:
- **Too vague, right, too concrete.** Shape Up names three zones. The right one is "not too vague and not too concrete". ([Shape Up](https://basecamp.com/shapeup/1.1-chapter-02))
- **Goldilocks.** Too little and too much detail are both wrong: "we want detail that is just right". Start with too little and add. ([Mountain Goat](https://www.mountaingoatsoftware.com/blog/how-to-add-the-right-amount-of-detail-to-user-stories))
- **Guidelines, not rules.** Cohn says to rewrite hard rules as softer guidelines. ([Mountain Goat](https://www.mountaingoatsoftware.com/blog/the-dangers-of-a-definition-of-ready))
- **Detail follows priority.** DEEP says a backlog is "Detailed appropriately": "higher-priority items are described in more detail than lower-priority ones". ([Roman Pichler: DEEP](https://www.romanpichler.com/blog/make-the-product-backlog-deep/))
- **Detail differs per story.** "the detail level needed must be determined per user story". ([Xebia](https://xebia.com/blog/the-definition-of-ready/)) Teams new to a domain need more detail. Later they need less. ([Roman Pichler](https://www.romanpichler.com/blog/the-definition-of-ready/))
- **Stages.** Bob Galen's 4 R's: Raw, Refined, Reviewed, Ready. "It could take one or fifty steps to get there." ([Velocity Partners](https://velocitypartners.net/blog/2015/10/13/user-stories-ready-set-go/))
- **A picture, not a checklist.** Example mapping shows readiness on the table. Many red question cards: "we still have a lot to learn about this story". Many blue rule cards: "this story is big and complicated". ([Matt Wynne, Cucumber](https://cucumber.io/blog/bdd/example-mapping-introduction/))

## 6. Technical detail: in the ticket or left to the developer

**Default: leave the how to the developer.** "Designers and programmers need room to apply their own judgement and expertise." ([Shape Up](https://basecamp.com/shapeup/1.1-chapter-02)) A good item should "leave room for discussion regarding its optimal implementation". ([Scrum.org, Ian Mitchell](https://www.scrum.org/resources/blog/walking-through-definition-ready)) LeSS says to clarify items until they are ready "without further "what" questions". The bar is the what, not the how. ([LeSS](https://less.works/less/framework/product-backlog-refinement))

**The team must still understand the approach.** Atlassian asks: "Do they understand the technical approach or solution?" ([Atlassian](https://www.atlassian.com/agile/project-management/definition-of-ready)) Xebia puts an "Implementation Strategy" in its How question, but not a full spec. ([Xebia](https://xebia.com/blog/the-definition-of-ready/))

**Technical notes go in their own section.** GOV.UK keeps technical details out of acceptance criteria: "leave them for the technical notes section of the card". ([GOV.UK](https://technology.blog.gov.uk/2015/03/04/creating-better-acceptance-criteria-for-user-stories/))

**Known facts that save research are welcome.** VMware Tanzu lists details that architects and developers add while writing stories: "Specific table name within a database", "An existing service that can be reused", "Link to code snippets or where to find similar code in the codebase to reuse". These are hints about what exists, not a prescribed design. ([VMware Tanzu](https://blogs.vmware.com/tanzu/collaboration-when-writing-stories-for-a-thin-slice/))

**Some teams put a plan in the issue.** GitLab's implementation issue template has "Why are we doing this work", "Relevant links", "Non-functional requirements" (documentation, feature flag, performance, testing), "Implementation plan" ("Steps and the parts of the code that will need to get updated") and "Verification steps". The plan is filled in during refinement. ([GitLab implementation template](https://gitlab.com/gitlab-org/gitlab/-/raw/master/.gitlab/issue_templates/Implementation.md)) Shape Up says the opposite: "The team is going to define their own tasks and their own approach to the work." ([Shape Up](https://basecamp.com/shapeup/3.1-chapter-09)) The sources disagree here.

**Spikes: only for excess uncertainty.** A spike is time-boxed research. "The best use of a spike is to reduce excess uncertainty." ([Mountain Goat: Spikes](https://www.mountaingoatsoftware.com/blog/spikes))

**Design docs: for ambiguous designs, and even they stay rough.** Write one when the solution is ambiguous. Sketch APIs and data storage, but do not "copy-paste formal interface or data definitions into the doc". "Design docs should rarely contain code". Full schemas go out of date fast. ([Malte Ubl: Design Docs at Google](https://www.industrialempathy.com/posts/design-docs-at-google/))

**RFCs: for non-trivial or cross-team work.** Companies use them for projects that are large or that touch many teams, or for API changes. ([Gergely Orosz, The Pragmatic Engineer](https://blog.pragmaticengineer.com/rfcs-and-design-docs/)) Python does the same: "Most enhancements and bug fixes don't need a PEP". A PEP holds motivation, specification, rationale, backwards compatibility and a reference implementation. ([PEP 1](https://peps.python.org/pep-0001/))

**ADRs: record the decision, outside the ticket.** One short file per significant decision: Title, Context, Decision, Status, Consequences. It lives in the repository. ([Michael Nygard](https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions))

**Summary.** No source I read says a ticket should hold class names, method signatures or SQL. Detailed contracts and schemas belong in a design doc, RFC or the code, and the ticket links to them. Even design docs are told not to hold full interface or schema definitions.

## Candidate cards

Examples use a made-up library loan system. Verdicts: must have, nice to have, too detailed. "No source, my judgment" means no page I read covers the card.

### Business axis (vague to detailed)

| Card | Plain explanation | Example | What sources tend to say |
|---|---|---|---|
| One-line title | A short name for the work. | "Make export better" | Must have, but not enough alone. Shape Up: a few words is too abstract. |
| Who has the problem | The user or role affected. | "Librarians at the front desk" | Must have. Atlassian (target customers), GitLab (Intended users). |
| The problem today | What goes wrong now. | "The loan export has no due dates" | Must have. Shape Up pitch (Problem), GitLab (Problem to solve). |
| Why it matters | The value of fixing it. | "Staff retype 200 due dates a week" | Must have. INVEST (Valuable), Xebia (Why), Django. |
| Scope and no-gos | What is in and what is out. | "CSV only. No PDF." | Must have. Shape Up (No-gos). |
| Size or time limit | How big it may be. | "At most 3 days" | Must have. Mountain Goat (size limit), Shape Up (appetite), INVEST (Small). |
| Expected behaviour | What should happen when done. | "Export has one row per loan with a due date" | Must have. GitLab, Mozilla, Chromium. |
| Current behaviour and steps | For bugs: what happens now and how to see it. | "Click Export on Loans. File has no due date." | Must have for bugs. Mozilla, Django, GitLab. |
| Acceptance criteria | Checks that prove it works. | "3 loans give 3 rows and a due date column" | Must have. Scrum.org, Mountain Goat, Pichler (3 to 5 per story). |
| Business rules | Rules the feature must follow. | "Overdue loans are in. Returned loans are out." | Must have. Wynne (rule cards). |
| Example cases | Concrete examples of a rule. | "A loan renewed twice shows the latest date" | Nice to have. Wynne (example cards). |
| Outside dependencies | Things another team must deliver. | "Needs the date format from the catalogue team" | Must have. Scrum.org, Mountain Goat, Scrum patterns. |
| Open questions | What nobody can answer yet. | "Are archived members included?" | Must be listed and few. Wynne (question cards). |
| Roles and permissions | Who may use it. | "Only the staff role can export" | Nice to have. GitLab (Permissions and Security). |
| Success measure | How we see it helped. | "Retyping requests drop to zero" | Nice to have. GitLab (What does success look like). |
| Rough screen sketch | A hand sketch of the screen. | "Box sketch: Export button above the table" | Nice to have. Pichler (design on paper), Shape Up (fat marker sketch), Mountain Goat (rough mockups). |
| Every edge case | All rare cases listed up front. | "Member with zero loans, 50,000 loans, deleted member" | Too detailed. Mountain Goat: documenting every rule early is waste. |
| Exact UI text | The final wording on screen. | "Button says: Export loans (CSV)" | No source, my judgment: nice to have at most. |
| Button placement | The exact spot of each control. | "Top right, 16 px from the edge" | Too detailed. Shape Up: wireframes are too concrete. |
| Pixel design | Finished mockup of all screens. | "Final mockup with colours and spacing" | Too detailed as a rule. Mountain Goat, Shape Up. |

### Technical axis (vague to detailed)

| Card | Plain explanation | Example | What sources tend to say |
|---|---|---|---|
| "Some backend change" | A hint that code must change. | "Backend change needed" | Too vague. No source, my judgment. |
| Affected system or app | Which product or service. | "Library web app, not the mobile app" | Must have. Mozilla (the Component field is required). |
| Version and environment | For bugs: where it was seen. | "Version 4.2, Firefox, staging" | Must have for bugs. Mozilla, Linux kernel, Chromium. |
| Affected area of code | The module or part involved. | "The loan export module" | Nice to have. GitLab (Possible fixes is optional), VMware Tanzu. |
| Technical approach, one line | The rough way to solve it. | "Add a field to the export job. No new service." | Must have. Atlassian (team understands the approach), Xebia (implementation strategy). |
| Non-functional limits | Speed, load or security needs. | "50,000 loans must export within 30 s" | Nice to have. GitLab (Non-functional requirements), Pichler (constraint cards). |
| Things to reuse | Existing services or code that help. | "Reuse the date formatter service" | Nice to have. VMware Tanzu. |
| Risks and rabbit holes | Known traps, with a way around. | "Time zones. Use library local time." | Nice to have. Shape Up (Rabbit holes), Scrum.org (risk questions). |
| Link to spike, ADR or design doc | A pointer to a decision made elsewhere. | "See ADR 12: CSV streaming" | Nice to have, for big or unclear work. Mountain Goat, Nygard, Ubl, Orosz. |
| Named API endpoints | The endpoints to add or change. | "GET /loans/export" | No source, my judgment: nice to have when another team uses the API. Ubl: sketch APIs in the design doc. |
| Request and response fields | The fields going in and out. | "Response adds due_date as an ISO date" | No source, my judgment: nice to have for shared contracts. Ubl: no full interface definitions. |
| Database tables | Tables read or changed. | "Reads loans and members" | Nice to have when already known. VMware Tanzu. |
| Test cases to write | Named tests the work needs. | "Test: renewed loan shows the latest date" | Nice to have. GitLab (Testing), Django (small test case for bugs). |
| Rollout and migration plan | Flags, backfills and release steps. | "Behind a flag. Backfill old loans first." | Nice to have. GitLab (Feature flag). Migration: no source, my judgment. |
| Implementation steps | An ordered list of code changes. | "1. Add column to query. 2. Add to CSV writer." | Sources disagree. GitLab asks for it. Shape Up says the team writes its own tasks. |
| Column names and types | Exact schema details. | "loans.due_date DATE NOT NULL" | Too detailed. No DoR source. Ubl: schema copies go out of date. |
| Class names | The classes to create or edit. | "LoanExporter" | Too detailed. No source, my judgment. Shape Up: teams discover tasks by doing the work. |
| Service or model methods | The methods to add. | "Loan#due_date_for_export" | Too detailed. No source, my judgment. |
| Method signatures | Arguments and return types. | "export(loans, format) returns String" | Too detailed. No source, my judgment. INVEST: a story is not a contract. |
| SQL or code snippets | Ready code in the ticket. | "SELECT ... FROM loans JOIN members" | Too detailed. Ubl: even design docs rarely hold code. VMware Tanzu allows a link to code to reuse. |
