import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Breadcrumb, Carousel, Modal } from "antd";
import { routeColor } from "../../theme/routeColors";
import { IconArrowRight, IconPlay } from "../../components/layout/icons";
import { CAC_VUNG, type VungDiemDen } from "./mockData";
import {
  fetchBanners,
  fetchDestinations,
  fetchTours,
  imageUrl,
  type OpenTourBanner,
  type OpenTourDestination,
  type TourSummary,
} from "../../services/tourApi";
import { toEmbedUrl } from "../../utils/videoUrl";
import { useTranslate } from "../../i18n/LanguageContext";
import HopOnMap, { SectionBoundary } from "./HopOnMap";
import { giaGon, lichGon } from "./heroText";
import { isValidSlide } from "./heroSlide";
import "./open-tour.css";

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ok"; data: TourSummary[] };

function HeroBanner() {
  const [banners, setBanners] = useState<OpenTourBanner[]>([]);
  const [daTai, setDaTai] = useState(false);

  useEffect(() => {
    fetchBanners()
      .then((data) => {
        // Slide do admin nhập, API có thể trả phần tử hỏng ([null], trường là object) — chỉ nhận slide có
        // chữ hợp lệ, phần còn lại bỏ qua để không sập cả trang chủ (dogfood vòng 25, breaker).
        if (Array.isArray(data)) {
          setBanners(data.filter(isValidSlide));
        }
      })
      .catch(() => {
        setBanners([]);
      })
      .finally(() => setDaTai(true));
  }, []);

  // Vòng 26: giữ chỗ trong lúc tải để khối bản đồ bên dưới không nhảy; tải xong mà rỗng/lỗi thì ẩn như cũ
  if (!daTai) return <section className="open-hero open-hero-loading" aria-hidden="true" />;
  if (banners.length === 0) return null;

  return (
    <section className="open-hero" aria-label="Giới thiệu tour nổi bật">
      {/* Vòng 26 (AC-118): ảnh nền slide trở lại như trước vòng 25 (thiết kế BA); bản đồ là khối riêng bên dưới */}
      <Carousel autoplay effect="fade" dots>
        {banners.map((slide) => {
          const bgUrl = imageUrl(slide.anhUrl) ?? slide.anhUrl;
          const lich = lichGon(slide.lichKhoiHanh);
          const gia = giaGon(slide);
          return (
            <div key={slide.id ?? slide.ten}>
              <div
                className="open-hero-slide"
                style={bgUrl ? { backgroundImage: `url("${bgUrl}")` } : undefined}
                role="img"
                aria-label={slide.moTa ? `${slide.ten} — ${slide.moTa}` : slide.ten}
              >
                <span className="open-hero-scrim" aria-hidden="true" />
                <div className="open-hero-content">
                  <h1 className="open-hero-title">{slide.ten}</h1>
                  {/* Vòng 26 (AC-119): mô tả rỗng không vẽ; ngày + giá rút gọn (heroText.ts) */}
                  {slide.moTa?.trim() && <p className="open-hero-desc">{slide.moTa}</p>}
                  {lich && (
                    <span className="open-hero-badge">
                      <span className="open-hero-clamp">{lich}</span>
                    </span>
                  )}
                  {gia.length > 0 && (
                    <p className="open-hero-prices">
                      {gia.map((g, i) => (
                        <span key={g.nhan}>
                          {i > 0 && " · "}
                          {g.nhan} <b>{g.gia}</b>
                          {g.sau}
                        </span>
                      ))}
                    </p>
                  )}
                  {slide.ghiChu && (
                    <span className="open-hero-note">
                      <span className="open-hero-clamp">{slide.ghiChu}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </Carousel>
    </section>
  );
}

export function TourCard({ tour, onXemVideo }: { tour: TourSummary; onXemVideo: (t: TourSummary) => void }) {
  const { t } = useTranslate();
  const anh = imageUrl(tour.bannerUrl ?? tour.anhUrl);
  const video = tour.youtubeUrl ?? tour.videoUrl;
  // Vòng 13 — Authority: card "rối mắt". Nhiều tour có `hanhTrinh` trùng y hệt
  // `tenTuyen` (tiêu đề đã đổi thành tên tour thật từ vòng 11) → dòng mô tả đầu
  // lặp lại tiêu đề. Ẩn khi trùng, không đụng dữ liệu.
  const hanhTrinhKhacTieuDe =
    tour.hanhTrinh.trim().toUpperCase() !== tour.tenTuyen.trim().toUpperCase();

  return (
    <article className="open-tour-card" style={{ "--route-color": routeColor(tour.tenTuyen) } as React.CSSProperties}>
      <div className={anh ? "open-tour-card-photo" : "open-tour-card-photo is-empty"}>
        {anh && <img src={anh} alt={`Ảnh minh hoạ ${tour.tenTuyen}: ${tour.hanhTrinh}`} />}
        {video && (
          <button
            type="button"
            className="open-tour-card-play"
            aria-label={`Xem video ${tour.tenTuyen}`}
            onClick={() => onXemVideo(tour)}
          >
            <span className="open-play-mark">
              <IconPlay />
            </span>
          </button>
        )}
      </div>

      <div className="open-tour-card-stripe" />

      <div className="open-tour-card-body">
        {/* Vòng 13 — Authority: bấm vào ô (không chỉ đúng chữ) mới điều hướng
            được. Tiêu đề không còn là link riêng — `.open-tour-card-link` bên
            dưới trải rộng (::after) phủ toàn bộ card, tiêu đề chỉ giữ `title`
            để hiện đủ tên khi bị cắt (nhiều dòng quá dài). */}
        <h3 className="open-tour-card-route" title={tour.tenTuyen}>
          {tour.tenTuyen}
        </h3>
        <div className="open-tour-card-desc">
          {hanhTrinhKhacTieuDe && <p>{tour.hanhTrinh}</p>}
          <p>{t("s1_khoiHanhTai")} {tour.diemKhoiHanh}</p>
          <p>{tour.tanSuatKhoiHanh}</p>
          {tour.ngonNguHdv && <p>{t("s1_hdv")} {tour.ngonNguHdv}</p>}
        </div>
        <Link className="open-tour-card-link" to={`/open-tour/${tour.id}`} aria-label={`${t("common_xemChiTiet")}: ${tour.tenTuyen}`}>
          {t("common_xemChiTiet")}
          <span className="open-tour-card-arrow" aria-hidden="true">
            <IconArrowRight />
          </span>
        </Link>
      </div>
    </article>
  );
}

function TourCardSkeleton() {
  return (
    <article className="open-tour-card is-skeleton" aria-hidden="true">
      <div className="open-tour-card-photo" />
      <div className="open-tour-card-stripe" />
      <div className="open-tour-card-body">
        <h3 className="open-tour-card-route" />
        <div className="open-tour-card-desc">
          <p />
          <p />
          <p />
          <p />
        </div>
        <span className="open-tour-card-link" />
      </div>
    </article>
  );
}

function DestinationSection() {
  const { t } = useTranslate();
  const [vung, setVung] = useState<VungDiemDen | null>(null);
  const [destinations, setDestinations] = useState<OpenTourDestination[]>([]);

  useEffect(() => {
    fetchDestinations()
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setDestinations(list);
        setVung((current) => current ?? (CAC_VUNG.find((v) => list.some((d) => d.vung === v)) ?? CAC_VUNG[0]));
      })
      .catch(() => setDestinations([]));
  }, []);

  const danhSach = destinations.filter((d) => d.vung === vung);

  if (destinations.length === 0) return null;

  return (
    <section className="open-dest-section">
      <h2 className="open-section-title">{t("s1_diemDenYeuThich")}</h2>

      <div className="open-dest-tabs" role="tablist" aria-label="Chọn vùng điểm đến">
        {CAC_VUNG.map((v) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={v === vung}
            className={v === vung ? "open-dest-tab is-active" : "open-dest-tab"}
            onClick={() => setVung(v)}
          >
            {v}
          </button>
        ))}
      </div>

      <div className="open-dest-grid" role="tabpanel" aria-label={`Điểm đến ${vung}`}>
        {danhSach.map((diem) => {
          const anh = imageUrl(diem.anhUrl) ?? diem.anhUrl;
          return (
            <Link key={diem.id} className="open-dest-card" to={`/diem-den/${diem.slug ?? diem.id}`}>
              {anh && <img src={anh} alt={`Ảnh ${diem.thanhPho}`} />}
              <div className="open-dest-overlay">
                <div className="open-dest-header">
                  <span className="open-dest-city">{diem.thanhPho}</span>
                  <span className="open-dest-count">{diem.soTour}</span>
                </div>
                <span className="open-dest-all">{t("s1_xemTatCaDiemDen")}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default function OpenTourPage() {
  const { t } = useTranslate();
  const [tourXemVideo, setTourXemVideo] = useState<TourSummary | null>(null);
  const [state, setState] = useState<LoadState>({ status: "loading" });

  function load() {
    setState({ status: "loading" });
    fetchTours()
      .then((data) => setState({ status: "ok", data }))
      .catch(() => setState({ status: "error" }));
  }

  useEffect(load, []);

  // Vòng 11 (AC-42) — bỏ hẳn lọc ?route= (không còn khái niệm 9 tuyến màu).
  const danhSachTour = state.status === "ok" ? state.data : [];

  return (
    <>
      {/* lỗi dựng banner chỉ ẩn banner, phần còn lại của trang chủ vẫn dùng được */}
      <SectionBoundary>
        <HeroBanner />
      </SectionBoundary>
      {/* Vòng 26 (AC-120): khối bản đồ Hop-on Hop-off ngay dưới banner, luôn hiện, không phụ thuộc API */}
      <SectionBoundary>
        <HopOnMap />
      </SectionBoundary>

      <div className="container open-tour-body">
        <Breadcrumb
          className="open-breadcrumb"
          items={[{ title: "example.com", href: "https://example.com" }, { title: t("s1_tieuDeSection") }]}
        />

        <h2 className="open-section-title">{t("s1_tieuDeSection")}</h2>

        {state.status === "loading" && (
          <div className="open-tour-grid" aria-busy="true" aria-label={t("common_dangTai")}>
            {Array.from({ length: 6 }).map((_, i) => (
              <TourCardSkeleton key={i} />
            ))}
          </div>
        )}

        {state.status === "error" && (
          <div className="open-state-block is-error mt-4">
            <p className="msg">{t("common_khongTaiDuoc")}</p>
            <button type="button" className="retry" onClick={load}>
              {t("common_thuLai")}
            </button>
          </div>
        )}

        {state.status === "ok" && danhSachTour.length === 0 && (
          <div className="open-state-block mt-4">
            <p>{t("s1_chuaCoTourNao")}</p>
          </div>
        )}

        {state.status === "ok" && danhSachTour.length > 0 && (
          <div className="open-tour-grid mt-4">
            {danhSachTour.map((tour) => (
              <TourCard key={tour.id} tour={tour} onXemVideo={setTourXemVideo} />
            ))}
          </div>
        )}

        <div className="mt-12">
          <DestinationSection />
        </div>
      </div>

      <Modal
        open={tourXemVideo !== null}
        onCancel={() => setTourXemVideo(null)}
        footer={null}
        width={960}
        centered
        destroyOnHidden
        title={tourXemVideo?.tenTuyen}
        styles={{ body: { padding: 0 } }}
      >
        {(tourXemVideo?.youtubeUrl ?? tourXemVideo?.videoUrl) && (
          <iframe
            className="open-video"
            src={toEmbedUrl((tourXemVideo.youtubeUrl ?? tourXemVideo.videoUrl)!)}
            title={`Video giới thiệu ${tourXemVideo.tenTuyen}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        )}
      </Modal>
    </>
  );
}
