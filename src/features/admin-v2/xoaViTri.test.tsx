import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import type { DichVu, Diem } from "../../services/adminV2Api";

// AC-98 (vòng 22): nút Xoá bị bỏ khỏi danh sách. Mục CÓ trang chi tiết (Điểm…) → Xoá chuyển vào trang chi tiết.
// Mục KHÔNG có trang chi tiết (Dịch vụ…) → Xoá chuyển vào chân form Sửa, tách khỏi Huỷ/Lưu. Hai mục này đại diện
// cho hai nhánh của quy tắc; các mục còn lại dựng cùng khuôn (DiemDetailPage / DichVuPage).
const du = vi.hoisted(() => {
  const DIEM: Diem = {
    version: 1, id: "d1", ma: "OSK-001", ten: "Sân bay Kansai", loaiDiem: "don_tra",
    quocGia: "Nhật Bản", thanhPho: "Osaka", diaChi: null, viDo: null, kinhDo: null, moTa: null,
    anhBiaUrl: null, giaTu: null, giaDen: null, trangThai: "hoat_dong", anh: [],
  };
  const DV: DichVu = { version: 1, id: "v1", ma: "DUA_DON", ten: "Đưa đón sân bay", trangThai: "hoat_dong" };
  return { DIEM, DV };
});

vi.mock("../../services/adminV2Api", async (goc) => {
  const m = await goc<typeof import("../../services/adminV2Api")>();
  return {
    ...m,
    diemApi: { ...m.diemApi, list: async () => [du.DIEM], get: async () => du.DIEM },
    dichVuApi: { ...m.dichVuApi, list: async () => [du.DV] },
  };
});

import DichVuPage from "./DichVuPage";
import DiemDetailPage from "./DiemDetailPage";
import DiemPage from "./DiemPage";

afterEach(cleanup);
beforeEach(() => { localStorage.setItem("demotravel_admin_auth", "Basic eDp5"); });
afterEach(() => { localStorage.clear(); });

function dungTaiRoute(el: ReactElement, path: string, initial: string) {
  const router = createMemoryRouter([{ path, element: el }], { initialEntries: [initial] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("AC-98 — Điểm (có trang chi tiết)", () => {
  it("danh sách Điểm không còn nút Xoá trên dòng, chỉ Sửa · Đổi TT", async () => {
    dungTaiRoute(<DiemPage />, "/admin-v2/diem", "/admin-v2/diem");
    await screen.findByText(du.DIEM.ma);
    expect(screen.queryByRole("button", { name: "Xoá" })).toBeNull();
    expect(screen.getByRole("button", { name: "✏️ Sửa" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "🔄 Đổi TT" })).toBeInTheDocument();
  });

  it("trang chi tiết Điểm có nút Xoá ở đầu trang; mở form Sửa thì hộp thoại KHÔNG có nút Xoá", async () => {
    dungTaiRoute(<DiemDetailPage />, "/admin-v2/diem/:id", "/admin-v2/diem/d1");
    await screen.findByText(du.DIEM.ma);
    expect(screen.getByRole("button", { name: "Xoá" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "✏️ Sửa" }));
    const hop = await screen.findByRole("dialog", { name: "Sửa Điểm" });
    expect(within(hop).queryByRole("button", { name: "Xoá" })).toBeNull();
  });
});

describe("AC-98 — Dịch vụ (không có trang chi tiết)", () => {
  it("danh sách Dịch vụ không có nút Xoá trên dòng, chỉ Sửa · Đổi TT", async () => {
    dungTaiRoute(<DichVuPage />, "/admin-v2/dich-vu", "/admin-v2/dich-vu");
    await screen.findByText(du.DV.ten);
    expect(screen.queryByRole("button", { name: "Xoá" })).toBeNull();
    expect(screen.getByRole("button", { name: "Sửa" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Đổi TT" })).toBeInTheDocument();
  });

  it("mở form Sửa Dịch vụ thì nút Xoá nằm ở chân form, tách khỏi Huỷ/Lưu", async () => {
    dungTaiRoute(<DichVuPage />, "/admin-v2/dich-vu", "/admin-v2/dich-vu");
    await screen.findByText(du.DV.ten);
    await userEvent.click(screen.getByRole("button", { name: "Sửa" }));
    const hop = await screen.findByRole("dialog", { name: "Sửa Dịch vụ" });
    const xoa = within(hop).getByRole("button", { name: "Xoá" });
    expect(xoa.className).toContain("cms-xoa-trai");
    expect(within(hop).getByRole("button", { name: "Huỷ" })).toBeInTheDocument();
    expect(within(hop).getByRole("button", { name: "Lưu" })).toBeInTheDocument();
  });

  it("mở form Thêm mới Dịch vụ thì KHÔNG có nút Xoá (chưa có bản ghi để xoá)", async () => {
    dungTaiRoute(<DichVuPage />, "/admin-v2/dich-vu", "/admin-v2/dich-vu");
    await screen.findByText(du.DV.ten);
    await userEvent.click(screen.getByRole("button", { name: "+ Thêm mới dịch vụ" }));
    const hop = await screen.findByRole("dialog", { name: "Thêm mới Dịch vụ" });
    expect(within(hop).queryByRole("button", { name: "Xoá" })).toBeNull();
  });
});
