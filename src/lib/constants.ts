// Bangladesh Districts (all 64 districts)
export const BD_DISTRICTS = [
  "Dhaka",
  "Faridpur",
  "Gazipur",
  "Gopalganj",
  "Jamalpur",
  "Kishoreganj",
  "Madaripur",
  "Manikganj",
  "Munshiganj",
  "Mymensingh",
  "Narayanganj",
  "Narsingdi",
  "Netrokona",
  "Rajbari",
  "Shariatpur",
  "Sherpur",
  "Tangail",
  "Bogra",
  "Joypurhat",
  "Naogaon",
  "Natore",
  "Chapainawabganj",
  "Pabna",
  "Rajshahi",
  "Sirajganj",
  "Dinajpur",
  "Gaibandha",
  "Kurigram",
  "Lalmonirhat",
  "Nilphamari",
  "Panchagarh",
  "Rangpur",
  "Thakurgaon",
  "Habiganj",
  "Moulvibazar",
  "Sunamganj",
  "Sylhet",
  "Bagerhat",
  "Chuadanga",
  "Jessore",
  "Jhenaidah",
  "Khulna",
  "Kushtia",
  "Magura",
  "Meherpur",
  "Narail",
  "Satkhira",
  "Barisal",
  "Bhola",
  "Jhalokati",
  "Patuakhali",
  "Pirojpur",
  "Barguna",
  "Bandarban",
  "Brahmanbaria",
  "Chandpur",
  "Chittagong",
  "Comilla",
  "Cox's Bazar",
  "Feni",
  "Khagrachhari",
  "Lakshmipur",
  "Noakhali",
  "Rangamati",
] as const;

// Craft Categories (traditional Bangladeshi crafts)
export const CRAFT_CATEGORIES = [
  "Jamdani Weaving",
  "Nakshi Kantha Embroidery",
  "Pottery & Ceramics",
  "Bamboo & Cane Work",
  "Wood Carving",
  "Brass & Metal Work",
  "Shital Pati (Mat Weaving)",
  "Silk Weaving",
  "Jewelry Making",
  "Leather Crafts",
  "Handloom Textiles",
  "Block Printing",
  "Terracotta",
  "Conch Shell Crafts",
  "Palm Leaf Crafts",
  "Other Handicrafts",
] as const;

// MFS Providers
export const MFS_PROVIDERS = [
  { value: "BKASH", label: "bKash" },
  { value: "NAGAD", label: "Nagad" },
  { value: "ROCKET", label: "Rocket" },
  { value: "UPAY", label: "Upay" },
  { value: "OTHER", label: "Other" },
] as const;

// Validation Patterns
export const VALIDATION_PATTERNS = {
  // Bangladesh phone: 01XXXXXXXXX (11 digits) or +8801XXXXXXXXX (14 chars)
  BD_MOBILE: /^(?:\+?880|0)?1[3-9]\d{8}$/,
  // E.164 format
  E164_PHONE: /^\+[1-9]\d{1,14}$/,
  // Email (simple pattern)
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  // NID: 10, 13, or 17 digits
  NID: /^\d{10}$|^\d{13}$|^\d{17}$/,
  // Password: min 6 characters
  PASSWORD: /^.{6,}$/,
} as const;

// Error Messages (English & Bengali)
export const ERROR_MESSAGES = {
  INVALID_EMAIL: {
    en: "Please enter a valid email address",
    bn: "অনুগ্রহ করে একটি বৈধ ইমেইল ঠিকানা লিখুন",
  },
  INVALID_MOBILE: {
    en: "Please enter a valid Bangladesh mobile number (e.g., 01XXXXXXXXX)",
    bn: "অনুগ্রহ করে একটি বৈধ বাংলাদেশী মোবাইল নম্বর লিখুন (যেমন: ০১XXXXXXXXX)",
  },
  INVALID_NID: {
    en: "NID must be 10, 13, or 17 digits",
    bn: "এনআইডি অবশ্যই ১০, ১৩, অথবা ১৭ সংখ্যার হতে হবে",
  },
  INVALID_PASSWORD: {
    en: "Password must be at least 6 characters",
    bn: "পাসওয়ার্ড অবশ্যই কমপক্ষে ৬ অক্ষরের হতে হবে",
  },
  PASSWORD_MISMATCH: {
    en: "Passwords do not match",
    bn: "পাসওয়ার্ড মিলছে না",
  },
  REQUIRED_FIELD: {
    en: "This field is required",
    bn: "এই ফিল্ডটি আবশ্যক",
  },
  USER_EXISTS: {
    en: "User with this email or mobile already exists",
    bn: "এই ইমেইল বা মোবাইল নম্বর দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট আছে",
  },
  INVALID_CREDENTIALS: {
    en: "Invalid email/mobile or password",
    bn: "ভুল ইমেইল/মোবাইল অথবা পাসওয়ার্ড",
  },
  USER_NOT_FOUND: {
    en: "User not found",
    bn: "ব্যবহারকারী পাওয়া যায়নি",
  },
  MFS_REQUIRED: {
    en: "MFS-linked mobile number required for payments",
    bn: "পেমেন্টের জন্য এমএফএস-লিঙ্কড মোবাইল নম্বর প্রয়োজন",
  },
  NID_REQUIRED: {
    en: "NID information is required for artisan registration",
    bn: "কারিগর নিবন্ধনের জন্য এনআইডি তথ্য আবশ্যক",
  },
  FILE_TOO_LARGE: {
    en: "File size must be less than 5MB",
    bn: "ফাইলের আকার ৫এমবি-এর কম হতে হবে",
  },
  INVALID_FILE_TYPE: {
    en: "Only JPG, PNG, and PDF files are allowed",
    bn: "শুধুমাত্র JPG, PNG, এবং PDF ফাইল অনুমোদিত",
  },
} as const;

// File Upload Constraints
export const FILE_UPLOAD = {
  MAX_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ["image/jpeg", "image/jpg", "image/png", "application/pdf"],
  ALLOWED_EXTENSIONS: [".jpg", ".jpeg", ".png", ".pdf"],
} as const;

// ─── Shipping Fee Configuration ───
// Districts grouped by division / proximity for shipping rate tiers

/** Dhaka-area districts: lower shipping cost */
const DHAKA_DIVISION_DISTRICTS = [
  "Dhaka",
  "Faridpur",
  "Gazipur",
  "Gopalganj",
  "Kishoreganj",
  "Madaripur",
  "Manikganj",
  "Munshiganj",
  "Mymensingh",
  "Narayanganj",
  "Narsingdi",
  "Netrokona",
  "Rajbari",
  "Shariatpur",
  "Sherpur",
  "Tangail",
  "Jamalpur",
];

export const SHIPPING_CONFIG = {
  /** Shipping fee for Dhaka division districts (BDT) */
  DHAKA_FEE: 60,
  /** Shipping fee for other divisions (BDT) */
  OTHER_FEE: 120,
  /** Default fallback fee (BDT) */
  DEFAULT_FEE: 100,
  /** Free shipping threshold (BDT, 0 = disabled) */
  FREE_SHIPPING_THRESHOLD: 0,
} as const;

/**
 * Calculate shipping fee based on the destination district.
 * Returns amount in BDT.
 */
export function getShippingFee(district: string, orderTotal?: number): number {
  // Free shipping if above threshold (when enabled)
  if (
    SHIPPING_CONFIG.FREE_SHIPPING_THRESHOLD > 0 &&
    orderTotal &&
    orderTotal >= SHIPPING_CONFIG.FREE_SHIPPING_THRESHOLD
  ) {
    return 0;
  }

  if (DHAKA_DIVISION_DISTRICTS.includes(district)) {
    return SHIPPING_CONFIG.DHAKA_FEE;
  }

  // Known district from the BD_DISTRICTS list = other division rate
  if (BD_DISTRICTS.includes(district as any)) {
    return SHIPPING_CONFIG.OTHER_FEE;
  }

  return SHIPPING_CONFIG.DEFAULT_FEE;
}
