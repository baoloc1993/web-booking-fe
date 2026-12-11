// Logic thuần dùng chung của CMS v2 (vòng 19) — tách khỏi giao diện để test được.

// ---- AC-80: phân loại lỗi khi GHI ----
export type KieuLoiGhi = "phien_ban" | "da_xoa" | "khac";

// 409 có tiền tố `version:` (V2Error đã tách ra field = "version") = người khác vừa sửa bản ghi.
// 409 khác (trùng mã, chặn xoá…) KHÔNG được nhầm sang đây. 404 khi lưu = bản ghi đã bị xoá.
export function phanLoaiLoiGhi(e: { status: number; field: string | null }): KieuLoiGhi {
  if (e.status === 409 && e.field === "version") return "phien_ban";
  if (e.status === 404) return "da_xoa";
  return "khac";
}

export const MSG_DA_XOA = "Bản ghi vừa bị xoá, tải lại trang";
export const MSG_PHIEN_BAN = "Bản ghi vừa được người khác sửa, tải lại để xem bản mới";

// ---- AC-84a: phân trang phía client ----
export const CO_TRANG = 20;

export type Trang<T> = { items: T[]; trang: number; tongTrang: number; tong: number; tu: number; den: number };

// trang tính từ 1; ngoài khoảng thì kẹp lại (danh sách co lại sau khi xoá/lọc không để lại trang trống)
export function catTrang<T>(items: T[], trang: number, co = CO_TRANG): Trang<T> {
  const tong = items.length;
  const tongTrang = Math.max(1, Math.ceil(tong / co));
  const t = Math.min(Math.max(1, Math.trunc(trang) || 1), tongTrang);
  const batDau = (t - 1) * co;
  const cat = items.slice(batDau, batDau + co);
  return { items: cat, trang: t, tongTrang, tong, tu: tong === 0 ? 0 : batDau + 1, den: batDau + cat.length };
}

// Tìm theo tên: không phân biệt hoa/thường, bỏ khoảng trắng đầu cuối. Lọc chạy TRƯỚC khi cắt trang.
export function locTheoTen<T>(items: T[], tu: string, ten: (x: T) => string): T[] {
  const k = tu.trim().toLowerCase();
  return k ? items.filter((x) => ten(x).toLowerCase().includes(k)) : items;
}

// ---- AC-83c: ngày dd/mm/yyyy, không phụ thuộc locale trình duyệt ----
// "2026-09-20" → "20/09/2026"; chuỗi không phải ISO ngày → trả nguyên (không sập)
export function isoSangNgayVN(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso ?? "");
}

// "20/09/2026" → "2026-09-20"; sai định dạng hoặc ngày không có thật (31/02) → null. Chấp nhận d/m/yyyy.
export function ngayVNSangIso(s: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s.trim());
  if (!m) return null;
  const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
  if (y < 1000) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, "0")}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export const MSG_NGAY_SAI = "Ngày phải có dạng dd/mm/yyyy, vd 31/12/2026";
export const MSG_NGAY_KHONG_CO = "Ngày này không tồn tại trong lịch, hãy kiểm tra lại ngày và tháng";

// Giá trị ô ngày trong form giữ dạng ISO (hoặc chuỗi thô nếu người dùng gõ sai): rỗng hoặc ISO có thật → hợp lệ
export function ngayIsoHopLe(s: string): boolean {
  return !s || (/^\d{4}-\d{2}-\d{2}$/.test(s) && ngayVNSangIso(isoSangNgayVN(s)) === s);
}

// Chấp nhận cả ISO (dán từ nơi khác) lẫn dd/mm/yyyy; rỗng → { iso: "", loi: null }
export function docNgay(s: string): { iso: string; loi: string | null } {
  const t = s.trim();
  if (!t) return { iso: "", loi: null };
  const iso = ngayVNSangIso(t) ?? (/^\d{4}-\d{2}-\d{2}$/.test(t) ? ngayVNSangIso(isoSangNgayVN(t)) : null);
  if (iso) return { iso, loi: null };
  // đúng dạng dd/mm/yyyy nhưng ngày/tháng vô lý (31/02, tháng 13) → nói đúng lý do, đừng bảo người ta gõ sai dạng
  return { iso: "", loi: /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(t) ? MSG_NGAY_KHONG_CO : MSG_NGAY_SAI };
}

// ---- AC-81c: chip báo thành công ----
export const CHIP_THANH_CONG = { luu: "Đã lưu", xoa: "Đã xoá", doiTrangThai: "Đã đổi trạng thái" } as const;
export const CHIP_TU_TAT_MS = 4000;

// ---- AC-81a: có nên hỏi khi điều hướng? ----
// dơ → hỏi; đang gửi → chặn hẳn (không hỏi); còn lại đi thẳng. Chỉ chặn khi ĐỔI ĐƯỜNG DẪN (đổi query/hash cùng trang thì thôi).
export type QuyetDinhDieuHuong = "di" | "hoi" | "chan";
export function quyetDinhDieuHuong(o: { dirty: boolean; dangGui: boolean; cungTrang: boolean }): QuyetDinhDieuHuong {
  if (o.cungTrang) return "di";
  if (o.dangGui) return "chan";
  return o.dirty ? "hoi" : "di";
}
