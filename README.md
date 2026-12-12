# Nummus

Nummus is a full-stack personal deadline and money-at-risk tracker. It keeps free-trial cancellation deadlines, purchase return windows, gift-card expiry dates, and warranty periods in one actionable dashboard so users can see what is about to cost money and when.

## Problem context

Financial deadlines are spread across emails, receipts, retailer policies, wallets, and account pages. Three main categories of avoidable loss are trial charges after missed cancellation windows, purchases kept beyond return windows, and unused gift cards or vouchers.

Survey estimates about these behaviors vary by methodology and geography. Roughly half or more of surveyed American consumers have reported paying for a free trial they forgot to cancel, according to Consumer Reports surveys. Complex return policies can contribute to keeping unwanted purchases past return windows, and substantial shares of consumers report holding unused gift cards or vouchers. These findings are contextual and are not Nummus product metrics.

## Features

- Track trials, return windows, gift cards, and warranties
- Fixed deadlines or start-date-plus-duration calculations
- Urgency-sorted active dashboard and global money totals
- Mark-handled outcomes with server timestamps
- Edit, delete, filter, and handled history
- One-click sample data loading with all item types and urgency groups
- Real-time, case-insensitive title/provider search and an Overdue-only filter
- CSV export of visible active items as `nummus-deadlines.csv`
- Responsive desktop and mobile interface

Handled items remain stored and continue to contribute to money saved. Deleting a handled item removes it from the saved total.

## Stack

React 19, Vite, React Router, Axios, Tailwind CSS, Lucide React, Node.js, Express, MongoDB, Mongoose, express-validator, Jest, Supertest, and mongodb-memory-server.

## Architecture & Folder Structure

Nummus is organized as a client/server monorepo. The API follows a layered flow: **routes -> controllers -> services -> models**. Routes validate and dispatch requests, controllers shape HTTP responses, services own business logic and database operations, and Mongoose models define persisted records.

```text
nummus/
├── client/
│   └── src/
│       ├── App.jsx              # App shell, dashboard, item forms, and history
│       ├── services/api.js      # HTTP client
│       └── utils/               # Currency and date helpers
└── server/
    ├── src/
    │   ├── config/              # Environment and database connection
    │   ├── routes/              # REST route definitions and validation
    │   ├── controllers/         # HTTP request/response handlers
    │   ├── services/            # Item, deadline, and statistics logic
    │   ├── models/              # Mongoose schemas
    │   ├── middleware/          # Request and error handling
    │   └── validators/
    └── tests/                   # Jest and Supertest API tests
```

## Screenshots

- [Dashboard](./docs/dashboard.png)
- [Add item](./docs/add-item.png)
- [Handled history](./docs/history.png)

## Setup

Prerequisites: Node.js 20+ and npm.

```powershell
npm install
npm install --prefix client
npm install --prefix server
Copy-Item .env.example .env
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:5000/api`.

The server attempts the configured `MONGODB_URI` first. If the local MongoDB instance at `127.0.0.1:27017` is not running, it automatically starts `mongodb-memory-server` and connects to it. This fallback database is temporary; use a running local MongoDB instance for persistent local data. Tests also use an isolated in-memory MongoDB.

## Environment

- `PORT`: API port, default `5000`
- `MONGODB_URI`: MongoDB connection string
- `CLIENT_URL`: allowed local frontend origin
- `NODE_ENV`: `development` or `production`

## API

- `GET /api/health`
- `GET /api/items?type=trial&status=active`
- `POST /api/items/seed`
- `POST /api/items`
- `GET /api/items/:id`
- `PUT /api/items/:id`
- `DELETE /api/items/:id`
- `PATCH /api/items/:id/handle`
- `GET /api/stats`

Example duration item:

```json
{
  "title": "Shopping return",
  "type": "return",
  "amount": 2500,
  "currency": "INR",
  "deadlineMode": "duration",
  "startDate": "2027-01-01",
  "durationValue": 7,
  "durationUnit": "days"
}
```

Duration requests also store `durationDays` for compatibility; month and year values are converted to the actual elapsed calendar days for the calculated deadline.

## Tests

```powershell
npm test --prefix server
npm run build --prefix client
```

The Jest suite starts an isolated in-memory MongoDB server, clears collections between tests, and never connects to a developer's real database.
The current Jest/Supertest suite has **9 passing tests**.

## AI Development Experience (CodeZero / `frigga.code0`)

CodeZero was used for these focused implementation reviews. Findings were checked independently against the source, tests, and runtime behavior:

1. **`deadlineService.js` UTC dates and month-end clamping** — CodeZero helped trace date-only UTC arithmetic and review month/year boundary behavior. Independent verification: direct deadline assertions and API tests cover calendar months, years, and clamping invalid target dates to the month's last day. **Outcome:** date calculations stay UTC-based and preserve calendar semantics.
2. **`statsService.js` MongoDB aggregation trace** — CodeZero helped follow the aggregation conditions for active risk, handled savings, and overdue counts. Independent verification: `server/tests/stats.test.js` checks the resulting totals and counts against persisted test records. **Outcome:** dashboard totals remain calculated by MongoDB aggregation.
3. **`db.js` `MongoMemoryServer` fallback audit** — CodeZero helped review local connection timeout and fallback startup behavior. Independent verification: a runtime smoke check with local MongoDB unavailable confirmed a successful connection to the in-memory fallback; shutdown cleanup was also checked. **Outcome:** local development can start without a separately running MongoDB process.
4. **`AppShell` / `ItemForm` API wiring review** — CodeZero helped trace the shared create/edit form flow and its API calls. Independent verification: browser inspection confirmed the live month/year deadline preview, and Supertest integration cases confirmed the duration payload is accepted and persisted with its equivalent `durationDays`. **Outcome:** the shared form and API stay aligned for item creation and editing.

## Date convention

Dates are normalized as UTC date-only values. For duration items, the start date counts as day one, and a 7-day duration has a deadline seven calendar days after it. Month and year durations preserve the start day when possible and clamp to the last valid date of the target month otherwise.

## Known limitations

- No user authentication or account separation; this is a local/demo experience.
- No email, SMS, browser, or push reminders.
- No automatic detection of trials, purchases, receipts, or gift cards.
- No retailer or subscription-provider integrations.
- No automatic cancellation, return initiation, or gift-card redemption.
- Deadline accuracy depends on dates and policy details entered by the user.
- Currency conversion and multi-currency aggregation are not included.
- This application does not provide financial, legal, or retailer-policy advice.

## Future improvements

Authentication and personal account separation, reminders, importer integrations, and explicit multi-currency conversion could be added in a future release. They are not implemented here.
