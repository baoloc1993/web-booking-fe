import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import type { Slide, SlideReq } from "../../services/adminV2Api";

// AC-127/AC-128 (vòng 28): danh sách Slide banner (tìm 2 trường, ↑↓, Xoá chữ đỏ + xác nhận) và form trang riêng
// (chỉ 3 trường bắt buộc, giá là số, 409 version, đang lọc thì ↑↓ khoá).
const du = vi.hoisted(() => {
  const mk = (id: string, thuTu: number, o: Partial<Slide> = {}): Slide => ({
    version: 3, id, thuTu, anhUrl: "/uploads/a.jpg", tenAnh: `anh-${id}.jpg`, ten: `Tiêu đề ${id}`, moTa: null, lichKhoiHanh: null,
    giaCapDoi: 18990000, giaTreEm: null, giaTreDuoi2: 0, giaCaNhan: null, ghiChu: null, trangThai: "hoat_dong", nguoiDang: "admin", ...o,
  });
  return {
    mk,
    ds: [mk("a", 1), mk("b", 2, { trangThai: "an" }), mk("c", 3)] as Slide[],
    move: vi.fn(async () => [mk("b", 1, { trangThai: "an" }), mk("a", 2), mk("c", 3)] as Slide[]),
    remove: vi.fn(async () => undefined),
    create: vi.fn(async (r: SlideReq) => ({ ...r, id: "moi", version: 0, thuTu: 4, nguoiDang: "admin" }) as unknown as Slide),
    update: vi.fn<(id: string, req: SlideReq, version: number) => void>(),
  };
});

vi.mock("../../services/adminV2Api", async (goc) => {
  const m = await goc<typeof import("../../services/adminV2Api")>();
  return {
    ...m,
    slideApi: {
      ...m.slideApi,
      list: async () => du.ds,
      get: async (id: string) => du.ds.find((s) => s.id === id)!,
      move: du.move, remove: du.remove, create: du.create,
      update: async (id: string, req: SlideReq, version: number) => {
        du.update(id, req, version);
        throw new m.V2Error(409, "version: Bản ghi vừa được người khác sửa, tải lại để xem bản mới");
      },
    },
  };
});

import SlideFormPage from "./SlideForm";
import SlidePage from "./SlidePage";

afterEach(cleanup);
beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); // jsdom không có scrollIntoView (cuonToiLoi gọi khi form báo lỗi)
  localStorage.setItem("demotravel_admin_auth", "Basic eDp5"); du.move.mockClear(); du.remove.mockClear(); du.create.mockClear(); du.update.mockClear(); });
afterEach(() => { localStorage.clear(); });

function dung(el: ReactElement, path: string, initial: string) {
  const router = createMemoryRouter([{ path, element: el }, { path: "/admin-v2/slide-banner", element: <div>danh sách</div> }], { initialEntries: [initial] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("AC-127 — danh sách Slide banner", () => {
  it("phụ đề đếm slide + đang hoạt động; vị trí là thứ hạng; ↑ dòng đầu và ↓ dòng cuối bị khoá", async () => {
    dung(<SlidePage />, "/admin-v2/slide-banner", "/admin-v2/slide-banner");
    await screen.findByText("anh-a.jpg");
    expect(screen.getByText("3 slide · 2 đang hoạt động")).toBeInTheDocument();
    const dong = screen.getAllByRole("row").slice(1);
    expect(within(dong[0]).getByRole("button", { name: /lên trên/ })).toBeDisabled();
    expect(within(dong[2]).getByRole("button", { name: /xuống dưới/ })).toBeDisabled();
    expect(within(dong[1]).getByRole("button", { name: /lên trên/ })).toBeEnabled();
  });

  it("↓ gọi API đổi vị trí; nút Xoá có lớp nguy hiểm (chữ đỏ)", async () => {
    dung(<SlidePage />, "/admin-v2/slide-banner", "/admin-v2/slide-banner");
    await screen.findByText("anh-a.jpg");
    const dong = screen.getAllByRole("row").slice(1);
    await userEvent.click(within(dong[0]).getByRole("button", { name: /xuống dưới/ }));
    expect(du.move).toHaveBeenCalledWith("a", "xuong");
    // bảng KHÔNG biến mất sau khi đổi vị trí; thứ tự mới là thứ tự server trả về
    await screen.findByText("anh-b.jpg");
    expect(screen.getAllByRole("row").slice(1).map((r) => within(r).getAllByRole("cell")[0].textContent)).toEqual(["1", "2", "3"]);
    expect(within(screen.getAllByRole("row")[1]).getByText("anh-b.jpg")).toBeInTheDocument();
    expect(within(dong[0]).getByRole("button", { name: "Xoá" })).toHaveClass("admin-btn-danger");
  });

  it("tìm theo tên ảnh HOẶC tiêu đề; đang lọc thì ↑↓ khoá; không khớp có khuôn riêng", async () => {
    dung(<SlidePage />, "/admin-v2/slide-banner", "/admin-v2/slide-banner");
    await screen.findByText("anh-a.jpg");
    await userEvent.type(screen.getByRole("searchbox", { name: "Tìm slide" }), "Tiêu đề b");
    const dong = screen.getAllByRole("row").slice(1);
    expect(dong).toHaveLength(1);
    expect(within(dong[0]).getByRole("button", { name: /lên trên/ })).toBeDisabled();
    expect(within(dong[0]).getByRole("button", { name: /xuống dưới/ })).toBeDisabled();
    await userEvent.clear(screen.getByRole("searchbox", { name: "Tìm slide" }));
    await userEvent.type(screen.getByRole("searchbox", { name: "Tìm slide" }), "không có đâu");
    expect(screen.getByText(/Không có slide nào khớp/)).toBeInTheDocument();
  });

  it("Xoá hỏi đúng câu rồi gọi API", async () => {
    dung(<SlidePage />, "/admin-v2/slide-banner", "/admin-v2/slide-banner");
    await screen.findByText("anh-a.jpg");
    await userEvent.click(within(screen.getAllByRole("row")[1]).getByRole("button", { name: "Xoá" }));
    expect(await screen.findByText(/Bạn có chắc muốn xoá slide banner này\?/)).toBeInTheDocument();
    const hop = screen.getByRole("dialog");
    await userEvent.click(within(hop).getByRole("button", { name: "Xoá" }));
    expect(du.remove).toHaveBeenCalledWith("a");
  });
});

describe("AC-128 — form Thêm / Chỉnh sửa", () => {
  it("lưu rỗng báo đúng 3 ô bắt buộc, không gọi API", async () => {
    dung(<SlideFormPage />, "/admin-v2/slide-banner/moi", "/admin-v2/slide-banner/moi");
    await userEvent.click((await screen.findAllByRole("button", { name: "Lưu slide" }))[0]);
    const loi = screen.getAllByRole("alert").map((e) => e.textContent);
    expect(loi).toEqual(expect.arrayContaining(["Bắt buộc chọn ảnh nền", "Bắt buộc nhập tên ảnh", "Bắt buộc nhập tiêu đề"]));
    expect(du.create).not.toHaveBeenCalled();
  });

  it("giá chữ báo lỗi đúng ô; mô tả/lịch/giá để trống vẫn lưu được và gửi null", async () => {
    dung(<SlideFormPage />, "/admin-v2/slide-banner/moi", "/admin-v2/slide-banner/moi");
    await screen.findByLabelText("Tên ảnh *");
    await userEvent.click(screen.getByRole("button", { name: "hoặc dán đường dẫn ảnh" }));
    await userEvent.type(screen.getByRole("textbox", { name: /Đường dẫn ảnh nền/ }), "/uploads/x.png{Enter}");
    await userEvent.type(screen.getByLabelText("Tên ảnh *"), "x.png");
    await userEvent.type(screen.getByLabelText("Tiêu đề *"), "Chỉ ba trường");
    await userEvent.type(screen.getByLabelText("Giá người lớn (hiện trên banner)"), "18.990.000đ");
    await userEvent.click(screen.getAllByRole("button", { name: "Lưu slide" })[0]);
    expect(await screen.findByText("Chỉ nhập số đồng, không gõ chữ hay ký hiệu (ví dụ 18990000)")).toBeInTheDocument();
    expect(du.create).not.toHaveBeenCalled();

    await userEvent.clear(screen.getByLabelText("Giá người lớn (hiện trên banner)"));
    await userEvent.click(screen.getAllByRole("button", { name: "Lưu slide" })[0]);
    expect(du.create).toHaveBeenCalledTimes(1);
    expect(du.create.mock.calls[0][0]).toMatchObject({
      anhUrl: "/uploads/x.png", tenAnh: "x.png", ten: "Chỉ ba trường", moTa: null, lichKhoiHanh: null,
      giaCapDoi: null, giaTreEm: null, giaTreDuoi2: null, giaCaNhan: null, ghiChu: null, trangThai: "hoat_dong",
    });
  });

  it("sửa slide: nạp sẵn dữ liệu (giá là số), lưu lệch phiên bản → hộp 409 giữ nguyên chữ đã gõ", async () => {
    dung(<SlideFormPage />, "/admin-v2/slide-banner/:id/sua", "/admin-v2/slide-banner/a/sua");
    const ten = await screen.findByLabelText("Tiêu đề *");
    expect(ten).toHaveValue("Tiêu đề a");
    expect(screen.getByLabelText("Giá người lớn (hiện trên banner)")).toHaveValue("18990000");
    await userEvent.type(ten, " đổi");
    await userEvent.click(screen.getAllByRole("button", { name: "Lưu slide" })[0]);
    expect(du.update).toHaveBeenCalledWith("a", expect.objectContaining({ ten: "Tiêu đề a đổi" }), 3);
    expect(await screen.findByText(/vừa được người khác sửa/)).toBeInTheDocument();
    expect(screen.getByLabelText("Tiêu đề *")).toHaveValue("Tiêu đề a đổi");
  });
});
