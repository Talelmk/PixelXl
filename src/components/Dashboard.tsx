import { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, getDocs, where, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { 
  TrendingUp, 
  Users, 
  Package, 
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area 
} from 'recharts';
import { motion } from 'motion/react';
import { formatCurrency } from '../lib/utils';
import { User } from 'firebase/auth';
import { startOfDay, endOfDay, subDays, format } from 'date-fns';

export default function Dashboard({ user }: { user: User }) {
  const [stats, setStats] = useState({
    totalSales: 0,
    totalOrders: 0,
    totalProducts: 0,
    lowStockItems: 0,
    salesIncrease: 12.5, // Mock comparison for now
  });
  const [chartData, setChartData] = useState<any[]>([]);

  useEffect(() => {
    // Real-time products count
    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      const counts = snapshot.docs.reduce((acc, doc) => {
        const data = doc.data();
        if (data.stock <= (data.minStock || 5)) acc.low++;
        acc.total++;
        return acc;
      }, { total: 0, low: 0 });
      
      setStats(prev => ({ ...prev, totalProducts: counts.total, lowStockItems: counts.low }));
    });

    // Sales data for chart and total
    // Simplified: fetch last 7 days of sales
    const last7Days = subDays(new Date(), 7);
    const q = query(
      collection(db, 'sales'),
      where('timestamp', '>=', Timestamp.fromDate(last7Days)),
      orderBy('timestamp', 'asc')
    );

    const unsubSales = onSnapshot(q, (snapshot) => {
      let total = 0;
      const salesByDay: Record<string, number> = {};
      
      // Initialize last 7 days with 0
      for (let i = 0; i < 7; i++) {
        const d = format(subDays(new Date(), i), 'MMM dd');
        salesByDay[d] = 0;
      }

      snapshot.docs.forEach(doc => {
        const data = doc.data();
        const saleTotal = data.totalAmount || 0;
        total += saleTotal;
        
        const day = format(data.timestamp.toDate(), 'MMM dd');
        if (salesByDay[day] !== undefined) {
          salesByDay[day] += saleTotal;
        }
      });

      const formattedData = Object.entries(salesByDay)
        .map(([name, total]) => ({ name, total }))
        .reverse();

      setChartData(formattedData);
      setStats(prev => ({ ...prev, totalSales: total, totalOrders: snapshot.size }));
    });

    return () => {
      unsubProducts();
      unsubSales();
    };
  }, []);

  const metricCards = [
    { 
      label: 'Today Sales', 
      value: formatCurrency(stats.totalSales), 
      icon: DollarSign, 
      color: 'blue',
      trend: '+12%',
      trendUp: true 
    },
    { 
      label: 'Total Orders', 
      value: stats.totalOrders.toString(), 
      icon: TrendingUp, 
      color: 'indigo',
      trend: '+5%',
      trendUp: true 
    },
    { 
      label: 'Inventory Items', 
      value: stats.totalProducts.toString(), 
      icon: Package, 
      color: 'purple',
      trend: 'Normal',
      trendUp: true 
    },
    { 
      label: 'Low Stock Alerts', 
      value: stats.lowStockItems.toString(), 
      icon: AlertTriangle, 
      color: stats.lowStockItems > 0 ? 'red' : 'green',
      trend: stats.lowStockItems > 0 ? 'Urgent' : 'All Clear',
      trendUp: false 
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {user.displayName?.split(' ')[0]}!</h1>
          <p className="text-sm text-gray-500">Here's what's happening with your shop today.</p>
        </div>
        <div className="flex gap-2">
            <button className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium transition-hover hover:bg-gray-50">
              Export Report
            </button>
            <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-hover hover:bg-blue-700">
              Upgrade Pro
            </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {metricCards.map((card, i) => (
          <div key={i} className="rounded-lg bg-white p-4 shadow-sm border border-[#e5e7eb]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6b7280]">
                {card.label}
              </span>
              <div className={cn(
                "flex items-center gap-1 text-[10px] font-bold uppercase",
                card.trendUp ? "text-[#10b981]" : "text-[#f59e0b]"
              )}>
                {card.trendUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {card.trend}
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <h3 className="text-2xl font-bold tracking-tight font-mono text-[#1f2937]">
                {card.value}
              </h3>
            </div>
          </div>
        ))}
      </div>

      {/* Chart Section */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg bg-white p-5 shadow-sm border border-[#e5e7eb]">
          <div className="mb-6 flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wide">Sales Performance</h3>
            <span className="text-[10px] font-bold text-[#6b7280] uppercase">Last 7 Days</span>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#6b7280', fontFamily: 'SFMono-Regular' }}
                  dy={10} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#6b7280', fontFamily: 'SFMono-Regular' }}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    borderRadius: '8px', 
                    border: '1px solid #e5e7eb', 
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                    fontSize: '11px',
                    fontFamily: 'SFMono-Regular'
                  }} 
                />
                <Area 
                  type="monotone" 
                  dataKey="total" 
                  stroke="#2563eb" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorTotal)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg bg-white p-5 shadow-sm border border-[#e5e7eb] flex flex-col">
          <h3 className="mb-6 text-sm font-bold uppercase tracking-wide">Category Distribution</h3>
          <div className="flex-1 space-y-4">
             {['Coffee', 'Ceramics', 'Tea', 'Bakery'].map((cat, i) => (
               <div key={i} className="flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1f2937]">{cat}</span>
                    <span className="font-mono text-[#6b7280]">{80 - (i * 15)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#f3f4f6] overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${80 - (i * 15)}%` }}
                      transition={{ duration: 1, delay: i * 0.1 }}
                      className="h-full bg-[#2563eb]"
                    />
                  </div>
               </div>
             ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper component for conditional class names
function cn(...inputs: any[]) {
    return inputs.filter(Boolean).join(' ');
}
