export type VehicleSize = "compact" | "standard" | "large" | "oversize";
export type BookingStatus = "pending" | "approved" | "declined" | "cancelled" | "completed";

export const VEHICLE_SIZES: { value: VehicleSize; label: string; hint: string }[] = [
  { value: "compact", label: "Compact", hint: "Small hatchback" },
  { value: "standard", label: "Standard", hint: "Sedan or small SUV" },
  { value: "large", label: "Large", hint: "Big SUV, ute or van" },
  { value: "oversize", label: "Oversize", hint: "Campervan or with trailer" },
];

export type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  phone_verified: boolean;
  created_at: string;
};

export type Listing = {
  id: string;
  host_id: string;
  title: string;
  description: string;
  suburb: string;
  price_per_night: number;
  vehicle_size: VehicleSize;
  spots: number;
  rules: string;
  is_active: boolean;
  event_price: number | null;
  approx_lat: number | null;
  approx_lng: number | null;
  created_at: string;
};

export type ListingPrivate = {
  listing_id: string;
  address: string;
  lat: number;
  lng: number;
  access_notes: string;
};

export type ListingPhoto = { id: string; listing_id: string; storage_path: string; sort: number };

export type SearchResult = {
  id: string;
  host_id: string;
  title: string;
  suburb: string;
  price_per_night: number;
  vehicle_size: VehicleSize;
  spots: number;
  approx_lat: number;
  approx_lng: number;
  distance_m: number;
  photo_path: string | null;
};

export type Venue = {
  id: string;
  slug: string;
  name: string;
  suburb: string;
  city: string;
  lat: number;
  lng: number;
};

export type ParkingEvent = {
  id: string;
  venue_id: string;
  name: string;
  description: string;
  starts_at: string;
  ends_at: string;
};

export type EventWithVenue = ParkingEvent & { venue: Venue };

/** Routed walk from a driveway to a venue; null fields until it has been computed. */
export type RoutedWalk = { walk_m: number | null; walk_min: number | null; ferry: boolean | null };

export type EventSearchResult = SearchResult & RoutedWalk & { event_price: number };

export type Booking = {
  id: string;
  listing_id: string;
  renter_id: string;
  start_date: string;
  end_date: string;
  vehicle_plate: string;
  message: string;
  status: BookingStatus;
  cancelled_by: string | null;
  total_price: number;
  created_at: string;
  event_id: string | null;
};

export type Review = {
  id: string;
  booking_id: string;
  author_id: string;
  subject_id: string;
  role: "host_to_renter" | "renter_to_host";
  rating: number;
  comment: string;
  created_at: string;
};

export type TrustScore = {
  user_id: string;
  score: number;
  avg_rating: number | null;
  review_count: number;
  completed_stays: number;
  cancellations: number;
  email_verified: boolean;
  phone_verified: boolean;
  has_photo: boolean;
  member_days: number;
};

export type ActionState = { error?: string; ok?: string } | undefined;
