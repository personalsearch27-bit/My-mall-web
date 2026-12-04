import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { PRODUCTS, STORES } from './src/data/catalog';
import { StoreId } from './src/types/mall';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const VALID_PRODUCT_IDS = new Set(PRODUCTS.map((p) => p.id));

const CATALOG_BRIEF = PRODUCTS.map((p) => ({
  id: p.id,
  storeId: p.storeId,
  storeName: STORES[p.storeId].name,
  name: p.name,
  category: p.category,
  price: p.price,
  colorways: p.colorways,
  sizes: p.sizes,
  description: p.description,
  details: p.details.join('; '),
  releaseNote: p.releaseNote || '',
}));

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface ConciergePayload {
  reply: string;
  recommendations: Array<{
    productId: string;
    why: string;
    isCrossStoreMatch: boolean;
  }>;
  followUpSuggestion?: string;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const rawMessage =
        typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      if (!rawMessage) {
        res.status(400).json({ error: 'Please enter a message for the stylist.' });
        return;
      }

      const message = rawMessage.slice(0, 1000);
      const rawStoreId = req.body?.activeStoreId;
      const activeStoreId: StoreId | 'all' =
        rawStoreId && typeof rawStoreId === 'string' && rawStoreId in STORES
          ? (rawStoreId as StoreId)
          : 'all';

      const rawHistory = Array.isArray(req.body?.history)
        ? (req.body.history as unknown[])
        : [];
      const history: ChatHistoryTurn[] = rawHistory
        .slice(-8)
        .filter(
          (item): item is ChatHistoryTurn =>
            Boolean(item) &&
            typeof item === 'object' &&
            ((item as ChatHistoryTurn).role === 'user' ||
              (item as ChatHistoryTurn).role === 'assistant') &&
            typeof (item as ChatHistoryTurn).text === 'string'
        )
        .map((turn) => ({
          role: turn.role,
          text: turn.text.slice(0, 600),
        }));

      const activeStoreContext =
        activeStoreId === 'all'
          ? 'The shopper is currently browsing the unified MALLVERSE Shop directory across all four flagship stores.'
          : `The shopper is currently inside ${STORES[activeStoreId].name} (${STORES[activeStoreId].tagline} — ${STORES[activeStoreId].shortDescription}).`;

      const systemInstruction = `You are the MALLVERSE Storefront Shopping Concierge.
${activeStoreContext}

You have access to the complete real MALLVERSE product catalog across four flagship brands:
- thread-theory (THREAD THEORY — Luxury streetwear, hoodies, compression shirts, outerwear, tees)
- sole-district (SOLE DISTRICT — Sculptural runners, pebbled calfskin high-tops, court sneakers, slip-ons)
- form-fable (FORM & FABLE — Architectural lighting, stoneware ceramics, minimalist living objects)
- level-up (LEVEL UP — Hall-effect keyboards, magnesium esports mice, headsets, 4K OLED monitors & consoles)

CRITICAL RULES:
1. Recommend 2 to 4 real products from the catalog JSON below using ONLY exact existing product "id" values. Never invent products, SKUs, or prices.
2. When the shopper is inside a specific store (activeStoreId != "all"), prioritize 1 to 3 matching items from that active store first (isCrossStoreMatch: false), and include 1 to 2 cohesive cross-store outfit or setup pairings from the other stores when helpful (isCrossStoreMatch: true). For example: pair Thread Theory Dragon Hoodie or Sculpted Seam Compression Shirt with Sole District sneakers, or pair Level Up peripherals with Form & Fable desk lighting/objects.
3. Keep "reply" concise (2 to 4 plain conversational sentences, no markdown bullets or asterisks), warm, specific, and tailored to the user's stated budget, colorway, occasion, or setup need.
4. For each item in "recommendations", write a crisp 1-sentence "why" explaining the fit, fabric/spec advantage, or how it pairs across stores.
5. Provide one short clickable "followUpSuggestion" question/prompt the shopper might tap next.

CATALOG JSON:
${JSON.stringify(CATALOG_BRIEF)}`;

      const conversationContents = [
        ...history.map((h) => ({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: h.text }],
        })),
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ];

      const ai = getAiClient();

      const callModel = () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: conversationContents,
          config: {
            systemInstruction,
            temperature: 0.45,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: { type: Type.STRING },
                recommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      productId: { type: Type.STRING },
                      why: { type: Type.STRING },
                      isCrossStoreMatch: { type: Type.BOOLEAN },
                    },
                    required: ['productId', 'why', 'isCrossStoreMatch'],
                  },
                },
                followUpSuggestion: { type: Type.STRING },
              },
              required: ['reply', 'recommendations'],
            },
          },
        });

      let response;
      try {
        response = await callModel();
      } catch (firstErr: unknown) {
        const msg = firstErr instanceof Error ? firstErr.message : '';
        if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
          await new Promise((r) => setTimeout(r, 800));
          response = await callModel();
        } else {
          throw firstErr;
        }
      }

      const rawText = response.text;
      if (!rawText) {
        res.status(502).json({ error: 'The assistant returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as ConciergePayload;
      const seen = new Set<string>();
      const verifiedRecommendations = (parsed.recommendations || [])
        .filter((rec) => {
          if (!rec || typeof rec.productId !== 'string') return false;
          if (!VALID_PRODUCT_IDS.has(rec.productId)) return false;
          if (seen.has(rec.productId)) return false;
          seen.add(rec.productId);
          return true;
        })
        .slice(0, 4)
        .map((rec) => {
          const prod = PRODUCTS.find((p) => p.id === rec.productId)!;
          return {
            productId: rec.productId,
            why: typeof rec.why === 'string' ? rec.why.trim() : '',
            isCrossStoreMatch:
              activeStoreId !== 'all'
                ? prod.storeId !== activeStoreId
                : Boolean(rec.isCrossStoreMatch),
          };
        });

      res.json({
        reply:
          typeof parsed.reply === 'string' && parsed.reply.trim()
            ? parsed.reply.trim()
            : 'Here are curated pieces selected for your request.',
        recommendations: verifiedRecommendations,
        followUpSuggestion:
          typeof parsed.followUpSuggestion === 'string'
            ? parsed.followUpSuggestion.trim()
            : undefined,
      });
    } catch (err: unknown) {
      let status = 500;
      let message = 'Unable to reach the shopping assistant right now.';
      if (err instanceof Error && err.message) {
        try {
          const parsedErr = JSON.parse(err.message) as {
            error?: { code?: number; message?: string };
          };
          if (parsedErr?.error?.message) {
            message = parsedErr.error.message;
          }
          if (typeof parsedErr?.error?.code === 'number') {
            status = parsedErr.error.code;
          }
        } catch {
          message = err.message;
        }
      }
      console.error('/api/chat error:', err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MALLVERSE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MALLVERSE server:', err);
  process.exit(1);
});
