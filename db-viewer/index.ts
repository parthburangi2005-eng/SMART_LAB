import "dotenv/config";
import express from "express";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });
const app = express();
app.use(express.json());

// Serve static HTML
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// API endpoints for viewer
app.get("/api/labs", async (_req, res) => {
  const labs = await prisma.lab.findMany({
    include: { _count: { select: { inventoryItems: true, equipment: true, alerts: true } } },
    orderBy: { code: "asc" },
  });
  res.json(labs);
});

app.get("/api/inventory", async (_req, res) => {
  const items = await prisma.inventoryItem.findMany({
    include: { lab: { select: { name: true, code: true } } },
    orderBy: { updatedAt: "desc" },
  });
  res.json(items);
});

app.get("/api/equipment", async (_req, res) => {
  const items = await prisma.equipment.findMany({
    include: { lab: { select: { name: true, code: true } } },
    orderBy: { updatedAt: "desc" },
  });
  res.json(items);
});

app.get("/api/alerts", async (_req, res) => {
  const items = await prisma.alert.findMany({
    include: { lab: { select: { name: true, code: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(items);
});

app.get("/api/stats", async (_req, res) => {
  const [labs, inventory, equipment, alerts] = await Promise.all([
    prisma.lab.count(),
    prisma.inventoryItem.count(),
    prisma.equipment.count(),
    prisma.alert.count(),
  ]);
  res.json({ labs, inventory, equipment, alerts });
});

const PORT = 5001;
app.listen(PORT, () => {
  process.stdout.write(`DB Viewer running on http://localhost:${PORT}\n`);
});
