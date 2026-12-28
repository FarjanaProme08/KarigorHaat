import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { ContentBlockModel } from "@/model/ContentBlock";

/**
 * GET /api/seed
 * Seeds the database with default content blocks that replicate the
 * current static homepage.  Also seeds the artisans-page hero.
 *
 * Query params:
 *   ?force=true  — deletes existing seeded blocks and re-creates them
 *
 * This endpoint is idempotent — it skips blocks whose identifier already exists
 * (unless force=true).
 */
export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    const force = req.nextUrl.searchParams.get("force") === "true";

    const blocks = [
      /* =============================
       * HOMEPAGE
       * ============================*/

      // 1. Product Section — New Products
      {
        identifier: "homepage-products",
        type: "SECTION_PRODUCTS",
        page: "homepage",
        title: "New Products",
        subtitle: "FRESH FROM OUR ARTISANS",
        isActive: true,
        sortOrder: 0,
        config: {
          viewType: "GRID",
          limit: 8,
          queryFilter: "newest",
          categoryFilter: [],
        },
      },

      // 1b. Artisan Section — Featured Artisans
      {
        identifier: "homepage-artisans",
        type: "SECTION_ARTISANS",
        page: "homepage",
        title: "Featured Artisans",
        subtitle: "MEET THE MAKERS",
        isActive: true,
        sortOrder: 1,
        config: {
          viewType: "CAROUSEL",
          limit: 8,
          queryFilter: "top_rated",
          categoryFilter: [],
        },
      },

      // 2. Mission / Who We Are
      {
        identifier: "homepage-mission",
        type: "HTML_BLOCK",
        page: "homepage",
        title: "Who We Are",
        isActive: true,
        sortOrder: 1,
        config: {
          htmlContent: `
<style>
  .sp-mission { padding: 80px 24px; }
  .sp-mission__inner { max-width: 1120px; margin: auto; text-align: center; }
  .sp-mission__tag { color: #4f46e5; font-weight: 500; margin-bottom: 16px; letter-spacing: 0.05em; }
  .sp-mission__title { font-size: 2.5rem; font-weight: 700; margin-bottom: 24px; color: #111827; line-height: 1.2; }
  .sp-mission__desc { color: #4b5563; max-width: 640px; margin: auto; font-size: 1.125rem; }
  @media (max-width: 768px) {
    .sp-mission { padding: 48px 16px; }
    .sp-mission__title { font-size: 1.75rem; }
    .sp-mission__desc { font-size: 1rem; }
  }
</style>
<section class="sp-mission">
  <div class="sp-mission__inner">
    <p class="sp-mission__tag">WHO WE ARE</p>
    <h2 class="sp-mission__title">
      Transforming traditional<br/>crafts into digital<br/>opportunities
    </h2>
    <p class="sp-mission__desc">
      We connect skilled rural artisans with customers worldwide, creating sustainable livelihoods and preserving cultural heritage
    </p>
  </div>
</section>`,
        },
      },

      // 3. Features
      {
        identifier: "homepage-features",
        type: "HTML_BLOCK",
        page: "homepage",
        title: "Features",
        isActive: true,
        sortOrder: 2,
        config: {
          htmlContent: `
<style>
  .sp-features { padding: 80px 24px; background: #f9fafb; }
  .sp-features__grid { max-width: 1120px; margin: auto; display: grid; grid-template-columns: repeat(2, 1fr); gap: 64px; align-items: center; }
  .sp-features__img { position: relative; height: 384px; border-radius: 24px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,.25); }
  .sp-features__img img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .sp-features__tag { color: #4f46e5; font-weight: 500; margin-bottom: 16px; }
  .sp-features__title { font-size: 1.875rem; font-weight: 700; margin-bottom: 16px; color: #111827; }
  .sp-features__desc { color: #4b5563; margin-bottom: 24px; font-size: 1.125rem; }
  .sp-features__links { display: flex; gap: 16px; }
  .sp-features__links a { text-decoration: none; }
  .sp-features__links a:first-child { color: #4f46e5; font-weight: 500; }
  .sp-features__links a:last-child { color: #9ca3af; }
  @media (max-width: 768px) {
    .sp-features { padding: 48px 16px; }
    .sp-features__grid { grid-template-columns: 1fr; gap: 32px; }
    .sp-features__img { height: 240px; }
    .sp-features__title { font-size: 1.5rem; }
    .sp-features__desc { font-size: 1rem; }
  }
</style>
<section class="sp-features">
  <div class="sp-features__grid">
    <!-- Feature 1 -->
    <div class="sp-features__img">
      <img src="/image2.png" alt="Artisan at work"/>
    </div>
    <div>
      <p class="sp-features__tag">FEATURE</p>
      <h3 class="sp-features__title">Handmade craft<br/>marketplace</h3>
      <p class="sp-features__desc">A vibrant online platform where authentic handmade products meet conscious buyers seeking quality and meaning</p>
      <div class="sp-features__links">
        <a href="#">Learn more</a>
        <a href="/signup-artisan">Join now →</a>
      </div>
    </div>

    <!-- Feature 2 -->
    <div>
      <p class="sp-features__tag">FEATURE</p>
      <h3 class="sp-features__title">Custom product<br/>design</h3>
      <p class="sp-features__desc">Work directly with artisans to create personalized pieces that tell your unique story</p>
      <div class="sp-features__links">
        <a href="#">Learn more</a>
        <a href="/signup-artisan">Join now →</a>
      </div>
    </div>
    <div class="sp-features__img">
      <img src="/image3.png" alt="Custom designs"/>
    </div>



    <!-- Feature 4 -->
    <div>
      <p class="sp-features__tag">FEATURE</p>
      <h3 class="sp-features__title">Safe payments and<br/>delivery</h3>
      <p class="sp-features__desc">Secure transactions and reliable shipping ensure your handmade treasures arrive safely at your door</p>
      <div class="sp-features__links">
        <a href="#">Learn more</a>
        <a href="/signup-artisan">Join now →</a>
      </div>
    </div>
    <div class="sp-features__img">
      <img src="/image4.png" alt="Delivery"/>
    </div>
  </div>
</section>`,
        },
      },

      // 4. Impact
      {
        identifier: "homepage-impact",
        type: "HTML_BLOCK",
        page: "homepage",
        title: "Impact",
        subtitle: "IMPACT",
        isActive: true,
        sortOrder: 3,
        config: {
          htmlContent: `
<style>
  .sp-impact { padding: 80px 24px; }
  .sp-impact__header { max-width: 1120px; margin: 0 auto 64px; text-align: center; }
  .sp-impact__tag { color: #4f46e5; font-weight: 500; margin-bottom: 16px; letter-spacing: 0.05em; }
  .sp-impact__title { font-size: 2.5rem; font-weight: 700; margin-bottom: 24px; color: #111827; line-height: 1.2; }
  .sp-impact__desc { color: #4b5563; max-width: 640px; margin: auto; font-size: 1.125rem; }
  .sp-impact__cards { max-width: 960px; margin: auto; display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; }
  .sp-impact__card { border-radius: 24px; padding: 32px; }
  .sp-impact__card--red { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; }
  .sp-impact__card--yellow { background: linear-gradient(135deg, #facc15, #84cc16); color: #111827; }
  .sp-impact__card--pink { background: linear-gradient(135deg, #ec4899, #f97316); color: white; }
  .sp-impact__icon { width: 64px; height: 64px; background: rgba(255,255,255,.2); border-radius: 50%; margin-bottom: 16px; }
  .sp-impact__card--yellow .sp-impact__icon { background: rgba(255,255,255,.3); }
  .sp-impact__card h3 { font-size: 1.5rem; font-weight: 700; margin-bottom: 12px; }
  .sp-impact__card p { opacity: 0.9; }
  .sp-impact__card--yellow p { color: #1f2937; opacity: 1; }
  @media (max-width: 768px) {
    .sp-impact { padding: 48px 16px; }
    .sp-impact__title { font-size: 1.75rem; }
    .sp-impact__desc { font-size: 1rem; }
    .sp-impact__cards { grid-template-columns: 1fr; gap: 16px; }
    .sp-impact__card { padding: 24px; }
    .sp-impact__card h3 { font-size: 1.25rem; }
  }
</style>
<section class="sp-impact">
  <div class="sp-impact__header">
    <p class="sp-impact__tag">IMPACT</p>
    <h2 class="sp-impact__title">Empowering skilled artisans<br/>through digital craft</h2>
    <p class="sp-impact__desc">Our platform is changing lives by connecting traditional artisans with global opportunities</p>
  </div>
  <div class="sp-impact__cards">
    <div class="sp-impact__card sp-impact__card--red">
      <div class="sp-impact__icon"></div>
      <h3>Support local craftsmanship</h3>
      <p>Directly empower rural artisans and preserve traditional techniques</p>
    </div>
    <div class="sp-impact__card sp-impact__card--yellow">
      <div class="sp-impact__icon"></div>
      <h3>Fostering independence</h3>
      <p>Creating sustainable income streams for male and female artisan entrepreneurs</p>
    </div>
    <div class="sp-impact__card sp-impact__card--pink">
      <div class="sp-impact__icon"></div>
      <h3>Unique products</h3>
      <p>Discover one-of-a-kind handcrafted items with authentic stories</p>
    </div>
  </div>
</section>`,
        },
      },

      // 5. How it works
      {
        identifier: "homepage-how-it-works",
        type: "HTML_BLOCK",
        page: "homepage",
        title: "How It Works",
        subtitle: "PROCESS",
        isActive: true,
        sortOrder: 4,
        config: {
          htmlContent: `
<style>
  .sp-hiw { padding: 80px 24px; background: linear-gradient(180deg, #eef2ff, #ffffff); }
  .sp-hiw__inner { max-width: 1120px; margin: auto; }
  .sp-hiw__header { text-align: center; margin-bottom: 64px; }
  .sp-hiw__tag { color: #4f46e5; font-weight: 500; margin-bottom: 16px; letter-spacing: 0.05em; }
  .sp-hiw__title { font-size: 2.5rem; font-weight: 700; margin-bottom: 24px; color: #111827; }
  .sp-hiw__desc { color: #4b5563; max-width: 640px; margin: auto; font-size: 1.125rem; }
  .sp-hiw__grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 64px; align-items: center; }
  .sp-hiw__steps { display: flex; flex-direction: column; gap: 32px; }
  .sp-hiw__step { display: flex; gap: 16px; align-items: flex-start; }
  .sp-hiw__num { flex-shrink: 0; width: 48px; height: 48px; background: #4f46e5; color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; }
  .sp-hiw__step h3 { font-size: 1.25rem; font-weight: 700; margin-bottom: 8px; color: #111827; }
  .sp-hiw__step p { color: #4b5563; }
  .sp-hiw__cta { display: inline-block; margin-top: 32px; background: linear-gradient(90deg, #4f46e5, #ea580c); color: white; padding: 12px 32px; border-radius: 9999px; font-weight: 500; text-decoration: none; }
  .sp-hiw__cta:hover { background: linear-gradient(90deg, #4338ca, #c2410c); }
  .sp-hiw__img { position: relative; height: 384px; border-radius: 24px; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,.25); }
  .sp-hiw__img img { width: 100%; height: 100%; object-fit: cover; display: block; }
  @media (max-width: 768px) {
    .sp-hiw { padding: 48px 16px; }
    .sp-hiw__header { margin-bottom: 32px; }
    .sp-hiw__title { font-size: 1.75rem; }
    .sp-hiw__desc { font-size: 1rem; }
    .sp-hiw__grid { grid-template-columns: 1fr; gap: 32px; }
    .sp-hiw__img { height: 240px; }
  }
</style>
<section class="sp-hiw">
  <div class="sp-hiw__inner">
    <div class="sp-hiw__header">
      <p class="sp-hiw__tag">PROCESS</p>
      <h2 class="sp-hiw__title">How it works</h2>
      <p class="sp-hiw__desc">Getting started is simple - follow these easy steps to connect with artisans</p>
    </div>
    <div class="sp-hiw__grid">
      <div>
        <div class="sp-hiw__steps">
          <div class="sp-hiw__step">
            <div class="sp-hiw__num">1</div>
            <div>
              <h3>Create your profile</h3>
              <p>Set up your account and tell us about your interests</p>
            </div>
          </div>
          <div class="sp-hiw__step">
            <div class="sp-hiw__num">2</div>
            <div>
              <h3>Browse artisan profiles</h3>
              <p>Discover talented artisans and their unique creations</p>
            </div>
          </div>
          <div class="sp-hiw__step">
            <div class="sp-hiw__num">3</div>
            <div>
              <h3>Order or customize</h3>
              <p>Choose from existing products or request custom designs</p>
            </div>
          </div>
        </div>
        <a href="/products" class="sp-hiw__cta">Get Started</a>
      </div>
      <div class="sp-hiw__img">
        <img src="/image1.png" alt="Artisan creating"/>
      </div>
    </div>
  </div>
</section>`,
        },
      },

      // 6. Testimonials
      {
        identifier: "homepage-testimonials",
        type: "HTML_BLOCK",
        page: "homepage",
        title: "Testimonials",
        isActive: true,
        sortOrder: 5,
        config: {
          htmlContent: `
<style>
  .sp-test { padding: 80px 24px; background: #f9fafb; }
  .sp-test__inner { max-width: 1120px; margin: auto; }
  .sp-test__header { text-align: center; margin-bottom: 64px; }
  .sp-test__title { font-size: 2.5rem; font-weight: 700; margin-bottom: 24px; color: #111827; }
  .sp-test__desc { color: #4b5563; max-width: 640px; margin: auto; font-size: 1.125rem; }
  .sp-test__grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; }
  .sp-test__card { background: white; padding: 32px; border-radius: 24px; box-shadow: 0 10px 15px -3px rgba(0,0,0,.1); }
  .sp-test__stars { color: #facc15; font-size: 18px; margin-bottom: 16px; }
  .sp-test__quote { color: #374151; margin-bottom: 24px; font-style: italic; line-height: 1.6; }
  .sp-test__author { display: flex; align-items: center; gap: 12px; }
  .sp-test__avatar { width: 40px; height: 40px; background: #d1d5db; border-radius: 50%; flex-shrink: 0; }
  .sp-test__name { font-weight: 700; color: #111827; }
  .sp-test__role { font-size: 0.875rem; color: #6b7280; }
  @media (max-width: 768px) {
    .sp-test { padding: 48px 16px; }
    .sp-test__header { margin-bottom: 32px; }
    .sp-test__title { font-size: 1.75rem; }
    .sp-test__desc { font-size: 1rem; }
    .sp-test__grid { grid-template-columns: 1fr; gap: 16px; }
    .sp-test__card { padding: 24px; }
  }
</style>
<section class="sp-test">
  <div class="sp-test__inner">
    <div class="sp-test__header">
      <h2 class="sp-test__title">Testimonials</h2>
      <p class="sp-test__desc">Hear from our community of artisans and customers</p>
    </div>
    <div class="sp-test__grid">
      <div class="sp-test__card">
        <div class="sp-test__stars">★★★★★</div>
        <p class="sp-test__quote">"This platform has transformed my craft business. I can now reach customers from around the world and support my family."</p>
        <div class="sp-test__author">
          <div class="sp-test__avatar"></div>
          <div>
            <p class="sp-test__name">Rafiqul Islam</p>
            <p class="sp-test__role">Pottery & Terracotta Artisan</p>
          </div>
        </div>
      </div>
      <div class="sp-test__card">
        <div class="sp-test__stars">★★★★★</div>
        <p class="sp-test__quote">"I love how I can directly connect with artisans and commission unique pieces. The quality and craftsmanship is outstanding."</p>
        <div class="sp-test__author">
          <div class="sp-test__avatar"></div>
          <div>
            <p class="sp-test__name">Tanvir Ahmed</p>
            <p class="sp-test__role">Customer</p>
          </div>
        </div>
      </div>
      <div class="sp-test__card">
        <div class="sp-test__stars">★★★★★</div>
        <p class="sp-test__quote">"KarigorHaat has given me the opportunity to earn a sustainable income while preserving our traditional craft techniques."</p>
        <div class="sp-test__author">
          <div class="sp-test__avatar"></div>
          <div>
            <p class="sp-test__name">Shamima Akter</p>
            <p class="sp-test__role">Jamdani & Handloom Artisan</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`,
        },
      },

      // 7. CTA
      {
        identifier: "homepage-cta",
        type: "BANNER",
        page: "homepage",
        title: "Join Our Community",
        isActive: true,
        sortOrder: 6,
        config: {
          backgroundColor: "#312e81",
          textColor: "#ffffff",
          layoutVariant: "contained",
          slides: [
            {
              title: "Join our community",
              subtitle:
                "Start your journey as an artisan or discover unique handmade products today",
              link: "/signup-artisan",
              buttonText: "Become an Artisan",
            },
          ],
        },
      },

      /* =============================
       * ARTISANS PAGE — Hero only
       * ============================*/

      {
        identifier: "artisans-page-hero",
        type: "HERO_CAROUSEL",
        page: "artisans-page",
        title: "Artisans Page Hero",
        isActive: true,
        sortOrder: 0,
        config: {
          autoPlayInterval: 6000,
          slides: [
            {
              title: "Discover Talented Artisans",
              subtitle:
                "Connect with skilled craftspeople and explore their unique portfolios. Commission custom pieces that celebrate traditional artistry.",
              image: { url: "/image1.png", alt: "Artisans showcase" },
              link: "/artisans",
              buttonText: "Browse Artisans",
            },
          ],
        },
      },
    ];

    let created = 0;
    let skipped = 0;
    let updated = 0;
    let deleted = 0;

    // Collect all identifiers in the current seed list
    const seedIdentifiers = blocks.map((b) => b.identifier);

    if (force) {
      // Delete any previously-seeded blocks that are no longer in the list
      const orphaned = await ContentBlockModel.deleteMany({
        identifier: { $nin: seedIdentifiers },
        // Only delete blocks whose identifiers start with known seed prefixes
        $or: [
          { identifier: /^homepage-/ },
          { identifier: /^artisans-page-/ },
        ],
      });
      deleted = orphaned.deletedCount || 0;
    }

    for (const block of blocks) {
      const exists = await ContentBlockModel.findOne({
        identifier: block.identifier,
      });

      if (exists && force) {
        // Force mode: delete and re-create
        await ContentBlockModel.deleteOne({ identifier: block.identifier });
        await ContentBlockModel.create(block);
        updated++;
      } else if (exists) {
        skipped++;
      } else {
        await ContentBlockModel.create(block);
        created++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Seed complete. Created: ${created}, Updated: ${updated}, Skipped: ${skipped}, Deleted orphans: ${deleted}`,
      data: { created, updated, skipped, deleted, total: blocks.length, forced: force },
    });
  } catch (error: any) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 },
    );
  }
}
