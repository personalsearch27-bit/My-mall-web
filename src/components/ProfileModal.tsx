import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  LogOut,
  Mail,
  MapPin,
  Package,
  PackageCheck,
  Search,
  Send,
  Truck,
  User,
  X,
} from 'lucide-react';
import { STORES } from '../data/catalog';
import { TRACKING_STAGE_FLOW, useMall } from '../context/MallContext';
import {
  buildMailtoFallbackHref,
  ORDER_RECIPIENT_EMAIL,
  sendOrderEmailViaGmail,
} from '../lib/gmailClient';
import { OrderRecord } from '../types/mall';
import { GoogleSignInButton } from './GoogleSignInButton';

export const ProfileModal: React.FC = () => {
  const {
    isProfileOpen,
    setIsProfileOpen,
    orders,
    trackedOrderId,
    setTrackedOrderId,
    advanceOrderTracking,
    updateOrderEmailStatus,
    googleUser,
    hasGmailToken,
    isGoogleSigningIn,
    signInGoogle,
    signOutGoogleAccount,
    showToast,
  } = useMall();

  const [lookupQuery, setLookupQuery] = useState('');
  const [confirmResendOrderId, setConfirmResendOrderId] = useState<string | null>(
    null
  );
  const [isResendingGmail, setIsResendingGmail] = useState(false);

  const filteredOrders = useMemo(() => {
    const q = lookupQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        (o.trackingNumber || '').toLowerCase().includes(q) ||
        o.shippingName.toLowerCase().includes(q)
    );
  }, [lookupQuery, orders]);

  const activeOrder: OrderRecord | null = useMemo(() => {
    if (filteredOrders.length === 0) return null;
    if (trackedOrderId) {
      const match = filteredOrders.find((o) => o.id === trackedOrderId);
      if (match) return match;
    }
    return filteredOrders[0];
  }, [filteredOrders, trackedOrderId]);

  useEffect(() => {
    if (!isProfileOpen) {
      setConfirmResendOrderId(null);
    }
  }, [isProfileOpen]);

  const handleConfirmResend = async (order: OrderRecord) => {
    setIsResendingGmail(true);
    try {
      await sendOrderEmailViaGmail(order, ORDER_RECIPIENT_EMAIL);
      const sentAt = new Date().toISOString();
      updateOrderEmailStatus(order.id, 'sent_gmail', sentAt);
      setConfirmResendOrderId(null);
      showToast(`Order details emailed to ${ORDER_RECIPIENT_EMAIL}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to send via Gmail.';
      showToast(
        msg === 'SIGN_IN_REQUIRED' || msg === 'TOKEN_EXPIRED'
          ? 'Please sign in with Google first, or use the Email App fallback.'
          : msg
      );
    } finally {
      setIsResendingGmail(false);
    }
  };

  const activeStageIndex = activeOrder
    ? Math.max(
        0,
        TRACKING_STAGE_FLOW.findIndex(
          (s) => s.stage === (activeOrder.trackingStatus || 'placed')
        )
      )
    : 0;

  return (
    <AnimatePresence>
      {isProfileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsProfileOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 w-full max-w-2xl rounded-xl border border-white/15 bg-[#111114] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5">
                <User className="w-4 h-4 text-[#d4af7a]" />
                <h2 className="font-display text-base font-semibold tracking-wide uppercase text-white">
                  Member Profile & Order Tracking
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsProfileOpen(false)}
                aria-label="Close profile"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* Member & Google Account Strip */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-zinc-800 border border-[#d4af7a]/35 flex items-center justify-center font-display font-semibold text-white overflow-hidden shrink-0">
                    {googleUser?.photoURL ? (
                      <img
                        src={googleUser.photoURL}
                        alt={googleUser.displayName || 'Member'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (googleUser?.displayName || 'Alex Mercer')
                        .split(' ')
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join('')
                    )}
                  </div>
                  <div>
                    <div className="text-base font-semibold text-white">
                      {googleUser?.displayName || 'Alex Mercer'}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      {googleUser?.email
                        ? `${googleUser.email} · Gmail Dispatch ${
                            hasGmailToken ? 'Active' : 'Needs Re-Auth'
                          }`
                        : 'MALLVERSE Member · New York Flagship Access'}
                    </div>
                  </div>
                </div>

                {googleUser && hasGmailToken ? (
                  <button
                    type="button"
                    onClick={signOutGoogleAccount}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/10 cursor-pointer self-start sm:self-auto"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out Google</span>
                  </button>
                ) : (
                  <GoogleSignInButton
                    onClick={signInGoogle}
                    loading={isGoogleSigningIn}
                    label="Sign in with Google"
                    className="self-start sm:self-auto"
                  />
                )}
              </div>

              {/* Order Lookup & History */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-zinc-400">
                    Order Tracking & History ({orders.length})
                  </div>
                  {orders.length > 0 && (
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={lookupQuery}
                        onChange={(e) => setLookupQuery(e.target.value)}
                        placeholder="Search Order or Tracking ID..."
                        className="w-full rounded-lg border border-white/15 bg-zinc-900 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#d4af7a]"
                      />
                    </div>
                  )}
                </div>

                {orders.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-8 text-center">
                    <PackageCheck className="w-8 h-8 text-zinc-500 mx-auto mb-2.5" />
                    <p className="text-sm font-medium text-zinc-200">
                      No completed orders yet
                    </p>
                    <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
                      Items checked out from your bag will appear here with live courier milestones, tracking ID, and receipt email dispatch.
                    </p>
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6 text-center text-xs text-zinc-400">
                    No orders match &ldquo;{lookupQuery}&rdquo;.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Selector Pills / Cards if multiple orders */}
                    {filteredOrders.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {filteredOrders.map((order) => {
                          const isSelected = activeOrder?.id === order.id;
                          return (
                            <button
                              key={order.id}
                              type="button"
                              onClick={() => {
                                setTrackedOrderId(order.id);
                                setConfirmResendOrderId(null);
                              }}
                              className={`shrink-0 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border-[#d4af7a] bg-[#d4af7a]/10 text-white'
                                  : 'border-white/10 bg-white/[0.02] text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200'
                              }`}
                            >
                              <div className="font-mono-tabular text-xs font-semibold">
                                {order.id}
                              </div>
                              <div className="text-[11px] opacity-80 mt-0.5">
                                ${(order.total || 0).toFixed(2)} ·{' '}
                                {(order.trackingStatus || 'placed').replace(
                                  /_/g,
                                  ' '
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Detailed Live Tracker Card */}
                    {activeOrder && (
                      <div className="rounded-xl border border-white/12 bg-white/[0.03] p-5 space-y-5">
                        {/* Order Header */}
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/10">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono-tabular text-sm font-semibold text-white">
                                {activeOrder.id}
                              </span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#d4af7a]/15 text-[#d4af7a] border border-[#d4af7a]/30 capitalize">
                                {(
                                  activeOrder.trackingStatus || 'placed'
                                ).replace(/_/g, ' ')}
                              </span>
                            </div>
                            <div className="text-xs text-zinc-400 mt-1 font-mono-tabular">
                              Tracking:{' '}
                              <span className="text-zinc-200">
                                {activeOrder.trackingNumber ||
                                  `MV-TRK-${activeOrder.id.replace('MV-', '')}`}
                              </span>{' '}
                              ·{' '}
                              {activeOrder.carrier ||
                                'MALLVERSE Priority Courier'}
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="font-mono-tabular text-base font-semibold text-white">
                              ${activeOrder.total.toFixed(2)}
                            </div>
                            <div className="text-[11px] text-zinc-400 mt-0.5">
                              {activeOrder.paymentSummary || 'Verified Payment'}
                            </div>
                          </div>
                        </div>

                        {/* 5-Stage Tracking Stepper */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                              <Truck className="w-3.5 h-3.5 text-[#d4af7a]" />
                              <span>Live Shipment Progress</span>
                            </div>
                            {activeStageIndex <
                              TRACKING_STAGE_FLOW.length - 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  advanceOrderTracking(activeOrder.id)
                                }
                                className="inline-flex items-center gap-1 rounded border border-[#d4af7a]/40 bg-[#d4af7a]/10 px-2.5 py-1 text-[11px] font-medium text-[#d4af7a] hover:bg-[#d4af7a]/20 transition-colors cursor-pointer"
                              >
                                <span>Simulate Next Stage</span>
                                <ChevronRight className="w-3 h-3" />
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-5 gap-1.5">
                            {TRACKING_STAGE_FLOW.map((step, index) => {
                              const completed = index <= activeStageIndex;
                              const current = index === activeStageIndex;
                              return (
                                <div key={step.stage} className="space-y-1.5">
                                  <div
                                    className={`h-1.5 rounded-full transition-colors ${
                                      completed
                                        ? current
                                          ? 'bg-[#d4af7a]'
                                          : 'bg-emerald-400'
                                        : 'bg-white/10'
                                    }`}
                                  />
                                  <div className="flex items-center gap-1">
                                    {completed && (
                                      <Check
                                        className={`w-3 h-3 shrink-0 ${
                                          current
                                            ? 'text-[#d4af7a]'
                                            : 'text-emerald-400'
                                        }`}
                                      />
                                    )}
                                    <span
                                      className={`text-[10px] leading-tight truncate ${
                                        completed
                                          ? 'text-zinc-100 font-medium'
                                          : 'text-zinc-500'
                                      }`}
                                    >
                                      {step.label}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Milestone Log */}
                          <div className="rounded-lg border border-white/10 bg-zinc-950/60 p-3 space-y-2 max-h-32 overflow-y-auto">
                            {(activeOrder.trackingHistory?.length
                              ? [...activeOrder.trackingHistory].reverse()
                              : [
                                  {
                                    stage: 'placed' as const,
                                    label: 'Order Placed',
                                    timestamp: activeOrder.createdAt,
                                    note: 'Confirmed for dispatch.',
                                  },
                                ]
                            ).map((entry, idx) => (
                              <div
                                key={`${entry.stage}-${idx}`}
                                className="flex items-start justify-between gap-3 text-xs"
                              >
                                <div className="min-w-0">
                                  <span className="font-medium text-zinc-100">
                                    {entry.label}
                                  </span>
                                  <span className="text-zinc-400">
                                    {' '}
                                    — {entry.note}
                                  </span>
                                </div>
                                <span className="font-mono-tabular text-[10px] text-zinc-500 shrink-0">
                                  {new Date(entry.timestamp).toLocaleTimeString(
                                    [],
                                    { hour: '2-digit', minute: '2-digit' }
                                  )}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Customer Shipping & Items */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 space-y-1">
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                              <MapPin className="w-3 h-3 text-[#d4af7a]" />
                              <span>Delivery Destination</span>
                            </div>
                            <div className="font-medium text-zinc-100">
                              {activeOrder.shippingName}
                            </div>
                            <div className="text-zinc-400">
                              {activeOrder.shippingAddress}
                              {activeOrder.shippingCityPostal
                                ? `, ${activeOrder.shippingCityPostal}`
                                : ''}
                            </div>
                            {(activeOrder.customerEmail ||
                              activeOrder.customerPhone) && (
                              <div className="text-zinc-400 pt-0.5">
                                {activeOrder.customerEmail}{' '}
                                {activeOrder.customerPhone
                                  ? `· ${activeOrder.customerPhone}`
                                  : ''}
                              </div>
                            )}
                          </div>

                          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3 space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                              <Package className="w-3 h-3 text-[#d4af7a]" />
                              <span>
                                Items ({activeOrder.items.reduce((s, i) => s + i.quantity, 0)})
                              </span>
                            </div>
                            <div className="space-y-1 max-h-20 overflow-y-auto">
                              {activeOrder.items.map((item) => (
                                <div
                                  key={item.key}
                                  className="flex justify-between gap-2 text-zinc-300"
                                >
                                  <span className="truncate">
                                    {item.quantity}x {item.product.name} (
                                    {STORES[item.product.storeId]?.name})
                                  </span>
                                  <span className="font-mono-tabular shrink-0 text-zinc-100">
                                    $
                                    {(
                                      item.product.price * item.quantity
                                    ).toFixed(0)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Email Dispatch Box to personalsearch27@gmail.com */}
                        <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="inline-flex items-center gap-2 font-medium text-zinc-200">
                              <Mail className="w-3.5 h-3.5 text-[#d4af7a]" />
                              <span>
                                Dispatch to{' '}
                                <span className="font-mono-tabular text-white">
                                  {activeOrder.emailRecipient ||
                                    ORDER_RECIPIENT_EMAIL}
                                </span>
                              </span>
                            </div>
                            {activeOrder.emailDispatchStatus === 'sent_gmail' ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Sent via Gmail
                              </span>
                            ) : (
                              <span className="text-[11px] text-amber-300">
                                Email App / Gmail Ready
                              </span>
                            )}
                          </div>

                          {confirmResendOrderId === activeOrder.id ? (
                            <div className="rounded-lg border border-[#d4af7a]/35 bg-[#d4af7a]/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                              <span className="text-zinc-200">
                                Send customer details for {activeOrder.id} to{' '}
                                {ORDER_RECIPIENT_EMAIL} via Gmail?
                              </span>
                              <div className="flex gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setConfirmResendOrderId(null)}
                                  className="rounded border border-white/15 px-2.5 py-1 text-zinc-300 hover:bg-white/10 cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  disabled={isResendingGmail}
                                  onClick={() =>
                                    handleConfirmResend(activeOrder)
                                  }
                                  className="rounded bg-[#d4af7a] px-3 py-1 font-semibold text-[#0b0b0e] hover:bg-[#e1c292] cursor-pointer disabled:opacity-60"
                                >
                                  {isResendingGmail
                                    ? 'Sending...'
                                    : 'Confirm Send'}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {hasGmailToken ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmResendOrderId(activeOrder.id)
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4af7a]/40 bg-[#d4af7a]/10 px-3 py-1.5 text-xs font-medium text-[#d4af7a] hover:bg-[#d4af7a]/20 cursor-pointer"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>
                                    {activeOrder.emailDispatchStatus ===
                                    'sent_gmail'
                                      ? 'Resend via Gmail'
                                      : 'Send via Gmail'}
                                  </span>
                                </button>
                              ) : (
                                <GoogleSignInButton
                                  onClick={signInGoogle}
                                  loading={isGoogleSigningIn}
                                  label="Connect Gmail to Auto-Send"
                                />
                              )}

                              <a
                                href={buildMailtoFallbackHref(activeOrder)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.09]"
                              >
                                <Mail className="w-3 h-3" />
                                <span>Open in Email App</span>
                              </a>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
