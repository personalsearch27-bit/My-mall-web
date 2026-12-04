import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  Mail,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Trash2,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { STORES } from '../data/catalog';
import { useMall } from '../context/MallContext';
import {
  buildMailtoFallbackHref,
  ORDER_RECIPIENT_EMAIL,
  sendOrderEmailViaGmail,
} from '../lib/gmailClient';
import { OrderRecord, PaymentMethod, ShippingTier } from '../types/mall';
import { GoogleSignInButton } from './GoogleSignInButton';
import { ProductArtwork } from './ProductArtwork';

type CheckoutStep = 'bag' | 'details' | 'confirm_modal' | 'receipt';

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'card',
    title: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, Amex',
    icon: CreditCard,
  },
  {
    id: 'wallet',
    title: 'Express Wallet',
    subtitle: 'Apple Pay / Google Pay',
    icon: Wallet,
  },
  {
    id: 'upi',
    title: 'UPI Instant',
    subtitle: 'Verified UPI ID transfer',
    icon: Smartphone,
  },
  {
    id: 'cod',
    title: 'Cash on Delivery',
    subtitle: 'Pay upon courier handoff',
    icon: Banknote,
  },
];

function formatCardNumberInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    isCartOpen,
    setIsCartOpen,
    updateCartQty,
    removeFromCart,
    checkoutOrder,
    updateOrderEmailStatus,
    googleUser,
    hasGmailToken,
    isGoogleSigningIn,
    signInGoogle,
    openOrderTracking,
    showToast,
  } = useMall();

  const [step, setStep] = useState<CheckoutStep>('bag');

  // Contact & shipping
  const [shippingName, setShippingName] = useState('Alex Mercer');
  const [customerEmail, setCustomerEmail] = useState('alex.mercer@example.com');
  const [customerPhone, setCustomerPhone] = useState('+1 (212) 555-0194');
  const [shippingAddress, setShippingAddress] = useState(
    '420 Mercer Street, Apt 8B'
  );
  const [shippingCityPostal, setShippingCityPostal] = useState(
    'New York, NY 10013'
  );
  const [shippingTier, setShippingTier] = useState<ShippingTier>('standard');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  // Promo code
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Payment
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [cardNumber, setCardNumber] = useState('4532 8910 3341 4242');
  const [cardExpiry, setCardExpiry] = useState('09/28');
  const [cardCvc, setCardCvc] = useState('842');
  const [cardHolder, setCardHolder] = useState('ALEX MERCER');
  const [walletProvider, setWalletProvider] = useState<'Apple Pay' | 'Google Pay'>(
    'Google Pay'
  );
  const [upiId, setUpiId] = useState('alex.mercer@okaxis');

  // Dispatch consent + confirmation
  const [sendEmailConsent, setSendEmailConsent] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [isSendingGmail, setIsSendingGmail] = useState(false);
  const [gmailError, setGmailError] = useState<string | null>(null);

  const discountAmount = useMemo(() => {
    if (appliedPromo === 'MALL10') {
      return Number((cartSubtotal * 0.1).toFixed(2));
    }
    return 0;
  }, [appliedPromo, cartSubtotal]);

  const discountedSubtotal = Math.max(0, cartSubtotal - discountAmount);
  const shippingFee = useMemo(() => {
    if (cart.length === 0) return 0;
    if (shippingTier === 'express') return 18;
    return discountedSubtotal >= 250 ? 0 : 12;
  }, [cart.length, discountedSubtotal, shippingTier]);

  const total = Math.max(0, discountedSubtotal + shippingFee);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError('Enter promo code MALL10 for 10% off.');
      return;
    }
    if (code === 'MALL10') {
      setAppliedPromo('MALL10');
      setPromoError(null);
      showToast('Applied promo code MALL10 (10% off)');
    } else {
      setPromoError('Unknown code. Try MALL10 for 10% off.');
    }
  };

  const buildPaymentSummary = (): string => {
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      const last4 = digits.slice(-4) || '0000';
      const network = digits.startsWith('5')
        ? 'Mastercard'
        : digits.startsWith('3')
        ? 'Amex'
        : 'Visa';
      return `${network} •••• ${last4}`;
    }
    if (paymentMethod === 'wallet') {
      return `Express Wallet (${walletProvider})`;
    }
    if (paymentMethod === 'upi') {
      return `UPI (${upiId.trim()})`;
    }
    return 'Cash on Delivery (COD)';
  };

  const validateDetails = (): string | null => {
    if (!shippingName.trim()) return 'Please enter the customer full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      return 'Please enter a valid customer email address.';
    }
    if (customerPhone.replace(/\D/g, '').length < 7) {
      return 'Please enter a valid contact phone number.';
    }
    if (!shippingAddress.trim() || !shippingCityPostal.trim()) {
      return 'Please enter both street address and city/postal code.';
    }
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 13) return 'Enter a valid 13–16 digit card number.';
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) return 'Enter card expiry as MM/YY.';
      if (!/^\d{3,4}$/.test(cardCvc.trim())) return 'Enter a valid 3–4 digit CVC.';
      if (!cardHolder.trim()) return 'Enter the cardholder name.';
    }
    if (paymentMethod === 'upi') {
      if (!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/.test(upiId.trim())) {
        return 'Enter a valid UPI ID (e.g. name@okaxis).';
      }
    }
    return null;
  };

  const handleProceedToConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateDetails();
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setStep('confirm_modal');
  };

  const dispatchOrderViaGmail = async (order: OrderRecord) => {
    setIsSendingGmail(true);
    setGmailError(null);
    try {
      await sendOrderEmailViaGmail(order, ORDER_RECIPIENT_EMAIL);
      const sentAt = new Date().toISOString();
      updateOrderEmailStatus(order.id, 'sent_gmail', sentAt);
      setConfirmedOrder((prev) =>
        prev && prev.id === order.id
          ? { ...prev, emailDispatchStatus: 'sent_gmail', emailSentAt: sentAt }
          : prev
      );
      showToast(`Order details emailed to ${ORDER_RECIPIENT_EMAIL}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to send via Gmail.';
      updateOrderEmailStatus(order.id, 'mailto_ready');
      setConfirmedOrder((prev) =>
        prev && prev.id === order.id
          ? { ...prev, emailDispatchStatus: 'mailto_ready' }
          : prev
      );
      if (msg === 'SIGN_IN_REQUIRED' || msg === 'TOKEN_EXPIRED') {
        setGmailError(
          'Google Gmail authorization expired or not active. Sign in with Google or open in your email app below.'
        );
      } else {
        setGmailError(msg);
      }
    } finally {
      setIsSendingGmail(false);
    }
  };

  const handleFinalPlaceOrder = async () => {
    if (cart.length === 0) return;
    const order = checkoutOrder({
      shippingName: shippingName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim(),
      shippingAddress: shippingAddress.trim(),
      shippingCityPostal: shippingCityPostal.trim(),
      shippingTier,
      paymentMethod,
      paymentSummary: buildPaymentSummary(),
      promoCode: appliedPromo || undefined,
      discountAmount,
      shippingFee,
      deliveryNotes: deliveryNotes.trim() || undefined,
    });

    setConfirmedOrder(order);
    setStep('receipt');
    setGmailError(null);

    if (sendEmailConsent && hasGmailToken) {
      await dispatchOrderViaGmail(order);
    } else {
      updateOrderEmailStatus(order.id, 'mailto_ready');
      setConfirmedOrder({
        ...order,
        emailDispatchStatus: 'mailto_ready',
      });
    }
  };

  const handleConnectAndSendReceipt = async () => {
    if (!confirmedOrder) return;
    const ok = await signInGoogle();
    if (ok) {
      await dispatchOrderViaGmail(confirmedOrder);
    }
  };

  const handleClose = () => {
    setIsCartOpen(false);
    setConfirmedOrder(null);
    setStep('bag');
    setFormError(null);
    setGmailError(null);
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg h-full bg-[#111114] border-l border-white/10 flex flex-col text-zinc-100 shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="w-4 h-4 text-[#d4af7a]" />
                  <h2 className="font-display text-base font-semibold tracking-wide uppercase">
                    {step === 'bag' && 'MALLVERSE Bag'}
                    {step === 'details' && 'Checkout & Payment'}
                    {step === 'confirm_modal' && 'Confirm Order & Dispatch'}
                    {step === 'receipt' && 'Order Confirmed'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close bag"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {(cart.length > 0 || step === 'receipt') && (
                <div className="grid grid-cols-3 gap-2 text-[11px] font-medium">
                  {[
                    { key: 'bag', label: '01 Bag' },
                    { key: 'details', label: '02 Delivery & Pay' },
                    { key: 'receipt', label: '03 Receipt' },
                  ].map((s, index) => {
                    const active =
                      step === s.key ||
                      (step === 'confirm_modal' && s.key === 'details');
                    const completed =
                      (step === 'details' && index === 0) ||
                      (step === 'confirm_modal' && index <= 1) ||
                      (step === 'receipt' && index <= 2);
                    return (
                      <div
                        key={s.key}
                        className={`px-2.5 py-1.5 rounded border text-center transition-colors ${
                          active
                            ? 'border-[#d4af7a]/60 bg-[#d4af7a]/10 text-[#f5f2eb]'
                            : completed
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : 'border-white/10 bg-white/[0.02] text-zinc-500'
                        }`}
                      >
                        {s.label}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {step === 'receipt' && confirmedOrder ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
                        <div>
                          <div className="text-[11px] uppercase tracking-wider font-semibold text-emerald-300">
                            Order Confirmed
                          </div>
                          <div className="font-mono-tabular text-base font-semibold text-white">
                            {confirmedOrder.id}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-tabular text-base font-semibold text-white">
                        ${confirmedOrder.total.toFixed(2)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-xs">
                      <div>
                        <div className="text-zinc-400">Tracking Number</div>
                        <div className="font-mono-tabular text-zinc-100 font-medium mt-0.5">
                          {confirmedOrder.trackingNumber}
                        </div>
                      </div>
                      <div>
                        <div className="text-zinc-400">Payment Method</div>
                        <div className="text-zinc-100 font-medium mt-0.5">
                          {confirmedOrder.paymentSummary}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Customer & Email Dispatch Status Card */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                        <Mail className="w-4 h-4 text-[#d4af7a]" />
                        <span>Customer Details Dispatch</span>
                      </div>
                      {isSendingGmail ? (
                        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#d4af7a]">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Sending...
                        </span>
                      ) : confirmedOrder.emailDispatchStatus === 'sent_gmail' ? (
                        <span className="text-[11px] font-medium text-emerald-400">
                          Sent via Gmail
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-amber-300">
                          Ready to Send
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-zinc-300 leading-relaxed">
                      Target recipient:{' '}
                      <span className="font-mono-tabular text-white font-medium">
                        {ORDER_RECIPIENT_EMAIL}
                      </span>
                    </p>

                    <div className="rounded-lg border border-white/10 bg-zinc-950/70 p-3 text-xs text-zinc-300 space-y-1">
                      <div>
                        <span className="text-zinc-500">Customer:</span>{' '}
                        {confirmedOrder.shippingName} (
                        {confirmedOrder.customerEmail})
                      </div>
                      <div>
                        <span className="text-zinc-500">Phone:</span>{' '}
                        {confirmedOrder.customerPhone}
                      </div>
                      <div>
                        <span className="text-zinc-500">Deliver to:</span>{' '}
                        {confirmedOrder.shippingAddress},{' '}
                        {confirmedOrder.shippingCityPostal}
                      </div>
                    </div>

                    {gmailError && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                        {gmailError}
                      </div>
                    )}

                    {confirmedOrder.emailDispatchStatus !== 'sent_gmail' && (
                      <div className="space-y-2 pt-1">
                        {!hasGmailToken ? (
                          <GoogleSignInButton
                            onClick={handleConnectAndSendReceipt}
                            loading={isGoogleSigningIn || isSendingGmail}
                            label="Sign in with Google & Auto-Send"
                            className="w-full"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => dispatchOrderViaGmail(confirmedOrder)}
                            disabled={isSendingGmail}
                            className="w-full rounded-lg bg-[#d4af7a] hover:bg-[#e1c292] py-2.5 text-xs font-semibold text-[#0b0b0e] transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {isSendingGmail
                              ? 'Sending via Gmail...'
                              : `Send via Gmail to ${ORDER_RECIPIENT_EMAIL}`}
                          </button>
                        )}

                        <a
                          href={buildMailtoFallbackHref(confirmedOrder)}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] py-2.5 text-xs font-medium text-zinc-200 transition-colors"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>Open Pre-Filled Email App Fallback</span>
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => openOrderTracking(confirmedOrder.id)}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#f5f2eb] text-[#0b0b0e] hover:bg-[#d4af7a] py-2.5 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Package className="w-4 h-4" />
                      <span>Track Order in Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClose}
                      className="flex-1 rounded-lg border border-white/15 py-2.5 text-sm font-medium text-zinc-200 hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              ) : cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <ShoppingBag className="w-10 h-10 text-zinc-600 mb-3" />
                  <p className="text-sm font-medium text-zinc-200">
                    Your MALLVERSE bag is empty
                  </p>
                  <p className="mt-1 text-xs text-zinc-400 max-w-xs">
                    Explore Thread Theory, Sole District, Form & Fable, or Level Up to add items.
                  </p>
                </div>
              ) : step === 'confirm_modal' ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#d4af7a]/35 bg-[#d4af7a]/[0.06] p-5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#d4af7a]">
                      <ShieldCheck className="w-4 h-4" />
                      <span>Confirm Purchase & Email Dispatch</span>
                    </div>
                    <p className="text-xs text-zinc-200 leading-relaxed">
                      Confirm placing your order for{' '}
                      <span className="font-mono-tabular font-semibold text-white">
                        ${total.toFixed(2)}
                      </span>{' '}
                      via <span className="font-semibold text-white">{buildPaymentSummary()}</span>{' '}
                      and forwarding customer & order details to{' '}
                      <span className="font-mono-tabular text-[#d4af7a]">
                        {ORDER_RECIPIENT_EMAIL}
                      </span>
                      ?
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Customer</span>
                      <span className="text-zinc-100 font-medium text-right">
                        {shippingName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Contact</span>
                      <span className="text-zinc-100 text-right">
                        {customerEmail} · {customerPhone}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-zinc-400 shrink-0">Delivery</span>
                      <span className="text-zinc-100 text-right">
                        {shippingAddress}, {shippingCityPostal}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Payment</span>
                      <span className="text-zinc-100 font-medium text-right">
                        {buildPaymentSummary()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Email Delivery Mode</span>
                      <span className="text-zinc-100 font-medium text-right">
                        {sendEmailConsent && hasGmailToken
                          ? `Auto-send via Gmail (${googleUser?.email || 'Connected'})`
                          : 'Pre-filled Email App / Optional Gmail Sign-In'}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex justify-between font-semibold text-sm text-white">
                      <span>Total ({cart.reduce((s, i) => s + i.quantity, 0)} items)</span>
                      <span className="font-mono-tabular">${total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ) : step === 'details' ? (
                <form
                  id="mallverse-checkout-form"
                  onSubmit={handleProceedToConfirm}
                  className="space-y-5"
                >
                  {formError && (
                    <div className="rounded-lg border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
                      {formError}
                    </div>
                  )}

                  {/* Section 1: Customer & Shipping */}
                  <div className="space-y-3">
                    <div className="text-[11px] uppercase tracking-[0.14em] font-semibold text-zinc-400">
                      Customer & Delivery Details
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-zinc-300 mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={shippingName}
                          onChange={(e) => setShippingName(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#d4af7a]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-300 mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#d4af7a]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-300 mb-1">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          required
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#d4af7a]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-zinc-300 mb-1">
                          Street Address
                        </label>
                        <input
                          type="text"
                          required
                          value={shippingAddress}
                          onChange={(e) => setShippingAddress(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#d4af7a]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-zinc-300 mb-1">
                          City, State & Postal Code
                        </label>
                        <input
                          type="text"
                          required
                          value={shippingCityPostal}
                          onChange={(e) => setShippingCityPostal(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#d4af7a]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Shipping Speed & Promo */}
                  <div className="space-y-3">
                    <div className="text-[11px] uppercase tracking-[0.14em] font-semibold text-zinc-400">
                      Delivery Speed
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShippingTier('standard')}
                        className={`text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                          shippingTier === 'standard'
                            ? 'border-[#d4af7a] bg-[#d4af7a]/10'
                            : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-white">
                          <span>Standard</span>
                          <span className="font-mono-tabular">
                            {discountedSubtotal >= 250 ? 'Free' : '$12'}
                          </span>
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-1">
                          3–5 business days
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShippingTier('express')}
                        className={`text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                          shippingTier === 'express'
                            ? 'border-[#d4af7a] bg-[#d4af7a]/10'
                            : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-semibold text-white">
                          <span className="inline-flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5 text-[#d4af7a]" />
                            Express
                          </span>
                          <span className="font-mono-tabular">$18</span>
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-1">
                          Next-day air dispatch
                        </div>
                      </button>
                    </div>

                    {/* Promo */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Promo code (try MALL10)"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        className="flex-1 rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#d4af7a]"
                      />
                      <button
                        type="button"
                        onClick={handleApplyPromo}
                        className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/10 cursor-pointer"
                      >
                        {appliedPromo ? 'Applied' : 'Apply'}
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-[11px] text-amber-300">{promoError}</p>
                    )}
                  </div>

                  {/* Section 3: Payment Method (4 Options) */}
                  <div className="space-y-3">
                    <div className="text-[11px] uppercase tracking-[0.14em] font-semibold text-zinc-400">
                      Payment Method
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      {PAYMENT_OPTIONS.map((opt) => {
                        const Icon = opt.icon;
                        const active = paymentMethod === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPaymentMethod(opt.id)}
                            className={`text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                              active
                                ? 'border-[#d4af7a] bg-[#d4af7a]/10'
                                : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]'
                            }`}
                          >
                            <div className="flex items-center gap-2 text-xs font-semibold text-white">
                              <Icon className="w-3.5 h-3.5 text-[#d4af7a] shrink-0" />
                              <span className="truncate">{opt.title}</span>
                            </div>
                            <div className="text-[11px] text-zinc-400 mt-1 truncate">
                              {opt.subtitle}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Method-specific details */}
                    {paymentMethod === 'card' && (
                      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3.5 space-y-3">
                        <div>
                          <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                            Card Number
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={cardNumber}
                            onChange={(e) =>
                              setCardNumber(formatCardNumberInput(e.target.value))
                            }
                            placeholder="4532 8910 3341 4242"
                            className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 font-mono-tabular text-xs text-white focus:outline-none focus:border-[#d4af7a]"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="col-span-1">
                            <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                              Expiry
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={cardExpiry}
                              onChange={(e) =>
                                setCardExpiry(formatExpiryInput(e.target.value))
                              }
                              placeholder="MM/YY"
                              className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 font-mono-tabular text-xs text-white focus:outline-none focus:border-[#d4af7a]"
                            />
                          </div>
                          <div className="col-span-1">
                            <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                              CVC
                            </label>
                            <input
                              type="password"
                              inputMode="numeric"
                              maxLength={4}
                              value={cardCvc}
                              onChange={(e) =>
                                setCardCvc(e.target.value.replace(/\D/g, ''))
                              }
                              placeholder="842"
                              className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 font-mono-tabular text-xs text-white focus:outline-none focus:border-[#d4af7a]"
                            />
                          </div>
                          <div className="col-span-1">
                            <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                              Holder
                            </label>
                            <input
                              type="text"
                              value={cardHolder}
                              onChange={(e) => setCardHolder(e.target.value)}
                              className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#d4af7a]"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {paymentMethod === 'wallet' && (
                      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3.5 space-y-2.5">
                        <div className="text-[11px] text-zinc-300">
                          Select Express Wallet provider
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {(['Google Pay', 'Apple Pay'] as const).map((wallet) => (
                            <button
                              key={wallet}
                              type="button"
                              onClick={() => setWalletProvider(wallet)}
                              className={`rounded-lg border py-2 px-3 text-xs font-semibold transition-colors cursor-pointer ${
                                walletProvider === wallet
                                  ? 'border-[#d4af7a] bg-white text-[#0b0b0e]'
                                  : 'border-white/15 bg-zinc-900 text-zinc-200 hover:bg-white/10'
                              }`}
                            >
                              {wallet}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {paymentMethod === 'upi' && (
                      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3.5 space-y-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                            UPI Virtual Payment Address (VPA)
                          </label>
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="alex.mercer@okaxis"
                            className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 font-mono-tabular text-xs text-white focus:outline-none focus:border-[#d4af7a]"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {['@okaxis', '@oksbi', '@okicici', '@ybl'].map((suffix) => (
                            <button
                              key={suffix}
                              type="button"
                              onClick={() => {
                                const base = (upiId.split('@')[0] || 'alex.mercer').trim();
                                setUpiId(`${base}${suffix}`);
                              }}
                              className="rounded border border-white/15 bg-zinc-900 px-2 py-1 font-mono-tabular text-[11px] text-zinc-300 hover:text-white cursor-pointer"
                            >
                              {suffix}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {paymentMethod === 'cod' && (
                      <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3.5 space-y-2.5">
                        <p className="text-xs text-zinc-300 leading-relaxed">
                          Pay via cash or mobile terminal directly to the MALLVERSE courier when your sealed shipment arrives.
                        </p>
                        <input
                          type="text"
                          value={deliveryNotes}
                          onChange={(e) => setDeliveryNotes(e.target.value)}
                          placeholder="Optional gate code or courier instructions"
                          className="w-full rounded-lg border border-white/15 bg-zinc-900 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#d4af7a]"
                        />
                      </div>
                    )}
                  </div>

                  {/* Section 4: Gmail Notification Dispatch */}
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3.5 space-y-3">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendEmailConsent}
                        onChange={(e) => setSendEmailConsent(e.target.checked)}
                        className="mt-0.5 accent-[#d4af7a]"
                      />
                      <span className="text-xs text-zinc-300 leading-relaxed">
                        Send my customer contact, shipping, payment summary, and order breakdown to{' '}
                        <span className="font-mono-tabular text-[#d4af7a]">
                          {ORDER_RECIPIENT_EMAIL}
                        </span>
                        .
                      </span>
                    </label>

                    {sendEmailConsent && (
                      <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
                        {hasGmailToken && googleUser ? (
                          <div className="flex items-center justify-between text-xs text-emerald-300">
                            <span>
                              Gmail auto-send ready ({googleUser.email})
                            </span>
                            <span className="font-mono-tabular text-[11px] text-emerald-400">
                              Connected
                            </span>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-[11px] text-zinc-400">
                              Connect Google for one-click auto-send, or use the pre-filled email app fallback after placing your order.
                            </p>
                            <GoogleSignInButton
                              onClick={signInGoogle}
                              loading={isGoogleSigningIn}
                              label="Sign in with Google for Auto-Send"
                              className="w-full"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </form>
              ) : (
                cart.map((item) => {
                  const store = STORES[item.product.storeId];
                  return (
                    <div
                      key={item.key}
                      className="flex gap-4 pb-5 border-b border-white/10 last:border-b-0"
                    >
                      <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 border border-white/10">
                        <ProductArtwork
                          imageUrl={item.product.imageUrl}
                          svgArt={item.product.svgArt}
                          alt={item.product.name}
                          theme={
                            item.product.storeId === 'form-fable'
                              ? 'light'
                              : item.product.storeId === 'level-up'
                              ? 'gaming'
                              : 'dark'
                          }
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-medium tracking-wider uppercase text-zinc-400">
                          {store.name}
                        </div>
                        <div className="text-sm font-semibold text-white truncate mt-0.5">
                          {item.product.name}
                        </div>
                        <div className="text-xs text-zinc-400 mt-0.5">
                          {item.size} · {item.colorway}
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-md border border-white/15 bg-zinc-900">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.key, -1)}
                              aria-label="Decrease quantity"
                              className="w-7 h-7 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-mono-tabular text-xs px-2 text-white">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.key, 1)}
                              aria-label="Increase quantity"
                              className="w-7 h-7 flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="font-mono-tabular text-sm font-medium text-white">
                              ${(item.product.price * item.quantity).toFixed(0)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeFromCart(item.key)}
                              aria-label="Remove item"
                              className="text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer Summary */}
            {cart.length > 0 && step !== 'receipt' && (
              <div className="border-t border-white/10 p-6 bg-zinc-950/90 space-y-4">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-zinc-400">
                    <span>Subtotal</span>
                    <span className="font-mono-tabular text-zinc-200">
                      ${cartSubtotal.toFixed(2)}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>Promo ({appliedPromo})</span>
                      <span className="font-mono-tabular">
                        -${discountAmount.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-zinc-400">
                    <span>
                      {shippingTier === 'express'
                        ? 'Express Air Priority'
                        : 'Standard Dispatch (Free over $250)'}
                    </span>
                    <span className="font-mono-tabular text-zinc-200">
                      {shippingFee === 0
                        ? 'Complimentary'
                        : `$${shippingFee.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex justify-between text-sm font-semibold text-white">
                    <span>Total</span>
                    <span className="font-mono-tabular">${total.toFixed(2)}</span>
                  </div>
                </div>

                {step === 'bag' && (
                  <button
                    type="button"
                    onClick={() => setStep('details')}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#f5f2eb] text-[#0b0b0e] hover:bg-[#d4af7a] py-3 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}

                {step === 'details' && (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setStep('bag')}
                      className="flex-1 rounded-lg border border-white/15 py-2.5 text-sm font-medium text-zinc-200 hover:bg-white/5 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      form="mallverse-checkout-form"
                      className="flex-1 rounded-lg bg-[#d4af7a] hover:bg-[#e1c292] py-2.5 text-sm font-semibold text-[#0b0b0e] transition-colors cursor-pointer"
                    >
                      Review Order
                    </button>
                  </div>
                )}

                {step === 'confirm_modal' && (
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setStep('details')}
                      className="flex-1 rounded-lg border border-white/15 py-2.5 text-sm font-medium text-zinc-200 hover:bg-white/5 cursor-pointer"
                    >
                      Edit Details
                    </button>
                    <button
                      type="button"
                      onClick={handleFinalPlaceOrder}
                      className="flex-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 py-2.5 text-sm font-semibold text-zinc-950 transition-colors cursor-pointer"
                    >
                      Confirm & Place Order
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
