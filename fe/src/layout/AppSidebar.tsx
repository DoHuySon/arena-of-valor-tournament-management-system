import { useCallback, useEffect, useRef, useState } from "react";
import { CiLogout } from "react-icons/ci";
import {
  FaCalendarAlt,
  // FaUserShield,
  FaChartLine,
  FaClipboardCheck,
  FaExclamationTriangle,
  FaHandHoldingUsd,
  FaHeadset,
  FaMoneyBillWave,
  FaTachometerAlt,
  FaTrophy,
  FaUsers
} from "react-icons/fa";
import { Link, useLocation, useNavigate } from "react-router";
import { ThemeToggleButton } from "../components/common/ThemeToggleButton";
import { useAuth } from "../context/AuthContext";
import { useSidebar } from "../context/SidebarContext";


// Giả sử các icon này được import từ thư viện icon
import {
  //BoxCubeIcon,
  ChevronDownIcon,
  //GridIcon,
  HorizontaLDots,
} from "../icons";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean; icon?: React.ReactNode; }[];
  allowedRoles: string[];
};

const navItems: NavItem[] = [
  // {
  //   icon: <FaUserShield />,
  //   name: "Bảng điều khiển Admin",
  //   subItems: [
  //       { name: "Dashboard Quản Trị", path: "/admin-dashboard", pro: false },
  //       { name: "Quản lý tài khoản", path: "/admin/management-user", pro: false },
  //       { name: "Quản lý hỗ trợ", path: "/admin/management-support", pro: false },
  //       { name: "Quản lý giao dịch", path: "/admin/management-transaction", pro: false },
  //   ],
  //   allowedRoles: ["ADMIN"],
  // },
// <<<<<<< HEAD
//     {
//         icon: <FaTachometerAlt />,
//         name: "Dashboard Quản Trị",
//         path: "/admin-dashboard",
//         allowedRoles: ["ADMIN"],
//     },
//     {
//         icon: <FaUsers />,
//         name: "Quản lý tài khoản",
//         path: "/admin/management-user",
//         allowedRoles: ["ADMIN"],
//     },
//     {
//         icon: <FaMoneyBillWave />,
//         name: "Quản lý giao dịch",
//         path: "/admin/management-transaction",
//         allowedRoles: ["ADMIN"],
//     },
//     {
//         icon: <FaHeadset />,
//         name: "Quản lý hỗ trợ",
//         path: "/admin/management-support",
//         allowedRoles: ["ADMIN"],
//     },
// =======
  {
    icon: <FaTachometerAlt />,
    name: "Dashboard Quản Trị",
    path: "/admin-dashboard",
    allowedRoles: ["ADMIN"],
  },
  {
    icon: <FaUsers />,
    name: "Quản lý tài khoản",
    path: "/admin/management-user",
    allowedRoles: ["ADMIN"],
  },
  {
    icon: <FaMoneyBillWave />,
    name: "Quản lý giao dịch",
    path: "/admin/management-transaction",
    allowedRoles: ["ADMIN"],
  },
  {
    icon: <FaHandHoldingUsd />,
    name: "Chuyển phí đăng ký",
    path: "/admin/management-payout",
    allowedRoles: ["ADMIN"],
  },
  {
    icon: <FaHeadset />,
    name: "Quản lý hỗ trợ",
    path: "/admin/management-support",
    allowedRoles: ["ADMIN"],
  },
  {
    icon: <FaHandHoldingUsd />,
    name: "Quản lý hoàn tiền",
    path: "/admin/management-refund",
    allowedRoles: ["ADMIN"],
  },
// >>>>>>> 8344c1d4b13cfc40915e9ae6941fd6747f9c7372
  {
    icon: <FaChartLine />,
    name: "Bảng điều khiển giải đấu",
    path: "/tournament-dashboard",
    allowedRoles: ["TOURNAMENT_LEADER"],
  },
  {
    icon: <FaTrophy />,
    name: "Quản lý giải đấu",
    path: "/tournament",
    allowedRoles: ["TOURNAMENT_LEADER"],
  },
  {
    icon: <FaCalendarAlt />,
    name: "Quản lý mùa giải",
    path: "/season-management",
    allowedRoles: ["TOURNAMENT_LEADER"],
  },
  {
    icon: <FaExclamationTriangle />,
    name: "Quản lý báo cáo vi phạm",
    path: "/tournament-leader/reports",
    allowedRoles: ["TOURNAMENT_LEADER"],
  },
  {
    icon: <FaTachometerAlt />,
    name: "Bảng điều khiển",
    path: "/referee/dashboard",
    allowedRoles: ["REFEREE"],
  },
  {
    icon: <FaClipboardCheck />,
    name: "Check-in và Tính điểm",
    path: "/referee/work?page=matches",
    allowedRoles: ["REFEREE"],
  },
  // {
  //   name: "Check-in đội",
  //   icon: <TableIcon />,
  //   path: "/referee/work?page=check-in",
  //   allowedRoles: ["REFEREE"],
  // },
];


const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, toggleSidebar, toggleMobileSidebar } = useSidebar();
  const { user, logout } = useAuth(); // Lấy user và logout từ AuthContext
  const userRole = user?.role || "guest"; // Nếu không có user, mặc định là guest
  const location = useLocation();
  const navigate = useNavigate();

  const handleToggle = () => {
    if (window.innerWidth >= 1024) {
      toggleSidebar();
    } else {
      toggleMobileSidebar();
    }
  };

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: "main" | "others";
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Lọc các mục điều hướng dựa trên vai trò người dùng
  const filteredNavItems = navItems.filter((item) =>
    item.allowedRoles.includes(userRole)
  );

  const isActive = useCallback(
    (path: string) => {
      // For paths with query params, check both pathname and search
      if (path.includes('?')) {
        const [pathname, search] = path.split('?');
        return location.pathname === pathname && location.search.includes(search);
      }
      return location.pathname === path;
    },
    [location.pathname, location.search]
  );

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (
        prevOpenSubmenu &&
        prevOpenSubmenu.type === menuType &&
        prevOpenSubmenu.index === index
      ) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  const handleLogout = () => {
    logout();
    navigate("/signin");
  };

  const renderMenuItems = (items: NavItem[], menuType: "main" | "others") => (
    <ul className="flex flex-col gap-4">
      {items.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <>
              <button
                onClick={() => handleSubmenuToggle(index, menuType)}
                className={`menu-item group ${openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
                  } cursor-pointer ${!isExpanded ? "lg:justify-center" : "lg:justify-start"
                  }`}
              >
                <span
                  className={`menu-item-icon-size ${openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                    }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isMobileOpen) && (
                  <span className="menu-item-text">
                    {nav.name}
                  </span>
                )}
                {(isExpanded || isMobileOpen) && (
                  <ChevronDownIcon
                    className={`ml-auto w-5 h-5 transition-transform duration-200 ${openSubmenu?.type === menuType &&
                      openSubmenu?.index === index
                      ? "rotate-180 text-brand-accent"
                      : "text-brand-text-muted"
                      }`}
                  />
                )}
              </button>
            </>
          ) : (
            nav.path && (
              <Link
                to={nav.path}
                className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                  }`}
              >
                <span
                  className={`menu-item-icon-size ${isActive(nav.path)
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                    }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isMobileOpen) && (
                  <span className="menu-item-text">{nav.name}</span>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${menuType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : "0px",
              }}
            >
              <ul className="mt-2 space-y-1 ml-9">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    {subItem.path === "/logout" ? (
                      <button
                        onClick={handleLogout}
                        className="menu-dropdown-item menu-dropdown-item-inactive w-full text-left flex items-center gap-2 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
                      >
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          className="fill-current"
                        >
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M15.1007 19.247C14.6865 19.247 14.3507 18.9112 14.3507 18.497L14.3507 14.245H12.8507V18.497C12.8507 19.7396 13.8581 20.747 15.1007 20.747H18.5007C19.7434 20.747 20.7507 19.7396 20.7507 18.497L20.7507 5.49609C20.7507 4.25345 19.7433 3.24609 18.5007 3.24609H15.1007C13.8581 3.24609 12.8507 4.25345 12.8507 5.49609V9.74501L14.3507 9.74501V5.49609C14.3507 5.08188 14.6865 4.74609 15.1007 4.74609L18.5007 4.74609C18.9149 4.74609 19.2507 5.08188 19.2507 5.49609L19.2507 18.497C19.2507 18.9112 18.9149 19.247 18.5007 19.247H15.1007ZM3.25073 11.9984C3.25073 12.2144 3.34204 12.4091 3.48817 12.546L8.09483 17.1556C8.38763 17.4485 8.86251 17.4487 9.15549 17.1559C9.44848 16.8631 9.44863 16.3882 9.15583 16.0952L5.81116 12.7484L16.0007 12.7484C16.4149 12.7484 16.7507 12.4127 16.7507 11.9984C16.7507 11.5842 16.4149 11.2484 16.0007 11.2484L5.81528 11.2484L9.15585 7.90554C9.44864 7.61255 9.44847 7.13767 9.15547 6.84488C8.86248 6.55209 8.3876 6.55226 8.09481 6.84525L3.52309 11.4202C3.35673 11.5577 3.25073 11.7657 3.25073 11.9984Z"
                          />
                        </svg>
                        {subItem.name}
                      </button>
                    ) : (
                      <Link
                        to={subItem.path}
                        className={`menu-dropdown-item ${isActive(subItem.path)
                          ? "menu-dropdown-item-active"
                          : "menu-dropdown-item-inactive"
                          } flex items-center gap-2`}
                      >
                        {subItem.name === "Tài khoản" && (
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="fill-current"
                          >
                            <path
                              fillRule="evenodd"
                              clipRule="evenodd"
                              d="M12 3.5C7.30558 3.5 3.5 7.30558 3.5 12C3.5 14.1526 4.3002 16.1184 5.61936 17.616C6.17279 15.3096 8.24852 13.5955 10.7246 13.5955H13.2746C15.7509 13.5955 17.8268 15.31 18.38 17.6167C19.6996 16.119 20.5 14.153 20.5 12C20.5 7.30558 16.6944 3.5 12 3.5ZM17.0246 18.8566V18.8455C17.0246 16.7744 15.3457 15.0955 13.2746 15.0955H10.7246C8.65354 15.0955 6.97461 16.7744 6.97461 18.8455V18.856C8.38223 19.8895 10.1198 20.5 12 20.5C13.8798 20.5 15.6171 19.8898 17.0246 18.8566ZM2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12ZM11.9991 7.25C10.8847 7.25 9.98126 8.15342 9.98126 9.26784C9.98126 10.3823 10.8847 11.2857 11.9991 11.2857C13.1135 11.2857 14.0169 10.3823 14.0169 9.26784C14.0169 8.15342 13.1135 7.25 11.9991 7.25ZM8.48126 9.26784C8.48126 7.32499 10.0563 5.75 11.9991 5.75C13.9419 5.75 15.5169 7.32499 15.5169 9.26784C15.5169 11.2107 13.9419 12.7857 11.9991 12.7857C10.0563 12.7857 8.48126 11.2107 8.48126 9.26784Z"
                            />
                          </svg>
                        )}
                        {subItem.name === "Đổi mật khẩu" && (
                          <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                            className="fill-current"
                          >
                            <path
                              fillRule="evenodd"
                              clipRule="evenodd"
                              d="M7.25 8C7.25 5.37665 9.37665 3.25 12 3.25C14.6234 3.25 16.75 5.37665 16.75 8V10.0546C17.8648 10.1379 18.5907 10.348 19.1213 10.8787C20 11.7574 20 13.1716 20 16C20 18.8284 20 20.2426 19.1213 21.1213C18.2426 22 16.8284 22 14 22H10C7.17157 22 5.75736 22 4.87868 21.1213C4 20.2426 4 18.8284 4 16C4 13.1716 4 11.7574 4.87868 10.8787C5.40931 10.348 6.13525 10.1379 7.25 10.0546V8ZM8.75 8V10.0036C9.14634 10 9.56078 10 10 10H14C14.4392 10 14.8537 10 15.25 10.0036V8C15.25 6.20507 13.7949 4.75 12 4.75C10.2051 4.75 8.75 6.20507 8.75 8ZM12 13.25C12.4142 13.25 12.75 13.5858 12.75 14V18C12.75 18.4142 12.4142 18.75 12 18.75C11.5858 18.75 11.25 18.4142 11.25 18V14C11.25 13.5858 11.5858 13.25 12 13.25Z"
                            />
                          </svg>
                        )}
                        {subItem.name}
                        <span className="flex items-center gap-1 ml-auto">
                          {subItem.new && (
                            <span
                              className={`ml-auto ${isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                                } menu-dropdown-badge`}
                            >
                              new
                            </span>
                          )}
                          {subItem.pro && (
                            <span
                              className={`ml-auto ${isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                                } menu-dropdown-badge`}
                            >
                              pro
                            </span>
                          )}
                        </span>
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <aside
      className={`fixed flex flex-col top-0 px-5 left-0 h-screen border-r border-brand-border-subtle bg-gradient-to-b from-brand-surface-soft to-brand-bg-main text-brand-text-main shadow-[0_0_15px_rgba(0,0,0,0.3)] transition-all duration-300 ease-in-out z-50
        ${isExpanded || isMobileOpen ? "w-[290px]" : "w-[90px]"}
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0`}
    >
      {/* Logo and Toggle Section */}
      <div className="py-6 pb-6 border-b border-brand-border-subtle/60">
        <div className="flex items-center justify-between gap-2">
          {/* Toggle Button - Left */}
          <button
            className="p-2 text-brand-text-muted hover:text-brand-text-main transition-colors"
            onClick={handleToggle}
            aria-label="Toggle Sidebar"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          {/* Logo - Right */}
          {(isExpanded || isMobileOpen) && (
            <div className="flex items-center gap-3 flex-1 justify-end">
              <Link
                to="/homepage"
                className="flex items-center gap-3 transition-all duration-200"
              >
                <div className="flex flex-col">
                  <span className="font-bold text-brand-text-main text-2xl tracking-[0.18em]">
                    Arenium
                  </span>
                </div>
                <div className="overflow-hidden rounded-full h-9 w-9 shrink-0 border border-brand-border-subtle shadow-[0_0_12px_var(--color-brand-glow)]">
                  <img
                    src="/Arenium.png"
                    alt="Arenium Logo"
                    className="w-full h-full object-cover"
                  />
                </div>
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col flex-1 overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6 flex-1">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 text-[11px] uppercase flex leading-5 tracking-[0.18em] text-brand-text-muted ${!isExpanded ? "lg:justify-center" : "justify-start"
                  }`}
              >
                {isExpanded || isMobileOpen ? (
                  "Menu"
                ) : (
                  <HorizontaLDots className="size-6" />
                )}
              </h2>
              {renderMenuItems(filteredNavItems, "main")}
            </div>
          </div>
        </nav>

        {/* Bottom Section - Theme Toggle, Logout and Profile */}
        <div className="mt-auto pb-6 border-t border-brand-border-subtle/60 pt-4">
          {/* Theme Toggle Button */}
          <div className={`mb-2 ${!isExpanded && !isMobileOpen ? "flex justify-center" : "w-full"}`}>
            <ThemeToggleButton />
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-theme transition-colors ${!isExpanded && !isMobileOpen ? "justify-center" : ""
              }`}
          >
            <CiLogout className="size-6 fill-current" />
            {(isExpanded || isMobileOpen) && (
              <span className="text-xs font-semibold uppercase tracking-wide">
                Đăng xuất
              </span>
            )}
          </button>

          {/* Profile Link */}
          <Link
            to="/profile"
            className={`w-full flex items-center gap-3 px-4 py-3 mt-2 hover:bg-brand-surface-soft/70 rounded-theme transition-colors ${!isExpanded && !isMobileOpen ? "justify-center" : ""
              }`}
          >
            <div className="overflow-hidden rounded-full h-10 w-10 shrink-0">
              <img
                src={user?.avatar_url || "/images/user/owner.jpg"}
                alt={user?.name || "User"}
                className="w-full h-full object-cover"
              />
            </div>
            {(isExpanded || isMobileOpen) && (
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-medium text-brand-text-main text-sm truncate">
                  {user?.name || "Guest"}
                </span>
                <span className="text-[11px] text-brand-text-muted truncate">
                  {user?.email || "guest@example.com"}
                </span>
              </div>
            )}
          </Link>
        </div>
      </div>
    </aside>
  );
};

export default AppSidebar;
