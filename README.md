# HR Service Desk

Requests, approvals, reminders, escalations and People & Culture for HR teams. A portfolio project by Gloria Aguedu. All people and data are fictional (Northwind Group).

## Stack
- Next.js 16 (App Router) + TypeScript + Tailwind CSS 4
- Database: SQLite through libSQL + Drizzle ORM. Locally it is a file (`local.db`); live it is Turso (free: 5 GB, databases never sleep)
- Chart.js for charts, Motion for animation, Lucide icons
- Fonts: Bricolage Grotesque (headings) and Geist (text)

## Run it (Windows cmd)
```
cd /d C:\Users\Hello
tar -xf "%USERPROFILE%\Downloads\hr-service-desk-stage5.zip" -C .
cd hr-service-desk
npm install
npm run db:setup
npm run dev
```
Open http://localhost:3000. `npm run db:setup` also resets the demo at any time.

## Two connected apps
- **HR console** (`/dashboard`, `/approvals`, `/requests`): for HR officers and the Head of HR.
- **People portal / ESS** (`/ess`): for every employee. Staff raise and track requests; managers approve their team on the Team tab. HR staff use it too for their own leave.

## Try the roles
Use **Viewing as** (top right) to switch between Amaka (HR officer), Tunde (line manager), Chidinma (staff) and Folake (Head of HR). Chidinma raises a request in the portal, Tunde approves it on his Team tab, Amaka approves or rejects it with a reason in the HR console, and Chidinma tracks it in the portal. **Reset demo data** in the same menu puts everything back.

## Notifications and messages
- The bell (both apps) shows what needs you; clicking one marks it read and opens the right page.
- **Emails & Teams** (`/messages`, HR) shows every email and Teams message the system sends, as people receive them. Employees see theirs under Notifications → Emails & Teams. In the demo nothing is really sent.
- **Automation log** (`/activity`, HR) lists every automated action with filters by rule, day and search, a per-day chart, and Export to Excel.

## Letters, leave, onboarding and documents
- Approved letters download as branded PDFs (`/api/letters/<id>`); before approval HR sees a DRAFT copy.
- **Leave calendar** (`/leave`) shows who is off each day, flags clashes inside a team, and lists balances with Excel export. Managers see their team's calendar and clash warnings on the Team tab.
- **Onboarding** (`/onboarding`) has a checklist per new hire; overdue tasks go back to their owner automatically.
- **Documents** (`/documents`) tracks every staff file. Staff upload from their profile in the portal, HR verifies with one click, and reminders go out by email.

## People & Culture
- HR (`/culture`): culture calendar with events, birthdays, anniversaries, joiners and interviews; announcements to chosen departments with live reach, by Outlook, Teams and in-app, now or scheduled; a shout-outs wall with a weekly feature; anonymous pulse surveys with a monthly trend and department heatmap (hidden below 3 answers); interview scheduling with Outlook invites.
- Portal (`/ess/culture`): announcements, upcoming events, give a shout-out, take the pulse survey (`/ess/pulse/<id>`).
- Automations: scheduled announcements go out on time, today's events are posted in Teams, interview reminders go the working day before, surveys close on their deadline.

## Try the automation
On the dashboard press **+1 working day**. The demo clock moves to the next working day and the engine runs: it routes new requests, reminds approvers, escalates late ones to the Head of HR, chases missing documents and posts birthdays. Weekends and Nigerian public holidays are skipped.

## Put it live (Vercel + Turso)
1. Create a free Turso account, create a database, copy its URL and token.
2. Locally, set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` in a `.env` file, run `npm run db:setup` once to fill Turso.
3. Import the GitHub repo into Vercel and add the same two environment variables.

## Folders
- `src/app` pages (landing page, dashboard, requests, approvals)
- `src/lib/automation.ts` the rules engine
- `src/lib/time.ts` working-hours clock
- `src/db/schema.ts` tables; `drizzle/` SQL migration
- `scripts/setup-db.ts` creates tables and demo data
