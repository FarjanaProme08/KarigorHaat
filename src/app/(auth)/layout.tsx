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
        <div className="absolute inset-0 bg-gradient-to-br from-stone-900/90 via-stone-800/80 to-emerald-950/40" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full text-stone-100 h-full">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-emerald-500/20 flex items-center justify-center backdrop-blur-sm border border-emerald-500/30">
              <div className="h-3 w-3 rounded-full bg-emerald-400" />
            </div>
            <span className="text-xl font-semibold tracking-tight">Sampurna</span>
          </div>

          <div className="space-y-6 max-w-md">
            <h1 className="text-4xl font-serif font-medium leading-tight text-stone-50">
              Empowering rural women artisans to thrive in the digital age.
            </h1>
            <p className="text-stone-400 text-lg leading-relaxed">
              Join a community that values craftsmanship, heritage, and fair trade. Connect directly with the hands that create.
            </p>
          </div>

          <div className="flex items-center gap-4 text-sm text-stone-500">
            <span>© 2025 Sampurna</span>
            <span className="h-1 w-1 rounded-full bg-stone-600" />
            <span>Made with ❤️ in BRACU</span>
          </div>
        </div>
      </div>

      {/* Right Side - Form Container */}
      <div className="flex-1 flex flex-col bg-white overflow-y-auto">
        <div className="w-full max-w-[440px] space-y-8 m-auto p-6 sm:p-10 lg:p-16">
          {/* Mobile Logo (Visible only on mobile) */}
          <div className="lg:hidden flex justify-center mb-8">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                <div className="h-3 w-3 rounded-full bg-emerald-600" />
              </div>
              <span className="text-xl font-semibold text-stone-900">Sampurna</span>
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
