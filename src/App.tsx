import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { App as AntdApp, ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import SiteHeader from "./components/layout/SiteHeader";
import SiteFooter from "./components/layout/SiteFooter";
import ScrollToTop from "./components/ScrollToTop";
import OpenTourPage from "./features/open-tour/OpenTourPage";
import OpenTourDetailPage from "./features/open-tour-detail/OpenTourDetailPage";
import CustomizeTourPage from "./features/customize-tour/CustomizeTourPage";
import DestinationDetailPage from "./features/destination-detail/DestinationDetailPage";
import AdminLoginPage from "./features/admin/AdminLoginPage";
import AdminTourListPage from "./features/admin/AdminTourListPage";
import AdminTourFormPage from "./features/admin/AdminTourFormPage";
import AdminSlideListPage from "./features/admin/AdminSlideListPage";
import AdminSlideFormPage from "./features/admin/AdminSlideFormPage";
import AdminDestinationListPage from "./features/admin/AdminDestinationListPage";
import AdminDestinationFormPage from "./features/admin/AdminDestinationFormPage";
import AdminDonHangListPage from "./features/admin/AdminDonHangListPage";
import ThanhToanPage from "./features/thanh-toan/ThanhToanPage";
import RequireAdmin from "./features/admin/RequireAdmin";
import AdminV2Layout from "./features/admin-v2/AdminV2Layout";
import DichVuPage from "./features/admin-v2/DichVuPage";
import LoaiXePage from "./features/admin-v2/LoaiXePage";
import XePage from "./features/admin-v2/XePage";
import XeDetailPage from "./features/admin-v2/XeDetailPage";
import DiemPage from "./features/admin-v2/DiemPage";
import DiemDetailPage from "./features/admin-v2/DiemDetailPage";
import BangGiaPage from "./features/admin-v2/BangGiaPage";
import BangGiaDetailPage from "./features/admin-v2/BangGiaDetailPage";
import ChangPage from "./features/admin-v2/ChangPage";
import ChangDetailPage from "./features/admin-v2/ChangDetailPage";
import TuyenPage from "./features/admin-v2/TuyenPage";
import TuyenDetailPage from "./features/admin-v2/TuyenDetailPage";
import TuyenForm from "./features/admin-v2/TuyenForm";
import TourPage from "./features/admin-v2/TourPage";
import TourDetailPage from "./features/admin-v2/TourDetailPage";
import TourWizard from "./features/admin-v2/TourWizard";
import KhachSanPage from "./features/admin-v2/KhachSanPage";
import KhachSanDetailPage from "./features/admin-v2/KhachSanDetailPage";
import NhaHangPage from "./features/admin-v2/NhaHangPage";
import NhaHangDetailPage from "./features/admin-v2/NhaHangDetailPage";
import KhuyenMaiPage from "./features/admin-v2/KhuyenMaiPage";
import DaiLyPage from "./features/admin-v2/DaiLyPage";
import CauHinhDaiLyPage from "./features/admin-v2/CauHinhDaiLyPage";
import BookingPage from "./features/admin-v2/BookingPage";
import SlidePage from "./features/admin-v2/SlidePage";
import SlideForm from "./features/admin-v2/SlideForm";
import { NotFoundBox } from "./features/admin-v2/cmsUi";
import { antdTheme } from "./theme/antdTheme";
import { LanguageProvider } from "./i18n/LanguageContext";
import { CurrencyProvider } from "./i18n/CurrencyContext";
import "./layout.css";

dayjs.locale("vi");

// Trang admin (vòng 4) là công cụ nội bộ, không dùng chung nav/footer công khai của
// khách — khớp mockup Authority gửi (chỉ có form, không có header DemoTravel).
function AppShell() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  if (isAdmin) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminLoginPage />} />
        <Route path="/admin/tours" element={<RequireAdmin><AdminTourListPage /></RequireAdmin>} />
        <Route path="/admin/tours/new" element={<RequireAdmin><AdminTourFormPage /></RequireAdmin>} />
        <Route path="/admin/tours/:id/edit" element={<RequireAdmin><AdminTourFormPage /></RequireAdmin>} />
        <Route path="/admin/slides" element={<RequireAdmin><AdminSlideListPage /></RequireAdmin>} />
        <Route path="/admin/slides/new" element={<RequireAdmin><AdminSlideFormPage /></RequireAdmin>} />
        <Route path="/admin/slides/:id/edit" element={<RequireAdmin><AdminSlideFormPage /></RequireAdmin>} />
        <Route path="/admin/destinations" element={<RequireAdmin><AdminDestinationListPage /></RequireAdmin>} />
        <Route path="/admin/destinations/new" element={<RequireAdmin><AdminDestinationFormPage /></RequireAdmin>} />
        <Route path="/admin/destinations/:id/edit" element={<RequireAdmin><AdminDestinationFormPage /></RequireAdmin>} />
        <Route path="/admin/don-hang" element={<RequireAdmin><AdminDonHangListPage /></RequireAdmin>} />
        {/* Vòng 14 — CMS v2, khu song song độc lập với /admin (v1). */}
        <Route path="/admin-v2" element={<Navigate to="/admin-v2/dich-vu" replace />} />
        <Route path="/admin-v2/dich-vu" element={<AdminV2Layout><DichVuPage /></AdminV2Layout>} />
        <Route path="/admin-v2/loai-xe" element={<AdminV2Layout><LoaiXePage /></AdminV2Layout>} />
        <Route path="/admin-v2/xe" element={<AdminV2Layout><XePage /></AdminV2Layout>} />
        <Route path="/admin-v2/xe/:id" element={<AdminV2Layout><XeDetailPage /></AdminV2Layout>} />
        <Route path="/admin-v2/diem" element={<AdminV2Layout><DiemPage /></AdminV2Layout>} />
        <Route path="/admin-v2/diem/:id" element={<AdminV2Layout><DiemDetailPage /></AdminV2Layout>} />
        <Route path="/admin-v2/bang-gia" element={<AdminV2Layout><BangGiaPage /></AdminV2Layout>} />
        <Route path="/admin-v2/bang-gia/:id" element={<AdminV2Layout><BangGiaDetailPage /></AdminV2Layout>} />
        <Route path="/admin-v2/chang" element={<AdminV2Layout><ChangPage /></AdminV2Layout>} />
        <Route path="/admin-v2/chang/:id" element={<AdminV2Layout><ChangDetailPage /></AdminV2Layout>} />
        <Route path="/admin-v2/tuyen" element={<AdminV2Layout><TuyenPage /></AdminV2Layout>} />
        <Route path="/admin-v2/tuyen/moi" element={<AdminV2Layout><TuyenForm /></AdminV2Layout>} />
        <Route path="/admin-v2/tuyen/:id" element={<AdminV2Layout><TuyenDetailPage /></AdminV2Layout>} />
        <Route path="/admin-v2/tuyen/:id/sua" element={<AdminV2Layout><TuyenForm /></AdminV2Layout>} />
        <Route path="/admin-v2/tour" element={<AdminV2Layout><TourPage /></AdminV2Layout>} />
        <Route path="/admin-v2/tour/moi" element={<AdminV2Layout><TourWizard /></AdminV2Layout>} />
        <Route path="/admin-v2/tour/:id" element={<AdminV2Layout><TourDetailPage /></AdminV2Layout>} />
        <Route path="/admin-v2/tour/:id/sua" element={<AdminV2Layout><TourWizard /></AdminV2Layout>} />
        <Route path="/admin-v2/khach-san" element={<AdminV2Layout><KhachSanPage /></AdminV2Layout>} />
        <Route path="/admin-v2/khach-san/:id" element={<AdminV2Layout><KhachSanDetailPage /></AdminV2Layout>} />
        <Route path="/admin-v2/nha-hang" element={<AdminV2Layout><NhaHangPage /></AdminV2Layout>} />
        <Route path="/admin-v2/nha-hang/:id" element={<AdminV2Layout><NhaHangDetailPage /></AdminV2Layout>} />
        <Route path="/admin-v2/khuyen-mai" element={<AdminV2Layout><KhuyenMaiPage /></AdminV2Layout>} />
        <Route path="/admin-v2/dai-ly" element={<AdminV2Layout><DaiLyPage /></AdminV2Layout>} />
        <Route path="/admin-v2/cau-hinh-dai-ly" element={<AdminV2Layout><CauHinhDaiLyPage /></AdminV2Layout>} />
        <Route path="/admin-v2/booking" element={<AdminV2Layout><BookingPage /></AdminV2Layout>} />
        <Route path="/admin-v2/slide-banner" element={<AdminV2Layout><SlidePage /></AdminV2Layout>} />
        <Route path="/admin-v2/slide-banner/moi" element={<AdminV2Layout><SlideForm /></AdminV2Layout>} />
        <Route path="/admin-v2/slide-banner/:id/sua" element={<AdminV2Layout><SlideForm /></AdminV2Layout>} />
        <Route path="/admin-v2/*" element={<AdminV2Layout><NotFoundBox /></AdminV2Layout>} />
      </Routes>
    );
  }

  return (
    <>
      <SiteHeader />
      <main>
        <Routes>
          <Route path="/" element={<OpenTourPage />} />
          <Route path="/open-tour/:id" element={<OpenTourDetailPage />} />
          <Route path="/customize-tour/:id" element={<CustomizeTourPage />} />
          <Route path="/thanh-toan" element={<ThanhToanPage />} />
          <Route path="/diem-den/:slug" element={<DestinationDetailPage />} />
        </Routes>
      </main>
      <SiteFooter />
    </>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <CurrencyProvider>
        <ConfigProvider theme={antdTheme} locale={viVN}>
          <AntdApp component={false}>
            <ScrollToTop />
            <AppShell />
          </AntdApp>
        </ConfigProvider>
      </CurrencyProvider>
    </LanguageProvider>
  );
}
