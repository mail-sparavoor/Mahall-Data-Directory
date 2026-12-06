# Mahall Human Resource Directory

A practical, role-based **Mahall Human Resource Directory** built with Next.js App Router, TypeScript, Tailwind CSS, Prisma ORM, and PostgreSQL.

## Features

- **Family Portal** (`/family`): Secure login via Family Access Code + Passcode, Family Dashboard, Family Members management, multi-record Education/Profession/Skill/Language forms, Draft saving, Custom Skill suggestions, and Member Consent tracking.
- **Admin Portal** (`/admin`):
  - **Admin Dashboard**: Clickable HR analytics (Recharts & summary metrics) drilling straight into filtered member lists.
  - **Family Management**: Create families, generate/reset access codes, view completion status, and import records from CSV/Excel.
  - **Member Directory**: Search-first centralized directory with combined multi-facet filters (Profession, Job Category, Education Type, Course, Specialisation, Skill, Language, Location, Outside Kerala, Blood Group, Occupation Status), Cards/Table view, pagination, WhatsApp/Call actions, and approval controls.
  - **Member Profile**: Detailed view, edit, moderation history, and activity logs.
  - **Master Data Management**: Manage Job Categories, Professions, Education Types, Courses, Skill Categories, Skills, Custom Skill Suggestions, and Languages.
  - **Reports & Export**: Export filtered Member Directory and Family Completion reports to `.xlsx` and `.csv`.
  - **Settings**: Control contact actions, field visibility, consent rules, and review activity logs.

## Running Locally

1. Start the local PostgreSQL database (or point `DATABASE_URL` in `.env` to an existing PostgreSQL instance):

```bash
npm run db:start
```

2. Push the Prisma schema and seed initial master data & sample families (in a second terminal):

```bash
npm run db:push
npm run db:seed
```

3. Start the Next.js development server:

```bash
npm run dev
```

## Default Credentials

- **Admin Login**: `admin@mahall.org` / `Admin@1234`
- **Family Login**: Primary Mobile Number `9847011223` (or `9447122334`, `9895033445`, `9744055667`, `9946077889`) / `123456`
- **Public Member Submission Form**: `/submit` (Verify family via Primary Mobile Number first, then submit member data)
