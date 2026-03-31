import { useEffect, useState } from "react";

export default function NotFound() {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; delay: number }>>([]);

  useEffect(() => {
    // Tạo particles animation
    const newParticles = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      delay: Math.random() * 5,
    }));
    setParticles(newParticles);

    // Track mouse position for parallax effect
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({
        x: (e.clientX / window.innerWidth - 0.5) * 20,
        y: (e.clientY / window.innerHeight - 0.5) * 20,
      });
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const handleGoHome = () => {
    window.location.href = "/";
  };

  const handleGoToTournaments = () => {
    window.location.href = "/tournaments";
  };

  return (
    <div className="min-h-screen bg-brand-bg-main flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated Background Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {particles.map((particle) => (
          <div
            key={particle.id}
            className="absolute w-1 h-1 rounded-full bg-brand-accent/30 animate-float"
            style={{
              left: `${particle.x}%`,
              top: `${particle.y}%`,
              animationDelay: `${particle.delay}s`,
              animationDuration: `${3 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      {/* Glowing Orbs - Theme specific */}
      <div
        className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-brand-accent/20 blur-3xl animate-pulse"
        style={{
          transform: `translate(${mousePosition.x * 0.5}px, ${mousePosition.y * 0.5}px)`,
        }}
      />
      <div
        className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-brand-accent-soft blur-3xl animate-pulse"
        style={{
          animationDelay: "1s",
          transform: `translate(${-mousePosition.x * 0.3}px, ${-mousePosition.y * 0.3}px)`,
        }}
      />

      {/* Floating Map Icon - Animated */}
      <div className="absolute top-10 right-10 opacity-10 animate-float">
        <svg className="w-32 h-32 text-brand-accent" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
        </svg>
      </div>

      <div className="relative z-10 w-full max-w-2xl mx-auto text-center">
        {/* Gaming Icon with Glow Effect */}
        <div className="inline-flex items-center justify-center w-24 h-24 mb-8 relative group">
          <div className="absolute inset-0 rounded-full bg-brand-accent/30 blur-xl group-hover:blur-2xl transition-all duration-300 animate-pulse" />
          <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-brand-accent to-brand-accent-soft border-2 border-brand-border-subtle shadow-[0_0_30px_var(--color-brand-glow)]">
            <svg className="w-12 h-12 text-brand-text-main" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2M12 7.5L11.5 10L9 10.5L11.5 11L12 13.5L12.5 11L15 10.5L12.5 10L12 7.5Z" />
            </svg>
          </div>
        </div>

        {/* Error Code with Animation */}
        <h1
          className="text-9xl font-bold mb-8 relative inline-block"
          style={{
            transform: `translate(${mousePosition.x * 0.1}px, ${mousePosition.y * 0.1}px)`,
          }}
        >
          <span className="bg-gradient-to-r from-brand-accent via-brand-accent-soft to-brand-accent bg-clip-text text-transparent drop-shadow-[0_0_20px_var(--color-brand-glow)] animate-pulse">
            404
          </span>
          {/* Glitch Effect */}
          <span className="absolute inset-0 bg-gradient-to-r from-brand-accent via-brand-accent-soft to-brand-accent bg-clip-text text-transparent opacity-0 group-hover:opacity-100 animate-glitch">
            404
          </span>
        </h1>

        {/* Main Message */}
        <h2 className="text-4xl font-bold text-brand-text-main mb-6 drop-shadow-lg animate-fade-in">
          Oops! Lạc đường rồi
        </h2>

        {/* Gaming-themed description with theme-aware styling */}
        <div className="bg-brand-surface/80 backdrop-blur-xl rounded-theme border-theme border-brand-border-subtle p-6 mb-8 shadow-theme-lg animate-slide-up">
          <p className="text-xl text-brand-text-main mb-4">
            Có vẻ như bạn đã đi lạc vào vùng đất chưa được khám phá! 🗺️
          </p>
          <p className="text-brand-text-muted">
            Trang bạn tìm kiếm không tồn tại trong arena này. Hãy quay về và tham gia những trận đấu hấp dẫn khác nhé!
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
          {/* Back to Home */}
          <button
            onClick={handleGoHome}
            className="btn-primary-theme inline-flex items-center justify-center gap-3 py-4 px-8 font-semibold transition-all duration-200 shadow-theme-lg hover:shadow-[0_0_30px_var(--color-brand-glow)] transform hover:-translate-y-0.5 hover:scale-105"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L9 5.414V17a1 1 0 102 0V5.414l5.293 5.293a1 1 0 001.414-1.414l-7-7z" />
            </svg>
            Về Trang Chủ
          </button>

          {/* Back to Tournament */}
          <button
            onClick={handleGoToTournaments}
            className="btn-outline-theme inline-flex items-center justify-center gap-3 py-4 px-8 font-medium transition-all duration-200 hover:bg-brand-accent-soft hover:scale-105"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            Xem Giải Đấu
          </button>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-brand-text-muted text-sm">
            &copy; {new Date().getFullYear()} Liên Quân Mobile Tournament
          </p>
        </div>
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) translateX(0px); }
          25% { transform: translateY(-20px) translateX(10px); }
          50% { transform: translateY(-40px) translateX(-10px); }
          75% { transform: translateY(-20px) translateX(5px); }
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes glitch {
          0%, 100% { transform: translate(0); }
          20% { transform: translate(-2px, 2px); }
          40% { transform: translate(-2px, -2px); }
          60% { transform: translate(2px, 2px); }
          80% { transform: translate(2px, -2px); }
        }
        .animate-float { animation: float 6s ease-in-out infinite; }
        .animate-fade-in { animation: fade-in 0.8s ease-out; }
        .animate-slide-up { animation: slide-up 1s ease-out 0.2s both; }
        .animate-glitch { animation: glitch 0.3s ease-in-out infinite; }
      `}</style>
    </div>
  );
}
