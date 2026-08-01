import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB } from "./db";
import User from "@/models/User";
import { Category, MenuItem } from "@/models/Menu";
import Table from "@/models/Table";

async function seed() {
  try {
    console.log("🌱 Connecting to database...");
    await connectDB();

    // 1. Create Default Admin (Username: admin / Password: admin123)
    // Clear existing admin to update username smoothly
    await User.deleteMany({ role: "ADMIN" });

    const passwordHash = await bcrypt.hash("admin123", 10);
    await User.create({
      name: "Cafe Admin",
      email: "admin", // Using "admin" as username/identifier
      phone: "9876543210",
      passwordHash,
      role: "ADMIN",
    });
    console.log("✅ Admin user created (username: admin / password: admin123)");

    // 2. Create Default Categories
    let category = await Category.findOne({ name: "Beverages" });
    if (!category) {
      category = await Category.create({
        name: "Beverages",
        description: "Hot and cold drinks",
        displayOrder: 1,
      });
      console.log("✅ Category created: Beverages");
    }

    // 3. Create Sample Menu Items
    const itemExists = await MenuItem.findOne({ name: "Cappuccino" });
    if (!itemExists && category) {
      await MenuItem.create({
        categoryId: category._id,
        name: "Cappuccino",
        description: "Rich espresso topped with velvety foam",
        price: 4.5,
        isAvailable: true,
        isVeg: true,
        preparationTime: 10,
        customizationGroups: [
          {
            name: "Sugar Level",
            minSelect: 1,
            maxSelect: 1,
            options: [
              { name: "Normal Sugar", price: 0 },
              { name: "Less Sugar", price: 0 },
              { name: "No Sugar", price: 0 },
            ],
          },
        ],
      });
      console.log("✅ Menu Item created: Cappuccino");
    }

    // 4. Create Tables
    const tableExists = await Table.findOne({ tableNumber: "1" });
    if (!tableExists) {
      await Table.create({
        tableNumber: "1",
        capacity: 4,
        floorSection: "Main Dining",
        status: "AVAILABLE",
      });
      console.log("✅ Table created: T-1");
    }

    console.log("🎉 Seeding completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  }
}

seed();