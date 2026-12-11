import { describe, expect, it } from "vitest";
import type { KhuyenMai } from "../../services/adminV2Api";
import {
  demDangChay, khachSanRong, khuyenMaiRong, kiemKhachSan, kiemKhuyenMai, kiemNhaHang, kmGiaTri, monMoi, nhaHangRong, ngayHienThi,
  phongMoi, soTien,
} from "./khoLogic";

describe("soTien — dấu chấm là dấu nghìn", () => {
  it("chấp nhận 3.000.000 và 3,000,000", () => {
    expect(soTien("3.000.000")).toBe(3_000_000);
    expect(soTien("3,000,000")).toBe(3_000_000);
    expect(soTien(" 1 200 000 ")).toBe(1_200_000);
  });
  it("trống → null, chữ/âm → NaN", () => {
    expect(soTien("  ")).toBeNull();
    expect(soTien("abc")).toBeNaN();
    expect(soTien("-5")).toBeNaN();
  });
});

describe("kiemKhachSan", () => {
  const hopLe = () => {
    const f = khachSanRong();
    f.ten = "Kyoto Grand";
    f.phongs = [{ ...phongMoi(), ten: "Deluxe", giaDem: "3.000.000" }];
    return f;
  };

  it("form rỗng → lỗi tên + chưa có loại phòng, chặn lưu", () => {
    const r = kiemKhachSan(khachSanRong());
    expect(r.req).toBeNull();
    expect(r.loi?.ten).toBeTruthy();
    expect(r.loi?.phongs).toMatch(/Chưa có loại phòng/);
  });

  it("hợp lệ → req có phòng với giá số nguyên", () => {
    const r = kiemKhachSan(hopLe());
    expect(r.loi).toBeNull();
    expect(r.req?.phongs).toEqual([{ id: undefined, ten: "Deluxe", sucChua: 2, giaDem: 3_000_000 }]);
    expect(r.req?.hangSao).toBe(3);
  });

  it("tên loại phòng trùng (khác hoa thường) → lỗi đúng dòng", () => {
    const f = hopLe();
    f.phongs.push({ ...phongMoi(), ten: "deluxe", giaDem: "1" });
    expect(kiemKhachSan(f).loi?.["phongs[1].ten"]).toMatch(/đã có/);
  });

  it("sức chứa ngoài 1–20, giá thiếu/âm → lỗi đúng ô", () => {
    const f = hopLe();
    f.phongs[0].sucChua = "21";
    f.phongs[0].giaDem = "";
    const l = kiemKhachSan(f).loi!;
    expect(l["phongs[0].sucChua"]).toBeTruthy();
    expect(l["phongs[0].giaDem"]).toMatch(/bắt buộc/);
  });

  it("chọn nguồn OTA mà thiếu mã → lỗi maOta; Không kết nối thì mã bị bỏ", () => {
    const f = hopLe();
    f.nguonOta = "agoda";
    expect(kiemKhachSan(f).loi?.maOta).toBeTruthy();
    f.nguonOta = "khong_ket_noi";
    f.maOta = "BO-QUA";
    expect(kiemKhachSan(f).req?.maOta).toBe("");
  });

  it("giữ id loại phòng đã có khi sửa", () => {
    const f = hopLe();
    f.phongs[0].id = "abc";
    expect(kiemKhachSan(f).req?.phongs[0].id).toBe("abc");
  });
});

describe("kiemNhaHang", () => {
  it("rỗng → chặn; món trùng tên → lỗi đúng dòng", () => {
    const f = nhaHangRong();
    f.ten = "Sushi Namba";
    expect(kiemNhaHang(f).loi?.mons).toMatch(/Chưa có món/);
    f.mons = [{ ...monMoi(), ten: "Set A", gia: "900.000" }, { ...monMoi(), ten: "SET a", gia: "1" }];
    expect(kiemNhaHang(f).loi?.["mons[1].ten"]).toMatch(/đã có/);
  });
  it("hợp lệ → giá số nguyên", () => {
    const f = nhaHangRong();
    f.ten = "Cafe";
    f.mons = [{ ...monMoi(), ten: "Latte", gia: "90000" }];
    expect(kiemNhaHang(f).req?.mons[0].gia).toBe(90_000);
  });
});

describe("kiemKhuyenMai", () => {
  const co = () => {
    const f = khuyenMaiRong();
    f.ten = "Early Bird";
    f.giaTri = "20";
    f.tuNgay = "2026-01-01";
    f.denNgay = "2026-12-31";
    return f;
  };

  it("Giảm % ngoài 1–100 → lỗi giaTri", () => {
    const f = co();
    f.giaTri = "101";
    expect(kiemKhuyenMai(f).loi?.giaTri).toBeTruthy();
    f.giaTri = "12.5";
    expect(kiemKhuyenMai(f).loi?.giaTri).toBeTruthy();
  });

  it("mã tự viết HOA, ký tự lạ bị chặn, để trống hợp lệ", () => {
    const f = co();
    f.ma = "early20";
    expect(kiemKhuyenMai(f).req?.ma).toBe("EARLY20");
    f.ma = "SALE 20%";
    expect(kiemKhuyenMai(f).loi?.ma).toBeTruthy();
    f.ma = "";
    expect(kiemKhuyenMai(f).req?.ma).toBe("");
  });

  it("Đến < Từ và năm ngoài 2000–2100 → lỗi denNgay/tuNgay", () => {
    const f = co();
    f.denNgay = "2025-12-31";
    expect(kiemKhuyenMai(f).loi?.denNgay).toBeTruthy();
    f.denNgay = "2026-12-31";
    f.tuNgay = "1999-01-01";
    expect(kiemKhuyenMai(f).loi?.tuNgay).toMatch(/2000/);
  });

  it("Tặng dịch vụ đòi ≥1 dịch vụ; Tour/Tuyến cụ thể đòi ≥1 bản ghi", () => {
    const f = co();
    f.loai = "tang_dich_vu";
    expect(kiemKhuyenMai(f).loi?.dichVuIds).toBeTruthy();
    f.dichVuIds = ["dv1"];
    f.doiTuong = "tuyen_cu_the";
    expect(kiemKhuyenMai(f).loi?.tuyenIds).toBeTruthy();
    f.tuyenIds = ["t1"];
    const r = kiemKhuyenMai(f);
    expect(r.loi).toBeNull();
    expect(r.req?.giaTri).toBeNull();
  });

  it("đổi Loại/Đối tượng vẫn giữ dữ liệu nhánh kia trong form (chỉ backend xoá khi Lưu)", () => {
    const f = co();
    f.dichVuIds = ["dv1"];
    f.tourIds = ["tr1"];
    // đang Giảm % + Toàn hệ thống nhưng form còn giữ hai nhánh kia
    const r = kiemKhuyenMai(f);
    expect(r.loi).toBeNull();
    expect(r.req?.dichVuIds).toEqual(["dv1"]);
    expect(r.req?.tourIds).toEqual(["tr1"]);
  });

  it("giới hạn lượt 0 → lỗi; trống = không giới hạn", () => {
    const f = co();
    f.gioiHanLuot = "0";
    expect(kiemKhuyenMai(f).loi?.gioiHanLuot).toBeTruthy();
    f.gioiHanLuot = "";
    expect(kiemKhuyenMai(f).req?.gioiHanLuot).toBeNull();
  });
});

describe("hiển thị khuyến mại", () => {
  const km = (p: Partial<KhuyenMai>): KhuyenMai => ({
    version: 0, id: "1", ten: "x", ma: null, loai: "phan_tram", giaTri: 20, doiTuong: "toan_he_thong", gioiHanLuot: null, dieuKien: null,
    tuNgay: "2026-01-01", denNgay: "2026-12-31", trangThai: "hoat_dong", dangChay: true, hetHan: false, tours: [], tuyens: [], dichVus: [], ...p,
  });

  it("cột Giá trị theo loại", () => {
    expect(kmGiaTri(km({}))).toBe("-20%");
    expect(kmGiaTri(km({ loai: "so_tien_co_dinh", giaTri: 500000 }))).toMatch(/^-500\.000/);
    expect(kmGiaTri(km({ loai: "tang_dich_vu", giaTri: null, dichVus: [{ id: "d", ten: "Đưa đón", trangThai: "hoat_dong" }] }))).toBe("Đưa đón");
  });
  it("đếm chương trình đang chạy: bỏ Ngừng và hết hạn", () => {
    expect(demDangChay([km({}), km({ dangChay: false }), km({ dangChay: false, hetHan: true })])).toBe(1);
  });
  it("ngày dd/mm/yyyy", () => {
    expect(ngayHienThi("2026-09-20")).toBe("20/09/2026");
  });
});
