'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useSpring, useTransform } from 'framer-motion';
import {
  Coffee,
  Sparkles,
  Users,
  ChefHat,
  TrendingUp,
  LogOut,
  Utensils,
  UserPlus,
  X,
  UserCheck,
  Pencil,
  Trash2,
  Plus,
  Grid,
  Upload,
  IndianRupee,
  MessageSquare,
  Star,
  User,
} from 'lucide-react';

interface StaffUser {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
}

interface MenuItem {
  _id: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  image?: string;
  category?: any;
}

interface TableItem {
  _id: string;
  tableNumber: string;
  capacity: number;
  floorSection: string;
  status: string;
}

interface FeedbackItem {
  _id: string;
  rating: number;
  reviewText: string;
  sentiment: string;
  tags: string[];
  createdAt: string;
  orderId?: {
    orderNumber?: string;
  };
  customerId?: {
    name?: string;
    email?: string;
  };
}

// Rolling Number Component for smooth odometer-style roll-up on load/refresh
function RollingNumber({ value, prefix = '', decimals = 0 }: { value: number; prefix?: string; decimals?: number }) {
  const spring = useSpring(0, { mass: 0.8, stiffness: 75, damping: 15 });
  const displayValue = useTransform(spring, (latest) => `${prefix}${latest.toFixed(decimals)}`);
  const [displayString, setDisplayString] = useState(`${prefix}${(0).toFixed(decimals)}`);

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  useEffect(() => {
    return displayValue.onChange((v) => setDisplayString(v));
  }, [displayValue]);

  return <span>{displayString}</span>;
}

// Animation Variants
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

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  // Lists & Live KPI States
  const [staffList, setStaffList] = useState<StaffUser[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tableList, setTableList] = useState<TableItem[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackItem[]>([]);
  const [realtimeRevenue, setRealtimeRevenue] = useState<number>(0);

  // Modal Controls
  const [activeModal, setActiveModal] = useState<'NONE' | 'STAFF' | 'FOOD' | 'TABLE'>('NONE');
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [editingFoodId, setEditingFoodId] = useState<string | null>(null);

  // Staff Form State
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffRole, setStaffRole] = useState('CHEF');
  const [staffPassword, setStaffPassword] = useState('staff123');

  // Food Form State with Expanded Categories including Drinks
  const [foodName, setFoodName] = useState('');
  const [foodDesc, setFoodDesc] = useState('');
  const [foodPrice, setFoodPrice] = useState('');
  const [foodCategory, setFoodCategory] = useState('Beverages & Drinks');
  const [foodDietType, setFoodDietType] = useState<'VEG' | 'NON_VEG'>('VEG');
  const [foodImage, setFoodImage] = useState('');

  // Table Form State
  const [tableNum, setTableNum] = useState('');
  const [tableCapacity, setTableCapacity] = useState('4');
  const [tableSection, setTableSection] = useState('Main Dining');

  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    } else {
      router.push('/login');
    }
    fetchStaff();
    fetchMenuItems();
    fetchTables();
    fetchFeedback();
    fetchRealtimeRevenue();
  }, [router]);

  const fetchStaff = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/admin/staff', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.staff)) {
        setStaffList(data.staff.filter((m: StaffUser) => m.role !== 'ADMIN' && m.role !== 'CUSTOMER'));
      }
    } catch (err) {
      console.error('Failed to load staff list', err);
    }
  };

  const fetchMenuItems = async () => {
    try {
      const res = await fetch('/api/admin/menu');
      if (!res.ok) return;
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) return;

      const data = await res.json();
      if (data.success) setMenuItems(data.items || []);
    } catch (err) {
      console.error('Failed to load menu items', err);
    }
  };

  const fetchTables = async () => {
    try {
      const res = await fetch('/api/admin/tables');
      if (!res.ok) return;
      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) return;

      const data = await res.json();
      if (data.success) setTableList(data.tables || []);
    } catch (err) {
      console.error('Failed to load tables', err);
    }
  };

  const fetchFeedback = async () => {
    try {
      const res = await fetch('/api/feedback');
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setFeedbackList(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch feedback list', err);
    }
  };

  // Fetch Real-time Today's Revenue from Database Orders
  const fetchRealtimeRevenue = async () => {
    try {
      const res = await fetch('/api/orders');
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const todayStr = new Date().toDateString();
        
        const total = data.data
          .filter((order: any) => {
            if (order.status === 'CANCELLED') return false;
            const orderDate = order.createdAt ? new Date(order.createdAt).toDateString() : '';
            return orderDate === todayStr;
          })
          .reduce((sum: number, order: any) => sum + (order.grandTotal || order.totalAmount || 0), 0);
        
        setRealtimeRevenue(total);
      }
    } catch (err) {
      console.error('Failed to fetch real-time revenue', err);
    }
  };

  // Convert uploaded image file to Base64
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setFormError('Image size should be less than 2MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFoodImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Edit Food Item Trigger
  const handleEditFoodClick = (item: MenuItem) => {
    setEditingFoodId(item._id);
    setFoodName(item.name);
    setFoodDesc(item.description || '');
    setFoodPrice(item.price.toString());
    const catName = typeof item.category === 'object' && item.category?.name
      ? item.category.name
      : 'Beverages & Drinks';
    setFoodCategory(catName);
    setFoodDietType(item.isVeg ? 'VEG' : 'NON_VEG');
    setFoodImage(item.image || '');
    setFormError('');
    setActiveModal('FOOD');
  };

  // Reset Food Modal State
  const handleNewFoodClick = () => {
    setEditingFoodId(null);
    setFoodName('');
    setFoodDesc('');
    setFoodPrice('');
    setFoodCategory('Beverages & Drinks');
    setFoodDietType('VEG');
    setFoodImage('');
    setFormError('');
    setActiveModal('FOOD');
  };

  // Submit Handlers
  const handleSubmitStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    try {
      const token = localStorage.getItem('token');
      const isEdit = Boolean(editingStaffId);
      const res = await fetch('/api/admin/staff', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(
          isEdit
            ? { id: editingStaffId, name: staffName, email: staffEmail, phone: staffPhone, role: 'CHEF' }
            : { name: staffName, email: staffEmail, phone: staffPhone, role: 'CHEF', password: staffPassword }
        ),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setActiveModal('NONE');
        fetchStaff();
      } else {
        setFormError(data.error || 'Failed to save chef member.');
      }
    } catch (err) {
      setFormError('Server error while saving chef member.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitFood = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    const isDrinkCategory = foodCategory === 'Beverages & Drinks' || foodCategory === 'Drinks & Juices';

    try {
      const isEdit = Boolean(editingFoodId);
      const res = await fetch('/api/admin/menu', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isEdit ? { id: editingFoodId } : {}),
          name: foodName,
          description: foodDesc,
          price: foodPrice,
          categoryName: foodCategory,
          isVeg: isDrinkCategory ? true : foodDietType === 'VEG',
          image: foodImage,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setActiveModal('NONE');
        setEditingFoodId(null);
        setFoodName('');
        setFoodDesc('');
        setFoodPrice('');
        setFoodImage('');
        fetchMenuItems();
      } else {
        setFormError(data.error || `Failed to ${isEdit ? 'update' : 'add'} food item.`);
      }
    } catch (err) {
      setFormError('Server error while processing food item.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError('');

    try {
      const res = await fetch('/api/admin/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber: tableNum,
          capacity: parseInt(tableCapacity),
          floorSection: tableSection,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setActiveModal('NONE');
        setTableNum('');
        fetchTables();
      } else {
        setFormError(data.error || 'Failed to add table.');
      }
    } catch (err) {
      setFormError('Server error while adding table.');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Handlers
  const handleDeleteStaff = async (id: string, name: string) => {
    if (!confirm(`Delete chef member "${name}"?`)) return;
    const token = localStorage.getItem('token');
    await fetch(`/api/admin/staff?id=${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    fetchStaff();
  };

  const handleDeleteFood = async (id: string, name: string) => {
    if (!confirm(`Delete item "${name}" from customer menu?`)) return;
    await fetch(`/api/admin/menu?id=${id}`, { method: 'DELETE' });
    fetchMenuItems();
  };

  const handleDeleteTable = async (id: string, num: string) => {
    if (!confirm(`Delete Table T-${num}?`)) return;
    await fetch(`/api/admin/tables?id=${id}`, { method: 'DELETE' });
    fetchTables();
  };

  const handleLogout = () => {
    localStorage.clear();
    document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
    router.push('/login');
  };

  if (!user) return null;

  const isCurrentDrinkCategory = foodCategory === 'Beverages & Drinks' || foodCategory === 'Drinks & Juices';

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#3d271d] font-sans pb-12">
      {/* Top Header */}
      <header className="bg-white border-b border-[#e8dfd1] px-6 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#8c5628] text-white rounded-2xl shadow-md">
              <Coffee className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-[#3d271d]">Artisan Café Admin</h1>
              <p className="text-[11px] text-[#8c7462]">Executive Control & Management Hub</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold bg-[#f3e8d8] px-3 py-1.5 rounded-xl border border-[#e8dfd1]">
              👤 Cafe Admin (ADMIN)
            </span>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleLogout}
              className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-10 space-y-10">
        {/* KPI Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {/* Dynamic Real-Time Revenue Card */}
          <motion.div variants={itemVariants} className="bg-white p-6 rounded-3xl border border-[#e8dfd1] shadow-sm space-y-2">
            <div className="flex justify-between items-center text-[#8c7462]">
              <span className="text-xs font-bold">Today's Revenue</span>
              <IndianRupee className="w-5 h-5 text-[#8c5628]" />
            </div>
            <p className="text-3xl font-black text-[#3d271d]">
              ₹<RollingNumber value={realtimeRevenue} decimals={2} />
            </p>
            <p className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> Calculated live for today's orders
            </p>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-white p-6 rounded-3xl border border-[#e8dfd1] shadow-sm space-y-2">
            <div className="flex justify-between items-center text-[#8c7462]">
              <span className="text-xs font-bold">Menu Food & Drinks</span>
              <Utensils className="w-5 h-5 text-[#8c5628]" />
            </div>
            <p className="text-3xl font-black text-[#3d271d]">
              <RollingNumber value={menuItems.length} /> Items
            </p>
            <p className="text-[11px] font-semibold text-emerald-600">Active in Customer Menu</p>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-white p-6 rounded-3xl border border-[#e8dfd1] shadow-sm space-y-2">
            <div className="flex justify-between items-center text-[#8c7462]">
              <span className="text-xs font-bold">Total Cafe Tables</span>
              <Grid className="w-5 h-5 text-[#8c5628]" />
            </div>
            <p className="text-3xl font-black text-[#3d271d]">
              <RollingNumber value={tableList.length} /> Tables
            </p>
            <p className="text-[11px] font-semibold text-amber-600">Active floor layout</p>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-white p-6 rounded-3xl border border-[#e8dfd1] shadow-sm space-y-2">
            <div className="flex justify-between items-center text-[#8c7462]">
              <span className="text-xs font-bold">Kitchen Staff</span>
              <UserCheck className="w-5 h-5 text-[#8c5628]" />
            </div>
            <p className="text-3xl font-black text-[#3d271d]">
              <RollingNumber value={staffList.length} /> Chefs
            </p>
            <p className="text-[11px] font-semibold text-emerald-600">Active Kitchen Staff</p>
          </motion.div>
        </motion.div>

        {/* Operational Portals Navigation */}
        <div className="space-y-4">
          <h2 className="text-xl font-black text-[#3d271d]">Operational Portals</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Link href="/admin/ai-insights">
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                className="bg-white p-6 rounded-3xl border border-[#e8dfd1] shadow-sm hover:border-[#8c5628] hover:shadow-md transition space-y-4 group cursor-pointer"
              >
                <div className="p-3 bg-[#f3e8d8] text-[#8c5628] rounded-2xl w-fit group-hover:bg-[#8c5628] group-hover:text-white transition">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#3d271d]">Gemini AI Analytics</h3>
                  <p className="text-xs text-[#8c7462] mt-1 leading-relaxed">Demand forecasting & AI sales predictions.</p>
                </div>
              </motion.div>
            </Link>

            <Link href="/chef/kds">
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                className="bg-white p-6 rounded-3xl border border-[#e8dfd1] shadow-sm hover:border-[#8c5628] hover:shadow-md transition space-y-4 group cursor-pointer"
              >
                <div className="p-3 bg-[#f3e8d8] text-[#8c5628] rounded-2xl w-fit group-hover:bg-[#8c5628] group-hover:text-white transition">
                  <ChefHat className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-[#3d271d]">Kitchen Display System (KDS)</h3>
                  <p className="text-xs text-[#8c7462] mt-1 leading-relaxed">Live order queue & active preparation timers for chefs.</p>
                </div>
              </motion.div>
            </Link>
          </div>
        </div>

        {/* Customer Feedback & Reviews Section */}
        <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-[#f3e8d8] pb-4">
            <div>
              <h2 className="text-lg font-black text-[#3d271d] flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#8c5628]" /> Customer Feedback & Reviews
              </h2>
              <p className="text-xs text-[#8c7462]">Real-time ratings and reviews submitted by customers</p>
            </div>
            <span className="text-xs font-bold bg-[#f3e8d8] text-[#8c5628] px-3 py-1 rounded-xl">
              {feedbackList.length} Total Reviews
            </span>
          </div>

          {feedbackList.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#8c7462] space-y-1">
              <MessageSquare className="w-8 h-8 mx-auto opacity-30 text-[#8c5628]" />
              <p className="font-bold text-sm text-[#3d271d]">No Customer Feedback Yet</p>
              <p>Reviews submitted from the customer portal will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <AnimatePresence>
                {feedbackList.map((fb) => (
                  <motion.div
                    key={fb._id}
                    variants={itemVariants}
                    layout
                    className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-[#8c5628]" />
                          <span className="text-xs font-black text-[#3d271d]">
                            {fb.customerId?.name || fb.customerId?.email?.split('@')[0] || 'Anonymous Customer'}
                          </span>
                        </div>
                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                            fb.sentiment === 'POSITIVE'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                              : fb.sentiment === 'NEGATIVE'
                              ? 'bg-rose-100 text-rose-800 border border-rose-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {fb.sentiment}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 pt-1">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${
                              i < fb.rating ? 'text-amber-500 fill-amber-400' : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>

                      <p className="text-xs font-medium text-[#3d271d] italic pt-1">
                        "{fb.reviewText || 'No comment provided.'}"
                      </p>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#e8dfd1]">
                      {fb.tags && fb.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {fb.tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className="text-[9px] bg-white border border-[#e8dfd1] text-[#8c7462] px-2 py-0.5 rounded-md font-bold"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="flex justify-between items-center text-[10px] text-[#8c7462]">
                        <span>Order: {fb.orderId?.orderNumber || 'N/A'}</span>
                        <span>{new Date(fb.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Menu Items Management (Food & Drinks) */}
        <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#f3e8d8] pb-4">
            <div>
              <h2 className="text-lg font-black text-[#3d271d] flex items-center gap-2">
                <Utensils className="w-5 h-5 text-[#8c5628]" /> Menu Items (Food & Drinks)
              </h2>
              <p className="text-xs text-[#8c7462]">Add, update, or categorize items for the Customer Digital Menu</p>
            </div>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleNewFoodClick}
              className="px-4 py-2.5 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-sm w-fit cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Menu Item
            </motion.button>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            <AnimatePresence>
              {menuItems.map((item) => {
                const categoryName = typeof item.category === 'object' && item.category?.name ? item.category.name : '';
                const isDrink = /beverage|drink|tea|coffee|chai/i.test(categoryName);

                return (
                  <motion.div
                    key={item._id}
                    variants={itemVariants}
                    layout
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl flex items-center gap-3"
                  >
                    {/* Product Thumbnail Image */}
                    <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#e8dfd1] flex-shrink-0 border border-[#e8dfd1]">
                      <img
                        src={item.image || 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=300&q=80'}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=300&q=80';
                        }}
                      />
                    </div>

                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {!isDrink && (
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${item.isVeg ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        )}
                        <h4 className="font-bold text-xs text-[#3d271d] truncate">{item.name}</h4>
                      </div>
                      <p className="text-[11px] text-[#8c7462] line-clamp-1">{item.description}</p>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-black text-[#8c5628]">₹{item.price.toFixed(2)}</p>
                        <span className="text-[9px] bg-[#f3e8d8] text-[#8c5628] font-bold px-2 py-0.5 rounded-md">
                          {categoryName || 'General'}
                        </span>
                      </div>
                    </div>

                    {/* Edit & Delete Action Buttons */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleEditFoodClick(item)}
                        className="p-2 bg-white hover:bg-[#f3e8d8] text-[#8c5628] rounded-xl border border-[#e8dfd1] transition cursor-pointer"
                        title="Edit Item"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleDeleteFood(item._id, item.name)}
                        className="p-2 bg-white hover:bg-rose-50 text-rose-600 rounded-xl border border-rose-200 transition cursor-pointer"
                        title="Delete Item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Cafe Tables Management */}
        <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#f3e8d8] pb-4">
            <div>
              <h2 className="text-lg font-black text-[#3d271d] flex items-center gap-2">
                <Grid className="w-5 h-5 text-[#8c5628]" /> Manage Café Tables
              </h2>
              <p className="text-xs text-[#8c7462]">Control total tables, floor sections, or remove tables</p>
            </div>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setFormError('');
                setActiveModal('TABLE');
              }}
              className="px-4 py-2.5 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-sm w-fit cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add New Table
            </motion.button>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4"
          >
            <AnimatePresence>
              {tableList.map((tbl) => (
                <motion.div
                  key={tbl._id}
                  variants={itemVariants}
                  layout
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl flex flex-col justify-between space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-black text-sm text-[#3d271d]">T-{tbl.tableNumber}</h4>
                      <p className="text-[10px] text-[#8c7462]">{tbl.floorSection}</p>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => handleDeleteTable(tbl._id, tbl.tableNumber)}
                      className="p-1.5 bg-white text-rose-600 hover:bg-rose-50 rounded-lg border border-rose-200 transition cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </motion.button>
                  </div>
                  <div className="text-[10px] font-bold text-[#8c5628] bg-[#f3e8d8] px-2 py-0.5 rounded-md w-fit">
                    {tbl.capacity} Seats
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Kitchen Staff Management */}
        <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#f3e8d8] pb-4">
            <div>
              <h2 className="text-lg font-black text-[#3d271d] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#8c5628]" /> Kitchen Staff Roster
              </h2>
              <p className="text-xs text-[#8c7462]">Manage Kitchen Display System (KDS) Chefs</p>
            </div>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setEditingStaffId(null);
                setStaffName('');
                setStaffEmail('');
                setStaffPhone('');
                setStaffRole('CHEF');
                setFormError('');
                setActiveModal('STAFF');
              }}
              className="px-4 py-2.5 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-bold rounded-xl transition flex items-center gap-2 shadow-sm w-fit cursor-pointer"
            >
              <UserPlus className="w-4 h-4" /> Add New Chef Member
            </motion.button>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            <AnimatePresence>
              {staffList.map((member) => (
                <motion.div
                  key={member._id}
                  variants={itemVariants}
                  layout
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="p-4 bg-[#faf7f2] border border-[#e8dfd1] rounded-2xl flex justify-between items-center"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-xs text-[#3d271d]">{member.name}</h4>
                      <span className="text-[9px] font-black px-2 py-0.5 rounded-full uppercase bg-orange-100 text-orange-800 border border-orange-200">
                        CHEF
                      </span>
                    </div>
                    <p className="text-[11px] text-[#8c7462]">{member.email}</p>
                    <p className="text-[10px] text-[#8c7462] font-mono">{member.phone}</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => {
                        setEditingStaffId(member._id);
                        setStaffName(member.name);
                        setStaffEmail(member.email);
                        setStaffPhone(member.phone);
                        setStaffRole('CHEF');
                        setFormError('');
                        setActiveModal('STAFF');
                      }}
                      className="p-2 bg-white hover:bg-[#f3e8d8] text-[#8c5628] rounded-xl border border-[#e8dfd1] transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => handleDeleteStaff(member._id, member.name)}
                      className="p-2 bg-white hover:bg-rose-50 text-rose-600 rounded-xl border border-rose-200 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      </main>

      {/* MODAL: Add / Edit Menu Item (Food & Drinks) */}
      <AnimatePresence>
        {activeModal === 'FOOD' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 15 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="bg-white border border-[#e8dfd1] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-[#f3e8d8] pb-3">
                <h3 className="font-black text-base text-[#3d271d]">
                  {editingFoodId ? 'Edit Menu Item' : 'Add New Menu Item'}
                </h3>
                <button onClick={() => setActiveModal('NONE')} className="p-1 text-[#8c7462] cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {formError && <div className="p-2 bg-red-50 text-red-600 text-xs font-bold rounded-xl">{formError}</div>}

              <form onSubmit={handleSubmitFood} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#3d271d] mb-1">Item Name</label>
                  <input
                    type="text"
                    value={foodName}
                    onChange={(e) => setFoodName(e.target.value)}
                    required
                    placeholder="e.g. Masala Chai / Cappuccino / Chicken Sandwich"
                    className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3d271d] mb-1">Product Photo Upload</label>
                  <div className="relative border-2 border-dashed border-[#e8dfd1] rounded-2xl p-4 bg-[#faf7f2] hover:border-[#8c5628] transition flex flex-col items-center justify-center cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <Upload className="w-5 h-5 text-[#8c5628] mb-1" />
                    <span className="text-xs font-bold text-[#3d271d]">Click to browse & upload image</span>
                    <span className="text-[10px] text-[#8c7462]">PNG, JPG, WEBP up to 2MB</span>
                  </div>
                </div>

                {foodImage && (
                  <div className="w-full h-28 rounded-2xl overflow-hidden bg-[#e8dfd1] border border-[#e8dfd1] relative">
                    <img src={foodImage} alt="Uploaded Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setFoodImage('')}
                      className="absolute top-2 right-2 p-1 bg-black/60 text-white rounded-full hover:bg-black cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#3d271d] mb-1">Description</label>
                  <textarea
                    value={foodDesc}
                    onChange={(e) => setFoodDesc(e.target.value)}
                    placeholder="Short description of ingredients"
                    className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs h-16"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#3d271d] mb-1">Price (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={foodPrice}
                      onChange={(e) => setFoodPrice(e.target.value)}
                      required
                      placeholder="120"
                      className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#3d271d] mb-1">Category</label>
                    <select
                      value={foodCategory}
                      onChange={(e) => setFoodCategory(e.target.value)}
                      className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      <option value="Beverages & Drinks">Beverages & Drinks</option>
                      <option value="Drinks & Juices">Drinks & Juices</option>
                      <option value="Bakery & Snacks">Bakery & Snacks</option>
                      <option value="Main Course">Main Course</option>
                      <option value="Desserts">Desserts</option>
                    </select>
                  </div>
                </div>

                {!isCurrentDrinkCategory && (
                  <div>
                    <label className="block text-xs font-bold text-[#3d271d] mb-1.5">Dietary Type</label>
                    <div className="grid grid-cols-2 gap-2">
                      <label
                        onClick={() => setFoodDietType('VEG')}
                        className={`flex items-center justify-center gap-2 p-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                          foodDietType === 'VEG'
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                            : 'bg-[#faf7f2] border-[#e8dfd1] text-[#8c7462]'
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Veg
                      </label>
                      <label
                        onClick={() => setFoodDietType('NON_VEG')}
                        className={`flex items-center justify-center gap-2 p-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                          foodDietType === 'NON_VEG'
                            ? 'bg-rose-50 border-rose-500 text-rose-800'
                            : 'bg-[#faf7f2] border-[#e8dfd1] text-[#8c7462]'
                        }`}
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Non-Veg
                      </label>
                    </div>
                  </div>
                )}

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-bold rounded-xl transition shadow-md cursor-pointer mt-2"
                >
                  {submitting ? 'Saving...' : editingFoodId ? 'Update Item' : 'Add Item to Customer Menu'}
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: Add Table */}
      <AnimatePresence>
        {activeModal === 'TABLE' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 15 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="bg-white border border-[#e8dfd1] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-[#f3e8d8] pb-3">
                <h3 className="font-black text-base text-[#3d271d]">Add New Café Table</h3>
                <button onClick={() => setActiveModal('NONE')} className="p-1 text-[#8c7462] cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {formError && <div className="p-2 bg-red-50 text-red-600 text-xs font-bold rounded-xl">{formError}</div>}

              <form onSubmit={handleSubmitTable} className="space-y-3">
                <input
                  type="text"
                  value={tableNum}
                  onChange={(e) => setTableNum(e.target.value)}
                  required
                  placeholder="Table Number (e.g. 10)"
                  className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  value={tableCapacity}
                  onChange={(e) => setTableCapacity(e.target.value)}
                  required
                  placeholder="Seating Capacity (e.g. 4)"
                  className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs"
                />
                <select
                  value={tableSection}
                  onChange={(e) => setTableSection(e.target.value)}
                  className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs font-bold"
                >
                  <option value="Main Dining">Main Dining</option>
                  <option value="Patio Terrace">Patio Terrace</option>
                  <option value="VIP Lounge">VIP Lounge</option>
                </select>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-bold rounded-xl transition shadow-md cursor-pointer"
                >
                  {submitting ? 'Adding...' : 'Add Table to Floor'}
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: Add/Edit Staff */}
      <AnimatePresence>
        {activeModal === 'STAFF' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 15 }}
              transition={{ type: 'spring', duration: 0.3 }}
              className="bg-white border border-[#e8dfd1] rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-[#f3e8d8] pb-3">
                <h3 className="font-black text-base text-[#3d271d]">
                  {editingStaffId ? 'Edit Chef Member' : 'Add New Chef Member'}
                </h3>
                <button onClick={() => setActiveModal('NONE')} className="p-1 text-[#8c7462] cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {formError && <div className="p-2 bg-red-50 text-red-600 text-xs font-bold rounded-xl">{formError}</div>}

              <form onSubmit={handleSubmitStaff} className="space-y-3">
                <input
                  type="text"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  required
                  placeholder="Full Name"
                  className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  required
                  placeholder="Email Address"
                  className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  required
                  placeholder="Phone Number"
                  className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs"
                />
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value)}
                  className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs font-bold"
                >
                  <option value="CHEF">CHEF (Kitchen Display System Staff)</option>
                </select>
                {!editingStaffId && (
                  <input
                    type="password"
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    required
                    placeholder="Password"
                    className="w-full bg-[#faf7f2] border border-[#e8dfd1] rounded-xl px-3 py-2 text-xs"
                  />
                )}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-[#8c5628] hover:bg-[#72431d] text-white text-xs font-bold rounded-xl transition shadow-md cursor-pointer"
                >
                  {submitting ? 'Saving...' : 'Save Chef Account'}
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}