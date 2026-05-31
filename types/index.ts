export type UserRole = 'user' | 'driver' | 'admin';

export type VerificationStatus = 'pending' | 'under_review' | 'verified' | 'rejected';

export type ErrandCategory =
  | 'package_delivery'
  | 'personal_errand'
  | 'grocery_run'
  | 'airport_trip'
  | 'moving'
  | 'other';

export type ErrandStatus =
  | 'open'
  | 'offers_received'
  | 'assigned'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'expired';

export type OfferStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn' | 'expired';

export type DeliveryStatus =
  | 'accepted'
  | 'driver_heading_to_pickup'
  | 'arrived_at_pickup'
  | 'picked_up'
  | 'in_transit'
  | 'arrived_at_dropoff'
  | 'delivered'
  | 'cancelled'
  | 'failed';

export type TransactionType = 'payment' | 'refund' | 'payout' | 'adjustment';
export type TransactionStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'refunded';
export type PackageSize = 'small' | 'medium' | 'large' | 'extra_large';
export type VehicleType = 'bicycle' | 'motorcycle' | 'car' | 'van' | 'truck';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  push_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface DriverProfile {
  id: string;
  vehicle_type: VehicleType;
  vehicle_make: string | null;
  vehicle_model: string | null;
  license_plate: string | null;
  drivers_license_url: string | null;
  vehicle_registration_url: string | null;
  profile_photo_url: string | null;
  verification_status: VerificationStatus;
  rejection_reason: string | null;
  bio: string | null;
  is_available: boolean;
  rating_avg: number;
  total_trips: number;
  total_earnings: number;
  current_lat: number | null;
  current_lng: number | null;
  last_location_update: string | null;
  created_at: string;
  updated_at: string;
  profile?: Profile;
}

export interface Errand {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: ErrandCategory;
  pickup_address: string;
  pickup_lat: number | null;
  pickup_lng: number | null;
  pickup_unit: string | null;
  delivery_address: string;
  delivery_lat: number | null;
  delivery_lng: number | null;
  delivery_unit: string | null;
  distance_miles: number | null;
  package_size: PackageSize | null;
  weight_lbs: number | null;
  suggested_price: number | null;
  photos: string[] | null;
  special_instructions: string | null;
  deadline: string | null;
  status: ErrandStatus;
  assigned_driver_id: string | null;
  agreed_price: number | null;
  offer_count: number;
  created_at: string;
  updated_at: string;
  user?: Profile;
  assigned_driver?: Profile;
  offers?: ErrandOffer[];
  active_delivery?: Delivery;
}

export interface ErrandOffer {
  id: string;
  errand_id: string;
  driver_id: string;
  proposed_price: number;
  message: string | null;
  eta_minutes: number | null;
  status: OfferStatus;
  created_at: string;
  updated_at: string;
  driver?: Profile & { driver_profile?: DriverProfile };
  errand?: Errand;
}

export interface Delivery {
  id: string;
  errand_id: string;
  driver_id: string;
  user_id: string;
  agreed_price: number;
  tracking_code: string;
  status: DeliveryStatus;
  driver_lat: number | null;
  driver_lng: number | null;
  pickup_photo_url: string | null;
  delivery_photo_url: string | null;
  driver_notes: string | null;
  started_at: string | null;
  picked_up_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
  errand?: Errand;
  driver?: Profile & { driver_profile?: DriverProfile };
  user?: Profile;
}

export interface Review {
  id: string;
  delivery_id: string;
  errand_id: string;
  reviewer_id: string;
  reviewee_id: string;
  reviewer_role: 'user' | 'driver';
  rating: number;
  comment: string | null;
  created_at: string;
  reviewer?: Profile;
  reviewee?: Profile;
}

export interface Transaction {
  id: string;
  delivery_id: string | null;
  errand_id: string | null;
  user_id: string;
  driver_id: string | null;
  amount: number;
  platform_fee: number;
  driver_earnings: number | null;
  type: TransactionType;
  status: TransactionStatus;
  payment_method: string | null;
  payment_reference: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  user?: Profile;
  driver?: Profile;
  delivery?: Delivery;
  errand?: Errand;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  data: Record<string, unknown> | null;
  is_read: boolean;
  created_at: string;
}

export type NotificationCategory =
  | 'offers'
  | 'offer_updates'
  | 'delivery_updates'
  | 'messages'
  | 'verification'
  | 'payments'
  | 'account'
  | 'marketing';

export type NotificationChannel = 'in_app' | 'push' | 'sms' | 'email';

export type NotificationChannelMap = Record<NotificationChannel, boolean>;

export interface NotificationPreferences {
  user_id: string;
  channels: Record<NotificationCategory, NotificationChannelMap>;
  push_enabled: boolean;
  sms_enabled: boolean;
  email_enabled: boolean;
  updated_at: string;
}

export interface Message {
  id: string;
  delivery_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  sender?: Profile;
}

export interface AdminStats {
  total_users: number;
  total_drivers: number;
  verified_drivers: number;
  pending_verifications: number;
  open_errands: number;
  active_deliveries: number;
  completed_today: number;
  revenue_today: number;
  revenue_total: number;
}

export interface CreateErrandInput {
  title: string;
  description?: string;
  category: ErrandCategory;
  pickup_address: string;
  pickup_lat?: number;
  pickup_lng?: number;
  pickup_unit?: string;
  delivery_address: string;
  delivery_lat?: number;
  delivery_lng?: number;
  delivery_unit?: string;
  package_size?: PackageSize;
  weight_lbs?: number;
  suggested_price?: number;
  photos?: string[];
  special_instructions?: string;
  deadline?: string;
}

export interface CreateOfferInput {
  errand_id: string;
  proposed_price: number;
  message?: string;
  eta_minutes?: number;
}

export interface CreateReviewInput {
  delivery_id: string;
  errand_id: string;
  reviewee_id: string;
  rating: number;
  comment?: string;
}
