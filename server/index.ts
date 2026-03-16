import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { addDays, differenceInCalendarDays } from "date-fns";
import { z } from "zod";
import { env } from "./env";
import { prisma } from "./prisma";

const app = express();
const allowedOrigins = env.FRONTEND_ORIGIN.split(",").map((o) => o.trim());

app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet());
app.use(rateLimit({ windowMs: env.RATE_LIMIT_WINDOW_MS, max: env.RATE_LIMIT_MAX, standardHeaders: true, legacyHeaders: false }));
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());

function getInventoryStatus(currentStock: number, minThreshold: number): "sufficient" | "low" | "critical" {
  if (currentStock <= minThreshold * 0.5) return "critical";
  if (currentStock <= minThreshold) return "low";
  return "sufficient";
}

function getEquipmentStatus(lastService: Date, serviceIntervalDays: number): "healthy" | "due" | "critical" {
  const nextService = addDays(lastService, serviceIntervalDays);
  const daysUntil = differenceInCalendarDays(nextService, new Date());
  if (daysUntil < 0) return "critical";
  if (daysUntil < 14) return "due";
  return "healthy";
}

app.get("/", (_req, res) => res.json({ service: "smartlab-api", status: "ok" }));
app.get("/api/health", (_req, res) => res.json({ ok: true }));

// ── LABS ──────────────────────────────────────────────────────────────────────
app.get("/api/labs", async (req, res) => {
  const q = z.object({ search: z.string().optional(), status: z.enum(["operational", "warning", "critical"]).optional() }).safeParse(req.query);
  if (!q.success) return res.status(400).json({ error: q.error.flatten() });

  const labs = await prisma.lab.findMany({ include: { inventoryItems: true, equipment: true }, orderBy: { code: "asc" } });
  const search = q.data.search?.toLowerCase();

  const mapped = labs.map((lab) => {
    const invCrit = lab.inventoryItems.filter((i) => getInventoryStatus(i.currentStock, i.minThreshold) === "critical").length;
    const invLow = lab.inventoryItems.filter((i) => getInventoryStatus(i.currentStock, i.minThreshold) === "low").length;
    const eqCrit = lab.equipment.filter((e) => getEquipmentStatus(e.lastService, e.serviceIntervalDays) === "critical").length;
    const eqDue = lab.equipment.filter((e) => getEquipmentStatus(e.lastService, e.serviceIntervalDays) === "due").length;
    const status = invCrit + eqCrit > 0 ? "critical" : invLow + eqDue > 0 ? "warning" : "operational";
    return { id: lab.id, code: lab.code, name: lab.name, city: lab.city, status, inventoryAlerts: invCrit + invLow, equipmentAlerts: eqCrit + eqDue };
  });

  return res.json(mapped.filter((l) => {
    const bySearch = !search || l.name.toLowerCase().includes(search) || l.city.toLowerCase().includes(search) || l.code.toLowerCase().includes(search);
    const byStatus = !q.data.status || l.status === q.data.status;
    return bySearch && byStatus;
  }));
});

app.post("/api/labs", async (req, res) => {
  const body = z.object({ code: z.string().min(1), name: z.string().min(1), city: z.string().min(1) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error.flatten() });
  try {
    const lab = await prisma.lab.create({ data: body.data });
    return res.status(201).json(lab);
  } catch (e: unknown) {
    if ((e as { code?: string }).code === "P2002") return res.status(409).json({ error: "Lab code already exists" });
    throw e;
  }
});

app.delete("/api/labs/:id", async (req, res) => {
  await prisma.lab.delete({ where: { id: req.params.id } });
  return res.json({ ok: true });
});

// ── INVENTORY ─────────────────────────────────────────────────────────────────
app.get("/api/inventory", async (req, res) => {
  const q = z.object({ search: z.string().optional(), category: z.string().optional(), status: z.enum(["sufficient", "low", "critical"]).optional(), labId: z.string().optional() }).safeParse(req.query);
  if (!q.success) return res.status(400).json({ error: q.error.flatten() });

  const rows = await prisma.inventoryItem.findMany({ include: { lab: true }, orderBy: { updatedAt: "desc" } });
  const search = q.data.search?.toLowerCase();

  const mapped = rows.map((item) => ({
    id: item.id, name: item.name, category: item.category, labId: item.labId, labName: item.lab.name,
    currentStock: item.currentStock, minThreshold: item.minThreshold, maxCapacity: item.maxCapacity,
    unit: item.unit, lastUpdated: item.lastUpdated, status: getInventoryStatus(item.currentStock, item.minThreshold),
  }));

  return res.json(mapped.filter((item) => {
    const bySearch = !search || item.name.toLowerCase().includes(search) || item.labName.toLowerCase().includes(search);
    const byCat = !q.data.category || q.data.category === "All" || item.category === q.data.category;
    const byStatus = !q.data.status || item.status === q.data.status;
    const byLab = !q.data.labId || item.labId === q.data.labId;
    return bySearch && byCat && byStatus && byLab;
  }));
});

app.post("/api/inventory", async (req, res) => {
  const body = z.object({
    name: z.string().min(1), category: z.string().min(1), unit: z.string().min(1),
    currentStock: z.number().min(0), minThreshold: z.number().min(0), maxCapacity: z.number().positive(),
    labId: z.string().min(1),
  }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error.flatten() });
  const item = await prisma.inventoryItem.create({ data: { ...body.data, lastUpdated: new Date() }, include: { lab: true } });
  return res.status(201).json(item);
});

app.patch("/api/inventory/:id/stock", async (req, res) => {
  const body = z.object({ currentStock: z.number().min(0) }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error.flatten() });
  const updated = await prisma.inventoryItem.update({
    where: { id: req.params.id },
    data: { currentStock: body.data.currentStock, lastUpdated: new Date() },
    include: { lab: true },
  });
  return res.json(updated);
});

app.delete("/api/inventory/:id", async (req, res) => {
  await prisma.inventoryItem.delete({ where: { id: req.params.id } });
  return res.json({ ok: true });
});

// ── EQUIPMENT ─────────────────────────────────────────────────────────────────
app.get("/api/equipment", async (req, res) => {
  const q = z.object({ search: z.string().optional(), type: z.string().optional(), status: z.enum(["healthy", "due", "critical"]).optional(), labId: z.string().optional() }).safeParse(req.query);
  if (!q.success) return res.status(400).json({ error: q.error.flatten() });

  const rows = await prisma.equipment.findMany({ include: { lab: true }, orderBy: { updatedAt: "desc" } });
  const search = q.data.search?.toLowerCase();

  const mapped = rows.map((eq) => ({
    id: eq.id, name: eq.name, type: eq.type, labId: eq.labId, labName: eq.lab.name,
    lastService: eq.lastService, nextService: addDays(eq.lastService, eq.serviceIntervalDays),
    status: getEquipmentStatus(eq.lastService, eq.serviceIntervalDays),
    serviceInterval: eq.serviceIntervalDays, manufacturer: eq.manufacturer, model: eq.model,
  }));

  return res.json(mapped.filter((eq) => {
    const bySearch = !search || eq.name.toLowerCase().includes(search) || eq.labName.toLowerCase().includes(search) || eq.manufacturer.toLowerCase().includes(search);
    const byType = !q.data.type || q.data.type === "All" || eq.type === q.data.type;
    const byStatus = !q.data.status || eq.status === q.data.status;
    const byLab = !q.data.labId || eq.labId === q.data.labId;
    return bySearch && byType && byStatus && byLab;
  }));
});

app.post("/api/equipment", async (req, res) => {
  const body = z.object({
    name: z.string().min(1), type: z.string().min(1), manufacturer: z.string().min(1),
    model: z.string().min(1), lastService: z.coerce.date(), serviceIntervalDays: z.number().int().positive(), labId: z.string().min(1),
  }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error.flatten() });
  const eq = await prisma.equipment.create({ data: body.data, include: { lab: true } });
  return res.status(201).json(eq);
});

app.patch("/api/equipment/:id/service", async (req, res) => {
  const body = z.object({ lastService: z.coerce.date().optional(), serviceIntervalDays: z.number().int().positive().optional() }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error.flatten() });
  const updated = await prisma.equipment.update({
    where: { id: req.params.id },
    data: { ...(body.data.lastService ? { lastService: body.data.lastService } : {}), ...(body.data.serviceIntervalDays ? { serviceIntervalDays: body.data.serviceIntervalDays } : {}) },
  });
  return res.json(updated);
});

app.delete("/api/equipment/:id", async (req, res) => {
  await prisma.equipment.delete({ where: { id: req.params.id } });
  return res.json({ ok: true });
});

// ── ALERTS ────────────────────────────────────────────────────────────────────
app.get("/api/alerts", async (req, res) => {
  const q = z.object({ read: z.enum(["true", "false"]).optional(), type: z.enum(["inventory", "equipment"]).optional(), severity: z.enum(["warning", "critical"]).optional() }).safeParse(req.query);
  if (!q.success) return res.status(400).json({ error: q.error.flatten() });

  const rows = await prisma.alert.findMany({ include: { lab: true }, orderBy: { createdAt: "desc" } });
  const mapped = rows.map((a) => ({ id: a.id, type: a.type, severity: a.severity, message: a.message, labName: a.lab?.name ?? "HQ Alert", timestamp: a.createdAt, read: a.read }));

  return res.json(mapped.filter((a) => {
    const byRead = q.data.read === undefined || a.read === (q.data.read === "true");
    const byType = !q.data.type || a.type === q.data.type;
    const bySev = !q.data.severity || a.severity === q.data.severity;
    return byRead && byType && bySev;
  }));
});

app.patch("/api/alerts/:id/read", async (req, res) => {
  const updated = await prisma.alert.update({ where: { id: req.params.id }, data: { read: true } });
  return res.json(updated);
});

app.patch("/api/alerts/read-all", async (_req, res) => {
  await prisma.alert.updateMany({ data: { read: true } });
  return res.json({ ok: true });
});

app.delete("/api/alerts/:id", async (req, res) => {
  await prisma.alert.delete({ where: { id: req.params.id } });
  return res.json({ ok: true });
});

// ── DASHBOARD ─────────────────────────────────────────────────────────────────
app.get("/api/dashboard", async (_req, res) => {
  const [labs, invRows, eqRows, alerts] = await Promise.all([
    prisma.lab.findMany({ include: { inventoryItems: true, equipment: true } }),
    prisma.inventoryItem.findMany(),
    prisma.equipment.findMany(),
    prisma.alert.findMany(),
  ]);

  const labStatuses = labs.map((lab) => {
    const invCrit = lab.inventoryItems.filter((i) => getInventoryStatus(i.currentStock, i.minThreshold) === "critical").length;
    const invLow = lab.inventoryItems.filter((i) => getInventoryStatus(i.currentStock, i.minThreshold) === "low").length;
    const eqCrit = lab.equipment.filter((e) => getEquipmentStatus(e.lastService, e.serviceIntervalDays) === "critical").length;
    const eqDue = lab.equipment.filter((e) => getEquipmentStatus(e.lastService, e.serviceIntervalDays) === "due").length;
    return invCrit + eqCrit > 0 ? "critical" : invLow + eqDue > 0 ? "warning" : "operational";
  });

  const invStatuses = invRows.map((i) => getInventoryStatus(i.currentStock, i.minThreshold));
  const eqStatuses = eqRows.map((e) => getEquipmentStatus(e.lastService, e.serviceIntervalDays));

  return res.json({
    totalLabs: labs.length,
    operationalLabs: labStatuses.filter((s) => s === "operational").length,
    warningLabs: labStatuses.filter((s) => s === "warning").length,
    criticalLabs: labStatuses.filter((s) => s === "critical").length,
    totalInventoryItems: invRows.length,
    lowStockItems: invStatuses.filter((s) => s === "low").length,
    criticalStockItems: invStatuses.filter((s) => s === "critical").length,
    totalEquipment: eqRows.length,
    healthyEquipment: eqStatuses.filter((s) => s === "healthy").length,
    dueEquipment: eqStatuses.filter((s) => s === "due").length,
    criticalEquipment: eqStatuses.filter((s) => s === "critical").length,
    unreadAlerts: alerts.filter((a) => !a.read).length,
  });
});

app.listen(env.API_PORT, () => {
  process.stdout.write(`API running on http://localhost:${env.API_PORT}\n`);
});
