export type UKAllergen =
  | "celery"
  | "cereals_gluten"
  | "crustaceans"
  | "eggs"
  | "fish"
  | "lupin"
  | "milk"
  | "molluscs"
  | "mustard"
  | "nuts"
  | "peanuts"
  | "sesame"
  | "soya"
  | "sulphites";

export interface AllergenDefinition {
  id: UKAllergen;
  name: string;
  code: string;
  description: string;
  iconName: string;
}

export type DietaryTag =
  | "vegetarian"
  | "vegan"
  | "gluten_free"
  | "bestseller"
  | "chef_recommendation"
  | "spicy"
  | "halal"
  | "dairy_free"
  | "egg";

export interface MenuItem {
  id: string;
  venueId: string;
  name: string;
  nameMr?: string;
  description: string;
  descriptionMr?: string;
  categoryId: string;
  subCategory?: string;
  subCategoryMr?: string;
  price: number; // in local currency (₹ or £)
  vatRate: number;
  image: string;
  dietaryTags: DietaryTag[];
  allergens: UKAllergen[];
  mayContainAllergens?: UKAllergen[];
  spiceLevel?: 0 | 1 | 2 | 3;
  portionSize?: string;
  isAvailable: boolean;
  viewsCount: number;
}

export interface MenuCategory {
  id: string;
  venueId: string;
  name: string;
  nameMr?: string;
  slug: string;
  group: "HOT" | "FOOD" | "COLD";
  subCategories: string[];
  subCategoriesMr?: string[];
  description: string;
  descriptionMr?: string;
  order: number;
  isActive: boolean;
  itemCount?: number;
}

export type PlaqueType = "Table" | "Counter" | "Room" | "Entrance" | "Bar";
export type PlaqueStyle = "coffee" | "brass" | "obsidian" | "ceramic";

export interface Plaque {
  id: string;
  venueId: string;
  code: string;
  label: string;
  type: PlaqueType;
  style: PlaqueStyle;
  isActive: boolean;
  totalScans: number;
  nfcTaps: number;
  qrScans: number;
  lastScannedAt: string;
  qrPayloadUrl: string;
  tableNumber?: string;
}

export interface Venue {
  id: string;
  slug: string;
  name: string;
  nameMr?: string;
  tagline: string;
  taglineMr?: string;
  venueType: "Café & Bakery" | "Gastropub & Hearth" | "Coastal Bistro & Bar" | "Boutique Hotel Dining" | "Authentic Indian Canteen";
  city: string;
  location: string;
  locationMr?: string;
  postcode: string;
  phone: string;
  phoneNumbers?: string[];
  email: string;
  heroImage: string;
  logo: string;
  status: "Active" | "Maintenance" | "Draft";
  rating: number;
  reviewCount: number;
  googleReviewUrl: string;
  currency?: "₹" | "£";
  timings?: {
    morning: string;
    afternoon: string;
    evening: string;
    deliveryEstimate: string;
  };
  wifi: {
    ssid: string;
    password: string;
    security: "WPA2/WPA3" | "WPA2-Personal" | "Open";
    isEnabled: boolean;
  };
  socialLinks: {
    instagram?: string;
    facebook?: string;
    tiktok?: string;
    youtube?: string;
    website?: string;
  };
  loyaltyProgram: {
    name: string;
    nameMr?: string;
    targetStamps: number;
    rewardText: string;
    rewardTextMr?: string;
    rewardDescription: string;
    rewardDescriptionMr?: string;
    expiryDays: number;
    welcomeMessage: string;
    welcomeMessageMr?: string;
    appleWalletEnabled: boolean;
    googleWalletEnabled: boolean;
  };
  gamesConfig: {
    sudokuEnabled: boolean;
    defaultDifficulty: "easy" | "medium" | "hard";
  };
}

export interface GuestMember {
  id: string;
  venueId: string;
  name: string;
  email: string;
  phone?: string;
  registeredAt: string;
  currentStamps: number;
  targetStamps: number;
  rewardsRedeemed: number;
  lastVisitAt: string;
  status: "Active" | "Inactive" | "VIP";
  appleWalletAdded: boolean;
}

export interface FeedbackItem {
  id: string;
  venueId: string;
  message: string;
  hasPhoto: boolean;
  photoUrl?: string;
  submittedAt: string;
  scheduledDeliveryTime: string;
  status: "Pending" | "Scheduled" | "Delivered";
  delayHours: number;
  sentiment?: "positive" | "neutral" | "constructive";
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Admin" | "Manager" | "Staff";
  assignedVenues: string[];
  status: "Active" | "Invited";
  avatar: string;
  lastActive: string;
}

export interface AnalyticsSummary {
  totalScans: number;
  scansDelta: number;
  uniqueVisitors: number;
  visitorsDelta: number;
  menuViews: number;
  menuViewsDelta: number;
  loyaltySignups: number;
  loyaltyDelta: number;
  feedbackReceived: number;
  feedbackDelta: number;
  reviewClicks: number;
  reviewClicksDelta: number;
  qrVsNfc: { qr: number; nfc: number };
}
