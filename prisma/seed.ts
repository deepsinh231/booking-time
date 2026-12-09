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

  console.log("Seeded Super Admin:", admin.email);
  console.log("Seeded Default Gate:", gate1.name);
}

main()
  .catch((error) => {
    console.error("Error seeding database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
