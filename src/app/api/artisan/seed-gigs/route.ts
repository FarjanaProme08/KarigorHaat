import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { GigModel } from "@/model/Gig";
import { CategoryModel } from "@/model/Category";
import { resolveServiceImage } from "@/lib/media";

/* =========================================================
 * GET /api/artisan/seed-gigs
 * Seeds dummy gigs for the logged-in artisan for testing
 * =======================================================*/

function generateSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Date.now().toString(36)
  );
}

const SAMPLE_GIGS = [
  {
    title: "I will create a handcrafted decorative wooden art piece",
    description: "I specialize in intricate wood carvings. This gig offers a custom, beautifully crafted wooden art piece perfect for home decor. Each piece is unique and made with high-quality sustainable wood.",
    tags: ["woodwork", "decor", "handcrafted", "art"],
    minPrice: 1500,
    maxPrice: 6000,
    deliveryDays: 5,
  },
  {
    title: "I will design and weave a custom traditional Jamdani saree",
    description: "Experience the elegance of authentic Jamdani. I will weave a custom saree with your preferred color palette and traditional motifs. The process takes time but the result is a masterpiece.",
    tags: ["saree", "jamdani", "weaving", "traditional", "clothing"],
    minPrice: 8000,
    maxPrice: 25000,
    deliveryDays: 14,
  },
  {
    title: "I will paint a vibrant custom Rickshaw art canvas",
    description: "Get a piece of Dhaka's vibrant street culture. I will paint a custom rickshaw art canvas featuring classic motifs like peacocks, flowers, or famous movie stars.",
    tags: ["painting", "rickshaw art", "canvas", "colorful"],
    minPrice: 2000,
    maxPrice: 5000,
    deliveryDays: 7,
  },
  {
    title: "I will sculpt custom terracotta pottery and planters",
    description: "Elevate your indoor or outdoor garden with custom terracotta pottery. I can sculpt various shapes and sizes, complete with drainage holes and traditional patterns.",
    tags: ["pottery", "terracotta", "planters", "clay"],
    minPrice: 500,
    maxPrice: 3000,
    deliveryDays: 4,
  },
];

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "ARTISAN") {
      return NextResponse.json(
        { message: "Only authenticated artisans can seed gigs" },
        { status: 403 }
      );
    }

    await dbConnect();
    
    // Find some gig categories to assign to
    const categories = await CategoryModel.find({ type: "GIG", parent: null }).limit(5);
    if (!categories.length) {
       return NextResponse.json(
         { message: "No GIG categories found in the database. Please seed categories first." },
         { status: 400 }
       );
    }

    let createdCount = 0;

    for (let i = 0; i < SAMPLE_GIGS.length; i++) {
        const sample = SAMPLE_GIGS[i];
        const category = categories[i % categories.length];
        
        // Find subcategories for this category
        const subcategories = await CategoryModel.find({ type: "GIG", parent: category._id }).limit(2);
        const subcategoryIds = subcategories.map(s => s._id);

        await GigModel.create({
            artisan: session.user.id,
            title: sample.title,
            slug: generateSlug(sample.title),
            description: sample.description,
            category: category._id,
            subcategories: subcategoryIds,
            tags: sample.tags,
            priceRange: {
              min: { amount: sample.minPrice, currency: "BDT" },
              max: { amount: sample.maxPrice, currency: "BDT" }
            },
            deliveryDays: sample.deliveryDays,
            requirements: [
              { question: "Please describe your specific requirements in detail.", type: "TEXT", required: true }
            ],
            faqs: [
              { question: "Do you offer revisions?", answer: "Yes, I offer up to 2 revisions to ensure you are fully satisfied." }
            ],
            images: [
              {
                url: resolveServiceImage(null, category.slug, `${category.name} ${sample.title}`),
                alt: sample.title,
              },
            ],
            seoTitle: sample.title,
            seoDescription: sample.description.substring(0, 150),
            seoKeywords: sample.tags,
            status: "PUBLISHED", // Auto-publish for testing
        });
        createdCount++;
    }

    return NextResponse.json({ 
        message: "Successfully seeded gigs for testing.",
        createdCount
    }, { status: 201 });
  } catch (error) {
    console.error("Artisan gig seed error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
