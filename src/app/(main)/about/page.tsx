import { Metadata } from "next";
import {
  Users,
  Heart,
  Handshake,
  TrendingUp,
  Shield,
  Wallet,
  Globe,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Us | Sampurna",
  description:
    "Sampurna empowers rural artisans by connecting them directly with buyers, eliminating middlemen, and providing sustainable livelihood support.",
};

const stats = [
  { value: "500+", label: "Artisans Empowered" },
  { value: "10,000+", label: "Products Sold" },
  { value: "50+", label: "Craft Categories" },
];

const values = [
  {
    icon: Heart,
    title: "Artisan First",
    description:
      "Every decision we make prioritizes the welfare and growth of our artisan community.",
  },
  {
    icon: Handshake,
    title: "Fair Trade",
    description:
      "We ensure artisans receive fair prices for their craftsmanship, eliminating exploitative middlemen.",
  },
  {
    icon: Shield,
    title: "Trust & Transparency",
    description:
      "We build trust through transparent pricing, honest communication, and reliable service.",
  },
  {
    icon: TrendingUp,
    title: "Sustainable Growth",
    description:
      "We focus on long-term sustainable growth for artisans, not just short-term profits.",
  },
];

const features = [
  {
    icon: Globe,
    title: "Direct Market Access",
    description:
      "Artisans sell directly to buyers worldwide, earning 40-60% more than through traditional middlemen.",
    color: "bg-emerald-500",
  },
  {
    icon: Sparkles,
    title: "Portfolio Showcase",
    description:
      "Beautiful digital portfolios to showcase craftsmanship and attract customers globally.",
    color: "bg-purple-500",
  },
  {
    icon: Users,
    title: "Community Support",
    description:
      "Join a thriving community of artisans sharing knowledge, techniques, and opportunities.",
    color: "bg-blue-500",
  },
];

const team = [
  {
    name: "Arif Islam",
    role: "Founder & CEO",
    description:
      "Passionate about rural development, digital empowerment, and sustainable sourcing across Bangladesh.",
    image:
      "https://ui-avatars.com/api/?name=Arif+Islam&background=10b981&color=fff&size=512",
  },
  {
    name: "Sadia Rahman",
    role: "Head of Artisan Outreach",
    description:
      "Working directly with artisans to preserve traditional aesthetics and ensure fair trade compliance.",
    image:
      "https://ui-avatars.com/api/?name=Sadia+Rahman&background=059669&color=fff&size=512",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative bg-linear-to-br from-emerald-600 via-emerald-500 to-teal-500 text-white overflow-hidden">
        <div className="absolute inset-0 bg-linear-to-br from-emerald-600/20 to-teal-600/20 blur-3xl" />
        <div className="absolute inset-0 bg-[url('/pattern.svg')] opacity-10" />
        <div className="container mx-auto px-4 py-20 md:py-28 relative">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
              Empowering Artisans,
              <br />
              <span className="text-emerald-200">Preserving Heritage</span>
            </h1>
            <p className="text-lg md:text-xl text-emerald-100 mb-8 leading-relaxed">
              Sampurna connects rural artisans directly with buyers, ensuring
              fair prices for authentic handcrafted products while preserving
              Bangladesh's rich cultural heritage.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/artisans"
                className="px-8 py-3 bg-white text-emerald-600 font-semibold rounded-lg hover:bg-emerald-50 transition-colors"
              >
                Meet Our Artisans
              </Link>
              <Link
                href="/products"
                className="px-8 py-3 bg-emerald-700 text-white font-semibold rounded-lg hover:bg-emerald-800 transition-colors"
              >
                Explore Products
              </Link>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-linear-to-t from-white to-transparent" />
        <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-emerald-600 mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-600 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                Our Mission
              </h2>
              <p className="text-lg text-gray-600 leading-relaxed">
                We believe every artisan deserves a fair chance to thrive. By
                cutting out middlemen and providing direct market access,
                Sampurna helps artisans earn{" "}
                <span className="text-emerald-600 font-semibold">
                  40-60% more
                </span>{" "}
                for their handcrafted products. Our platform showcases their
                incredible craftsmanship to the world.
              </p>
            </div>

            {/* Problem & Solution */}
            <div className="grid md:grid-cols-2 gap-8">
              <div className="bg-red-50 rounded-2xl p-8 border border-red-100">
                <h3 className="text-xl font-bold text-red-800 mb-4">
                  The Problem
                </h3>
                <ul className="space-y-3 text-red-700">
                  <li className="flex items-start gap-2">
                    <span className="text-red-500 mt-1">✕</span>
                    Middlemen take 40-60% of product value
                  </li>

                  <li className="flex items-start gap-2">
                    <span className="text-red-500 mt-1">✕</span>
                    Limited market reach beyond local area
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-red-500 mt-1">✕</span>
                    Traditional crafts dying due to low income
                  </li>
                </ul>
              </div>

              <div className="bg-emerald-50 rounded-2xl p-8 border border-emerald-100">
                <h3 className="text-xl font-bold text-emerald-800 mb-4">
                  Our Solution
                </h3>
                <ul className="space-y-3 text-emerald-700">
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500 mt-1">✓</span>
                    Direct sales to buyers, fair prices guaranteed
                  </li>

                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500 mt-1">✓</span>
                    Digital portfolios reaching global audience
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-500 mt-1">✓</span>
                    Preserving heritage through sustainable income
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              What We Offer
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              A comprehensive platform designed to support artisans at every
              step of their journey
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div
                  className={`${feature.color} w-12 h-12 rounded-lg flex items-center justify-center mb-4`}
                >
                  <feature.icon className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Our Values
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              The principles that guide everything we do
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value) => (
              <div key={value.title} className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-emerald-100 rounded-full flex items-center justify-center">
                  <value.icon className="h-8 w-8 text-emerald-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  {value.title}
                </h3>
                <p className="text-gray-600 text-sm">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Meet the Team
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              The human beings working relentlessly behind the scenes to make
              this marketplace a reality.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {team.map((member) => (
              <div key={member.name} className="text-center group">
                <div className="relative w-40 h-40 mx-auto mb-6 rounded-full overflow-hidden border-4 border-emerald-50 group-hover:border-emerald-100 transition-colors">
                  <img
                    src={member.image}
                    alt={member.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-1">
                  {member.name}
                </h3>
                <div className="text-emerald-600 font-medium mb-3">
                  {member.role}
                </div>
                <p className="text-gray-600 text-sm leading-relaxed max-w-xs mx-auto">
                  {member.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-amber-500 to-orange-500">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Support Artisans?
          </h2>
          <p className="text-lg text-amber-100 mb-8 max-w-2xl mx-auto">
            Every purchase you make directly supports a rural artisan family.
            Join us in preserving traditional craftsmanship.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              href="/products"
              className="px-8 py-3 bg-white text-amber-600 font-semibold rounded-lg hover:bg-amber-50 transition-colors"
            >
              Shop Now
            </Link>
            <Link
              href="/signup-artisan"
              className="px-8 py-3 bg-amber-700 text-white font-semibold rounded-lg hover:bg-amber-800 transition-colors"
            >
              Become an Artisan
            </Link>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="py-16 bg-gray-900 text-white">
        <div className="container mx-auto px-4 text-center">
          <h3 className="text-2xl font-bold mb-4">Get in Touch</h3>
          <p className="text-gray-400 mb-6">
            Have questions? We'd love to hear from you.
          </p>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 transition-colors"
          >
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}
