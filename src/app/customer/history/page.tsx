'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Coffee, ArrowLeft, History, Loader2, ShoppingBag, CheckCircle2 } from 'lucide-react';

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
}

interface Order {
  _id: string;
  orderNumber: string;
  tableNumber: string;
  status: string;
  items: OrderItem[];
  totalAmount?: number;
  grandTotal?: number;
  createdAt: string;
}

export default function CustomerOrderHistory() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.replace('/login');
      return;
    }
    try {
      const parsedUser = JSON.parse(storedUser);
      const userId = parsedUser._id || parsedUser.id;
      fetchUserOrders(userId);
    } catch (err) {
      console.error('Failed to parse user', err);
      setLoading(false);
    }
  }, [router]);

  const fetchUserOrders = async (userId: string) => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        // Filter orders belonging to this user
        const userOrders = data.data.filter(
          (o: any) => o.customerId === userId || o.customerId?._id === userId
        );
        setOrders(userOrders);
      }
    } catch (err) {
      console.error('Failed to fetch orders', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#3d271d] font-sans pb-12">
      {/* Header */}
      <header className="bg-white border-b border-[#e8dfd1] px-6 py-4 sticky top-0 z-50">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/customer/dashboard"
              className="p-2 bg-[#f3e8d8] hover:bg-[#8c5628] text-[#8c5628] hover:text-white rounded-xl transition shadow-sm"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="p-2.5 bg-[#8c5628] text-white rounded-2xl shadow-md">
              <History className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-[#3d271d]">Order History</h1>
              <p className="text-[11px] text-[#8c7462]">View past dining receipts & items ordered</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-6 pt-8 space-y-6">
        {loading ? (
          <div className="py-28 flex flex-col items-center justify-center space-y-3 text-[#8c7462]">
            <Loader2 className="w-8 h-8 text-[#8c5628] animate-spin" />
            <p className="text-xs font-bold">Loading your past orders...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-[#e8dfd1] rounded-3xl p-12 text-center space-y-3 shadow-sm">
            <ShoppingBag className="w-10 h-10 text-[#8c5628] mx-auto opacity-40" />
            <h3 className="font-bold text-sm text-[#3d271d]">No Order History Found</h3>
            <p className="text-xs text-[#8c7462]">You haven't placed any orders yet. Visit our menu to order!</p>
            <Link
              href="/qr-menu"
              className="inline-block mt-2 px-5 py-2.5 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-bold rounded-xl transition shadow-md"
            >
              Open Digital Menu
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((ord) => {
              // Calculate the correct total directly from the items array to prevent extra/incorrect database fees or taxes
              const calculatedTotal = ord.items?.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0
              ) || 0;

              return (
                <div
                  key={ord._id}
                  className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#f3e8d8] pb-3 gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-sm text-[#3d271d]">{ord.orderNumber}</span>
                        <span className="text-[10px] bg-[#f3e8d8] text-[#8c5628] font-bold px-2 py-0.5 rounded-md">
                          Table {ord.tableNumber || '1'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#8c7462]">
                        {new Date(ord.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-black px-3 py-1 rounded-full uppercase w-fit ${
                        ord.status === 'COMPLETED' || ord.status === 'SERVED'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {ord.status}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {ord.items?.map((item, i) => (
                      <div key={i} className="flex justify-between items-center text-xs">
                        <span className="font-medium text-[#3d271d]">
                          {item.name} <span className="text-[#8c7462]">x{item.quantity}</span>
                        </span>
                        <span className="font-bold text-[#8c5628]">
                          ₹{(item.price * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-[#f3e8d8] flex justify-between items-center text-xs font-black">
                    <span className="text-[#8c7462]">Total Bill Paid:</span>
                    <span className="text-base text-[#8c5628]">
                      ₹{calculatedTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}