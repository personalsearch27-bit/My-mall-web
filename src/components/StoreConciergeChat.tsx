import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Loader2,
  MessageSquare,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { PRODUCTS, STORES } from '../data/catalog';
import { useMall } from '../context/MallContext';
import { Product, StoreId } from '../types/mall';
import { ProductArtwork } from './ProductArtwork';

interface ChatRecommendation {
  productId: string;
  why: string;
  isCrossStoreMatch: boolean;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendations?: ChatRecommendation[];
  followUpSuggestion?: string;
  isError?: boolean;
}

interface StoreThemeConfig {
  title: string;
  subtitle: string;
  accentHex: string;
  isLight: boolean;
  greeting: string;
  prompts: string[];
}

const STORE_THEMES: Record<StoreId | 'all', StoreThemeConfig> = {
  'thread-theory': {
    title: 'Thread Theory Stylist',
    subtitle: 'Active store + cross-store outfit matches',
    accentHex: '#d4af7a',
    isLight: false,
    greeting:
      'Looking for an editorial fit, heavyweight Dragon Hoodie layering, or compression tops? Share your vibe or occasion and I will match Thread Theory pieces with footwear from Sole District.',
    prompts: [
      'Style an evening fit around the Dragon Hoodie',
      'Gym-to-street compression shirt pairing',
      'Match luxury streetwear with Sole District sneakers',
    ],
  },
  'sole-district': {
    title: 'Sole District Specialist',
    subtitle: 'Active store + cross-store rotation matches',
    accentHex: '#ef233c',
    isLight: false,
    greeting:
      'Tell me your rotation goal—everyday runners, full-grain high-tops, or statement court pairs—and I will pick silhouettes plus matching Thread Theory layers.',
    prompts: [
      'Best lightweight runner for all-day walking',
      'Compare Onyx High-Tops vs Low Court leather',
      'Build a full streetwear look with red runners',
    ],
  },
  'form-fable': {
    title: 'Form & Fable Curator',
    subtitle: 'Active store + calm space pairings',
    accentHex: '#b48a5a',
    isLight: true,
    greeting:
      'Share the room, mood, or gift budget you are curating for—warm travertine lighting, stoneware vessels, or architectural desk objects.',
    prompts: [
      'Warm ambient lamp for a minimalist bedroom',
      'Housewarming stone & scent pairing under $250',
      'Calm objects that elevate a Level Up gaming desk',
    ],
  },
  'level-up': {
    title: 'Level Up Gear Advisor',
    subtitle: 'Active store + desk setup matches',
    accentHex: '#8b5cf6',
    isLight: false,
    greeting:
      'Need 8000Hz Hall-effect speed, ultra-light magnesium mice, or a 4K 240Hz OLED battlestation? Tell me what you play and I will build your loadout.',
    prompts: [
      'Competitive FPS mouse and keyboard combo',
      'Complete 4K 240Hz OLED desk battlestation',
      'Pair stealth desk gear with warm Form & Fable lighting',
    ],
  },
  all: {
    title: 'MALLVERSE Concierge',
    subtitle: 'All 4 flagship stores curated live',
    accentHex: '#d4af7a',
    isLight: false,
    greeting:
      'Tell me what you are shopping for—apparel, sneakers, interior objects, or pro gaming gear—and I will curate across all four MALLVERSE stores.',
    prompts: [
      'Head-to-toe dark streetwear & sneaker outfit',
      'Minimalist desk lighting + pro keyboard setup',
      'Gift ideas across fashion and home under $200',
    ],
  },
};

export const StoreConciergeChat: React.FC = () => {
  const location = useLocation();
  const { addToCart, setSelectedProduct, enterStore } = useMall();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  const activeScope: StoreId | 'all' | null = useMemo(() => {
    const match = location.pathname.match(/^\/store\/([a-z-]+)$/);
    if (match && match[1] in STORES) {
      return match[1] as StoreId;
    }
    if (location.pathname === '/shop') {
      return 'all';
    }
    return null;
  }, [location.pathname]);

  const theme = activeScope ? STORE_THEMES[activeScope] : STORE_THEMES.all;

  const [messagesByScope, setMessagesByScope] = useState<
    Record<string, ChatMessage[]>
  >({});

  const scopeKey = activeScope || 'hidden';
  const messages = useMemo(() => {
    if (!activeScope) return [];
    const existing = messagesByScope[scopeKey];
    if (existing && existing.length > 0) return existing;
    return [
      {
        id: `welcome-${scopeKey}`,
        role: 'assistant',
        text: theme.greeting,
      } satisfies ChatMessage,
    ];
  }, [activeScope, messagesByScope, scopeKey, theme.greeting]);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, isSending]);

  if (!activeScope) {
    return null;
  }

  const productById = new Map<string, Product>(PRODUCTS.map((p) => [p.id, p]));

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const currentHistory = messages
      .filter((m) => !m.id.startsWith('welcome-') && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessagesByScope((prev) => ({
      ...prev,
      [scopeKey]: [...messages, userMsg],
    }));
    setInput('');
    setIsSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          activeStoreId: activeScope,
          history: currentHistory,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          data?.error || `Concierge request failed (${res.status}).`
        );
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        recommendations: Array.isArray(data.recommendations)
          ? data.recommendations
          : [],
        followUpSuggestion: data.followUpSuggestion,
      };

      setMessagesByScope((prev) => ({
        ...prev,
        [scopeKey]: [...(prev[scopeKey] || messages), assistantMsg],
      }));
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not reach the store assistant.';
      const errMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        text: msg,
        isError: true,
      };
      setMessagesByScope((prev) => ({
        ...prev,
        [scopeKey]: [...(prev[scopeKey] || messages), errMsg],
      }));
    } finally {
      setIsSending(false);
    }
  };

  const handleReset = () => {
    setMessagesByScope((prev) => ({
      ...prev,
      [scopeKey]: [
        {
          id: `welcome-${scopeKey}-${Date.now()}`,
          role: 'assistant',
          text: theme.greeting,
        },
      ],
    }));
  };

  const isLight = theme.isLight;

  return (
    <div className="fixed bottom-5 right-5 z-40">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className={`mb-3 w-[calc(100vw-2.5rem)] sm:w-[410px] h-[540px] max-h-[78vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
              isLight
                ? 'bg-[#faf8f4] border-[#dcd4c6] text-[#1c1917]'
                : 'bg-[#0e0e13]/98 border-white/15 text-[#f5f2eb]'
            }`}
          >
            {/* Header */}
            <div
              className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 shrink-0 ${
                isLight
                  ? 'border-[#e6dfd3] bg-[#f4efe7]'
                  : 'border-white/10 bg-black/30'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${theme.accentHex}22`,
                    color: theme.accentHex,
                  }}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-xs font-semibold tracking-wider uppercase truncate">
                    {theme.title}
                  </div>
                  <div
                    className={`text-[11px] truncate ${
                      isLight ? 'text-stone-500' : 'text-zinc-400'
                    }`}
                  >
                    {theme.subtitle}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  title="New conversation"
                  aria-label="Reset chat"
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    isLight
                      ? 'text-stone-500 hover:bg-stone-200/70 hover:text-stone-900'
                      : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close assistant"
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                    isLight
                      ? 'text-stone-500 hover:bg-stone-200/70 hover:text-stone-900'
                      : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Conversation Feed */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        isUser
                          ? 'text-[#0b0b0e] font-medium'
                          : msg.isError
                          ? 'border border-red-500/35 bg-red-500/10 text-red-200'
                          : isLight
                          ? 'bg-white border border-[#e5dfd4] text-stone-800 shadow-sm'
                          : 'bg-white/[0.06] border border-white/10 text-zinc-200'
                      }`}
                      style={
                        isUser
                          ? { backgroundColor: theme.accentHex, color: isLight ? '#ffffff' : '#0b0b0e' }
                          : undefined
                      }
                    >
                      {msg.text}
                    </div>

                    {/* Product Recommendation Cards */}
                    {msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="mt-2.5 w-full space-y-2">
                        {msg.recommendations.map((rec) => {
                          const product = productById.get(rec.productId);
                          if (!product) return null;
                          const store = STORES[product.storeId];
                          return (
                            <div
                              key={rec.productId}
                              className={`rounded-xl border p-2.5 flex gap-3 items-start transition-colors ${
                                isLight
                                  ? 'bg-white border-[#e5dfd4] hover:border-[#b48a5a]/60'
                                  : 'bg-white/[0.04] border-white/10 hover:border-white/25'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedProduct(product)}
                                className={`w-16 h-16 rounded-lg overflow-hidden shrink-0 border cursor-pointer ${
                                  isLight ? 'border-stone-200' : 'border-white/10'
                                }`}
                              >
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
                              </button>

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className="text-[10px] font-semibold tracking-wider uppercase truncate"
                                    style={{
                                      color: rec.isCrossStoreMatch
                                        ? store.accentHex
                                        : theme.accentHex,
                                    }}
                                  >
                                    {store.name}
                                    {rec.isCrossStoreMatch ? ' · Match' : ''}
                                  </span>
                                  <span className="font-mono-tabular text-xs font-semibold shrink-0">
                                    ${product.price}
                                  </span>
                                </div>

                                <div className="text-xs font-semibold truncate mt-0.5">
                                  {product.name}
                                </div>

                                {rec.why && (
                                  <p
                                    className={`text-[11px] leading-snug mt-1 line-clamp-2 ${
                                      isLight
                                        ? 'text-stone-600'
                                        : 'text-zinc-400'
                                    }`}
                                  >
                                    {rec.why}
                                  </p>
                                )}

                                <div className="mt-2 flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedProduct(product)}
                                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold border transition-colors cursor-pointer ${
                                      isLight
                                        ? 'border-stone-300 text-stone-700 hover:bg-stone-100'
                                        : 'border-white/15 text-zinc-200 hover:bg-white/10'
                                    }`}
                                  >
                                    <span>Inspect</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      addToCart(
                                        product,
                                        product.sizes[0] || 'OS',
                                        product.colorways[0] || 'Default',
                                        1
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer"
                                    style={{
                                      backgroundColor: theme.accentHex,
                                      color: isLight ? '#ffffff' : '#0b0b0e',
                                    }}
                                  >
                                    <Plus className="w-2.5 h-2.5" />
                                    <span>Add to Bag</span>
                                  </button>

                                  {rec.isCrossStoreMatch &&
                                    product.storeId !== activeScope && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          enterStore(product.storeId)
                                        }
                                        className={`ml-auto inline-flex items-center gap-0.5 text-[10px] font-medium hover:underline cursor-pointer ${
                                          isLight
                                            ? 'text-stone-500'
                                            : 'text-zinc-400'
                                        }`}
                                      >
                                        <span>Visit</span>
                                        <ArrowUpRight className="w-2.5 h-2.5" />
                                      </button>
                                    )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Follow-up prompt */}
                    {msg.followUpSuggestion && (
                      <button
                        type="button"
                        onClick={() => sendMessage(msg.followUpSuggestion!)}
                        disabled={isSending}
                        className={`mt-2 text-left rounded-lg border px-2.5 py-1.5 text-[11px] transition-colors cursor-pointer ${
                          isLight
                            ? 'border-[#dcd4c6] bg-white text-stone-700 hover:bg-stone-100'
                            : 'border-white/12 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
                        }`}
                      >
                        Try: &ldquo;{msg.followUpSuggestion}&rdquo;
                      </button>
                    )}
                  </div>
                );
              })}

              {/* Starter Quick Prompts */}
              {messages.length === 1 && !isSending && (
                <div className="space-y-1.5 pt-1">
                  <div
                    className={`text-[10px] font-semibold tracking-[0.14em] uppercase ${
                      isLight ? 'text-stone-500' : 'text-zinc-500'
                    }`}
                  >
                    Suggested Needs
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {theme.prompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendMessage(prompt)}
                        className={`text-left rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${
                          isLight
                            ? 'border-[#e5dfd4] bg-white text-stone-700 hover:border-[#b48a5a]'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:bg-white/[0.06]'
                        }`}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isSending && (
                <div
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
                    isLight
                      ? 'bg-white border-[#e5dfd4] text-stone-600'
                      : 'bg-white/[0.05] border-white/10 text-zinc-300'
                  }`}
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Curating recommendations...</span>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className={`p-3 border-t flex items-center gap-2 shrink-0 ${
                isLight
                  ? 'border-[#e6dfd3] bg-[#f4efe7]'
                  : 'border-white/10 bg-black/30'
              }`}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Describe your style, budget, or setup..."
                className={`flex-1 rounded-lg border px-3 py-2 text-xs focus:outline-none ${
                  isLight
                    ? 'bg-white border-[#dcd4c6] text-stone-900 placeholder:text-stone-400 focus:border-[#b48a5a]'
                    : 'bg-zinc-900 border-white/15 text-white placeholder:text-zinc-500 focus:border-white/40'
                }`}
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                aria-label="Send message"
                className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-opacity disabled:opacity-45 cursor-pointer"
                style={{
                  backgroundColor: theme.accentHex,
                  color: isLight ? '#ffffff' : '#0b0b0e',
                }}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Store Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={`ml-auto inline-flex items-center gap-2.5 rounded-full border px-4 py-3 text-xs font-semibold shadow-2xl transition-transform hover:scale-[1.02] cursor-pointer ${
          isLight
            ? 'bg-[#faf8f4] border-[#d6ccbc] text-[#1c1917]'
            : 'bg-[#121218]/95 border-white/15 text-[#f5f2eb]'
        }`}
      >
        <span
          className="w-6 h-6 rounded-full flex items-center justify-center"
          style={{
            backgroundColor: theme.accentHex,
            color: isLight ? '#ffffff' : '#0b0b0e',
          }}
        >
          {isOpen ? (
            <X className="w-3.5 h-3.5" />
          ) : (
            <MessageSquare className="w-3.5 h-3.5" />
          )}
        </span>
        <span>{isOpen ? 'Close Concierge' : theme.title}</span>
      </button>
    </div>
  );
};
