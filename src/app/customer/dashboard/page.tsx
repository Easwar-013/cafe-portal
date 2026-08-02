'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coffee,
  Award,
  Clock,
  ShoppingBag,
  LogOut,
  ArrowRight,
  QrCode,
  Sparkles,
  Utensils,
  Loader2,
  CheckCircle2,
  Flame,
  History,
  MessageSquarePlus,
} from 'lucide-react';

interface ActiveOrder {
  _id: string;
  orderNumber: string;
  status: 'PENDING' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'SERVED' | 'COMPLETED';
  tableNumber?: string;
  items: Array<{ name: string; quantity: number }>;
}

let socket: Socket;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

export default function CustomerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [activeOrders, setActiveOrders] = useState<ActiveOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const getCookie = (name: string) => {
      const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
      return match ? decodeURIComponent(match[2]) : null;
    };

    let storedUser = localStorage.getItem('user');
    let token = localStorage.getItem('token');

    if (!storedUser || !token) {
      const cookieToken = getCookie('token');
      const cookieUser = getCookie('user_session');

      if (cookieToken && cookieUser) {
        token = cookieToken;
        storedUser = cookieUser;
        localStorage.setItem('token', cookieToken);
        localStorage.setItem('user', cookieUser);
      }
    }

    let userId = '';

    if (storedUser && token) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);

        userId = parsedUser._id || parsedUser.id || parsedUser.email || 'guest';

        fetchFreshUserProfile(userId);
        fetchCustomerActiveOrders(userId);
      } catch (e) {
        console.error('Failed to parse user session', e);
        handleLogout();
      }
    } else {
      router.replace('/login');
    }
    setLoading(false);

    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3000', {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 3,
    });

    socket.on('connect', () => {
      socket.emit('join_room', 'kds_room');
      if (userId) {
        socket.emit('join_room', `user_${userId}`);
      }
    });

    socket.on('loyalty:updated', (data: { loyaltyPoints: number }) => {
      setUser((prev: any) => {
        if (!prev) return prev;
        const updated = { ...prev, loyaltyPoints: data.loyaltyPoints };
        localStorage.setItem('user', JSON.stringify(updated));
        return updated;
      });
    });

    socket.on('order:status_updated', () => {
      if (userId) {
        fetchCustomerActiveOrders(userId);
        fetchFreshUserProfile(userId);
      }
    });

    socket.on('order:new', () => {
      if (userId) {
        fetchCustomerActiveOrders(userId);
        fetchFreshUserProfile(userId);
      }
    });

    const pollInterval = setInterval(() => {
      if (userId) {
        fetchCustomerActiveOrders(userId);
        fetchFreshUserProfile(userId);
      }
    }, 5000);

    return () => {
      if (socket) socket.disconnect();
      clearInterval(pollInterval);
    };
  }, [router]);

  const fetchFreshUserProfile = async (userId: string) => {
    try {
      const res = await fetch(`/api/user/profile?userId=${userId}`);
      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
      }
    } catch (err) {
      console.error('Failed to fetch user profile', err);
    }
  };

  const fetchCustomerActiveOrders = async (userId: string) => {
    try {
      const res = await fetch('/api/orders');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const active = data.data.filter(
          (o: any) =>
            (o.customerId === userId || o.customerId?._id === userId) &&
            o.status !== 'COMPLETED' &&
            o.status !== 'SERVED'
        );

        setActiveOrders(active);
      }
    } catch (err) {
      console.error('Failed to fetch active customer orders', err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
    document.cookie = 'user_session=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf7f2] flex flex-col items-center justify-center space-y-3">
        <Loader2 className="w-8 h-8 text-[#8c5628] animate-spin" />
        <p className="text-xs font-bold text-[#8c7462]">Loading your dashboard...</p>
      </div>
    );
  }

  if (!user) return null;

  // Robust Role & Display Name Resolution to prevent fallback bugs
  const emailPrefix = user.email ? user.email.split('@')[0] : '';
  const isAdminUser =
    user.role === 'ADMIN' ||
    /admin/i.test(user.name || '') ||
    /admin/i.test(emailPrefix);

  const displayName = isAdminUser
    ? 'Valued Guest'
    : user.name && user.name !== 'Cafe Admin'
    ? user.name
    : emailPrefix || 'Customer';

  const loyaltyBalance = user.loyaltyPoints ?? 0;
  const rupeeDiscountValue = loyaltyBalance.toFixed(2);
  const totalVisits = user.visitCount ?? 1;

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#3d271d] font-sans pb-12">
      {/* Top Header */}
      <header className="bg-white border-b border-[#e8dfd1] px-6 py-4 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#8c5628] text-white rounded-2xl shadow-md">
              <Coffee className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-[#3d271d]">Artisan Café</h1>
              <p className="text-[11px] text-[#8c7462]">Customer Dining Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* User Profile Badge with Profile Picture Support */}
            <div className="flex items-center gap-2 bg-[#f3e8d8] px-3 py-1.5 rounded-2xl border border-[#e8dfd1]">
              {user?.image ? (
                <img
                  src={user.image}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover border border-[#8c5628]"
                  onError={(e: any) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}

              <div 
                className="w-6 h-6 rounded-full bg-[#8c5628] text-white items-center justify-center text-[10px] font-black"
                style={{ display: user?.image ? 'none' : 'flex' }}
              >
                {displayName.charAt(0).toUpperCase()}
              </div>

              <span className="text-xs font-bold text-[#3d271d] capitalize">
                {displayName}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        {/* Welcome Banner */}
        <motion.div
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-gradient-to-r from-[#8c5628] to-[#72431d] text-white p-8 rounded-3xl shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
        >
          <div className="space-y-2 max-w-lg">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5" /> Welcome, {displayName}!
            </span>
            <h2 className="text-2xl font-black leading-tight">
              Ready for a freshly brewed cup?
            </h2>
            <p className="text-xs text-amber-100 leading-relaxed">
              Scan your table QR code to browse our artisanal menu, place digital orders, and earn loyalty reward points!
            </p>
          </div>

          <Link href="/qr-menu">
            <div className="px-6 py-3.5 bg-white text-[#8c5628] hover:bg-amber-50 font-black text-xs rounded-2xl transition shadow-lg flex items-center gap-2 whitespace-nowrap cursor-pointer">
              <QrCode className="w-4 h-4" /> Open Digital Menu
            </div>
          </Link>
        </motion.div>

        {/* Top Summary Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
        >
          {/* Loyalty Balance */}
          <motion.div variants={itemVariants} className="bg-white p-6 rounded-3xl border border-[#e8dfd1] shadow-sm space-y-2">
            <div className="flex justify-between items-center text-[#8c7462]">
              <span className="text-xs font-bold">Loyalty Balance</span>
              <Award className="w-5 h-5 text-amber-500" />
            </div>
            
            <AnimatePresence mode="wait">
              <motion.p
                key={loyaltyBalance}
                initial={{ scale: 1.2, color: '#10b981' }}
                animate={{ scale: 1, color: '#8c5628' }}
                transition={{ duration: 0.4 }}
                className="text-3xl font-black"
              >
                {loyaltyBalance} pts
              </motion.p>
            </AnimatePresence>

            <p className="text-[11px] text-emerald-600 font-bold">
              Redeemable for ₹{rupeeDiscountValue} off your next order (Earn 1 pt per ₹50 spent)
            </p>
          </motion.div>

          {/* Café Visits Card */}
          <motion.div variants={itemVariants} className="bg-white p-6 rounded-3xl border border-[#e8dfd1] shadow-sm space-y-2">
            <div className="flex justify-between items-center text-[#8c7462]">
              <span className="text-xs font-bold">Café Visits</span>
              <ShoppingBag className="w-5 h-5 text-purple-500" />
            </div>
            <p className="text-3xl font-black text-[#3d271d]">
              {totalVisits} {totalVisits === 1 ? 'Visit' : 'Visits'}
            </p>
            <p className="text-[11px] text-[#8c7462]">Member since 2026</p>
          </motion.div>
        </motion.div>

        {/* Active Kitchen Orders */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#e8dfd1] pb-3">
            <h3 className="font-black text-lg text-[#3d271d] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#8c5628]" /> Active Kitchen Orders ({activeOrders.length})
            </h3>
            <Link
              href="/qr-menu"
              className="text-xs font-bold text-[#8c5628] hover:underline flex items-center gap-1"
            >
              + Order More Items
            </Link>
          </div>

          {activeOrders.length === 0 ? (
            <div className="bg-white border border-[#e8dfd1] rounded-3xl p-8 text-center text-xs font-semibold text-[#8c7462] space-y-2 shadow-sm">
              <Clock className="w-8 h-8 text-[#8c5628] mx-auto opacity-40" />
              <p className="text-sm font-bold text-[#3d271d]">No Active Kitchen Orders</p>
              <p className="text-xs text-[#8c7462]">Scan or open the menu to place an order at your table.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                {activeOrders.map((ord) => (
                  <motion.div
                    key={ord._id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="bg-white p-6 rounded-3xl border border-[#e8dfd1] shadow-sm space-y-3 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between border-b border-[#f3e8d8] pb-2">
                        <div>
                          <span className="text-base font-black text-[#3d271d]">{ord.orderNumber}</span>
                          <p className="text-[10px] text-[#8c7462]">Table {ord.tableNumber || '1'}</p>
                        </div>
                        <span
                          className={`text-[9px] font-black px-2.5 py-1 rounded-full uppercase ${
                            ord.status === 'READY'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : ord.status === 'PREPARING'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-blue-100 text-blue-800 border border-blue-200'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </div>

                      <div className="pt-3 space-y-1">
                        <p className="text-xs font-bold text-[#8c5628] flex items-center gap-1">
                          {ord.status === 'PREPARING' ? (
                            <span className="flex items-center gap-1 text-amber-600 font-bold">
                              <Flame className="w-3.5 h-3.5 animate-pulse text-amber-500" /> Chef is preparing your order
                            </span>
                          ) : ord.status === 'READY' ? (
                            <span className="flex items-center gap-1 text-emerald-600 font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Order is ready for pickup!
                            </span>
                          ) : (
                            'Sent to kitchen'
                          )}
                        </p>

                        <div className="pt-2 space-y-1">
                          {ord.items?.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-xs text-[#3d271d]">
                              <span className="font-semibold">{item.name}</span>
                              <span className="font-black text-[#8c5628]">x{item.quantity}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-4">
          <h3 className="font-black text-base text-[#3d271d] border-b border-[#f3e8d8] pb-3">
            Quick Customer Actions
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link href="/qr-menu">
              <div className="p-4 bg-[#faf7f2] border border-[#e8dfd1] hover:border-[#8c5628] rounded-2xl transition flex items-center justify-between group cursor-pointer h-full">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-[#f3e8d8] text-[#8c5628] rounded-xl font-bold">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-[#3d271d]">Order Food & Drinks</h4>
                    <p className="text-[11px] text-[#8c7462]">Browse menu & add items</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8c5628] group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            <Link href="/customer/history">
              <div className="p-4 bg-[#faf7f2] border border-[#e8dfd1] hover:border-[#8c5628] rounded-2xl transition flex items-center justify-between group cursor-pointer h-full">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-[#f3e8d8] text-[#8c5628] rounded-xl font-bold">
                    <History className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-[#3d271d]">Order History</h4>
                    <p className="text-[11px] text-[#8c7462]">View past receipts & reorder</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8c5628] group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>

            <Link href="/customer/feedback">
              <div className="p-4 bg-[#faf7f2] border border-[#e8dfd1] hover:border-[#8c5628] rounded-2xl transition flex items-center justify-between group cursor-pointer h-full">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-[#f3e8d8] text-[#8c5628] rounded-xl font-bold">
                    <MessageSquarePlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-[#3d271d]">Write Feedback & Review</h4>
                    <p className="text-[11px] text-[#8c7462]">Share your café experience</p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8c5628] group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}