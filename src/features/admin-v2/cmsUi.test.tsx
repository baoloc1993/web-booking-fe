import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Link, RouterProvider } from "react-router-dom";
import { Skeleton, useChanRoi } from "./cmsUi";

afterEach(cleanup);

function Form({ dirty, dangGui }: { dirty: boolean; dangGui?: boolean }) {
  const { hop } = useChanRoi({ dirty, dangGuiRef: { current: !!dangGui }, onBo: () => {} });
  return (
    <div>
      <p>Trang A</p>
      <Link to="/b">Sang B</Link>
      {hop}
    </div>
  );
}

function dung(dirty: boolean, dangGui = false) {
  const router = createMemoryRouter(
    [{ path: "/a", element: <Form dirty={dirty} dangGui={dangGui} /> }, { path: "/b", element: <p>Trang B</p> }],
    { initialEntries: ["/a"] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe("useChanRoi — chặn điều hướng khi form dơ (AC-81a)", () => {
  it("không dơ → bấm link đi thẳng, không hỏi thừa", async () => {
    const r = dung(false);
    await userEvent.click(screen.getByText("Sang B"));
    expect(r.state.location.pathname).toBe("/b");
    expect(screen.queryByText("Bỏ thay đổi đang nhập?")).toBeNull();
  });

  it("dơ → hộp hỏi hiện, Ở lại giữ nguyên trang; Bỏ thay đổi mới đi", async () => {
    const r = dung(true);
    await userEvent.click(screen.getByText("Sang B"));
    expect(await screen.findByRole("dialog", { name: "Bỏ thay đổi đang nhập?" })).toBeInTheDocument();
    expect(r.state.location.pathname).toBe("/a");

    await userEvent.click(screen.getByRole("button", { name: "Ở lại" }));
    expect(screen.queryByRole("dialog", { name: "Bỏ thay đổi đang nhập?" })).toBeNull();
    expect(r.state.location.pathname).toBe("/a");

    await userEvent.click(screen.getByText("Sang B"));
    await userEvent.click(await screen.findByRole("button", { name: "Bỏ thay đổi" }));
    expect(r.state.location.pathname).toBe("/b");
  });

  it("Back của trình duyệt khi dơ cũng bị chặn", async () => {
    const r = createMemoryRouter(
      [{ path: "/a", element: <Form dirty /> }, { path: "/b", element: <p>Trang B</p> }],
      { initialEntries: ["/b", "/a"], initialIndex: 1 },
    );
    render(<RouterProvider router={r} />);
    await r.navigate(-1);
    expect(await screen.findByRole("dialog", { name: "Bỏ thay đổi đang nhập?" })).toBeInTheDocument();
    expect(r.state.location.pathname).toBe("/a");
  });

  it("đang gửi → chặn hẳn, không hiện hộp hỏi", async () => {
    const r = dung(true, true);
    await userEvent.click(screen.getByText("Sang B"));
    expect(r.state.location.pathname).toBe("/a");
    expect(screen.queryByRole("dialog", { name: "Bỏ thay đổi đang nhập?" })).toBeNull();
  });
});

describe("Skeleton (AC-83a)", () => {
  it("có chữ Đang tải… trong vùng role=status", () => {
    render(<Skeleton />);
    expect(screen.getByRole("status")).toHaveTextContent("Đang tải…");
  });
});
