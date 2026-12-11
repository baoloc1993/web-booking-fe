import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useBlocker, useLocation, useNavigate } from "react-router-dom";
import { V2AuthError, V2Error } from "../../services/adminV2Api";
import { Icon } from "./icons";
import {
  catTrang, CHIP_THANH_CONG, CHIP_TU_TAT_MS, docNgay, isoSangNgayVN, MSG_DA_XOA, MSG_PHIEN_BAN, phanLoaiLoiGhi, quyetDinhDieuHuong, type Trang,
} from "./cmsLogic";

// Khối giao diện dùng chung của CMS v2 (vòng 14, DESIGN-SYSTEM.md C33..C38). Viết riêng cho v2.

const TT_NHAN: Record<string, { nhan: string; lop: string }> = {
  hoat_dong: { nhan: "Hoạt động", lop: "on" },
  dang_chay: { nhan: "Đang chạy", lop: "on" },
  bao_tri: { nhan: "Bảo trì", lop: "warn" },
  an: { nhan: "Ngừng", lop: "off" }, // vòng 28: trạng thái của slide banner (dữ liệu chung với v1: "an")
  ngung: { nhan: "Ngừng", lop: "off" }, // vòng 22: chip "Ngừng" xám như thiết kế (không còn hổ phách)
  nhap: { nhan: "Nháp", lop: "" },
  da_xuat_ban: { nhan: "Đã xuất bản", lop: "on" },
  ngung_ban: { nhan: "Ngừng bán", lop: "off" },
};

export function trangThaiNhan(v: string): string {
  return TT_NHAN[v]?.nhan ?? v;
}

export function StatusChip({ value }: { value: string }) {
  const t = TT_NHAN[value] ?? { nhan: value, lop: "" };
  return <span className={`cms-badge ${t.lop}`}>{t.nhan}</span>;
}

// C53 — chip loại có màu (vòng 22, AC-97): cặp nền/chữ theo token `--otm-color-chip-*`; giá trị lạ → xám trung tính.
export type SacChip = "sky" | "violet" | "purple" | "orange" | "amber" | "teal" | "blue" | "gray" | "danger" | "success" | "neutral";
export function TypeChip({ sac = "neutral", children }: { sac?: SacChip; children: React.ReactNode }) {
  return <span className={`cms-tchip tone-${sac}`}>{children}</span>;
}

// Nhãn mục cho breadcrumb "Open Tour / Quản lý <Mục>" — suy từ đường dẫn danh sách.
const MUC_NHAN: Record<string, string> = {
  "dich-vu": "Dịch vụ", "loai-xe": "Loại xe", diem: "Điểm", chang: "Chặng", tuyen: "Tuyến & Nốt", "bang-gia": "Bảng giá",
  xe: "Xe", tour: "Tour", "khach-san": "Khách sạn", "nha-hang": "Nhà hàng", "khuyen-mai": "Khuyến mại",
  booking: "Booking", "dai-ly": "Đại lý", "cau-hinh-dai-ly": "Cấu hình Đại lý", "slide-banner": "Slide banner",
};

// C33 — thanh trên (vòng 22, AC-96): breadcrumb "Open Tour / Quản lý <Mục>" + icon tìm kiếm (đưa con trỏ vào ô tìm của màn;
// màn không có ô tìm thì CSS ẩn đi) + icon chuông (không bấm được — hệ không có thông báo).
export function Topbar({ muc }: { muc?: string }) {
  return (
    <div className="cms-topbar">
      <nav className="cms-crumb" aria-label="Đường dẫn">
        {muc ? <>Open Tour / <strong>{muc.startsWith("Cấu hình") ? muc : `Quản lý ${muc}`}</strong></> : "Open Tour"}
      </nav>
      <div className="cms-topbar-icons">
        <button
          type="button" className="cms-topbar-search" aria-label="Tìm kiếm"
          onClick={() => document.querySelector<HTMLInputElement>(".cms-body input[type='search']")?.focus()}
        ><Icon ten="tim" /></button>
        <span className="cms-topbar-bell" role="img" aria-label="Thông báo" title="Chưa có thông báo"><Icon ten="chuong" /></span>
      </div>
    </div>
  );
}

// C33 — breadcrumb. Danh sách: `Open Tour Manager > Danh mục > <mục>`; chi tiết: `← Danh sách / <tên>`.
// `nhom` giữ trong chữ ký cho các trang cũ; thanh trên mới không còn hiện nhóm.
export function CrumbList({ muc }: { nhom?: string; muc: string }) {
  return <Topbar muc={muc} />;
}

// Trang chi tiết / wizard: thanh trên + dòng "← Danh sách / <tên>" ngay trên tiêu đề (đúng thiết kế).
export function CrumbDetail({ backTo, ten, muc, phai }: { backTo: string; ten: string; muc?: string; phai?: React.ReactNode }) {
  const m = muc ?? MUC_NHAN[backTo.replace("/admin-v2/", "").split("/")[0]] ?? "";
  return (
    <>
      <Topbar muc={m} />
      <div className="cms-backline">
        <nav aria-label="Đường quay lại">
          <Link to={backTo}>← Danh sách</Link> / <strong title={ten}>{ten}</strong>
        </nav>
        {phai && <div className="cms-backline-phai">{phai}</div>}
      </div>
    </>
  );
}

// C34 — đầu trang danh sách.
export function PageHead({ title, sub, action, chip }: { title: string; sub?: string; action?: React.ReactNode; chip?: React.ReactNode }) {
  return (
    <div className="cms-head">
      <div>
        <div className="cms-title-row">
          <h1 className="cms-title">{title}</h1>
          {chip}
        </div>
        {sub && <p className="cms-sub">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

// C38 — khuôn rỗng / lỗi / không khớp lọc, luôn có nút hành động ngay trong khuôn.
export function EmptyBox({ text, actionLabel, onAction, loi }: { text: string; actionLabel?: string; onAction?: () => void; loi?: boolean }) {
  return (
    <div className={`cms-empty${loi ? " is-error" : ""}`} role={loi ? "alert" : "status"}>
      <p>{text}</p>
      {actionLabel && onAction && (
        <button type="button" className="admin-btn-primary" onClick={onAction}>{actionLabel}</button>
      )}
    </div>
  );
}

// Vòng 22 (dogfood pha I, vai edge): route lạ trước đây mất hẳn thanh trên (không Topbar) — khác khuôn
// mọi trang khác (kể cả "không tìm thấy BẢN GHI" trong một mục biết trước, vốn có CrumbList/CrumbDetail).
export function NotFoundBox() {
  return (
    <>
      <Topbar />
      <div className="cms-empty" role="status">
        <p>Không tìm thấy trang này</p>
        <Link to="/admin-v2/dich-vu" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>Về trang Dịch vụ</Link>
      </div>
    </>
  );
}

// Khuôn đang tải (§5): chữ "Đang tải…" đọc được bằng trình đọc màn hình + 3 thanh chuyển động nhẹ (tắt khi prefers-reduced-motion)
export function Skeleton() {
  return (
    <div role="status" aria-busy="true">
      <p className="cms-loading-text">Đang tải…</p>
      <div className="cms-skeleton" aria-hidden="true" /><div className="cms-skeleton" aria-hidden="true" /><div className="cms-skeleton" aria-hidden="true" />
    </div>
  );
}

const modalStack: object[] = [];

// C37 — modal form. Bấm ×, ra ngoài hoặc Esc đóng; khoá đóng khi đang lưu để không mất request.
// `rong`: bề rộng theo bản thiết kế (384 Dịch vụ/Loại xe · 512 Xe · 672 mặc định · 896 Khách sạn/Đại lý).
export function Modal({ title, onClose, busy, nho, rong, children }: {
  title: string; onClose: () => void; busy?: boolean; nho?: boolean; rong?: 384 | 512 | 896; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // onClose đổi theo từng render (form dirty → hỏi lại): phím Esc phải luôn gọi bản MỚI NHẤT, không phải bản lúc mở
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    // Chồng hộp thoại (form Sửa + hộp xác nhận xoá đặt lên trên): Esc chỉ đóng hộp trên cùng
    const tok = {};
    modalStack.push(tok);
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy && modalStack[modalStack.length - 1] === tok) onCloseRef.current();
    }
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); modalStack.splice(modalStack.indexOf(tok), 1); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy]);
  // Vòng 30 (dogfood edge): tiêu điểm vào ô nhập ĐẦU TIÊN của thân hộp (không vào nút ×); ô chọn còn đang tải (disabled) hoặc form dựng chậm
  // thì thử lại một nhịp; đóng hộp thì trả tiêu điểm về nút đã mở nó.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const lay = () => {
      const goc = ref.current;
      if (!goc || goc.contains(document.activeElement)) return;
      (goc.querySelector<HTMLElement>(".cms-modal-body input:not([disabled]), .cms-modal-body select:not([disabled]), .cms-modal-body textarea:not([disabled])")
        ?? goc.querySelector<HTMLElement>(".cms-modal-body button:not([disabled])"))?.focus();
    };
    lay();
    const t = setTimeout(lay, 150);
    return () => { clearTimeout(t); // trả tiêu điểm về chỗ đã mở hộp; hộp xác nhận chồng lên form thì trả về phần tử trong form (không rơi về BODY)
      const con = document.querySelector(".cms-modal");
      if (opener && document.contains(opener) && (!con || con.contains(opener))) opener.focus();
    };
  }, []);
  return (
    <div className="cms-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className={`cms-modal${nho ? " cms-modal-nho" : ""}${rong ? ` cms-modal-w${rong}` : ""}`} role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        {/* Vòng 30 (AC-133, B1): đầu hộp thoại có nút × như bản thiết kế — cùng đường đóng với Huỷ/Esc/bấm nền (form dơ thì hỏi bỏ) */}
        <div className="cms-modal-head">
          <h3>{title}</h3>
          <button type="button" className="cms-modal-x" aria-label="Đóng" onClick={onClose} disabled={busy}>×</button>
        </div>
        <div className="cms-modal-body"><fieldset disabled={busy} className="cms-fieldset">{children}</fieldset></div>
      </div>
    </div>
  );
}

// `batBuoc`: dấu * đỏ vẽ bằng CSS (::after) để chữ nhãn giữ nguyên cho getByLabelText / trình đọc màn hình.
// `rong`: chiếm cả hai cột của lưới form (`.cms-form-grid`).
export function Field({ label, htmlFor, error, hint, batBuoc, rong, children }: {
  label: string; htmlFor: string; error?: string | null; hint?: string; batBuoc?: boolean; rong?: boolean; children: React.ReactNode;
}) {
  return (
    <div className={`admin-field${error ? " has-error" : ""}${batBuoc ? " is-required" : ""}${rong ? " cms-span2" : ""}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && !error && <span className="cms-hint">{hint}</span>}
      {error && <span className="err-msg" role="alert">{error}</span>}
    </div>
  );
}

// Form dài: lỗi ở ô nằm dưới màn hình thì bấm Lưu như không có gì xảy ra (dogfood vòng 18, vai newbie) — cuộn tới ô lỗi đầu tiên
export function cuonToiLoi() {
  setTimeout(() => {
    document.querySelector<HTMLElement>(".cms-modal .err-msg, .cms-modal .admin-error-banner, #slide-form .err-msg, #slide-form .admin-error-banner")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, 0);
}

// `onXoa` (AC-98): mục không có trang chi tiết (Dịch vụ · Loại xe · Xe · Khuyến mại) đặt nút Xoá ở chân form Sửa,
// bên trái, tách khỏi Huỷ/Lưu. Chỉ truyền khi đang Sửa.
export function ModalActions({ onCancel, busy, submitLabel = "Lưu", onXoa }: { onCancel: () => void; busy: boolean; submitLabel?: string; onXoa?: () => void }) {
  return (
    <div className="cms-modal-actions">
      {onXoa && <button type="button" className="admin-btn-ghost admin-btn-danger cms-xoa-trai" onClick={onXoa} disabled={busy}>Xoá</button>}
      <button type="button" className="admin-btn-ghost" onClick={onCancel} disabled={busy}>Huỷ</button>
      <button type="submit" className="admin-btn-primary" disabled={busy}>{busy ? "Đang lưu…" : submitLabel}</button>
    </div>
  );
}

// Công tắc "Đang hoạt động" (AC-99): thay ô chọn trạng thái ở form Loại xe · Chặng · Bảng giá · Khách sạn · Nhà hàng · Khuyến mại.
export function CongTac({ id, checked, onChange, nhan = "Đang hoạt động" }: { id: string; checked: boolean; onChange: (b: boolean) => void; nhan?: string }) {
  return (
    <label className="cms-switch" htmlFor={id}>
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="cms-switch-track" aria-hidden="true" />
      <span>{nhan}</span>
    </label>
  );
}

// Trang chi tiết (AC-100): đầu trang "← Danh sách / <tên>" đã do CrumbDetail vẽ; ở đây là thẻ nhãn–giá trị.
export function TheChiTiet({ tieuDe, className, children }: { tieuDe: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`cms-card${className ? " " + className : ""}`}>
      <h2 className="cms-card-title">{tieuDe}</h2>
      {children}
    </section>
  );
}

export function BangThongTin({ dong }: { dong: { nhan: string; gia: React.ReactNode }[] }) {
  return (
    <dl className="cms-info">
      {dong.map((d) => (<div className="cms-info-row" key={d.nhan}><dt>{d.nhan}</dt><dd>{d.gia}</dd></div>))}
    </dl>
  );
}

// Đưa người dùng về màn đăng nhập hiện hành, kèm đường dẫn để quay lại đúng chỗ (AC-54).
export function useDangNhapLai() {
  const navigate = useNavigate();
  const loc = useLocation();
  return useCallback(() => {
    navigate(`/admin?next=${encodeURIComponent(loc.pathname + loc.search)}`, { replace: true });
  }, [navigate, loc.pathname, loc.search]);
}

export type ListState<T> =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; items: T[] };

export function useCmsList<T>(loader: () => Promise<T[]>): { state: ListState<T>; reload: () => void } {
  const [state, setState] = useState<ListState<T>>({ kind: "loading" });
  const [n, setN] = useState(0);
  const dangNhapLai = useDangNhapLai();
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    let huy = false;
    setState({ kind: "loading" });
    loaderRef.current().then(
      (items) => { if (!huy) setState({ kind: "ready", items }); },
      (e) => {
        if (huy) return;
        if (e instanceof V2AuthError) return dangNhapLai();
        setState({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" });
      },
    );
    return () => { huy = true; };
  }, [n, dangNhapLai]);

  return { state, reload: () => setN((x) => x + 1) };
}

// Chạy một thao tác ghi; lỗi 401 → về đăng nhập, lỗi khác trả cho caller hiển thị.
export function useGhi() {
  const dangNhapLai = useDangNhapLai();
  return useCallback(async <R,>(fn: () => Promise<R>): Promise<{ ok: true; value: R } | { ok: false; error: V2Error }> => {
    try {
      return { ok: true, value: await fn() };
    } catch (e) {
      if (e instanceof V2AuthError) {
        dangNhapLai();
        return { ok: false, error: new V2Error(401, "Phiên đăng nhập hết hạn") };
      }
      return { ok: false, error: e instanceof V2Error ? e : new V2Error(0, "Không tải được dữ liệu, vui lòng thử lại") };
    }
  }, [dangNhapLai]);
}

// Khối xác nhận xoá. 409 (còn bản ghi con) hiện ngay trong hộp, không đóng — đúng AC-59a.
export function ConfirmDelete({ ten, cau, onCancel, onConfirm }: {
  ten: string; cau?: string; onCancel: () => void; onConfirm: () => Promise<string | null>;
}) {
  const [busy, setBusy] = useState(false);
  const dangXoaRef = useRef(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <Modal title="Xác nhận xoá" onClose={onCancel} busy={busy} nho>
      {cau ? <p style={{ margin: 0 }}>{cau} <strong>{ten}</strong></p> : <p style={{ margin: 0 }}>Xoá <strong>{ten}</strong>? Không thể hoàn tác.</p>}
      {err && <div className="admin-error-banner" role="alert" style={{ marginTop: 16 }}>{err}</div>}
      <div className="cms-modal-actions">
        <button type="button" className="admin-btn-ghost" onClick={onCancel} disabled={busy}>Huỷ</button>
        <button
          type="button"
          className="admin-btn-ghost admin-btn-danger"
          disabled={busy}
          onClick={async () => {
            if (dangXoaRef.current) return;
            dangXoaRef.current = true;
            setBusy(true);
            setErr(null);
            const loi = await onConfirm();
            if (loi) { setErr(loi); setBusy(false); dangXoaRef.current = false; }
          }}
        >
          {busy ? "Đang xoá…" : "Xoá"}
        </button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------------------------
// Vòng 19 — khối dùng chung (AC-80, AC-81, AC-83, AC-84). Chỉ lắp từ khuôn có sẵn C34/C36/C37/C38.
// ---------------------------------------------------------------------------------------------

// AC-81a — hộp "Bỏ thay đổi đang nhập?" dùng khuôn modal C37 (thay window.confirm).
export function HopBoThayDoi({ onO, onBo }: { onO: () => void; onBo: () => void }) {
  return (
    <Modal title="Bỏ thay đổi đang nhập?" onClose={onO} nho>
      <p style={{ margin: 0 }}>Những gì bạn vừa nhập sẽ không được lưu.</p>
      <div className="cms-modal-actions">
        <button type="button" className="admin-btn-ghost" onClick={onO}>Ở lại</button>
        <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={onBo}>Bỏ thay đổi</button>
      </div>
    </Modal>
  );
}

type ViTri = { pathname: string };

// AC-81a — chặn rời form đang dơ: nút Huỷ/Esc trong form, Back của trình duyệt, bấm link trong app (useBlocker),
// và F5/đóng tab (beforeunload). Không dơ → đi thẳng, không hỏi thừa. Đang gửi (dangGuiRef) → chặn hẳn, không hỏi.
// Sau khi lưu xong mà còn phải navigate: gọi boChan() TRƯỚC navigate (state `dirty` chưa kịp cập nhật).
export function useChanRoi({ dirty, dangGuiRef, onBo }: { dirty: boolean; dangGuiRef?: { current: boolean }; onBo: () => void }) {
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const boRef = useRef(false);
  const onBoRef = useRef(onBo);
  onBoRef.current = onBo;
  const [hoiUi, setHoiUi] = useState(false);

  const blocker = useBlocker(useCallback(({ currentLocation, nextLocation }: { currentLocation: ViTri; nextLocation: ViTri }) => {
    if (boRef.current) return false;
    return quyetDinhDieuHuong({
      dirty: dirtyRef.current, dangGui: !!dangGuiRef?.current, cungTrang: currentLocation.pathname === nextLocation.pathname,
    }) !== "di";
  }, [dangGuiRef]));

  useEffect(() => {
    if (blocker.state === "blocked" && dangGuiRef?.current) blocker.reset();
  }, [blocker, dangGuiRef]);

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const roi = useCallback(() => {
    if (dangGuiRef?.current) return;
    if (!dirtyRef.current) { boRef.current = true; onBoRef.current(); return; }
    setHoiUi(true);
  }, [dangGuiRef]);
  const boChan = useCallback(() => { boRef.current = true; }, []);

  const choBlocker = blocker.state === "blocked" && !dangGuiRef?.current;
  const oLai = () => { setHoiUi(false); if (blocker.state === "blocked") blocker.reset(); };
  const bo = () => {
    boRef.current = true;
    setHoiUi(false);
    if (blocker.state === "blocked") blocker.proceed(); else onBoRef.current();
  };
  const hop = hoiUi || choBlocker ? <HopBoThayDoi onO={oLai} onBo={bo} /> : null;
  return { roi, boChan, hop };
}

// AC-81c — chip "Đã lưu / Đã xoá / Đã đổi trạng thái" cạnh tiêu đề (C36, role="status", tự tắt sau 4 giây).
// Trang đích của một lần navigate (vd wizard lưu xong sang chi tiết) nhận chip qua datChipCho(); chỉ trong bộ nhớ, F5 là hết.
export type KieuChip = keyof typeof CHIP_THANH_CONG;
let chipChoTrangSau: KieuChip | null = null;
export function datChipCho(k: KieuChip) { chipChoTrangSau = k; }

export function useChipKetQua(): { chip: React.ReactNode; bao: (k: KieuChip) => void } {
  const [k, setK] = useState<KieuChip | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const bao = useCallback((kieu: KieuChip) => {
    clearTimeout(timerRef.current);
    setK(kieu);
    timerRef.current = setTimeout(() => setK(null), CHIP_TU_TAT_MS);
  }, []);
  useEffect(() => {
    if (chipChoTrangSau) { const c = chipChoTrangSau; chipChoTrangSau = null; bao(c); }
    return () => clearTimeout(timerRef.current);
  }, [bao]);
  // vùng role="status" luôn có trong DOM để trình đọc màn hình đọc được khi chip hiện ra
  const chip = <span role="status" className="cms-chip-slot">{k && <span className="cms-badge on">{CHIP_THANH_CONG[k]}</span>}</span>;
  return { chip, bao };
}

// AC-80 — khuôn lỗi khi Sửa gặp 409 `version:` (kèm nút "Tải bản mới") hoặc 404 (bản ghi đã bị xoá, không có nút).
// `xuLy(error)` trả true nếu là lỗi xung đột (đã hiện khuôn, caller KHÔNG xử tiếp), false nếu là lỗi khác.
// `taiBanMoi` trả null khi thành công (form được dựng lại từ bản mới), hoặc câu lỗi để hiện ngay dưới nút.
export function useXungDot(taiBanMoi?: () => Promise<string | null>) {
  const [kieu, setKieu] = useState<"phien_ban" | "da_xoa" | null>(null);
  const [dangTai, setDangTai] = useState(false);
  const [loiTai, setLoiTai] = useState<string | null>(null);
  const xuLy = useCallback((e: { status: number; field: string | null }): boolean => {
    const k = phanLoaiLoiGhi(e);
    if (k === "khac") return false;
    setKieu(k);
    setLoiTai(null);
    return true;
  }, []);
  const xoa = useCallback(() => { setKieu(null); setLoiTai(null); }, []);
  const coNut = kieu === "phien_ban" && !!taiBanMoi;
  const hop = kieu && (
    <>
      <EmptyBox
        loi
        text={kieu === "phien_ban" ? MSG_PHIEN_BAN : MSG_DA_XOA}
        actionLabel={coNut ? (dangTai ? "Đang tải…" : "Tải bản mới") : undefined}
        onAction={coNut ? async () => {
          if (dangTai) return;
          setDangTai(true);
          const l = await taiBanMoi!();
          setDangTai(false);
          if (l) setLoiTai(l);
        } : undefined}
      />
      {loiTai && <div className="admin-error-banner" role="alert">{loiTai}</div>}
    </>
  );
  return { xuLy, xoa, hop };
}

// AC-80 — giữ bản ghi (kèm `version`) đang sửa của một form modal; "Tải bản mới" đọc lại từ server rồi dựng lại form
// (đổi `lan` → key mới) nên phần đã gõ bị bỏ — chỉ xảy ra khi người dùng bấm.
export function useBanMoi<T extends { id: string }>(sua: T | null, get: (id: string) => Promise<T>) {
  const [ban, setBan] = useState<T | null>(sua);
  const [lan, setLan] = useState(0);
  const taiBanMoi = useCallback(async (): Promise<string | null> => {
    if (!sua) return null;
    try {
      setBan(await get(sua.id));
      setLan((x) => x + 1);
      return null;
    } catch (e) {
      if (e instanceof V2Error && e.status === 404) return MSG_DA_XOA;
      return e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại";
    }
  }, [sua, get]);
  return { ban, lan, taiBanMoi };
}

// AC-80 — Đổi trạng thái từ danh sách. Lỗi (kể cả 409 `version:`) hiện thành chip lỗi cạnh dòng; 409 còn tự tải lại
// danh sách và KHÔNG áp trạng thái mới lên bản đã đổi — người dùng bấm lại nếu vẫn muốn. `gui` phải dùng version của dòng đang hiện.
export function useDoiTrangThai(reload: () => void, bao: (k: KieuChip) => void) {
  const ghi = useGhi();
  const dangRef = useRef(false); // khoá ĐỒNG BỘ: bấm Đổi trạng thái dồn chỉ gửi một request
  const [loi, setLoi] = useState<{ id: string; msg: string } | null>(null);
  const doi = useCallback(async (id: string, gui: () => Promise<unknown>) => {
    if (dangRef.current) return;
    dangRef.current = true;
    setLoi(null);
    const r = await ghi(gui);
    dangRef.current = false;
    if (r.ok) { bao("doiTrangThai"); reload(); return; }
    const k = phanLoaiLoiGhi(r.error);
    if (k !== "khac") reload(); // bản đã cũ (sửa/xoá bởi người khác): tải lại để dòng hiện đúng
    setLoi({ id, msg: k === "phien_ban" ? MSG_PHIEN_BAN : k === "da_xoa" ? MSG_DA_XOA : r.error.message });
  }, [ghi, reload, bao]);
  return { doi, loi };
}

export function LoiDong({ loi, id }: { loi: { id: string; msg: string } | null; id: string }) {
  return loi && loi.id === id ? <span className="cms-badge err" role="alert">⚠ {loi.msg}</span> : null;
}

// AC-84a — phân trang 20 dòng/trang phía client. `khoa` đổi (từ khoá tìm, bộ lọc) → về trang 1.
export function useTrang<T>(items: T[], khoa: string): Trang<T> & { dat: (n: number) => void } {
  const [st, setSt] = useState({ khoa, n: 1 });
  const kq = catTrang(items, st.khoa === khoa ? st.n : 1);
  return { ...kq, dat: (n: number) => setSt({ khoa, n }) };
}

export function PhanTrang<T>({ pg }: { pg: Trang<T> & { dat: (n: number) => void } }) {
  if (pg.tongTrang <= 1) return null;
  const truoc = pg.trang <= 1, sau = pg.trang >= pg.tongTrang;
  // aria-disabled thay vì disabled: bấm tới trang cuối không làm mất tiêu điểm bàn phím
  return (
    <nav className="cms-pager" aria-label="Phân trang">
      <button type="button" className="admin-btn-ghost" aria-disabled={truoc} onClick={() => { if (!truoc) pg.dat(pg.trang - 1); }}>← Trước</button>
      <span className="cms-pager-info" aria-live="polite">Trang {pg.trang}/{pg.tongTrang} · {pg.tu}–{pg.den} / {pg.tong}</span>
      <button type="button" className="admin-btn-ghost" aria-disabled={sau} onClick={() => { if (!sau) pg.dat(pg.trang + 1); }}>Sau →</button>
    </nav>
  );
}

// AC-83c — ô ngày nhập/hiện dd/mm/yyyy, không dựa locale trình duyệt. `value` là ISO yyyy-MM-dd (đúng thứ server nhận);
// gõ sai định dạng thì `onChange` nhận chuỗi thô để phần kiểm ở form báo lỗi (cmsLogic.ngayIsoHopLe).
export function NgayInput({ id, value, onChange }: { id: string; value: string; onChange: (iso: string) => void }) {
  const [text, setText] = useState(() => isoSangNgayVN(value));
  return (
    <input
      id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="dd/mm/yyyy" maxLength={16}
      value={text}
      onChange={(e) => {
        const t = e.target.value;
        setText(t);
        const d = docNgay(t);
        onChange(d.loi ? t.trim() : d.iso);
      }}
    />
  );
}
