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
tar -xf "%USERPROFILE%\Downloads\hr-service-desk-stage7.zip" -C .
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

## Stage 6: Settings, Excel and Directory

- **Settings → Approval routes:** turn the Manager and Payroll steps on or off for each request type, and set the reminder and escalation times in working days. Choose who gets escalations. Working hours and 2027 public holidays are listed.
- **Users and roles:** search staff and change roles (the four demo people keep theirs). **Invite user** creates the person with a welcome email, onboarding checklist, document list, a note to their manager and an IT request in Teams. **Import from Excel** checks every row first, shows what needs fixing, then adds the good rows. A template and a staff export are included.
- **Departments:** set the head of each department and add new ones.
- **Leave and letters:** the yearly leave allowance (balances and request checks update straight away) and who signs letters (printed on every PDF).
- **Microsoft 365:** switches for Outlook, Teams, Excel and SharePoint. Turning off Outlook or Teams stops those messages.
- **Audit log:** every approval, rejection, setting change, role change, invite, import and document check, with filters, search and an Excel export.
- **Directory:** search people, filter by department, open a profile drawer (manager, team, leave left, birthday), or switch to the org chart.
- All exports are now real Excel (.xlsx) files.

After unzipping Stage 6, run `npm run db:setup` again to add the audit table.

## Stage 7: Launch

- **Guided tour:** starts on the first visit to the HR dashboard and the People portal, and can be replayed from the **?** button (or "Take the tour again" on the portal profile). Arrow keys and Esc work.
- **Global search:** press `/` anywhere in the HR console, or use the search box. Finds requests, people and settings pages.
- **Accessibility:** skip-to-content link, visible keyboard focus, `aria-current` on navigation, all animations respect "reduce motion", and an automated WCAG 2 AA scan of 21 pages shows 0 violations.
- **Going live:** `vercel.json`, a nightly reset at `/api/cron/reset` (protected by `CRON_SECRET`), and `npm run db:setup` now reads `.env.local`, so the same command fills your Turso database. Full steps are in **DEPLOY.md**.
- **Faster on a live database:** a full reset needs 40% fewer database round trips.
