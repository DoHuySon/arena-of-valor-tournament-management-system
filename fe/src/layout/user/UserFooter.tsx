import { Link, useNavigate } from "react-router";
import { ThemeToggleButton } from "../../components/common/ThemeToggleButton";
import { useAuth } from "../../context/AuthContext";

const UserFooter: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <footer className="border-t border-brand-border-subtle bg-brand-surface-soft/80 backdrop-blur-md">
      <div className="mx-auto w-full max-w-screen-xl lg:max-w-screen-lg xl:max-w-screen-xl 2xl:max-w-[1400px] px-4 py-6 md:px-6 lg:px-8">
        {/* Main footer content - Grid layout */}
        <div className="grid grid-cols-1 gap-6 text-xs text-brand-text-muted md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Logo & About Us */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 overflow-hidden rounded-full border border-brand-border-subtle/40 bg-brand-surface-soft p-1.5">
                <img
                  src="/Arenium.png"
                  alt="Arenium Logo"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-[0.1em] text-brand-text-main">
                  Arenium
                </h3>
                <p className="text-[10px] text-brand-text-muted">
                  Tournament Hub
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-wide text-brand-text-main">
                Về chúng tôi
              </h4>
              <p className="text-[11px] leading-relaxed">
                Nền tảng quản lý giải đấu Arena of Valor chuyên nghiệp, hỗ trợ
                ban tổ chức, trọng tài và người chơi trong việc tổ chức và tham
                gia các giải đấu esports.
              </p>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-wide text-brand-text-main">
              Liên kết nhanh
            </h4>
            <nav className="flex flex-col gap-2">
              <Link
                to="/homepage"
                className="text-[11px] hover:text-brand-text-main transition-colors w-fit"
              >
                Trang chủ
              </Link>
              <Link
                to="/tournaments"
                className="text-[11px] hover:text-brand-text-main transition-colors w-fit"
              >
                Danh sách giải đấu
              </Link>
              <Link
                to="/quick-matches"
                className="text-[11px] hover:text-brand-text-main transition-colors w-fit"
              >
                Kết quả nhanh
              </Link>
              <Link
                to="/team-finder-demo"
                className="text-[11px] hover:text-brand-text-main transition-colors w-fit"
              >
                Tìm đội / Tìm thành viên
              </Link>
            </nav>
          </div>

          {/* Column 3: Contact Info */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-wide text-brand-text-main">
              Liên hệ
            </h4>
            <div className="flex flex-col gap-2.5">
              {/* Facebook Link */}
              <a
                href="https://www.facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-[11px] hover:text-brand-text-main transition-colors w-fit"
              >
                <svg
                  className="h-4 w-4"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <span>Facebook</span>
              </a>

              {/* Phone Number */}
              <a
                href="tel:+84123456789"
                className="flex items-center gap-2 text-[11px] hover:text-brand-text-main transition-colors w-fit"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
                <span>+84 123 456 789</span>
              </a>
            </div>
          </div>

          {/* Column 4: Theme & Auth Actions */}
          <div className="flex flex-col gap-3">
            <h4 className="text-[11px] font-semibold uppercase tracking-wide text-brand-text-main">
              Tùy chọn
            </h4>
            <div className="flex flex-col gap-3">
              {/* Theme Switcher */}
              <div className="flex items-center gap-2">
                <span className="text-[11px]">Giao diện:</span>
                <ThemeToggleButton />
              </div>

              {/* Login/Register Buttons (only if not logged in) */}
              {!user && (
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => navigate("/login")}
                    className="w-full rounded border border-brand-border-subtle bg-brand-accent px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-black transition-all hover:bg-brand-accent/90 hover:shadow-[0_0_10px_var(--color-brand-glow)]"
                  >
                    Đăng nhập
                  </button>
                  <button
                    onClick={() => navigate("/register")}
                    className="w-full rounded border border-brand-border-subtle bg-transparent px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-brand-text-main transition-all hover:bg-brand-surface-soft hover:border-brand-accent"
                  >
                    Đăng ký
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Copyright Bar */}
        <div className="mt-6 border-t border-brand-border-subtle/60 px-4 py-3 text-center text-[10px] text-brand-text-muted md:px-0">
          <p>
            © {new Date().getFullYear()} Arenium. Xây dựng cho cộng đồng giải
            đấu Arena of Valor.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default UserFooter;


