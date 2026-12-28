"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Search,
  Sparkles,
  ShieldCheck,
  MessageSquare,
  Truck,
  Star,
  MapPin,
  Store,
} from "lucide-react";
import PromoBanner from "@/components/home/PromoBanner";
import HomePopup from "@/components/home/HomePopup";
import FairFeeSection from "@/components/home/FairFeeSection";
import ProductBrowseCard from "@/components/products/ProductBrowseCard";
import ArtisanCard from "@/components/artisans/ArtisanCard";
import type { IContentBlock } from "@/model/ContentBlock";

interface ContentBlock {
  _id: string;
  identifier: string;
  type: string;
  page: string;
  title: string;
  subtitle?: string;
  isActive: boolean;
  sortOrder: number;
  config: any;
  data?: any;
}

const CATEGORY_QUICK_LINKS = [
  { label: "Pottery & Terracotta", query: "Pottery & Terracotta", icon: "🏺" },
  { label: "Jamdani & Handloom", query: "Jamdani & Handloom", icon: "🧵" },
  { label: "Bamboo & Cane Craft", query: "Bamboo & Cane Craft", icon: "🎋" },
  { label: "Nakshi Kantha", query: "Nakshi Kantha", icon: "🪡" },
  { label: "Woodcraft", query: "Woodcraft", icon: "🪵" },
  { label: "Brass & Metalwork", query: "Brass & Metalwork", icon: "✨" },
];

const CURATED_FEATURED_ARTISANS = [
  {
    _id: "featured-rafiqul",
    slug: "",
    displayName: "Matir Chhoa Pottery",
    firstName: "Rafiqul",
    lastName: "Islam",
    headline: "Rafiqul Islam • Terracotta & Pottery",
    district: "Rajshahi",
    yearsOfExperience: 9,
    averageRating: 4.9,
    reviewCount: 28,
    categories: ["Terracotta & Pottery"],
    isCustomOrderAvailable: true,
    searchQuery: "Rafiqul Islam",
    heroImage: {
      url: "/images/artisans/rafiqul-pottery.png",
      alt: "Matir Chhoa Pottery by Rafiqul Islam",
    },
  },
  {
    _id: "featured-shamima",
    slug: "",
    displayName: "Sonargaon Tant Ghar",
    firstName: "Shamima",
    lastName: "Akter",
    headline: "Shamima Akter • Jamdani & Handloom",
    district: "Narayanganj",
    yearsOfExperience: 12,
    averageRating: 5.0,
    reviewCount: 34,
    categories: ["Jamdani & Handloom"],
    isCustomOrderAvailable: true,
    searchQuery: "Shamima Akter",
    heroImage: {
      url: "/images/artisans/shamima-jamdani.png",
      alt: "Sonargaon Tant Ghar by Shamima Akter",
    },
  },
  {
    _id: "featured-kamrul",
    slug: "",
    displayName: "Sylhet Bet & Bash",
    firstName: "Kamrul",
    lastName: "Hasan",
    headline: "Kamrul Hasan • Bamboo & Cane Craft",
    district: "Sylhet",
    yearsOfExperience: 10,
    averageRating: 4.8,
    reviewCount: 19,
    categories: ["Bamboo & Cane Craft"],
    isCustomOrderAvailable: true,
    searchQuery: "Kamrul Hasan",
    heroImage: {
      url: "/images/artisans/kamrul-bamboo.png",
      alt: "Sylhet Bet & Bash by Kamrul Hasan",
    },
  },
];

function MarketplaceHero() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(
      trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : "/products",
    );
  };

  return (
    <section className="relative bg-slate-950 text-white overflow-hidden">
      {/* Subtle, low-opacity GramBangla Jamdani handloom weaving backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <Image
          src="/images/hero/jamdani-loom-hero.png"
          alt="GramBangla woman Jamdani handloom weaving craftsmanship"
          fill
          priority
          className="object-cover object-center opacity-25"
          unoptimized
        />
        <div className="absolute inset-0 bg-linear-to-r from-slate-950/90 via-slate-950/80 to-indigo-950/75" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-orange-200 backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-orange-400" />
            Authentic Bangladeshi Handicrafts &amp; Custom Orders
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.1]">
            Handcrafted with heritage,{" "}
            <span className="text-orange-400">made for today</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
            Shop ready-made crafts or commission bespoke pieces directly from
            verified artisans across Bangladesh with transparent pricing and
            buyer-protected checkout.
          </p>

          {/* Search Bar */}
          <form
            onSubmit={handleSearch}
            className="flex flex-col sm:flex-row gap-2.5 max-w-2xl bg-white p-2 rounded-2xl shadow-xl"
          >
            <div className="relative flex-1 flex items-center">
              <Search className="h-5 w-5 text-slate-500 ml-3 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Jamdani, terracotta, bamboo baskets, or artisan..."
                className="w-full px-3 py-2.5 text-sm sm:text-base text-black placeholder:text-slate-500 bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 shrink-0"
            >
              Search Crafts
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Primary Action Links */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 rounded-full bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold px-5 py-2.5 shadow-md transition-colors"
            >
              Browse Marketplace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/buyer/custom-orders/create"
              className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold px-5 py-2.5 transition-colors"
            >
              Request Custom Order
            </Link>
            <Link
              href="/artisans"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-200 hover:text-white px-2 py-2 transition-colors"
            >
              Meet Artisans
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Category Quick Links */}
        <div className="mt-10 pt-8 border-t border-white/15">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Explore by Craft Category
            </span>
            <Link
              href="/products"
              className="text-xs font-medium text-orange-300 hover:text-orange-200"
            >
              All categories →
            </Link>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {CATEGORY_QUICK_LINKS.map((cat) => (
              <Link
                key={cat.query}
                href={`/products?category=${encodeURIComponent(cat.query)}`}
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 px-4 py-2 text-sm font-medium text-white backdrop-blur-xs transition-all"
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomePageClient() {
  const [blocks, setBlocks] = useState<ContentBlock[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [artisans, setArtisans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadHomepageData() {
      try {
        const [blocksRes, productsRes, artisansRes] = await Promise.all([
          fetch("/api/content-blocks?page=homepage", { cache: "no-store" }).catch(
            () => null,
          ),
          fetch("/api/products?limit=8&status=ACTIVE", { cache: "no-store" }).catch(
            () => null,
          ),
          fetch("/api/artisans?limit=6", { cache: "no-store" }).catch(() => null),
        ]);

        if (!active) return;

        let loadedProducts: any[] = [];
        let loadedArtisans: any[] = [];

        if (blocksRes?.ok) {
          const bJson = await blocksRes.json();
          if (bJson.success && Array.isArray(bJson.data?.blocks)) {
            setBlocks(bJson.data.blocks);
            const productBlock = bJson.data.blocks.find(
              (b: ContentBlock) => b.type === "SECTION_PRODUCTS",
            );
            const artisanBlock = bJson.data.blocks.find(
              (b: ContentBlock) => b.type === "SECTION_ARTISANS",
            );
            if (productBlock?.data?.length) {
              loadedProducts = productBlock.data;
            }
            if (artisanBlock?.data?.length) {
              loadedArtisans = artisanBlock.data;
            }
          }
        }

        if (productsRes?.ok) {
          const pJson = await productsRes.json();
          if (pJson.success && Array.isArray(pJson.data?.products)) {
            loadedProducts = pJson.data.products;
          }
        }

        if (artisansRes?.ok) {
          const aJson = await artisansRes.json();
          if (aJson.success && Array.isArray(aJson.data?.artisans)) {
            loadedArtisans = aJson.data.artisans;
          }
        }

        setProducts(loadedProducts);
        setArtisans(loadedArtisans);
      } catch (error) {
        console.error("Failed to load homepage marketplace data:", error);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadHomepageData();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <div className="h-[460px] bg-slate-900 animate-pulse" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
          <div className="h-8 bg-muted rounded-lg w-56 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((j) => (
              <div key={j} className="h-72 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const popupBlock = blocks.find((b) => b.type === "POPUP");
  const promoBanners = blocks.filter(
    (b) => b.type === "BANNER" && b.identifier !== "homepage-cta",
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Editorial Hero + Search & Category Quick Links */}
      <MarketplaceHero />

      {/* Value Pillars Bar */}
      <section className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Verified Local Artisans
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                NID-verified craftspeople &amp; authentic handmade provenance
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800 flex items-center justify-center shrink-0">
              <MessageSquare className="h-5 w-5 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Custom Orders &amp; Direct Chat
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Upload design references, compare quotes &amp; track milestones
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center shrink-0">
              <Truck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Protected Checkout &amp; Delivery
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                SSLCommerz bKash/Nagad/Cards, COD &amp; live shipment tracking
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Admin Promo Banners */}
      {promoBanners.map((banner) => (
        <PromoBanner key={banner._id} block={banner as unknown as IContentBlock} />
      ))}

      {/* Balanced Product Grid */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1.5">
              Marketplace Catalog
            </p>
            <h2 className="text-3xl font-bold text-foreground tracking-tight">
              Handcrafted Treasures &amp; Latest Drops
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
          >
            View all products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.slice(0, 8).map((product) => (
              <ProductBrowseCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-muted/20 p-10 text-center">
            <Store className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-base font-medium text-foreground">
              Explore all artisan products in the catalog
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
            >
              Browse Marketplace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>

      {/* Featured Artisans Showcase */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-muted/30 border-t border-border">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400 mb-1.5">
                Meet The Makers
              </p>
              <h2 className="text-3xl font-bold text-foreground tracking-tight">
                Featured Bangladeshi Artisans
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Collaborate directly with master craftspeople in Pottery &amp;
                Terracotta, Jamdani &amp; Handloom, and Bamboo &amp; Cane Craft
              </p>
            </div>
            <Link
              href="/artisans"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
            >
              All artisans <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {artisans.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {artisans.slice(0, 3).map((artisan, idx) => (
                <ArtisanCard key={artisan._id} artisan={artisan} index={idx} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {CURATED_FEATURED_ARTISANS.map((artisan) => (
                <Link
                  key={artisan._id}
                  href={`/artisans?search=${encodeURIComponent(artisan.searchQuery)}`}
                  className="group bg-card rounded-2xl border border-border overflow-hidden shadow-sm hover:shadow-lg hover:border-indigo-500/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-40 w-full bg-muted overflow-hidden">
                      <Image
                        src={artisan.heroImage.url}
                        alt={artisan.heroImage.alt}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        unoptimized
                      />
                    </div>
                    <div className="p-6">
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-full bg-linear-to-br from-indigo-600 to-orange-600 text-white font-bold flex items-center justify-center text-sm shrink-0">
                            {artisan.firstName[0]}
                            {artisan.lastName[0]}
                          </div>
                          <div>
                            <h3 className="font-bold text-lg text-foreground group-hover:text-indigo-600 transition-colors">
                              {artisan.displayName}
                            </h3>
                            <p className="text-sm text-orange-600 dark:text-orange-400 font-medium">
                              {artisan.headline}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 shrink-0">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {artisan.averageRating.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {artisan.district}, Bangladesh
                        </span>
                        <span>{artisan.yearsOfExperience}+ yrs craft experience</span>
                      </div>
                      <div className="pt-3 border-t border-border flex items-center justify-between text-sm font-medium text-indigo-600 dark:text-indigo-400">
                        <span>Explore craft &amp; custom orders</span>
                        <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Women's Empowerment & Fair Fee Structure */}
      <FairFeeSection />

      {/* GramBangla Craft Heritage: Responsive Women & Men Crafting Visuals */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-950 text-white border-t border-slate-800">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-400 mb-1.5">
                GramBangla Artisan Community
              </p>
              <h2 className="text-3xl font-bold text-white tracking-tight">
                Women &amp; Men Crafting Across GramBangla
              </h2>
              <p className="text-sm text-slate-300 mt-1.5 max-w-2xl">
                Celebrating village craftspeople—male and female potters, weavers, bamboo artisans,
                and needlework makers sustaining rural Bangladesh&apos;s living craft heritage.
              </p>
            </div>
            <Link
              href="/artisans"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-300 hover:text-orange-200 shrink-0"
            >
              Meet our craftspeople <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <Link
              href="/products?category=Pottery%20%26%20Terracotta"
              className="group relative md:col-span-7 h-72 sm:h-80 rounded-2xl overflow-hidden border border-slate-800"
            >
              <Image
                src="/cover.jpg"
                alt="Bangladeshi male potter shaping terracotta and female artisan weaving basketry in GramBangla studio"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                unoptimized
              />
              <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-orange-600 text-white mb-2">
                  GramBangla Workshops
                </span>
                <h3 className="text-xl font-bold text-white">
                  Pottery, Terracotta &amp; Woven Basketry
                </h3>
                <p className="text-sm text-slate-200 mt-1">
                  Master male &amp; female artisans working side by side from village studios
                </p>
              </div>
            </Link>

            <Link
              href="/products?category=Bamboo%20%26%20Cane%20Craft"
              className="group relative md:col-span-5 h-72 sm:h-80 rounded-2xl overflow-hidden border border-slate-800"
            >
              <Image
                src="/image2.png"
                alt="Male artisan weaving bamboo basket alongside female artisan embroidering Nakshi Kantha"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                unoptimized
              />
              <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-600 text-white mb-2">
                  Bamboo &amp; Handloom
                </span>
                <h3 className="text-xl font-bold text-white">
                  Sylhet Bamboo &amp; Nakshi Kantha
                </h3>
                <p className="text-sm text-slate-200 mt-1">
                  Traditional craftsmanship preserved across rural cooperatives
                </p>
              </div>
            </Link>

            <Link
              href="/artisans"
              className="group relative md:col-span-4 h-60 rounded-2xl overflow-hidden border border-slate-800"
            >
              <Image
                src="/image1.png"
                alt="Rural GramBangla male and female artisans collaborating digitally"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                unoptimized
              />
              <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <h3 className="text-base font-bold text-white">
                  Digital Village Collectives
                </h3>
                <p className="text-xs text-slate-200 mt-1">
                  Direct mobile access to national &amp; global buyers
                </p>
              </div>
            </Link>

            <Link
              href="/buyer/custom-orders/create"
              className="group relative md:col-span-4 h-60 rounded-2xl overflow-hidden border border-slate-800"
            >
              <Image
                src="/image3.png"
                alt="Male and female artisans co-creating custom textile and terracotta pieces"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                unoptimized
              />
              <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <h3 className="text-base font-bold text-white">
                  Bespoke Custom Commissions
                </h3>
                <p className="text-xs text-slate-200 mt-1">
                  Tailored embroidery &amp; hand-painted home accents
                </p>
              </div>
            </Link>

            <Link
              href="/products"
              className="group relative md:col-span-4 h-60 rounded-2xl overflow-hidden border border-slate-800"
            >
              <Image
                src="/image4.png"
                alt="Artisan-packed parcel delivered safely across Bangladesh"
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                unoptimized
              />
              <div className="absolute inset-0 bg-linear-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <h3 className="text-base font-bold text-white">
                  Doorstep Courier Protection
                </h3>
                <p className="text-xs text-slate-200 mt-1">
                  Tracked nationwide delivery from GramBangla studios
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Popup - rendered last if active */}
      {popupBlock && <HomePopup block={popupBlock as unknown as IContentBlock} />}
    </div>
  );
}
