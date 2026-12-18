import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { CategoryModel } from "@/model/Category";

/**
 * GET /api/seed/categories
 * Seeds the database with default categories and subcategories for all four types:
 * PRODUCT, ARTISAN
 *
 * Query params:
 *   ?force=true  — deletes existing and re-creates them
 */
export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    const force = req.nextUrl.searchParams.get("force") === "true";

    const categoryTree: {
      type: "PRODUCT" | "ARTISAN";
      name: string;
      icon?: string;
      sortOrder?: number;
      description?: string;
      children?: { name: string; icon?: string; description?: string }[];
    }[] = [
      /* ──────────────── PRODUCT ──────────────── */
      {
        type: "PRODUCT",
        name: "Jamdani Weaving",
        icon: "🧵",
        sortOrder: 0,
        children: [
          { name: "Saree" },
          { name: "Dupatta" },
          { name: "Fabric by Yard" },
        ],
      },
      {
        type: "PRODUCT",
        name: "Nakshi Kantha Embroidery",
        icon: "🪡",
        sortOrder: 1,
        children: [
          { name: "Quilt" },
          { name: "Wall Hanging" },
          { name: "Cushion Cover" },
        ],
      },
      {
        type: "PRODUCT",
        name: "Pottery & Ceramics",
        icon: "🏺",
        sortOrder: 2,
        children: [{ name: "Terracotta" }, { name: "Glazed Ceramic" }, { name: "Decorative" }],
      },
      {
        type: "PRODUCT",
        name: "Bamboo & Cane Work",
        icon: "🪨",
        sortOrder: 3,
        children: [{ name: "Furniture" }, { name: "Baskets" }, { name: "Decorative Items" }],
      },
      {
        type: "PRODUCT",
        name: "Wood Carving",
        icon: "🪵",
        sortOrder: 4,
        children: [{ name: "Furniture" }, { name: "Toys" }, { name: "Sculptures" }],
      },
      {
        type: "PRODUCT",
        name: "Brass & Metal Work",
        icon: "🔶",
        sortOrder: 5,
        children: [{ name: "Utensils" }, { name: "Jewelry" }, { name: "Decorative" }],
      },
      {
        type: "PRODUCT",
        name: "Shital Pati",
        icon: "🌿",
        sortOrder: 6,
        children: [{ name: "Mat" }, { name: "Bag" }, { name: "Hat" }],
      },
      {
        type: "PRODUCT",
        name: "Silk Weaving",
        icon: "✨",
        sortOrder: 7,
        children: [{ name: "Rajshahi Silk" }, { name: "Muslin" }, { name: "Accessories" }],
      },
      {
        type: "PRODUCT",
        name: "Jewelry Making",
        icon: "💍",
        sortOrder: 8,
        children: [{ name: "Gold" }, { name: "Silver" }, { name: "Beaded" }, { name: "Terracotta" }],
      },
      {
        type: "PRODUCT",
        name: "Leather Crafts",
        icon: "👜",
        sortOrder: 9,
        children: [{ name: "Bags" }, { name: "Footwear" }, { name: "Accessories" }],
      },
      { type: "PRODUCT", name: "Block Printing", icon: "🖨️", sortOrder: 10 },
      { type: "PRODUCT", name: "Other Handicrafts", icon: "🎨", sortOrder: 11 },

      /* ──────────────── ARTISAN ──────────────── */
      {
        type: "ARTISAN",
        name: "Textile Artisan",
        icon: "🧵",
        sortOrder: 0,
        children: [{ name: "Weaver" }, { name: "Embroiderer" }, { name: "Block Printer" }],
      },
      {
        type: "ARTISAN",
        name: "Clay & Pottery",
        icon: "🏺",
        sortOrder: 1,
        children: [{ name: "Terracotta Artist" }, { name: "Ceramic Artist" }],
      },
      {
        type: "ARTISAN",
        name: "Wood & Bamboo",
        icon: "🪵",
        sortOrder: 2,
        children: [{ name: "Carpenter" }, { name: "Bamboo Craftsman" }],
      },
      {
        type: "ARTISAN",
        name: "Metal Work",
        icon: "🔶",
        sortOrder: 3,
        children: [{ name: "Brass Craftsman" }, { name: "Blacksmith" }, { name: "Jeweler" }],
      },
      {
        type: "ARTISAN",
        name: "Fine Arts",
        icon: "🎨",
        sortOrder: 4,
        children: [{ name: "Painter" }, { name: "Sculptor" }, { name: "Illustrator" }],
      },


    ];

    let created = 0;
    let skipped = 0;
    let updated = 0;

    for (const cat of categoryTree) {
      const slug = cat.name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");

      let parentDoc = await CategoryModel.findOne({ slug, type: cat.type, parent: null });

      if (parentDoc && force) {
        await CategoryModel.deleteMany({ $or: [{ _id: parentDoc._id }, { parent: parentDoc._id }] });
        parentDoc = null;
      }

      if (!parentDoc) {
        parentDoc = await CategoryModel.create({
          name: cat.name,
          slug,
          type: cat.type,
          parent: null,
          icon: cat.icon,
          description: cat.description,
          sortOrder: cat.sortOrder ?? 0,
          isActive: true,
        });
        created++;
      } else {
        skipped++;
      }

      // Children
      for (const child of cat.children || []) {
        const childSlug = child.name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
        const exists = await CategoryModel.findOne({ slug: childSlug, type: cat.type, parent: parentDoc._id });

        if (exists && force) {
          await CategoryModel.deleteOne({ _id: exists._id });
          await CategoryModel.create({
            name: child.name,
            slug: childSlug,
            type: cat.type,
            parent: parentDoc._id,
            icon: child.icon,
            description: child.description,
            isActive: true,
          });
          updated++;
        } else if (!exists) {
          await CategoryModel.create({
            name: child.name,
            slug: childSlug,
            type: cat.type,
            parent: parentDoc._id,
            icon: child.icon,
            description: child.description,
            isActive: true,
          });
          created++;
        } else {
          skipped++;
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Category seed complete. Created: ${created}, Updated: ${updated}, Skipped: ${skipped}`,
      data: { created, updated, skipped },
    });
  } catch (error: any) {
    console.error("Category seed error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
