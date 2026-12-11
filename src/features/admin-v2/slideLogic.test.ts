import { describe, expect, it } from "vitest";
import type { Slide } from "../../services/adminV2Api";
import { demHoatDong, docGia, kiemSlide, locSlide, phuDeSlide, slideRong, slideTu } from "./slideLogic";

const slide = (o: Partial<Slide> = {}): Slide => ({
  version: 0, id: "1", thuTu: 1, anhUrl: "/uploads/a.jpg", tenAnh: "fujiten.jpg", ten: "Khám phá núi Phú Sĩ",
  moTa: null, lichKhoiHanh: null, giaCapDoi: 18990000, giaTreEm: null, giaTreDuoi2: 0, giaCaNhan: null,
  ghiChu: null, trangThai: "hoat_dong", nguoiDang: "admin", ...o,
});

describe("docGia — ô giá là số đồng", () => {
  it("trống → null, số thường, có dấu ngăn nghìn", () => {
    expect(docGia("")).toEqual({ ok: true, gia: null });
    expect(docGia("  ")).toEqual({ ok: true, gia: null });
    expect(docGia("18990000")).toEqual({ ok: true, gia: 18990000 });
    expect(docGia("18.990.000")).toEqual({ ok: true, gia: 18990000 });
    expect(docGia("0")).toEqual({ ok: true, gia: 0 });
  });
  it("âm / thập phân / chữ / quá lớn → lỗi", () => {
    expect(docGia("-5")).toEqual({ ok: false, loi: "Giá không được âm" });
    expect(docGia("1000.5").ok).toBe(false);
    expect(docGia("18.990.000đ")).toEqual({ ok: false, loi: "Chỉ nhập số đồng, không gõ chữ hay ký hiệu (ví dụ 18990000)" });
    expect(docGia("Miễn phí")).toEqual({ ok: false, loi: "Nhập 0 nếu miễn phí (không gõ chữ)" });
    expect(docGia("Liên hệ").ok).toBe(false);
    expect(docGia("1e3").ok).toBe(false);
    expect(docGia("1000000000001")).toEqual({ ok: false, loi: "Giá quá lớn" });
  });
});

describe("kiemSlide — chỉ Ảnh nền, Tên ảnh, Tiêu đề bắt buộc", () => {
  it("form rỗng báo đúng 3 ô", () => {
    const r = kiemSlide(slideRong());
    expect(Object.keys(r.loi).sort()).toEqual(["anhUrl", "ten", "tenAnh"]);
    expect(r.req).toBeNull();
  });
  it("tiêu đề toàn ký tự vô hình là trống", () => {
    const f = { ...slideRong(), anhUrl: "/uploads/a.jpg", tenAnh: "a.jpg", ten: "​ ㅤ" };
    expect(kiemSlide(f).loi.ten).toBeTruthy();
  });
  it("chỉ ba trường vẫn hợp lệ; mô tả/lịch/giá/ghi chú trống thành null", () => {
    const r = kiemSlide({ ...slideRong(), anhUrl: "/uploads/a.jpg", tenAnh: " a.jpg ", ten: " Tiêu đề " });
    expect(r.loi).toEqual({});
    expect(r.req).toMatchObject({
      tenAnh: "a.jpg", ten: "Tiêu đề", moTa: null, lichKhoiHanh: null,
      giaCapDoi: null, giaTreEm: null, giaTreDuoi2: null, giaCaNhan: null, ghiChu: null, trangThai: "hoat_dong",
    });
  });
  it("giá sai báo đúng ô, các ô khác không bị ảnh hưởng", () => {
    const r = kiemSlide({ ...slideRong(), anhUrl: "/u", tenAnh: "a", ten: "b", giaTreEm: "abc", giaCapDoi: "100" });
    expect(Object.keys(r.loi)).toEqual(["giaTreEm"]);
  });
  it("giá trẻ ≤ 2 tuổi 0 giữ nguyên là 0 (= Miễn phí), khác với để trống", () => {
    const r = kiemSlide({ ...slideRong(), anhUrl: "/u", tenAnh: "a", ten: "b", giaTreDuoi2: "0" });
    expect(r.req?.giaTreDuoi2).toBe(0);
  });
});

describe("slideTu / locSlide / đếm", () => {
  it("nạp form từ slide: null thành chuỗi rỗng, số thành chuỗi", () => {
    const f = slideTu(slide());
    expect(f.moTa).toBe("");
    expect(f.giaCapDoi).toBe("18990000");
    expect(f.giaTreEm).toBe("");
    expect(f.giaTreDuoi2).toBe("0");
  });
  it("tìm theo tên ảnh hoặc tiêu đề, không phân biệt hoa thường; rỗng = tất cả", () => {
    const ds = [slide({ id: "1" }), slide({ id: "2", tenAnh: "phu-si.jpg", ten: "Hoa anh đào" })];
    expect(locSlide(ds, "").length).toBe(2);
    expect(locSlide(ds, "FUJITEN").map((s) => s.id)).toEqual(["1"]);
    expect(locSlide(ds, "anh đào").map((s) => s.id)).toEqual(["2"]);
    expect(locSlide(ds, "không có").length).toBe(0);
  });
  it("phụ đề đếm slide và slide đang hoạt động", () => {
    const ds = [slide(), slide({ trangThai: "an" }), slide()];
    expect(demHoatDong(ds)).toBe(2);
    expect(phuDeSlide(ds)).toBe("3 slide · 2 đang hoạt động");
  });
});
