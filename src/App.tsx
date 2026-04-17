import { useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut,
  User 
} from 'firebase/auth';
import { auth } from './lib/firebase';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  History, 
  LogOut,
  Store,
  Menu,
  X,
  LogIn
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import POS from './components/POS';
import SalesHistory from './components/SalesHistory';
import { cn } from './lib/utils';

type Page = 'dashboard' | 'inventory' | 'pos' | 'history';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState<Page>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent shadow-sm"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-[#f5f5f5] p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl"
        >
          <div className="mb-8 flex flex-col items-center">
            <div className="mb-4 rounded-2xl bg-blue-50 p-4">
              <Store className="h-10 w-10 text-blue-600" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">ShopSage POS</h1>
            <p className="mt-2 text-center text-gray-500">Manage your shop inventory and sales with ease.</p>
          </div>
          
          <button
            onClick={handleLogin}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-blue-600 px-6 py-3.5 font-semibold text-white transition-all hover:bg-blue-700 hover:shadow-lg active:scale-95"
          >
            <LogIn className="h-5 w-5" />
            Sign in with Google
          </button>
          
          <div className="mt-8 border-t border-gray-100 pt-6">
            <p className="text-center text-xs text-gray-400">
              Demo access for small business owners. Data is stored securely in your private cloud.
            </p>
          </div>
        </motion.div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pos', label: 'POS Terminal', icon: ShoppingCart },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'history', label: 'Sales History', icon: History },
  ];

  return (
    <div className="flex h-screen bg-[#f0f2f5] text-[#1f2937] font-sans overflow-hidden">
      {/* Sidebar - High Density Dark Theme */}
      <aside 
        className={cn(
          "relative z-50 flex flex-col bg-[#1a1c23] transition-all duration-300",
          isSidebarOpen ? "w-64" : "w-[72px]"
        )}
      >
        <div className="flex h-16 items-center justify-center border-b border-white/5">
          <div className={cn("items-center gap-3", isSidebarOpen ? "flex" : "hidden")}>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2563eb] text-white">
              <Store size={22} />
            </div>
            <span className="font-bold tracking-tight text-white text-lg">ShopSage</span>
          </div>
          {!isSidebarOpen && (
             <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#2563eb] text-white">
                <Store size={22} />
             </div>
          )}
        </div>

        <nav className="flex-1 space-y-6 pt-8 px-4">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id as Page)}
              className={cn(
                "group flex w-full items-center justify-center rounded-lg h-10 transition-all",
                activePage === item.id 
                  ? "bg-[#2563eb] text-white" 
                  : "text-gray-400 hover:text-white"
              )}
              title={item.label}
            >
              <item.icon className={cn("h-6 w-6 shrink-0", activePage === item.id ? "text-white" : "text-gray-400 group-hover:text-white")} />
              {isSidebarOpen && <span className="ml-3 flex-1 text-left font-medium">{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="mt-auto border-t border-white/5 p-4">
          <div className={cn("flex items-center gap-3 p-2", isSidebarOpen ? "" : "justify-center")}>
            <img 
              src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
              alt={user.displayName || ''} 
              className="h-9 w-9 rounded-lg"
              referrerPolicy="no-referrer"
            />
            {isSidebarOpen && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{user.displayName}</p>
                <p className="truncate text-[10px] text-gray-500">{user.email}</p>
              </div>
            )}
          </div>
          {isSidebarOpen && (
              <button 
                onClick={handleLogout}
                className="mt-4 flex w-full items-center gap-3 rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white transition-colors"
                title="Log out"
              >
                <LogOut size={18} />
                <span className="text-sm font-medium">Log Out</span>
              </button>
          )}
          {!isSidebarOpen && (
             <button 
               onClick={handleLogout}
               className="mt-2 flex w-full justify-center rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white transition-colors"
               title="Log out"
             >
               <LogOut size={20} />
             </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="flex h-16 items-center justify-between border-b border-[#e5e7eb] bg-white px-6">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
            >
              {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h2 className="text-lg font-bold tracking-tight text-[#1f2937]">
              {navItems.find(n => n.id === activePage)?.label}
            </h2>
          </div>
          <div className="flex items-center gap-4">
             <div className="text-right mr-2 hidden sm:block">
                <div className="text-sm font-semibold">{user.displayName}</div>
                <div className="text-[10px] text-[#6b7280]">Terminal POS-X102</div>
             </div>
          </div>
        </header>

        <section className="flex-1 overflow-y-auto bg-[#f0f2f5] p-4 pb-12 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              className="h-full"
            >
              {activePage === 'dashboard' && <Dashboard user={user} />}
              {activePage === 'pos' && <POS user={user} />}
              {activePage === 'inventory' && <Inventory />}
              {activePage === 'history' && <SalesHistory />}
            </motion.div>
          </AnimatePresence>
        </section>

        {/* Status Bar */}
        <footer className="h-6 bg-[#e5e7eb] flex items-center justify-between px-4 text-[10px] text-[#4b5563] font-medium z-[100]">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
               <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
               Connected to Cloud Server
            </span>
            <span className="opacity-50">|</span>
            <span>Syncing Active</span>
          </div>
          <div className="flex items-center gap-4">
             <span>Terminal: POS-X102</span>
             <span>v2.4.1</span>
          </div>
        </footer>
      </main>
    </div>
  );
}
