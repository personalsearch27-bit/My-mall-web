import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowUpRight, Eye, Plus } from 'lucide-react';
import {
  PRODUCTS,
  STORE_HERO_IMAGES,
  STORES,
  STORE_LIST,
} from '../data/catalog';
import { useMall } from '../context/MallContext';
import { StoreId } from '../types/mall';
import { CutoutImage } from './CutoutImage';
import { ScrollReveal } from './ScrollReveal';

export const UnifiedShopView: React.FC = () => {
  const { returnToMall, enterStore, addToCart, setSelectedProduct } = useMall();
  const [selectedStore, setSelectedStore] = useState<'all' | StoreId>('all');

  const filtered = useMemo(
    () =>
      selectedStore === 'all'
        ? PRODUCTS
        : PRODUCTS.filter((p) => p.storeId === selectedStore),
    [selectedStore]
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-[#0b0b0e] text-[#f5f2eb] pt-14"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 overflow-x-clip">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/10">
          <ScrollReveal direction="left">
            <div>
              <button
                type="button"
                onClick={returnToMall}
                className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#d4af7a] hover:text-[#f5f2eb] transition-colors mb-4 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Return to MALLVERSE Atrium
              </button>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#f5f2eb]">
                MALLVERSE Flagship Directory
              </h1>
              <p className="mt-2 text-sm text-zinc-400 max-w-xl">
                Explore curated releases across all four destinations or step straight into any flagship website.
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delay={0.08}>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141419] border border-white/10 overflow-x-auto">
              <button
                type="button"
                onClick={() => setSelectedStore('all')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedStore === 'all'
                    ? 'bg-[#d4af7a] text-[#0b0b0e] font-semibold'
                    : 'text-zinc-400 hover:text-[#f5f2eb]'
                }`}
              >
                All Stores ({PRODUCTS.length})
              </button>
              {STORE_LIST.map((store) => (
                <button
                  key={store.id}
                  type="button"
                  onClick={() => setSelectedStore(store.id)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedStore === store.id
                      ? 'bg-[#d4af7a] text-[#0b0b0e] font-semibold'
                      : 'text-zinc-400 hover:text-[#f5f2eb]'
                  }`}
                >
                  {store.name}
                </button>
              ))}
            </div>
          </ScrollReveal>
        </div>

        {/* Visual Flagship Destination Cards */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {STORE_LIST.map((store, idx) => (
            <ScrollReveal
              key={store.id}
              direction={idx === 0 ? 'left' : idx === 3 ? 'right' : 'up'}
              delay={idx * 0.06}
            >
              <button
                type="button"
                onClick={() => enterStore(store.id)}
                className="w-full group relative rounded-xl border border-white/10 hover:border-[#d4af7a]/65 overflow-hidden text-left transition-all duration-200 hover:-translate-y-0.5 aspect-[16/10] cursor-pointer"
              >
                <img
                  src={STORE_HERO_IMAGES[store.id]}
                  alt={store.name}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0e]/95 via-[#0b0b0e]/45 to-black/20" />
                <div className="relative z-10 h-full p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#e5be7a]">
                      {store.floorLabel}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-zinc-200 group-hover:text-[#e5be7a] transition-colors shrink-0" />
                  </div>
                  <div>
                    <div className="font-display text-lg font-semibold text-[#f5f2eb]">
                      {store.name}
                    </div>
                    <div className="text-xs text-zinc-300 mt-0.5">
                      {store.tagline}
                    </div>
                  </div>
                </div>
              </button>
            </ScrollReveal>
          ))}
        </div>

        {/* Unified Photographed Product Grid */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 pb-12">
          {filtered.map((product, idx) => {
            const store = STORES[product.storeId];
            return (
              <ScrollReveal
                key={product.id}
                direction="up"
                delay={(idx % 3) * 0.07}
                className="flex"
              >
                <article className="w-full group rounded-xl border border-white/10 hover:border-[#d4af7a]/45 bg-[#121216] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
                <div
                  onClick={() => setSelectedProduct(product)}
                  className="aspect-[4/3] overflow-hidden cursor-pointer relative bg-[#111116] p-4 flex items-center justify-center"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `radial-gradient(circle at 50% 48%, ${store.accentHex}24 0%, transparent 72%)`,
                    }}
                  />
                  <CutoutImage
                    src={product.imageUrl}
                    alt={product.name}
                    fallbackFit="cover"
                    className="relative z-10 w-full h-full rounded-lg transition-transform duration-500 group-hover:scale-[1.07] drop-shadow-[0_18px_26px_rgba(0,0,0,0.55)]"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProduct(product);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity z-20 absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-black/85 border border-white/15 px-2.5 py-1.5 text-[11px] font-medium text-white cursor-pointer"
                  >
                    <Eye className="w-3 h-3 text-[#d4af7a]" />
                    Inspect
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <button
                        type="button"
                        onClick={() => enterStore(product.storeId)}
                        className="text-[#d4af7a] hover:text-white font-medium transition-colors cursor-pointer"
                      >
                        {store.name}
                      </button>
                      <span>{product.category}</span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-3">
                      <h3
                        onClick={() => setSelectedProduct(product)}
                        className="font-display text-base font-semibold text-white cursor-pointer hover:underline underline-offset-4"
                      >
                        {product.name}
                      </h3>
                      <span className="font-mono-tabular text-[15px] font-semibold text-white shrink-0">
                        ${product.price}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <span className="text-xs text-zinc-400 truncate">
                      {product.sizes[0]} · {product.colorways[0]}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        addToCart(product, product.sizes[0], product.colorways[0])
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white text-zinc-950 hover:bg-[#d4af7a] px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add to Bag
                    </button>
                  </div>
                </div>
              </article>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};
