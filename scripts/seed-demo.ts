import { config } from "dotenv";
import path from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { UserModel, type IUser } from "../src/model/User";
import { PortfolioModel } from "../src/model/Portfolio";

// Load environment variables from .env.local first, then .env
config({ path: path.resolve(process.cwd(), ".env.local") });
config({ path: path.resolve(process.cwd(), ".env") });

const DEMO_PASSWORD = "123456";

function toBdE164(phone: string): string {
  const digits = phone.trim().replace(/\s+/g, "");
  if (digits.startsWith("+880")) return digits;
  if (digits.startsWith("880")) return `+${digits}`;
  if (digits.startsWith("0")) return `+880${digits.slice(1)}`;
  return `+880${digits}`;
}

async function seedDemoUsers(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error("Missing MONGODB_URI in .env.local or .env");
  }

  await mongoose.connect(mongoUri, { bufferCommands: false });

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const now = new Date();

  const demoUsers: Array<Partial<IUser> & { email: string; mobile: string }> = [
    {
      firstName: "Farjana",
      lastName: "Prome",
      email: "karigorhaatbuyer+admin@gmail.com",
      mobile: toBdE164("01700000000"),
      roles: ["ADMIN"],
      status: "ACTIVE",
      isEmailVerified: true,
      isMobileVerified: true,
      isBlocked: false,
      commissionTier: "standard",
      isVerifiedWomanArtisan: false,
      nidInfo: {
        nidNumber: "1990000000000",
        verificationStatus: "VERIFIED",
        verifiedAt: now,
      },
      profile: {
        gender: "OTHER",
        bio: "Platform Administrator for KarigorHaat.",
        languages: ["EN", "BN"],
        primaryAddress: {
          label: "HQ",
          line1: "House 12, Road 5, Dhanmondi",
          city: "Dhaka",
          district: "Dhaka",
          postalCode: "1205",
          country: "Bangladesh",
        },
      },
    },
    {
      firstName: "Tanvir",
      lastName: "Ahmed",
      email: "karigorhaatbuyer+buyer1@gmail.com",
      mobile: toBdE164("01700000001"),
      roles: ["BUYER"],
      status: "ACTIVE",
      isEmailVerified: true,
      isMobileVerified: true,
      isBlocked: false,
      commissionTier: "standard",
      isVerifiedWomanArtisan: false,
      nidInfo: {
        nidNumber: "1991000000001",
        verificationStatus: "VERIFIED",
        verifiedAt: now,
      },
      profile: {
        gender: "MALE",
        bio: "Handicraft collector based in Dhaka.",
        languages: ["EN", "BN"],
        primaryAddress: {
          label: "Home",
          line1: "Apartment 4B, Banani Road 11",
          city: "Dhaka",
          district: "Dhaka",
          postalCode: "1213",
          country: "Bangladesh",
        },
      },
    },
    {
      firstName: "Fariha",
      lastName: "Tasnim",
      email: "karigorhaatbuyer+buyer2@gmail.com",
      mobile: toBdE164("01700000002"),
      roles: ["BUYER"],
      status: "ACTIVE",
      isEmailVerified: true,
      isMobileVerified: true,
      isBlocked: false,
      commissionTier: "standard",
      isVerifiedWomanArtisan: false,
      nidInfo: {
        nidNumber: "1992000000002",
        verificationStatus: "VERIFIED",
        verifiedAt: now,
      },
      profile: {
        gender: "FEMALE",
        bio: "Custom decor and textile enthusiast.",
        languages: ["EN", "BN"],
        primaryAddress: {
          label: "Home",
          line1: "Nasirabad Housing Society",
          city: "Chattogram",
          district: "Chattogram",
          postalCode: "4000",
          country: "Bangladesh",
        },
      },
    },
    {
      firstName: "Rafiqul",
      lastName: "Islam",
      email: "karigorhaatbuyer+artisan1@gmail.com",
      mobile: toBdE164("01700000003"),
      roles: ["ARTISAN"],
      status: "ACTIVE",
      isEmailVerified: true,
      isMobileVerified: true,
      isBlocked: false,
      commissionTier: "standard",
      isVerifiedWomanArtisan: false,
      nidInfo: {
        nidNumber: "1988000000003",
        verificationStatus: "VERIFIED",
        verifiedAt: now,
      },
      mfsAccounts: [
        {
          provider: "BKASH",
          accountNumberMasked: "017****0003",
          isPrimary: true,
          verificationStatus: "VERIFIED",
        },
      ],
      profile: {
        gender: "MALE",
        bio: "Master pottery and terracotta craft artisan from Rajshahi.",
        languages: ["BN", "EN"],
        primaryAddress: {
          label: "Workshop",
          line1: "Padma Craft Para",
          city: "Rajshahi",
          district: "Rajshahi",
          postalCode: "6000",
          country: "Bangladesh",
        },
      },
      artisanMetadata: {
        displayName: "Padma Pottery & Terracotta",
        headline: "Hand-thrown pottery & traditional terracotta vessels",
        craftsmanshipCategories: ["Pottery & Terracotta"],
        yearsOfExperience: 9,
        isCustomOrderAvailable: true,
        availabilityStatus: "AVAILABLE",
        isProfilePublic: true,
      },
    },
    {
      firstName: "Shamima",
      lastName: "Akter",
      email: "karigorhaatbuyer+artisan2@gmail.com",
      mobile: toBdE164("01700000004"),
      roles: ["ARTISAN"],
      status: "ACTIVE",
      isEmailVerified: true,
      isMobileVerified: true,
      isBlocked: false,
      commissionTier: "women_subsidized",
      isVerifiedWomanArtisan: true,
      nidInfo: {
        nidNumber: "1989000000004",
        verificationStatus: "VERIFIED",
        verifiedAt: now,
      },
      mfsAccounts: [
        {
          provider: "NAGAD",
          accountNumberMasked: "017****0004",
          isPrimary: true,
          verificationStatus: "VERIFIED",
        },
      ],
      profile: {
        gender: "FEMALE",
        bio: "Traditional Nakshi Kantha and Jamdani textile artisan.",
        languages: ["BN", "EN"],
        primaryAddress: {
          label: "Workshop",
          line1: "Sonargaon Weaving Cooperative",
          city: "Narayanganj",
          district: "Narayanganj",
          postalCode: "1440",
          country: "Bangladesh",
        },
      },
      artisanMetadata: {
        displayName: "Sonargaon Jamdani & Handloom",
        headline: "Heritage Jamdani sarees & traditional handloom textiles",
        craftsmanshipCategories: ["Jamdani & Handloom"],
        yearsOfExperience: 12,
        isCustomOrderAvailable: true,
        availabilityStatus: "AVAILABLE",
        isProfilePublic: true,
      },
    },
    {
      firstName: "Kamrul",
      lastName: "Hasan",
      email: "karigorhaatbuyer+artisan3@gmail.com",
      mobile: toBdE164("01700000005"),
      roles: ["ARTISAN"],
      status: "ACTIVE",
      isEmailVerified: true,
      isMobileVerified: true,
      isBlocked: false,
      commissionTier: "standard",
      isVerifiedWomanArtisan: false,
      nidInfo: {
        nidNumber: "1987000000005",
        verificationStatus: "VERIFIED",
        verifiedAt: now,
      },
      mfsAccounts: [
        {
          provider: "BKASH",
          accountNumberMasked: "017****0005",
          isPrimary: true,
          verificationStatus: "VERIFIED",
        },
      ],
      profile: {
        gender: "MALE",
        bio: "Traditional bamboo and cane basketry craftsman from Sylhet.",
        languages: ["BN", "EN"],
        primaryAddress: {
          label: "Workshop",
          line1: "Balaganj Craft Para",
          city: "Sylhet",
          district: "Sylhet",
          postalCode: "3100",
          country: "Bangladesh",
        },
      },
      artisanMetadata: {
        displayName: "Sylhet Bamboo & Cane Craft",
        headline: "Handwoven bamboo baskets, mats & cane home decor",
        craftsmanshipCategories: ["Bamboo & Cane Craft"],
        yearsOfExperience: 10,
        isCustomOrderAvailable: true,
        availabilityStatus: "AVAILABLE",
        isProfilePublic: true,
      },
    },
  ];

  for (const account of demoUsers) {
    // Clear conflicting mobile if held by an unrelated older document
    await UserModel.updateMany(
      { mobile: account.mobile, email: { $ne: account.email } },
      { $unset: { mobile: "" } },
    );

    const doc = await UserModel.findOneAndUpdate(
      { email: account.email },
      { $set: { ...account, passwordHash } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    console.log(
      `Upserted ${doc.roles.join(",")} | ${doc.email} | ${doc.mobile} (id: ${doc._id})`,
    );
  }

  // Normalize any legacy seeded artisan names in existing MongoDB records
  const legacyReplacements = [
    {
      pattern: /istiak/i,
      firstName: "Rafiqul",
      lastName: "Islam",
      displayName: "Rafiqul Islam - Pottery & Terracotta",
      craft: "Pottery & Terracotta",
    },
    {
      pattern: /jotee|joy/i,
      firstName: "Shamima",
      lastName: "Akter",
      displayName: "Shamima Akter - Jamdani & Handloom",
      craft: "Jamdani & Handloom",
    },
    {
      pattern: /sabid/i,
      firstName: "Kamrul",
      lastName: "Hasan",
      displayName: "Kamrul Hasan - Bamboo & Cane Craft",
      craft: "Bamboo & Cane Craft",
    },
  ];

  for (const item of legacyReplacements) {
    const legacyUsers = await UserModel.find({
      $or: [
        { firstName: item.pattern },
        { lastName: item.pattern },
        { "artisanMetadata.displayName": item.pattern },
      ],
    });

    for (const legacyUser of legacyUsers) {
      legacyUser.firstName = item.firstName;
      legacyUser.lastName = item.lastName;
      if (legacyUser.artisanMetadata) {
        legacyUser.artisanMetadata.displayName = item.displayName;
        if (!legacyUser.artisanMetadata.craftsmanshipCategories?.length) {
          legacyUser.artisanMetadata.craftsmanshipCategories = [item.craft];
        }
      }
      await legacyUser.save();

      await PortfolioModel.updateMany(
        { artisan: legacyUser._id },
        {
          $set: {
            title: item.displayName,
            metaTitle: `${item.firstName} ${item.lastName} - Artisan Portfolio`,
          },
        },
      );
    }
  }
}

seedDemoUsers()
  .then(async () => {
    await mongoose.disconnect();
    console.log("Demo accounts seeded successfully.");
    process.exit(0);
  })
  .catch(async (err) => {
    console.error("Failed to seed demo accounts:", err);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
