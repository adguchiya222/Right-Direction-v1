export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center p-4">
      {/* Animated gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900" />
      
      {/* Decorative geometric patterns */}
      <div className="absolute inset-0 islamic-pattern opacity-60" />
      
      {/* Floating orbs */}
      <div className="absolute top-20 -left-20 w-72 h-72 bg-emerald-500/20 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-20 -right-20 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '3s' }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-teal-500/5 rounded-full blur-3xl" />
      
      {/* Stars decoration */}
      <div className="absolute top-10 right-10 text-amber-400/30 text-6xl animate-float" style={{ animationDelay: '1s' }}>✦</div>
      <div className="absolute bottom-20 left-10 text-amber-400/20 text-4xl animate-float" style={{ animationDelay: '4s' }}>✦</div>
      <div className="absolute top-1/3 right-1/4 text-emerald-400/20 text-3xl animate-float" style={{ animationDelay: '2s' }}>✧</div>
      
      {/* Content */}
      <div className="w-full max-w-md relative z-10">{children}</div>
    </div>
  );
}
