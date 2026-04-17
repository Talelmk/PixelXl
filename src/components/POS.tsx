import { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  query, 
  onSnapshot, 
  doc, 
  runTransaction, 
  serverTimestamp,
  addDoc 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product, SaleItem } from '../types';
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  CreditCard, 
  Banknote,
  ShoppingCart,
  CheckCircle,
  X,
  Package
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency, cn } from '../lib/utils';
import { User } from 'firebase/auth';

export default function POS({ user }: { user: User }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card'>('cash');
  const [isProcessing, setIsProcessing] = useState(false);
  
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'products'), (snapshot) => {
      const prods = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Product[];
      setProducts(prods);
    });

    // Auto focus search
    if (searchInputRef.current) {
        searchInputRef.current.focus();
    }

    return unsubscribe;
  }, []);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;
    
    setCart(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map(item => 
          item.productId === product.id 
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
            : item
        );
      }
      return [...prev, {
        productId: product.id!,
        name: product.name,
        price: product.price,
        quantity: 1,
        total: product.price
      }];
    });
    setSearchTerm('');
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.productId === productId) {
        const product = products.find(p => p.id === productId);
        const newQty = Math.max(0, item.quantity + delta);
        if (product && newQty > product.stock) return item;
        return { ...item, quantity: newQty, total: newQty * item.price };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.productId !== productId));
  };

  const calculateSubtotal = () => cart.reduce((acc, item) => acc + item.total, 0);
  const subtotal = calculateSubtotal();
  const tax = subtotal * 0.05; // 5% flat tax for demo
  const total = subtotal + tax;

  const handleCheckout = async () => {
    if (cart.length === 0 || isProcessing) return;

    setIsProcessing(true);
    try {
      await runTransaction(db, async (transaction) => {
        // 1. Check stocks and prepare updates
        for (const item of cart) {
          const productRef = doc(db, 'products', item.productId);
          const productDoc = await transaction.get(productRef);
          
          if (!productDoc.exists()) throw new Error(`Product ${item.name} does not exist!`);
          
          const currentStock = productDoc.data().stock;
          if (currentStock < item.quantity) {
             throw new Error(`Insufficient stock for ${item.name}. Available: ${currentStock}`);
          }
          
          transaction.update(productRef, {
             stock: currentStock - item.quantity,
             updatedAt: serverTimestamp()
          });
        }

        // 2. Create the sale record
        const saleRef = doc(collection(db, 'sales'));
        transaction.set(saleRef, {
          items: cart,
          subtotal,
          tax,
          totalAmount: total,
          paymentMethod,
          timestamp: serverTimestamp(),
          cashierId: user.uid
        });
      });

      setCart([]);
      setIsSuccessModalOpen(true);
    } catch (error) {
      console.error("Checkout failed:", error);
      alert(error instanceof Error ? error.message : "Transactional update failed.");
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredProducts = searchTerm.trim() === '' 
    ? [] 
    : products.filter(p => 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        p.sku.toLowerCase().includes(searchTerm.toLowerCase())
      ).slice(0, 5);

  return (
    <div className="flex h-full gap-4">
      {/* Left Side: Product Search & Selection */}
      <div className="flex-1 flex flex-col gap-4 overflow-hidden">
        <div className="relative">
          <header className="flex h-14 items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search products or scan barcode..."
                className="w-full rounded-md border border-[#e5e7eb] bg-[#f0f2f5] py-2 pl-10 pr-4 text-sm text-[#6b7280] focus:border-[#2563eb] focus:ring-1 focus:ring-[#2563eb]"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </header>
          
          <AnimatePresence>
            {searchTerm.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 5 }}
                className="absolute left-0 right-0 top-full z-[60] mt-1 overflow-hidden rounded-lg border border-[#e5e7eb] bg-white shadow-xl"
              >
                {filteredProducts.length > 0 ? (
                  filteredProducts.map(p => (
                    <button
                      key={p.id}
                      onClick={() => addToCart(p)}
                      disabled={p.stock <= 0}
                      className={cn(
                        "flex w-full items-center justify-between p-3 text-left transition-colors hover:bg-[#f0f2f5]",
                        p.stock <= 0 && "opacity-50 cursor-not-allowed"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded bg-[#f3f4f6] text-xs font-bold uppercase text-[#9ca3af]">
                          {p.name.charAt(0)}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-[#1f2937]">{p.name}</div>
                          <div className="text-[10px] text-[#6b7280] font-mono uppercase">{p.sku}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-[#2563eb]">{formatCurrency(p.price)}</div>
                        <div className={cn(
                          "text-[10px] font-semibold",
                          p.stock <= 5 ? "text-[#f59e0b]" : "text-[#6b7280]"
                        )}>
                          {p.stock <= 0 ? 'OUT' : `STK: ${p.stock}`}
                        </div>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="p-4 text-center text-[12px] text-gray-500">
                    No results found.
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {products.filter(p => !searchTerm && p.stock > 0).slice(0, 20).map(p => (
                  <button 
                    key={p.id}
                    onClick={() => addToCart(p)}
                    className="flex flex-col rounded-lg bg-white p-3 text-left border border-[#e5e7eb] transition-all hover:shadow-md active:scale-[0.98] group"
                  >
                    <div className="mb-2.5 aspect-[4/3] w-full rounded bg-[#f3f4f6] flex items-center justify-center text-xs font-bold text-[#9ca3af] uppercase transition-colors">
                      {p.name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="line-clamp-1 text-[13px] font-semibold text-[#1f2937]">{p.name}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="font-mono font-bold text-[#2563eb] text-sm">{formatCurrency(p.price)}</span>
                        <span className={cn(
                           "text-[10px] font-bold uppercase",
                           p.stock <= 5 ? "text-[#f59e0b]" : "text-[#6b7280]"
                        )}>
                          STK: {p.stock}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
            </div>
        </div>
      </div>

      {/* Right Side: Checkout Sidebar - Restructured to match High Density HTML */}
      <div className="flex w-[320px] flex-col bg-white border-l border-[#e5e7eb] flex-shrink-0">
        <div className="flex h-16 items-center justify-between border-b border-[#e5e7eb] px-5">
          <h3 className="text-sm font-bold uppercase tracking-wide">Current Order</h3>
          <span className="rounded bg-[#dbeafe] px-2 py-0.5 text-[10px] font-bold uppercase text-[#1e40af]">
            POS Terminal
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-2">
          <AnimatePresence initial={false}>
            {cart.map((item) => (
              <motion.div
                key={item.productId}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex justify-between py-3 border-b border-[#e5e7eb] gap-2"
              >
                <div className="flex-1 min-w-0">
                  <h4 className="text-[13px] font-semibold truncate leading-tight">{item.name}</h4>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-[11px] text-[#6b7280]">{item.quantity} unit @ {formatCurrency(item.price)}</span>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <button 
                      onClick={() => updateQuantity(item.productId, -1)}
                      className="rounded bg-[#f3f4f6] p-1 hover:bg-[#e5e7eb] transition-colors"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="min-w-6 text-center text-[12px] font-bold">{item.quantity}</span>
                    <button 
                       onClick={() => updateQuantity(item.productId, 1)}
                       className="rounded bg-[#f3f4f6] p-1 hover:bg-[#e5e7eb] transition-colors"
                    >
                      <Plus size={12} />
                    </button>
                    <button 
                      onClick={() => removeFromCart(item.productId)}
                      className="ml-auto text-[#6b7280] hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <div className="font-mono text-[13px] font-bold text-right pt-0.5 whitespace-nowrap">
                   {formatCurrency(item.total)}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {cart.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center py-20">
              <ShoppingCart size={40} className="text-[#f3f4f6] mb-4" />
              <p className="text-[12px] font-medium text-[#c4c7cc]">Cart is empty</p>
            </div>
          )}
        </div>

        <div className="bg-[#f9fafb] border-top md:border-t border-[#e5e7eb] p-5">
          <div className="space-y-2">
            <div className="flex justify-between text-[13px]">
              <span className="text-[#6b7280]">Subtotal ({cart.reduce((a, c) => a + c.quantity, 0)} items)</span>
              <span className="font-mono">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[13px]">
              <span className="text-[#6b7280]">Tax (5%)</span>
              <span className="font-mono">{formatCurrency(tax)}</span>
            </div>
            <div className="mt-3 flex justify-between pt-3 border-t-2 border-[#e5e7eb] font-bold">
              <span className="text-[18px]">Total</span>
              <span className="text-[18px] text-[#2563eb]">{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
             <button 
               onClick={() => setPaymentMethod('cash')}
               className={cn(
                 "flex h-10 items-center justify-center gap-2 rounded-md border text-xs font-bold uppercase transition-all",
                 paymentMethod === 'cash' ? "border-[#2563eb] bg-[#2563eb]/5 text-[#2563eb]" : "border-[#e5e7eb] bg-white text-[#6b7280]"
               )}
             >
                <Banknote size={16} /> Cash
             </button>
             <button 
                onClick={() => setPaymentMethod('card')}
                className={cn(
                  "flex h-10 items-center justify-center gap-2 rounded-md border text-xs font-bold uppercase transition-all",
                  paymentMethod === 'card' ? "border-[#2563eb] bg-[#2563eb]/5 text-[#2563eb]" : "border-[#e5e7eb] bg-white text-[#6b7280]"
                )}
             >
                <CreditCard size={16} /> Card
             </button>
          </div>

          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || isProcessing}
            className={cn(
               "w-full mt-4 flex h-14 items-center justify-center gap-3 rounded-lg bg-[#2563eb] font-bold text-white transition-all hover:bg-[#1d4ed8] active:scale-[0.98] disabled:opacity-50",
               isProcessing && "cursor-not-allowed"
            )}
          >
            {isProcessing ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
                <>Charge {formatCurrency(total)}</>
            )}
          </button>

          <div className="mt-2 grid grid-cols-2 gap-2">
             <button className="flex h-10 items-center justify-center rounded-md border border-[#e5e7eb] bg-white text-[11px] font-bold text-[#6b7280] hover:bg-gray-50 uppercase">Void</button>
             <button className="flex h-10 items-center justify-center rounded-md border border-[#e5e7eb] bg-white text-[11px] font-bold text-[#6b7280] hover:bg-gray-50 uppercase">Hold</button>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      <AnimatePresence>
        {isSuccessModalOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsSuccessModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-white"
            >
              <div className="flex h-32 flex-col items-center justify-center bg-green-500 text-white">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring' }}
                >
                  <CheckCircle size={64} />
                </motion.div>
              </div>
              <div className="p-8 text-center">
                <h3 className="text-2xl font-bold text-gray-900">Payment Successful!</h3>
                <p className="mt-2 text-gray-500">The transaction has been recorded and stock levels updated.</p>
                <button
                  onClick={() => setIsSuccessModalOpen(false)}
                  className="mt-8 w-full rounded-xl bg-gray-900 py-3 font-bold text-white transition-hover hover:bg-gray-800"
                >
                  Return to POS
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
