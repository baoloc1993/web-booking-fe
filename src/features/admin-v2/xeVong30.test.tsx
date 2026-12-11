import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import type { LoaiXe, Xe, XeNot } from "../../services/adminV2Api";

// Vòng 30 (AC-133, AC-134): hộp thoại có nút ×; màn Xe khớp thiết kế — biển số mở chi tiết, Hãng xe + Số ghế bắt buộc,
// nhóm Giấy đăng kiểm, trang chi tiết có Nốt đang gán.
const du = vi.hoisted(() => {
  const LX: LoaiXe = { version: 1, id: "lx1", ten: "Xe 16 chỗ", soCho: 16, dichVuId: "dv1", dichVuTen: "Đưa đón", dichVuTrangThai: "hoat_dong", trangThai: "hoat_dong" };
  const XE: Xe = {
    version: 3, id: "x1", bienKiemSoat: "51B-12345", hangXe: "Ford", loaiXeId: "lx1", loaiXeTen: "Xe 16 chỗ", soGhe: 16,
    soDangKiem: "DK-1", hanDangKiem: "2027-03-01", giayDangKiemUrl: null, trangThai: "dang_chay",
  };
  const NOT: XeNot = { id: "n1", tuyenId: "t1", tuyenTen: "Tuyến Osaka – Kyoto", mau: "do", ten: "Nốt 1", gioXuatPhat: "07:30", cacThu: ["t2", "t4"], trangThai: "hoat_dong", gheTrong: 16 };
  return { LX, XE, NOT, giay: { url: null as string | null }, nots: { ds: [] as XeNot[], loi: false }, create: vi.fn(async (r: unknown) => ({ ...XE, ...(r as object) })) };
});

vi.mock("../../services/adminV2Api", async (goc) => {
  const m = await goc<typeof import("../../services/adminV2Api")>();
  return {
    ...m,
    loaiXeApi: { ...m.loaiXeApi, list: async () => [du.LX] },
    xeApi: {
      ...m.xeApi,
      list: async () => [du.XE],
      get: async () => ({ ...du.XE, giayDangKiemUrl: du.giay.url }),
      nots: async () => { if (du.nots.loi) throw new Error("404"); return du.nots.ds; },
      create: du.create,
    },
  };
});

import XePage from "./XePage";
import XeDetailPage from "./XeDetailPage";

afterEach(cleanup);
beforeEach(() => { localStorage.setItem("demotravel_admin_auth", "Basic eDp5"); du.create.mockClear(); du.giay.url = null; du.nots.ds = []; du.nots.loi = false; });
afterEach(() => { localStorage.clear(); });

function dung(el: ReactElement, path: string, initial: string) {
  const router = createMemoryRouter([{ path, element: el }], { initialEntries: [initial] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("AC-134 — danh sách Xe", () => {
  it("biển số là liên kết mở chi tiết, số ghế 'N chỗ', không còn cột Hạn đăng kiểm và nút Đổi TT", async () => {
    dung(<XePage />, "/admin-v2/xe", "/admin-v2/xe");
    const link = await screen.findByRole("link", { name: "51B-12345" });
    expect(link).toHaveAttribute("href", "/admin-v2/xe/x1");
    expect(screen.getByText("16 chỗ")).toBeInTheDocument();
    expect(screen.queryByText("Hạn đăng kiểm")).toBeNull();
    expect(screen.queryByRole("button", { name: /Đổi TT|Đổi trạng thái/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Sửa" })).toBeInTheDocument();
  });
});

describe("AC-133/134 — form Thêm xe", () => {
  it("hộp thoại có tiêu đề 'Thêm mới Xe' và nút × đóng; form sạch thì × đóng ngay", async () => {
    dung(<XePage />, "/admin-v2/xe", "/admin-v2/xe");
    await screen.findByText("51B-12345");
    await userEvent.click(screen.getByRole("button", { name: "+ Thêm xe" }));
    const hop = await screen.findByRole("dialog", { name: "Thêm mới Xe" });
    await userEvent.click(within(hop).getByRole("button", { name: "Đóng" }));
    expect(screen.queryByRole("dialog", { name: "Thêm mới Xe" })).toBeNull();
  });

  it("form đã gõ dở thì × hỏi 'Bỏ thay đổi đang nhập?' như nút Huỷ", async () => {
    dung(<XePage />, "/admin-v2/xe", "/admin-v2/xe");
    await screen.findByText("51B-12345");
    await userEvent.click(screen.getByRole("button", { name: "+ Thêm xe" }));
    const hop = await screen.findByRole("dialog", { name: "Thêm mới Xe" });
    await userEvent.type(within(hop).getByLabelText("Biển kiểm soát"), "51A");
    await userEvent.click(within(hop).getByRole("button", { name: "Đóng" }));
    expect(await screen.findByRole("dialog", { name: "Bỏ thay đổi đang nhập?" })).toBeInTheDocument();
  });

  it("thiếu Hãng xe và Số ghế → báo lỗi tại ô, không gọi API", async () => {
    dung(<XePage />, "/admin-v2/xe", "/admin-v2/xe");
    await screen.findByText("51B-12345");
    await userEvent.click(screen.getByRole("button", { name: "+ Thêm xe" }));
    const hop = await screen.findByRole("dialog", { name: "Thêm mới Xe" });
    await userEvent.type(within(hop).getByLabelText("Biển kiểm soát"), "51A-99999");
    await userEvent.click(within(hop).getByRole("button", { name: "Lưu" }));
    expect(await within(hop).findByText("Hãng xe là bắt buộc")).toBeInTheDocument();
    expect(within(hop).getByText("Chọn loại xe")).toBeInTheDocument();
    expect(within(hop).getByText("Số ghế là bắt buộc")).toBeInTheDocument();
    expect(du.create).not.toHaveBeenCalled();
  });

  it("chọn loại xe tự điền số ghế; lưu gửi hãng + số ghế dạng số + giấy đăng kiểm null", async () => {
    dung(<XePage />, "/admin-v2/xe", "/admin-v2/xe");
    await screen.findByText("51B-12345");
    await userEvent.click(screen.getByRole("button", { name: "+ Thêm xe" }));
    const hop = await screen.findByRole("dialog", { name: "Thêm mới Xe" });
    await userEvent.type(within(hop).getByLabelText("Biển kiểm soát"), "51A-99999");
    await userEvent.type(within(hop).getByLabelText("Hãng xe"), "Toyota");
    await userEvent.selectOptions(await within(hop).findByLabelText("Loại xe"), "lx1");
    expect(within(hop).getByLabelText("Số ghế")).toHaveValue("16");
    expect(within(hop).getByText("Giấy đăng kiểm")).toBeInTheDocument();
    await userEvent.click(within(hop).getByRole("button", { name: "Lưu" }));
    await vi.waitFor(() => expect(du.create).toHaveBeenCalledTimes(1));
    expect(du.create.mock.calls[0][0]).toMatchObject({ bienKiemSoat: "51A-99999", hangXe: "Toyota", loaiXeId: "lx1", soGhe: 16, giayDangKiemUrl: null });
  });
});

describe("AC-134 — chi tiết Xe", () => {
  it("chưa có giấy đăng kiểm và chưa gán nốt → khuôn rỗng của hai khối", async () => {
    dung(<XeDetailPage />, "/admin-v2/xe/:id", "/admin-v2/xe/x1");
    expect(await screen.findByText("Thông tin xe")).toBeInTheDocument();
    expect(screen.getByText("Chưa upload đăng kiểm")).toBeInTheDocument();
    expect(screen.getByText("Chưa có nốt nào dùng xe này")).toBeInTheDocument();
    expect(screen.getByText("Nốt đang gán xe này")).toBeInTheDocument();
  });

  it("giấy đăng kiểm là PDF → liên kết xem; nốt hiện tuyến, thứ chạy, giờ, ghế trống", async () => {
    du.giay.url = "/uploads/dk.pdf";
    du.nots.ds = [du.NOT];
    dung(<XeDetailPage />, "/admin-v2/xe/:id", "/admin-v2/xe/x1");
    const pdf = await screen.findByRole("link", { name: /Xem giấy đăng kiểm \(PDF\)/ });
    expect(pdf).toHaveAttribute("href", "/uploads/dk.pdf");
    expect(screen.getByRole("link", { name: "Nốt 1 — Tuyến Osaka – Kyoto" })).toHaveAttribute("href", "/admin-v2/tuyen/t1");
    expect(screen.getByText(/T2, T4 · Khởi hành 07:30/)).toBeInTheDocument();
    expect(screen.getByText("16 ghế trống")).toBeInTheDocument();
  });

  it("API cũ chưa có /not (khối Nốt lỗi) → trang xe VẪN xem được, chỉ khối Nốt báo lỗi", async () => {
    du.nots.loi = true;
    dung(<XeDetailPage />, "/admin-v2/xe/:id", "/admin-v2/xe/x1");
    expect(await screen.findByText("Thông tin xe")).toBeInTheDocument();
    expect(screen.queryByText("Không tìm thấy xe này")).toBeNull();
    expect(screen.getByText(/Không tải được danh sách nốt/)).toBeInTheDocument();
  });
});
