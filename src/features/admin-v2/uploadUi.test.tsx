import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import OUpload from "./uploadUi";

// Vòng 22 (AC-101) — ô upload viền đứt dùng chung. Không mock uploadAnh: kiểm lỗi cỡ/loại chạy qua
// phần kiểm thật của services/adminV2Api.uploadAnh (hoàn toàn phía trình duyệt, không cần mạng);
// chỉ mock `fetch` cho những lần thật sự "lên máy chủ" (ảnh hợp lệ).
function stubUploadFetch() {
  const f = vi.fn().mockImplementation(async (_url: string, init?: RequestInit) => {
    const fd = init?.body as FormData;
    const file = fd.get("file") as File;
    return { ok: true, status: 200, json: () => Promise.resolve({ url: `/uploads/${file.name}` }) };
  });
  vi.stubGlobal("fetch", f);
  return f;
}

function anhNho(ten = "a.png") {
  return new File(["x"], ten, { type: "image/png" });
}
function anhQuaCo(ten = "big.png") {
  // Đúng loại (PNG) nhưng vượt 10MB — ArrayBuffer chỉ cấp phát bộ nhớ, không tốn thời gian tạo chuỗi.
  return new File([new ArrayBuffer(10 * 1024 * 1024 + 1)], ten, { type: "image/png" });
}
function fileSaiLoai(ten = "doc.txt") {
  return new File(["x"], ten, { type: "text/plain" });
}

// Host giữ `urls` như một form thật — hợp đồng uploadUi.tsx đòi hỏi: OUpload tự gọi `onDoi(urls)` mỗi lần
// đổi (kéo-thả/✕ không phát `change`), form phải cập nhật lại state để ảnh mới/còn lại hiện đúng.
function Host({ onDoiSpy, onDangTaiSpy, nhieu = true, initial = [] as string[] }: {
  onDoiSpy: (u: string[]) => void; onDangTaiSpy: (d: 1 | -1) => void; nhieu?: boolean; initial?: string[];
}) {
  const [urls, setUrls] = useState<string[]>(initial);
  return (
    <MemoryRouter>
      <OUpload
        id="anh" nhan="Hình ảnh" chu="Upload ảnh" nhieu={nhieu}
        urls={urls}
        onDoi={(u) => { onDoiSpy(u); setUrls(u); }}
        onDangTai={onDangTaiSpy}
      />
    </MemoryRouter>
  );
}

function dung(props: Partial<Parameters<typeof Host>[0]> = {}) {
  const onDoiSpy = vi.fn();
  const onDangTaiSpy = vi.fn();
  render(<Host onDoiSpy={onDoiSpy} onDangTaiSpy={onDangTaiSpy} {...props} />);
  return { onDoiSpy, onDangTaiSpy };
}

beforeEach(() => { localStorage.setItem("demotravel_admin_auth", "Basic eDp5"); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });

describe("OUpload — kéo-thả", () => {
  it("kéo-thả một ảnh hợp lệ gọi đúng onDoi với url trả về, và báo onDangTai(+1) rồi (-1)", async () => {
    stubUploadFetch();
    const { onDoiSpy, onDangTaiSpy } = dung({ initial: [] });
    const hop = document.querySelector(".cms-upload-box");
    expect(hop).toBeTruthy();

    fireEvent.drop(hop!, { dataTransfer: { files: [anhNho("keo-tha.png")] } });

    await waitFor(() => expect(onDoiSpy).toHaveBeenCalledWith(["/uploads/keo-tha.png"]));
    expect(onDangTaiSpy).toHaveBeenNthCalledWith(1, 1);
    expect(onDangTaiSpy).toHaveBeenNthCalledWith(2, -1);
  });
});

describe("OUpload — lỗi cỡ/loại hiện đúng câu tiếng Việt", () => {
  it("ảnh vượt 10MB → câu lỗi 'File quá lớn (tối đa 10MB)'", async () => {
    const { onDoiSpy } = dung();
    const input = screen.getByLabelText("Hình ảnh");
    await userEvent.upload(input, anhQuaCo());
    expect(await screen.findByRole("alert")).toHaveTextContent("File quá lớn (tối đa 10MB)");
    expect(onDoiSpy).not.toHaveBeenCalled();
  });

  it("sai định dạng (không phải ảnh) → câu lỗi 'Chỉ nhận ảnh JPEG, PNG, WebP hoặc GIF'", async () => {
    // Kéo-thả (không lọc theo `accept` như hộp chọn file của trình duyệt) — phải tự kiểm loại tệp phía JS.
    const { onDoiSpy } = dung();
    const hop = document.querySelector(".cms-upload-box");
    fireEvent.drop(hop!, { dataTransfer: { files: [fileSaiLoai()] } });
    expect(await screen.findByRole("alert")).toHaveTextContent("Chỉ nhận ảnh JPEG, PNG, WebP hoặc GIF");
    expect(onDoiSpy).not.toHaveBeenCalled();
  });
});

describe("OUpload — nhiều ảnh cùng lúc", () => {
  it("một ảnh lỗi không chặn các ảnh hợp lệ còn lại", async () => {
    stubUploadFetch();
    const { onDoiSpy } = dung({ nhieu: true, initial: [] });
    const input = screen.getByLabelText("Hình ảnh");

    await userEvent.upload(input, [anhNho("tot.png"), anhQuaCo("hong.png")]);

    // Ảnh hợp lệ vẫn được thêm vào — lỗi của ảnh kia không chặn nó.
    await waitFor(() => expect(onDoiSpy).toHaveBeenCalledWith(["/uploads/tot.png"]));
    // Chọn nhiều ảnh → câu lỗi có tiền tố tên file để phân biệt ảnh nào hỏng.
    expect(await screen.findByText("hong.png: File quá lớn (tối đa 10MB)")).toBeInTheDocument();
  });
});

describe("OUpload — xoá ảnh trong gallery", () => {
  it("bấm ✕ ở một ảnh gọi đúng onDoi với mảng đã bỏ đúng phần tử đó", async () => {
    const { onDoiSpy } = dung({ nhieu: true, initial: ["/uploads/a.png", "/uploads/b.png", "/uploads/c.png"] });

    await userEvent.click(screen.getByRole("button", { name: "Bỏ ảnh 2" }));

    expect(onDoiSpy).toHaveBeenCalledWith(["/uploads/a.png", "/uploads/c.png"]);
  });
});
