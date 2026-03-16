# SmartLab Management System

A full-stack lab management platform for tracking inventory, equipment maintenance, and alerts across multiple lab facilities.

**Frontend:** Vite + React + TypeScript + Tailwind CSS  
**Backend:** Express + Prisma  
**Database:** PostgreSQL

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and set your `DATABASE_URL`.

3. Setup database (generate client, push schema, seed demo data):
   ```bash
   npm run db:setup
   ```

4. Start everything:
   ```bash
   npm run dev:full
   ```

| Service | URL |
|---|---|
| Main App | http://localhost:8080 |
| API | http://localhost:4000 |
| DB Viewer | http://localhost:5001 |

## Features

- Dashboard with real-time stats across all labs
- Lab management — add/delete labs with city tracking
- Inventory tracking — add items, update stock levels, filter by category/status
- Equipment maintenance — log service dates, track overdue equipment
- Alerts center — mark read, dismiss alerts
- Database viewer — separate read-only browser for all database tables

## Scripts

```bash
npm run dev           # Frontend only
npm run dev:api       # API server only
npm run dev:db-viewer # DB viewer only
npm run dev:full      # All three concurrently
npm run db:seed       # Re-seed demo data
npm run build         # Production build
```

See `DEPLOYMENT.md` for production deployment instructions.
