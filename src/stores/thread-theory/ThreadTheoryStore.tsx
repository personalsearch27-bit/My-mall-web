import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Eye, ShoppingBag } from 'lucide-react';
import { PRODUCTS, STORES } from '../../data/catalog';
import { useMall } from '../../context/MallContext';
import { Product, RackSwatch } from '../../types/mall';
import {
  StoreShowcaseHero,
  StoreShowcaseTheme,
} from '../../components/StoreShowcaseHero';
import { CutoutImage } from '../../components/CutoutImage';
import { ScrollReveal } from '../../components/ScrollReveal';

const THREAD_SHOWCASE_THEME: StoreShowcaseTheme = {
  canvasBg: '#0b0b0e',
  subBarBg: '#0e0e13',
  subBarBorder: 'border-white/10',
  accentHex: '#d4af7a',
  secondaryAccentHex: '#e6c89a',
  contourStroke: '#a17f4d',
  radialBackdrop:
    'radial-gradient(ellipse at center, rgba(11,11,14,0.88) 28%, rgba(11,11,14,0.42) 56%, transparent 74%)',
  primaryCtaClass:
    'bg-[#f5f2eb] text-[#0b0b0e] hover:bg-[#d4af7a] hover:text-[#0b0b0e]',
  secondaryCtaClass:
    'border border-[#d4af7a]/45 bg-transparent text-[#f5f2eb] hover:border-[#d4af7a] hover:bg-[#d4af7a]/10',
};

export const ThreadTheoryStore: React.FC = () => {
  const { addToCart, setSelectedProduct } = useMall();

  const store = STORES['thread-theory'];
  const catalogRef = useRef<HTMLElement | null>(null);

  const threadProducts = useMemo(
    () => PRODUCTS.filter((p) => p.storeId === 'thread-theory'),
    []
  );

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedSwatches, setSelectedSwatches] = useState<Record<string, number>>(
    {}
  );
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});

  const filteredProducts = useMemo(() => {
    if (selectedCategory === 'All') return threadProducts;
    return threadProducts.filter((p) => p.category === selectedCategory);
  }, [selectedCategory, threadProducts]);

  const leadGarment = threadProducts[0];
  const secondaryLook = threadProducts[1];

  const getSwatch = (product: Product): RackSwatch => {
    const swatches = product.rackSwatches;
    if (!swatches || swatches.length === 0) {
      return {
        name: product.colorways[0] ?? 'Obsidian',
        hex: '#1c1c22',
        shadeHex: '#0b0b0e',
        inkHex: '#f5f2eb',
        tagLabel: 'OBS',
      };
    }
    const idx = selectedSwatches[product.id] ?? 0;
    return swatches[idx] ?? swatches[0];
  };

  const getSize = (product: Product) =>
    selectedSizes[product.id] ?? product.sizes[1] ?? product.sizes[0] ?? 'M';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-screen bg-[#0b0b0e] text-[#f5f2eb] pt-14"
    >
      <StoreShowcaseHero
        storeId="thread-theory"
        theme={THREAD_SHOWCASE_THEME}
        activeCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onScrollToCatalog={() =>
          catalogRef.current?.scrollIntoView({ behavior: 'smooth' })
        }
      />

      {/* COLLECTION GRID */}
      <section
        ref={catalogRef}
        className="border-t border-white/10 max-w-[1440px] mx-auto px-4 sm:px-8 py-14 space-y-8 overflow-x-clip"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-white/10">
          <ScrollReveal direction="left">
            <div>
              <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#d4af7a]">
                Studio Archive · {filteredProducts.length} Pieces
              </div>
              <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#f5f2eb]">
                Ready-to-Wear & Heavyweight Jersey
              </h2>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delay={0.08}>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141419] border border-white/10 overflow-x-auto">
              {store.categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#d4af7a] text-[#0b0b0e] font-semibold'
                        : 'text-zinc-400 hover:text-[#f5f2eb]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </ScrollReveal>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((product, idx) => {
            const swatch = getSwatch(product);
            const size = getSize(product);

            return (
              <ScrollReveal
                key={product.id}
                direction="up"
                delay={(idx % 4) * 0.06}
                className="flex"
              >
                <article className="w-full group rounded-xl border border-white/10 hover:border-[#d4af7a]/55 bg-[#121217] overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5">
                <div
                  onClick={() => setSelectedProduct(product)}
                  className="aspect-[4/4.5] overflow-hidden bg-[#101015] p-4 sm:p-5 flex items-center justify-center cursor-pointer relative"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-all duration-500"
                    style={{
                      background: `radial-gradient(circle at 50% 48%, ${swatch.hex}2b 0%, ${swatch.shadeHex}22 48%, transparent 78%)`,
                    }}
                  />
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${product.id}-${swatch.name}`}
                      initial={{ opacity: 0, scale: 0.78 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7 }}
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                      className="relative z-10 w-full h-full flex items-center justify-center"
                    >
                      <CutoutImage
                        src={product.imageUrl}
                        alt={product.name}
                        filterCss={swatch.filterCss ?? 'none'}
                        fallbackFit="cover"
                        className="w-full h-full rounded-lg transition-transform duration-500 group-hover:scale-[1.07] drop-shadow-[0_18px_28px_rgba(0,0,0,0.55)]"
                      />
                    </motion.div>
                  </AnimatePresence>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProduct(product);
                    }}
                    aria-label={`Inspect ${product.name}`}
                    className="opacity-0 group-hover:opacity-100 transition-opacity z-20 absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-[#0b0b0e]/88 border border-white/15 px-2.5 py-1.5 text-[11px] font-medium text-[#f5f2eb] cursor-pointer"
                  >
                    <Eye className="w-3 h-3 text-[#d4af7a]" />
                    Inspect
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono-tabular text-zinc-400">
                      <span>{product.sku}</span>
                      <span>{product.category}</span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <h3
                        onClick={() => setSelectedProduct(product)}
                        className="font-display text-base font-semibold text-[#f5f2eb] cursor-pointer hover:text-[#d4af7a] transition-colors"
                      >
                        {product.name}
                      </h3>
                      <span className="font-mono-tabular text-sm font-semibold text-[#d4af7a] shrink-0">
                        ${product.price}
                      </span>
                    </div>

                    {product.rackSwatches && product.rackSwatches.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        {product.rackSwatches.map((sw, idx) => {
                          const activeSw =
                            (selectedSwatches[product.id] ?? 0) === idx;
                          return (
                            <button
                              key={sw.name}
                              type="button"
                              aria-label={`Select ${sw.name}`}
                              onClick={() =>
                                setSelectedSwatches((prev) => ({
                                  ...prev,
                                  [product.id]: idx,
                                }))
                              }
                              className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                                activeSw
                                  ? 'border-[#d4af7a] scale-110 ring-2 ring-[#d4af7a]/35'
                                  : 'border-white/25 hover:scale-105'
                              }`}
                              style={{ backgroundColor: sw.hex }}
                            />
                          );
                        })}
                        <span className="text-[11px] text-zinc-400 ml-1 truncate">
                          {swatch.name}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1">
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
                            className={`px-2 py-1 rounded text-[11px] font-mono-tabular transition-colors cursor-pointer ${
                              size === sz
                                ? 'bg-[#f5f2eb] text-[#0b0b0e] font-semibold'
                                : 'bg-[#1a1a22] text-zinc-400 hover:text-[#f5f2eb]'
                            }`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="text-[11px] text-zinc-400 hover:text-[#d4af7a] transition-colors cursor-pointer"
                      >
                        Specs
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => addToCart(product, size, swatch.name)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1b1b22] hover:bg-[#d4af7a] text-[#f5f2eb] hover:text-[#0b0b0e] border border-white/10 hover:border-[#d4af7a] py-2 text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      Add to Bag
                    </button>
                  </div>
                </div>
              </article>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* ATELIER LOOKBOOK & TEXTILE CRAFTSMANSHIP */}
      <section className="border-t border-white/10 bg-[#0f0f13] py-16 overflow-x-clip">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {leadGarment && (
              <ScrollReveal direction="left" className="lg:col-span-7 flex">
                <div className="w-full group relative rounded-xl overflow-hidden border border-white/10 bg-[#131319] min-h-[380px] flex items-center justify-center p-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 42%, rgba(212,175,122,0.22), transparent 68%)',
                    }}
                  />
                  <CutoutImage
                    src={leadGarment.imageUrl}
                    alt={leadGarment.name}
                    className="relative z-0 max-h-[340px] w-full transition-transform duration-500 group-hover:scale-[1.04] drop-shadow-[0_24px_38px_rgba(0,0,0,0.65)]"
                  />
                  <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#0b0b0e]/94 via-[#0b0b0e]/28 to-transparent flex items-end justify-between p-6 sm:p-8 gap-4">
                    <div>
                      <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#d4af7a]">
                        Look 01 · Dragon Embroidery
                      </div>
                      <h3 className="mt-1 font-display text-2xl font-semibold text-[#f5f2eb]">
                        {leadGarment.name}
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm text-zinc-300 max-w-md">
                        {leadGarment.details.join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        addToCart(
                          leadGarment,
                          getSize(leadGarment),
                          getSwatch(leadGarment).name
                        )
                      }
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-[#d4af7a] hover:bg-[#e1c292] text-[#0b0b0e] px-4 py-2.5 text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer"
                    >
                      Shop Look
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </ScrollReveal>
            )}

            {secondaryLook && (
              <ScrollReveal
                direction="right"
                delay={0.08}
                className="lg:col-span-5 flex"
              >
                <div className="w-full group relative rounded-xl overflow-hidden border border-white/10 bg-[#131319] min-h-[380px] flex items-center justify-center p-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 42%, rgba(100,116,139,0.24), transparent 68%)',
                    }}
                  />
                  <CutoutImage
                    src={secondaryLook.imageUrl}
                    alt={secondaryLook.name}
                    className="relative z-0 max-h-[340px] w-full transition-transform duration-500 group-hover:scale-[1.04] drop-shadow-[0_24px_38px_rgba(0,0,0,0.65)]"
                  />
                  <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#0b0b0e]/94 via-[#0b0b0e]/28 to-transparent flex items-end justify-between p-6 sm:p-8 gap-4">
                    <div>
                      <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#d4af7a]">
                        Look 02 · Architectural Compression
                      </div>
                      <h3 className="mt-1 font-display text-xl font-semibold text-[#f5f2eb]">
                        {secondaryLook.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(secondaryLook)}
                      className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#0b0b0e]/80 hover:border-[#d4af7a] text-[#f5f2eb] px-4 py-2 text-xs font-semibold tracking-wider uppercase transition-colors cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              </ScrollReveal>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-white/10">
            <ScrollReveal direction="left">
              <div className="h-full rounded-xl border border-white/10 bg-[#14141a] p-6">
                <div className="font-mono-tabular text-xs text-[#d4af7a]">
                  01 · MILL PROVENANCE
                </div>
                <h4 className="mt-2 font-display text-lg font-semibold text-[#f5f2eb]">
                  780gsm Double-Faced Wool
                </h4>
                <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                  Loomed in Biella with brushed champagne horn hardware and cupro bemberg interior lining for clean architectural drape.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal direction="up" delay={0.08}>
              <div className="h-full rounded-xl border border-white/10 bg-[#14141a] p-6">
                <div className="font-mono-tabular text-xs text-[#d4af7a]">
                  02 · HEAVYWEIGHT KNIT
                </div>
                <h4 className="mt-2 font-display text-lg font-semibold text-[#f5f2eb]">
                  520–580gsm French Terry
                </h4>
                <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                  Organic combed cotton fleece enzyme-washed for structured shoulder geometry without stiffness or post-wash shrinkage.
                </p>
              </div>
            </ScrollReveal>
            <ScrollReveal direction="right" delay={0.12}>
              <div className="h-full rounded-xl border border-white/10 bg-[#14141a] p-6">
                <div className="font-mono-tabular text-xs text-[#d4af7a]">
                  03 · MINERAL PIGMENT
                </div>
                <h4 className="mt-2 font-display text-lg font-semibold text-[#f5f2eb]">
                  Small-Batch Garment Dye
                </h4>
                <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                  Every jersey and waffle thermal receives natural mineral toning so seams and ribbing age with tonal character.
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>
    </motion.div>
  );
};
