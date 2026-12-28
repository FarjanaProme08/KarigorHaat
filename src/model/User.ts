import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import {
  Address,
  AddressSchema,
  ImageAsset,
  ImageAssetSchema,
  LanguageCode,
  MfsAccount,
  MfsAccountSchema,
  Money,
  MoneySchema,
  NidInfo,
  NidInfoSchema,
  TwoFactorSettings,
  TwoFactorSettingsSchema,
  USER_ROLES,
  UserRole,
} from "./shared";

/* =========================================================
 * User & Profile / Artisan metadata
 * =======================================================*/

export interface UserProfile {
  avatar?: ImageAsset;
  bio?: string;
  languages?: LanguageCode[];
  dateOfBirth?: Date;
  gender?: "MALE" | "FEMALE" | "OTHER";
  primaryAddress?: Address;
  addresses?: Address[];
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    website?: string;
  };
}
const UserProfileSchema = new Schema<UserProfile>(
  {
    avatar: ImageAssetSchema,
    bio: String,
    languages: [{ type: String }],
    dateOfBirth: Date,
    gender: { type: String, enum: ["MALE", "FEMALE", "OTHER"] },
    primaryAddress: AddressSchema,
    addresses: [AddressSchema],
    socialLinks: {
      facebook: String,
      instagram: String,
      website: String,
    },
  },
  { _id: false },
);

export type AvailabilityStatus = "AVAILABLE" | "UNAVAILABLE" | "AVAILABLE_SOON";

export interface ArtisanMetadata {
  displayName?: string; // public artisan name
  headline?: string;
  craftsmanshipCategories: string[]; // e.g., ['Jamdani','Nakshi Kantha']
  craftsmanshipSubCategories?: string[]; // subcategory slugs for finer filtering
  yearsOfExperience?: number;
  isCustomOrderAvailable: boolean;
  customOrderMinBudget?: Money;
  availabilityStatus: AvailabilityStatus; // active status
  availableFrom?: Date; // when AVAILABLE_SOON, this is the date
  averageRating?: number; // denormalized
  reviewCount?: number; // denormalized
  portfolioId?: Types.ObjectId;
  isProfilePublic: boolean; // whether profile is visible publicly
}
const ArtisanMetadataSchema = new Schema<ArtisanMetadata>(
  {
    displayName: String,
    headline: String,
    craftsmanshipCategories: [{ type: String }],
    craftsmanshipSubCategories: [{ type: String }],
    yearsOfExperience: Number,
    isCustomOrderAvailable: { type: Boolean, default: false },
    customOrderMinBudget: MoneySchema,
    availabilityStatus: {
      type: String,
      enum: ["AVAILABLE", "UNAVAILABLE", "AVAILABLE_SOON"],
      default: "AVAILABLE",
    },
    availableFrom: Date,
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    portfolioId: { type: Schema.Types.ObjectId, ref: "Portfolio" },
    isProfilePublic: { type: Boolean, default: true },
  },
  { _id: false },
);



export interface IUser {
  firstName: string;
  lastName: string;
  email?: string;
  mobile?: string;
  passwordHash?: string; // if you use credentials auth
  roles: UserRole[];
  status: "PENDING_VERIFICATION" | "ACTIVE" | "SUSPENDED" | "DELETED";

  profile?: UserProfile;

  // For artisans
  artisanMetadata?: ArtisanMetadata;



  // KYC & payments
  nidInfo?: NidInfo; // required for artisans in business logic
  mfsAccounts?: MfsAccount[];

  // 2FA
  twoFactor?: TwoFactorSettings;

  // Flags
  isEmailVerified: boolean;
  isMobileVerified: boolean;
  isBlocked: boolean;

  // Commission
  commissionTier?: "standard" | "women_subsidized";
  isVerifiedWomanArtisan?: boolean;
  payoutAccountName?: string;

  // Presence
  lastSeen?: Date;
}

export type UserDocument = HydratedDocument<IUser>;

const UserSchema = new Schema<IUser>(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    mobile: {
      type: String,
    },
    passwordHash: String,
    roles: {
      type: [String],
      enum: USER_ROLES,
      default: ["BUYER"],
      index: true,
    },
    status: {
      type: String,
      enum: ["PENDING_VERIFICATION", "ACTIVE", "SUSPENDED", "DELETED"],
      default: "PENDING_VERIFICATION",
      index: true,
    },
    profile: UserProfileSchema,
    artisanMetadata: ArtisanMetadataSchema,

    nidInfo: NidInfoSchema,
    mfsAccounts: [MfsAccountSchema],
    twoFactor: TwoFactorSettingsSchema,
    isEmailVerified: { type: Boolean, default: false },
    isMobileVerified: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    commissionTier: {
      type: String,
      enum: ["standard", "women_subsidized"],
      default: "standard",
    },
    isVerifiedWomanArtisan: { type: Boolean, default: false },
    payoutAccountName: { type: String, trim: true },
    lastSeen: Date,
  },
  { timestamps: true },
);

// Basic uniqueness (sparse allows either email or mobile-only users)
UserSchema.index({ email: 1 }, { unique: true, sparse: true });
UserSchema.index({ mobile: 1 }, { unique: true, sparse: true });

// For artisan discovery
UserSchema.index(
  {
    "artisanMetadata.displayName": 1,
    "profile.primaryAddress.district": 1,
  },
  { sparse: true },
);


export const UserModel = models.User || model<IUser>("User", UserSchema);
