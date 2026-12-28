import { Star, ArrowRight, Store, Palette, MessageSquare, Compass } from "lucide-react";
import Link from "next/link";

export default function StaticSections() {
  return (
    <>
      {/* Mission Section */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-indigo-600 dark:text-indigo-400 font-medium mb-4">WHO WE ARE</p>
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-foreground">
            Transforming traditional
            <br />
            crafts into digital
            <br />
            opportunities
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            We connect skilled rural artisans with customers worldwide, creating
            sustainable livelihoods and preserving cultural heritage
          </p>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 bg-muted/30">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          {/* Feature 1 */}
          <div className="relative h-72 rounded-3xl overflow-hidden bg-linear-to-br from-indigo-600 to-indigo-800 text-white p-8 flex flex-col justify-between shadow-lg">
            <Store className="h-10 w-10 text-orange-300" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200 mb-1">
                Verified Catalog
              </p>
              <p className="text-xl font-bold">
                Authentic Bangladeshi Craft Storefronts
              </p>
            </div>
          </div>
          <div>
            <p className="text-indigo-600 dark:text-indigo-400 font-medium mb-4">FEATURE</p>
            <h3 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">
              Handmade craft
              <br />
              marketplace
            </h3>
            <p className="text-muted-foreground mb-6 text-lg">
              A vibrant online platform where authentic handmade products meet
              conscious buyers seeking quality and meaning
            </p>
            <div className="flex gap-4">
              <Link href="/products" className="text-indigo-600 dark:text-indigo-400 font-medium">
                Browse products
              </Link>
              <Link
                href="/signup-artisan"
                className="text-muted-foreground hover:text-orange-600 transition-colors"
              >
                Join now →
              </Link>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="order-4 md:order-3">
            <p className="text-orange-600 dark:text-orange-400 font-medium mb-4">FEATURE</p>
            <h3 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">
              Custom product
              <br />
              design
            </h3>
            <p className="text-muted-foreground mb-6 text-lg">
              Work directly with artisans to create personalized pieces that
              tell your unique story
            </p>
            <div className="flex gap-4">
              <Link href="/buyer/custom-orders/create" className="text-indigo-600 dark:text-indigo-400 font-medium">
                Request custom order
              </Link>
              <Link
                href="/signup-artisan"
                className="text-muted-foreground hover:text-orange-600 transition-colors"
              >
                Join now →
              </Link>
            </div>
          </div>
          <div className="relative h-72 rounded-3xl overflow-hidden bg-linear-to-br from-orange-600 to-amber-700 text-white p-8 flex flex-col justify-between shadow-lg order-3 md:order-4">
            <Palette className="h-10 w-10 text-indigo-100" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-orange-100 mb-1">
                Made To Order
              </p>
              <p className="text-xl font-bold">
                Upload Design References &amp; Custom Specs
              </p>
            </div>
          </div>



          {/* Feature 4 */}
          <div className="order-8 md:order-7">
            <p className="text-indigo-600 dark:text-indigo-400 font-medium mb-4">FEATURE</p>
            <h3 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">
              Direct artisan
              <br />
              collaboration
            </h3>
            <p className="text-muted-foreground mb-6 text-lg">
              Chat directly with verified craftspeople to negotiate custom
              orders, track work, and celebrate local artistry
            </p>
            <div className="flex gap-4">
              <Link href="/artisans" className="text-indigo-600 dark:text-indigo-400 font-medium">
                Explore artisans
              </Link>
              <Link
                href="/signup-artisan"
                className="text-muted-foreground hover:text-orange-600 transition-colors"
              >
                Join now →
              </Link>
            </div>
          </div>
          <div className="relative h-72 rounded-3xl overflow-hidden bg-linear-to-br from-slate-800 to-indigo-900 text-white p-8 flex flex-col justify-between shadow-lg order-7 md:order-8">
            <MessageSquare className="h-10 w-10 text-orange-400" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200 mb-1">
                Live Collaboration
              </p>
              <p className="text-xl font-bold">
                Direct Buyer-to-Artisan Quote &amp; Delivery Tracking
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Impact Section */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto text-center mb-16">
          <p className="text-orange-600 dark:text-orange-400 font-medium mb-4">IMPACT</p>
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-foreground">
            Empowering local artisans
            <br />
            through digital craft
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            KarigorHaat connects traditional craftspeople with buyers seeking
            authentic handmade goods and bespoke custom creations
          </p>
        </div>

        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-8">
          <div className="bg-linear-to-br from-indigo-600 to-indigo-700 dark:from-indigo-900/50 dark:to-indigo-800/30 rounded-3xl p-8 text-white border border-transparent dark:border-indigo-500/20">
            <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white mb-6 shadow-lg shadow-orange-500/20"></div>
            <h3 className="text-2xl font-bold mb-3">
              Support local craftsmanship
            </h3>
            <p className="text-white/90 mb-4">
              Directly empower skilled artisans and preserve traditional
              techniques
            </p>
          </div>

          <div className="bg-linear-to-br from-amber-100 to-orange-100 dark:from-indigo-950/40 dark:to-indigo-900/20 rounded-3xl p-8 text-gray-900 dark:text-foreground border border-transparent dark:border-indigo-500/20">
            <div className="w-16 h-16 bg-white/60 dark:bg-indigo-500/15 rounded-full mb-4"></div>
            <h3 className="text-2xl font-bold mb-3">Fostering independence</h3>
            <p className="text-gray-800 dark:text-muted-foreground mb-4">
              Creating sustainable income streams for independent craftspeople
            </p>
          </div>

          <div className="bg-linear-to-br from-orange-500 to-rose-500 dark:from-orange-900/40 dark:to-orange-800/20 rounded-3xl p-8 text-white border border-transparent dark:border-orange-500/20">
            <div className="w-16 h-16 bg-white/20 dark:bg-orange-500/10 rounded-full mb-4"></div>
            <h3 className="text-2xl font-bold mb-3">Unique products</h3>
            <p className="text-white/90 mb-4">
              Discover one-of-a-kind handcrafted items with authentic stories
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6 bg-linear-to-b from-indigo-50/70 to-background dark:from-indigo-950/20 dark:to-background border-t border-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-indigo-600 dark:text-indigo-400 font-medium mb-4">PROCESS</p>
            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-foreground">
              How it works
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Getting started is simple - follow these easy steps to connect
              with artisans
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-16 items-center">
            <div>
              <div className="space-y-8">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold shrink-0 shadow-lg shadow-indigo-500/20">
                    1
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2 text-foreground">
                      Create your profile
                    </h3>
                    <p className="text-muted-foreground">
                      Set up your account and tell us about your interests
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-bold shrink-0 shadow-lg shadow-indigo-500/20">
                    2
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2 text-foreground">
                      Browse artisan profiles
                    </h3>
                    <p className="text-muted-foreground">
                      Discover talented artisans and their unique creations
                    </p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-orange-600 rounded-2xl flex items-center justify-center text-white font-bold shrink-0 shadow-lg shadow-orange-500/20">
                    3
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2 text-foreground">
                      Order or customize
                    </h3>
                    <p className="text-muted-foreground">
                      Choose from existing products or request custom designs
                    </p>
                  </div>
                </div>
              </div>
              <Link
                href="/products"
                className="mt-8 inline-block bg-indigo-600 text-white px-8 py-3 rounded-full font-medium hover:bg-indigo-700 transition"
              >
                Get Started
              </Link>
            </div>
            <div className="relative h-72 rounded-3xl overflow-hidden bg-linear-to-br from-indigo-700 via-indigo-800 to-orange-700 text-white p-8 flex flex-col justify-between shadow-lg">
              <Compass className="h-10 w-10 text-orange-200" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200 mb-1">
                  Nationwide Network
                </p>
                <p className="text-xl font-bold">
                  Connecting Rajshahi, Sonargaon &amp; Sylhet Makers
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-6 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-foreground">
              Testimonials
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Hear from our community of artisans and customers
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: "Rafiqul Islam",
                role: "Pottery & Terracotta Artisan",
                quote:
                  "This platform has transformed my craft business. I can now reach customers from around the world and support my family.",
              },
              {
                name: "Tanvir Ahmed",
                role: "Customer",
                quote:
                  "I love how I can directly connect with artisans and commission unique pieces. The quality and craftsmanship is outstanding.",
              },
              {
                name: "Shamima Akter",
                role: "Jamdani & Handloom Artisan",
                quote:
                  "KarigorHaat has given me the opportunity to earn a sustainable income while preserving our traditional handloom techniques.",
              },
            ].map((item, i) => (
              <div key={i} className="bg-card p-8 rounded-3xl shadow-lg border border-border">
                <div className="flex gap-1 mb-4">
                  {[...Array(5)].map((_, j) => (
                    <Star
                      key={j}
                      size={18}
                      className="fill-yellow-400 text-yellow-400"
                    />
                  ))}
                </div>
                <p className="text-muted-foreground mb-6 italic">
                  &quot;{item.quote}&quot;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-muted rounded-full"></div>
                  <div>
                    <p className="font-bold text-foreground">{item.name}</p>
                    <p className="text-sm text-muted-foreground">{item.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-linear-to-r from-indigo-950 via-indigo-900 to-orange-950 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Join KarigorHaat
          </h2>
          <p className="text-xl mb-8 text-orange-100">
            Start your journey as an artisan or discover unique handmade
            products today
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/signup-artisan"
              className="bg-white text-indigo-900 px-8 py-4 rounded-full font-medium hover:bg-gray-100 transition"
            >
              Become an Artisan
            </Link>
            <Link
              href="/products"
              className="bg-orange-600 text-white px-8 py-4 rounded-full font-medium hover:bg-orange-700 transition"
            >
              Shop Now
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
