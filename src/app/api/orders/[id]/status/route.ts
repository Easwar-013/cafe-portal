import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import Table from "@/models/Table";
import { deductStockForOrder } from "@/lib/inventory-deduction";
import { broadcastEvent } from "@/lib/socket-server";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    const { id } = await params; // Await the params promise

    const body = await req.json();

    // Safely retrieve ID (handling Next.js dynamic params)
    const resolvedParams = await params;
    const orderId = resolvedParams?.id;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "Order ID is required" },
        { status: 400 }
      );
    }

    const { status, paymentStatus, paymentMethod } = await req.json();

    const order = await Order.findById(orderId);
    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 }
      );
    }

    const previousStatus = order.status;

    // Update order fields
    if (status) order.status = status;
    if (paymentStatus) order.paymentStatus = paymentStatus;
    if (paymentMethod) order.paymentMethod = paymentMethod;

    await order.save();

    // AUTO-DEDUCTION TRIGGER: When status transitions to COMPLETED or SERVED
    let inventoryWarnings: string[] = [];
    if (
      (status === "COMPLETED" || status === "SERVED") &&
      previousStatus !== "COMPLETED" &&
      previousStatus !== "SERVED"
    ) {
      try {
        const deductionResult = await deductStockForOrder(order._id.toString());
        inventoryWarnings = deductionResult?.warnings || [];
      } catch (deductErr) {
        console.error("Inventory deduction warning:", deductErr);
      }
    }

    // Free up table if order is COMPLETED or SERVED
    if ((status === "COMPLETED" || status === "SERVED") && order.tableId) {
      const table = await Table.findById(order.tableId);
      if (table) {
        table.status = "AVAILABLE";
        table.activeOrderId = undefined;
        await table.save();

        broadcastEvent("tables_room", "table:status_change", {
          tableId: order.tableId.toString(),
          status: "AVAILABLE",
        });
      }
    }

    // Broadcast Real-Time Socket Updates
    broadcastEvent("kds_room", "order:status_updated", {
      orderId: order._id.toString(),
      status: order.status,
    });

    broadcastEvent(`order_${order._id.toString()}`, "customer:order_status", {
      status: order.status,
    });

    return NextResponse.json({
      success: true,
      data: order,
      inventoryWarnings,
    });
  } catch (error: any) {
    console.error("PATCH Order Status Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update order status" },
      { status: 500 }
    );
  }
}