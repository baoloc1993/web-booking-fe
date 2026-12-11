import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button, Popover } from "antd";
import TourMenu from "./TourMenu";
import { FlagVN, IconCaret, IconFacebook, IconMenu } from "./icons";
import { useTranslate, LANGUAGES } from "../../i18n/LanguageContext";
import { useCurrency, CURRENCIES } from "../../i18n/CurrencyContext";
import type { I18nKey } from "../../i18n/vi";
import "./layout.css";

function useNavItems() {
  const { t } = useTranslate();
  return [
    {
      label: t("nav_khuyenMai"),
      href: "https://www.example.com/khuyen-mai.htm",
      children: [
        { label: "Vé máy bay", href: "https://www.example.com/khuyen-mai/ve-may-bay.htm", icon: "https://www.example.com/images/ticket-menu-icon.svg", iconHover: "https://www.example.com/images/ticket-menu-icon-hover.svg" },
      ],
    },
    {
      label: t("nav_tour"),
      href: "https://www.example.com/tour.htm",
      children: [
        { label: "DemoTravel", href: "/open-tour", icon: "https://www.example.com/images/ticket-menu-icon.svg", iconHover: "https://www.example.com/images/ticket-menu-icon-hover.svg" },
        { label: "Tour", href: "https://www.example.com/tour.htm", icon: "https://www.example.com/images/ticket-menu-icon.svg", iconHover: "https://www.example.com/images/ticket-menu-icon-hover.svg" },
      ],
    },
    {
      label: t("nav_camNang"),
      href: "https://www.example.com/cam-nang-du-lich.htm",
      children: [
        { label: "Nhật Bản", href: "https://www.example.com/cam-nang-du-lich/nhat-ban.htm", icon: "https://www.example.com/images/ticket-menu-icon.svg", iconHover: "https://www.example.com/images/ticket-menu-icon-hover.svg" },
        { label: "Việt Nam", href: "https://www.example.com/cam-nang-du-lich/viet-nam.htm", icon: "https://www.example.com/images/ticket-menu-icon.svg", iconHover: "https://www.example.com/images/ticket-menu-icon-hover.svg" },
        { label: "Châu Âu", href: "https://www.example.com/cam-nang-du-lich/chau-au.htm", icon: "https://www.example.com/images/ticket-menu-icon.svg", iconHover: "https://www.example.com/images/ticket-menu-icon-hover.svg" },
      ],
    },
    {
      label: t("nav_lienHe"),
      href: "https://www.example.com/about-us.htm",
      children: [] as { label: string; href: string; icon: string; iconHover: string }[],
    },
  ];
}

const CURRENCY_KEY: Record<string, I18nKey> = {
  VND: "cur_VND",
  JPY: "cur_JPY",
  USD: "cur_USD",
  EUR: "cur_EUR",
  KRW: "cur_KRW",
};

function isMenuActiveByPath(pathname: string): boolean {
  return pathname.startsWith("/tour/") || pathname.startsWith("/booking/");
}

export default function SiteHeader() {
  const location = useLocation();
  const NAV_ITEMS = useNavItems();
  const { t, language, setLanguage } = useTranslate();
  const { currency, setCurrency, dangTaiTyGia, tyGiaLoi } = useCurrency();
  const [menuOpen, setMenuOpen] = useState(() => isMenuActiveByPath(location.pathname));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [langCurrOpen, setLangCurrOpen] = useState(false);

  const [prevPath, setPrevPath] = useState(location.pathname);
  if (prevPath !== location.pathname) {
    setPrevPath(location.pathname);
    setMenuOpen(isMenuActiveByPath(location.pathname));
  }

  const isOverlay = !isMenuActiveByPath(location.pathname);
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!shellRef.current?.contains(e.target as Node)) {
        if (menuOpen && isOverlay) setMenuOpen(false);
        if (drawerOpen) setDrawerOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (menuOpen && isOverlay) setMenuOpen(false);
        if (drawerOpen) setDrawerOpen(false);
      }
    }
    if ((menuOpen && isOverlay) || drawerOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, isOverlay, drawerOpen]);

  const langCurrPopover = (
    <div className="lang-curr-popup">
      <p className="lang-curr-section-title">{t("popup_ngonNgu")}</p>
      <div className="lang-curr-grid">
        {LANGUAGES.map((lang) => (
          <button
            key={lang.code}
            type="button"
            className={language === lang.code ? "lang-curr-option is-active" : "lang-curr-option"}
            onClick={() => { setLanguage(lang.code); setLangCurrOpen(false); }}
          >
            {lang.label}
          </button>
        ))}
      </div>

      <p className="lang-curr-section-title">{t("popup_tienTe")}</p>
      {dangTaiTyGia ? (
        <p className="lang-curr-loading">{t("common_dangTaiTyGia")}</p>
      ) : (
        <div className="lang-curr-grid">
          {CURRENCIES.map((opt) => (
            <button
              key={opt.code}
              type="button"
              className={currency === opt.code ? "lang-curr-option is-active" : "lang-curr-option"}
              onClick={() => { setCurrency(opt.code); setLangCurrOpen(false); }}
            >
              {t(CURRENCY_KEY[opt.code])}
            </button>
          ))}
        </div>
      )}
      {tyGiaLoi && <p className="lang-curr-loading lang-curr-error">{t("common_tyGiaLoi")}</p>}
    </div>
  );

  const currencyDropdown = (
    <Popover
      content={langCurrPopover}
      trigger="click"
      open={langCurrOpen}
      onOpenChange={setLangCurrOpen}
      placement="bottomRight"
      arrow={false}
      classNames={{ root: "lang-curr-popover" }}
      destroyTooltipOnHide
    >
      <button
        type="button"
        className={tyGiaLoi ? "site-control site-currency has-warning" : "site-control site-currency"}
        title={tyGiaLoi ? t("common_tyGiaLoi") : undefined}
      >
        <FlagVN />
        <span className="site-currency-code">{currency}</span>
        {tyGiaLoi && <span className="site-currency-warning" aria-hidden="true" />}
        <span className="site-caret">
          <IconCaret />
        </span>
      </button>
    </Popover>
  );

  return (
    <>
      <div className="site-header-shell" ref={shellRef}>
        <header className="site-header">
          <div className="container site-header-inner">
            <Link to="/" className="site-logo" aria-label="DemoTravel — về trang chủ">
              <img src="/images/logo.svg" alt="DemoTravel" className="site-logo-img" />
            </Link>

            <nav className="site-nav">
              <ul className="desktop-menu">
                {NAV_ITEMS.map((item) => (
                  <li key={item.label} className="li-menu-item">
                    {item.children && item.children.length > 0 ? (
                      <>
                        <button type="button" className="li-menu-trigger">
                          <a href={item.href}>{item.label}</a>
                        </button>
                        <div className="li-menu-dropdown">
                          <ul>
                            {item.children.map((child) => (
                              <li key={child.href} className="li-menu-dropdown-item">
                                <a href={child.href} className="item-menu">
                                  <img src={child.icon} className="img" alt="" />
                                  <img src={child.iconHover} className="img-hover" alt="" />
                                  {child.label}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </>
                    ) : (
                      <a href={item.href} className="a-menu-item">{item.label}</a>
                    )}
                  </li>
                ))}
              </ul>
            </nav>

            <div className="site-actions">
              <a
                className="site-control site-facebook"
                href="https://www.facebook.com/"
                target="_blank"
                rel="noreferrer"
                aria-label="Trang Facebook của DemoTravel"
              >
                <IconFacebook />
              </a>

              {currencyDropdown}

              <Button
                type="primary"
                className="site-btn-login"
                onClick={() => { window.location.href = "https://agent.example.com/login"; }}
              >
                {t("nav_dangNhap")}
              </Button>

              {/* <Button
                type="primary"
                className="site-btn-book"
                aria-expanded={menuOpen}
                onClick={() => {
                  // setMenuOpen((open) => !open);
                  // setDrawerOpen(false);
                }}
                icon={
                  <span className="site-btn-icon">
                    <IconCalendar />
                  </span>
                }
              >
                Đặt Tour
              </Button> */}

              <button
                type="button"
                className="site-burger"
                aria-label={t("nav_moMenu")}
                aria-expanded={drawerOpen}
                onClick={() => {
                  setDrawerOpen((open) => !open);
                  setMenuOpen(false);
                }}
              >
                <IconMenu />
              </button>
            </div>
          </div>
        </header>

        <TourMenu open={menuOpen} overlay={isOverlay} />

        {/* Mobile sliding menu — same animation pattern as TourMenu */}
        <div className={`mobile-menu-wrap${drawerOpen ? " is-open" : ""}`}>
          <div className="mobile-menu-panel">
            <nav className="mobile-menu-nav">
              <a href="https://www.example.com/Flights/Booking.htm" className="mobile-menu-item" onClick={() => setDrawerOpen(false)}>
                Tìm kiếm đặt chỗ
              </a>
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="mobile-menu-item"
                  onClick={() => setDrawerOpen(false)}
                >
                  {item.label}
                </a>
              ))}
              <a href="https://agent.example.com/login" className="mobile-menu-item mobile-menu-login" onClick={() => setDrawerOpen(false)}>
                Đăng nhập AGT-CTV
              </a>
            </nav>
          </div>
        </div>
      </div>
    </>
  );
}
