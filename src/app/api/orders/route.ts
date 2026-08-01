import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import Table from "@/models/Table";
import User from "@/models/User";
import MenuItem from "@/models/MenuItem";
import mongoose from "mongoose";
import { broadcastEvent } from "@/lib/socket-server";
import { convertPointsToDiscount, deductLoyaltyPoints } from "@/lib/loyalty";

export async function POST(req: Request) {
  try {
    await connectDB();
    const body = await req.json();
    const {
      orderType = "DINE_IN",
      tableId: incomingTableId,
      tableNumber: incomingTableNumber = "1",
      customerId,
      waiterId,
      items,
      discountAmount = 0,
      pointsToRedeem = 0,
    } = body;

    if (!items || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Order must contain at least one item" },
        { status: 400 }
      );
    }

    // 1. Loyalty Points Redemption
    let loyaltyDiscount = 0;
    let pointsUsed = 0;

    if (customerId && pointsToRedeem > 0) {
      const customer = await User.findById(customerId);
      if (customer && customer.loyaltyPoints > 0) {
        const redemption = convertPointsToDiscount(
          pointsToRedeem,
          customer.loyaltyPoints
        );
        loyaltyDiscount = redemption.discount;
        pointsUsed = redemption.pointsUsed;
      }
    }

    const totalDiscountAmount = Number(
      (discountAmount + loyaltyDiscount).toFixed(2)
    );

    // 2. Process Order Items
    let subTotal = 0;
    let maxPrepTime = 10;
    const processedItems = [];

    for (const item of items) {
      const itemId = item.menuItemId || item._id || item.id;
      let dbItem: any = null;

      if (itemId && mongoose.Types.ObjectId.isValid(itemId)) {
        dbItem = await MenuItem.findById(itemId);
      } else if (item.name) {
        dbItem = await MenuItem.findOne({ name: item.name });
      }

      const itemPrice = dbItem ? dbItem.price : item.price || 0;
      const itemName = dbItem ? dbItem.name : item.name || "Artisan Item";
      const itemPrepTime =
        dbItem && dbItem.preparationTime ? dbItem.preparationTime : 10;

      const itemTotal = itemPrice * item.quantity;
      subTotal += itemTotal;

      if (itemPrepTime > maxPrepTime) {
        maxPrepTime = itemPrepTime;
      }

      processedItems.push({
        menuItemId: dbItem?._id || (mongoose.Types.ObjectId.isValid(itemId) ? itemId : new mongoose.Types.ObjectId()),
        name: itemName,
        price: itemPrice,
        quantity: item.quantity,
        selectedCustomizations: item.selectedCustomizations || [],
        itemTotal,
        notes: item.notes || "",
      });
    }

    // 3. Dynamic GST Calculation (5%)
    const gstRate = 5;
    const taxableAmount = Math.max(0, subTotal - totalDiscountAmount);
    const gstAmount = Number(((taxableAmount * gstRate) / 100).toFixed(2));
    const grandTotal = Number((taxableAmount + gstAmount).toFixed(2));

    // 4. Handle Table Lookup & Occupied Status for Dine-In
    let tableId = incomingTableId;
    let tableNumber = incomingTableNumber;

    if (orderType === "DINE_IN") {
      let tableDoc = null;
      if (tableId && mongoose.Types.ObjectId.isValid(tableId)) {
        tableDoc = await Table.findById(tableId);
      } else if (tableNumber) {
        tableDoc = await Table.findOne({ tableNumber: tableNumber.toString() });
      }

      if (tableDoc) {
        tableId = tableDoc._id;
        tableNumber = tableDoc.tableNumber;
        tableDoc.status = "OCCUPIED";
        await tableDoc.save();
      }
    }

    // 5. Generate Order Number
    const orderCount = await Order.countDocuments();
    const orderNumber = `ORD-${Date.now().toString().slice(-4)}-${orderCount + 1}`;

    // 6. Calculate Earned Loyalty Points (1 point for every ₹50 spent)
    const pointsEarned = Math.floor(grandTotal / 50);

    // 7. Save Order
    const newOrder = await Order.create({
      orderNumber,
      orderType,
      tableId: tableId || undefined,
      tableNumber,
      customerId: customerId || undefined,
      waiterId: waiterId || undefined,
      items: processedItems,
      subTotal,
      discountAmount: totalDiscountAmount,
      gstRate,
      gstAmount,
      totalAmount: grandTotal,
      grandTotal,
      estimatedPrepTime: maxPrepTime,
      status: "PENDING",
      paymentStatus: "PENDING",
    });

    // 8. Deduct Redeemed Points or Add Earned Loyalty Points to User Document
    let updatedLoyaltyPoints = 0;
    if (customerId && mongoose.Types.ObjectId.isValid(customerId)) {
      if (pointsUsed > 0) {
        await deductLoyaltyPoints(customerId, pointsUsed);
      }
      
      if (pointsEarned > 0) {
        const updatedUser = await User.findByIdAndUpdate(
          customerId,
          { $inc: { loyaltyPoints: pointsEarned } },
          { new: true }
        );
        updatedLoyaltyPoints = updatedUser?.loyaltyPoints || 0;
      }

      try {
        broadcastEvent(`user_${customerId}`, "loyalty:updated", {
          loyaltyPoints: updatedLoyaltyPoints,
          pointsEarned,
        });
      } catch (socketErr) {
        console.error("Socket broadcast warning:", socketErr);
      }
    }

    // 9. Real-time Socket Broadcast
    if (tableId) {
      broadcastEvent("tables_room", "table:status_change", {
        tableId: tableId.toString(),
        status: "OCCUPIED",
      });
    }

    try {
      broadcastEvent("kds_room", "order:new", newOrder);
    } catch (socketErr) {
      console.error("Socket broadcast warning:", socketErr);
    }

    return NextResponse.json(
      {
        success: true,
        data: newOrder,
        loyalty: {
          pointsEarned,
          pointsRedeemed: pointsUsed,
          newBalance: updatedLoyaltyPoints,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Order Creation Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create order" },
      { status: 500 }
    );
  }
}

export async function GET(req: Request) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const orderType = searchParams.get("orderType");

    const query: any = {};
    if (status) {
      query.status = status;
    } else {
      query.status = { $nin: ["COMPLETED", "CANCELLED"] };
    }

    if (orderType) query.orderType = orderType;

    const orders = await Order.find(query).sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: orders });
  } catch (error: any) {
    console.error("GET Orders Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch orders" },
      { status: 500 }
    );
  }
}