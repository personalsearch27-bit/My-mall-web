import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User } from 'firebase/auth';
import { FIRST_PAUSE_TIME, PRODUCTS, STORES } from '../data/catalog';
import {
  initGoogleAuth,
  ORDER_RECIPIENT_EMAIL,
  signInWithGoogleForGmail,
  signOutGoogle,
} from '../lib/gmailClient';
import {
  CartItem,
  EmailDispatchStatus,
  MallState,
  OrderRecord,
  PaymentMethod,
  Product,
  ShippingTier,
  StoreId,
  TrackingMilestone,
  TrackingStage,
} from '../types/mall';

export type AtriumMode = 'video' | '3d';

export interface CheckoutOrderInput {
  shippingName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCityPostal: string;
  shippingTier: ShippingTier;
  paymentMethod: PaymentMethod;
  paymentSummary: string;
  promoCode?: string;
  discountAmount: number;
  shippingFee: number;
  deliveryNotes?: string;
}

const TRACKING_STAGE_FLOW: Array<{
  stage: TrackingStage;
  label: string;
  note: string;
}> = [
  {
    stage: 'placed',
    label: 'Order Placed',
    note: 'Order verified and queued across MALLVERSE flagship fulfillment.',
  },
  {
    stage: 'processing',
    label: 'Atelier Packing',
    note: 'Items inspected, garment-steamed / cushioned, and sealed for dispatch.',
  },
  {
    stage: 'shipped',
    label: 'In Transit',
    note: 'Departed New York Flagship Hub with regional priority courier.',
  },
  {
    stage: 'out_for_delivery',
    label: 'Out for Delivery',
    note: 'Loaded onto local courier vehicle for final signature delivery.',
  },
  {
    stage: 'delivered',
    label: 'Delivered',
    note: 'Package delivered and signed at destination address.',
  },
];

interface MallContextValue {
  atriumMode: AtriumMode;
  setAtriumMode: (mode: AtriumMode) => void;
  mallState: MallState;
  setMallState: React.Dispatch<React.SetStateAction<MallState>>;
  activeStore: StoreId | null;
  transitionTarget: StoreId | null;
  savedVideoTime: number;
  setSavedVideoTime: (t: number) => void;
  savedAtriumProgress: number;
  setSavedAtriumProgress: (p: number) => void;
  mallCheckpointState:
    | 'FIRST_STORES_VISIBLE'
    | 'MALL_RESUMED'
    | 'SECOND_STORES_VISIBLE';
  setMallCheckpointState: (
    s: 'FIRST_STORES_VISIBLE' | 'MALL_RESUMED' | 'SECOND_STORES_VISIBLE'
  ) => void;
  enterStore: (storeId: StoreId, fromValue?: number) => void;
  returnToMall: () => void;
  replayIntro: () => void;

  // Cart & Orders
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, size: string, colorway: string, qty?: number) => void;
  updateCartQty: (key: string, delta: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  orders: OrderRecord[];
  checkoutOrder: (input: CheckoutOrderInput) => OrderRecord;
  updateOrderEmailStatus: (
    orderId: string,
    status: EmailDispatchStatus,
    sentAt?: string
  ) => void;
  advanceOrderTracking: (orderId: string) => void;

  // Google Auth (Gmail OAuth)
  googleUser: User | null;
  hasGmailToken: boolean;
  isGoogleSigningIn: boolean;
  signInGoogle: () => Promise<boolean>;
  signOutGoogleAccount: () => Promise<void>;

  // Global overlays
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isProfileOpen: boolean;
  setIsProfileOpen: (open: boolean) => void;
  trackedOrderId: string | null;
  setTrackedOrderId: (id: string | null) => void;
  openOrderTracking: (orderId?: string) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const MallContext = createContext<MallContextValue | null>(null);

const CART_STORAGE_KEY = 'mallverse_cart_v1';
const ORDERS_STORAGE_KEY = 'mallverse_orders_v1';

export const MallProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const [atriumMode, setAtriumMode] = useState<AtriumMode>('video');
  const [mallState, setMallState] = useState<MallState>('INTRO_PLAYING');
  const [activeStore, setActiveStore] = useState<StoreId | null>(null);
  const [transitionTarget, setTransitionTarget] = useState<StoreId | null>(null);
  const [savedVideoTime, setSavedVideoTime] = useState<number>(0);
  const [savedAtriumProgress, setSavedAtriumProgress] = useState<number>(0.34);
  const [mallCheckpointState, setMallCheckpointState] = useState<
    'FIRST_STORES_VISIBLE' | 'MALL_RESUMED' | 'SECOND_STORES_VISIBLE'
  >('FIRST_STORES_VISIBLE');

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [hasGmailToken, setHasGmailToken] = useState(false);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [trackedOrderId, setTrackedOrderId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const transitionTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const unsub = initGoogleAuth((user, hasToken) => {
      setGoogleUser(user);
      setHasGmailToken(hasToken);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore quota errors
    }
  }, [orders]);

  // Sync route -> state if user navigates with browser Back/Forward
  useEffect(() => {
    const match = location.pathname.match(/^\/store\/([a-z-]+)$/);
    if (match) {
      const id = match[1] as StoreId;
      if (STORES[id]) {
        setActiveStore(id);
        setMallState('STORE_OPEN');
        setTransitionTarget(null);
      }
    } else if (location.pathname === '/') {
      if (mallState === 'STORE_OPEN') {
        setActiveStore(null);
        setMallState(mallCheckpointState);
      }
    }
  }, [location.pathname, mallCheckpointState, mallState]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const signInGoogle = useCallback(async (): Promise<boolean> => {
    setIsGoogleSigningIn(true);
    try {
      const { user } = await signInWithGoogleForGmail();
      setGoogleUser(user);
      setHasGmailToken(true);
      showToast(`Connected Gmail for ${user.email || 'Google account'}`);
      return true;
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Google sign-in was cancelled.';
      showToast(msg);
      return false;
    } finally {
      setIsGoogleSigningIn(false);
    }
  }, [showToast]);

  const signOutGoogleAccount = useCallback(async (): Promise<void> => {
    await signOutGoogle();
    setGoogleUser(null);
    setHasGmailToken(false);
    showToast('Signed out of Google account');
  }, [showToast]);

  const enterStore = useCallback(
    (storeId: StoreId, fromValue?: number) => {
      if (transitionTimerRef.current) {
        window.clearTimeout(transitionTimerRef.current);
      }

      if (atriumMode === '3d') {
        if (typeof fromValue === 'number') {
          setSavedAtriumProgress(fromValue);
          if (fromValue >= 0.72) {
            setMallCheckpointState('SECOND_STORES_VISIBLE');
          } else if (fromValue >= 0.22) {
            setMallCheckpointState('FIRST_STORES_VISIBLE');
          } else {
            setMallCheckpointState('MALL_RESUMED');
          }
        }
      } else {
        if (typeof fromValue === 'number') {
          setSavedVideoTime(fromValue);
          if (mallState === 'SECOND_STORES_VISIBLE') {
            setMallCheckpointState('SECOND_STORES_VISIBLE');
          } else if (fromValue > FIRST_PAUSE_TIME + 0.3) {
            setMallCheckpointState('MALL_RESUMED');
          } else {
            setMallCheckpointState('FIRST_STORES_VISIBLE');
          }
        } else if (location.pathname === '/') {
          if (mallState === 'SECOND_STORES_VISIBLE') {
            setMallCheckpointState('SECOND_STORES_VISIBLE');
          } else if (mallState === 'MALL_RESUMED') {
            setMallCheckpointState('MALL_RESUMED');
          } else {
            setMallCheckpointState('FIRST_STORES_VISIBLE');
          }
        }
      }

      setIsSearchOpen(false);
      setIsProfileOpen(false);
      setTransitionTarget(storeId);
      setMallState('TRANSITIONING_TO_STORE');

      transitionTimerRef.current = window.setTimeout(() => {
        setActiveStore(storeId);
        setMallState('STORE_OPEN');
        setTransitionTarget(null);
        navigate(`/store/${storeId}`);
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }, 540);
    },
    [atriumMode, location.pathname, mallState, navigate]
  );

  const returnToMall = useCallback(() => {
    if (transitionTimerRef.current) {
      window.clearTimeout(transitionTimerRef.current);
    }
    setActiveStore(null);
    setTransitionTarget(null);
    setSelectedProduct(null);
    setMallState(mallCheckpointState);
    navigate('/');
  }, [mallCheckpointState, navigate]);

  const replayIntro = useCallback(() => {
    setActiveStore(null);
    setTransitionTarget(null);
    setSavedVideoTime(0);
    setSavedAtriumProgress(0);
    setMallCheckpointState('FIRST_STORES_VISIBLE');
    setMallState('INTRO_PLAYING');
    if (location.pathname !== '/') {
      navigate('/');
    }
  }, [location.pathname, navigate]);

  const addToCart = useCallback(
    (product: Product, size: string, colorway: string, qty = 1) => {
      const key = `${product.id}__${size}__${colorway}`;
      setCart((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          return prev.map((item) =>
            item.key === key
              ? { ...item, quantity: item.quantity + qty }
              : item
          );
        }
        return [...prev, { key, product, size, colorway, quantity: qty }];
      });
      showToast(`Added ${product.name} to bag`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const checkoutOrder = useCallback(
    (input: CheckoutOrderInput): OrderRecord => {
      const subtotal = cart.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
      );
      const total = Math.max(
        0,
        subtotal - input.discountAmount + input.shippingFee
      );
      const nowIso = new Date().toISOString();
      const firstMilestone: TrackingMilestone = {
        stage: 'placed',
        label: TRACKING_STAGE_FLOW[0].label,
        timestamp: nowIso,
        note: TRACKING_STAGE_FLOW[0].note,
      };
      const record: OrderRecord = {
        id: `MV-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: nowIso,
        items: [...cart],
        subtotal,
        shippingFee: input.shippingFee,
        discountAmount: input.discountAmount,
        promoCode: input.promoCode,
        total,
        shippingName: input.shippingName,
        customerEmail: input.customerEmail,
        customerPhone: input.customerPhone,
        shippingAddress: input.shippingAddress,
        shippingCityPostal: input.shippingCityPostal,
        shippingTier: input.shippingTier,
        paymentMethod: input.paymentMethod,
        paymentSummary: input.paymentSummary,
        trackingNumber: `MV-TRK-${Math.floor(10000000 + Math.random() * 90000000)}`,
        carrier:
          input.shippingTier === 'express'
            ? 'MALLVERSE Air Priority'
            : 'MALLVERSE Insured Ground',
        trackingStatus: 'placed',
        trackingHistory: [firstMilestone],
        emailDispatchStatus: 'pending',
        emailRecipient: ORDER_RECIPIENT_EMAIL,
        deliveryNotes: input.deliveryNotes,
      };
      setOrders((prev) => [record, ...prev]);
      setCart([]);
      setTrackedOrderId(record.id);
      return record;
    },
    [cart]
  );

  const updateOrderEmailStatus = useCallback(
    (orderId: string, status: EmailDispatchStatus, sentAt?: string) => {
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? {
                ...order,
                emailDispatchStatus: status,
                emailSentAt: sentAt ?? order.emailSentAt,
              }
            : order
        )
      );
    },
    []
  );

  const advanceOrderTracking = useCallback((orderId: string) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id !== orderId) return order;
        const currentStage = order.trackingStatus || 'placed';
        const idx = TRACKING_STAGE_FLOW.findIndex(
          (step) => step.stage === currentStage
        );
        if (idx === -1 || idx >= TRACKING_STAGE_FLOW.length - 1) {
          return order;
        }
        const nextStep = TRACKING_STAGE_FLOW[idx + 1];
        const existingHistory = order.trackingHistory?.length
          ? order.trackingHistory
          : [
              {
                stage: 'placed' as TrackingStage,
                label: TRACKING_STAGE_FLOW[0].label,
                timestamp: order.createdAt,
                note: TRACKING_STAGE_FLOW[0].note,
              },
            ];
        return {
          ...order,
          trackingStatus: nextStep.stage,
          trackingHistory: [
            ...existingHistory,
            {
              stage: nextStep.stage,
              label: nextStep.label,
              timestamp: new Date().toISOString(),
              note: nextStep.note,
            },
          ],
        };
      })
    );
  }, []);

  const openOrderTracking = useCallback((orderId?: string) => {
    setIsCartOpen(false);
    setIsSearchOpen(false);
    if (orderId) {
      setTrackedOrderId(orderId);
    }
    setIsProfileOpen(true);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsSearchOpen(false);
        setIsCartOpen(false);
        setIsProfileOpen(false);
        setSelectedProduct(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const value: MallContextValue = {
    atriumMode,
    setAtriumMode,
    mallState,
    setMallState,
    activeStore,
    transitionTarget,
    savedVideoTime,
    setSavedVideoTime,
    savedAtriumProgress,
    setSavedAtriumProgress,
    mallCheckpointState,
    setMallCheckpointState,
    enterStore,
    returnToMall,
    replayIntro,
    cart,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    orders,
    checkoutOrder,
    updateOrderEmailStatus,
    advanceOrderTracking,
    googleUser,
    hasGmailToken,
    isGoogleSigningIn,
    signInGoogle,
    signOutGoogleAccount,
    isCartOpen,
    setIsCartOpen,
    isSearchOpen,
    setIsSearchOpen,
    isProfileOpen,
    setIsProfileOpen,
    trackedOrderId,
    setTrackedOrderId,
    openOrderTracking,
    selectedProduct,
    setSelectedProduct,
    toastMessage,
    showToast,
  };

  return <MallContext.Provider value={value}>{children}</MallContext.Provider>;
};

export function useMall(): MallContextValue {
  const ctx = useContext(MallContext);
  if (!ctx) {
    throw new Error('useMall must be used within MallProvider');
  }
  return ctx;
}

export { PRODUCTS };
export { TRACKING_STAGE_FLOW };
