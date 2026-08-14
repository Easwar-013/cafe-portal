'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coffee,
  ShoppingCart,
  Search,
  Plus,
  Minus,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Trash2,
  UtensilsCrossed,
  Sparkles,
  ShoppingBag,
  Award,
  X,
  MapPin,
} from 'lucide-react';

interface MenuItem {
  _id: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  image?: string;
  category?: any;
}

interface Category {
  _id: string;
  name: string;
  items: MenuItem[];
}

interface TableItem {
  _id: string;
  tableNumber: string;
  capacity: number;
  floorSection: string;
  status: string;
}

// Animation Variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25 } },
};

export default function PublicQRMenu() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tables, setTables] = useState<TableItem[]>([]);
  const [search, setSearch] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState<'ALL' | 'VEG' | 'NON_VEG' | 'DRINK'>('ALL');
  const [tableNumber, setTableNumber] = useState('1');
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);
  const [placedOrderCount, setPlacedOrderCount] = useState<number>(0);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [cart, setCart] = useState<{ item: MenuItem; quantity: number }[]>([]);

  // Loyalty Points State
  const [user, setUser] = useState<any>(null);
  const [redeemPoints, setRedeemPoints] = useState(false);

  // Optimized parallel data fetching on mount
  useEffect(() => {
    const loadInitialData = async () => {
      setLoading(true);
      await Promise.all([
        fetchMenu(search),
        fetchTables(),
        fetchCustomerProfile(),
      ]);
      setLoading(false);
    };

    loadInitialData();
  }, [search]);

  const fetchCustomerProfile = async () => {
    try {
      const storedUser = localStorage.getItem('user');
      const parsedUser = storedUser ? JSON.parse(storedUser) : null;
      const userId = parsedUser?._id || parsedUser?.id;

      if (userId) {
        const res = await fetch(`/api/user/profile?userId=${userId}`);
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
          localStorage.setItem('user', JSON.stringify(data.user));
        }
      }
    } catch (err) {
      console.error('Failed to load user profile for loyalty', err);
    }
  };

  const fetchMenu = async (searchQuery = '') => {
    try {
      const res = await fetch(`/api/menu/public?search=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      if (data.success) {
        setCategories(data.data || []);
      }
    } catch (err) {
      console.error('Failed to load menu', err);
    }
  };

  const fetchTables = async () => {
    try {
      const res = await fetch('/api/admin/tables');
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.tables)) {
        setTables(data.tables);
        if (data.tables.length > 0) {
          setTableNumber(data.tables[0].tableNumber);
        }
      }
    } catch (err) {
      console.error('Failed to load tables', err);
    }
  };

  // Find current selected table's floor section
  const currentTableObj = tables.find((t) => t.tableNumber === tableNumber);
  const currentTableSection = currentTableObj?.floorSection || 'Main Dining';

  // Cart Handlers
  const getItemQuantity = (itemId: string) => {
    return cart.find((c) => c.item._id === itemId)?.quantity || 0;
  };

  const updateQuantity = (item: MenuItem, delta: number) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.item._id === item._id);
      if (!existing) {
        if (delta > 0) return [...prev, { item, quantity: 1 }];
        return prev;
      }

      const newQty = existing.quantity + delta;
      if (newQty <= 0) {
        return prev.filter((c) => c.item._id !== item._id);
      }

      return prev.map((c) => (c.item._id === item._id ? { ...c, quantity: newQty } : c));
    });
  };

  const clearCart = () => setCart([]);

  const rawCartTotal = cart.reduce((acc, c) => acc + c.item.price * c.quantity, 0);
  const totalItemCount = cart.reduce((a, c) => a + c.quantity, 0);

  // Loyalty Discount Calculation (1 pt = ₹1 discount)
  const availablePoints = user?.loyaltyPoints || 0;
  const maxDiscountAllowed = Math.min(availablePoints, rawCartTotal);
  const pointsToUse = redeemPoints ? Math.floor(maxDiscountAllowed) : 0;
  const discountAmount = pointsToUse;
  const finalPayableTotal = Math.max(0, rawCartTotal - discountAmount);

  // Helper to load Razorpay script dynamically
  const initializeRazorpayScript = () => {
    return new Promise((resolve) => {
      if (typeof window !== 'undefined' && (window as any).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Razorpay Integrated Order Submission Handler
  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    setOrdering(true);

    try {
      const isScriptLoaded = await initializeRazorpayScript();
      if (!isScriptLoaded) {
        alert('Razorpay SDK failed to load. Please check your internet connection.');
        setOrdering(false);
        return;
      }

      // 1. Create order on backend API
      const orderRes = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: finalPayableTotal }),
      });
      const orderData = await orderRes.json();

      if (!orderData.success) {
        alert(orderData.error || 'Could not initiate payment order.');
        setOrdering(false);
        return;
      }

      const storedUser = localStorage.getItem('user');
      const parsedUser = storedUser ? JSON.parse(storedUser) : null;
      const customerId = parsedUser?._id || parsedUser?.id;

      // 2. Configure Razorpay options popup
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'Artisan Café',
        description: `Dine-in Order for Table ${tableNumber}`,
        order_id: orderData.orderId,
        handler: async function (response: any) {
          // 3. Payment verification success, now post order to kitchen database
          try {
            const orderPayload = {
              orderType: 'DINE_IN',
              tableNumber: tableNumber,
              floorSection: currentTableSection,
              customerId: customerId || undefined,
              pointsToRedeem: pointsToUse,
              discountAmount: discountAmount,
              paymentId: response.razorpay_payment_id,
              paymentSignature: response.razorpay_signature,
              items: cart.map((c) => ({
                menuItemId: c.item._id,
                name: c.item.name,
                quantity: c.quantity,
                price: c.item.price,
              })),
              totalAmount: finalPayableTotal,
            };

            const res = await fetch('/api/orders', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(orderPayload),
            });

            const data = await res.json();

            if (res.ok && data.success) {
              setCart([]);
              setIsCheckoutOpen(false);
              setRedeemPoints(false);
              setPlacedOrderCount((prev) => prev + 1);
              setOrderSuccess(true);
              fetchCustomerProfile();
              setTimeout(() => setOrderSuccess(false), 6000);
            } else {
              alert(data.error || 'Payment received, but failed to log order in kitchen system.');
            }
          } catch (err) {
            console.error('Failed to submit order after payment', err);
            alert('Error submitting order to kitchen.');
          } finally {
            setOrdering(false);
          }
        },
        prefill: {
          name: parsedUser?.name || 'Customer',
          email: parsedUser?.email || '',
          contact: parsedUser?.phone || '',
        },
        theme: {
          color: '#8c5628',
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err) {
      console.error('Payment gateway process error', err);
      alert('Error initiating payment gateway.');
      setOrdering(false);
    }
  };

  const getFilteredCategories = () => {
    return categories
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          const categoryName = typeof item.category === 'object' && item.category?.name ? item.category.name : (cat.name || '');
          const isDrinkCategory = /beverage|drink|tea|coffee|chai/i.test(categoryName);

          if (dietaryFilter === 'VEG') return !isDrinkCategory && item.isVeg;
          if (dietaryFilter === 'NON_VEG') return !isDrinkCategory && !item.isVeg;
          if (dietaryFilter === 'DRINK') return isDrinkCategory;
          return true;
        }),
      }))
      .filter((cat) => cat.items.length > 0);
  };

  const filteredCategories = getFilteredCategories();

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#3d271d] font-sans pb-32">
      {/* Top Header */}
      <header className="bg-white border-b border-[#e8dfd1] px-6 py-4 sticky top-0 z-40 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link
              href="/customer/dashboard"
              className="p-2 bg-[#f3e8d8] hover:bg-[#8c5628] text-[#8c5628] hover:text-white rounded-xl transition shadow-sm"
              title="Back to Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="p-2.5 bg-[#8c5628] text-white rounded-2xl shadow-md">
              <Coffee className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-black text-[#3d271d]">Artisan Digital Menu</h1>
              <p className="text-[11px] text-[#8c7462]">Scan, order, and enjoy fresh at your table</p>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-[#faf7f2] border border-[#e8dfd1] px-3 py-1.5 rounded-2xl shadow-sm">
            <MapPin className="w-3.5 h-3.5 text-[#8c5628]" />
            <div className="flex flex-col">
              <span className="text-[9px] font-black text-[#8c7462] uppercase leading-none">Sitting Area:</span>
              <select
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="bg-transparent text-xs font-black text-[#8c5628] focus:outline-none cursor-pointer mt-0.5"
              >
                {tables.length === 0 ? (
                  <option value="1">Table 1 (Main Dining)</option>
                ) : (
                  tables.map((tbl) => (
                    <option key={tbl._id} value={tbl.tableNumber}>
                      Table {tbl.tableNumber} — {tbl.floorSection}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Success Notification Alert */}
      <AnimatePresence>
        {orderSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="max-w-4xl mx-auto px-4 pt-4"
          >
            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-2xl flex items-center justify-between text-emerald-800 text-xs font-bold shadow-sm">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <div>
                  <p className="font-extrabold text-emerald-900">
                    Order #{placedOrderCount} Placed Successfully!
                  </p>
                  <p className="text-[11px] text-emerald-700 font-medium">
                    Sent to Kitchen for Table {tableNumber} ({currentTableSection}).
                  </p>
                </div>
              </div>
              <Link
                href="/customer/dashboard"
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-black transition whitespace-nowrap flex items-center gap-1"
              >
                Track Status →
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-4xl mx-auto px-4 md:px-8 pt-6 space-y-6">
        {/* Active Order Counter Banner */}
        {placedOrderCount > 0 && (
          <div className="p-3 bg-[#f3e8d8]/80 border border-[#e8dfd1] rounded-2xl flex items-center justify-between text-xs font-bold text-[#8c5628]">
            <span className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#8c5628]" />
              {placedOrderCount} order{placedOrderCount > 1 ? 's' : ''} sent to kitchen for Table {tableNumber} ({currentTableSection})
            </span>
            <Link href="/customer/dashboard" className="underline text-[#72431d] font-black">
              View Active Orders
            </Link>
          </div>
        )}

        {/* Search & Dietary Filters */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#8c7462] absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Tea, Cappuccino, snacks & bakery items..."
              className="w-full bg-white border border-[#e8dfd1] rounded-2xl pl-10 pr-4 py-2.5 text-xs font-medium text-[#3d271d] placeholder-[#8c7462] focus:outline-none focus:border-[#8c5628] shadow-sm transition"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => setDietaryFilter('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                dietaryFilter === 'ALL'
                  ? 'bg-[#8c5628] text-white shadow-sm'
                  : 'bg-white border border-[#e8dfd1] text-[#8c7462] hover:bg-[#faf7f2]'
              }`}
            >
              All Items
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => setDietaryFilter('VEG')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                dietaryFilter === 'VEG'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white border border-[#e8dfd1] text-[#8c7462] hover:bg-[#faf7f2]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" /> Veg Only
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => setDietaryFilter('NON_VEG')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                dietaryFilter === 'NON_VEG'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'bg-white border border-[#e8dfd1] text-[#8c7462] hover:bg-[#faf7f2]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-500" /> Non-Veg
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => setDietaryFilter('DRINK')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                dietaryFilter === 'DRINK'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-white border border-[#e8dfd1] text-[#8c7462] hover:bg-[#faf7f2]'
              }`}
            >
              <Coffee className="w-3.5 h-3.5" /> Drink Only
            </motion.button>
          </div>
        </div>

        {/* Loading Indicator */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#8c5628] animate-spin" />
            <p className="text-xs font-bold text-[#8c7462]">Fetching freshly brewed menu items...</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="bg-white border border-[#e8dfd1] rounded-3xl p-12 text-center text-xs font-semibold text-[#8c7462] space-y-2">
            <UtensilsCrossed className="w-8 h-8 text-[#8c5628] mx-auto opacity-50" />
            <p>No food or drink items found matching your filters.</p>
          </div>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-8"
          >
            {filteredCategories.map((cat) => (
              <div key={cat._id} className="space-y-4">
                <h2 className="text-lg font-black text-[#3d271d] border-b border-[#e8dfd1] pb-2 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#8c5628]" /> {cat.name}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {cat.items?.map((item) => {
                    const qty = getItemQuantity(item._id);
                    const categoryName = typeof item.category === 'object' && item.category?.name ? item.category.name : (cat.name || '');
                    const isDrink = /beverage|drink|tea|coffee|chai/i.test(categoryName);

                    return (
                      <motion.div
                        key={item._id}
                        variants={itemVariants}
                        className={`p-4 bg-white border rounded-3xl flex items-center gap-4 shadow-sm transition ${
                          qty > 0 ? 'border-[#8c5628] ring-1 ring-[#8c5628]/20' : 'border-[#e8dfd1]'
                        }`}
                      >
                        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-[#e8dfd1] flex-shrink-0 border border-[#e8dfd1]">
                          <img
                            src={
                              item.image ||
                              'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=300&q=80'
                            }
                            alt={item.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=300&q=80';
                            }}
                          />
                        </div>

                        <div className="space-y-1 flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            {!isDrink && (
                              <span
                                className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                                  item.isVeg ? 'bg-emerald-500' : 'bg-rose-500'
                                }`}
                              />
                            )}
                            <h3 className="font-bold text-sm text-[#3d271d] truncate">{item.name}</h3>
                          </div>
                          <p className="text-xs text-[#8c7462] leading-relaxed font-medium line-clamp-2">
                            {item.description || 'Freshly prepared cafe delicacy'}
                          </p>
                          <div className="flex items-center gap-2 pt-1">
                            <p className="text-sm font-black text-[#8c5628]">
                              ₹{item.price.toFixed(2)}
                            </p>
                            {isDrink && (
                              <span className="text-[9px] bg-[#f3e8d8] text-[#8c5628] font-bold px-2 py-0.5 rounded-md">
                                Drink
                              </span>
                            )}
                          </div>
                        </div>

                        {qty === 0 ? (
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.92 }}
                            onClick={() => updateQuantity(item, 1)}
                            className="flex items-center gap-1 px-3.5 py-2 bg-[#f3e8d8] hover:bg-[#8c5628] text-[#8c5628] hover:text-white font-bold text-xs rounded-xl transition shadow-sm flex-shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add
                          </motion.button>
                        ) : (
                          <div className="flex items-center bg-[#8c5628] text-white rounded-xl shadow-md p-1 flex-shrink-0">
                            <motion.button
                              whileTap={{ scale: 0.85 }}
                              onClick={() => updateQuantity(item, -1)}
                              className="p-1 hover:bg-[#72431d] rounded-lg transition cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </motion.button>
                            <span className="px-2.5 text-xs font-black min-w-[20px] text-center">
                              {qty}
                            </span>
                            <motion.button
                              whileTap={{ scale: 0.85 }}
                              onClick={() => updateQuantity(item, 1)}
                              className="p-1 hover:bg-[#72431d] rounded-lg transition cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </motion.button>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </main>

      {/* Standard Floating Bottom Bar (Always Visible when items in cart) */}
      <AnimatePresence>
        {cart.length > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 350, damping: 28 }}
            className="fixed bottom-0 left-0 right-0 z-50 p-4 max-w-4xl mx-auto"
          >
            <div className="bg-[#8c5628] text-white p-4 rounded-3xl flex items-center justify-between shadow-2xl font-bold">
              <button
                onClick={() => setIsCheckoutOpen(true)}
                className="flex items-center gap-3 text-left hover:opacity-90 transition cursor-pointer"
              >
                <div className="p-2.5 bg-white/20 rounded-2xl relative">
                  <ShoppingCart className="w-5 h-5 text-white" />
                  <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-[#3d271d] text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                    {totalItemCount}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-amber-100 flex items-center gap-1">
                    Table {tableNumber} ({currentTableSection}) • {cart.length} Item Type{cart.length > 1 ? 's' : ''}
                  </p>
                  <p className="text-base font-black text-white">
                    ₹{finalPayableTotal.toFixed(2)} Total
                    {discountAmount > 0 && (
                      <span className="text-xs font-normal text-amber-200 line-through ml-1.5">
                        ₹{rawCartTotal.toFixed(2)}
                      </span>
                    )}
                  </p>
                </div>
              </button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsCheckoutOpen(true)}
                className="px-6 py-3 bg-white text-[#8c5628] hover:bg-amber-50 rounded-2xl text-xs font-black transition shadow-md flex items-center gap-2 cursor-pointer"
              >
                View Cart & Checkout →
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Standard Full Checkout Modal / Drawer */}
      <AnimatePresence>
        {isCheckoutOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-end md:items-center justify-center p-0 md:p-4"
          >
            <motion.div
              initial={{ y: 300, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 300, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="bg-white border border-[#e8dfd1] rounded-t-3xl md:rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-6 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center border-b border-[#f3e8d8] pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-[#f3e8d8] text-[#8c5628] rounded-xl">
                    <ShoppingCart className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-base text-[#3d271d]">Review Your Order</h3>
                    <p className="text-[11px] text-[#8c7462]">
                      Table {tableNumber} ({currentTableSection}) • {totalItemCount} items selected
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsCheckoutOpen(false)}
                  className="p-1.5 bg-[#faf7f2] hover:bg-[#f3e8d8] text-[#3d271d] rounded-full transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Cart Items List */}
              <div className="space-y-3.5 max-h-60 overflow-y-auto pr-1">
                {cart.map((c) => (
                  <div key={c.item._id} className="flex justify-between items-center bg-[#faf7f2] p-3 rounded-2xl border border-[#e8dfd1]">
                    <div className="flex-1 pr-2">
                      <p className="font-bold text-xs text-[#3d271d]">{c.item.name}</p>
                      <p className="text-[11px] text-[#8c5628] font-black">
                        ₹{c.item.price.toFixed(2)} each
                      </p>
                    </div>

                    <div className="flex items-center bg-white border border-[#e8dfd1] rounded-xl p-1 shadow-sm">
                      <button
                        onClick={() => updateQuantity(c.item, -1)}
                        className="p-1 text-[#8c5628] hover:bg-[#f3e8d8] rounded-lg transition cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 font-black text-xs text-[#3d271d]">{c.quantity}</span>
                      <button
                        onClick={() => updateQuantity(c.item, 1)}
                        className="p-1 text-[#8c5628] hover:bg-[#f3e8d8] rounded-lg transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="font-black text-xs text-[#8c5628] w-16 text-right">
                      ₹{(c.item.price * c.quantity).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Clear Cart option */}
              <div className="flex justify-between items-center text-xs">
                <button
                  onClick={clearCart}
                  className="text-rose-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear Cart
                </button>
                <span className="text-[#8c7462] font-semibold">{totalItemCount} total items</span>
              </div>

              {/* Loyalty Points Redemption Toggle Switch */}
              {availablePoints > 0 && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-amber-500 text-white rounded-xl">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-[#3d271d]">
                        Redeem Loyalty Points
                      </p>
                      <p className="text-[10px] text-[#8c7462] font-semibold">
                        You have {availablePoints} pts available (Save up to ₹{maxDiscountAllowed.toFixed(2)})
                      </p>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={redeemPoints}
                      onChange={(e) => setRedeemPoints(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#8c5628]" />
                  </label>
                </div>
              )}

              {/* Billing Summary Breakdown */}
              <div className="bg-[#faf7f2] p-4 rounded-2xl border border-[#e8dfd1] space-y-2 text-xs">
                <div className="flex justify-between text-[#8c7462]">
                  <span>Subtotal Amount:</span>
                  <span className="font-bold text-[#3d271d]">₹{rawCartTotal.toFixed(2)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Loyalty Points Discount ({pointsToUse} pts):</span>
                    <span>-₹{discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-[#e8dfd1] flex justify-between items-center text-sm font-black text-[#3d271d]">
                  <span>Final Payable Total:</span>
                  <span className="text-base text-[#8c5628]">₹{finalPayableTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Submit Order Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                onClick={handlePlaceOrder}
                disabled={ordering}
                className="w-full py-4 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-black rounded-2xl transition shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                {ordering ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Submitting Order...
                  </>
                ) : (
                  `Place Order for Table ${tableNumber} (${currentTableSection}) (₹${finalPayableTotal.toFixed(2)}) →`
                )}
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}