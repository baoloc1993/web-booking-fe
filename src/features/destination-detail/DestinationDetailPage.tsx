import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchDestinationDetail, imageUrl, type OpenTourDestinationDetail, type TourSummary } from "../../services/tourApi";
import { TourCard } from "../open-tour/OpenTourPage";
import "./destination-detail.css";

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ok"; data: OpenTourDestinationDetail };

// Trang chi tiết "Điểm đến yêu thích" dạng bài viết — bấm vào 1 điểm đến ở trang chủ
// (DestinationSection, OpenTourPage.tsx) dẫn tới đây thay vì href="#" như trước.
export default function DestinationDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (!slug) return;
    setState({ status: "loading" });
    fetchDestinationDetail(slug)
      .then((data) => setState({ status: "ok", data }))
      .catch(() => setState({ status: "error" }));
  }, [slug]);

  if (state.status === "loading") {
    return <div className="container destination-detail-status">Đang tải...</div>;
  }
  if (state.status === "error") {
    return (
      <div className="container destination-detail-status">
        Không tìm thấy điểm đến này. <Link to="/">Quay lại trang chủ</Link>
      </div>
    );
  }

  const d = state.data;
  const moVideo = (tour: TourSummary) => {
    const url = tour.youtubeUrl ?? tour.videoUrl;
    if (url) window.open(url, "_blank", "noopener,noreferrer");
  };
  const anh = imageUrl(d.anhUrl);

  return (
    <div className="destination-detail-page">
      <div className={anh ? "destination-detail-hero" : "destination-detail-hero is-empty"}>
        {anh && <img src={anh} alt={`Ảnh ${d.thanhPho}`} />}
        <div className="destination-detail-hero-scrim" aria-hidden="true" />
        <div className="container destination-detail-hero-content">
          <span className="destination-detail-eyebrow">Điểm đến · {d.vung}</span>
          <h1>{d.thanhPho}</h1>
          <span className="destination-detail-count">{d.soTour}</span>
        </div>
      </div>

      {/* Vòng 23 (AC-104): CMS v2 không có bài viết điểm đến — thay bằng lưới thẻ tour đi qua thành phố. Lưới đặt
          trong khung `container` như trang chủ (không trong khung bài viết 780px) để thẻ giữ đúng cỡ — không thêm CSS */}
      {d.tours && d.tours.length > 0 ? (
        <div className="container mt-12 mb-12">
          <div className="open-tour-grid">
            {d.tours.map((tour) => (
              <TourCard key={tour.id} tour={tour} onXemVideo={moVideo} />
            ))}
          </div>
          <div className="mt-6">
            <Link className="destination-detail-back" to="/">← Xem các điểm đến khác</Link>
          </div>
        </div>
      ) : (
        <div className="container destination-detail-body">
          {d.noiDung.length > 0 ? (
            d.noiDung.map((doan, i) => <p key={i}>{doan}</p>)
          ) : (
            <p className="destination-detail-empty">Nội dung giới thiệu đang được cập nhật.</p>
          )}
          <Link className="destination-detail-back" to="/">← Xem các điểm đến khác</Link>
        </div>
      )}
    </div>
  );
}
