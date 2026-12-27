# CSS Jobs

A job board for **computational social science (CSS)**: PhDs, postdocs, faculty positions,
research assistantships and collaborations. Run by [ISCSS](https://iscss.org/), the International Society for
Computational Social Science, and supported by [Penn MEDIATED](https://mediated.upenn.edu/), University of Pennsylvania.

| | |
|---|---|
| **Live site** | https://jobs.iscss.org |
| **Contact** | To add an institution or report an issue: contact-us@mediated.upenn.edu |
| **Sister site** | CSS Events ([repo](https://github.com/iscss/css-events)), **paused on Vercel since 2026-11-07** and no longer linked from the footer. It shares this project's Supabase database and sign-in |
| **Deploys** | Pushing to `main` deploys the site to Vercel |

## What it does

- **Anyone** can browse and apply, with no account. Jobs open in a popup with labelled sections and a link to the original posting.
- **Job posters** create postings. Every verified account is a poster. An admin approves each posting, or it publishes directly after three approved jobs.
- **Admins** approve, reject and edit jobs and manage users from `/admin`.
- **Automation** imports jobs from external feeds each night, checks that links are still alive, asks an AI whether each job fits CSS, and queues the results for an admin. **Nothing is published without an admin approving it.**

## Using the site

Step by step, for each kind of person. Button and menu names are the ones on screen.

### Browse and apply (no account)

1. Open https://jobs.iscss.org. The home page is the job list.
2. Search, or filter by type, region, country, remote or featured. Search finds jobs containing every word you type, in any order. The line above the list says how many jobs match, out of how many, and lets you remove each filter. **All** clears them.
3. Click a job to open its details.
4. Click **Apply**. It opens the employer's own page, or your email program when only a contact email is given.

At the top of every page, **ISCSS** goes to the society's main site and **Jobs** goes back to the full list.

### Create an account and sign in

1. Click **Sign in** (top right), then **Don't have an account? Sign up**.
2. Enter your name, email and a password. The password needs **12 or more characters** with an uppercase letter, a lowercase letter, a number and a symbol.
3. Open the email from the site and click the verification link (check spam). You cannot sign in until you do, and an admin cannot verify an address for you, so the link has to be clicked. **Every verified account can post jobs straight away**; there is no approval step for that. If the email never arrives, see [Someone cannot sign in](docs/HANDBOOK.md#common-tasks).
4. Return to the site and click **Sign in**. Use **Forgot password?** on that page if you lose the password.
5. Signed in, your name appears top right. Click it for **Job board**, **Profile** and **Sign out**, and **Admin dashboard** if you are an admin.

### Post a job

1. **Posting access is automatic.** Any account that has verified its email can post. (If an admin has removed your posting access, your Profile says so; contact an admin.)
2. Click **Post a job** (top right).
3. Fill in the form. These are required: **Job Title**, **Job Type**, **Institution**, **Location**, **Job Description**, and **an Application URL or a Contact Email** (one of the two, to submit).
4. Click **Save as Draft** to keep it unfinished, or **Submit for Approval** when it is ready. A new poster's job waits for an admin. After **3 approved jobs**, the button becomes **Publish Job** and jobs go live at once.
5. Once approved, the job shows on the home page. Find your jobs under **Profile**, then **My Jobs**.

### Get admin access

Admins review jobs and manage users. Everyone starts as a job poster; admin is asked for and granted.

1. **The person asks.** They create an account and **click the verification link in the email first**: an account that still shows **Unverified** in User Management cannot sign in, so granting it admin achieves nothing. Then, signed in, they open their name, then **Profile**, and click **Request admin access**.
2. **An admin decides.** In **Admin dashboard**, the **Pending Approvals** tab lists the request under **Admin Access Requests**. Open the menu on it and choose **Grant Admin**, or **Dismiss Request** to leave them as a poster. (An admin can also skip the request: **User Management** tab, the person's menu, **Grant Admin**.)
3. The new admin signs out and back in. **Admin dashboard** now appears in their name menu.

To take admin away later, use **Revoke Admin** in the same menu. **Revoke Poster** removes posting access from anyone, an admin included; **Restore Poster** brings it back. The two are separate, so revoking admin keeps posting access.

For the **very first admin**, or if nobody can reach the admin page, run this once in the Supabase dashboard under **SQL Editor** (use the person's own verified address):

```sql
UPDATE user_profiles SET is_admin = true, admin_requested_at = NULL WHERE email = 'new-admin@example.com';
```

An admin can delete any account except their own (**User Management**, the person's menu, **Delete User**); details in [HANDBOOK > Common tasks](docs/HANDBOOK.md#common-tasks).

### Use the admin dashboard

Open your name (top right), then **Admin dashboard** (address `/admin`). The top of the page shows counts: **Total Users** (made up of **Admins**, **Job Posters** and **Posting Removed**), **Admin Requests**, and the job totals. Below are three tabs:

- **Pending Approvals.** Jobs waiting for a decision, and requests for admin access. **Approve** is one click; **Reject** asks first. Imported jobs show the AI's verdict (accept, borderline or reject) and its reason, and can be approved or rejected in bulk.
- **Job Management.** Every job: filter, sort, approve, reject, feature, **Edit job**, delete.
- **User Management.** Every account: **Grant Admin** or **Revoke Admin**, **Revoke Poster** or **Restore Poster**, **Delete User** (any account but your own).

Nothing imported by the nightly job goes public until an admin approves it here. More on the workflow in [HANDBOOK > Workflows](docs/HANDBOOK.md#workflows) and the importer in [INGESTION.md](docs/INGESTION.md).

## Documentation

Four documents, each with one job. They link to each other for details.

| Document | Read it for |
|----------|-------------|
| **[docs/HANDBOOK.md](docs/HANDBOOK.md)** | Running and handing over the project: architecture, database, roles, security, deployment, production setup and operations, local development, known issues |
| **[docs/INGESTION.md](docs/INGESTION.md)** | The importer: sources and adapters, the AI verdict, the link check, the organiser, schedules, tests |
| **[docs/SOURCE-LIST.md](docs/SOURCE-LIST.md)** | The plain list of career sites the board reads, written for visitors and linked from the top of the site |
| **[docs/SOURCES.md](docs/SOURCES.md)** | Where jobs come from, and the wider CSS community (labs and centers, varyCSS, SICSS) as candidate sources |
| **[docs/BRANDING.md](docs/BRANDING.md)** | Colours, fonts, layout, badges, logo, accessibility, and the design reference |

Where to look for the thing you want to do:

| I want to... | Go to |
|--------------|-------|
| Run it on my computer | [Quick start](#quick-start), then [HANDBOOK > Local development](docs/HANDBOOK.md#local-development) |
| Deploy a change, or apply a database migration | [HANDBOOK > Deployment](docs/HANDBOOK.md#deployment) |
| Check that the nightly import ran, or that the sources are healthy | [INGESTION > Check that the sources are healthy](docs/INGESTION.md#check-that-the-sources-are-healthy), [HANDBOOK > Operating production](docs/HANDBOOK.md#operating-production) |
| Rotate a key or secret | [HANDBOOK > Operating production](docs/HANDBOOK.md#operating-production) |
| Add a job source | [INGESTION > How-to guides](docs/INGESTION.md#how-to-guides), candidates in [SOURCES](docs/SOURCES.md#4-adding-more-sources) |
| Add a list of jobs in one go | [INGESTION > Add a checked list of jobs](docs/INGESTION.md#add-a-checked-list-of-jobs) |
| Change what counts as a CSS job, or edit the AI prompts | [INGESTION > Edit the AI prompts](docs/INGESTION.md#edit-the-ai-prompts) |
| Write a reader for a new kind of careers site | [INGESTION > Write a new adapter](docs/INGESTION.md#write-a-new-adapter) |
| Post a job, sign in, or get admin access | [Using the site](#using-the-site) |
| Remove an admin or delete an account | [HANDBOOK > Common tasks](docs/HANDBOOK.md#common-tasks) |
| Change colours or fonts | [BRANDING](docs/BRANDING.md) |
| Find out what is broken or unfinished | [HANDBOOK > Known issues](docs/HANDBOOK.md#known-issues-and-future-work) |

## Quick start

```bash
npm install
cp .env.example .env          # add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev                   # http://localhost:8080
```

```bash
npm run build                 # production build
npx vitest run                # unit tests
npx tsc --noEmit -p tsconfig.app.json   # type check (without -p it checks nothing)
npx eslint .                  # lint
```

The type check and the linter report some errors that were there before; see
[HANDBOOK > Known issues](docs/HANDBOOK.md#known-issues-and-future-work). A change should not add any.

The two `VITE_` values are public and come from the Supabase dashboard (**Project Settings > API**).
Secrets (the AI key, the scheduler secret) are **not** kept here: see
[HANDBOOK > Environment variables and secrets](docs/HANDBOOK.md#environment-variables-and-secrets).
For a local database, the importer and the admin screens, follow
[HANDBOOK > Local development](docs/HANDBOOK.md#local-development).

## Built with

React 18, TypeScript and Vite; Tailwind CSS with shadcn/ui and Radix UI; Supabase (PostgreSQL, Auth, Edge
Functions); React Query and React Router; the Anthropic API (Claude Haiku) for the AI steps; Vercel for hosting.
Detail in [HANDBOOK > Architecture](docs/HANDBOOK.md#architecture).

## What is where

```
src/            the site: pages, components, hooks, helpers and their tests
supabase/       edge functions (the importer, link check, organiser) and SQL migrations
docs/           the documentation above, and docs/design/ with the chosen mockup
scripts/        domain loading, safety checks, live source tests and the careers-site finder, a demo seed (local only)
public/         static files: logos, favicon, the university-domains list
index.html      page title, share cards, Content-Security-Policy
vercel.json     security headers
```

## Working on it

Commit to `main` and push; Vercel deploys in under a minute. Run `npx vitest run` and `npm run build` first. Database changes
are new files in `supabase/migrations/` with a later timestamp, applied to production with `psql` (not `db push`; see
[HANDBOOK > Deployment](docs/HANDBOOK.md#deployment)).
