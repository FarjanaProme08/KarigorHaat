import { VALIDATION_PATTERNS, ERROR_MESSAGES } from "./constants";
import { z } from "zod";

export type Language = "en" | "bn";

export interface ValidationResult {
  isValid: boolean;
  error?: {
    en: string;
    bn: string;
  };
}

/**
 * Validate email format
 */
export function validateEmail(email: string): ValidationResult {
  const isValid = VALIDATION_PATTERNS.EMAIL.test(email.trim());
  return {
    isValid,
    error: isValid ? undefined : ERROR_MESSAGES.INVALID_EMAIL,
  };
}

/**
 * Validate Bangladesh mobile number
 * Accepts: 01XXXXXXXXX or +8801XXXXXXXXX
 */
export function validateMobile(mobile: string): ValidationResult {
  const cleaned = mobile.trim().replace(/\s/g, "");
  const isValid = VALIDATION_PATTERNS.BD_MOBILE.test(cleaned);
  return {
    isValid,
    error: isValid ? undefined : ERROR_MESSAGES.INVALID_MOBILE,
  };
}

/**
 * Normalize Bangladesh mobile number to E.164 format (+8801XXXXXXXXX)
 */
export function normalizeMobile(mobile: string): string {
  let cleaned = mobile.trim().replace(/\s/g, "");

  // Remove leading 0 if present
  if (cleaned.startsWith("0")) {
    cleaned = cleaned.substring(1);
  }

  // Remove +880 if present
  if (cleaned.startsWith("+880")) {
    cleaned = cleaned.substring(4);
  } else if (cleaned.startsWith("880")) {
    cleaned = cleaned.substring(3);
  }

  // Add +880 prefix
  return `+880${cleaned}`;
}

/**
 * Validate NID number (10, 13, or 17 digits)
 */
export function validateNID(nid: string): ValidationResult {
  const cleaned = nid.trim().replace(/\s/g, "");
  const isValid = VALIDATION_PATTERNS.NID.test(cleaned);
  return {
    isValid,
    error: isValid ? undefined : ERROR_MESSAGES.INVALID_NID,
  };
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): ValidationResult {
  const isValid = VALIDATION_PATTERNS.PASSWORD.test(password);
  return {
    isValid,
    error: isValid ? undefined : ERROR_MESSAGES.INVALID_PASSWORD,
  };
}

/**
 * Validate password confirmation
 */
export function validatePasswordMatch(
  password: string,
  confirmPassword: string,
): ValidationResult {
  const isValid = password === confirmPassword;
  return {
    isValid,
    error: isValid ? undefined : ERROR_MESSAGES.PASSWORD_MISMATCH,
  };
}

/**
 * Validate required field
 */
export function validateRequired(value: string): ValidationResult {
  const isValid = value.trim().length > 0;
  return {
    isValid,
    error: isValid ? undefined : ERROR_MESSAGES.REQUIRED_FIELD,
  };
}

/**
 * Validate file size
 */
export function validateFileSize(
  file: File,
  maxSize: number,
): ValidationResult {
  const isValid = file.size <= maxSize;
  return {
    isValid,
    error: isValid ? undefined : ERROR_MESSAGES.FILE_TOO_LARGE,
  };
}

/**
 * Validate file type
 */
export function validateFileType(
  file: File,
  allowedTypes: string[],
): ValidationResult {
  const isValid = allowedTypes.includes(file.type);
  return {
    isValid,
    error: isValid ? undefined : ERROR_MESSAGES.INVALID_FILE_TYPE,
  };
}

/**
 * Get error message in specific language
 */
export function getErrorMessage(
  error: { en: string; bn: string } | undefined,
  lang: Language = "en",
): string | undefined {
  return error?.[lang];
}

export const BilingualTextSchema = z.object({
  en: z.string().min(1, "English text is required"),
  bn: z.string().optional(),
});

export const ImageAssetInputSchema = z.object({
  url: z.string().url(),
  thumbnailUrl: z.string().url().optional(),
  mediumUrl: z.string().url().optional(),
  publicId: z.string().optional(),
  alt: z.string().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
});

export const CreateWorkSchema = z.object({
  title: BilingualTextSchema,
  description: z
    .object({
      en: z.string().optional(),
      bn: z.string().optional(),
    })
    .optional(),
  category: z.string().optional(),
  images: z
    .array(ImageAssetInputSchema)
    .min(1, "At least one image is required"),
  completionDate: z.string().or(z.date()).optional(),
  materials: z.array(z.string()).optional(),
  dimensions: z.string().optional(),
  price: z.number().positive().optional(),
  isPublished: z.boolean().default(true),
});

export const UpdateWorkSchema = CreateWorkSchema.partial();

export const UpdatePortfolioSchema = z.object({
  bio: z
    .object({
      en: z.string().optional(),
      bn: z.string().optional(),
    })
    .optional(),
  slug: z
    .string()
    .min(3, "Slug must be at least 3 characters")
    .max(50, "Slug must be less than 50 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers, and hyphens",
    )
    .optional(),
  isPublic: z.boolean().optional(),
  heroImage: ImageAssetInputSchema.optional(),
  metaTitle: z.string().max(60).optional(),
  metaDescription: z.string().max(160).optional(),
  headline: z.string().max(100).optional(),
  craftsmanshipCategories: z.array(z.string()).optional(),
});

export const CreateReviewSchema = z.object({
  subjectId: z.string().min(1, "Subject ID is required"),
  subjectType: z.enum(["PRODUCT", "ARTISAN", "CUSTOM_ORDER"]),
  orderId: z.string().optional(),
  rating: z.number().min(1).max(5),
  title: z
    .object({
      en: z.string().optional(),
      bn: z.string().optional(),
    })
    .optional(),
  comment: z
    .object({
      en: z.string().optional(),
      bn: z.string().optional(),
    })
    .optional(),
});

export const RespondToReviewSchema = z.object({
  responseText: z.string().min(1, "Response text is required"),
});

export const ReorderWorksSchema = z.object({
  workIds: z.array(z.string()).min(1, "At least one work ID is required"),
});

// Profile Management Schemas

export const AddressSchema = z.object({
  label: z.string().optional(),
  line1: z.string().min(1, "Address line 1 is required"),
  line2: z.string().optional(),
  city: z.string().optional(),
  district: z.string().min(1, "District is required"),
  postalCode: z.string().optional(),
  country: z.string().default("Bangladesh"),
});

export const SocialLinksSchema = z.object({
  facebook: z.string().url("Invalid Facebook URL").optional().or(z.literal("")),
  instagram: z
    .string()
    .url("Invalid Instagram URL")
    .optional()
    .or(z.literal("")),
  website: z.string().url("Invalid website URL").optional().or(z.literal("")),
});

export const UpdateProfileSchema = z.object({
  firstName: z
    .string()
    .min(1, "First name is required")
    .max(50, "First name is too long")
    .optional(),
  lastName: z
    .string()
    .min(1, "Last name is required")
    .max(50, "Last name is too long")
    .optional(),
  bio: z.string().max(500, "Bio must be less than 500 characters").optional(),
  avatar: ImageAssetInputSchema.optional(),
  dateOfBirth: z.string().or(z.date()).optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  primaryAddress: AddressSchema.optional(),
  addresses: z.array(AddressSchema).optional(),
  socialLinks: SocialLinksSchema.optional(),
});

export const UpdateArtisanMetadataSchema = z.object({
  displayName: z
    .string()
    .min(1, "Display name is required")
    .max(100, "Display name is too long")
    .optional(),
  headline: z
    .string()
    .max(200, "Headline must be less than 200 characters")
    .optional(),
  craftsmanshipCategories: z
    .array(z.string())
    .min(1, "At least one category is required")
    .optional(),
  yearsOfExperience: z
    .number()
    .min(0, "Years of experience cannot be negative")
    .max(100, "Invalid years of experience")
    .optional(),
  isCustomOrderAvailable: z.boolean().optional(),
  customOrderMinBudget: z
    .object({
      amount: z.number().min(0, "Amount must be positive"),
      currency: z.enum(["BDT", "USD"]).default("BDT"),
    })
    .optional(),
  availabilityStatus: z
    .enum(["AVAILABLE", "UNAVAILABLE", "AVAILABLE_SOON"])
    .optional(),
  availableFrom: z.string().optional(),
});

// Product Management Schemas

export const CreateProductSchema = z.object({
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title is too long"),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description is too long"),
  category: z.string().min(1, "Category is required"),
  tags: z.array(z.string()).optional(),
  language: z.enum(["BN", "EN", "BN_EN"]).optional(),
  price: z.object({
    amount: z.number().positive("Price must be greater than 0"),
    currency: z.enum(["BDT", "USD"]).default("BDT"),
  }),
  stockQuantity: z.number().int().min(0, "Stock cannot be negative").default(0),
  manageStock: z.boolean().default(true),
  images: z
    .array(ImageAssetInputSchema)
    .min(1, "At least one product image is required"),
  location: z.object({
    district: z.string().min(1, "District is required"),
    city: z.string().optional(),
  }),
  status: z.enum(["DRAFT", "ACTIVE", "INACTIVE"]).default("DRAFT"),
  isCustomOrderEnabled: z.boolean().default(false),
  attributes: z.record(z.string(), z.unknown()).optional(),
});

export const UpdateProductSchema = CreateProductSchema.partial();

export const ProductQuerySchema = z.object({
  status: z.enum(["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"]).optional(),
  category: z.string().optional(),
  district: z.string().optional(),
  artisanId: z.string().optional(),
  search: z.string().optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
  my: z.string().optional(),
});

export const CreateOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "Product ID is required"),
        quantity: z.number().int().positive("Quantity must be positive"),
        productType: z.enum(["REGULAR"]).optional().default("REGULAR"),

      }),
    )
    .min(1, "At least one item is required"),
  shippingAddress: AddressSchema,
  buyerPhone: z.string().optional(),
  couponCode: z.string().max(50, "Coupon code is too long").optional(),
});

// Coupon Management Schemas

export const CreateCouponSchema = z.object({
  code: z
    .string()
    .min(3, "Code must be at least 3 characters")
    .max(30, "Code is too long")
    .regex(
      /^[A-Z0-9_-]+$/i,
      "Code can only contain letters, numbers, hyphens, and underscores",
    ),
  type: z.enum(["PERCENTAGE", "FIXED"]),
  value: z.number().positive("Value must be greater than 0"),
  minOrderAmount: z.number().min(0).optional(),
  maxDiscount: z.number().min(0).optional(),
  validFrom: z.string().or(z.date()),
  validUntil: z.string().or(z.date()),
  usageLimit: z.number().int().positive().optional(),
  perUserLimit: z.number().int().positive().default(1),
  scope: z.enum(["PLATFORM", "ARTISAN"]),
  artisanId: z.string().optional(),

  costBearer: z.enum(["PLATFORM", "SELLER"]).default("SELLER"),
  applicableCategories: z.array(z.string()).optional(),
  applicableProducts: z.array(z.string()).optional(),
  description: z.string().max(300).optional(),
});

export const UpdateCouponSchema = CreateCouponSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const ValidateCouponSchema = z.object({
  code: z.string().min(1, "Coupon code is required"),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1, "At least one item is required"),
});
