import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Search, X } from 'lucide-react';
import { PRODUCTS, STORES, STORE_LIST } from '../data/catalog';
import { useMall } from '../context/MallContext';
import { ProductArtwork } from './ProductArtwork';

export const SearchModal: React.FC = () => {
  const { isSearchOpen, setIsSearchOpen, enterStore, setSelectedProduct } = useMall();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PRODUCTS.slice(0, 6);
    return PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        STORES[p.storeId].name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSearchOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-2xl rounded-xl border border-white/15 bg-[#111114] shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, footwear, outerwear, interiors, or gaming gear..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                aria-label="Close search"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
              {/* Quick Store Links */}
              <div>
                <div className="text-[11px] font-medium tracking-[0.14em] uppercase text-zinc-400 mb-2">
                  Flagship Stores
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STORE_LIST.map((store) => (
                    <button
                      key={store.id}
                      type="button"
                      onClick={() => {
                        setIsSearchOpen(false);
                        enterStore(store.id);
                      }}
                      className="rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] px-3 py-2 text-left transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-white truncate">
                        {store.name}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {store.tagline}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Product Matches */}
              <div>
                <div className="text-[11px] font-medium tracking-[0.14em] uppercase text-zinc-400 mb-2">
                  {query ? `Matches (${results.length})` : 'Featured Across MALLVERSE'}
                </div>

                {results.length === 0 ? (
                  <p className="py-8 text-center text-sm text-zinc-400">
                    No items found matching "{query}".
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {results.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => {
                          setIsSearchOpen(false);
                          setSelectedProduct(product);
                        }}
                        className="w-full flex items-center gap-3.5 rounded-lg p-2 hover:bg-white/[0.06] text-left transition-colors cursor-pointer"
                      >
                        <div className="w-14 h-12 rounded-md overflow-hidden shrink-0 border border-white/10">
                          <ProductArtwork
                            imageUrl={product.imageUrl}
                            svgArt={product.svgArt}
                            alt={product.name}
                            theme={
                              product.storeId === 'form-fable'
                                ? 'light'
                                : product.storeId === 'level-up'
                                ? 'gaming'
                                : 'dark'
                            }
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-white truncate">
                            {product.name}
                          </div>
                          <div className="text-xs text-zinc-400 truncate">
                            {STORES[product.storeId].name} · {product.category}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-tabular text-sm font-semibold text-white">
                            ${product.price}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
