import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { STORES } from '../data/catalog';
import { OrderRecord } from '../types/mall';

export const ORDER_RECIPIENT_EMAIL = 'personalsearch27@gmail.com';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
] as const;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
WORKSPACE_SCOPES.forEach((scope) => provider.addScope(scope));

// Keep OAuth access token strictly in memory (never localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initGoogleAuth = (
  onUserChange: (user: User | null, hasAccessToken: boolean) => void
) => {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
      onUserChange(null, false);
      return;
    }
    if (cachedAccessToken) {
      onUserChange(user, true);
    } else if (!isSigningIn) {
      onUserChange(user, false);
    }
  });
};

export const signInWithGoogleForGmail = async (): Promise<{
  user: User;
  accessToken: string;
}> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Google sign-in succeeded, but no Gmail send permission token was returned. Please allow Gmail send access and try again.'
      );
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const signOutGoogle = async (): Promise<void> => {
  await signOut(auth);
  cachedAccessToken = null;
};

export const getGmailAccessToken = (): string | null => cachedAccessToken;

export const getCurrentGoogleUser = (): User | null => auth.currentUser;

export function formatOrderEmailSubject(order: OrderRecord): string {
  return `[MALLVERSE Order ${order.id}] ${order.shippingName} — $${order.total.toFixed(2)} (${order.paymentSummary || 'Order Confirmed'})`;
}

export function formatOrderEmailBody(order: OrderRecord): string {
  const itemLines = order.items
    .map((item, idx) => {
      const storeName = STORES[item.product.storeId]?.name || item.product.storeId;
      const lineTotal = (item.product.price * item.quantity).toFixed(2);
      return `${idx + 1}. ${item.quantity}x ${item.product.name} [${storeName}]\n   Size: ${item.size} | Colorway: ${item.colorway} | SKU: ${item.product.sku} | $${lineTotal}`;
    })
    .join('\n\n');

  const placedDate = new Date(order.createdAt).toLocaleString();
  const lines = [
    'MALLVERSE — NEW ORDER & CUSTOMER DETAILS',
    '==================================================',
    `Order ID:        ${order.id}`,
    `Tracking Number: ${order.trackingNumber || 'Pending Assignment'}`,
    `Carrier:         ${order.carrier || 'MALLVERSE Priority Courier'}`,
    `Placed At:       ${placedDate}`,
    `Stage:           ${(order.trackingStatus || 'placed').replace(/_/g, ' ').toUpperCase()}`,
    '',
    'CUSTOMER & DELIVERY DETAILS',
    '--------------------------------------------------',
    `Customer Name:   ${order.shippingName}`,
    `Customer Email:  ${order.customerEmail || 'Not provided'}`,
    `Customer Phone:  ${order.customerPhone || 'Not provided'}`,
    `Address:         ${order.shippingAddress}`,
    order.shippingCityPostal ? `City / Postal:   ${order.shippingCityPostal}` : '',
    `Shipping Speed:  ${order.shippingTier === 'express' ? 'Express Priority Dispatch' : 'Standard Insured Dispatch'}`,
    order.deliveryNotes ? `Delivery Notes:  ${order.deliveryNotes}` : '',
    '',
    'PAYMENT SUMMARY',
    '--------------------------------------------------',
    `Method:          ${order.paymentSummary || 'Verified Checkout'}`,
    order.promoCode ? `Promo Applied:   ${order.promoCode} (-$${(order.discountAmount || 0).toFixed(2)})` : '',
    `Subtotal:        $${(order.subtotal ?? order.total).toFixed(2)}`,
    `Shipping Fee:    $${(order.shippingFee ?? 0).toFixed(2)}`,
    `Total Amount:    $${order.total.toFixed(2)}`,
    '',
    'ITEMIZED ORDER BREAKDOWN',
    '--------------------------------------------------',
    itemLines,
    '==================================================',
    `Dispatched for fulfillment notice to ${ORDER_RECIPIENT_EMAIL}`,
  ];

  return lines.filter((line) => line !== '').join('\n');
}

function encodeBase64UrlUtf8(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeMimeHeaderUtf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

export async function sendOrderEmailViaGmail(
  order: OrderRecord,
  recipient: string = ORDER_RECIPIENT_EMAIL
): Promise<{ messageId: string }> {
  const accessToken = cachedAccessToken;
  if (!accessToken) {
    throw new Error('SIGN_IN_REQUIRED');
  }

  const subject = formatOrderEmailSubject(order);
  const body = formatOrderEmailBody(order);

  const mimeMessage = [
    `To: ${recipient}`,
    `Subject: ${encodeMimeHeaderUtf8(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 7bit',
    '',
    body,
  ].join('\r\n');

  const raw = encodeBase64UrlUtf8(mimeMessage);

  const res = await fetch(
    'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ raw }),
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('TOKEN_EXPIRED');
  }

  if (!res.ok) {
    const errPayload = await res.json().catch(() => null);
    const reason =
      errPayload?.error?.message || `Gmail dispatch failed (${res.status}).`;
    throw new Error(reason);
  }

  const data = (await res.json()) as { id?: string };
  return { messageId: data.id || 'sent' };
}

export function buildMailtoFallbackHref(
  order: OrderRecord,
  recipient: string = ORDER_RECIPIENT_EMAIL
): string {
  const subject = encodeURIComponent(formatOrderEmailSubject(order));
  const body = encodeURIComponent(formatOrderEmailBody(order));
  return `mailto:${recipient}?subject=${subject}&body=${body}`;
}
