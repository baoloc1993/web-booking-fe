import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";

// Vòng 22 (AC-101): ô upload của wizard Tour — đếm ảnh đang tải CHUNG để khoá Lưu, và onDoi làm form dơ (kéo-thả/✕ không phát `change`).
const hoan = vi.hoisted(() => ({ giai: null as null | ((url: string) => void) }));
vi.mock("../../services/adminV2Api", async (goc) => {
  const m = await goc<typeof import("../../services/adminV2Api")>();
  return {
    ...m,
    tourApi: { ...m.tourApi, tuyChon: async () => ({ diem: [], tuyen: [], dichVu: [], loaiXe: [], bangGia: [], khachSan: [], nhaHang: [] }) },
    uploadAnh: () => new Promise<string>((r) => { hoan.giai = r; }),
  };
});

import TourWizard from "./TourWizard";

afterEach(cleanup);
Element.prototype.scrollIntoView = () => {}; // jsdom không có

async function moWizard() {
  const router = createMemoryRouter([{ path: "/admin-v2/tour/moi", element: <TourWizard /> }, { path: "/admin-v2/tour", element: <p>Danh sách</p> }], { initialEntries: ["/admin-v2/tour/moi"] });
  render(<RouterProvider router={router} />);
  await screen.findByLabelText(/Tên tour/);
  return router;
}

const anh = () => new File(["x"], "a.png", { type: "image/png" });

describe("TourWizard — upload ảnh", () => {
  it("đang tải ảnh → khoá nút Lưu; tải xong → mở lại, hiện xem trước và form dơ (Huỷ hỏi lại)", async () => {
    await moWizard();
    expect(screen.getByRole("button", { name: "💾 Lưu Tour" })).toBeEnabled();

    await userEvent.upload(screen.getByLabelText("Ảnh bìa / Poster (470×250)"), anh());
    expect(await screen.findByRole("button", { name: "Đang tải ảnh…" })).toBeDisabled();

    await act(async () => { hoan.giai?.("/uploads/x.png"); });
    expect(await screen.findByRole("button", { name: "💾 Lưu Tour" })).toBeEnabled();
    expect(screen.getByRole("img", { name: "Ảnh bìa / Poster (470×250)" })).toHaveAttribute("src", "/uploads/x.png");

    await userEvent.click(screen.getByRole("button", { name: "Huỷ" }));
    expect(await screen.findByRole("dialog", { name: "Bỏ thay đổi đang nhập?" })).toBeInTheDocument();
  });

  it("vẫn dán được đường dẫn ảnh link ngoài (tour cũ)", async () => {
    await moWizard();
    await userEvent.click(screen.getAllByRole("button", { name: "hoặc dán đường dẫn ảnh" })[0]);
    await userEvent.type(screen.getByLabelText(/Đường dẫn ảnh hành trình/i), "https://cdn.example.com/a.jpg{Enter}");
    expect(screen.getByRole("img", { name: /Ảnh hành trình/ })).toHaveAttribute("src", "https://cdn.example.com/a.jpg");
  });
});
