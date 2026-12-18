export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen supports-[height:100dvh]:h-[100dvh] w-full bg-stone-50 overflow-hidden">
      {/* Left Side - Artistic/Brand Visuals (Hidden on mobile) */}
      <div className="hidden lg:flex w-1/2 relative bg-stone-900 overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1606744837616-56c9a5c6a6eb?q=80&w=2535&auto=format&fit=crop')] bg-cover bg-center opacity-40 mix-blend-overlay" />
        <div className="absolute inset-0 bg-gradient-to-br from-stone-900/90 via-indigo-950/75 to-orange-950/45" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full text-stone-100 h-full">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-indigo-500/25 flex items-center justify-center backdrop-blur-sm border border-indigo-400/35">
              <div className="h-3 w-3 rounded-full bg-orange-400" />
            </div>
            <span className="text-xl font-semibold tracking-tight">KarigorHaat</span>
          </div>

          <div className="space-y-6 max-w-md">
            <h1 className="text-4xl font-serif font-medium leading-tight text-stone-50">
              Connecting skilled artisans with buyers through authentic craftsmanship.
            </h1>
            <p className="text-stone-300 text-lg leading-relaxed">
              Explore our multi-vendor handicraft marketplace, shop curated handmade pieces, and collaborate directly on custom orders.
            </p>
          </div>

          <div className="flex items-center gap-4 text-sm text-stone-400">
            <span>© 2026 KarigorHaat</span>
            <span className="h-1 w-1 rounded-full bg-stone-600" />
            <span>Multi-Vendor Handicraft Marketplace</span>
          </div>
        </div>
      </div>

      {/* Right Side - Form Container */}
      <div className="flex-1 flex flex-col bg-white overflow-y-auto">
        <div className="w-full max-w-[440px] space-y-8 m-auto p-6 sm:p-10 lg:p-16">
          {/* Mobile Logo (Visible only on mobile) */}
          <div className="lg:hidden flex justify-center mb-8">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center">
                <div className="h-3 w-3 rounded-full bg-indigo-600" />
              </div>
              <span className="text-xl font-semibold text-stone-900">KarigorHaat</span>
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
