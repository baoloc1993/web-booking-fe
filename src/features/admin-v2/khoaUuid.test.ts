import { afterEach, describe, expect, it, vi } from "vitest";
import { taoKhoaUuid } from "./khoaUuid";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const that = globalThis.crypto; // bản thật, lấy trước khi bị thay

afterEach(() => vi.unstubAllGlobals());

describe("taoKhoaUuid (AC-132)", () => {
  it("không có crypto.randomUUID (trang HTTP) vẫn ra UUID v4 và mỗi lần một khoá khác", () => {
    vi.stubGlobal("crypto", { getRandomValues: (a: Uint8Array<ArrayBuffer>) => that.getRandomValues(a) });
    const ks = Array.from({ length: 50 }, taoKhoaUuid);
    ks.forEach((k) => expect(k).toMatch(UUID_V4));
    expect(new Set(ks).size).toBe(50);
  });

  it("không có cả crypto thì vẫn ra UUID v4 (không ném lỗi, form vẫn mở được)", () => {
    vi.stubGlobal("crypto", undefined);
    expect(taoKhoaUuid()).toMatch(UUID_V4);
  });

  it("có randomUUID thì dùng nó", () => {
    vi.stubGlobal("crypto", { randomUUID: () => "11111111-2222-4333-8444-555555555555" });
    expect(taoKhoaUuid()).toBe("11111111-2222-4333-8444-555555555555");
  });
});
