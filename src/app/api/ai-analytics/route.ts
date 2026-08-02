import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import Feedback from "@/models/Feedback";
import { generateStructuredAIResponse } from "@/lib/gemini";
import { verifyRole } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    await connectDB();

    // Verify Admin / Manager authorization
    const authHeader = req.headers.get("authorization");
    const token = authHeader?.split(" ")[1];
    const { authorized } = verifyRole(token, ["ADMIN", "MANAGER"]);

    if (!authorized) {
      return NextResponse.json(
        { error: "Access denied. Admin or Manager role required." },
        { status: 403 }
      );
    }

    // Gather raw data from MongoDB (Last 30 days of active orders & feedback)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const completedOrders = await Order.find({
      status: { $ne: "CANCELLED" },
      createdAt: { $gte: thirtyDaysAgo },
    }).lean();

    const customerFeedback = await Feedback.find().lean();

    // Sales & Earnings Aggregations
    const itemSalesCount: Record<string, number> = {};
    const itemRevenueCount: Record<string, number> = {};
    let totalRevenue = 0;

    completedOrders.forEach((ord: any) => {
      const orderTotal = ord.grandTotal || ord.totalAmount || 0;
      totalRevenue += orderTotal;
      
      ord.items?.forEach((item: any) => {
        const qty = item.quantity || 1;
        const price = item.price || 0;
        itemSalesCount[item.name] = (itemSalesCount[item.name] || 0) + qty;
        itemRevenueCount[item.name] = (itemRevenueCount[item.name] || 0) + (qty * price);
      });
    });

    // Construct Context for Gemini (Sales, Earnings, and Growth Focus)
    const systemPrompt = `
You are an expert Café Revenue Growth & Sales Strategy Advisor. 
Analyze the provided sales data and customer feedback to generate actionable business insights focusing entirely on earnings, sales acceleration, popular products, and customer satisfaction.

OPERATIONAL DATA CONTEXT:
1. Sales & Earnings Summary (Last 30 Days):
   - Total Earnings / Revenue: ₹${totalRevenue.toFixed(2)}
   - Total Orders Completed: ${completedOrders.length}
   - Item Sales Volumes: ${JSON.stringify(itemSalesCount)}
   - Item Revenue Breakdown: ${JSON.stringify(itemRevenueCount)}

2. Customer Feedback Data:
   - Total Reviews: ${customerFeedback.length}
   - Feedback Details: ${JSON.stringify(customerFeedback.map((f: any) => ({ rating: f.rating, reviewText: f.reviewText, tags: f.tags })))}

TASK:
- Provide an Executive Summary highlighting overall financial health, top revenue drivers, and earnings performance based on the active sales data.
- For "topSellingProducts", analyze which items drive the most sales/earnings and give a brief growth insight for each.
- For "salesGrowthStrategies", recommend concrete, high-impact marketing, combo deals, or loyalty initiatives to increase total sales and average order value.
- Summarize customer sentiment strengths and areas for improvement to help drive repeat purchases.
`;

    // Define JSON Output Schema (Sales & Revenue Focus)
    const responseSchema = {
      type: "OBJECT",
      properties: {
        executiveSummary: { type: "STRING" },
        topSellingProducts: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              itemName: { type: "STRING" },
              unitsSold: { type: "NUMBER" },
              revenueGenerated: { type: "STRING" },
              performanceInsight: { type: "STRING" },
            },
            required: ["itemName", "unitsSold", "revenueGenerated", "performanceInsight"],
          },
        },
        salesGrowthStrategies: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              strategyTitle: { type: "STRING" },
              description: { type: "STRING" },
              expectedImpact: { type: "STRING" },
            },
            required: ["strategyTitle", "description", "expectedImpact"],
          },
        },
        customerSentimentSummary: {
          type: "OBJECT",
          properties: {
            overallRatingSentiment: { type: "STRING" },
            topPositives: { type: "ARRAY", items: { type: "STRING" } },
            topComplaints: { type: "ARRAY", items: { type: "STRING" } },
          },
        },
      },
      required: [
        "executiveSummary",
        "topSellingProducts",
        "salesGrowthStrategies",
        "customerSentimentSummary",
      ],
    };

    // Call Gemini API using the updated model identifier
    const aiAnalysis = await generateStructuredAIResponse(
      systemPrompt,
      responseSchema
    );

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      analytics: aiAnalysis,
    });
  } catch (error: any) {
    console.error("AI Insights API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}