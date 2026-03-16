# SmartLab Deployment Guide

## Local Development

### Prerequisites
- Node.js 18+
- PostgreSQL database

### Setup

1. Copy `.env.example` to `.env` and fill in your `DATABASE_URL`:
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/smartlab"
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Setup database (generate client, push schema, seed demo data):
   ```bash
   npm run db:setup
   ```

4. Start all services:
   ```bash
   npm run dev:full
   ```

This starts:
- **Main App** → http://localhost:8080
- **API Server** → http://localhost:4000
- **DB Viewer** → http://localhost:5001

### Individual Commands
```bash
npm run dev          # Frontend only
npm run dev:api      # API server only
npm run dev:db-viewer # DB viewer only
```

## Production Deployment (Render)

1. Push code to GitHub
2. Create a new Web Service on Render pointing to your repo
3. Set environment variables:
   - `DATABASE_URL` — your PostgreSQL connection string
   - `FRONTEND_ORIGIN` — your deployed frontend URL
4. The `render.yaml` handles the rest automatically

## Architecture

```
localhost:8080  →  Vite React App (main website)
localhost:4000  →  Express API + Prisma + PostgreSQL
localhost:5001  →  DB Viewer (read-only database browser)
```

No authentication required — designed for internal/demo use.
