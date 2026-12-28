import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { CategoryModel } from "@/model/Category";
import { resolveServiceImage } from "@/lib/media";

/* =========================================================
 * GET /api/admin/seed-gig-categories
 * Seeds initial GIG categories and subcategories
 * =======================================================*/

const PATTERNS = [
  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
  "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
  "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
  "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
  "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
  "linear-gradient(135deg, #fccb90 0%, #d57eeb 100%)",
  "linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)",
];

const CATEGORIES = [
  {
    name: "Textiles & Weaving",
    icon: "🧶",
    slug: "textiles-weaving",
    pattern: PATTERNS[0],
    subcategories: [
      "Jamdani Saree",
      "Nakshi Kantha",
      "Muslin Fabric",
      "Handloom Weaving",
      "Silk Weaving",
      "Cotton Textile",
      "Bed Covers & Quilts",
    ],
  },
  {
    name: "Pottery & Ceramics",
    icon: "🏺",
    slug: "pottery-ceramics",
    pattern: PATTERNS[1],
    subcategories: [
      "Clay Pottery",
      "Terracotta Art",
      "Ceramic Tableware",
      "Decorative Pottery",
      "Plant Pots & Planters",
    ],
  },
  {
    name: "Embroidery & Needlework",
    icon: "🪡",
    slug: "embroidery-needlework",
    pattern: PATTERNS[2],
    subcategories: [
      "Nakshi Kantha Embroidery",
      "Cross Stitch",
      "Zardozi Work",
      "Hand Embroidery",
      "Appliqué Work",
      "Crochet & Knitting",
    ],
  },
  {
    name: "Woodcraft & Furniture",
    icon: "🪵",
    slug: "woodcraft-furniture",
    pattern: PATTERNS[3],
    subcategories: [
      "Wood Carving",
      "Bamboo Craft",
      "Furniture Making",
      "Wooden Toys",
      "Cane & Rattan Work",
      "Shola Art",
    ],
  },
  {
    name: "Jewelry & Accessories",
    icon: "💍",
    slug: "jewelry-accessories",
    pattern: PATTERNS[4],
    subcategories: [
      "Silver Jewelry",
      "Beadwork & Beading",
      "Metal Jewelry",
      "Handmade Hair Accessories",
      "Traditional Ornaments",
      "Pearl Work",
    ],
  },
  {
    name: "Leather & Jute Craft",
    icon: "👝",
    slug: "leather-jute-craft",
    pattern: PATTERNS[5],
    subcategories: [
      "Jute Bags",
      "Leather Bags",
      "Jute Home Décor",
      "Leather Sandals",
      "Basketry & Weaving",
    ],
  },
  {
    name: "Painting & Art",
    icon: "🎨",
    slug: "painting-art",
    pattern: PATTERNS[6],
    subcategories: [
      "Rickshaw Art",
      "Alpana (Floor Art)",
      "Canvas Painting",
      "Miniature Painting",
      "Folk Art & Illustration",
      "Calligraphy",
      "Portrait & Caricature",
    ],
  },
  {
    name: "Digital & Design Services",
    icon: "💻",
    slug: "digital-design-services",
    pattern: PATTERNS[7],
    subcategories: [
      "Logo & Brand Design",
      "Product Photography",
      "Social Media Design",
      "Pattern & Textile Design",
      "Packaging Design",
      "Custom Illustration",
    ],
  },
];

export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    // Delete existing GIG categories first
    const deleted = await CategoryModel.deleteMany({ type: "GIG" });

    let createdCategories = 0;
    let createdSubcategories = 0;

    for (const cat of CATEGORIES) {
      // Check if parent already exists
      let parent = await CategoryModel.findOne({
        slug: cat.slug,
        type: "GIG",
        parent: null,
      });

      if (!parent) {
        parent = await CategoryModel.create({
          name: cat.name,
          slug: cat.slug,
          type: "GIG",
          pattern: cat.pattern,
          image: {
            url: resolveServiceImage(null, cat.slug, cat.name),
            alt: cat.name,
          },
          isActive: true,
          sortOrder: CATEGORIES.indexOf(cat),
        });
        createdCategories++;
      }

      // Create subcategories
      for (const subName of cat.subcategories) {
        const subSlug = subName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");

        const existing = await CategoryModel.findOne({
          slug: subSlug,
          type: "GIG",
          parent: parent._id,
        });

        if (!existing) {
          await CategoryModel.create({
            name: subName,
            slug: subSlug,
            type: "GIG",
            parent: parent._id,
            isActive: true,
            sortOrder: cat.subcategories.indexOf(subName),
          });
          createdSubcategories++;
        }
      }
    }

    return NextResponse.json({
      message: "Seed completed",
      deletedGigs: deleted.deletedCount,
      createdCategories,
      createdSubcategories,
    });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
