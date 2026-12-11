import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Compass, ExternalLink, Image, LogOut, MapPin, Menu, Receipt, User, X } from "lucide-react";
import { clearStoredAuth, getStoredAuth } from "../../services/adminApi";
import "./admin.css";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);

  const authHeader = getStoredAuth();
  let username = "Admin";
  if (authHeader && authHeader.startsWith("Basic ")) {
    try {
      const decoded = atob(authHeader.slice(6));
      const [user] = decoded.split(":");
      if (user) username = user;
    } catch {
      // ignore
    }
  }

  function handleLogout() {
    clearStoredAuth();
    navigate("/admin", { replace: true });
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!shellRef.current?.contains(e.target as Node)) {
        if (drawerOpen) setDrawerOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (drawerOpen) setDrawerOpen(false);
      }
    }
    if (drawerOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const isTourActive = location.pathname.startsWith("/admin/tours");
  const isSlideActive = location.pathname.startsWith("/admin/slides");
  const isDestinationActive = location.pathname.startsWith("/admin/destinations");
  const isDonHangActive = location.pathname.startsWith("/admin/don-hang");

  return (
    <div className="admin-app">
      <div className="admin-header-shell" ref={shellRef}>
        <header className="admin-header">
          <div className="admin-header-inner">
            <div className="admin-header-left">
              <Link to="/admin/tours" className="admin-brand" aria-label="DemoTravel Admin">
                <img src="/images/logo.svg" alt="DemoTravel" className="admin-brand-logo" />
              </Link>

              <nav className="admin-nav desktop-only" aria-label="Menu quản trị">
                <Link
                  to="/admin/tours"
                  className={`admin-nav-link ${isTourActive ? "is-active" : ""}`}
                >
                  <Compass size={18} />
                  <span>Quản lý Tour</span>
                </Link>
                <Link
                  to="/admin/slides"
                  className={`admin-nav-link ${isSlideActive ? "is-active" : ""}`}
                >
                  <Image size={18} />
                  <span>Slide banner</span>
                </Link>
                <Link
                  to="/admin/destinations"
                  className={`admin-nav-link ${isDestinationActive ? "is-active" : ""}`}
                >
                  <MapPin size={18} />
                  <span>Điểm đến</span>
                </Link>
                <Link
                  to="/admin/don-hang"
                  className={`admin-nav-link ${isDonHangActive ? "is-active" : ""}`}
                >
                  <Receipt size={18} />
                  <span>Đơn hàng</span>
                </Link>
              </nav>
            </div>

            <div className="admin-header-right desktop-only">
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="admin-header-link"
                title="Mở trang web trong tab mới"
              >
                <ExternalLink size={16} />
                <span>Xem trang web</span>
              </a>

              <div className="admin-user-pill">
                <User size={15} />
                <span>{username}</span>
              </div>

              <button
                type="button"
                className="admin-logout-btn"
                onClick={handleLogout}
                title="Đăng xuất khỏi trang quản trị"
              >
                <LogOut size={16} />
                <span>Đăng xuất</span>
              </button>
            </div>

            <button
              type="button"
              className="admin-burger"
              onClick={() => setDrawerOpen(!drawerOpen)}
              aria-label="Mở menu quản trị"
              aria-expanded={drawerOpen}
            >
              {drawerOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </header>

        {/* Mobile dropdown sliding panel — matching SiteHeader animation & original spacious layout */}
        <div className={`admin-mobile-menu-wrap${drawerOpen ? " is-open" : ""}`}>
          <div className="admin-mobile-menu-panel">
            <nav className="admin-mobile-menu-nav">
              <Link
                to="/admin/tours"
                className={`admin-mobile-link ${isTourActive ? "is-active" : ""}`}
                onClick={() => setDrawerOpen(false)}
              >
                <Compass size={18} />
                <span>Quản lý Tour</span>
              </Link>
              <Link
                to="/admin/slides"
                className={`admin-mobile-link ${isSlideActive ? "is-active" : ""}`}
                onClick={() => setDrawerOpen(false)}
              >
                <Image size={18} />
                <span>Slide banner</span>
              </Link>
              <Link
                to="/admin/destinations"
                className={`admin-mobile-link ${isDestinationActive ? "is-active" : ""}`}
                onClick={() => setDrawerOpen(false)}
              >
                <MapPin size={18} />
                <span>Điểm đến</span>
              </Link>
              <Link
                to="/admin/don-hang"
                className={`admin-mobile-link ${isDonHangActive ? "is-active" : ""}`}
                onClick={() => setDrawerOpen(false)}
              >
                <Receipt size={18} />
                <span>Đơn hàng</span>
              </Link>
              <a
                href="/"
                target="_blank"
                rel="noreferrer"
                className="admin-mobile-link"
                onClick={() => setDrawerOpen(false)}
              >
                <ExternalLink size={18} />
                <span>Xem trang web</span>
              </a>

              <div className="admin-mobile-divider" />

              <div className="admin-mobile-user">
                <User size={16} />
                <span>Tài khoản: <b>{username}</b></span>
              </div>
              <button
                type="button"
                className="admin-mobile-logout"
                onClick={() => {
                  setDrawerOpen(false);
                  handleLogout();
                }}
              >
                <LogOut size={18} />
                <span>Đăng xuất</span>
              </button>
            </nav>
          </div>
        </div>
      </div>

      <main className="admin-main">
        {children}
      </main>
    </div>
  );
}
