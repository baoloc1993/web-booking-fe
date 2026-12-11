import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chuanHoaTuyChon, dichVuApi, khachSanApi, tourApi, tuyenApi, V2Error } from "./adminV2Api";

// Khoá lạc quan (AC-80) + GET gộp của wizard (AC-84c): kiểm hình dạng request thật gửi đi.
function stubFetch(body: unknown, status = 200) {
  const f = vi.fn().mockResolvedValue({ ok: status < 400, status, json: () => Promise.resolve(body) });
  vi.stubGlobal("fetch", f);
  return f;
}

describe("adminV2Api — version", () => {
  beforeEach(() => { localStorage.setItem("demotravel_admin_auth", "Basic eDp5"); });
  afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

  it("PUT gửi kèm version đã đọc", async () => {
    const f = stubFetch({ id: "1", version: 8 });
    await dichVuApi.update("1", { ten: "A", ma: "A", trangThai: "hoat_dong" }, 7);
    const [url, init] = f.mock.calls[0];
    expect(String(url)).toMatch(/\/api\/v2\/admin\/dich-vu\/1$/);
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body)).toEqual({ ten: "A", ma: "A", trangThai: "hoat_dong", version: 7 });
  });

  it("Đổi trạng thái gửi { trangThai, version }", async () => {
    const f = stubFetch({ id: "1", version: 3 });
    await khachSanApi.setStatus("1", "ngung", 2);
    const [url, init] = f.mock.calls[0];
    expect(String(url)).toMatch(/\/khach-san\/1\/trang-thai$/);
    expect(JSON.parse(init.body)).toEqual({ trangThai: "ngung", version: 2 });
  });

  it("Tour và Tuyến cũng gửi version (kể cả 0); POST thì không", async () => {
    const f = stubFetch({ id: "1", version: 1 });
    await tuyenApi.update("9", { ten: "T", mau: "do", dieuChinhGia: 0, changIds: [], trangThai: "hoat_dong" }, 4);
    expect(JSON.parse(f.mock.calls[0][1].body).version).toBe(4);
    await dichVuApi.create({ ten: "B", ma: "B", trangThai: "hoat_dong" });
    expect(JSON.parse(f.mock.calls[1][1].body)).not.toHaveProperty("version");
    await tourApi.update("5", { ten: "x" } as never, 0);
    expect(JSON.parse(f.mock.calls[2][1].body).version).toBe(0);
  });

  it("409 version: → V2Error tách field, message không còn tiền tố", async () => {
    stubFetch({ message: "version: Bản ghi vừa được người khác sửa, tải lại để xem bản mới" }, 409);
    const e = await dichVuApi.update("1", { ten: "A", ma: "A", trangThai: "hoat_dong" }, 1).catch((x) => x);
    expect(e).toBeInstanceOf(V2Error);
    expect([e.status, e.field]).toEqual([409, "version"]);
    expect(e.message).toBe("Bản ghi vừa được người khác sửa, tải lại để xem bản mới");
  });
});

describe("tuyChon (AC-84c)", () => {
  beforeEach(() => { localStorage.setItem("demotravel_admin_auth", "Basic eDp5"); });
  afterEach(() => { vi.unstubAllGlobals(); localStorage.clear(); });

  it("một GET duy nhất tới /tour/tuy-chon, trả đủ 7 mảng", async () => {
    const f = stubFetch({ diem: [{ id: "d" }], dichVu: [], loaiXe: [], bangGia: [], tuyen: [], khachSan: [], nhaHang: [] });
    const r = await tourApi.tuyChon();
    expect(f).toHaveBeenCalledTimes(1);
    expect(String(f.mock.calls[0][0])).toMatch(/\/api\/v2\/admin\/tour\/tuy-chon$/);
    expect(Object.keys(r).sort()).toEqual(["bangGia", "dichVu", "diem", "khachSan", "loaiXe", "nhaHang", "tuyen"]);
    expect(r.diem).toHaveLength(1);
  });

  it("thiếu mảng nào coi là rỗng, không sập", () => {
    const r = chuanHoaTuyChon({ diem: [] });
    expect(r.khachSan).toEqual([]);
    expect(chuanHoaTuyChon(null).tuyen).toEqual([]);
  });
});
