'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Coffee, ArrowLeft, Star, MessageSquarePlus, Loader2, CheckCircle2 } from 'lucide-react';

interface Order {
  _id: string;
  orderNumber: string;
  createdAt: string;
}

export default function CustomerFeedbackPage() {
  const router = useRouter();
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [tags, setTags] = useState('Great Coffee, Fast Service');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.replace('/login');
      return;
    }
    try {
      const parsedUser = JSON.parse(storedUser);
      const userId = parsedUser._id || parsedUser.id;
      fetchCompletedOrders(userId);
    } catch (err) {
      console.error('Failed to parse user', err);
      setLoading(false);
    }
  }, [router]);

  const fetchCompletedOrders = async (userId: string) => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const userOrders = data.data.filter(
          (o: any) =>
            (o.customerId === userId || o.customerId?._id === userId) &&
            (o.status === 'COMPLETED' || o.status === 'SERVED')
        );
        setCompletedOrders(userOrders);
        if (userOrders.length > 0) {
          setSelectedOrderId(userOrders[0]._id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch orders', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderId) {
      setErrorMsg('Please select a completed order to review.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');

    try {
      const tagArray = tags.split(',').map((t) => t.trim()).filter(Boolean);
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: selectedOrderId,
          rating,
          reviewText,
          tags: tagArray,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSuccessMsg(true);
        setReviewText('');
        setTimeout(() => setSuccessMsg(false), 5000);
      } else {
        setErrorMsg(data.error || 'Failed to submit feedback.');
      }
    } catch (err) {
      setErrorMsg('Server error while submitting feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#3d271d] font-sans pb-12">
      {/* Header */}
      <header className="bg-white border-b border-[#e8dfd1] px-6 py-4 sticky top-0 z-50">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/customer/dashboard"
              className="p-2 bg-[#f3e8d8] hover:bg-[#8c5628] text-[#8c5628] hover:text-white rounded-xl transition shadow-sm"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="p-2.5 bg-[#8c5628] text-white rounded-2xl shadow-md">
              <MessageSquarePlus className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-[#3d271d]">Customer Feedback</h1>
              <p className="text-[11px] text-[#8c7462]">Rate your experience & help us improve</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-2xl mx-auto px-6 pt-8">
        {loading ? (
          <div className="py-28 flex flex-col items-center justify-center space-y-3 text-[#8c7462]">
            <Loader2 className="w-8 h-8 text-[#8c5628] animate-spin" />
            <p className="text-xs font-bold">Loading your recent visits...</p>
          </div>
        ) : (
          <div className="bg-white border border-[#e8dfd1] p-8 rounded-3xl shadow-sm space-y-6">
            {successMsg && (
              <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-center gap-3 text-emerald-800 text-xs font-bold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span>Thank you! Your feedback has been successfully submitted and analyzed.</span>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs font-bold rounded-2xl">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmitFeedback} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-[#3d271d] mb-1.5">
                  Select Completed Order
                </label>
                {completedOrders.length === 0 ? (
                  <p className="text-xs text-rose-600 font-semibold">
                    You have no completed orders available to review yet.
                  </p>
                ) : (
                  <select
                    value={selectedOrderId}
                    onChange={(e) => setSelectedOrderId(e.target.value)}
                    required
                    className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl px-4 py-3 text-xs font-bold text-[#3d271d] focus:outline-none focus:border-[#8c5628]"
                  >
                    {completedOrders.map((ord) => (
                      <option key={ord._id} value={ord._id}>
                        {ord.orderNumber} - {new Date(ord.createdAt).toLocaleDateString()}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3d271d] mb-1.5">Rating (1 to 5 Stars)</label>
                <div className="flex items-center gap-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className="p-1 cursor-pointer focus:outline-none"
                    >
                      <Star
                        className={`w-7 h-7 transition ${
                          star <= rating
                            ? 'text-amber-500 fill-amber-400'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-black text-[#8c5628] ml-2">({rating} / 5 Stars)</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3d271d] mb-1.5">Review Comments</label>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  required
                  placeholder="Tell us about the food quality, ambiance, or service..."
                  className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl p-4 text-xs h-28 focus:outline-none focus:border-[#8c5628]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3d271d] mb-1.5">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="e.g. Great Coffee, Cozy Ambiance, Fast Service"
                  className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl px-4 py-3 text-xs focus:outline-none focus:border-[#8c5628]"
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                type="submit"
                disabled={submitting || completedOrders.length === 0}
                className="w-full py-3.5 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-bold rounded-2xl transition shadow-md cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </motion.button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}