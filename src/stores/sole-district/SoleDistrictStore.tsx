import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Eye, Plus } from 'lucide-react';
import { PRODUCTS, STORES } from '../../data/catalog';
import { useMall } from '../../context/MallContext';
import { Product } from '../../types/mall';
import {
  StoreShowcaseHero,
  StoreShowcaseTheme,
} from '../../components/StoreShowcaseHero';
import { CutoutImage } from '../../components/CutoutImage';
import { ScrollReveal } from '../../components/ScrollReveal';

const SOLE_SHOWCASE_THEME: StoreShowcaseTheme = {
  canvasBg: '#09090b',
  subBarBg: '#0e0e12',
  subBarBorder: 'border-white/10',
  accentHex: '#ef233c',
  secondaryAccentHex: '#f87171',
  contourStroke: '#b91c1c',
  radialBackdrop:
    'radial-gradient(ellipse at center, rgba(9,9,11,0.88) 28%, rgba(9,9,11,0.4) 54%, transparent 74%)',
  primaryCtaClass:
    'bg-[#f5f2eb] text-[#09090b] hover:bg-[#ef233c] hover:text-white',
  secondaryCtaClass:
    'border border-white/30 bg-transparent text-[#f5f2eb] hover:border-white hover:bg-white/[0.06]',
};

export const SoleDistrictStore: React.FC = () => {
  const { addToCart, setSelectedProduct } = useMall();
  const store = STORES['sole-district'];
  const gridRef = useRef<HTMLElement | null>(null);

  const storeProducts = useMemo(
    () => PRODUCTS.filter((p) => p.storeId === 'sole-district'),
    []
  );

  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedColors, setSelectedColors] = useState<Record<string, number>>({});

  const filtered = useMemo(
    () =>
      activeCategory === 'All'
        ? storeProducts
        : storeProducts.filter((p) => p.category === activeCategory),
    [activeCategory, storeProducts]
  );

  const getSize = (p: Product) => selectedSizes[p.id] ?? p.sizes[1] ?? p.sizes[0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-screen bg-[#09090b] text-zinc-100 pt-14"
    >
      <StoreShowcaseHero
        storeId="sole-district"
        theme={SOLE_SHOWCASE_THEME}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        onScrollToCatalog={() =>
          gridRef.current?.scrollIntoView({ behavior: 'smooth' })
        }
      />

      {/* FOOTWEAR ARCHIVE GRID */}
      <section
        ref={gridRef}
        className="border-t border-white/10 bg-[#0e0e12] max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 overflow-x-clip"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
          <ScrollReveal direction="left">
            <div>
              <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#ef233c]">
                Vault Lineup · Studio Verified
              </div>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-white">
                Footwear Archive
              </h2>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delay={0.08}>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#16161b] border border-white/10 overflow-x-auto">
              {store.categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-white text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </ScrollReveal>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-7">
          {filtered.map((product, idx) => {
            const chosenSize = getSize(product);
            const chosenColorIdx = selectedColors[product.id] ?? 0;
            const chosenColor = product.colorways[chosenColorIdx] ?? product.colorways[0];

            return (
              <ScrollReveal
                key={product.id}
                direction="up"
                delay={(idx % 3) * 0.08}
                className="flex"
              >
                <article className="w-full group rounded-xl border border-white/10 hover:border-[#ef233c]/50 bg-[#141419] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
                <div
                  onClick={() => setSelectedProduct(product)}
                  className="aspect-[4/3] overflow-hidden bg-[#101014] p-5 flex items-center justify-center cursor-pointer relative"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-all duration-500"
                    style={{
                      background:
                        chosenColorIdx === 0
                          ? 'radial-gradient(circle at 50% 48%, rgba(239,35,60,0.22), transparent 72%)'
                          : chosenColorIdx === 1
                          ? 'radial-gradient(circle at 50% 48%, rgba(139,92,246,0.22), transparent 72%)'
                          : 'radial-gradient(circle at 50% 48%, rgba(16,185,129,0.22), transparent 72%)',
                    }}
                  />
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${product.id}-${chosenColorIdx}`}
                      initial={{ opacity: 0, scale: 0.78 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="relative z-10 w-full h-full flex items-center justify-center"
                    >
                      <CutoutImage
                        src={product.imageUrl}
                        alt={product.name}
                        filterCss={
                          chosenColorIdx === 1
                            ? 'hue-rotate(-72deg) saturate(1.16)'
                            : chosenColorIdx === 2
                            ? 'hue-rotate(128deg) saturate(1.06)'
                            : 'none'
                        }
                        className="w-full h-full transition-transform duration-500 group-hover:scale-[1.08] drop-shadow-[0_20px_28px_rgba(0,0,0,0.6)]"
                      />
                    </motion.div>
                  </AnimatePresence>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProduct(product);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity z-20 absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-black/85 border border-white/15 px-2.5 py-1.5 text-[11px] font-medium text-white cursor-pointer"
                  >
                    <Eye className="w-3 h-3 text-[#ef233c]" />
                    Inspect
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>{product.category}</span>
                      <span className="font-mono-tabular">{product.sku}</span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-3">
                      <h3
                        onClick={() => setSelectedProduct(product)}
                        className="font-display text-lg font-semibold text-white cursor-pointer hover:text-[#ef233c] transition-colors"
                      >
                        {product.name}
                      </h3>
                      <span className="font-mono-tabular text-base font-semibold text-white shrink-0">
                        ${product.price}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {product.colorways.map((cw, cIdx) => (
                        <button
                          key={cw}
                          type="button"
                          onClick={() =>
                            setSelectedColors((prev) => ({
                              ...prev,
                              [product.id]: cIdx,
                            }))
                          }
                          className={`px-2.5 py-1 rounded text-[11px] border transition-colors cursor-pointer ${
                            chosenColorIdx === cIdx
                              ? 'border-[#ef233c] bg-[#ef233c]/15 text-white'
                              : 'border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
                          }`}
                        >
                          {cw}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-3">
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {product.sizes.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() =>
                            setSelectedSizes((prev) => ({
                              ...prev,
                              [product.id]: sz,
                            }))
                          }
                          className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            chosenSize === sz
                              ? 'bg-white text-zinc-950 font-semibold'
                              : 'bg-white/[0.05] text-zinc-400 hover:text-white'
                          }`}
                        >
                          {sz.replace('US ', '')}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => addToCart(product, chosenSize, chosenColor)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#ef233c] hover:bg-[#dc1c34] px-3.5 py-2 text-xs font-semibold tracking-wider uppercase text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add to Bag · US {chosenSize.replace('US ', '')}
                    </button>
                  </div>
                </div>
              </article>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* SOLE CRAFTSMANSHIP & COLLECTOR GUARANTEE */}
      <section className="border-t border-white/10 bg-[#0b0b0e] py-14 overflow-x-clip">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <ScrollReveal direction="left">
            <div className="h-full rounded-xl border border-white/10 bg-[#141419] p-6">
              <div className="font-mono-tabular text-xs text-[#ef233c]">
                01 · NITROGEN CHASSIS
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold text-white">
                Dual-Density EVA Return
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                Nitrogen-infused heel pods paired with ballistic open-weave mesh keep long promenade walks effortless.
              </p>
            </div>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={0.08}>
            <div className="h-full rounded-xl border border-white/10 bg-[#141419] p-6">
              <div className="font-mono-tabular text-xs text-[#ef233c]">
                02 · ITALIAN CALFSKIN
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold text-white">
                Pebbled & Smooth Full-Grain
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                Hand-lasted leather uppers and cork-lined footbeds mold naturally to your stride after every wear.
              </p>
            </div>
          </ScrollReveal>
          <ScrollReveal direction="right" delay={0.12}>
            <div className="h-full rounded-xl border border-white/10 bg-[#141419] p-6">
              <div className="font-mono-tabular text-xs text-[#ef233c]">
                03 · VAULT VERIFIED
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold text-white">
                Numbered Collector Pairs
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                Each pair ships double-boxed with spare waxed flat laces and Sole District cedar care card.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </motion.div>
  );
};
