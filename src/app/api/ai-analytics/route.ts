import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/models/Order";
import { Ingredient } from "@/models/Inventory";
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
        { status: 403 },
      );
    }

    // 1. Gather raw data from MongoDB
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const completedOrders = await Order.find({
      status: "COMPLETED",
      createdAt: { $gte: thirtyDaysAgo },
    }).lean();

    const currentInventory = await Ingredient.find().lean();
    const customerFeedback = await Feedback.find().lean();

    // Aggregations
    const itemSalesCount: Record<string, number> = {};
    let totalRevenue = 0;

    completedOrders.forEach((ord) => {
      totalRevenue += ord.grandTotal || 0;
      ord.items?.forEach((item: any) => {
        itemSalesCount[item.name] =
          (itemSalesCount[item.name] || 0) + item.quantity;
      });
    });

    // Construct Context for Gemini
    const systemPrompt = `
You are an expert Restaurant Operations & AI Analytics Advisor for a modern café.
Analyze the provided operational data and generate actionable insights in JSON format.

OPERATIONAL DATA CONTEXT:
1. Sales Summary (Last 30 Days):
   - Total Revenue: $${totalRevenue.toFixed(2)}
   - Total Orders Completed: ${completedOrders.length}
   - Top Sold Items Count: ${JSON.stringify(itemSalesCount)}

2. Current Ingredient Stock:
   ${JSON.stringify(currentInventory.map((i) => ({ name: i.name, currentStock: i.currentStock, unit: i.unit, minThreshold: i.minThreshold })))}

3. Customer Feedback Highlights:
   ${JSON.stringify(customerFeedback.map((f) => ({ rating: f.rating, reviewText: f.reviewText, tags: f.tags })))}

TASK:
- Identify items at risk of stockout within 48 hours based on sales velocity.
- Summarize customer sentiment strengths and recurring complaints.
- Recommend targeted promotions or combos to boost slow-moving menu items during off-peak hours.
`;

    // Define JSON Output Schema
    const responseSchema = {
      type: "OBJECT",
      properties: {
        executiveSummary: { type: "STRING" },
        stockoutAlerts: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              ingredientName: { type: "STRING" },
              riskLevel: { type: "STRING", enum: ["HIGH", "MEDIUM", "LOW"] },
              estimatedDaysRemaining: { type: "NUMBER" },
              recommendation: { type: "STRING" },
            },
            required: ["ingredientName", "riskLevel", "recommendation"],
          },
        },
        demandForecast: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              itemName: { type: "STRING" },
              trend: {
                type: "STRING",
                enum: ["SURGING", "STABLE", "DECLINING"],
              },
              insight: { type: "STRING" },
            },
            required: ["itemName", "trend", "insight"],
          },
        },
        suggestedPromotions: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              title: { type: "STRING" },
              description: { type: "STRING" },
              expectedRevenueLift: { type: "STRING" },
            },
            required: ["title", "description"],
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
        "stockoutAlerts",
        "demandForecast",
        "suggestedPromotions",
        "customerSentimentSummary",
      ],
    };

    // 2. Call Gemini API using structured response helper
    const aiAnalysis = await generateStructuredAIResponse(
      systemPrompt,
      responseSchema,
    );

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      analytics: aiAnalysis,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
