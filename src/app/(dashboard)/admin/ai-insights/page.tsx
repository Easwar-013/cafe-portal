"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  AlertTriangle,
  TrendingUp,
  Tag,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  ArrowLeft,
  ShieldAlert,
} from "lucide-react";

interface StockoutAlert {
  ingredientName: string;
  riskLevel: "HIGH" | "MEDIUM" | "LOW";
  estimatedDaysRemaining: number;
  recommendation: string;
}

interface DemandForecast {
  itemName: string;
  trend: "SURGING" | "STABLE" | "DECLINING";
  insight: string;
}

interface Promotion {
  title: string;
  description: string;
  expectedRevenueLift: string;
}

interface AIAnalytics {
  executiveSummary: string;
  stockoutAlerts: StockoutAlert[];
  demandForecast: DemandForecast[];
  suggestedPromotions: Promotion[];
  customerSentimentSummary: {
    overallRatingSentiment: string;
    topPositives: string[];
    topComplaints: string[];
  };
}

export default function AIInsightsDashboard() {
  const [data, setData] = useState<AIAnalytics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchAIInsights = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/ai-analytics", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();
      if (result.success) {
        setData(result.analytics);
      }
    } catch (err) {
      console.error("Failed to load AI analytics", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAIInsights();
  }, []);

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#3d271d] font-sans pb-12">
      {/* Top Header */}
      <header className="bg-white border-b border-[#e8dfd1] px-6 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/dashboard"
              className="p-2 bg-[#f3e8d8] hover:bg-[#8c5628] text-[#8c5628] hover:text-white rounded-xl transition shadow-sm"
              title="Back to Admin Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="p-2.5 bg-[#8c5628] text-white rounded-2xl shadow-md">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-black text-[#3d271d]">
                Gemini AI Smart Analytics
              </h1>
              <p className="text-[11px] text-[#8c7462]">
                Real-time demand forecasting, stock predictions & smart promotions
              </p>
            </div>
          </div>

          <button
            onClick={fetchAIInsights}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-bold rounded-xl transition shadow-md"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Analyzing..." : "Refresh AI Analysis"}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-6 pt-8 space-y-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-28 text-[#8c7462] space-y-4">
            <div className="p-4 bg-[#f3e8d8] rounded-full border border-[#e8dfd1] animate-bounce">
              <Sparkles className="w-10 h-10 text-[#8c5628]" />
            </div>
            <p className="text-sm font-bold text-[#3d271d]">
              Analyzing sales trends, inventory velocity & customer feedback...
            </p>
            <p className="text-xs text-[#8c7462]">Powered by Google Gemini AI Engine</p>
          </div>
        ) : data ? (
          <div className="space-y-8">
            {/* Executive Summary Card */}
            <div className="p-6 bg-white border border-[#e8dfd1] rounded-3xl shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-[#8c5628] font-black text-base border-b border-[#f3e8d8] pb-3">
                <Sparkles className="w-5 h-5" /> Executive Summary
              </div>
              <p className="text-xs md:text-sm text-[#3d271d] leading-relaxed font-medium">
                {data.executiveSummary}
              </p>
            </div>

            {/* Grid Row 1: Stockout Warnings & Demand Forecast */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Stockout Alerts */}
              <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-sm font-black flex items-center gap-2 text-rose-600 border-b border-[#f3e8d8] pb-3">
                  <AlertTriangle className="w-5 h-5" /> AI Inventory Risk & Stockout Warnings
                </h3>
                <div className="space-y-3">
                  {data.stockoutAlerts?.map((alert, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl space-y-1.5"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs text-[#3d271d]">
                          {alert.ingredientName}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase ${
                            alert.riskLevel === "HIGH"
                              ? "bg-rose-100 text-rose-700 border border-rose-200"
                              : "bg-amber-100 text-amber-800 border border-amber-200"
                          }`}
                        >
                          {alert.riskLevel} RISK ({alert.estimatedDaysRemaining}d left)
                        </span>
                      </div>
                      <p className="text-xs text-[#8c7462] leading-relaxed">
                        {alert.recommendation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Demand Forecast */}
              <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-sm font-black flex items-center gap-2 text-[#8c5628] border-b border-[#f3e8d8] pb-3">
                  <TrendingUp className="w-5 h-5" /> Item Velocity & Demand Prediction
                </h3>
                <div className="space-y-3">
                  {data.demandForecast?.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl space-y-1.5"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs text-[#3d271d]">
                          {item.itemName}
                        </span>
                        <span
                          className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                            item.trend === "SURGING"
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                              : item.trend === "DECLINING"
                              ? "bg-rose-100 text-rose-700 border border-rose-200"
                              : "bg-blue-100 text-blue-800 border border-blue-200"
                          }`}
                        >
                          {item.trend}
                        </span>
                      </div>
                      <p className="text-xs text-[#8c7462] leading-relaxed">{item.insight}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Grid Row 2: Suggested Promos & Sentiment Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Suggested Promotions */}
              <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-sm font-black flex items-center gap-2 text-emerald-700 border-b border-[#f3e8d8] pb-3">
                  <Tag className="w-5 h-5" /> Recommended Smart Promotions & Combos
                </h3>
                <div className="space-y-3">
                  {data.suggestedPromotions?.map((promo, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl space-y-1.5"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs text-[#3d271d]">
                          {promo.title}
                        </span>
                        <span className="text-[11px] bg-emerald-100 border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-lg font-bold">
                          {promo.expectedRevenueLift}
                        </span>
                      </div>
                      <p className="text-xs text-[#8c7462] leading-relaxed">
                        {promo.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Customer Sentiment Summary */}
              <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-sm font-black flex items-center gap-2 text-purple-700 border-b border-[#f3e8d8] pb-3">
                  <ThumbsUp className="w-5 h-5" /> AI Customer Feedback Insights
                </h3>
                <div className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl space-y-4">
                  <p className="text-xs font-bold text-[#3d271d]">
                    Overall Customer Sentiment:{" "}
                    <span className="text-[#8c5628] underline decoration-amber-400 font-extrabold ml-1">
                      {data.customerSentimentSummary?.overallRatingSentiment}
                    </span>
                  </p>

                  <div className="space-y-1.5">
                    <span className="text-xs font-extrabold text-emerald-700 flex items-center gap-1">
                      <ThumbsUp className="w-3.5 h-3.5" /> What Customers Love
                    </span>
                    <ul className="list-disc list-inside text-xs text-[#8c7462] space-y-1 font-medium pl-1">
                      {data.customerSentimentSummary?.topPositives?.map((pos, i) => (
                        <li key={i}>{pos}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-[#e8dfd1]">
                    <span className="text-xs font-extrabold text-rose-600 flex items-center gap-1">
                      <ThumbsDown className="w-3.5 h-3.5" /> Operational Complaints
                    </span>
                    <ul className="list-disc list-inside text-xs text-[#8c7462] space-y-1 font-medium pl-1">
                      {data.customerSentimentSummary?.topComplaints?.map((neg, i) => (
                        <li key={i}>{neg}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 bg-white border border-[#e8dfd1] rounded-3xl text-center space-y-3">
            <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" />
            <h3 className="font-bold text-sm text-[#3d271d]">No AI Analytics Data Found</h3>
            <p className="text-xs text-[#8c7462]">
              Ensure your MongoDB database has sales & inventory records to generate insights.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}