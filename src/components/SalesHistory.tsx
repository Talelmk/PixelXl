import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  onSnapshot, 
  orderBy, 
  limit 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Sale } from '../types';
import { 
  Calendar, 
  Search, 
  Download,
  Eye,
  CreditCard,
  Banknote,
  ReceiptText,
  User
} from 'lucide-react';
import { format } from 'date-fns';
import { formatCurrency, cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function SalesHistory() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'sales'), orderBy('timestamp', 'desc'), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const salesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Sale[];
      setSales(salesData);
    });
    return unsubscribe;
  }, []);

  const filteredSales = sales.filter(s => 
    s.id?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.paymentMethod.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex h-full gap-8">
      <div className="flex-1 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search transations by ID or method..."
              className="w-full rounded-xl border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm focus:border-blue-500 focus:ring-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-gray-50">
            <Download size={18} />
            Export CSV
          </button>
        </div>

        <div className="flex-1 overflow-hidden rounded-lg border border-[#e5e7eb] bg-white shadow-sm">
          <div className="overflow-x-auto h-full">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#f9fafb] text-[10px] font-bold uppercase tracking-wider text-[#6b7280] border-b border-[#e5e7eb]">
                <tr>
                  <th className="px-5 py-3">Transaction ID</th>
                  <th className="px-5 py-3">Date & Time</th>
                  <th className="px-5 py-3">Items</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7eb]">
                {filteredSales.map((sale) => (
                  <tr key={sale.id} className="group hover:bg-[#f9fafb] transition-colors text-[13px]">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <ReceiptText size={14} className="text-gray-400" />
                        <span className="font-mono text-[11px] font-medium text-[#6b7280]">{sale.id?.slice(0, 8)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-[#1f2937] whitespace-nowrap">
                      {sale.timestamp ? format((sale.timestamp as any).toDate(), 'MMM dd, HH:mm') : 'N/A'}
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-semibold text-[#1f2937]">{sale.items.reduce((a, c) => a + c.quantity, 0)} units</span>
                    </td>
                    <td className="px-5 py-3 font-bold font-mono text-[#2563eb]">
                      {formatCurrency(sale.totalAmount)}
                    </td>
                    <td className="px-5 py-3">
                      <div className={cn(
                        "inline-flex items-center gap-1 rounded bg-[#f3f4f6] px-1.5 py-0.5 text-[9px] font-bold uppercase",
                        sale.paymentMethod === 'card' ? "text-purple-600" : "text-blue-600"
                      )}>
                        {sale.paymentMethod === 'card' ? <CreditCard size={10} /> : <Banknote size={10} />}
                        {sale.paymentMethod}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button 
                        onClick={() => setSelectedSale(sale)}
                        className="rounded p-1 text-[#6b7280] hover:bg-white hover:text-[#2563eb] hover:shadow-sm"
                      >
                        <Eye size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredSales.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                      No transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Sale Detail Sidebar */}
      <AnimatePresence>
        {selectedSale && (
          <motion.div
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className="w-[360px] rounded-3xl bg-white p-6 shadow-2xl border border-gray-100 flex flex-col"
          >
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-lg font-bold">Sale Details</h3>
              <button 
                 onClick={() => setSelectedSale(null)}
                 className="rounded-lg p-1 text-gray-400 hover:bg-gray-100"
              >
                <X />
              </button>
            </div>

            <div className="mb-8 rounded-2xl bg-gray-50 p-4 space-y-3">
               <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Order ID:</span>
                  <span className="font-mono font-medium">{selectedSale.id}</span>
               </div>
               <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Date:</span>
                  <span className="font-medium">{selectedSale.timestamp ? format((selectedSale.timestamp as any).toDate(), 'PPP p') : 'N/A'}</span>
               </div>
               <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Cashier:</span>
                  <div className="flex items-center gap-1 font-medium">
                    <User size={12} />
                    {selectedSale.cashierId.slice(0, 5)}...
                  </div>
               </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Items</p>
              {selectedSale.items.map((item, i) => (
                <div key={i} className="flex gap-3">
                   <div className="h-8 w-8 rounded-lg bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-400 uppercase">
                      {item.name.charAt(0)}
                   </div>
                   <div className="flex-1">
                      <div className="flex justify-between text-sm">
                        <span className="font-bold">{item.name}</span>
                        <span>{formatCurrency(item.total)}</span>
                      </div>
                      <p className="text-xs text-gray-400">{item.quantity} x {formatCurrency(item.price)}</p>
                   </div>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-dashed border-gray-200 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Subtotal</span>
                <span>{formatCurrency(selectedSale.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Tax</span>
                <span>{formatCurrency(selectedSale.tax)}</span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2">
                <span>Total</span>
                <span className="text-blue-600">{formatCurrency(selectedSale.totalAmount)}</span>
              </div>
              
              <button 
                onClick={() => window.print()}
                className="mt-6 w-full rounded-xl bg-gray-900 py-3 font-bold text-white hover:bg-gray-800 transition-colors"
              >
                Re-print Receipt
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function X() {
    return <svg width="14" height="14" viewBox="0 0 14 14" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M13 1L1 13M1 1L13 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
