import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Cpu, Eye, Plus } from 'lucide-react';
import { PRODUCTS, STORES } from '../../data/catalog';
import { useMall } from '../../context/MallContext';
import {
  StoreShowcaseHero,
  StoreShowcaseTheme,
} from '../../components/StoreShowcaseHero';
import { CutoutImage } from '../../components/CutoutImage';
import { ScrollReveal } from '../../components/ScrollReveal';

const LEVEL_SHOWCASE_THEME: StoreShowcaseTheme = {
  canvasBg: '#070611',
  subBarBg: '#0b091b',
  subBarBorder: 'border-[#8b5cf6]/25',
  accentHex: '#8b5cf6',
  secondaryAccentHex: '#60a5fa',
  contourStroke: '#6d28d9',
  radialBackdrop:
    'radial-gradient(ellipse at center, rgba(7,6,17,0.9) 28%, rgba(7,6,17,0.45) 56%, transparent 74%)',
  primaryCtaClass:
    'bg-gradient-to-r from-[#7c3aed] to-[#2563eb] text-white hover:opacity-90',
  secondaryCtaClass:
    'border border-[#3b82f6]/50 bg-transparent text-indigo-100 hover:border-[#60a5fa] hover:bg-[#3b82f6]/10',
};

export const LevelUpStore: React.FC = () => {
  const { addToCart, setSelectedProduct } = useMall();
  const store = STORES['level-up'];
  const hardwareRef = useRef<HTMLElement | null>(null);

  const storeProducts = useMemo(
    () => PRODUCTS.filter((p) => p.storeId === 'level-up'),
    []
  );

  const [activeCategory, setActiveCategory] = useState('All');

  const filtered = useMemo(
    () =>
      activeCategory === 'All'
        ? storeProducts
        : storeProducts.filter((p) => p.category === activeCategory),
    [activeCategory, storeProducts]
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-screen bg-[#070611] text-zinc-100 pt-14 relative overflow-x-hidden"
    >
      <StoreShowcaseHero
        storeId="level-up"
        theme={LEVEL_SHOWCASE_THEME}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        onScrollToCatalog={() =>
          hardwareRef.current?.scrollIntoView({ behavior: 'smooth' })
        }
      />

      {/* HARDWARE & PERIPHERALS GRID */}
      <section
        ref={hardwareRef}
        className="relative z-10 border-t border-[#8b5cf6]/25 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 overflow-x-clip"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
          <ScrollReveal direction="left">
            <div>
              <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#a78bfa]">
                Tournament Specs · Zero Compromise
              </div>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-white">
                Hardware & Peripherals
              </h2>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delay={0.08}>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0f0d22] border border-[#8b5cf6]/30 overflow-x-auto">
              {store.categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-gradient-to-r from-[#7c3aed] to-[#2563eb] text-white font-semibold'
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
          {filtered.map((product, idx) => (
            <ScrollReveal
              key={product.id}
              direction="up"
              delay={(idx % 3) * 0.08}
              className="flex"
            >
              <article className="w-full group rounded-xl border border-[#8b5cf6]/25 hover:border-[#3b82f6]/60 bg-[#0e0c1f]/92 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5">
              <div
                onClick={() => setSelectedProduct(product)}
                className="aspect-[4/3] overflow-hidden bg-[#090814] p-5 flex items-center justify-center cursor-pointer relative"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 48%, rgba(139,92,246,0.22) 0%, rgba(59,130,246,0.08) 45%, transparent 74%)',
                  }}
                />
                <CutoutImage
                  src={product.imageUrl}
                  alt={product.name}
                  fallbackFit="cover"
                  className="relative z-10 w-full h-full rounded-lg transition-transform duration-500 group-hover:scale-[1.08] drop-shadow-[0_22px_30px_rgba(0,0,0,0.65)]"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedProduct(product);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity z-20 absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-[#070611]/90 border border-[#8b5cf6]/45 px-2.5 py-1.5 text-[11px] font-medium text-white cursor-pointer"
                >
                  <Eye className="w-3 h-3 text-[#60a5fa]" />
                  Inspect Specs
                </button>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-indigo-300/75">
                    <span>{product.category}</span>
                    <span className="font-mono-tabular">{product.sku}</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-3">
                    <h3
                      onClick={() => setSelectedProduct(product)}
                      className="font-display text-lg font-semibold text-white cursor-pointer hover:text-[#a78bfa] transition-colors"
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

                  <ul className="mt-3 space-y-1">
                    {product.details.slice(0, 2).map((spec) => (
                      <li
                        key={spec}
                        className="text-[11px] text-indigo-200/80 flex items-center gap-1.5"
                      >
                        <Cpu className="w-3 h-3 text-[#8b5cf6] shrink-0" />
                        <span className="truncate">{spec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                  <span className="text-xs text-zinc-400 truncate">
                    {product.sizes[0]}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      addToCart(product, product.sizes[0], product.colorways[0])
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#7c3aed] to-[#2563eb] hover:opacity-95 px-4 py-2 text-xs font-semibold tracking-wider uppercase text-white transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add to Bag
                  </button>
                </div>
              </div>
            </article>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* COMPETITIVE TELEMETRY SPECIFICATIONS */}
      <section className="relative z-10 border-t border-[#8b5cf6]/25 bg-[#0a0817] py-14 overflow-x-clip">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <ScrollReveal direction="left">
            <div className="h-full rounded-xl border border-[#8b5cf6]/30 bg-[#100d24] p-6">
              <div className="font-mono-tabular text-xs text-[#a78bfa]">
                8000HZ · 0.1MM
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold text-white">
                Hall-Effect Rapid Trigger
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                Magnetic linear switches reset dynamically on lift with gasket-mounted acoustic dampening and coiled aviator cabling.
              </p>
            </div>
          </ScrollReveal>
          <ScrollReveal direction="up" delay={0.08}>
            <div className="h-full rounded-xl border border-[#3b82f6]/30 bg-[#100d24] p-6">
              <div className="font-mono-tabular text-xs text-[#60a5fa]">
                42G MAGNESIUM · 4K
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold text-white">
                Featherweight Esports Aim
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                CNC-perforated magnesium exoskeleton and planar magnetic spatial audio let you track micro-cues effortlessly.
              </p>
            </div>
          </ScrollReveal>
          <ScrollReveal direction="right" delay={0.12}>
            <div className="h-full rounded-xl border border-[#8b5cf6]/30 bg-[#100d24] p-6">
              <div className="font-mono-tabular text-xs text-[#a78bfa]">
                4K 240HZ QD-OLED
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold text-white">
                0.03ms Reference Optics
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                True-black anti-glare OLED clarity synchronized to our custom 2TB Gen4 NVMe 4K 120fps console architecture.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </motion.div>
  );
};
