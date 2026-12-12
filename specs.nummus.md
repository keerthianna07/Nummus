Nummus --- Project Specification & Tech Stack
1. Project Overview & Tech Stack
Project Overview
Build Nummus, a full-stack personal deadline and money-at-risk
tracker. Nummus helps users prevent avoidable financial losses by
keeping important money-related dates---free-trial cancellation
deadlines, product return windows, gift-card expiry dates, and warranty
periods---in one clear dashboard.

The core product question is:
What is about to cost me money, and by when?

Users can add an item with a category, title, amount at stake, and
either a fixed deadline or a start date plus a duration. The application
calculates derived deadlines, prioritizes items by urgency, and shows
the total amount currently at risk. When an item is handled---such as a
trial being cancelled, an item being returned, or a gift card being
used---the user can mark it handled. The application records the amount
as money saved and removes the item from the active risk queue.

The first release is intentionally focused on a single-user,
no-authentication experience. Do not add authentication, email
reminders, push notifications, payment processing, subscription
detection, or external integrations in this scope.
Problem Context
Money-related deadlines are scattered across emails, receipts, retailer
policies, wallets, and account pages. Nummus consolidates these dates
into one actionable list.

The README may describe the consumer problem using cautious, attributed
language: - Roughly half or more of surveyed American consumers report
having paid for a free trial they forgot to cancel; survey estimates
vary by methodology. - Complicated return policies can contribute to
consumers keeping unwanted purchases past the return window. - A
substantial share of consumers report holding unused gift cards or
vouchers.

Treat these as contextual survey findings, not as guarantees or
universal statistics. Attribute each statistic to its original source
and preserve the source's methodology and geography when quoting a
precise figure. Do not present the estimates as Nummus product metrics.
Tech Stack
Frontend: React 19, Vite, JavaScript, Tailwind CSS, React Router,
Axios, and lucide-react icons.

Backend: Node.js, Express, MongoDB, Mongoose, express-validator,
helmet, cors, and morgan.

Testing: Jest, Supertest, mongodb-memory-server, and a suitable
Babel or Node test configuration.

Development: npm scripts, dotenv, ESLint, and Git. The project must
run locally from VS Code without requiring a hosted service.

Use a conventional client/server split. Keep the implementation small
and understandable; do not introduce Redis, queues, WebSockets, AI
services, or OAuth.
2. Core Product Behaviour
Item Types
Every tracked item must belong to exactly one of these categories:
- Trial: A free or promotional trial that may begin charging after
  a cancellation deadline.
- Return Window: A purchased item that can be returned only before
  a retailer's return deadline.
- Gift Card: A gift card, voucher, or store credit with an expiry
  or use-by date.
- Warranty: A product warranty with an expiry date.
Store the category as a controlled enum. The UI must display a readable
category label and a distinct icon or visual treatment for each type.
Creating an Item
Users must be able to create an item with: - Title or item name. - Type:
trial, return, gift_card, or warranty. - Amount at stake, stored
as a non-negative number in the selected currency. - Currency code,
defaulting to INR for the initial local configuration, while keeping the
field explicit in the data model. - Deadline input mode: a fixed
deadline, or a start date plus a number of days. - Optional notes or
provider/store name.

For a fixed deadline, the user selects the exact due date.

For a duration-based deadline, the user supplies a start date and a
positive number of days. Nummus calculates the deadline and stores the
derived date. For example, a 7-day trial starting today must calculate a
deadline seven calendar days after the start date. Use a consistent
date-only convention and document whether the start date counts as day
one. Avoid timezone drift by normalizing date-only values consistently
between browser, API, and database.

The form must validate required fields, reject invalid dates and
negative amounts, and provide useful inline error messages. The user
must be able to review the calculated deadline before saving.
Dashboard & Urgency
The dashboard is the primary screen. It must show: - Total money
currently at risk across active items. - Count of active items. - Count
of overdue items. - Money saved from handled items. - An urgency-sorted
list of active items.

Sort active items into these urgency groups: 1. Overdue: Deadline is
before the current date. 2. Due in 3 days: Deadline is today through
the next 3 calendar days. 3. Due in 7 days: Deadline is more than 3
and up to 7 calendar days away. 4. Later: Deadline is more than 7
calendar days away.

Use the user's local calendar date for urgency display, while ensuring
API date handling is consistent. Within each group, sort by nearest
deadline first. Items without a valid deadline must never silently
appear in the active dashboard; reject them during validation.

The dashboard must make overdue and imminent deadlines visually clear
without relying on color alone. Include readable labels such as
"Overdue", "Due today", and "Due in 3 days".
Money at Risk & Money Saved
Money at risk is the sum of the amount values for all active
items. It must not include handled or deleted items.

Money saved is the sum of the amount values for items marked
handled. It is a historical total and must not be reduced when a handled
item is later deleted only if the product retains a separate immutable
savings record. For this first release, use the simpler and explicit
rule: handled items remain stored and contribute to money saved;
deleting a handled item removes it from the saved total. Document this
behaviour in the UI or README.

Do not count an item as saved merely because it is overdue or because
the user deletes it. Only the explicit "Mark handled" action contributes
to money saved.
Mark Handled
Users must be able to mark an active item as handled. The action must
capture a handled outcome: - cancelled --- typically used for
trials. - returned --- typically used for return windows. - used ---
typically used for gift cards or vouchers. - other --- available for
warranties or cases not covered above.

On success: - Set the item's status to handled. - Store the handled
outcome and handled timestamp. - Remove the item from the active urgency
list. - Include its amount in the money-saved statistic. - Make the
handled record available in the history view.

The action must require confirmation or provide an undo path so an
accidental click does not incorrectly count money as saved.
Edit, Delete & Filter
Users must be able to: - Edit all editable item fields. - Delete an item
after a confirmation step. - Filter the dashboard by item type. - Switch
between active items and handled history. - Clear the current filter and
return to all types.

Editing a handled item must not silently reset its handled status or
outcome. If the user changes an amount on a handled item, the
money-saved total must reflect the updated amount.
3. Frontend Pages & Components
Use React with Vite. The interface should be responsive and optimized
for a desktop dashboard while remaining usable on mobile.
Pages
- / --- Dashboard: Summary metrics, urgency groups, item
  filters, and active item list.
- /items/new --- Add Item: Form to create a trial, return
  window, gift card, or warranty.
- /items/:id/edit --- Edit Item: Pre-filled form for updating an
  existing item.
- /history --- Handled History: List of handled items, outcome,
  handled date, and amount saved.
A full marketing landing page is not required for the first release. The
root route should open the dashboard directly.
Core Components
- AppShell --- Main responsive layout, navigation, page container,
  and shared notifications.
- DashboardHeader --- Page title and primary add-item action.
- StatsGrid --- Money at risk, money saved, active items, and
  overdue count.
- UrgencySection --- Displays items grouped by urgency.
- ItemCard --- Item name, type, amount, deadline, urgency label, and
  actions.
- ItemForm --- Shared create/edit form with deadline-mode selection
  and validation.
- TypeFilter --- Filter controls for all supported item types.
- HandleItemDialog --- Captures the handled outcome and confirms the
  action.
- DeleteConfirmDialog --- Confirms permanent deletion.
- EmptyState --- Helpful first-use and no-results states.
- LoadingState --- Skeleton or loading indicator for API requests.
- ErrorState --- Clear recoverable error display.
UI and UX Requirements
Use a clean, trustworthy personal-finance dashboard aesthetic. The
experience should feel calm and actionable rather than like a bank
terminal.
- Show the money-at-risk figure prominently.
- Make the next deadline obvious on every item card.
- Use consistent currency formatting.
- Use clear category labels and urgency text.
- Provide loading, empty, validation, success, and error states.
- Confirm destructive actions.
- Ensure forms are keyboard accessible and labels are associated with
  inputs.
- Support responsive layouts for mobile, tablet, and desktop.
- Do not use color as the only way to communicate urgency or status.
4. Backend Architecture & Database
Backend Architecture
Keep the backend layered and maintainable:
- Routes: Declare REST endpoints and attach validation middleware.
- Controllers: Parse request parameters and body, call services,
  and shape HTTP responses. Controllers must not contain database
  queries or business rules.
- Services: Own item CRUD, deadline calculation, handled
  transitions, filtering, urgency grouping, and statistics.
- Models: Define Mongoose schemas, enums, defaults, indexes, and
  timestamps.
- Middleware: Centralize request validation errors, not-found
  responses, and unexpected errors.
- Config: Centralize environment variables and MongoDB connection
  setup.
Item Model
Create an Item Mongoose model with fields equivalent to:
- title: required string, trimmed.
- type: required enum: trial | return | gift_card | warranty.
- amount: required number, minimum 0.
- currency: required three-letter currency code, default INR.
- deadlineMode: required enum: fixed | duration.
- deadline: required date, normalized consistently.
- startDate: optional date; required when deadlineMode is
  duration.
- durationDays: optional positive integer; required when
  deadlineMode is duration.
- notes: optional trimmed string.
- provider: optional store, service, or issuer name.
- status: enum active | handled, default active.
- handledOutcome: enum cancelled | returned | used | other;
  required when status is handled.
- handledAt: date; set when status changes to handled.
- createdAt and updatedAt: Mongoose timestamps.
Add indexes that support common dashboard queries, particularly
status, type, and deadline.

Do not store a separate urgency value. Urgency changes as time passes
and must be derived from the deadline at request time.
Service Layer Rules
- Calculate duration-based deadlines in one shared backend
  utility/service.
- Validate and normalize date-only values before persistence.
- Recalculate the deadline when the start date or duration changes.
- Reject inconsistent payloads, such as a duration mode without a
  start date or positive day count.
- Only active items may transition to handled.
- A handled item must have both handledOutcome and handledAt.
- Do not allow a client-supplied handledAt value to spoof the
  handling timestamp.
- Keep money-at-risk and money-saved calculations in the stats
  service, not in the frontend.
5. REST API Endpoints
Use the /api prefix and JSON request/response bodies. Return
consistent response shapes and appropriate HTTP status codes.
Health
- GET /api/health --- Return service status and database connection
  status.
Items CRUD
- GET /api/items --- List items. Support optional type, status,
  urgency, sort, and pagination query parameters. Default to
  active items sorted by deadline ascending.
- POST /api/items --- Create an item after validating fields and
  calculating its deadline where needed.
- GET /api/items/:id --- Fetch one item.
- PUT /api/items/:id --- Update an existing item and recalculate the
  deadline when relevant fields change.
- DELETE /api/items/:id --- Delete an item after client-side
  confirmation.
Handle Item
- PATCH /api/items/:id/handle --- Mark an active item handled.
  Accept a valid outcome and set handledAt on the server.
Statistics
- GET /api/stats --- Return dashboard statistics using a MongoDB
  aggregation pipeline.
The stats response should include: - moneyAtRisk: sum of amounts where
status is active. - moneySaved: sum of amounts where status is
handled. - activeCount: number of active items. - overdueCount:
number of active items whose deadline is before the current date.

The aggregation must calculate totals from persisted records. Do not
calculate authoritative dashboard totals by summing only the currently
visible or filtered frontend list. If the user filters the item list by
type, the dashboard totals should remain global unless the UI explicitly
labels them as filtered totals.
API Behaviour
- Use 201 Created for successful creation.
- Use 200 OK for successful reads and updates.
- Use 204 No Content for successful deletion.
- Use 400 Bad Request for validation failures.
- Use 404 Not Found for unknown item IDs.
- Use a consistent JSON error format, for example
  { "success": false, "message": "Validation failed", "errors": [] }.
- Never return stack traces or internal database details to the client
  in production mode.
6. Validation, Error Handling & Security
Input Validation
Use express-validator for request validation. Validate: - Non-empty
title with a reasonable maximum length. - Allowed item type. - Numeric
amount greater than or equal to zero and finite. - Three-letter currency
code. - Valid deadline mode. - Valid ISO date values. - Positive integer
durationDays for duration mode. - Required startDate and
durationDays when duration mode is selected. - Allowed handled
outcome. - Valid MongoDB ObjectId route parameters. - Reasonable maximum
length for optional notes and provider fields.

Validation errors must be returned before service logic runs.
Central Error Handler
Implement a single Express error-handling middleware registered after
all routes. It must: - Format known validation and application errors
consistently. - Handle Mongoose cast errors and duplicate-key errors if
applicable. - Handle unknown routes with a clear 404 response. - Log
server-side diagnostic information without exposing sensitive
internals. - Return a generic 500 response for unexpected errors. -
Include stack traces only in local development responses, never
production responses.

Use an async route wrapper or an equivalent consistent approach so
rejected promises reach the central error handler.
Security & Reliability
- Use helmet for HTTP security headers.
- Configure CORS for the local frontend origin through CLIENT_URL.
- Parse JSON with a sensible request-size limit.
- Keep secrets and connection strings in environment variables.
- Provide .env.example with placeholder values only.
- Do not commit .env, credentials, or local database files.
- Validate and sanitize user-controlled input.
- Do not add authentication in this release; make the no-auth
  limitation explicit.
- Ensure API errors do not crash the server.
7. Testing Strategy
Use Jest and Supertest for backend tests. Use mongodb-memory-server so
tests run against an isolated in-memory MongoDB instance and do not
depend on a developer's local database.
Test Setup
- Create a Jest setup that starts an in-memory MongoDB server before
  the test suite.
- Connect Mongoose to the in-memory URI.
- Clear collections between tests.
- Close the Mongoose connection and memory server after tests.
- Export the Express app separately from the HTTP server so Supertest
  can exercise it without binding to a fixed port.
Required API Tests
Items - Create an item with a fixed deadline. - Create a
duration-based item and verify the calculated deadline. - Reject a
missing title, invalid type, negative amount, invalid date, and invalid
duration. - List active items and verify deadline ordering. - Filter
items by type and status. - Fetch an item by ID. - Return 404 for an
unknown ID. - Update item fields and verify duration-based deadline
recalculation. - Delete an item and verify it no longer appears.

Handle Item - Mark an active trial as cancelled. - Mark a
return-window item as returned. - Mark a gift card as used. - Reject an
invalid outcome. - Reject handling an already handled item. - Verify
handledAt is generated by the server.

Statistics - Verify money at risk sums active item amounts only. -
Verify money saved sums handled item amounts only. - Verify active and
overdue counts. - Verify deleted items are excluded from totals. -
Verify statistics are calculated by the Mongo aggregation endpoint.

Error Handling - Verify validation errors use the standard response
shape. - Verify invalid ObjectIds return a client error rather than an
unhandled 500. - Verify unknown routes return 404. - Verify unexpected
errors are passed to the central handler.
Test Quality
Tests must assert both status codes and meaningful response data. Use
deterministic dates or a controlled clock for urgency and
deadline-boundary tests. Tests must not rely on real email, external
APIs, or a developer's MongoDB instance.
8. Folder Structure
Use a clear monorepo-style folder layout:
nummus/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppShell/
│   │   │   ├── StatsGrid/
│   │   │   ├── UrgencySection/
│   │   │   ├── ItemCard/
│   │   │   ├── ItemForm/
│   │   │   ├── TypeFilter/
│   │   │   ├── HandleItemDialog/
│   │   │   └── shared/
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── NewItem.jsx
│   │   │   ├── EditItem.jsx
│   │   │   └── History.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── utils/
│   │   │   ├── currency.js
│   │   │   └── dates.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.js
│   │   │   └── db.js
│   │   ├── models/
│   │   │   └── Item.js
│   │   ├── routes/
│   │   │   ├── itemRoutes.js
│   │   │   └── statsRoutes.js
│   │   ├── controllers/
│   │   │   ├── itemController.js
│   │   │   └── statsController.js
│   │   ├── services/
│   │   │   ├── itemService.js
│   │   │   ├── deadlineService.js
│   │   │   └── statsService.js
│   │   ├── middleware/
│   │   │   ├── validateRequest.js
│   │   │   ├── notFound.js
│   │   │   └── errorHandler.js
│   │   ├── validators/
│   │   │   └── itemValidators.js
│   │   ├── utils/
│   │   │   ├── asyncHandler.js
│   │   │   └── ApiError.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── setup.js
│   │   ├── items.test.js
│   │   ├── handleItem.test.js
│   │   ├── stats.test.js
│   │   └── errorHandler.test.js
│   └── package.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
Keep the structure pragmatic. Do not create empty abstraction files or
directories that are not used.
9. Development Phases
Build and verify the project in small phases. At the end of each phase,
list files created or changed and report the commands/tests run.

Phase 1: Repository & Application Setup - Initialize the Git
repository and root package scripts. - Create the Vite React client and
Express server. - Configure environment variables, MongoDB connection,
CORS, Helmet, and health endpoint. - Confirm both applications start
locally.

Phase 2: Data Model & Deadline Rules - Create the Item schema and
enums. - Implement fixed and duration-based deadline handling. - Define
date-only normalization and test boundary cases. - Add request
validators and shared error classes.

Phase 3: REST CRUD - Implement list, create, fetch, update, and
delete endpoints. - Add type/status filters and deadline sorting. -
Verify validation and error responses.

Phase 4: Handle Flow & Statistics - Implement the handled transition
and outcome validation. - Implement /api/stats with a Mongo
aggregation pipeline. - Test money-at-risk, money-saved, active count,
and overdue count.

Phase 5: Dashboard & Item Management UI - Build the app shell,
dashboard, stats grid, urgency sections, item cards, and filters. -
Build create/edit forms with fixed-date and duration modes. - Add delete
confirmation and mark-handled dialog. - Connect the UI to the REST API
and implement loading, empty, success, and error states.

Phase 6: History, Polish & Verification - Build handled history. -
Verify responsive layouts and accessibility basics. - Run the full
Jest/Supertest suite against mongodb-memory-server. - Test the complete
user journey manually. - Finalize README setup instructions, known
limitations, and screenshots if available.
10. README Requirements
The README must include: - Project name and one-paragraph product
overview. - Problem statement and the three deadline categories of
financial loss. - Carefully attributed survey context, using cautious
wording such as "roughly half or more" where survey estimates vary. -
Features and supported item types. - Tech stack. - Architecture and
folder structure. - Prerequisites and exact local setup commands. -
Environment variable reference. - API endpoint summary with example
request/response payloads. - How to run frontend, backend, and tests. -
Test strategy and confirmation that tests use an in-memory MongoDB. -
Known limitations. - Future improvements, clearly separated from
implemented functionality.
Known Limitations
List these explicitly: - No user authentication or account separation;
the first release is a local/demo experience. - No email, SMS, browser,
or push reminders. - No automatic detection of trials, purchases,
receipts, or gift cards from email or bank accounts. - No retailer or
subscription-provider integrations. - No automatic cancellation, return
initiation, or gift-card redemption. - Deadline accuracy depends on the
dates and policy details entered by the user. - Currency conversion and
multi-currency aggregation are not included; amounts are tracked in
their selected currency and totals must not be combined across different
currencies without an explicit conversion feature. - The application
does not provide financial, legal, or retailer-policy advice.

Do not describe any future feature as already implemented.
11. Final Expected Outcome
The completed Nummus application must allow a user to record a free
trial, return window, gift card, or warranty; enter either a fixed
deadline or a start date and duration; see the calculated deadline; and
understand which item needs attention first.

The dashboard must group active items by urgency, show a trustworthy
money-at-risk total, and provide quick actions to edit, delete, or mark
an item handled. The handled history must show the outcome and
contribute to the money-saved statistic. The Express API must provide
validated REST CRUD operations, a dedicated /api/stats endpoint
powered by MongoDB aggregation, and centralized error handling. Jest and
Supertest tests must run against an in-memory MongoDB instance.

The first release should be deliberately small, reliable, and
demonstrable in a 3--4 hour build session. Prioritize correctness of
deadline calculations, clear urgency, accurate totals, and a complete
end-to-end flow over decorative features or unnecessary infrastructure.
12. Code0 / AI Coding Agent Implementation Instructions
The coding agent must build Nummus phase by phase and keep the
implementation aligned with this specification.
- Work in the existing Git repository and treat the repository root as
  the project folder.
- Use the specified client/server structure and do not introduce
  unrelated frameworks or services.
- Inspect the existing files before creating or replacing them.
- Keep controllers thin; place business rules and database operations
  in services.
- Keep deadline calculation in one shared backend service/utility.
- Use MongoDB aggregation for /api/stats; do not substitute frontend
  calculations.
- Validate all request bodies and route parameters before service
  execution.
- Route asynchronous errors through the central error handler.
- Keep date-only handling consistent and test timezone and boundary
  behaviour.
- Do not add authentication, reminders, OAuth, queues, or integrations
  in this release.
- Do not invent survey statistics or present external survey estimates
  as product results.
- Add tests alongside each backend feature rather than postponing all
  tests until the end.
- Use mongodb-memory-server for automated tests; never point tests
  at a developer's real database.
- Keep .env files and secrets out of Git; provide .env.example.
- Make the application runnable with documented commands from the
  repository root.
- At the end of every phase, report: summary of work, files
  created/changed, commands run, test results, and any known blockers.
- Do not claim a phase is complete if its required behaviour or tests
  are missing.