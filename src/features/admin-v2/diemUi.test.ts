import { describe, expect, it } from "vitest";
import { gopDanhSach, sacDongBoOta, sacLoaiHinh, THANH_PHO_THIET_KE, toaDoHopLe, urlBanDo } from "./diemUi";

describe("gopDanhSach", () => {
  it("giữ thứ tự mẫu, thêm giá trị từ dữ liệu theo bảng chữ cái, bỏ trùng và trống", () => {
    const kq = gopDanhSach(THANH_PHO_THIET_KE, ["Fuji", "Osaka", "  ", "Hakone", "Fuji"], [null, "Yokohama"]);
    expect(kq.slice(0, 7)).toEqual(THANH_PHO_THIET_KE);
    expect(kq.slice(7)).toEqual(["Fuji", "Hakone", "Yokohama"]);
  });
});

describe("toaDoHopLe", () => {
  it("nhận số và chuỗi có dấu phẩy, từ chối ngoài khoảng hoặc thiếu một nửa", () => {
    expect(toaDoHopLe("34,6873", "135.5259")).toEqual({ viDo: 34.6873, kinhDo: 135.5259 });
    expect(toaDoHopLe(34.1, 135.2)).toEqual({ viDo: 34.1, kinhDo: 135.2 });
    expect(toaDoHopLe("91", "10")).toBeNull();
    expect(toaDoHopLe("10", "181")).toBeNull();
    expect(toaDoHopLe("10", "")).toBeNull();
    expect(toaDoHopLe(null, null)).toBeNull();
  });
});

describe("urlBanDo", () => {
  it("có toạ độ hợp lệ thì dùng toạ độ", () => {
    expect(urlBanDo({ viDo: 34.6873, kinhDo: 135.5259, diaChi: "x" })).toBe("https://maps.google.com/maps?q=34.6873%2C135.5259&output=embed");
  });
  it("không có toạ độ thì dùng địa chỉ, thành phố, quốc gia (mã hoá URL)", () => {
    const u = urlBanDo({ diaChi: "1-1 Osakajo", thanhPho: "Osaka", quocGia: "Nhật Bản" });
    expect(u).toBe(`https://maps.google.com/maps?q=${encodeURIComponent("1-1 Osakajo, Osaka, Nhật Bản")}&output=embed`);
  });
  it("toạ độ hỏng thì rơi về địa chỉ; không có gì thì null", () => {
    expect(urlBanDo({ viDo: "abc", kinhDo: "1", diaChi: "A" })).toContain("q=A");
    expect(urlBanDo({ thanhPho: "Osaka", quocGia: "Nhật Bản" })).toBeNull();
    expect(urlBanDo({})).toBeNull();
  });
});

describe("chip", () => {
  it("đồng bộ OTA và loại hình", () => {
    expect(sacDongBoOta("Đã đồng bộ")).toBe("success");
    expect(sacDongBoOta("Lỗi đồng bộ")).toBe("danger");
    expect(sacDongBoOta("Chưa đồng bộ")).toBe("gray");
    expect(sacLoaiHinh("quan_ca_phe")).toBe("teal");
    expect(sacLoaiHinh("khac")).toBe("neutral");
  });
});
