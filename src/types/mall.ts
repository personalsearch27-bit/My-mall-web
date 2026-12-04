export type MallState =
  | 'INTRO_PLAYING'
  | 'FIRST_STORES_VISIBLE'
  | 'TRANSITIONING_TO_STORE'
  | 'STORE_OPEN'
  | 'MALL_RESUMED'
  | 'SECOND_STORES_VISIBLE';

export type StoreId =
  | 'thread-theory'
  | 'sole-district'
  | 'form-fable'
  | 'level-up';

export interface StoreMeta {
  id: StoreId;
  name: string;
  tagline: string;
  shortDescription: string;
  floorLabel: string;
  categories: string[];
  accentHex: string;
  secondaryHex?: string;
}

export type SvgArtKind =
  | 'jacket'
  | 'hoodie'
  | 'tee'
  | 'cargo'
  | 'overshirt'
  | 'varsity'
  | 'jersey'
  | 'thermal'
  | 'tank'
  | 'runner'
  | 'hightop'
  | 'court'
  | 'slipon'
  | 'carekit'
  | 'lamp'
  | 'vessel'
  | 'throw'
  | 'tray'
  | 'diffuser'
  | 'keyboard'
  | 'mouse'
  | 'headset'
  | 'console'
  | 'monitor';

export interface RackSwatch {
  name: string;
  hex: string;
  shadeHex: string;
  inkHex: string;
  tagLabel: string;
  filterCss?: string;
}

export interface Product {
  id: string;
  storeId: StoreId;
  name: string;
  category: string;
  price: number;
  sku: string;
  description: string;
  details: string[];
  sizes: string[];
  colorways: string[];
  rackSwatches?: RackSwatch[];
  frontGraphic?: string;
  backGraphic?: string;
  imageUrl?: string;
  svgArt: SvgArtKind;
  releaseNote?: string;
}

export interface CartItem {
  key: string;
  product: Product;
  size: string;
  colorway: string;
  quantity: number;
}

export type PaymentMethod = 'card' | 'wallet' | 'upi' | 'cod';
export type ShippingTier = 'standard' | 'express';
export type TrackingStage =
  | 'placed'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered';
export type EmailDispatchStatus =
  | 'sent_gmail'
  | 'mailto_ready'
  | 'pending'
  | 'failed';

export interface TrackingMilestone {
  stage: TrackingStage;
  label: string;
  timestamp: string;
  note: string;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  items: CartItem[];
  subtotal?: number;
  shippingFee?: number;
  discountAmount?: number;
  promoCode?: string;
  total: number;
  shippingName: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress: string;
  shippingCityPostal?: string;
  shippingTier?: ShippingTier;
  paymentMethod?: PaymentMethod;
  paymentSummary?: string;
  trackingNumber?: string;
  carrier?: string;
  trackingStatus?: TrackingStage;
  trackingHistory?: TrackingMilestone[];
  emailDispatchStatus?: EmailDispatchStatus;
  emailRecipient?: string;
  emailSentAt?: string;
  deliveryNotes?: string;
}

export interface HeroColorVariant {
  name: string;
  filterCss: string;
  swatchHex: string;
  backdropGlowHex?: string;
}

export interface HeroSlide {
  id: string;
  productId: string;
  leftWord: string;
  rightWord: string;
  subLabel: string;
  editionLabel: string;
  badgeText: string;
  inspirationCopy: string;
  cutoutImageUrl: string;
  cutoutBlend: 'dark' | 'light';
  cutoutTiltClass?: string;
  backdropGlowHex?: string;
  colorVariants: HeroColorVariant[];
}

