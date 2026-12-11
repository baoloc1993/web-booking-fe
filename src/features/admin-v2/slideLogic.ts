import type { Slide, SlideReq, TrangThaiSlide } from "../../services/adminV2Api";

// Logic thuần của màn Slide banner (vòng 28, AC-127/AC-128) — tách khỏi giao diện để test được.

export type SlideForm = {
  anhUrl: string; tenAnh: string; ten: string; moTa: string; lichKhoiHanh: string;
  giaCapDoi: string; giaTreEm: string; giaTreDuoi2: string; giaCaNhan: string; // giữ chuỗi để ô trống ≠ 0
  ghiChu: string; trangThai: TrangThaiSlide;
};

export const slideRong = (): SlideForm => ({
  anhUrl: "", tenAnh: "", ten: "", moTa: "", lichKhoiHanh: "",
  giaCapDoi: "", giaTreEm: "", giaTreDuoi2: "", giaCaNhan: "", ghiChu: "", trangThai: "hoat_dong",
});

const so = (v: number | null) => (v == null ? "" : String(v));

export const slideTu = (s: Slide): SlideForm => ({
  anhUrl: s.anhUrl, tenAnh: s.tenAnh, ten: s.ten, moTa: s.moTa ?? "", lichKhoiHanh: s.lichKhoiHanh ?? "",
  giaCapDoi: so(s.giaCapDoi), giaTreEm: so(s.giaTreEm), giaTreDuoi2: so(s.giaTreDuoi2), giaCaNhan: so(s.giaCaNhan),
  ghiChu: s.ghiChu ?? "", trangThai: s.trangThai,
});

export const GIA_TOI_DA = 1_000_000_000_000;

// Chuỗi → số đồng: "" → null; chỉ chữ số (cho phép dấu chấm/phẩy ngăn nghìn); âm/thập phân/chữ → lỗi.
export function docGia(v: string): { ok: true; gia: number | null } | { ok: false; loi: string } {
  const t = v.trim();
  if (t === "") return { ok: true, gia: null };
  if (/^-/.test(t)) return { ok: false, loi: "Giá không được âm" };
  if (/mi.{1,3}n\s*ph.{1,3}/i.test(t)) return { ok: false, loi: "Nhập 0 nếu miễn phí (không gõ chữ)" };
  if (!/^\d{1,3}([.,]\d{3})+$|^\d+$/.test(t)) return { ok: false, loi: "Chỉ nhập số đồng, không gõ chữ hay ký hiệu (ví dụ 18990000)" };
  const n = Number(t.replace(/[.,]/g, ""));
  if (n > GIA_TOI_DA) return { ok: false, loi: "Giá quá lớn" };
  return { ok: true, gia: n };
}

const CO_CHU = (s: string) => s.replace(new RegExp("[\\s\\u200B-\\u200F\\u2028-\\u202F\\u2060\\uFEFF\\u00A0\\u2800\\u3164]", "g"), "").length > 0;

export const nullNeuRong = (s: string): string | null => (s.trim() === "" ? null : s.trim());

// Chỉ Ảnh nền, Tên ảnh, Tiêu đề bắt buộc (Authority chốt 2026-11-16, theo bản thiết kế).
export function kiemSlide(f: SlideForm): { loi: Record<string, string>; req: SlideReq | null } {
  const loi: Record<string, string> = {};
  if (!f.anhUrl.trim()) loi.anhUrl = "Bắt buộc chọn ảnh nền";
  if (!CO_CHU(f.tenAnh)) loi.tenAnh = "Bắt buộc nhập tên ảnh";
  if (!CO_CHU(f.ten)) loi.ten = "Bắt buộc nhập tiêu đề";
  const gia: Record<string, number | null> = {};
  for (const k of ["giaCapDoi", "giaTreEm", "giaTreDuoi2", "giaCaNhan"] as const) {
    const r = docGia(f[k]);
    if (r.ok) gia[k] = r.gia; else loi[k] = r.loi;
  }
  if (Object.keys(loi).length) return { loi, req: null };
  return {
    loi,
    req: {
      anhUrl: f.anhUrl.trim(), tenAnh: f.tenAnh.trim(), ten: f.ten.trim(),
      moTa: nullNeuRong(f.moTa), lichKhoiHanh: nullNeuRong(f.lichKhoiHanh),
      giaCapDoi: gia.giaCapDoi, giaTreEm: gia.giaTreEm, giaTreDuoi2: gia.giaTreDuoi2, giaCaNhan: gia.giaCaNhan,
      ghiChu: nullNeuRong(f.ghiChu), trangThai: f.trangThai,
    },
  };
}

// Ô tìm khớp tên ảnh HOẶC tiêu đề, không phân biệt hoa thường.
export function locSlide(ds: Slide[], q: string): Slide[] {
  const t = q.trim().toLowerCase();
  if (!t) return ds;
  return ds.filter((s) => s.tenAnh.toLowerCase().includes(t) || s.ten.toLowerCase().includes(t));
}

export const demHoatDong = (ds: Slide[]) => ds.filter((s) => s.trangThai === "hoat_dong").length;

export const phuDeSlide = (ds: Slide[]) => `${ds.length} slide · ${demHoatDong(ds)} đang hoạt động`;
