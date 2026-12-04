import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  Search,
  ShoppingBag,
  User,
} from 'lucide-react';
import { PRODUCTS, STORE_SHOWCASE_SLIDES, STORES } from '../data/catalog';
import { useMall } from '../context/MallContext';
import { HeroSlide, Product, StoreId } from '../types/mall';
import { CutoutImage } from './CutoutImage';

export interface StoreShowcaseTheme {
  canvasBg: string;
  subBarBg: string;
  subBarBorder: string;
  isLight?: boolean;
  accentHex: string;
  secondaryAccentHex?: string;
  contourStroke: string;
  radialBackdrop: string;
  primaryCtaClass: string;
  secondaryCtaClass: string;
}

interface StoreShowcaseHeroProps {
  storeId: StoreId;
  theme: StoreShowcaseTheme;
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
  onScrollToCatalog: () => void;
}

export const StoreShowcaseHero: React.FC<StoreShowcaseHeroProps> = ({
  storeId,
  theme,
  activeCategory,
  onSelectCategory,
  onScrollToCatalog,
}) => {
  const {
    returnToMall,
    addToCart,
    setIsCartOpen,
    setIsSearchOpen,
    setIsProfileOpen,
    setSelectedProduct,
    cartCount,
  } = useMall();

  const store = STORES[storeId];
  const slides: HeroSlide[] = STORE_SHOWCASE_SLIDES[storeId] ?? [];

  const [slideIndex, setSlideIndex] = useState(0);
  const [colorIndex, setColorIndex] = useState(0);

  const activeSlide = slides[slideIndex] ?? slides[0];

  const activeProduct: Product | undefined = useMemo(
    () =>
      PRODUCTS.find((p) => p.id === activeSlide?.productId) ??
      PRODUCTS.find((p) => p.storeId === storeId),
    [activeSlide?.productId, storeId]
  );

  const colorVariants = activeSlide?.colorVariants ?? [];
  const activeColor = colorVariants[colorIndex] ?? colorVariants[0];
  const defaultSize =
    activeProduct?.sizes[1] ?? activeProduct?.sizes[0] ?? 'One Size';

  const handleSlideChange = (idx: number) => {
    setSlideIndex(idx);
    setColorIndex(0);
  };

  const handleNavCategory = (cat: string) => {
    onSelectCategory(cat);
    onScrollToCatalog();
  };

  if (!activeSlide || !activeProduct) return null;

  const isLight = Boolean(theme.isLight);
  const activeGlowHex =
    activeColor?.backdropGlowHex ??
    activeSlide.backdropGlowHex ??
    theme.accentHex;

  return (
    <div
      className="relative overflow-hidden transition-colors duration-700"
      style={{ backgroundColor: theme.canvasBg }}
    >
      {/* In-Store Editorial Top Bar (Category links + right icons) */}
      <div
        className={`relative z-20 border-b ${theme.subBarBorder}`}
        style={{ backgroundColor: theme.subBarBg }}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={returnToMall}
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isLight
                  ? 'text-stone-700 hover:text-stone-950'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <ArrowLeft
                className="w-3.5 h-3.5"
                style={{ color: theme.accentHex }}
              />
              <span className="hidden sm:inline">Return to MALLVERSE</span>
              <span className="sm:hidden">Atrium</span>
            </button>

            <span
              className={`hidden lg:inline-block h-4 w-px ${
                isLight ? 'bg-stone-300' : 'bg-white/15'
              }`}
            />

            <span
              className={`hidden lg:inline font-display text-xs font-semibold tracking-[0.22em] uppercase whitespace-nowrap ${
                isLight ? 'text-stone-900' : 'text-[#f5f2eb]'
              }`}
            >
              {store.name}
            </span>
          </div>

          {/* Center Horizontal Category Navigation */}
          <nav className="flex items-center gap-4 sm:gap-7 overflow-x-auto no-scrollbar">
            {store.categories.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleNavCategory(cat)}
                  className={`relative py-2 text-[11px] font-semibold tracking-[0.2em] uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? isLight
                        ? 'text-stone-950'
                        : 'text-white'
                      : isLight
                      ? 'text-stone-500 hover:text-stone-900'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat}
                  {isActive && (
                    <span
                      className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                      style={{ backgroundColor: theme.accentHex }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Quick Icons (Search · Bag · Profile) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search store products"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                isLight
                  ? 'text-stone-700 hover:bg-stone-200/70'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Open shopping bag"
              className={`relative inline-flex items-center gap-1.5 p-1.5 rounded-md transition-colors cursor-pointer ${
                isLight
                  ? 'text-stone-900 hover:bg-stone-200/70'
                  : 'text-white hover:bg-white/10'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span
                className="font-mono-tabular text-[11px] font-bold px-1.5 py-0.5 rounded"
                style={{
                  backgroundColor: theme.accentHex,
                  color: isLight ? '#ffffff' : '#09090b',
                }}
              >
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              aria-label="Open customer profile"
              className={`hidden sm:inline-flex p-1.5 rounded-md transition-colors cursor-pointer ${
                isLight
                  ? 'text-stone-700 hover:bg-stone-200/70'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <User className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* FULL-SCREEN CENTERPIECE FLOATING CUTOUT SHOWCASE */}
      <section className="relative min-h-[calc(100dvh-7.25rem)] flex flex-col justify-between max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-9">
        {/* Dynamic Studio Atmosphere Wash — subtly shifts tint on every slide & colorway change */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-24 -inset-y-10 transition-all duration-700 ease-out"
          style={{
            background: isLight
              ? `radial-gradient(ellipse 68% 58% at 50% 48%, ${activeGlowHex}28 0%, ${activeGlowHex}10 42%, transparent 76%)`
              : `radial-gradient(ellipse 68% 58% at 50% 48%, ${activeGlowHex}30 0%, ${activeGlowHex}12 40%, rgba(0,0,0,0) 76%)`,
          }}
        />

        {/* Oversized Low-Opacity Transparent Product Overlay (changes & animates with active item) */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`bg-watermark-${activeSlide.id}-${activeColor?.name ?? 'base'}`}
              initial={{ opacity: 0, scale: 1.62 }}
              animate={{ opacity: isLight ? 0.095 : 0.105, scale: 1.44 }}
              exit={{ opacity: 0, scale: 1.28 }}
              transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
              className={`w-[460px] sm:w-[680px] lg:w-[860px] aspect-[4/3] flex items-center justify-center ${
                activeSlide.cutoutTiltClass ?? ''
              }`}
              style={{
                maskImage:
                  'radial-gradient(ellipse 78% 78% at 50% 50%, black 45%, transparent 96%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 78% 78% at 50% 50%, black 45%, transparent 96%)',
              }}
            >
              <CutoutImage
                src={activeSlide.cutoutImageUrl}
                alt=""
                filterCss={activeColor?.filterCss ?? 'none'}
                className="w-full h-full"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Organic Contour Line Graphics Behind Showcase */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 760"
          fill="none"
          className="pointer-events-none absolute inset-0 z-[2] w-full h-full opacity-45"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M-60 240 C 260 60, 440 420, 740 240 C 1020 75, 1220 260, 1510 120"
            stroke={activeGlowHex}
            strokeWidth="1.2"
            style={{ transition: 'stroke 650ms ease' }}
          />
          <path
            d="M-80 610 C 190 480, 420 680, 760 540 C 1090 405, 1260 620, 1520 510"
            stroke={activeGlowHex}
            strokeOpacity="0.65"
            strokeWidth="1"
            style={{ transition: 'stroke 650ms ease' }}
          />
          <path
            d="M920 -40 C 980 180, 1220 260, 1480 390"
            stroke={theme.contourStroke}
            strokeOpacity="0.5"
            strokeWidth="1"
          />
        </svg>

        {/* Top Bar: Quiet Floor Marker + Direct Drop Switcher Tabs */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 text-[11px] font-medium tracking-[0.2em] uppercase">
          <span className={isLight ? 'text-stone-500' : 'text-zinc-400'}>
            {store.floorLabel}
          </span>

          {slides.length > 1 && (
            <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
              {slides.map((s, idx) => {
                const isSelected = idx === slideIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSlideChange(idx)}
                    className={`relative pb-1 transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? isLight
                          ? 'text-stone-950 font-bold'
                          : 'text-white font-bold'
                        : isLight
                        ? 'text-stone-500 hover:text-stone-800'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span className="font-mono-tabular mr-1.5 opacity-60">
                      0{idx + 1}
                    </span>
                    {s.leftWord} {s.rightWord}
                    {isSelected && (
                      <motion.span
                        layoutId={`slide-underline-${storeId}`}
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                        style={{ backgroundColor: activeGlowHex }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <span
            className="hidden md:inline font-mono-tabular transition-colors duration-500"
            style={{ color: activeGlowHex }}
          >
            {activeSlide.editionLabel}
          </span>
        </div>

        {/* CENTER STAGE: Split Giant Typography + Floating Transparent Cutout */}
        <div className="relative z-10 my-auto py-6 sm:py-10 flex items-center justify-center">
          {/* Split Display Words Layer */}
          <div className="relative w-full grid grid-cols-1 md:grid-cols-12 items-center gap-4 pointer-events-none select-none">
            {/* Left Word + Sub-label */}
            <div className="md:col-span-5 text-center md:text-left md:pr-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`left-${activeSlide.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28 }}
                >
                  <div
                    className="font-display text-5xl sm:text-7xl lg:text-[5.5rem] xl:text-[6.5rem] font-extrabold italic tracking-tight leading-[0.94] transition-colors duration-500"
                    style={{ color: theme.accentHex }}
                  >
                    {activeSlide.leftWord}
                  </div>
                  <div
                    className={`mt-2 sm:mt-3 text-[11px] sm:text-xs font-medium tracking-[0.34em] uppercase ${
                      isLight ? 'text-stone-600' : 'text-zinc-300'
                    }`}
                  >
                    {activeSlide.subLabel}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Center Spacer */}
            <div className="hidden md:block md:col-span-2" />

            {/* Right Word + Edition Label */}
            <div className="md:col-span-5 text-center md:text-right md:pl-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`right-${activeSlide.id}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.28 }}
                >
                  <div
                    className="text-[11px] sm:text-xs font-semibold tracking-[0.26em] uppercase mb-1 transition-colors duration-500"
                    style={{
                      color: activeGlowHex,
                    }}
                  >
                    {activeSlide.editionLabel}
                  </div>
                  <div
                    className={`font-display text-5xl sm:text-7xl lg:text-[5.5rem] xl:text-[6.5rem] font-extrabold italic tracking-tight leading-[0.94] ${
                      isLight ? 'text-stone-900' : 'text-[#f5f2eb]'
                    }`}
                  >
                    {activeSlide.rightWord}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Center Ambient Spotlight Behind Selected Cutout */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center z-[5]"
          >
            <div
              className="w-[320px] sm:w-[460px] lg:w-[540px] h-[250px] sm:h-[340px] rounded-full transition-all duration-700"
              style={{
                background: isLight
                  ? `radial-gradient(ellipse at center, ${activeGlowHex}22 0%, rgba(246,243,236,0.65) 45%, transparent 74%)`
                  : `radial-gradient(ellipse at center, ${activeGlowHex}36 0%, ${activeGlowHex}10 44%, transparent 74%)`,
              }}
            />
          </div>

          {/* Floating Background-Removed Studio Product Cutout with Zoom-Out / Zoom-In Switch */}
          <div className="relative md:absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
            <AnimatePresence mode="wait">
              <motion.button
                key={`${activeSlide.id}-${activeColor?.name ?? 'base'}`}
                type="button"
                onClick={() => setSelectedProduct(activeProduct)}
                initial={{ opacity: 0, scale: 0.7, y: 14 }}
                animate={{ opacity: 1, scale: 1.08, y: 0 }}
                exit={{ opacity: 0, scale: 0.6, y: -10 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                title={`Inspect ${activeProduct.name}`}
                className={`pointer-events-auto group relative w-[300px] sm:w-[430px] lg:w-[520px] aspect-[4/3] flex items-center justify-center cursor-pointer focus:outline-none ${
                  activeSlide.cutoutTiltClass ?? ''
                }`}
              >
                <CutoutImage
                  src={activeSlide.cutoutImageUrl}
                  alt={`${activeProduct.name} — ${activeColor?.name ?? ''}`}
                  filterCss={activeColor?.filterCss ?? 'none'}
                  className={`w-full h-full transition-transform duration-500 group-hover:scale-[1.05] ${
                    isLight
                      ? 'drop-shadow-[0_24px_34px_rgba(72,56,38,0.22)]'
                      : 'drop-shadow-[0_28px_46px_rgba(0,0,0,0.65)]'
                  }`}
                />
              </motion.button>
            </AnimatePresence>
          </div>

          {/* Right-Edge Vertical Slide Indicator Dots */}
          {slides.length > 1 && (
            <div className="hidden sm:flex flex-col items-center gap-2.5 absolute right-0 top-1/2 -translate-y-1/2 z-20">
              {slides.map((s, idx) => {
                const active = idx === slideIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Show ${s.leftWord} ${s.rightWord}`}
                    onClick={() => handleSlideChange(idx)}
                    className="p-1 cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`block rounded-full transition-all duration-300 ${
                        active
                          ? 'w-2.5 h-7'
                          : isLight
                          ? 'w-2 h-2 bg-stone-400 hover:bg-stone-700'
                          : 'w-2 h-2 bg-white/30 hover:bg-white/75'
                      }`}
                      style={
                        active ? { backgroundColor: activeGlowHex } : undefined
                      }
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Mobile Slide Dots */}
        {slides.length > 1 && (
          <div className="flex sm:hidden items-center justify-center gap-2 pb-4 z-10">
            {slides.map((s, idx) => {
              const active = idx === slideIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Show ${s.leftWord} ${s.rightWord}`}
                  onClick={() => handleSlideChange(idx)}
                  className="p-1 cursor-pointer"
                >
                  <span
                    className={`block rounded-full transition-all duration-300 ${
                      active
                        ? 'w-7 h-2.5'
                        : isLight
                        ? 'w-2 h-2 bg-stone-400'
                        : 'w-2 h-2 bg-white/30'
                    }`}
                    style={
                      active ? { backgroundColor: activeGlowHex } : undefined
                    }
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* BOTTOM 3-COLUMN SHOWCASE BAR: Enlarged Active Thumbnail · Price & Dual CTAs · Inspiration */}
        <div
          className={`relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pt-4 border-t ${
            isLight ? 'border-stone-300/80' : 'border-white/10'
          }`}
        >
          {/* Bottom-Left: Miniature Colorway Cutout Thumbnails (Selected Enlarged) */}
          <div className="lg:col-span-4 space-y-2.5">
            <div
              className={`text-[11px] font-semibold tracking-[0.2em] uppercase ${
                isLight ? 'text-stone-700' : 'text-zinc-200'
              }`}
            >
              {isLight ? 'Choose Finish :' : 'Choose Color :'}
            </div>

            <div className="flex items-center gap-3.5 pt-1">
              {colorVariants.map((variant, idx) => {
                const isSelected = idx === colorIndex;
                return (
                  <button
                    key={variant.name}
                    type="button"
                    onClick={() => setColorIndex(idx)}
                    title={variant.name}
                    className={`group relative w-16 h-12 sm:w-20 sm:h-14 rounded-lg border transition-all duration-300 cursor-pointer overflow-hidden flex items-center justify-center ${
                      isSelected
                        ? isLight
                          ? 'border-stone-900 bg-white shadow-lg scale-115 z-10'
                          : 'border-white/85 bg-white/[0.08] shadow-xl scale-115 z-10'
                        : isLight
                        ? 'border-stone-300 bg-white/55 opacity-65 scale-90 hover:scale-100 hover:opacity-100'
                        : 'border-white/10 bg-white/[0.02] opacity-60 scale-90 hover:scale-100 hover:opacity-100'
                    }`}
                  >
                    <CutoutImage
                      src={activeSlide.cutoutImageUrl}
                      alt={variant.name}
                      filterCss={variant.filterCss}
                      className="w-full h-full p-1"
                    />
                    {isSelected && (
                      <span
                        className="absolute inset-x-2 bottom-0.5 h-[2px] rounded-full transition-colors duration-300"
                        style={{
                          backgroundColor:
                            variant.backdropGlowHex ?? theme.accentHex,
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <div
              className={`text-xs ${
                isLight ? 'text-stone-600' : 'text-zinc-400'
              }`}
            >
              {activeColor?.name}
            </div>
          </div>

          {/* Bottom-Center: Accent Price + Product Title + ADD TO CART & BUY NOW */}
          <div className="lg:col-span-4 flex flex-col lg:items-center gap-3.5">
            <div className="flex flex-wrap items-center lg:justify-center gap-3">
              <span
                className="font-mono-tabular text-3xl sm:text-4xl font-bold tracking-tight transition-colors duration-500"
                style={{ color: theme.accentHex }}
              >
                ${activeProduct.price}
              </span>
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold tracking-[0.14em] uppercase transition-colors duration-500"
                    style={{
                      backgroundColor: activeGlowHex,
                      color: isLight ? '#ffffff' : '#09090b',
                    }}
                  >
                    {activeSlide.badgeText}
                  </span>
                  <span
                    className={`text-[11px] font-mono-tabular ${
                      isLight ? 'text-stone-500' : 'text-zinc-400'
                    }`}
                  >
                    {defaultSize}
                  </span>
                </div>
                <div
                  className={`mt-0.5 font-display text-sm sm:text-base font-semibold tracking-wide uppercase ${
                    isLight ? 'text-stone-900' : 'text-[#f5f2eb]'
                  }`}
                >
                  {activeProduct.name}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() =>
                  addToCart(
                    activeProduct,
                    defaultSize,
                    activeColor?.name ?? activeProduct.colorways[0]
                  )
                }
                className={`flex-1 sm:flex-initial px-6 py-3 text-xs font-bold tracking-[0.16em] uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer ${theme.primaryCtaClass}`}
              >
                Add to Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  addToCart(
                    activeProduct,
                    defaultSize,
                    activeColor?.name ?? activeProduct.colorways[0]
                  );
                  setIsCartOpen(true);
                }}
                className={`flex-1 sm:flex-initial px-6 py-3 text-xs font-bold tracking-[0.16em] uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer ${theme.secondaryCtaClass}`}
              >
                Buy Now
              </button>
            </div>
          </div>

          {/* Bottom-Right: Inspiration Story + Scroll to Full Catalog */}
          <div className="lg:col-span-4 space-y-2.5 lg:text-right">
            <div
              className={`text-[11px] font-bold tracking-[0.22em] uppercase ${
                isLight ? 'text-stone-900' : 'text-white'
              }`}
            >
              Inspiration
            </div>
            <p
              className={`text-xs sm:text-[13px] leading-relaxed lg:ml-auto max-w-sm ${
                isLight ? 'text-stone-600' : 'text-zinc-400'
              }`}
            >
              {activeSlide.inspirationCopy}
            </p>
            <button
              type="button"
              onClick={onScrollToCatalog}
              className={`inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer ${
                isLight
                  ? 'text-stone-800 hover:text-[#8a653c]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              Browse Full Collection
              <ArrowDown
                className="w-3.5 h-3.5"
                style={{ color: theme.accentHex }}
              />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
