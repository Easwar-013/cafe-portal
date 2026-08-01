"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { io, Socket } from "socket.io-client";
import { Users, Utensils, ArrowLeft, X } from "lucide-react";

interface Table {
  _id: string;
  tableNumber: string;
  capacity: number;
  status: "AVAILABLE" | "OCCUPIED" | "RESERVED";
  floorSection: string;
  activeOrderId?: string;
}

let socket: Socket;

export default function POSFloorLayout() {
  const [tables, setTables] = useState<Table[]>([]);
  const [activeSection, setActiveSection] = useState<string>("ALL");
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);

  useEffect(() => {
    fetchTables();

    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3000");

    socket.on("connect", () => {
      socket.emit("join_room", "tables_room");
    });

    socket.on(
      "table:status_change",
      ({ tableId, status }: { tableId: string; status: Table["status"] }) => {
        setTables((prev) =>
          prev.map((t) => (t._id === tableId ? { ...t, status } : t)),
        );
      },
    );

    return () => {
      socket.disconnect();
    };
  }, []);

  const fetchTables = async () => {
    try {
      const res = await fetch("/api/tables");
      const data = await res.json();
      if (data.success) {
        setTables(data.data);
      }
    } catch (err) {
      console.error("Failed to load tables", err);
    }
  };

  const sections = [
    "ALL",
    ...Array.from(new Set(tables.map((t) => t.floorSection))),
  ];

  const filteredTables =
    activeSection === "ALL"
      ? tables
      : tables.filter((t) => t.floorSection === activeSection);

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#3d271d] font-sans pb-12">
      {/* Top Header */}
      <header className="bg-white border-b border-[#e8dfd1] px-6 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/dashboard"
              className="p-2 bg-[#f3e8d8] hover:bg-[#8c5628] text-[#8c5628] hover:text-white rounded-xl transition shadow-sm"
              title="Back to Admin Dashboard"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="p-2.5 bg-[#8c5628] text-white rounded-2xl shadow-md">
              <Utensils className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-[#3d271d]">
                Visual Floor Layout
              </h1>
              <p className="text-[11px] text-[#8c7462]">
                Manage table status, seating capacity & active orders
              </p>
            </div>
          </div>

          {/* Table Legend */}
          <div className="flex items-center gap-4 text-xs font-bold bg-[#faf7f2] px-4 py-2 rounded-2xl border border-[#e8dfd1]">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
              <span>
                Available (
                {tables.filter((t) => t.status === "AVAILABLE").length})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>
                Occupied ({tables.filter((t) => t.status === "OCCUPIED").length}
                )
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              <span>
                Reserved ({tables.filter((t) => t.status === "RESERVED").length}
                )
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 pt-8 space-y-6">
        {/* Section Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {sections.map((sec) => (
            <button
              key={sec}
              onClick={() => setActiveSection(sec)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                activeSection === sec
                  ? "bg-[#8c5628] text-white shadow-md"
                  : "bg-white text-[#8c7462] border border-[#e8dfd1] hover:text-[#3d271d]"
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        {/* Tables Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {filteredTables.map((table) => (
            <div
              key={table._id}
              onClick={() => setSelectedTable(table)}
              className={`cursor-pointer rounded-3xl p-5 border-2 flex flex-col justify-between aspect-square transition-all duration-200 hover:-translate-y-1 shadow-sm ${
                table.status === "AVAILABLE"
                  ? "bg-white border-emerald-300 hover:border-emerald-500"
                  : table.status === "OCCUPIED"
                  ? "bg-rose-50 border-rose-300 hover:border-rose-500"
                  : "bg-amber-50 border-amber-300 hover:border-amber-500"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-2xl font-black text-[#3d271d]">
                    T-{table.tableNumber}
                  </span>
                  <p className="text-[11px] font-semibold text-[#8c7462]">
                    {table.floorSection}
                  </p>
                </div>
                <span
                  className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full ${
                    table.status === "AVAILABLE"
                      ? "bg-emerald-100 text-emerald-800"
                      : table.status === "OCCUPIED"
                      ? "bg-rose-100 text-rose-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {table.status}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs pt-4 border-t border-[#f3e8d8]">
                <div className="flex items-center gap-1 font-bold text-[#8c7462]">
                  <Users className="w-4 h-4 text-[#8c5628]" />
                  <span>{table.capacity} Seats</span>
                </div>
                {table.status === "OCCUPIED" && (
                  <Utensils className="w-4 h-4 text-rose-600 animate-bounce" />
                )}
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Table Actions Modal */}
      {selectedTable && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-[#e8dfd1] rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#f3e8d8] pb-3">
              <h3 className="text-lg font-black text-[#3d271d]">
                Table T-{selectedTable.tableNumber}
              </h3>
              <button
                onClick={() => setSelectedTable(null)}
                className="text-[#8c7462] hover:text-[#3d271d]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-2 text-[#8c7462]">
              <p>
                <strong className="text-[#3d271d]">Floor Section:</strong>{" "}
                {selectedTable.floorSection}
              </p>
              <p>
                <strong className="text-[#3d271d]">Capacity:</strong>{" "}
                {selectedTable.capacity} Guests
              </p>
              <p>
                <strong className="text-[#3d271d]">Current Status:</strong>{" "}
                <span className="font-bold text-[#8c5628]">
                  {selectedTable.status}
                </span>
              </p>
            </div>

            <div className="pt-2 space-y-2">
              <button
                onClick={() =>
                  (window.location.href = `/cashier/pos?tableId=${selectedTable._id}`)
                }
                className="w-full py-2.5 bg-[#8c5628] hover:bg-[#72431d] text-white font-bold rounded-xl text-xs transition shadow-md"
              >
                Create New Order for Table
              </button>
              <button
                onClick={() => setSelectedTable(null)}
                className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-[#3d271d] font-bold rounded-xl text-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}