import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchTours, fetchTourDetail, fetchBanners, fetchDestinations, fetchDestinationDetail } from "./tourApi";
import { taoDonHang } from "./donHangApi";

/**
 * Vòng 23 (AC-104/AC-105): web khách đọc CMS v2 — mọi lời gọi của trang khách đi qua /api/v2/public/**,
 * không còn chạm /api/tours, /api/open-tour/**, /api/don-hang của v1.
 */
describe("web khách gọi /api/v2/public/**", () => {
  afterEach(() => vi.unstubAllGlobals());

  function stub() {
    const f = vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve([]) });
    vi.stubGlobal("fetch", f);
    return f;
  }

  it("5 lời gọi đọc dùng nhánh public v2", async () => {
    const f = stub();
    await fetchTours();
    await fetchTourDetail("abc");
    await fetchBanners();
    await fetchDestinations();
    await fetchDestinationDetail("osaka");
    const urls = f.mock.calls.map((c) => String(c[0]));
    expect(urls.map((u) => u.replace(/^https?:\/\/[^/]+/, ""))).toEqual([
      "/api/v2/public/tours",
      "/api/v2/public/tours/abc",
      "/api/v2/public/hero-slides",
      "/api/v2/public/destinations",
      "/api/v2/public/destinations/osaka",
    ]);
  });

  it("đặt tour gửi vào /api/v2/public/don-hang, giữ nguyên payload v1", async () => {
    const f = stub();
    await taoDonHang({
      tourId: "t", ngayLichTrinhId: "n", ngayThamGia: "2026-12-01", soNguoiLon: 1, soTreEm: 0, soTreDuoi2: 0,
      phuongThuc: "CHUYEN_KHOAN", hoTen: "A", soDienThoai: "0901234567", email: "a@b.vn",
    });
    expect(String(f.mock.calls[0][0])).toMatch(/\/api\/v2\/public\/don-hang$/);
    expect(JSON.parse(f.mock.calls[0][1].body).ngayLichTrinhId).toBe("n");
  });
});
