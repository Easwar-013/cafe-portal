import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Feedback from "@/models/Feedback";
import Order from "@/models/Order";

// POST submit feedback
export async function POST(req: Request) {
  try {
    await connectDB();
    const { orderId, rating, reviewText, tags } = await req.json();

    const order = await Order.findById(orderId);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Basic sentiment classification (Enhanced by Gemini AI in Phase 5)
    let sentiment: "POSITIVE" | "NEUTRAL" | "NEGATIVE" = "NEUTRAL";
    if (rating >= 4) sentiment = "POSITIVE";
    if (rating <= 2) sentiment = "NEGATIVE";

    const feedback = await Feedback.create({
      orderId,
      customerId: order.customerId,
      rating,
      reviewText,
      sentiment,
      tags,
    });

    return NextResponse.json(
      { success: true, data: feedback },
      { status: 201 },
    );
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET feedback list for Admin dashboard
export async function GET() {
  try {
    await connectDB();
    const feedbacks = await Feedback.find()
      .populate("orderId")
      .populate("customerId", "name email")
      .sort({ createdAt: -1 });
    return NextResponse.json({ success: true, data: feedbacks });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
