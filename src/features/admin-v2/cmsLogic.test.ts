import { describe, expect, it } from "vitest";
import {
  catTrang, CO_TRANG, docNgay, isoSangNgayVN, locTheoTen, MSG_NGAY_SAI, MSG_NGAY_KHONG_CO, ngayIsoHopLe, ngayVNSangIso, phanLoaiLoiGhi,
  quyetDinhDieuHuong,
} from "./cmsLogic";
import { V2Error, type Tuyen } from "../../services/adminV2Api";
import { loiCuaBuoc } from "./tourLogic";
import { giongNgoaiNot } from "./tuyenLogic";

describe("phanLoaiLoiGhi (AC-80)", () => {
  it("409 có tiền tố version: → xung đột phiên bản (V2Error tách field)", () => {
    const e = new V2Error(409, "version: Bản ghi vừa được người khác sửa, tải lại để xem bản mới");
    expect(e.field).toBe("version");
    expect(phanLoaiLoiGhi(e)).toBe("phien_ban");
  });
  it("409 khác (trùng mã, chặn xoá) KHÔNG bị nhầm với xung đột phiên bản", () => {
    expect(phanLoaiLoiGhi(new V2Error(409, "ma: Mã đã tồn tại"))).toBe("khac");
    expect(phanLoaiLoiGhi(new V2Error(409, "Còn 3 tour đang dùng nên không xoá được"))).toBe("khac");
  });
  it("400 thiếu version vẫn là lỗi thường; 404 = bản ghi đã bị xoá", () => {
    expect(phanLoaiLoiGhi(new V2Error(400, "version: không được để trống"))).toBe("khac");
    expect(phanLoaiLoiGhi(new V2Error(404, "Không tìm thấy dịch vụ"))).toBe("da_xoa");
  });
});

describe("phân trang 20 dòng/trang (AC-84a)", () => {
  const ds = Array.from({ length: 45 }, (_, i) => ({ ten: `Mục ${i + 1}` }));
  it("cắt đúng 20/20/5 và tính tổng trang", () => {
    expect(CO_TRANG).toBe(20);
    expect(catTrang(ds, 1).items).toHaveLength(20);
    expect(catTrang(ds, 2).items[0].ten).toBe("Mục 21");
    const cuoi = catTrang(ds, 3);
    expect(cuoi.items).toHaveLength(5);
    expect(cuoi.tongTrang).toBe(3);
    expect([cuoi.tu, cuoi.den, cuoi.tong]).toEqual([41, 45, 45]);
  });
  it("trang ngoài khoảng bị kẹp lại; danh sách rỗng vẫn có 1 trang", () => {
    expect(catTrang(ds, 99).trang).toBe(3);
    expect(catTrang(ds, 0).trang).toBe(1);
    expect(catTrang(ds, Number.NaN).trang).toBe(1);
    const rong = catTrang([], 5);
    expect([rong.trang, rong.tongTrang, rong.tu, rong.den]).toEqual([1, 1, 0, 0]);
  });
  it("đúng 20 dòng chỉ 1 trang, 21 dòng thì 2 trang", () => {
    expect(catTrang(ds.slice(0, 20), 1).tongTrang).toBe(1);
    expect(catTrang(ds.slice(0, 21), 1).tongTrang).toBe(2);
  });
  it("tìm theo tên lọc TRƯỚC khi cắt trang", () => {
    const loc = locTheoTen(ds, " mục 4", (x) => x.ten); // Mục 4, Mục 40..45
    expect(loc).toHaveLength(7);
    expect(catTrang(loc, 1).tongTrang).toBe(1);
    expect(locTheoTen(ds, "  ", (x) => x.ten)).toBe(ds);
  });
});

describe("ô ngày dd/mm/yyyy (AC-83c)", () => {
  it("ISO ↔ dd/mm/yyyy, không phụ thuộc locale", () => {
    expect(isoSangNgayVN("2026-09-20")).toBe("20/09/2026");
    expect(ngayVNSangIso("20/09/2026")).toBe("2026-09-20");
    expect(ngayVNSangIso("5/1/2026")).toBe("2026-01-05");
    expect(isoSangNgayVN("")).toBe("");
    expect(isoSangNgayVN(null)).toBe("");
  });
  it("ngày không có thật hoặc sai dạng → null", () => {
    expect(ngayVNSangIso("31/02/2026")).toBeNull();
    expect(ngayVNSangIso("2026-09-20")).toBeNull();
    expect(ngayVNSangIso("20-09-2026")).toBeNull();
    expect(ngayVNSangIso("20/13/2026")).toBeNull();
    expect(ngayVNSangIso("29/02/2028")).toBe("2028-02-29"); // năm nhuận
    expect(ngayVNSangIso("29/02/2027")).toBeNull();
  });
  it("docNgay: rỗng hợp lệ, sai thì có lỗi, dán ISO vẫn nhận", () => {
    expect(docNgay("")).toEqual({ iso: "", loi: null });
    expect(docNgay("31/12/2026")).toEqual({ iso: "2026-12-31", loi: null });
    expect(docNgay("2026-12-31")).toEqual({ iso: "2026-12-31", loi: null });
    expect(docNgay("abc")).toEqual({ iso: "", loi: MSG_NGAY_SAI });
  });
  it("ngayIsoHopLe: form giữ ISO, chuỗi thô người dùng gõ sai bị bắt", () => {
    expect(ngayIsoHopLe("")).toBe(true);
    expect(ngayIsoHopLe("2026-12-31")).toBe(true);
    expect(ngayIsoHopLe("2026-02-31")).toBe(false);
    expect(ngayIsoHopLe("31/12")).toBe(false);
  });
});

describe("quyetDinhDieuHuong (AC-81a)", () => {
  it("không dơ → đi thẳng, không hỏi thừa", () => {
    expect(quyetDinhDieuHuong({ dirty: false, dangGui: false, cungTrang: false })).toBe("di");
  });
  it("dơ → hỏi", () => {
    expect(quyetDinhDieuHuong({ dirty: true, dangGui: false, cungTrang: false })).toBe("hoi");
  });
  it("đang gửi → chặn hẳn dù dơ hay không", () => {
    expect(quyetDinhDieuHuong({ dirty: true, dangGui: true, cungTrang: false })).toBe("chan");
    expect(quyetDinhDieuHuong({ dirty: false, dangGui: true, cungTrang: false })).toBe("chan");
  });
  it("đổi query/hash cùng trang (vd ?tab=not) không bị chặn", () => {
    expect(quyetDinhDieuHuong({ dirty: true, dangGui: true, cungTrang: true })).toBe("di");
  });
});

describe("Wizard Tour — Tiếp chỉ chặn vì lỗi của bước hiện tại (AC-81b)", () => {
  const loi = { ten: "Tên tour là bắt buộc", soNgay: "Số ngày phải là số nguyên không âm", "changs[0].mocGios[0].gio": "Giờ sai" };
  it("giữ đúng lỗi thuộc bước", () => {
    expect(loiCuaBuoc(loi, 1)).toEqual({ ten: loi.ten });
    expect(loiCuaBuoc(loi, 2)).toEqual({ soNgay: loi.soNgay });
    expect(loiCuaBuoc(loi, 3)).toEqual({ "changs[0].mocGios[0].gio": "Giờ sai" });
    expect(loiCuaBuoc(loi, 4)).toEqual({});
  });
});

describe("giongNgoaiNot (AC-80 — Tuyến + Nốt)", () => {
  const t = (p: Partial<Tuyen> = {}): Tuyen => ({
    version: 3, id: "t", ten: "T", mau: "do", dieuChinhGia: 0, trangThai: "hoat_dong", soChang: 1, soNot: 0, tongNl: 0, tongTe: 0, tongEb: 0,
    changs: [{ thuTu: 1, id: "c1", ten: "C1", trangThai: "hoat_dong", diemDiId: "a", diemDiTen: "A", diemDenId: "b", diemDenTen: "B", giaNl: 1, giaTe: 1, giaEb: 1, soTour: 0 }],
    nots: [], tourDung: [], ...p,
  });
  it("chỉ Nốt/version đổi → giống; người khác sửa tên/chặng → khác", () => {
    expect(giongNgoaiNot(t(), t({ version: 4, soNot: 1 }))).toBe(true);
    expect(giongNgoaiNot(t(), t({ ten: "Khác" }))).toBe(false);
    expect(giongNgoaiNot(t(), t({ changs: [] }))).toBe(false);
    expect(giongNgoaiNot(t(), t({ dieuChinhGia: 5 }))).toBe(false);
  });
});

describe("docNgay — lý do lỗi (dogfood vòng 19)", () => {
  it("ngày đúng dạng nhưng không có trong lịch → thông báo riêng", () => {
    expect(docNgay("31/02/2026").loi).toBe(MSG_NGAY_KHONG_CO);
    expect(docNgay("01/13/2026").loi).toBe(MSG_NGAY_KHONG_CO);
  });
  it("sai dạng (năm 5 chữ số, chữ) → thông báo dạng", () => {
    expect(docNgay("01/01/20261").loi).toBe(MSG_NGAY_SAI);
    expect(docNgay("abc").loi).toBe(MSG_NGAY_SAI);
  });
});
