import { config } from "dotenv";
import path from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { UserModel, type IUser } from "../src/model/User";
import { PortfolioModel } from "../src/model/Portfolio";
import { PortfolioWork } from "../src/model/PortfolioWork";
import { ProductModel } from "../src/model/Product";
import { CategoryModel } from "../src/model/Category";
import { GigModel } from "../src/model/Gig";
import {
  getFallbackProductImage,
  isInvalidOrPlaceholderImageUrl,
  resolveServiceImage,
} from "../src/lib/media";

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
        displayName: "Matir Chhoa Pottery",
        headline: "Hand-thrown pottery & traditional terracotta vessels",
        craftsmanshipCategories: ["Terracotta & Pottery"],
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
        displayName: "Sonargaon Tant Ghar",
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
        displayName: "Sylhet Bet & Bash",
        headline: "Handwoven bamboo baskets, mats & cane home decor",
        craftsmanshipCategories: ["Bamboo & Cane Craft"],
        yearsOfExperience: 10,
        isCustomOrderAvailable: true,
        availabilityStatus: "AVAILABLE",
        isProfilePublic: true,
      },
    },
  ];

  const upsertedUsers = new Map<string, any>();

  for (const account of demoUsers) {
    // Clear conflicting mobile if held by an unrelated older document
    await UserModel.updateMany(
      { mobile: account.mobile, email: { $ne: account.email } },
      { $unset: { mobile: "" } },
    );

    const doc = await UserModel.findOneAndUpdate(
      { email: account.email },
      {
        $set: {
          ...account,
          shopName:
            account.email === "karigorhaatbuyer+admin@gmail.com"
              ? "KarigorHaat HQ"
              : account.artisanMetadata?.displayName,
          coverImage:
            account.email === "karigorhaatbuyer+artisan1@gmail.com"
              ? "/images/artisans/pottery-cover.jpg"
              : account.email === "karigorhaatbuyer+artisan2@gmail.com"
                ? "/images/artisans/jamdani-cover.jpg"
                : account.email === "karigorhaatbuyer+artisan3@gmail.com"
                  ? "/images/artisans/bamboo-cover.jpg"
                  : account.email === "karigorhaatbuyer+admin@gmail.com"
                    ? "/images/artisans/kantha-cover.jpg"
                    : undefined,
          passwordHash,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, strict: false },
    );

    upsertedUsers.set(account.email, doc);
    console.log(
      `Upserted ${doc.roles.join(",")} | ${doc.email} | ${doc.mobile} (id: ${doc._id})`,
    );
  }

  // Upsert public artisan portfolios so all demo artisans appear on /artisans & /[slug]
  const artisanPortfolios = [
    {
      email: "karigorhaatbuyer+artisan1@gmail.com",
      slug: "rafiqul-islam",
      shopName: "Matir Chhoa Pottery",
      title: "Matir Chhoa Pottery — Rafiqul Islam",
      summary: "Hand-thrown Rajshahi clay pottery, terracotta vases, and traditional vessels.",
      heroImage: {
        url: "/images/artisans/pottery-cover.jpg",
        alt: "Matir Chhoa Pottery — Terracotta & Pottery",
      },
      skills: ["Terracotta & Pottery", "Clay Wheel Throwing", "Terracotta Etching"],
      averageRating: 4.9,
      reviewCount: 28,
      district: "Rajshahi",
      products: [
        {
          title: "Rajshahi Hand-Thrown Terracotta Vase Duo",
          description: "Sun-dried and kiln-fired Rajshahi red terracotta vases finished with hand-etched geometric bands.",
          category: "Pottery & Ceramics",
          price: 1250,
          stockQuantity: 18,
          image: "/images/products/pottery-terracotta.jpg",
          tags: ["terracotta", "pottery", "rajshahi", "handmade"],
        },
        {
          title: "Traditional Glazed Earthenware Serving Bowl Set",
          description: "Set of three rustic earthenware bowls shaped on a traditional potter wheel for everyday dining or decor.",
          category: "Pottery & Ceramics",
          price: 950,
          stockQuantity: 24,
          image: "/images/services/pottery-ceramics.jpg",
          tags: ["pottery", "clay", "tableware", "terracotta"],
        },
      ],
    },
    {
      email: "karigorhaatbuyer+artisan2@gmail.com",
      slug: "shamima-akter",
      shopName: "Sonargaon Tant Ghar",
      title: "Sonargaon Tant Ghar — Shamima Akter",
      summary: "Authentic Dhaka Jamdani sarees, handloom textiles, and Nakshi Kantha embroidery from Sonargaon.",
      heroImage: {
        url: "/images/artisans/jamdani-cover.jpg",
        alt: "Sonargaon Tant Ghar — Jamdani & Handloom",
      },
      skills: ["Jamdani & Handloom", "Nakshi Kantha Embroidery", "Handloom Pit Weaving"],
      averageRating: 5.0,
      reviewCount: 34,
      district: "Narayanganj",
      products: [
        {
          title: "Dhaka Indigo & Cream Jamdani Muslin Saree",
          description: "Handwoven 84-count fine muslin Jamdani saree featuring classic floral and geometric motifs from Sonargaon.",
          category: "Jamdani Weaving",
          price: 9800,
          stockQuantity: 7,
          image: "/images/products/jamdani-handloom.jpg",
          tags: ["jamdani", "handloom", "saree", "muslin"],
        },
        {
          title: "Hand-Stitched Sonargaon Nakshi Kantha Throw Quilt",
          description: "Intricate running-stitch cotton Nakshi Kantha quilt crafted with traditional folk heritage borders.",
          category: "Nakshi Kantha Embroidery",
          price: 3400,
          stockQuantity: 12,
          image: "/images/products/nakshi-kantha.jpg",
          tags: ["nakshi kantha", "embroidery", "handloom"],
        },
      ],
    },
    {
      email: "karigorhaatbuyer+artisan3@gmail.com",
      slug: "kamrul-hasan",
      shopName: "Sylhet Bet & Bash",
      title: "Sylhet Bet & Bash — Kamrul Hasan",
      summary: "Eco-friendly woven bamboo baskets, cane serving trays, and handcrafted home decor from Sylhet.",
      heroImage: {
        url: "/images/artisans/bamboo-cover.jpg",
        alt: "Sylhet Bet & Bash — Bamboo & Cane Craft",
      },
      skills: ["Bamboo & Cane Craft", "Rattan Basketry", "Cane Home Decor"],
      averageRating: 4.8,
      reviewCount: 19,
      district: "Sylhet",
      products: [
        {
          title: "Sylhet Handwoven Bamboo Storage Basket Set",
          description: "Three-piece nesting golden bamboo storage baskets with braided rim detailing for home organization.",
          category: "Bamboo & Cane Work",
          price: 1650,
          stockQuantity: 15,
          image: "/images/products/bamboo-cane.jpg",
          tags: ["bamboo", "cane", "basket", "sylhet"],
        },
        {
          title: "Braided Natural Cane Serving Tray & Jute Organizer",
          description: "Sturdy handcrafted cane serving tray paired with hand-stitched golden jute and leather accents.",
          category: "Bamboo & Cane Work",
          price: 1350,
          stockQuantity: 20,
          image: "/images/products/jute-leather.svg",
          tags: ["cane", "jute", "tray", "handmade"],
        },
      ],
    },
  ];

  for (const entry of artisanPortfolios) {
    const artisanUser = upsertedUsers.get(entry.email);
    if (!artisanUser) continue;

    const portfolio = await PortfolioModel.findOneAndUpdate(
      { artisan: artisanUser._id },
      {
        $set: {
          artisan: artisanUser._id,
          slug: entry.slug,
          title: entry.title,
          summary: entry.summary,
          metaTitle: `${artisanUser.firstName} ${artisanUser.lastName} — Artisan Portfolio`,
          metaDescription: entry.summary,
          heroImage: entry.heroImage,
          skills: entry.skills,
          isPublic: true,
          averageRating: entry.averageRating,
          reviewCount: entry.reviewCount,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    await UserModel.updateOne(
      { _id: artisanUser._id },
      {
        $set: {
          "artisanMetadata.portfolioId": portfolio._id,
          "artisanMetadata.averageRating": entry.averageRating,
          "artisanMetadata.reviewCount": entry.reviewCount,
        },
      },
    );

    for (const prod of entry.products) {
      await ProductModel.findOneAndUpdate(
        { artisan: artisanUser._id, title: prod.title },
        {
          $set: {
            artisan: artisanUser._id,
            type: "READY_MADE",
            title: prod.title,
            description: prod.description,
            category: prod.category,
            tags: prod.tags,
            language: "EN",
            price: { amount: prod.price, currency: "BDT" },
            stockQuantity: prod.stockQuantity,
            manageStock: true,
            images: [{ url: prod.image, alt: prod.title }],
            status: "ACTIVE",
            isCustomOrderEnabled: true,
            isDeleted: false,
            location: { district: entry.district, city: entry.district },
            averageRating: entry.averageRating,
            reviewCount: Math.max(4, Math.floor(entry.reviewCount / 2)),
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      );
    }

    // Seed an idempotent PortfolioWork board item if the portfolio has none yet
    const existingWorksCount = await PortfolioWork.countDocuments({
      portfolio: portfolio._id,
    });
    if (existingWorksCount === 0 && entry.products[0]) {
      await PortfolioWork.create({
        portfolio: portfolio._id,
        artisan: artisanUser._id,
        title: { en: `${entry.shopName} Signature Work` },
        description: { en: entry.summary },
        images: [{ url: entry.heroImage.url, alt: entry.title }],
        category: entry.skills[0],
        isPublished: true,
        displayOrder: 0,
      });
    }
  }

  // Repair any existing products with empty or broken placeholder image URLs
  const allActiveProducts = await ProductModel.find({ isDeleted: false }).select(
    "title category images",
  );
  let repairedProducts = 0;
  for (const prod of allActiveProducts) {
    const firstUrl = prod.images?.[0]?.url;
    if (!prod.images?.length || isInvalidOrPlaceholderImageUrl(firstUrl)) {
      prod.images = [
        {
          url: getFallbackProductImage(prod.category, prod.title),
          alt: prod.title,
        },
      ];
      await prod.save();
      repairedProducts++;
    }
  }
  if (repairedProducts > 0) {
    console.log(`Repaired broken/missing images on ${repairedProducts} products.`);
  }

  // Sync GIG category images & repair gigs with empty images
  const gigCategories = await CategoryModel.find({ type: "GIG", parent: null });
  for (const cat of gigCategories) {
    if (!cat.image?.url || isInvalidOrPlaceholderImageUrl(cat.image.url)) {
      cat.image = {
        url: resolveServiceImage(null, cat.slug, cat.name),
        alt: cat.name,
      };
      await cat.save();
    }
  }

  const gigsWithoutImages = await GigModel.find({
    $or: [{ images: { $size: 0 } }, { images: { $exists: false } }],
  }).populate("category", "slug name");
  for (const gig of gigsWithoutImages as any[]) {
    gig.images = [
      {
        url: resolveServiceImage(
          null,
          gig.category?.slug,
          `${gig.category?.name || ""} ${gig.title}`,
        ),
        alt: gig.title,
      },
    ];
    await gig.save();
  }

  // Normalize any legacy seeded artisan names in existing MongoDB records
  const legacyReplacements = [
    {
      pattern: /istiak/i,
      firstName: "Rafiqul",
      lastName: "Islam",
      displayName: "Matir Chhoa Pottery",
      coverImage: "/images/artisans/pottery-cover.jpg",
      craft: "Terracotta & Pottery",
    },
    {
      pattern: /jotee|joy/i,
      firstName: "Shamima",
      lastName: "Akter",
      displayName: "Sonargaon Tant Ghar",
      coverImage: "/images/artisans/jamdani-cover.jpg",
      craft: "Jamdani & Handloom",
    },
    {
      pattern: /sabid/i,
      firstName: "Kamrul",
      lastName: "Hasan",
      displayName: "Sylhet Bet & Bash",
      coverImage: "/images/artisans/bamboo-cover.jpg",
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
      legacyUser.passwordHash = passwordHash;
      legacyUser.status = "ACTIVE";
      legacyUser.isEmailVerified = true;
      legacyUser.isMobileVerified = true;
      if (legacyUser.nidInfo) {
        legacyUser.nidInfo.verificationStatus = "VERIFIED";
      }
      if (legacyUser.artisanMetadata) {
        legacyUser.artisanMetadata.displayName = item.displayName;
        if (!legacyUser.artisanMetadata.craftsmanshipCategories?.length) {
          legacyUser.artisanMetadata.craftsmanshipCategories = [item.craft];
        }
      }
      legacyUser.set("shopName", item.displayName, { strict: false });
      legacyUser.set("coverImage", item.coverImage, { strict: false });
      await legacyUser.save();

      await PortfolioModel.updateMany(
        { artisan: legacyUser._id },
        {
          $set: {
            title: `${item.displayName} — ${item.firstName} ${item.lastName}`,
            metaTitle: `${item.firstName} ${item.lastName} — Artisan Portfolio`,
            heroImage: {
              url: item.coverImage,
              alt: `${item.displayName} — ${item.craft}`,
            },
          },
        },
      );
    }
  }

  // Ensure any other active ARTISAN accounts (e.g., Farjana Prome showcase) have password 123456, shopName & unique cover
  const extraArtisans = await UserModel.find({
    roles: { $in: ["ARTISAN"] },
    email: { $nin: Array.from(upsertedUsers.keys()) },
  });
  for (const extra of extraArtisans) {
    const shop = extra.artisanMetadata?.displayName || "Dhaka Heritage Craft Studio";
    extra.passwordHash = passwordHash;
    extra.status = "ACTIVE";
    extra.isEmailVerified = true;
    extra.isMobileVerified = true;
    if (!extra.artisanMetadata) {
      extra.artisanMetadata = {
        displayName: shop,
        headline: "Traditional Bangladeshi Nakshi & Handicrafts",
        craftsmanshipCategories: ["Nakshi Kantha"],
        isCustomOrderAvailable: true,
        availabilityStatus: "AVAILABLE",
        isProfilePublic: true,
      };
    } else if (!extra.artisanMetadata.displayName) {
      extra.artisanMetadata.displayName = shop;
    }
    extra.set("shopName", shop, { strict: false });
    extra.set("coverImage", "/images/artisans/kantha-cover.jpg", { strict: false });
    await extra.save();

    await PortfolioModel.updateMany(
      { artisan: extra._id },
      {
        $set: {
          title: `${shop} — ${extra.firstName} ${extra.lastName}`,
          heroImage: {
            url: "/images/artisans/kantha-cover.jpg",
            alt: `${shop} cover`,
          },
        },
      },
    );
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
