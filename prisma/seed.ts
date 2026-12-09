import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const adminName = process.env.INITIAL_ADMIN_NAME || "Temple Chief Organizer";
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL;
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be set in .env"
    );
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.staffUser.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },
  });

  const gate1 = await prisma.gate.upsert({
    where: { name: "Gate 1 - Main Entrance" },
    update: {
      isActive: true,
    },
    create: {
      name: "Gate 1 - Main Entrance",
      locationNote: "Primary temple entry gate",
      isActive: true,
    },
  });

  const defaultDates = [
    { date: "2026-10-15", label: "Day 1 - Thu, Oct 15", dayNumber: 1 },
    { date: "2026-10-16", label: "Day 2 - Fri, Oct 16", dayNumber: 2 },
    { date: "2026-10-17", label: "Day 3 - Sat, Oct 17", dayNumber: 3 },
    { date: "2026-10-18", label: "Day 4 - Sun, Oct 18", dayNumber: 4 },
    { date: "2026-10-19", label: "Day 5 - Mon, Oct 19", dayNumber: 5 },
    { date: "2026-10-20", label: "Day 6 - Tue, Oct 20", dayNumber: 6 },
    { date: "2026-10-21", label: "Day 7 - Wed, Oct 21", dayNumber: 7 },
    { date: "2026-10-22", label: "Day 8 - Thu, Oct 22", dayNumber: 8 },
    { date: "2026-10-23", label: "Day 9 - Fri, Oct 23", dayNumber: 9 },
  ];

  for (const d of defaultDates) {
    await prisma.festivalDay.upsert({
      where: { date: d.date },
      update: {},
      create: {
        date: d.date,
        label: d.label,
        dayNumber: d.dayNumber,
        isActive: true,
      },
    });
  }

  const defaultPricing = [
    { key: "DAY_ADULT", label: "Day Pass — Adult (12+)", price: 15 },
    { key: "DAY_CHILD", label: "Day Pass — Child (5–11)", price: 8 },
    { key: "ALL_DAYS_ADULT", label: "All-Days Pass — Adult (12+)", price: 60 },
    { key: "ALL_DAYS_CHILD", label: "All-Days Pass — Child (5–11)", price: 30 },
    { key: "FAMILY_PASS", label: "Family Pass (2 Adults + 2 Children)", price: 40 },
    { key: "UNDER_5", label: "Kids Under 5 (Free)", price: 0 },
    { key: "DANDIYA_STICK", label: "Dandiya Sticks (per pair)", price: 5 },
  ];

  for (const p of defaultPricing) {
    await prisma.passPricing.upsert({
      where: { key: p.key },
      update: {},
      create: p,
    });
  }

  console.log("Seeded Super Admin:", admin.email);
  console.log("Seeded Default Gate:", gate1.name);
  console.log("Seeded Festival Days:", defaultDates.length);
  console.log("Seeded Pass Pricing:", defaultPricing.length);
}

main()
  .catch((error) => {
    console.error("Error seeding database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
