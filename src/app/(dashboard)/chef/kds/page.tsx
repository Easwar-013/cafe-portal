"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { io, Socket } from "socket.io-client";
import {
  Clock,
  CheckCircle2,
  ChefHat,
  Flame,
  ArrowLeft,
  LogOut,
  Volume2,
  VolumeX,
} from "lucide-react";

interface OrderCustomization {
  groupName: string;
  optionName: string;
}

interface OrderItem {
  _id: string;
  name: string;
  quantity: number;
  selectedCustomizations: OrderCustomization[];
  notes?: string;
}

interface Order {
  _id: string;
  orderNumber: string;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  tableNumber?: string;
  items: OrderItem[];
  status:
    | "PENDING"
    | "ACCEPTED"
    | "PREPARING"
    | "READY"
    | "SERVED"
    | "COMPLETED";
  createdAt: string;
  estimatedPrepTime: number;
}

export default function KitchenDisplaySystem() {
  const router = useRouter();
  const socketRef = useRef<Socket | null>(null);
  const [user, setUser] = useState<{ role?: string; name?: string } | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<"ALL" | "PREPARING" | "PENDING">("ALL");
  const [now, setNow] = useState<number>(Date.now());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  
  // Lock to prevent background polling from overwriting recent manual clicks
  const isUpdatingRef = useRef<boolean>(false);

  // Play Kitchen Order Notification Audio Chime
  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
      console.error("Audio error", e);
    }
  };

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        setUser(null);
      }
    }

    fetchActiveOrders();

    const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3000", {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 10,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join_room", "kds_room");
    });

    socket.on("order:new", () => {
      playChime();
      if (!isUpdatingRef.current) fetchActiveOrders();
    });

    socket.on("order:status_updated", () => {
      if (!isUpdatingRef.current) fetchActiveOrders();
    });

    const pollInterval = setInterval(() => {
      if (!isUpdatingRef.current) {
        fetchActiveOrders();
      }
    }, 3000);

    const timerInterval = setInterval(() => {
      setNow(Date.now());
    }, 10000);

    return () => {
      if (socketRef.current) socketRef.current.disconnect();
      clearInterval(pollInterval);
      clearInterval(timerInterval);
    };
  }, [soundEnabled]);

  const fetchActiveOrders = async () => {
    if (isUpdatingRef.current) return;
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        const active = data.data.filter(
          (o: Order) => o.status !== "SERVED" && o.status !== "COMPLETED"
        );
        setOrders(active);
      }
    } catch (err) {
      console.error("Failed to fetch active kitchen orders", err);
    }
  };

  // Immediate Optimistic Local State Update with Lock Protection
  const updateOrderStatus = async (orderId: string, newStatus: Order["status"]) => {
    isUpdatingRef.current = true; // Lock background polling

    setOrders((prev) =>
      prev
        .map((o) => (o._id === orderId ? { ...o, status: newStatus } : o))
        .filter((o) => o.status !== "SERVED" && o.status !== "COMPLETED")
    );

    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        await fetchActiveOrders();
      }
    } catch (err) {
      console.error("Failed to update order status", err);
      await fetchActiveOrders();
    } finally {
      // Release lock after server state sync completes
      setTimeout(() => {
        isUpdatingRef.current = false;
      }, 1000);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    document.cookie = "token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;";
    router.push("/login");
  };

  const getElapsedMinutes = (createdAt: string) => {
    if (!createdAt) return 0;
    const orderTime = new Date(createdAt).getTime();
    if (isNaN(orderTime)) return 0;
    const diffMs = Math.max(0, now - orderTime);
    const mins = Math.floor(diffMs / 60000);
    return mins > 120 ? 0 : mins;
  };

  const filteredOrders = orders.filter((o) => {
    if (filter === "PENDING") return o.status === "PENDING";
    if (filter === "PREPARING") return o.status === "PREPARING" || o.status === "ACCEPTED";
    return true;
  });

  const pendingCount = orders.filter((o) => o.status === "PENDING").length;
  const prepCount = orders.filter(
    (o) => o.status === "PREPARING" || o.status === "ACCEPTED"
  ).length;

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#3d271d] font-sans pb-12">
      {/* Top Header Bar */}
      <header className="bg-white border-b border-[#e8dfd1] px-6 py-4 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {user?.role === "ADMIN" ? (
              <Link
                href="/admin/dashboard"
                className="p-2 bg-[#f3e8d8] hover:bg-[#8c5628] text-[#8c5628] hover:text-white rounded-xl transition shadow-sm"
                title="Back to Admin Dashboard"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
            ) : (
              <div className="p-2.5 bg-[#8c5628] text-white rounded-2xl shadow-md">
                <ChefHat className="w-6 h-6" />
              </div>
            )}

            <div>
              <h1 className="text-xl font-black text-[#3d271d]">
                Kitchen Display System (KDS)
              </h1>
              <p className="text-[11px] text-[#8c7462]">
                Live order queue & active preparation timers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Audio Toggle */}
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                soundEnabled
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-gray-100 border-gray-200 text-gray-500"
              }`}
              title="Toggle Order Chime Sound"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Filter Buttons */}
            <div className="flex gap-1 bg-[#f3e8d8]/60 p-1 rounded-2xl border border-[#e8dfd1]">
              <button
                onClick={() => setFilter("ALL")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  filter === "ALL"
                    ? "bg-white text-[#3d271d] shadow-sm"
                    : "text-[#8c7462] hover:text-[#3d271d]"
                }`}
              >
                ALL ({orders.length})
              </button>
              <button
                onClick={() => setFilter("PENDING")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  filter === "PENDING"
                    ? "bg-amber-500 text-white shadow-sm"
                    : "text-[#8c7462] hover:text-[#3d271d]"
                }`}
              >
                PENDING ({pendingCount})
              </button>
              <button
                onClick={() => setFilter("PREPARING")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  filter === "PREPARING"
                    ? "bg-[#8c5628] text-white shadow-sm"
                    : "text-[#8c7462] hover:text-[#3d271d]"
                }`}
              >
                PREPARING ({prepCount})
              </button>
            </div>

            {/* Logout Button */}
            {user?.role !== "ADMIN" && (
              <button
                onClick={handleLogout}
                className="px-3.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
                title="Logout"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Orders Grid */}
      <main className="max-w-7xl mx-auto px-6 pt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredOrders.length === 0 ? (
          <div className="col-span-full bg-white border border-[#e8dfd1] rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-3 shadow-sm">
            <CheckCircle2 className="w-12 h-12 text-emerald-600" />
            <p className="text-base font-bold text-[#3d271d]">
              All kitchen orders cleared!
            </p>
            <p className="text-xs text-[#8c7462]">
              New incoming customer orders will pop up automatically.
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const elapsed = getElapsedMinutes(order.createdAt);
            const isLate = elapsed > (order.estimatedPrepTime || 10);

            return (
              <div
                key={order._id}
                className={`flex flex-col justify-between rounded-3xl border bg-white overflow-hidden transition-all shadow-sm ${
                  isLate
                    ? "border-rose-400 ring-2 ring-rose-300"
                    : order.status === "PREPARING"
                    ? "border-[#8c5628] ring-2 ring-[#8c5628]/30"
                    : "border-[#e8dfd1]"
                }`}
              >
                {/* Order Top Bar */}
                <div>
                  <div
                    className={`flex items-center justify-between p-4 border-b ${
                      isLate
                        ? "bg-rose-50 border-rose-100"
                        : order.status === "PREPARING"
                        ? "bg-[#f3e8d8]/60 border-[#e8dfd1]"
                        : "bg-[#faf7f2] border-[#e8dfd1]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-base text-[#3d271d]">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                            order.orderType === "DINE_IN"
                              ? "bg-blue-100 text-blue-800 border border-blue-200"
                              : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                          }`}
                        >
                          {order.orderType === "DINE_IN"
                            ? `TABLE ${order.tableNumber || "1"}`
                            : "TAKEAWAY"}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#8c7462] mt-0.5 font-medium">
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Just now"}
                      </p>
                    </div>

                    {/* Timer Badge */}
                    <div
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        isLate
                          ? "bg-rose-600 text-white animate-pulse"
                          : elapsed > 8
                          ? "bg-amber-100 text-amber-800 border border-amber-200"
                          : "bg-[#f3e8d8] text-[#8c5628]"
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{elapsed} min</span>
                    </div>
                  </div>

                  {/* Order Items List */}
                  <div className="p-4 space-y-3 max-h-[300px] overflow-y-auto">
                    {order.items?.map((item, idx) => (
                      <div
                        key={idx}
                        className="pb-2 border-b border-[#f3e8d8] last:border-0 last:pb-0"
                      >
                        <div className="flex items-start justify-between font-bold text-xs text-[#3d271d]">
                          <span className="text-[#8c5628] font-black mr-2">
                            {item.quantity}x
                          </span>
                          <span className="flex-1">{item.name}</span>
                        </div>

                        {/* Customizations */}
                        {item.selectedCustomizations?.length > 0 && (
                          <div className="ml-5 mt-1 flex flex-wrap gap-1">
                            {item.selectedCustomizations.map((cust, cIdx) => (
                              <span
                                key={cIdx}
                                className="text-[10px] bg-[#faf7f2] text-[#8c7462] border border-[#e8dfd1] px-2 py-0.5 rounded-md font-medium"
                              >
                                {cust.groupName}:{" "}
                                <strong className="text-[#3d271d]">
                                  {cust.optionName}
                                </strong>
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Special Kitchen Notes */}
                        {item.notes && (
                          <p className="ml-5 mt-1 text-[11px] text-rose-700 italic bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                            "{item.notes}"
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Action Controls */}
                <div className="p-4 border-t border-[#e8dfd1] bg-[#faf7f2]">
                  {order.status === "PENDING" && (
                    <button
                      onClick={() => updateOrderStatus(order._id, "PREPARING")}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs bg-amber-500 hover:bg-amber-600 text-white transition shadow-sm cursor-pointer"
                    >
                      <Flame className="w-4 h-4" /> Start Preparing
                    </button>
                  )}

                  {(order.status === "PREPARING" || order.status === "ACCEPTED") && (
                    <button
                      onClick={() => updateOrderStatus(order._id, "READY")}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-xs bg-[#8c5628] hover:bg-[#72431d] text-white transition shadow-sm cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Mark Order Ready
                    </button>
                  )}

                  {order.status === "READY" && (
                    <div className="flex items-center justify-between text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                      <span className="font-bold">Ready for Pickup</span>
                      <button
                        onClick={() => updateOrderStatus(order._id, "SERVED")}
                        className="px-3 py-1 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700 transition cursor-pointer"
                      >
                        Served
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}