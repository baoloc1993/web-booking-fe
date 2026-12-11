import { describe, expect, it } from "vitest";
import type { CauHinh } from "../../services/adminV2Api";
import {
  bookingRong, ckMacDinh, daiLyRong, demLoai, diemCuaTuyen, kiemBooking, kiemDaiLy, phiHuyDuKien, soNgayToi, thuCuaNgay, tongThanhToan,
} from "./bookingLogic";

const CH: CauHinh = {
  chietKhau: { chienLuoc: 15, tieuChuan: 12, ctv: 7, choPhepRieng: true, phamVi: "ve", thoiDiemChot: "tao" },
  giuCho: { soNgayToiDa: 7, soKhachToiDa: 8, truocKhoiHanhToiThieu: 22, khiHetHan: "tu_huy", canhBao24h: true },
  huyTour: { truoc30: 0, tu15Den29: 30, tu7Den14: 50, duoi7: 100 },
  khoiHanh: { soKhachToiThieu: 20, chotTruoc: 7, canhBaoChuaDu: true, tuHuy: false },
  thanhToan: { hanTruocKhoiHanh: 15, canNgayDuoi: 14, laiCham: 1, phuongThuc: "ck_the" },
  hoanTien: { soNgayXuLy: 7, phiXuLy: 0, phuongThuc: "goc", capDuyet: "admin" },
  vanHanh: { hanBoSungNgaySinh: 7, donVi: "truoc_khoi_hanh", emailXacNhan: true, ghiNhatKy: true, lyDoDoiCk: true },
};

describe("tongThanhToan — khớp server", () => {
  it("ví dụ thiết kế OT-2506-0188: 13.200.000 × (1 − 15%) = 11.220.000", () => {
    expect(tongThanhToan(13_200_000, 0, 15, "ve")).toBe(11_220_000);
  });
  it("phụ thu: chỉ giá vé → cộng nguyên; toàn bộ đơn → chiết khấu cả phụ thu", () => {
    expect(tongThanhToan(1_000_000, 200_000, 10, "ve")).toBe(1_100_000);
    expect(tongThanhToan(1_000_000, 200_000, 10, "toan_bo")).toBe(1_080_000);
  });
});

describe("chiết khấu mặc định", () => {
  it("cho phép tỷ lệ riêng → lấy của đại lý; tắt → theo hạng", () => {
    expect(ckMacDinh(CH, { hang: "tieu_chuan", tyLeChietKhau: 10 })).toBe(10);
    expect(ckMacDinh({ ...CH, chietKhau: { ...CH.chietKhau, choPhepRieng: false } }, { hang: "tieu_chuan", tyLeChietKhau: 10 })).toBe(12);
  });
});

describe("phí huỷ theo biểu phí", () => {
  it("các mốc 30 / 15 / 7 ngày", () => {
    expect(phiHuyDuKien(CH, 30, 1_000_000)).toEqual({ pt: 0, tien: 0 });
    expect(phiHuyDuKien(CH, 20, 1_000_000)).toEqual({ pt: 30, tien: 300_000 });
    expect(phiHuyDuKien(CH, 7, 1_000_000)).toEqual({ pt: 50, tien: 500_000 });
    expect(phiHuyDuKien(CH, 3, 1_000_000)).toEqual({ pt: 100, tien: 1_000_000 });
  });
});

describe("ngày", () => {
  it("thứ của ngày ISO", () => {
    expect(thuCuaNgay("2026-11-02")).toBe("t2");
    expect(thuCuaNgay("2026-11-08")).toBe("cn");
  });
  it("số ngày tới", () => {
    expect(soNgayToi("2026-11-13", new Date(2026, 10, 3))).toBe(10);
  });
});

describe("điểm trên tuyến + đếm loại khách", () => {
  it("điểm đi chặng 1 rồi điểm đến từng chặng", () => {
    const t = { changs: [
      { diemDiId: "a", diemDiTen: "A", diemDenId: "b", diemDenTen: "B" },
      { diemDiId: "b", diemDiTen: "B", diemDenId: "c", diemDenTen: "C" },
    ] } as unknown as Parameters<typeof diemCuaTuyen>[0];
    expect(diemCuaTuyen(t).map((d) => d.ten)).toEqual(["A", "B", "C"]);
  });
  it("trẻ em ghế/không ghế đều tính giá trẻ em", () => {
    expect(demLoai([{ loaiGia: "nguoi_lon" }, { loaiGia: "tre_em_ghe" }, { loaiGia: "tre_em_khong_ghe" }, { loaiGia: "em_be" }]))
      .toEqual({ nl: 1, te: 2, eb: 1 });
  });
});

describe("kiemDaiLy", () => {
  it("form rỗng → báo đủ 7 ô bắt buộc", () => {
    const r = kiemDaiLy(daiLyRong(), false);
    expect(r.loi && Object.keys(r.loi)).toEqual(expect.arrayContaining(["ma", "ten", "nguoiDaiDien", "thiTruong", "soDienThoai", "email", "diaChi"]));
  });
  it("tỷ lệ > 100 bị chặn; ô bị khoá thì gửi null", () => {
    const f = { ...daiLyRong(), ma: "DL-1", ten: "A", nguoiDaiDien: "B", thiTruong: "JP", soDienThoai: "0901234567", email: "a@b.vn", diaChi: "x", tyLe: "120" };
    expect(kiemDaiLy(f, false).loi?.tyLeChietKhau).toBeTruthy();
    expect(kiemDaiLy(f, true).req?.tyLeChietKhau).toBeNull();
  });
});

describe("số điện thoại + tổng gốc", () => {
  it("SĐT đại lý toàn chữ bị chặn, số quốc tế hợp lệ", () => {
    const f = { ...daiLyRong(), ma: "DL-1", ten: "A", nguoiDaiDien: "B", thiTruong: "JP", email: "a@b.vn", diaChi: "x" };
    expect(kiemDaiLy({ ...f, soDienThoai: "abc" }, false).loi?.soDienThoai).toBeTruthy();
    expect(kiemDaiLy({ ...f, soDienThoai: "+81 90 1234 5678" }, false).req).not.toBeNull();
  });
  it("tổng tiền gốc 0 bị chặn ở form", () => {
    const f = { ...bookingRong(), tongGoc: "0" };
    expect(kiemBooking(f).loi?.tongGoc).toMatch(/lớn hơn 0/);
  });
});

describe("kiemBooking", () => {
  it("đại lý chưa chọn, tour chưa chọn, khách đại diện thiếu SĐT → lỗi đúng ô", () => {
    const r = kiemBooking(bookingRong());
    expect(r.loi).toMatchObject({ daiLyId: expect.any(String), tourId: expect.any(String), "khach[0].hoTen": expect.any(String), "khach[0].soDienThoai": expect.any(String) });
  });
  it("hình thức Đoạn chỉ gửi tuyến/nốt/điểm, khách tự đặt gửi chiết khấu 0", () => {
    const f = { ...bookingRong(), nguon: "khach_tu_dat" as const, hinhThuc: "doan" as const, tuyenId: "t", notId: "n", ngayDi: "2026-12-07",
      diemLenId: "a", diemXuongId: "b", nguoiDatTen: "X", nguoiDatSdt: "0901234567", tongGoc: "1.000.000", chietKhau: "15" };
    f.khach = [{ ...f.khach[0], hoTen: "X", soDienThoai: "0901234567" }];
    const r = kiemBooking(f);
    expect(r.req).toMatchObject({ tourId: null, tuyenId: "t", chietKhau: 0, tongGoc: 1_000_000, daiLyId: null });
  });
});
