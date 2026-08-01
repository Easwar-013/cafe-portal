'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Coffee, ShoppingBag, ArrowLeft, Printer, Plus, Minus, Trash2 } from 'lucide-react';

export default function CashierPOSPage() {
  const [cart, setCart] = useState<any[]>([]);

  const sampleItems = [
    { id: '1', name: 'Hazelnut Cappuccino', price: 4.5, category: 'Beverages' },
    { id: '2', name: 'Butter Almond Croissant', price: 3.75, category: 'Bakery' },
    { id: '3', name: 'Iced Vanilla Latte', price: 5.0, category: 'Beverages' },
    { id: '4', name: 'Avocado Toast', price: 7.5, category: 'Breakfast' },
  ];

  const addToCart = (item: any) => {
    setCart((prev) => {
      const exists = prev.find((i) => i.id === item.id);
      if (exists) {
        return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const gst = subtotal * 0.05; // 5% GST
  const grandTotal = subtotal + gst;

  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#3d271d] font-sans pb-12">
      {/* Header */}
      <header className="bg-white border-b border-[#e8dfd1] px-6 py-4 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/dashboard"
              className="p-2 bg-[#f3e8d8] hover:bg-[#8c5628] text-[#8c5628] hover:text-white rounded-xl transition shadow-sm"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="p-2.5 bg-[#8c5628] text-white rounded-2xl shadow-md">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-[#3d271d]">Cashier POS & Billing</h1>
              <p className="text-[11px] text-[#8c7462]">Counter checkout & GST bill generator</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Menu Selection */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-black text-[#3d271d]">Quick Add Items</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {sampleItems.map((item) => (
              <div
                key={item.id}
                onClick={() => addToCart(item)}
                className="p-4 bg-white border border-[#e8dfd1] hover:border-[#8c5628] rounded-2xl shadow-sm cursor-pointer transition flex justify-between items-center"
              >
                <div>
                  <h3 className="font-bold text-xs text-[#3d271d]">{item.name}</h3>
                  <p className="text-[11px] text-[#8c7462]">{item.category}</p>
                  <p className="text-xs font-extrabold text-[#8c5628] mt-1">${item.price.toFixed(2)}</p>
                </div>
                <button className="p-2 bg-[#f3e8d8] text-[#8c5628] rounded-xl font-bold text-xs hover:bg-[#8c5628] hover:text-white transition">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Bill Billing Terminal */}
        <div className="bg-white border border-[#e8dfd1] p-6 rounded-3xl shadow-sm space-y-6 flex flex-col justify-between h-fit">
          <div className="space-y-4">
            <h2 className="text-base font-black text-[#3d271d] border-b border-[#f3e8d8] pb-3">Current Bill</h2>

            <div className="space-y-3">
              {cart.map((item) => (
                <div key={item.id} className="flex justify-between items-center text-xs">
                  <div>
                    <span className="font-bold text-[#3d271d]">{item.name}</span>
                    <p className="text-[10px] text-[#8c7462]">
                      ${item.price.toFixed(2)} x {item.qty}
                    </p>
                  </div>
                  <span className="font-bold text-[#8c5628]">${(item.price * item.qty).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[#f3e8d8] pt-4 space-y-2">
            <div className="flex justify-between text-xs text-[#8c7462]">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#8c7462]">
              <span>GST Tax (5%)</span>
              <span>${gst.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-black text-[#3d271d] pt-2 border-t border-[#e8dfd1]">
              <span>Grand Total</span>
              <span className="text-[#8c5628]">${grandTotal.toFixed(2)}</span>
            </div>

            <button
              onClick={() => alert(`GST Bill Printed! Total: $${grandTotal.toFixed(2)}`)}
              className="w-full mt-4 py-3 bg-[#8c5628] hover:bg-[#72431d] text-white font-bold rounded-xl text-xs transition shadow-md flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" /> Print GST Invoice
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}