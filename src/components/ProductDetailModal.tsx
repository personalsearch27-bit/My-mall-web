import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ShoppingBag, X } from 'lucide-react';
import { STORES } from '../data/catalog';
import { useMall } from '../context/MallContext';
import { ProductArtwork } from './ProductArtwork';

export const ProductDetailModal: React.FC = () => {
  const { selectedProduct, setSelectedProduct, addToCart, enterStore } = useMall();

  const [size, setSize] = useState('');
  const [colorway, setColorway] = useState('');

  useEffect(() => {
    if (selectedProduct) {
      setSize(selectedProduct.sizes[0] ?? 'One Size');
      setColorway(selectedProduct.colorways[0] ?? 'Standard');
    }
  }, [selectedProduct]);

  if (!selectedProduct) return null;

  const store = STORES[selectedProduct.storeId];
  const isLight = selectedProduct.storeId === 'form-fable';
  const isGaming = selectedProduct.storeId === 'level-up';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setSelectedProduct(null)}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.98 }}
          transition={{ duration: 0.24 }}
          className={`relative z-10 w-full max-w-3xl rounded-xl border overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2 ${
            isLight
              ? 'bg-[#f7f5f0] border-stone-300 text-stone-900'
              : isGaming
              ? 'bg-[#0b091a] border-[#8b5cf6]/35 text-zinc-100'
              : 'bg-[#121215] border-white/15 text-zinc-100'
          }`}
        >
          <button
            type="button"
            onClick={() => setSelectedProduct(null)}
            aria-label="Close product details"
            className={`absolute top-3.5 right-3.5 z-20 w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              isLight
                ? 'bg-stone-200/80 text-stone-700 hover:bg-stone-300'
                : 'bg-black/50 text-zinc-300 hover:text-white hover:bg-black/75'
            }`}
          >
            <X className="w-4 h-4" />
          </button>

          {/* Left Media */}
          <div className="aspect-[4/3] md:aspect-auto md:h-full min-h-[260px] overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${selectedProduct.id}-${colorway}`}
                initial={{ opacity: 0, scale: 0.82 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.75 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="w-full h-full"
              >
                <ProductArtwork
                  imageUrl={selectedProduct.imageUrl}
                  svgArt={selectedProduct.svgArt}
                  alt={selectedProduct.name}
                  filterCss={
                    selectedProduct.rackSwatches?.find((s) => s.name === colorway)
                      ?.filterCss ?? 'none'
                  }
                  theme={isLight ? 'light' : isGaming ? 'gaming' : 'dark'}
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pr-8">
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedProduct.storeId;
                    setSelectedProduct(null);
                    enterStore(id);
                  }}
                  className={`text-[11px] font-semibold tracking-[0.16em] uppercase underline-offset-4 hover:underline cursor-pointer ${
                    isLight ? 'text-stone-600' : 'text-zinc-400'
                  }`}
                >
                  {store.name} · {selectedProduct.category}
                </button>
                <span className="font-mono-tabular text-[11px] opacity-60">
                  {selectedProduct.sku}
                </span>
              </div>

              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight">
                  {selectedProduct.name}
                </h2>
                <div className="mt-1.5 font-mono-tabular text-xl font-semibold">
                  ${selectedProduct.price}
                </div>
              </div>

              <p
                className={`text-sm leading-relaxed ${
                  isLight ? 'text-stone-600' : 'text-zinc-300'
                }`}
              >
                {selectedProduct.description}
              </p>

              <ul className="space-y-1.5 pt-1">
                {selectedProduct.details.map((detail) => (
                  <li
                    key={detail}
                    className={`flex items-center gap-2 text-xs ${
                      isLight ? 'text-stone-700' : 'text-zinc-300'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 shrink-0 opacity-70" />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>

              {/* Variant Selectors */}
              <div className="space-y-3 pt-2">
                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider opacity-70 mb-1.5">
                    Colorway
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedProduct.colorways.map((cw) => (
                      <button
                        key={cw}
                        type="button"
                        onClick={() => setColorway(cw)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                          colorway === cw
                            ? isLight
                              ? 'bg-stone-900 text-white border-stone-900'
                              : isGaming
                              ? 'bg-[#7c3aed] text-white border-[#8b5cf6]'
                              : 'bg-white text-zinc-950 border-white'
                            : isLight
                            ? 'border-stone-300 text-stone-700 hover:border-stone-500'
                            : 'border-white/15 text-zinc-300 hover:border-white/40'
                        }`}
                      >
                        {cw}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-medium uppercase tracking-wider opacity-70 mb-1.5">
                    Size / Edition
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedProduct.sizes.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSize(sz)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                          size === sz
                            ? isLight
                              ? 'bg-stone-900 text-white border-stone-900'
                              : isGaming
                              ? 'bg-[#7c3aed] text-white border-[#8b5cf6]'
                              : 'bg-white text-zinc-950 border-white'
                            : isLight
                            ? 'border-stone-300 text-stone-700 hover:border-stone-500'
                            : 'border-white/15 text-zinc-300 hover:border-white/40'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                addToCart(selectedProduct, size, colorway);
                setSelectedProduct(null);
              }}
              className={`w-full inline-flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold transition-colors cursor-pointer ${
                isLight
                  ? 'bg-stone-900 text-white hover:bg-stone-800'
                  : isGaming
                  ? 'bg-gradient-to-r from-[#7c3aed] to-[#2563eb] text-white hover:opacity-95'
                  : 'bg-[#d4af7a] text-[#0b0b0e] hover:bg-[#e1c292]'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Bag — ${selectedProduct.price}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
