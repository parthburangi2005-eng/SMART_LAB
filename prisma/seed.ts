import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { addDays, subDays } from "date-fns";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const labsData = [
  { code: "LAB-MUM-01", name: "Research Lab Mumbai 1", city: "Mumbai" },
  { code: "LAB-MUM-02", name: "Testing Lab Mumbai 2", city: "Mumbai" },
  { code: "LAB-DEL-01", name: "Quality Lab Delhi 1", city: "Delhi" },
  { code: "LAB-DEL-02", name: "Production Lab Delhi 2", city: "Delhi" },
  { code: "LAB-BLR-01", name: "Innovation Lab Bangalore 1", city: "Bangalore" },
  { code: "LAB-BLR-02", name: "Advanced Lab Bangalore 2", city: "Bangalore" },
  { code: "LAB-CHN-01", name: "Material Lab Chennai 1", city: "Chennai" },
  { code: "LAB-HYD-01", name: "Prototype Lab Hyderabad 1", city: "Hyderabad" },
  { code: "LAB-PUN-01", name: "Analysis Lab Pune 1", city: "Pune" },
  { code: "LAB-KOL-01", name: "Development Lab Kolkata 1", city: "Kolkata" },
];

const inventoryTemplates = [
  { name: "PLA Filament", category: "3D Printing", unit: "kg", maxCap: 50, minThresh: 10 },
  { name: "ABS Filament", category: "3D Printing", unit: "kg", maxCap: 40, minThresh: 8 },
  { name: "PETG Filament", category: "3D Printing", unit: "kg", maxCap: 30, minThresh: 6 },
  { name: "UV Resin Standard", category: "Resin", unit: "L", maxCap: 20, minThresh: 4 },
  { name: "Flexible Resin", category: "Resin", unit: "L", maxCap: 15, minThresh: 3 },
  { name: "Castable Resin", category: "Resin", unit: "L", maxCap: 10, minThresh: 2 },
  { name: "Nylon Powder", category: "Raw Material", unit: "kg", maxCap: 25, minThresh: 5 },
  { name: "Carbon Fiber Sheet", category: "Raw Material", unit: "pcs", maxCap: 100, minThresh: 20 },
  { name: "Aluminum Sheet 2mm", category: "Raw Material", unit: "pcs", maxCap: 50, minThresh: 10 },
  { name: "Epoxy Adhesive", category: "Consumable", unit: "L", maxCap: 10, minThresh: 2 },
  { name: "Isopropyl Alcohol", category: "Consumable", unit: "L", maxCap: 20, minThresh: 4 },
  { name: "Sandpaper Assorted", category: "Consumable", unit: "pcs", maxCap: 200, minThresh: 40 },
];

const equipmentTemplates = [
  { name: "FDM 3D Printer", type: "3D Printer", manufacturer: "Stratasys", model: "F370", interval: 90 },
  { name: "SLA 3D Printer", type: "3D Printer", manufacturer: "Formlabs", model: "Form 3L", interval: 60 },
  { name: "CNC Milling Machine", type: "CNC", manufacturer: "Haas", model: "VF-2", interval: 120 },
  { name: "Laser Cutter 60W", type: "Laser", manufacturer: "Epilog", model: "Fusion Pro", interval: 45 },
  { name: "Injection Mold Press", type: "Press", manufacturer: "Arburg", model: "370A", interval: 180 },
  { name: "Thermal Chamber", type: "Testing", manufacturer: "Thermotron", model: "SE-600", interval: 150 },
  { name: "Tensile Tester", type: "Testing", manufacturer: "Instron", model: "5967", interval: 365 },
  { name: "Vacuum Oven", type: "Oven", manufacturer: "Across Intl", model: "AT29", interval: 90 },
];

async function main() {
  console.log("Seeding database...");

  // Clear existing data
  await prisma.alert.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.equipment.deleteMany();
  await prisma.lab.deleteMany();

  // Create labs
  const labs = await Promise.all(
    labsData.map((l) => prisma.lab.create({ data: l }))
  );
  console.log(`Created ${labs.length} labs`);

  // Create inventory with varied stock levels
  const stockLevels = [0.05, 0.15, 0.25, 0.35, 0.5, 0.65, 0.8, 0.9, 1.0, 0.12, 0.45, 0.7];
  let invCount = 0;
  for (const lab of labs) {
    for (let i = 0; i < inventoryTemplates.length; i++) {
      const tmpl = inventoryTemplates[i];
      const stockRatio = stockLevels[(invCount) % stockLevels.length];
      const currentStock = Math.round(tmpl.maxCap * stockRatio * 10) / 10;
      await prisma.inventoryItem.create({
        data: {
          name: tmpl.name, category: tmpl.category, unit: tmpl.unit,
          currentStock, minThreshold: tmpl.minThresh, maxCapacity: tmpl.maxCap,
          lastUpdated: subDays(new Date(), Math.floor(Math.random() * 7)),
          labId: lab.id,
        },
      });
      invCount++;
    }
  }
  console.log(`Created ${invCount} inventory items`);

  // Create equipment with varied service dates
  const serviceOffsets = [-20, -5, 5, 10, 30, 60, 80, 100];
  let eqCount = 0;
  for (const lab of labs) {
    for (let i = 0; i < equipmentTemplates.length; i++) {
      const tmpl = equipmentTemplates[i];
      const offset = serviceOffsets[(eqCount) % serviceOffsets.length];
      const lastService = subDays(new Date(), tmpl.interval - offset);
      await prisma.equipment.create({
        data: {
          name: tmpl.name, type: tmpl.type, manufacturer: tmpl.manufacturer,
          model: tmpl.model, lastService, serviceIntervalDays: tmpl.interval, labId: lab.id,
        },
      });
      eqCount++;
    }
  }
  console.log(`Created ${eqCount} equipment items`);

  // Create alerts
  const alertsData = [
    { type: "inventory" as const, severity: "critical" as const, message: "PLA Filament critically low (2.5kg remaining)", labId: labs[0].id, read: false, daysAgo: 0.02 },
    { type: "equipment" as const, severity: "critical" as const, message: "SLA 3D Printer overdue for maintenance by 20 days", labId: labs[2].id, read: false, daysAgo: 0.05 },
    { type: "inventory" as const, severity: "warning" as const, message: "UV Resin Standard below threshold (3L remaining)", labId: labs[1].id, read: false, daysAgo: 0.1 },
    { type: "equipment" as const, severity: "warning" as const, message: "Laser Cutter 60W maintenance due in 5 days", labId: labs[3].id, read: false, daysAgo: 0.2 },
    { type: "inventory" as const, severity: "critical" as const, message: "Carbon Fiber Sheet stock critically low (3 pcs)", labId: labs[4].id, read: false, daysAgo: 0.3 },
    { type: "equipment" as const, severity: "critical" as const, message: "CNC Milling Machine overdue for service by 5 days", labId: labs[5].id, read: true, daysAgo: 0.5 },
    { type: "inventory" as const, severity: "warning" as const, message: "Isopropyl Alcohol running low across multiple labs", labId: labs[6].id, read: true, daysAgo: 1 },
    { type: "equipment" as const, severity: "warning" as const, message: "Thermal Chamber calibration check needed in 8 days", labId: labs[7].id, read: true, daysAgo: 1.5 },
    { type: "inventory" as const, severity: "warning" as const, message: "ABS Filament below minimum threshold", labId: labs[8].id, read: true, daysAgo: 2 },
    { type: "equipment" as const, severity: "critical" as const, message: "Vacuum Oven heating element failure detected", labId: labs[9].id, read: true, daysAgo: 3 },
  ];

  for (const a of alertsData) {
    await prisma.alert.create({
      data: {
        type: a.type, severity: a.severity, message: a.message,
        labId: a.labId, read: a.read,
        createdAt: subDays(new Date(), a.daysAgo),
      },
    });
  }
  console.log(`Created ${alertsData.length} alerts`);
  console.log("Seeding complete!");
}

main().catch(console.error).finally(() => prisma.$disconnect());
