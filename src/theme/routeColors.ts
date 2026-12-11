// Vòng 11 (AC-42) — BỎ HẲN mô hình "9 tuyến màu". `ten_tuyen` đổi nghĩa thành "tên tour"
// tự do (migration V17); không còn màu riêng theo tuyến. `routeColor()` giữ chữ ký (nhiều
// nơi vẫn set `--route-color`) nhưng LUÔN trả một màu thương hiệu chung `--color-accent`.
//
// Các export `THU_TU_TUYEN` / `routeSlug` / `routeNameFromSlug` GIỮ LẠI làm LEGACY cho
// `TourMenu` (nav C15 — bỏ dở từ vòng 3). Vòng 12 (AC-51c) đã xoá `BookingPage`/
// `TourDetailPage`/`TourListPage`/`CustomizeTourPage`; `routeColor` trả một màu chung.

export function routeColor(_tenTuyen?: string): string {
  return "var(--color-accent)";
}

// ── LEGACY (vòng ≤10) — không dùng cho tính năng mới ────────────────────────────
export const THU_TU_TUYEN = [
  "Tuyến Đỏ",
  "Tuyến Xanh Biển",
  "Tuyến Xanh Lá",
  "Tuyến Vàng",
  "Tuyến Tím",
  "Tuyến Bạc",
  "Tuyến Hồng",
  "Tuyến Cam",
  "Tuyến Nâu",
];

const ROUTE_SLUGS: Record<string, string> = {
  "Tuyến Đỏ": "red-route",
  "Tuyến Xanh Biển": "blue-route",
  "Tuyến Xanh Lá": "green-route",
  "Tuyến Vàng": "yellow-route",
  "Tuyến Tím": "purple-route",
  "Tuyến Bạc": "silver-route",
  "Tuyến Hồng": "pink-route",
  "Tuyến Cam": "orange-route",
  "Tuyến Nâu": "brown-route",
};

export function routeSlug(routeName: string): string {
  return ROUTE_SLUGS[routeName] ?? "";
}

export function routeNameFromSlug(slug: string): string {
  return Object.keys(ROUTE_SLUGS).find((name) => ROUTE_SLUGS[name] === slug) ?? "";
}
