"use client";
import {
  ArrowRight,
  Mail,
  Instagram,
  Facebook,
  Twitter,
  Phone,
  MapPin,
  Palette,
} from "lucide-react";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-stone-950 text-stone-300 py-16 px-6 relative overflow-hidden">
      {/* Background design elements */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-900/15 rounded-full blur-3xl" />

      <div className="max-w-7xl mx-auto grid md:grid-cols-2 lg:grid-cols-5 gap-12 relative z-10">
        {/* Brand & Newsletter Column that takes 2 columns width */}
        <div className="lg:col-span-2 space-y-6">
          <div className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-orange-600 text-white shadow-sm">
              <Palette className="h-5 w-5" />
            </span>
            <span>
              Karigor<span className="text-orange-400">Haat</span>
            </span>
          </div>
          <p className="text-sm text-stone-400 leading-relaxed max-w-sm">
            A multi-vendor handicraft and custom order marketplace connecting
            skilled local artisans directly with buyers worldwide.
          </p>

          <div className="pt-4 space-y-3">
            <h5 className="text-white font-medium text-sm">
              Subscribe to our newsletter
            </h5>
            <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-500" />
                <input
                  type="email"
                  placeholder="your@email.com"
                  className="w-full bg-stone-900 border border-stone-800 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
                  required
                />
              </div>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
              >
                Subscribe <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="text-white font-semibold mb-6">Quick Links</h4>
          <ul className="space-y-3 text-sm">
            <li>
              <Link
                href="/about"
                className="hover:text-indigo-400 transition-colors flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-stone-700"></span>
                About Us
              </Link>
            </li>
            <li>
              <Link
                href="/products"
                className="hover:text-indigo-400 transition-colors flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-stone-700"></span>
                Marketplace
              </Link>
            </li>
            <li>
              <Link
                href="/artisans"
                className="hover:text-indigo-400 transition-colors flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-stone-700"></span>
                Our Artisans
              </Link>
            </li>
            <li>
              <Link
                href="/buyer/custom-orders/create"
                className="hover:text-indigo-400 transition-colors flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-stone-700"></span>
                Request Custom Order
              </Link>
            </li>
            <li>
              <Link
                href="/signup-artisan"
                className="hover:text-indigo-400 transition-colors flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-stone-700"></span>
                Become an Artisan
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h4 className="text-white font-semibold mb-6">Contact Us</h4>
          <ul className="space-y-4 text-sm">
            <li className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-orange-400 shrink-0 mt-0.5" />
              <span>
                123 Artisan Valley,
                <br />
                Dhaka, Bangladesh
              </span>
            </li>
            <li className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-orange-400 shrink-0" />
              <span>+880 1234-567890</span>
            </li>
            <li className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-orange-400 shrink-0" />
              <span>hello@karigorhaat.com</span>
            </li>
          </ul>
        </div>

        {/* Legal & Social */}
        <div>
          <h4 className="text-white font-semibold mb-6">Legal</h4>
          <ul className="space-y-3 text-sm mb-8">
            <li>
              <Link
                href="/privacy"
                className="hover:text-indigo-400 transition-colors flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-stone-700"></span>
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link
                href="/terms"
                className="hover:text-indigo-400 transition-colors flex items-center gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-stone-700"></span>
                Terms of Service
              </Link>
            </li>
          </ul>

          <h4 className="text-white font-semibold mb-4 text-sm">Follow Us</h4>
          <div className="flex gap-4">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-stone-800 hover:bg-indigo-600 p-2 rounded-lg transition-colors text-white"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-stone-800 hover:bg-indigo-600 p-2 rounded-lg transition-colors text-white"
            >
              <Facebook className="h-4 w-4" />
            </a>
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-stone-800 hover:bg-indigo-600 p-2 rounded-lg transition-colors text-white"
            >
              <Twitter className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-16 pt-8 border-t border-stone-800 flex flex-col md:flex-row items-center justify-between text-xs text-stone-500 gap-4">
        <p>© {new Date().getFullYear()} KarigorHaat. All rights reserved.</p>
        <div className="flex gap-4">
          <span>Handcrafted Marketplace for Local Artisans</span>
        </div>
      </div>
    </footer>
  );
}
