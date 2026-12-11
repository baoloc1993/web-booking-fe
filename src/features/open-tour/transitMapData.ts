// Bản đồ xe hop-on hop-off (vòng 25, AC-115; vòng 26 thành khối riêng dưới banner, AC-120) — dữ liệu CỐ ĐỊNH
// theo file mẫu của Authority (DECISIONS.md vòng 25/26): 3 tuyến, 17 điểm dừng. Không đọc API, không đọc CMS v2.

export type Pt = [number, number];
export type LabelAnchor = "start" | "middle" | "end";

const K = 200;
const LON0 = 134.6;
const LAT0 = 37.4;
const C = Math.cos((35.5 * Math.PI) / 180);

/** kinh/vĩ độ → toạ độ SVG (viewBox gốc của file mẫu) */
export const project = (lon: number, lat: number): Pt => [(lon - LON0) * C * K, (LAT0 - lat) * K];

export interface Station {
  n: string;
  jp: string;
  ll: Pt;
  /** [dx, dy, anchor] của nhãn */
  l: [number, number, LabelAnchor];
  small?: boolean;
}

export const STATIONS: Record<string, Station> = {
  osaka: { n: "Osaka", jp: "大阪", ll: [135.5, 34.69], l: [-10, 5, "end"] },
  ine: { n: "Ine", jp: "伊根", ll: [135.29, 35.67], l: [0, -13, "middle"] },
  kyoto: { n: "Kyoto", jp: "京都", ll: [135.77, 35.01], l: [-10, -6, "end"] },
  nagoya: { n: "Nagoya", jp: "名古屋", ll: [136.91, 35.18], l: [13, 19, "start"] },
  ise: { n: "Ise", jp: "伊勢", ll: [136.72, 34.49], l: [11, 16, "start"] },
  nara: { n: "Nara", jp: "奈良", ll: [135.8, 34.68], l: [11, 15, "start"] },
  kakegawa: { n: "Kakegawa", jp: "掛川", ll: [138.01, 34.77], l: [0, 23, "middle"] },
  shizuoka: { n: "Shizuoka", jp: "静岡", ll: [138.38, 34.98], l: [10, 20, "start"] },
  fuji: { n: "Fuji", jp: "富士山", ll: [138.76, 35.5], l: [0, -15, "middle"] },
  matsumoto: { n: "Matsumoto", jp: "松本", ll: [137.97, 36.24], l: [11, -8, "start"] },
  takayama: { n: "Takayama", jp: "高山", ll: [137.25, 36.15], l: [0, 25, "middle"] },
  shirakawago: { n: "Shirakawago", jp: "白川郷", ll: [136.91, 36.26], l: [-10, -9, "end"] },
  tokyo: { n: "Tokyo", jp: "東京", ll: [139.69, 35.69], l: [13, 6, "start"] },
  nikko: { n: "Nikko", jp: "日光", ll: [139.61, 36.75], l: [11, -8, "start"] },
  kawagoe: { n: "Kawagoe", jp: "川越", ll: [139.49, 35.92], l: [-10, -6, "end"] },
  kamakura: { n: "Kamakura", jp: "鎌倉", ll: [139.55, 35.32], l: [9, 15, "start"], small: true },
  enoshima: { n: "Enoshima", jp: "江の島", ll: [139.48, 35.3], l: [-8, 19, "end"], small: true },
};

export interface RouteDay {
  d: string;
  s: string[];
  /** nhãn thay cho chuỗi điểm dừng (file mẫu: "Núi Phú Sĩ – Tokyo") */
  label?: string;
}

export interface TransitRoute {
  id: "cam" | "do" | "xanh";
  /** tên token màu `hetuyen` — KHÔNG mã màu thô (DESIGN-SYSTEM.md C59) */
  token: string;
  /** "Tuyến Cam" — dùng trong tooltip và tiêu đề lịch trình */
  name: string;
  /** "Tuyến Cam – vòng Kansai 3 ngày" — thẻ chọn tuyến */
  title: string;
  sub: string;
  days: RouteDay[];
}

export const ROUTES: TransitRoute[] = [
  {
    id: "cam", token: "--color-map-cam", name: "Tuyến Cam", title: "Tuyến Cam – vòng Kansai 3 ngày",
    sub: "Thứ 6 đến Chủ nhật, Osaka, Kyoto, Nagoya, Ise, Nara",
    days: [
      { d: "Thứ 6", s: ["osaka", "ine", "kyoto"] },
      { d: "Thứ 7", s: ["kyoto", "nagoya"] },
      { d: "Chủ nhật", s: ["nagoya", "ise", "nara", "osaka"] },
    ],
  },
  {
    id: "do", token: "--color-map-do", name: "Tuyến Đỏ", title: "Tuyến Đỏ – vòng Alps Nhật Bản 3 ngày",
    sub: "Chủ nhật đến Thứ 3, Nagoya, Phú Sĩ, Matsumoto, Shirakawago",
    days: [
      { d: "Chủ nhật", s: ["nagoya", "kakegawa", "shizuoka", "fuji"] },
      { d: "Thứ 2", s: ["fuji", "matsumoto"] },
      { d: "Thứ 3", s: ["matsumoto", "takayama", "shirakawago", "nagoya"] },
    ],
  },
  {
    id: "xanh", token: "--color-map-xanh", name: "Tuyến Xanh", title: "Tuyến Xanh – vòng Kanto và Phú Sĩ 3 ngày",
    sub: "Thứ 7 đến Thứ 2, Tokyo, Nikko, Kamakura, núi Phú Sĩ",
    days: [
      { d: "Thứ 7", s: ["tokyo", "nikko", "kawagoe"] },
      { d: "Chủ nhật", s: ["kawagoe", "kamakura", "enoshima", "fuji"] },
      { d: "Thứ 2", s: ["fuji", "tokyo"], label: "Núi Phú Sĩ – Tokyo" },
    ],
  },
];

/** Danh sách điểm dừng của tuyến theo thứ tự đi, bỏ điểm lặp ở chỗ nối ngày và điểm cuối trùng điểm đầu (vòng khép kín) */
export function routeStops(r: TransitRoute): string[] {
  const out: string[] = [];
  r.days.forEach((d) =>
    d.s.forEach((st, i) => {
      if (!(out.length && i === 0)) out.push(st);
    }),
  );
  if (out.length > 1 && out[out.length - 1] === out[0]) out.pop();
  return out;
}

export const stopsOf = (id: string) => ROUTES.filter((r) => routeStops(r).includes(id));

/** Khoảng chỉ số điểm dừng [đầu, cuối] của từng ngày trong `routeStops(r)` — ngày cuối có thể quay về điểm 0 */
export function dayRanges(r: TransitRoute): [number, number][] {
  const out: [number, number][] = [];
  let n = 0;
  r.days.forEach((d, k) => {
    const start = Math.max(0, n - 1);
    n += k === 0 ? d.s.length : d.s.length - 1;
    out.push([start, n - 1]);
  });
  return out;
}

/** Nhãn một ngày: "Osaka – Ine – Kyoto" (hoặc nhãn riêng của file mẫu) */
export const dayText = (d: RouteDay) => d.label ?? d.s.map((s) => STATIONS[s].n).join(" – ");

const fmt = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

/** Catmull-Rom khép kín → các đoạn cubic Bézier */
export function segs(pts: Pt[], t = 1): string[] {
  const n = pts.length;
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1: Pt = [p1[0] + ((p2[0] - p0[0]) * t) / 6, p1[1] + ((p2[1] - p0[1]) * t) / 6];
    const c2: Pt = [p2[0] - ((p3[0] - p1[0]) * t) / 6, p2[1] - ((p3[1] - p1[1]) * t) / 6];
    out.push(`C${fmt(c1)} ${fmt(c2)} ${fmt(p2)}`);
  }
  return out;
}

export const closedPath = (pts: Pt[], t = 1) => `M${fmt(pts[0])}${segs(pts, t).join("")}Z`;

/** Đường SVG của riêng chặng một ngày, đi trên đúng đường cong của vòng tuyến (file mẫu dayPath) */
export function dayPath(r: TransitRoute, i: number): string {
  const pts = routeStops(r).map((s) => project(...STATIONS[s].ll));
  const sg = segs(pts, 1);
  const [a, b] = dayRanges(r)[i];
  let d = `M${fmt(pts[a % pts.length])}`;
  for (let k = a; k < b; k++) d += sg[k % sg.length];
  return d;
}

const ll = (a: [number, number][]) => a.map(([lon, lat]) => project(lon, lat));

export const HONSHU = ll([[134.3,35.6],[134.6,35.62],[135.0,35.67],[135.2,35.79],[135.35,35.75],[135.45,35.55],[135.7,35.52],[136.0,35.68],[136.07,35.95],[136.2,36.25],[136.6,36.6],[136.73,36.92],[136.75,37.3],[137.05,37.5],[137.33,37.48],[137.05,37.12],[136.97,36.85],[137.2,36.75],[137.6,36.95],[138.0,37.1],[138.3,37.22],[138.6,37.42],[139.1,37.9],[139.6,38.4],[140.9,38.4],[140.75,37.0],[140.62,36.4],[140.85,35.72],[140.4,35.25],[140.1,34.95],[139.85,34.93],[139.8,35.3],[140.02,35.6],[139.8,35.65],[139.74,35.5],[139.65,35.4],[139.7,35.2],[139.64,35.13],[139.6,35.25],[139.5,35.3],[139.15,35.25],[139.1,35.0],[139.15,34.72],[138.95,34.6],[138.76,34.74],[138.85,35.05],[138.74,35.1],[138.5,34.95],[138.3,34.86],[138.2,34.6],[137.8,34.66],[137.3,34.65],[137.04,34.58],[137.25,34.76],[137.0,34.8],[136.95,34.95],[136.85,35.05],[136.65,34.95],[136.55,34.7],[136.85,34.45],[136.9,34.28],[136.5,34.2],[136.2,34.0],[135.85,33.75],[135.75,33.45],[135.4,33.62],[135.1,33.9],[135.15,34.25],[135.3,34.42],[135.4,34.6],[135.42,34.7],[135.25,34.7],[135.0,34.65],[134.6,34.76],[134.2,34.76]]);
export const SHIKOKU = ll([[134.2,34.35],[134.62,34.2],[134.7,34.0],[134.6,33.85],[134.3,33.6],[134.0,33.5],[134.0,34.35]]);
export const AWAJI = ll([[134.97,34.6],[135.0,34.53],[134.9,34.3],[134.72,34.2],[134.76,34.4],[134.9,34.58]]);
export const BIWA = ll([[136.02,35.52],[136.12,35.42],[136.0,35.15],[135.9,35.0],[135.86,35.1],[135.96,35.3]]);

export const LABELS: { ll: Pt; text: string; kind: "sea" | "region" }[] = [
  { ll: [135.6, 36.75], text: "Biển Nhật Bản", kind: "sea" },
  { ll: [138.3, 34.2], text: "Thái Bình Dương", kind: "sea" },
  { ll: [135.95, 34.25], text: "Kansai", kind: "region" },
  { ll: [137.65, 35.75], text: "Chūbu", kind: "region" },
  { ll: [139.9, 36.25], text: "Kantō", kind: "region" },
];

/** Biểu tượng địa danh như file mẫu: [điểm dừng, emoji, dx, dy] */
export const LANDMARKS: [string, string, number, number][] = [
  ["fuji", "🗻", -34, -6], ["kyoto", "⛩️", -34, 24], ["matsumoto", "🏯", 36, -26], ["tokyo", "🗼", 28, -14], ["nara", "🦌", 30, -4],
];

/** viewBox đầy đủ của file mẫu (khối bản đồ vòng 26) — la bàn đặt ở (895, 60) */
export const VIEW_BOX = "0 0 945 700";
