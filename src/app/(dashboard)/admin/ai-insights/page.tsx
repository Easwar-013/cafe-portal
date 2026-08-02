"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  TrendingUp,
  Tag,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  ArrowLeft,
  ShieldAlert,
  IndianRupee,
  Award,
} from "lucide-react";

interface TopProduct {
  itemName: string;
  unitsSold: number;
  revenueGenerated: string;
  performanceInsight: string;
}

interface GrowthStrategy {
  strategyTitle: string;
  description: string;
  expectedImpact: string;
}

interface AIAnalytics {
  executiveSummary: string;
  topSellingProducts: TopProduct[];
  salesGrowthStrategies: GrowthStrategy[];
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
                Gemini AI Sales & Growth Analytics
              </h1>
              <p className="text-[11px] text-[#8c7462]">
                Revenue insights, top earnings drivers & sales acceleration strategies
              </p>
            </div>
          </div>

          <button
            onClick={fetchAIInsights}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-bold rounded-xl transition shadow-md cursor-pointer"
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
              Crunching sales figures and generating revenue growth insights...
            </p>
            <p className="text-xs text-[#8c7462]">Powered by Google Gemini AI Engine</p>
          </div>
        ) : data ? (
          <div className="space-y-8">
            {/* Executive Summary Card */}
            <div className="p-6 bg-white border border-[#e8dfd1] rounded-3xl shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-[#8c5628] font-black text-base border-b border-[#f3e8d8] pb-3">
                <Sparkles className="w-5 h-5" /> Financial & Sales Executive Summary
              </div>
              <p className="text-xs md:text-sm text-[#3d271d] leading-relaxed font-medium">
                {data.executiveSummary}
              </p>
            </div>

            {/* Grid Row 1: Top Revenue Drivers & Growth Strategies */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Selling Products / Earnings Drivers */}
              <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-sm font-black flex items-center gap-2 text-emerald-700 border-b border-[#f3e8d8] pb-3">
                  <Award className="w-5 h-5" /> Top Earnings & Sales Drivers
                </h3>
                <div className="space-y-3">
                  {data.topSellingProducts?.map((prod, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl space-y-1.5"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs text-[#3d271d]">
                          {prod.itemName}
                        </span>
                        <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                          {prod.unitsSold} Sold ({prod.revenueGenerated})
                        </span>
                      </div>
                      <p className="text-xs text-[#8c7462] leading-relaxed">
                        {prod.performanceInsight}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Sales Growth Strategies */}
              <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-sm font-black flex items-center gap-2 text-[#8c5628] border-b border-[#f3e8d8] pb-3">
                  <TrendingUp className="w-5 h-5" /> How to Increase Sales & Earnings
                </h3>
                <div className="space-y-3">
                  {data.salesGrowthStrategies?.map((strat, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl space-y-1.5"
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs text-[#3d271d]">
                          {strat.strategyTitle}
                        </span>
                        <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                          {strat.expectedImpact}
                        </span>
                      </div>
                      <p className="text-xs text-[#8c7462] leading-relaxed">{strat.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Grid Row 2: Customer Sentiment & Feedback Insights */}
            <div className="grid grid-cols-1 gap-6">
              <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-sm font-black flex items-center gap-2 text-purple-700 border-b border-[#f3e8d8] pb-3">
                  <ThumbsUp className="w-5 h-5" /> Customer Feedback & Retention Insights
                </h3>
                <div className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl space-y-4">
                  <p className="text-xs font-bold text-[#3d271d]">
                    Overall Customer Sentiment:{" "}
                    <span className="text-[#8c5628] underline decoration-amber-400 font-extrabold ml-1">
                      {data.customerSentimentSummary?.overallRatingSentiment}
                    </span>
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="text-xs font-extrabold text-emerald-700 flex items-center gap-1">
                        <ThumbsUp className="w-3.5 h-3.5" /> What Customers Love (Drivers of Repeat Sales)
                      </span>
                      <ul className="list-disc list-inside text-xs text-[#8c7462] space-y-1 font-medium pl-1">
                        {data.customerSentimentSummary?.topPositives?.map((pos, i) => (
                          <li key={i}>{pos}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-extrabold text-rose-600 flex items-center gap-1">
                        <ThumbsDown className="w-3.5 h-3.5" /> Areas to Fix to Prevent Revenue Loss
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
          </div>
        ) : (
          <div className="p-8 bg-white border border-[#e8dfd1] rounded-3xl text-center space-y-3">
            <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" />
            <h3 className="font-bold text-sm text-[#3d271d]">No Sales Analytics Data Found</h3>
            <p className="text-xs text-[#8c7462]">
              Ensure your cafe has completed customer orders to generate sales intelligence.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}