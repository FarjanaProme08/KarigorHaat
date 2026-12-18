import { Star, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function StaticSections() {
  return (
    <>
      {/* Mission Section */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <p className="text-emerald-600 font-medium mb-4">WHO WE ARE</p>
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
          <div className="relative h-96 rounded-3xl overflow-hidden shadow-2xl">
            <img
              src="/image2.png"
              alt="Artisan at work"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <p className="text-emerald-600 font-medium mb-4">FEATURE</p>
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
              <a href="#" className="text-emerald-600 font-medium">
                Learn more
              </a>
              <a
                href="/signup-artisan"
                className="text-muted-foreground hover:text-emerald-600 transition-colors"
              >
                Join now →
              </a>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="order-4 md:order-3">
            <p className="text-emerald-600 font-medium mb-4">FEATURE</p>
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
              <a href="#" className="text-emerald-600 font-medium">
                Learn more
              </a>
              <a
                href="/signup-artisan"
                className="text-muted-foreground hover:text-emerald-600 transition-colors"
              >
                Join now →
              </a>
            </div>
          </div>
          <div className="relative h-96 rounded-3xl overflow-hidden shadow-2xl order-3 md:order-4">
            <img
              src="/image3.png"
              alt="Custom designs"
              className="w-full h-full object-cover"
            />
          </div>



          {/* Feature 4 */}
          <div className="order-8 md:order-7">
            <p className="text-emerald-600 font-medium mb-4">FEATURE</p>
            <h3 className="text-3xl md:text-4xl font-bold mb-4 text-foreground">
              Safe payments and
              <br />
              delivery
            </h3>
            <p className="text-muted-foreground mb-6 text-lg">
              Secure transactions and reliable shipping ensure your handmade
              treasures arrive safely at your door
            </p>
            <div className="flex gap-4">
              <a href="#" className="text-emerald-600 font-medium">
                Learn more
              </a>
              <a
                href="/signup-artisan"
                className="text-muted-foreground hover:text-emerald-600 transition-colors"
              >
                Join now →
              </a>
            </div>
          </div>
          <div className="relative h-96 rounded-3xl overflow-hidden shadow-2xl order-7 md:order-8">
            <img
              src="/image4.png"
              alt="Delivery"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Impact Section */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto text-center mb-16">
          <p className="text-emerald-600 font-medium mb-4">IMPACT</p>
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-foreground">
            Empowering rural women
            <br />
            through digital craft
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
            Our platform is changing lives by connecting traditional artisans
            with global opportunities
          </p>
        </div>

        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-8">
          <div className="bg-linear-to-br from-red-500 to-red-600 dark:from-red-900/40 dark:to-red-800/20 rounded-3xl p-8 text-white border border-transparent dark:border-red-500/20">
            <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-teal-500 to-teal-600 flex items-center justify-center text-white mb-6 shadow-lg shadow-teal-500/20"></div>
            <h3 className="text-2xl font-bold mb-3">
              Support local craftsmanship
            </h3>
            <p className="text-white/90 mb-4">
              Directly empower rural artisans and preserve traditional
              techniques
            </p>
          </div>

          <div className="bg-linear-to-br from-yellow-400 to-lime-400 dark:from-emerald-950/40 dark:to-emerald-900/20 rounded-3xl p-8 text-gray-900 dark:text-foreground border border-transparent dark:border-emerald-500/20">
            <div className="w-16 h-16 bg-white/30 dark:bg-emerald-500/10 rounded-full mb-4"></div>
            <h3 className="text-2xl font-bold mb-3">Fostering independence</h3>
            <p className="text-gray-800 dark:text-muted-foreground mb-4">
              Creating sustainable income streams for women entrepreneurs
            </p>
          </div>

          <div className="bg-linear-to-br from-pink-500 to-orange-400 dark:from-orange-900/40 dark:to-orange-800/20 rounded-3xl p-8 text-white border border-transparent dark:border-orange-500/20">
            <div className="w-16 h-16 bg-white/20 dark:bg-orange-500/10 rounded-full mb-4"></div>
            <h3 className="text-2xl font-bold mb-3">Unique products</h3>
            <p className="text-white/90 mb-4">
              Discover one-of-a-kind handcrafted items with authentic stories
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-6 bg-linear-to-b from-emerald-50 to-background dark:from-emerald-950/20 dark:to-background border-t border-border">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-emerald-600 font-medium mb-4">PROCESS</p>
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
                  <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-white font-bold shrink-0 shadow-lg shadow-emerald-500/20">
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
                  <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-white font-bold shrink-0 shadow-lg shadow-emerald-500/20">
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
                  <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center text-white font-bold shrink-0 shadow-lg shadow-emerald-500/20">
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
                className="mt-8 inline-block bg-emerald-500 text-white px-8 py-3 rounded-full font-medium hover:bg-emerald-600 transition"
              >
                Get Started
              </Link>
            </div>
            <div className="relative h-96 rounded-3xl overflow-hidden shadow-2xl">
              <img
                src="/image1.png"
                alt="Artisan creating"
                className="w-full h-full object-cover"
              />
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
            {[1, 2, 3].map((i) => (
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
                  &quot;This platform has transformed my craft business. I can
                  now reach customers from around the world and support my
                  family.&quot;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-muted rounded-full"></div>
                  <div>
                    <p className="font-bold text-foreground">Priya Sharma</p>
                    <p className="text-sm text-muted-foreground">Textile Artisan</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 bg-linear-to-r from-green-900 to-emerald-950 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Join our community
          </h2>
          <p className="text-xl mb-8 text-amber-100">
            Start your journey as an artisan or discover unique handmade
            products today
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/signup-artisan"
              className="bg-white text-amber-900 px-8 py-4 rounded-full font-medium hover:bg-gray-100 transition"
            >
              Become an Artisan
            </Link>
            <Link
              href="/products"
              className="bg-emerald-500 text-white px-8 py-4 rounded-full font-medium hover:bg-emerald-600 transition"
            >
              Shop Now
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
