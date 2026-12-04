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

const FORM_SHOWCASE_THEME: StoreShowcaseTheme = {
  canvasBg: '#f6f3ec',
  subBarBg: '#efeae0',
  subBarBorder: 'border-stone-300/80',
  isLight: true,
  accentHex: '#9c7548',
  secondaryAccentHex: '#785832',
  contourStroke: '#b48a5a',
  radialBackdrop:
    'radial-gradient(ellipse at center, rgba(246,243,236,0.9) 28%, rgba(246,243,236,0.45) 56%, transparent 74%)',
  primaryCtaClass: 'bg-stone-900 text-white hover:bg-[#9c7548]',
  secondaryCtaClass:
    'border border-stone-900 bg-transparent text-stone-900 hover:bg-stone-900 hover:text-white',
};

export const FormFableStore: React.FC = () => {
  const { addToCart, setSelectedProduct } = useMall();
  const store = STORES['form-fable'];
  const collectionRef = useRef<HTMLElement | null>(null);

  const storeProducts = useMemo(
    () => PRODUCTS.filter((p) => p.storeId === 'form-fable'),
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

  const lampObject = storeProducts[0];
  const stonewareObject = storeProducts[1];

  const getSize = (p: Product) => selectedSizes[p.id] ?? p.sizes[0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-screen bg-[#f6f3ec] text-stone-900 pt-14"
    >
      <StoreShowcaseHero
        storeId="form-fable"
        theme={FORM_SHOWCASE_THEME}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        onScrollToCatalog={() =>
          collectionRef.current?.scrollIntoView({ behavior: 'smooth' })
        }
      />

      {/* GALLERY OBJECTS GRID */}
      <section
        ref={collectionRef}
        className="border-t border-stone-300/80 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 overflow-x-clip"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-300/80">
          <ScrollReveal direction="left">
            <div>
              <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#8a653c]">
                Object Gallery · Natural Stone & Wool
              </div>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-stone-900">
                Curated Interiors & Lifestyle
              </h2>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delay={0.08}>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#eae5da] border border-stone-300/80 overflow-x-auto">
              {store.categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-stone-900 text-white font-semibold'
                      : 'text-stone-700 hover:text-stone-950'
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
                <article className="w-full group rounded-xl border border-stone-300/80 hover:border-[#b48a5a] bg-[#fbf9f5] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
                <div
                  onClick={() => setSelectedProduct(product)}
                  className="aspect-[4/3] overflow-hidden bg-[#f2ede3] p-5 flex items-center justify-center cursor-pointer relative"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-all duration-500"
                    style={{
                      background:
                        chosenColorIdx === 1
                          ? 'radial-gradient(circle at 50% 48%, rgba(120,113,108,0.16), transparent 72%)'
                          : chosenColorIdx === 2
                          ? 'radial-gradient(circle at 50% 48%, rgba(217,119,6,0.16), transparent 72%)'
                          : 'radial-gradient(circle at 50% 48%, rgba(180,138,90,0.18), transparent 72%)',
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
                            ? 'saturate(0.5) brightness(0.98)'
                            : chosenColorIdx === 2
                            ? 'saturate(1.2) hue-rotate(-8deg)'
                            : 'none'
                        }
                        fallbackFit="cover"
                        className="w-full h-full rounded-lg transition-transform duration-500 group-hover:scale-[1.07] drop-shadow-[0_18px_24px_rgba(88,68,44,0.18)]"
                      />
                    </motion.div>
                  </AnimatePresence>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedProduct(product);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity z-20 absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-white/95 border border-stone-300 px-2.5 py-1.5 text-[11px] font-medium text-stone-900 shadow cursor-pointer"
                  >
                    <Eye className="w-3 h-3 text-[#8a653c]" />
                    Inspect
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span>{product.category}</span>
                      <span className="font-mono-tabular">{product.sku}</span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-3">
                      <h3
                        onClick={() => setSelectedProduct(product)}
                        className="font-display text-lg font-semibold text-stone-900 cursor-pointer hover:underline underline-offset-4"
                      >
                        {product.name}
                      </h3>
                      <span className="font-mono-tabular text-base font-semibold text-stone-900 shrink-0">
                        ${product.price}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-stone-600 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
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
                              ? 'border-stone-900 bg-stone-900 text-white'
                              : 'border-stone-300 bg-white text-stone-700 hover:border-stone-500'
                          }`}
                        >
                          {cw}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-2">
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
                          className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            chosenSize === sz
                              ? 'border-[#8a653c] bg-[#f0e9dd] text-stone-900 font-semibold'
                              : 'border-stone-300 bg-white text-stone-600'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => addToCart(product, chosenSize, chosenColor)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 px-3.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
      </section>

      {/* MATERIALITY & PROVENANCE SPLIT */}
      <section className="border-t border-stone-300/80 bg-[#efeae0] py-16 overflow-x-clip">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <ScrollReveal
            direction="left"
            className="lg:col-span-6 grid grid-cols-2 gap-4"
          >
            {lampObject && (
              <div
                onClick={() => setSelectedProduct(lampObject)}
                className="aspect-[4/4.6] w-full rounded-xl bg-[#f6f3ec] border border-stone-300 cursor-pointer p-4 flex items-center justify-center overflow-hidden group"
              >
                <CutoutImage
                  src={lampObject.imageUrl}
                  alt={lampObject.name}
                  className="w-full h-full transition-transform duration-500 group-hover:scale-105 drop-shadow-[0_18px_24px_rgba(78,60,38,0.18)]"
                />
              </div>
            )}
            {stonewareObject && (
              <div
                onClick={() => setSelectedProduct(stonewareObject)}
                className="aspect-[4/4.6] w-full rounded-xl bg-[#f6f3ec] border border-stone-300 cursor-pointer mt-6 p-4 flex items-center justify-center overflow-hidden group"
              >
                <CutoutImage
                  src={stonewareObject.imageUrl}
                  alt={stonewareObject.name}
                  className="w-full h-full transition-transform duration-500 group-hover:scale-105 drop-shadow-[0_18px_24px_rgba(78,60,38,0.18)]"
                />
              </div>
            )}
          </ScrollReveal>

          <ScrollReveal direction="right" delay={0.08} className="lg:col-span-6 space-y-6">
            <div>
              <div className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#8a653c]">
                Material Provenance
              </div>
              <h2 className="mt-2 font-display text-3xl font-semibold text-stone-900">
                Honed Stone, Fired Clay & Undyed Fiber
              </h2>
              <p className="mt-3 text-sm sm:text-base text-stone-700 leading-relaxed">
                Every piece in Form & Fable preserves raw geological grain and natural dye honesty—engineered to patina gracefully across decades of quiet residential use.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <ScrollReveal direction="up" delay={0.1}>
                <div className="h-full rounded-lg border border-stone-300 bg-[#fbf9f5] p-4">
                  <div className="font-mono-tabular text-[11px] text-[#8a653c]">
                    ROMAN STONE
                  </div>
                  <div className="mt-1 font-display text-sm font-semibold text-stone-900">
                    Honed Travertine
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    Open-pore matte cut with smoked amber glass.
                  </p>
                </div>
              </ScrollReveal>
              <ScrollReveal direction="up" delay={0.16}>
                <div className="h-full rounded-lg border border-stone-300 bg-[#fbf9f5] p-4">
                  <div className="font-mono-tabular text-[11px] text-[#8a653c]">
                    KILN FIRED
                  </div>
                  <div className="mt-1 font-display text-sm font-semibold text-stone-900">
                    Iron-Fleck Clay
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    Wheel-thrown stoneware signed at the base.
                  </p>
                </div>
              </ScrollReveal>
              <ScrollReveal direction="up" delay={0.22}>
                <div className="h-full rounded-lg border border-stone-300 bg-[#fbf9f5] p-4">
                  <div className="font-mono-tabular text-[11px] text-[#8a653c]">
                    HERITAGE LOOM
                  </div>
                  <div className="mt-1 font-display text-sm font-semibold text-stone-900">
                    Baby Alpaca Wool
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    70% Peruvian alpaca woven without synthetic dyes.
                  </p>
                </div>
              </ScrollReveal>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </motion.div>
  );
};
