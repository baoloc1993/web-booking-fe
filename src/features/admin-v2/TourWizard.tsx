import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  tourApi, V2AuthError, V2Error,
  type Diem, type Thu, type Tour, type TourTuyChon, type Tuyen,
} from "../../services/adminV2Api";
import { CrumbDetail, datChipCho, EmptyBox, Field, Skeleton, useChanRoi, useDangNhapLai, useGhi, useXungDot } from "./cmsUi";
import { hetHan, muaNhan, ngayVN, vnd } from "./giaUi";
import {
  buocCoLoi, canhBaoSoNgay, changConThieu, formRong, formTuTour, goTuyen, loiCuaBuoc, taoReq, themLaiChang, themTuyen,
  type ChangForm, type TourForm,
} from "./tourLogic";
import { BUOC_NHAN, Chips, DaiNhacNoiDung, ThanhBuoc } from "./tourUi";
import OUpload from "./uploadUi";
import "./cms22-tuyen-tour.css";
import { ChamMau } from "./tuyenUi";
import { GIO_RE, mauVar, THU } from "./tuyenLogic";

// S24 — Wizard Tour v2 (vòng 17, AC-71/72/74): TRANG RIÊNG, 5 bước bấm nhảy được. Giữ trọn state ở client, bấm
// 💾 Lưu Tour gửi CẢ tour trong một request — lưu được ở bất kỳ bước nào (vào Nháp). Ô Link Youtube nằm ngoài 5 bước.
type Nen = TourTuyChon;
type Tai = { kind: "loading" } | { kind: "notfound" } | { kind: "error"; message: string } | { kind: "ready"; tour: Tour | null; nen: Nen };
type TabND = "lichtrinh" | "diemdulich" | "diemdung" | "banggia";

const DUNG = ["don_tra", "trung_chuyen", "nghi", "an_uong"];

export default function TourWizard() {
  const { id } = useParams();
  const dangNhapLai = useDangNhapLai();
  const [tai, setTai] = useState<Tai>({ kind: "loading" });
  const [lan, setLan] = useState(0);

  useEffect(() => {
    let huy = false;
    setTai({ kind: "loading" });
    // AC-84c: tối đa 2 GET mỗi lần mở (tour + tuỳ chọn gộp), thay cho 8 GET lẻ của vòng 17–18
    Promise.all([id ? tourApi.get(id) : Promise.resolve(null), tourApi.tuyChon()]).then(
      ([tour, nen]) => {
        if (!huy) setTai({ kind: "ready", tour, nen });
      },
      (e) => {
        if (huy) return;
        if (e instanceof V2AuthError) return dangNhapLai();
        if (e instanceof V2Error && (e.status === 404 || e.status === 400)) return setTai({ kind: "notfound" });
        setTai({ kind: "error", message: e instanceof V2Error ? e.message : "Không tải được dữ liệu, vui lòng thử lại" });
      },
    );
    return () => { huy = true; };
  }, [id, lan, dangNhapLai]);

  if (tai.kind === "loading") return <Skeleton />;
  if (tai.kind === "notfound") {
    return (
      <div className="cms-empty" role="status">
        <p>Không tìm thấy tour này</p>
        <Link to="/admin-v2/tour" className="admin-btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>← Về danh sách tour</Link>
      </div>
    );
  }
  if (tai.kind === "error") return <EmptyBox text={tai.message} loi actionLabel="Thử lại" onAction={() => setLan((x) => x + 1)} />;
  return <WizardBody key={tai.tour?.id ?? "moi"} tour={tai.tour} nen={tai.nen} onTaiLai={() => setLan((x) => x + 1)} />;
}

function WizardBody({ tour, nen, onTaiLai }: { tour: Tour | null; nen: Nen; onTaiLai: () => void }) {
  const navigate = useNavigate();
  const ghi = useGhi();
  const guiRef = useRef(false); // khoá ĐỒNG BỘ — bấm 💾 Lưu Tour dồn chỉ tạo một tour
  const [f, setF] = useState<TourForm>(() => (tour ? formTuTour(tour) : formRong()));
  const [buoc, setBuoc] = useState(1);
  const [daQua, setDaQua] = useState<Set<number>>(new Set([1]));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<Record<string, string>>({});
  const [loiChung, setLoiChung] = useState<string | null>(null);
  const [tab, setTab] = useState<TabND>("lichtrinh");
  const [gioMoi, setGioMoi] = useState("");
  // Vòng 22 (AC-101): đếm CHUNG số ảnh đang tải của mọi ô upload (3 ảnh bước 1 + ảnh bìa từng chặng ở bước 3); > 0 thì khoá Lưu
  const [dangTai, setDangTai] = useState(0);
  const demAnh = (d: 1 | -1) => setDangTai((n) => n + d);
  const sua = !!tour;

  const doi = (fn: (x: TourForm) => TourForm) => { setF(fn); setDirty(true); setLoi({}); setLoiChung(null); };
  const set = <K extends keyof TourForm>(k: K, v: TourForm[K]) => doi((x) => ({ ...x, [k]: v }));
  const sangBuoc = (n: number) => { setBuoc(n); setDaQua((s) => new Set(s).add(n)); };
  // AC-81a: Huỷ / Back / link trong app / F5 khi đang dơ đều hỏi "Bỏ thay đổi đang nhập?"; đang gửi thì chặn hẳn
  const { roi, boChan, hop } = useChanRoi({ dirty, dangGuiRef: guiRef, onBo: () => navigate(sua ? `/admin-v2/tour/${tour!.id}` : "/admin-v2/tour") });
  // AC-80: 409 `version:` → giữ nguyên chữ đã gõ + nút "Tải bản mới" (chỉ khi bấm mới nạp lại wizard từ bản của server)
  const xd = useXungDot(async () => { onTaiLai(); return null; });

  async function luu() {
    if (guiRef.current || busy || dangTai > 0) return;
    setLoiChung(null);
    const kt = taoReq(f);
    if (kt.loi) return baoLoi(kt.loi);
    xd.xoa();
    guiRef.current = true;
    setBusy(true);
    const r = await ghi(() => (sua ? tourApi.update(tour!.id, kt.req, tour!.version) : tourApi.create(kt.req)));
    guiRef.current = false;
    setBusy(false);
    if (r.ok) { boChan(); setDirty(false); datChipCho("luu"); navigate(`/admin-v2/tour/${r.value.id}`); return; }
    if (xd.xuLy(r.error)) return;
    if (r.error.field) baoLoi({ [r.error.field]: r.error.message }); else setLoiChung(r.error.message);
  }

  // Lỗi: giữ nguyên mọi field đã gõ, đánh dấu bước đỏ, nhảy về bước ĐẦU TIÊN có lỗi
  function baoLoi(l: Record<string, string>) {
    setLoi(l);
    const co = [...buocCoLoi(l)].sort();
    if (co.length) sangBuoc(co[0]);
    // banner lỗi tổng nằm trên đầu form dài: cuộn vào tầm nhìn (dogfood vòng 18, vai mobile)
    setTimeout(() => document.querySelector(".admin-error-banner")?.scrollIntoView({ block: "center", behavior: "smooth" }), 0);
  }
  const loiBuoc = buocCoLoi(loi);

  // AC-81b: "Tiếp" khi bước hiện tại còn lỗi → ở lại bước đó, lỗi hiện tại ô + dấu ⚠ trên thanh bước; bấm thẳng số bước khác vẫn đi
  function tiep() {
    const kt = taoReq(f);
    const cua = kt.loi ? loiCuaBuoc(kt.loi, buoc) : {};
    if (Object.keys(cua).length > 0) {
      setLoi(cua);
      setTimeout(() => {
        const o = document.querySelector<HTMLElement>(".admin-field.has-error input, .admin-field.has-error select, .admin-field.has-error textarea");
        o?.focus();
        o?.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 0);
      return;
    }
    setLoi({});
    sangBuoc(buoc + 1);
  }

  const canhBao = canhBaoSoNgay(f.soNgay, f.changs);

  return (
    <>
      <CrumbDetail backTo="/admin-v2/tour" ten={sua ? `Sửa ${tour!.ten}` : "Thêm mới Tour"} />
      <ThanhBuoc buoc={buoc} daQua={daQua} loi={loiBuoc} onChon={sangBuoc} />

      <section className="cms-card">
        <div className="admin-field" style={{ margin: 0 }}>
          <label htmlFor="tr-yt">Link Youtube</label>
          <input id="tr-yt" value={f.linkYoutube} maxLength={1000} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => set("linkYoutube", e.target.value)} aria-invalid={!!loi.linkYoutube} />
          {loi.linkYoutube && <span className="err-msg" role="alert">{loi.linkYoutube}</span>}
        </div>
      </section>

      <form onSubmit={(e) => { e.preventDefault(); void luu(); }} noValidate>
        <fieldset disabled={busy} className="cms-fieldset">
          {loiChung && <div className="admin-error-banner" role="alert">{loiChung}</div>}
          {xd.hop}
          {loiBuoc.size > 0 && (
            <div className="admin-error-banner" role="alert">
              Có lỗi ở {[...loiBuoc].sort().map((n) => `bước ${n} (${BUOC_NHAN[n]})`).join(", ")} — sửa rồi lưu lại. Dữ liệu đã nhập vẫn còn nguyên.
            </div>
          )}

          <section className="cms-card cms-wiz-card">
            <h3 className="cms-card-title">{BUOC_NHAN[buoc]}</h3>
            {buoc === 1 && <Buoc1 f={f} set={set} loi={loi} diem={nen.diem} tourDiem={tour?.diemXuatPhat?.id} demAnh={demAnh} />}
            {buoc === 2 && <Buoc2 f={f} set={set} loi={loi} gioMoi={gioMoi} setGioMoi={setGioMoi} doi={doi} />}
            {buoc === 3 && (
              <Buoc3 f={f} doi={doi} loi={loi} nen={nen} tab={tab} setTab={setTab} canhBao={canhBao} demAnh={demAnh} />
            )}
            {buoc === 4 && <Buoc4 f={f} set={set} loi={loi} nen={nen} tour={tour} />}
            {buoc === 5 && <Buoc5 f={f} set={set} doi={doi} loi={loi} nen={nen} />}
          </section>

          <div className="cms-row-actions cms-wiz-foot">
            <div className="cms-wiz-trai">
              <button type="button" className="admin-btn-ghost" onClick={roi}>Huỷ</button>
              {buoc > 1 && <button type="button" className="admin-btn-ghost" onClick={() => sangBuoc(buoc - 1)}>← Trước</button>}
              {buoc < 5 && <button type="button" className="admin-btn-ghost" onClick={tiep}>Tiếp →</button>}
            </div>
            <button type="submit" className="admin-btn-primary" disabled={busy || dangTai > 0}>
              {busy ? "Đang lưu…" : dangTai > 0 ? "Đang tải ảnh…" : "💾 Lưu Tour"}
            </button>
          </div>
        </fieldset>
      </form>
      {hop}
    </>
  );
}

type SetFn = <K extends keyof TourForm>(k: K, v: TourForm[K]) => void;
type DoiFn = (fn: (x: TourForm) => TourForm) => void;
type Loi = Record<string, string>;

// ---------- ① Thông tin ----------
function Buoc1({ f, set, loi, diem, tourDiem, demAnh }: { f: TourForm; set: SetFn; loi: Loi; diem: Diem[]; tourDiem?: string; demAnh: (d: 1 | -1) => void }) {
  const chon = diem.filter((d) => d.trangThai === "hoat_dong" || d.id === tourDiem);
  // Ảnh: upload viền đứt + vẫn cho dán đường dẫn (32 tour cũ trỏ ảnh link ngoài); trường API vẫn là chuỗi URL. `set` làm form dơ.
  const anh = (k: "anhHanhTrinhUrl" | "anhBiaUrl" | "anhBannerUrl", id: string, nhan: string) => (
    <div>
      <OUpload id={id} nhan={nhan} chu="Upload ảnh" icon="🖼️" choDan urls={f[k] ? [f[k]] : []} onDoi={(u) => set(k, u[0] ?? "")} onDangTai={demAnh} />
      {loi[k] && <span className="err-msg" role="alert">{loi[k]}</span>}
    </div>
  );
  return (
    <>
      <Field label="Tên tour *" htmlFor="tr-ten" error={loi.ten} hint="Không trùng tên tour khác (không phân biệt hoa thường).">
        <input id="tr-ten" value={f.ten} maxLength={200} placeholder="VD: Hành trình Kansai – Tokyo 5N4Đ" onChange={(e) => set("ten", e.target.value)} />
      </Field>
      <div className="cms-pair">
        <Field label="Điểm xuất phát *" htmlFor="tr-xp" error={loi.diemXuatPhatId}>
          <select id="tr-xp" value={f.diemXuatPhatId} onChange={(e) => set("diemXuatPhatId", e.target.value)}>
            <option value="">Chọn điểm xuất phát…</option>
            {chon.map((d) => <option key={d.id} value={d.id}>{d.ten}{d.trangThai === "ngung" ? " (đã ngừng)" : ""}</option>)}
          </select>
        </Field>
        <Field label="Điểm tham gia (tuỳ chọn)" htmlFor="tr-tg" error={loi.diemThamGia}>
          <input id="tr-tg" value={f.diemThamGia} maxLength={500} placeholder="Nhập địa điểm hoặc tên điểm…" onChange={(e) => set("diemThamGia", e.target.value)} />
        </Field>
      </div>
      <Field label="Mô tả tour" htmlFor="tr-mt" error={loi.moTa}>
        <textarea id="tr-mt" rows={4} value={f.moTa} maxLength={5000} placeholder="Mô tả tổng quan tour…" onChange={(e) => set("moTa", e.target.value)} />
      </Field>
      <div className="cms-wiz-anh">
        {anh("anhHanhTrinhUrl", "tr-a1", "Ảnh hành trình (575×602)")}
        {anh("anhBiaUrl", "tr-a2", "Ảnh bìa / Poster (470×250)")}
        {anh("anhBannerUrl", "tr-a3", "Ảnh banner")}
      </div>
    </>
  );
}

// ---------- ② Thời gian ----------
function Buoc2({ f, set, loi, gioMoi, setGioMoi, doi }: { f: TourForm; set: SetFn; loi: Loi; gioMoi: string; setGioMoi: (s: string) => void; doi: DoiFn }) {
  const [loiGio, setLoiGio] = useState<string | null>(null);
  function themGio() {
    const g = gioMoi.trim();
    if (!GIO_RE.test(g)) return setLoiGio("Giờ phải có dạng HH:MM, vd 07:30");
    if (f.gios.includes(g)) return setLoiGio(`Giờ ${g} đã có, không thêm hai lần`);
    setLoiGio(null);
    doi((x) => ({ ...x, gios: [...x.gios, g].sort() }));
    setGioMoi("");
  }
  return (
    <>
      <div className="cms-trio">
        <Field label="Số ngày *" htmlFor="tr-ng" error={loi.soNgay} hint="Từ 1 đến 60.">
          <input id="tr-ng" inputMode="numeric" value={f.soNgay} onChange={(e) => set("soNgay", e.target.value)} />
        </Field>
        <Field label="Số đêm *" htmlFor="tr-dem" error={loi.soDem} hint="Từ 0 đến 60.">
          <input id="tr-dem" inputMode="numeric" value={f.soDem} onChange={(e) => set("soDem", e.target.value)} />
        </Field>
        <Field label="Tần suất khởi hành *" htmlFor="tr-ts" error={loi.tanSuat} hint="Gõ tự do, vd “Thứ 2 hằng tuần”.">
          <input id="tr-ts" value={f.tanSuat} maxLength={300} onChange={(e) => set("tanSuat", e.target.value)} />
        </Field>
      </div>

      <div className={`admin-field${loi.gios || loi.mocGioBatDau || loi.buocNhayPhut ? " has-error" : ""}`}>
        <span className="cms-label">Chế độ nhập giờ khởi hành *</span>
        <div className="cms-tabs" role="radiogroup" aria-label="Chế độ nhập giờ">
          <button type="button" role="radio" aria-checked={f.cheDoGio === "khung_gio"} aria-selected={f.cheDoGio === "khung_gio"} onClick={() => set("cheDoGio", "khung_gio")}>Nhiều khung giờ cụ thể</button>
          <button type="button" role="radio" aria-checked={f.cheDoGio === "moc_buoc"} aria-selected={f.cheDoGio === "moc_buoc"} onClick={() => set("cheDoGio", "moc_buoc")}>Mốc + Bước nhảy</button>
        </div>
        <span className="cms-hint">Đổi chế độ không làm mất dữ liệu của chế độ kia — chỉ chế độ đang chọn có hiệu lực khi lưu.</span>
      </div>

      {f.cheDoGio === "khung_gio" ? (
        <div className={`admin-field${loi.gios || loiGio ? " has-error" : ""}`}>
          <label htmlFor="tr-gio">Khung giờ khởi hành</label>
          <div className="cms-inline">
            <input id="tr-gio" value={gioMoi} maxLength={5} placeholder="HH:MM" style={{ maxWidth: 120 }} onChange={(e) => { setGioMoi(e.target.value); setLoiGio(null); }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); themGio(); } }} />
            <button type="button" className="admin-btn-ghost" onClick={themGio}>+ Thêm giờ</button>
          </div>
          {(loiGio || loi.gios) && <span className="err-msg" role="alert">{loiGio ?? loi.gios}</span>}
          {f.gios.length === 0
            ? <span className="cms-muted cms-hint">Chưa có giờ nào</span>
            : <Chips items={f.gios.map((g) => ({ key: g, nhan: g }))} onGo={(k) => doi((x) => ({ ...x, gios: x.gios.filter((g) => g !== k) }))} />}
        </div>
      ) : (
        <div className="cms-pair">
          <Field label="Mốc giờ bắt đầu" htmlFor="tr-moc" error={loi.mocGioBatDau} hint="HH:MM, vd 06:00.">
            <input id="tr-moc" value={f.mocGioBatDau} maxLength={5} placeholder="HH:MM" onChange={(e) => set("mocGioBatDau", e.target.value)} />
          </Field>
          <Field label="Bước nhảy (phút)" htmlFor="tr-buoc" error={loi.buocNhayPhut} hint="Từ 5 đến 720. Giờ khởi hành sẽ tự sinh từ mốc, cho tới hết ngày.">
            <input id="tr-buoc" inputMode="numeric" value={f.buocNhayPhut} onChange={(e) => set("buocNhayPhut", e.target.value)} />
          </Field>
        </div>
      )}
    </>
  );
}

// ---------- ③ Nội dung (4 tab) ----------
function Buoc3({ f, doi, loi, nen, tab, setTab, canhBao, demAnh }: { f: TourForm; doi: DoiFn; loi: Loi; nen: Nen; tab: TabND; setTab: (t: TabND) => void; canhBao: string | null; demAnh: (d: 1 | -1) => void }) {
  const soLoiTab = (re: RegExp) => Object.keys(loi).filter((k) => re.test(k)).length;
  const tabs: { k: TabND; nhan: string; loi: number }[] = [
    { k: "lichtrinh", nhan: "Lịch trình", loi: soLoiTab(/^(tuyenIds|changs)/) },
    { k: "diemdulich", nhan: "Điểm du lịch", loi: soLoiTab(/^diemDuLichIds/) },
    { k: "diemdung", nhan: "Điểm dừng", loi: soLoiTab(/^diemDungIds/) },
    { k: "banggia", nhan: "Bảng giá", loi: soLoiTab(/^bangGiaNoiDung/) },
  ];
  return (
    <>
      <div className="cms-tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.k} type="button" role="tab" aria-selected={tab === t.k} onClick={() => setTab(t.k)}>{t.nhan}{t.loi > 0 ? " ⚠" : ""}</button>
        ))}
      </div>
      {tab === "lichtrinh" && <TabLichTrinh f={f} doi={doi} loi={loi} tuyen={nen.tuyen} canhBao={canhBao} demAnh={demAnh} />}
      {tab === "diemdulich" && <TabDiem f={f} doi={doi} loi={loi} diem={nen.diem} tuyen={nen.tuyen} nhom="du_lich" />}
      {tab === "diemdung" && <TabDiem f={f} doi={doi} loi={loi} diem={nen.diem} tuyen={nen.tuyen} nhom="dung" />}
      {tab === "banggia" && <TabBangGia f={f} doi={doi} loi={loi} />}
    </>
  );
}

function TabLichTrinh({ f, doi, loi, tuyen, canhBao, demAnh }: { f: TourForm; doi: DoiFn; loi: Loi; tuyen: Tuyen[]; canhBao: string | null; demAnh: (d: 1 | -1) => void }) {
  const chonDuoc = tuyen.filter((t) => t.trangThai === "hoat_dong" && !f.tuyenIds.includes(t.id));
  const thieu = changConThieu(f, tuyen);
  const capNhat = (i: number, fn: (c: ChangForm) => ChangForm) => doi((x) => ({ ...x, changs: x.changs.map((c, k) => (k === i ? fn(c) : c)) }));
  return (
    <>
      <div className={`admin-field${loi.tuyenIds ? " has-error" : ""}`}>
        <label htmlFor="tr-them-tuyen">Tuyến trong lịch trình</label>
        <select id="tr-them-tuyen" value="" onChange={(e) => {
          const t = tuyen.find((x) => x.id === e.target.value);
          if (t) doi((x) => themTuyen(x, t, tuyen));
        }}>
          <option value="">+ Thêm tuyến vào lịch trình…</option>
          {chonDuoc.map((t) => <option key={t.id} value={t.id}>{t.ten} ({t.soChang} chặng)</option>)}
        </select>
        <span className="cms-hint">Chọn được nhiều tuyến — chỉ tuyến đang hoạt động; tuyến đã chọn biến khỏi danh sách.
          {tuyen.length === 0 && <> Chưa có tuyến nào — tạo ở <Link to="/admin-v2/tuyen" className="cms-linkish">Tuyến &amp; Nốt</Link> trước.</>}</span>
        {loi.tuyenIds && <span className="err-msg" role="alert">{loi.tuyenIds}</span>}
        <Chips
          items={f.tuyenIds.map((id) => {
            const t = tuyen.find((x) => x.id === id);
            return { key: id, nhan: (t?.ten ?? "Tuyến") + (t?.trangThai === "ngung" ? " (đã ngừng)" : "") };
          })}
          onGo={(id) => {
            // gỡ tuyến kéo theo chặng của nó — hỏi nếu đã nhập Thứ/tên/mốc giờ/ảnh cho chặng nào
            const co = f.changs.some((c) => c.tuyenId === id && (c.thu !== "t2" || c.tenOverride || c.anhBiaUrl || c.mocGios.length > 0));
            if (co && !window.confirm("Gỡ tuyến này sẽ mất Thứ, tên và mốc giờ đã nhập cho các chặng của nó. Vẫn gỡ?")) return;
            doi((x) => goTuyen(x, id));
          }}
        />
      </div>

      {canhBao && <p className="cms-hint cms-warn" role="status">{canhBao} Vẫn lưu được — kiểm tra lại số ngày ở bước 2 (Thời gian) hoặc ô Thứ của từng chặng.</p>}

      {f.changs.length === 0 ? (
        <div className="cms-empty"><p>Chưa có chặng nào trong lịch trình. Thêm một tuyến ở trên — mỗi chặng của tuyến sẽ hiện ra để gắn Thứ và mốc giờ.</p></div>
      ) : f.changs.map((c, i) => {
        const p = `changs[${i}]`;
        const mau = tuyen.find((t) => t.id === c.tuyenId)?.mau ?? "do";
        return (
          <div className="cms-daycard" key={`${c.tuyenId}/${c.changId}`} style={{ ["--route-color" as string]: mauVar(mau) }}>
            <div className="cms-daycard-head">
              <ChamMau mau={mau} /><strong>{i + 1}. {c.tenGoc}</strong>{c.ngung && <span className="cms-muted">(đã ngừng)</span>}
              <span className="cms-muted cms-hint">{c.tuyenTen}</span>
              <button type="button" className="admin-btn-ghost admin-btn-danger" style={{ marginLeft: "auto" }}
                onClick={() => {
                  if ((c.thu !== "t2" || c.tenOverride || c.mocGios.length > 0) && !window.confirm("Xoá chặng này sẽ mất Thứ, tên và mốc giờ đã nhập. Vẫn xoá?")) return;
                  doi((x) => ({ ...x, changs: x.changs.filter((_, k) => k !== i) }));
                }}>✕ Xoá chặng</button>
            </div>
            <div className="cms-pair">
              <div className={`admin-field${loi[`${p}.thu`] ? " has-error" : ""}`}>
                <label htmlFor={`tr-thu-${i}`}>Thứ *</label>
                <select id={`tr-thu-${i}`} value={c.thu} onChange={(e) => capNhat(i, (x) => ({ ...x, thu: e.target.value as Thu }))}>
                  {THU.map((t) => <option key={t.v} value={t.v}>{t.nhan}</option>)}
                </select>
                {loi[`${p}.thu`] && <span className="err-msg" role="alert">{loi[`${p}.thu`]}</span>}
              </div>
              <Field label="Tên chặng (override)" htmlFor={`tr-ov-${i}`} error={loi[`${p}.tenOverride`]} hint="Để trống = dùng tên gốc.">
                <input id={`tr-ov-${i}`} value={c.tenOverride} maxLength={300} placeholder={c.tenGoc} onChange={(e) => capNhat(i, (x) => ({ ...x, tenOverride: e.target.value }))} />
              </Field>
            </div>

            <span className="cms-label">Mốc giờ trong ngày</span>
            {c.mocGios.length === 0 ? <p className="cms-muted cms-used-empty">Chưa có mốc giờ nào</p> : (
              <ul className="cms-moc-edit">
                {c.mocGios.map((m, j) => {
                  const pm = `${p}.mocGios[${j}]`;
                  return (
                    <li key={j}>
                      <div className={`admin-field${loi[`${pm}.gio`] ? " has-error" : ""}`}>
                        <input aria-label={`Giờ mốc ${j + 1} của chặng ${i + 1}`} value={m.gio} maxLength={5} placeholder="HH:MM" style={{ width: 84 }}
                          onChange={(e) => capNhat(i, (x) => ({ ...x, mocGios: x.mocGios.map((y, k) => (k === j ? { ...y, gio: e.target.value } : y)) }))} />
                        {loi[`${pm}.gio`] && <span className="err-msg" role="alert">{loi[`${pm}.gio`]}</span>}
                      </div>
                      <div className={`admin-field cms-grow${loi[`${pm}.hoatDong`] ? " has-error" : ""}`}>
                        <input aria-label={`Nội dung hoạt động mốc ${j + 1} của chặng ${i + 1}`} value={m.hoatDong} maxLength={500} placeholder="Nội dung hoạt động"
                          onChange={(e) => capNhat(i, (x) => ({ ...x, mocGios: x.mocGios.map((y, k) => (k === j ? { ...y, hoatDong: e.target.value } : y)) }))} />
                        {loi[`${pm}.hoatDong`] && <span className="err-msg" role="alert">{loi[`${pm}.hoatDong`]}</span>}
                      </div>
                      <div className="admin-field cms-grow">
                        <input aria-label={`Ghi chú mốc ${j + 1} của chặng ${i + 1}`} value={m.ghiChu} maxLength={500} placeholder="Ghi chú (tuỳ chọn)"
                          onChange={(e) => capNhat(i, (x) => ({ ...x, mocGios: x.mocGios.map((y, k) => (k === j ? { ...y, ghiChu: e.target.value } : y)) }))} />
                      </div>
                      <button type="button" className="admin-btn-ghost" aria-label={`Xoá mốc giờ ${j + 1} của chặng ${i + 1}`}
                        onClick={() => capNhat(i, (x) => ({ ...x, mocGios: x.mocGios.filter((_, k) => k !== j) }))}>✕</button>
                    </li>
                  );
                })}
              </ul>
            )}
            <button type="button" className="admin-btn-ghost" onClick={() => capNhat(i, (x) => ({ ...x, mocGios: [...x.mocGios, { gio: "", hoatDong: "", ghiChu: "" }] }))}>+ Thêm mốc giờ</button>

            <OUpload
              id={`tr-ab-${i}`} nhan="Ảnh bìa chặng (955×400)" chu="Upload ảnh bìa chặng" icon="🖼️" choDan gopY="Tuỳ chọn."
              urls={c.anhBiaUrl ? [c.anhBiaUrl] : []} onDoi={(u) => capNhat(i, (x) => ({ ...x, anhBiaUrl: u[0] ?? "" }))} onDangTai={demAnh}
            />
            {loi[`${p}.anhBiaUrl`] && <span className="err-msg" role="alert">{loi[`${p}.anhBiaUrl`]}</span>}
          </div>
        );
      })}

      {thieu.length > 0 && (
        <div className="admin-field">
          <label htmlFor="tr-lai">Thêm lại chặng đã xoá</label>
          <select id="tr-lai" value="" onChange={(e) => {
            const [tid, cid] = e.target.value.split("/");
            const m = thieu.find((x) => x.tuyen.id === tid && x.chang.id === cid);
            if (m) doi((x) => themLaiChang(x, m.tuyen, m.chang, tuyen));
          }}>
            <option value="">+ Thêm lại chặng…</option>
            {thieu.map((x) => <option key={`${x.tuyen.id}/${x.chang.id}`} value={`${x.tuyen.id}/${x.chang.id}`}>{x.tuyen.ten} — {x.chang.ten}</option>)}
          </select>
        </div>
      )}
    </>
  );
}

// Điểm tự động = hai đầu các chặng đã chọn (chỉ đọc, đổi chặng là cập nhật ngay, không lưu bản sao)
function TabDiem({ f, doi, loi, diem, tuyen, nhom }: { f: TourForm; doi: DoiFn; loi: Loi; diem: Diem[]; tuyen: Tuyen[]; nhom: "du_lich" | "dung" }) {
  const dung = (d: Diem) => (nhom === "du_lich" ? d.loaiDiem === "tham_quan" : DUNG.includes(d.loaiDiem));
  const tuDong = new Map<string, Diem>();
  for (const c of f.changs) {
    const tc = tuyen.find((t) => t.id === c.tuyenId)?.changs.find((x) => x.id === c.changId);
    if (!tc) continue;
    for (const id of [tc.diemDiId, tc.diemDenId]) {
      const d = diem.find((x) => x.id === id);
      if (d && dung(d)) tuDong.set(d.id, d);
    }
  }
  const truong = nhom === "du_lich" ? "diemDuLichIds" : "diemDungIds";
  const ids = nhom === "du_lich" ? f.diemDuLichIds : f.diemDungIds;
  const chonDuoc = diem.filter((d) => dung(d) && d.trangThai === "hoat_dong" && !tuDong.has(d.id) && !ids.includes(d.id));
  const nhan = nhom === "du_lich" ? "điểm du lịch (loại Thăm quan)" : "điểm dừng (đón/trả · trung chuyển · nghỉ · ăn uống)";
  return (
    <>
      <h4 className="cms-section-title">Điểm tự động từ Lịch trình</h4>
      {tuDong.size === 0 ? <p className="cms-muted cms-used-empty">Chưa có — thêm chặng vào lịch trình, điểm hai đầu chặng sẽ hiện ở đây.</p>
        : <Chips items={[...tuDong.values()].map((d) => ({ key: d.id, nhan: d.ten, phu: "tự động" }))} />}
      <div className={`admin-field${loi[truong] ? " has-error" : ""}`}>
        <label htmlFor={`tr-diem-${nhom}`}>Chọn thêm {nhan}</label>
        <select id={`tr-diem-${nhom}`} value="" onChange={(e) => {
          if (e.target.value) doi((x) => ({ ...x, [truong]: [...(nhom === "du_lich" ? x.diemDuLichIds : x.diemDungIds), e.target.value] }));
        }}>
          <option value="">+ Thêm điểm…</option>
          {chonDuoc.map((d) => <option key={d.id} value={d.id}>{d.ten}</option>)}
        </select>
        {loi[truong] && <span className="err-msg" role="alert">{loi[truong]}</span>}
        <Chips
          items={ids.map((id) => ({ key: id, nhan: diem.find((d) => d.id === id)?.ten ?? "Điểm đã xoá" }))}
          onGo={(id) => doi((x) => ({ ...x, [truong]: (nhom === "du_lich" ? x.diemDuLichIds : x.diemDungIds).filter((k) => k !== id) }))}
        />
      </div>
    </>
  );
}

function TabBangGia({ f, doi, loi }: { f: TourForm; doi: DoiFn; loi: Loi }) {
  const capNhat = (i: number, k: "tieuDe" | "moTa" | "noiDung", v: string) =>
    doi((x) => ({ ...x, bangGiaNoiDung: x.bangGiaNoiDung.map((n, j) => (j === i ? { ...n, [k]: v } : n)) }));
  return (
    <>
      <DaiNhacNoiDung />
      {f.bangGiaNoiDung.length === 0 && <div className="cms-empty"><p>Chưa có mục nào — thêm các mục nội dung giá (vd Giá bao gồm, Không bao gồm) sẽ hiện cho khách xem.</p></div>}
      {f.bangGiaNoiDung.map((n, i) => {
        const p = `bangGiaNoiDung[${i}]`;
        return (
          <div className="cms-nd" key={i}>
            <Field label="Tiêu đề *" htmlFor={`tr-nd-t-${i}`} error={loi[`${p}.tieuDe`]} hint="Tên mục, vd “Giá bao gồm”.">
              <input id={`tr-nd-t-${i}`} value={n.tieuDe} maxLength={200} onChange={(e) => capNhat(i, "tieuDe", e.target.value)} />
            </Field>
            <Field label="Tiêu đề mô tả" htmlFor={`tr-nd-m-${i}`} error={loi[`${p}.moTa`]} hint="Dòng phụ nhỏ dưới tên mục (tuỳ chọn).">
              <input id={`tr-nd-m-${i}`} value={n.moTa} maxLength={500} onChange={(e) => capNhat(i, "moTa", e.target.value)} />
            </Field>
            <Field label="Nội dung *" htmlFor={`tr-nd-n-${i}`} error={loi[`${p}.noiDung`]} hint="Mỗi dòng là một đoạn.">
              <textarea id={`tr-nd-n-${i}`} rows={4} value={n.noiDung} maxLength={5000} onChange={(e) => capNhat(i, "noiDung", e.target.value)} />
            </Field>
            <button type="button" className="admin-btn-ghost admin-btn-danger" onClick={() => doi((x) => ({ ...x, bangGiaNoiDung: x.bangGiaNoiDung.filter((_, j) => j !== i) }))}>✕ Xoá mục</button>
          </div>
        );
      })}
      <button type="button" className="admin-btn-ghost" onClick={() => doi((x) => ({ ...x, bangGiaNoiDung: [...x.bangGiaNoiDung, { tieuDe: "", moTa: "", noiDung: "" }] }))}>+ Thêm mục</button>
    </>
  );
}

// ---------- ④ Giá bán ----------
function Buoc4({ f, set, loi, nen, tour }: { f: TourForm; set: SetFn; loi: Loi; nen: Nen; tour: Tour | null }) {
  const dvChon = nen.dichVu.filter((d) => d.trangThai === "hoat_dong" || d.id === tour?.dichVu?.id);
  const lxChon = nen.loaiXe.filter((l) => l.dichVuId === f.dichVuId && (l.trangThai === "hoat_dong" || l.id === tour?.loaiXe?.id));
  const bgChon = nen.bangGia.filter((b) => b.dichVuId === f.dichVuId && b.loaiXeId === f.loaiXeId && (b.trangThai === "hoat_dong" || b.id === tour?.bangGia?.id));
  const bg = nen.bangGia.find((b) => b.id === f.bangGiaId);
  const tong = f.tuyenIds.reduce((s, id) => {
    const t = nen.tuyen.find((x) => x.id === id);
    return { nl: s.nl + (t?.tongNl ?? 0), te: s.te + (t?.tongTe ?? 0), eb: s.eb + (t?.tongEb ?? 0) };
  }, { nl: 0, te: 0, eb: 0 });
  return (
    <>
      <div className="cms-trio">
        <Field label="Loại dịch vụ *" htmlFor="tr-dv" error={loi.dichVuId}>
          <select id="tr-dv" value={f.dichVuId} onChange={(e) => { set("dichVuId", e.target.value); set("loaiXeId", ""); set("bangGiaId", ""); }}>
            <option value="">Chọn dịch vụ…</option>
            {dvChon.map((d) => <option key={d.id} value={d.id}>{d.ten}</option>)}
          </select>
        </Field>
        <Field label="Loại xe *" htmlFor="tr-lx" error={loi.loaiXeId} hint={f.dichVuId ? "Đổi dịch vụ thì loại xe bị xoá." : "Chọn dịch vụ trước."}>
          <select id="tr-lx" value={f.loaiXeId} disabled={!f.dichVuId} onChange={(e) => { set("loaiXeId", e.target.value); set("bangGiaId", ""); }}>
            <option value="">Chọn loại xe…</option>
            {lxChon.map((l) => <option key={l.id} value={l.id}>{l.ten} ({l.soCho} chỗ)</option>)}
          </select>
        </Field>
        <Field label="Bảng giá *" htmlFor="tr-bg" error={loi.bangGiaId} hint={f.loaiXeId ? "Chỉ bảng giá khớp dịch vụ và loại xe." : "Chọn loại xe trước."}>
          <select id="tr-bg" value={f.bangGiaId} disabled={!f.loaiXeId} onChange={(e) => set("bangGiaId", e.target.value)}>
            <option value="">Chọn bảng giá…</option>
            {bgChon.map((b) => <option key={b.id} value={b.id}>{b.ten} · {muaNhan(b.muaApDung)} · {ngayVN(b.tuNgay)}–{ngayVN(b.denNgay)}{hetHan(b.denNgay) ? " (hết hạn)" : ""}</option>)}
          </select>
        </Field>
      </div>
      {bg && <p className="cms-sub">Giá bán: Người lớn {vnd(bg.giaNl)} · Trẻ em {vnd(bg.giaTe)} · Em bé {vnd(bg.giaEb)}</p>}
      <Field label="Phụ thu phòng đơn (₫)" htmlFor="tr-pt" error={loi.phuThuPhongDon} hint="Từ 0, mặc định 0.">
        <input id="tr-pt" inputMode="numeric" value={f.phuThuPhongDon} style={{ maxWidth: 240 }} onChange={(e) => set("phuThuPhongDon", e.target.value)} />
      </Field>
      {f.tuyenIds.length > 0 && (
        <p className="cms-hint">Tổng giá tự cộng của các tuyến đã chọn: Người lớn {vnd(tong.nl)} · Trẻ em {vnd(tong.te)} · Em bé {vnd(tong.eb)} — số tham khảo (giá vốn từ chặng). Giá bán lấy theo bảng giá chọn ở trên, lệch vẫn lưu được.</p>
      )}
    </>
  );
}

// ---------- ⑤ Add-on + trạng thái ----------
function Buoc5({ f, set, doi, loi, nen }: { f: TourForm; set: SetFn; doi: DoiFn; loi: Loi; nen: Nen }) {
  const dvHienThi = nen.dichVu.filter((d) => d.trangThai === "hoat_dong" || f.addons.some((a) => a.dichVuId === d.id));
  return (
    <>
      <h4 className="cms-section-title">Add-on dịch vụ</h4>
      <p className="cms-hint">Tích dịch vụ kèm theo; mỗi dịch vụ tích chọn cần một bảng giá riêng của chính dịch vụ đó. Add-on chưa cộng vào giá bán ở vòng này.</p>
      {dvHienThi.length === 0 && <div className="cms-empty"><p>Chưa có dịch vụ nào — tạo ở <Link to="/admin-v2/dich-vu" className="cms-linkish">Dịch vụ</Link> trước.</p></div>}
      <ul className="cms-addon-list">
        {dvHienThi.map((d) => {
          const idx = f.addons.findIndex((a) => a.dichVuId === d.id);
          const co = idx >= 0;
          const p = `addons[${idx}]`;
          const bgChon = nen.bangGia.filter((b) => b.dichVuId === d.id && (b.trangThai === "hoat_dong" || b.id === f.addons[idx]?.bangGiaId));
          return (
            <li key={d.id}>
              <label className="cms-check">
                <input type="checkbox" checked={co} onChange={(e) => doi((x) => ({
                  ...x, addons: e.target.checked ? [...x.addons, { dichVuId: d.id, bangGiaId: "" }] : x.addons.filter((a) => a.dichVuId !== d.id),
                }))} />
                {d.ten}{d.trangThai === "ngung" && " (đã ngừng)"}
              </label>
              {co && (
                <div className={`admin-field${loi[`${p}.bangGiaId`] ? " has-error" : ""}`}>
                  <select aria-label={`Bảng giá add-on ${d.ten}`} value={f.addons[idx].bangGiaId}
                    onChange={(e) => doi((x) => ({ ...x, addons: x.addons.map((a) => (a.dichVuId === d.id ? { ...a, bangGiaId: e.target.value } : a)) }))}>
                    <option value="">Chọn bảng giá…</option>
                    {bgChon.map((b) => <option key={b.id} value={b.id}>{b.ten} · {vnd(b.giaNl)}{hetHan(b.denNgay) ? " (hết hạn)" : ""}</option>)}
                  </select>
                  {bgChon.length === 0 && <span className="cms-hint">Dịch vụ này chưa có bảng giá — <a className="cms-linkish" href="/admin-v2/bang-gia" target="_blank" rel="noopener noreferrer">tạo ở Bảng giá (mở tab mới)</a> hoặc bỏ tích nếu không dùng.</span>}
                  {loi[`${p}.bangGiaId`] && <span className="err-msg" role="alert">{loi[`${p}.bangGiaId`]}</span>}
                </div>
              )}
              {loi[`${p}.dichVuId`] && <span className="err-msg" role="alert">{loi[`${p}.dichVuId`]}</span>}
            </li>
          );
        })}
      </ul>

      <LuuTruAddon f={f} doi={doi} loi={loi} nen={nen} />

      <Field label="Trạng thái" htmlFor="tr-tt" error={loi.trangThai} hint="Xuất bản đòi đủ: tên · điểm xuất phát · ngày/đêm · tần suất · giờ khởi hành · ≥1 tuyến · dịch vụ + loại xe + bảng giá.">
        <select id="tr-tt" value={f.trangThai} style={{ maxWidth: 240 }} onChange={(e) => set("trangThai", e.target.value as TourForm["trangThai"])}>
          <option value="nhap">Nháp</option>
          <option value="da_xuat_ban">Đã xuất bản</option>
          <option value="ngung_ban">Ngừng bán</option>
        </select>
      </Field>
    </>
  );
}

// ---------- ⑤ Add-on Khách sạn & Nhà hàng (vòng 18, AC-78a) ----------
// Bảng nối riêng với add-on dịch vụ ở trên. Giá lấy thẳng từ dòng phòng/món đã chọn — không nhập lại.
// Bản ghi đã Ngừng không hiện khi tạo mới, nhưng tour đã chọn từ trước vẫn thấy giá trị hiện tại (gắn "(đã ngừng)").
function LuuTruAddon({ f, doi, loi, nen }: { f: TourForm; doi: DoiFn; loi: Loi; nen: Nen }) {
  const ksHienThi = nen.khachSan.filter((k) => k.trangThai === "hoat_dong" || f.addonLuuTru.some((a) => a.khachSanId === k.id));
  const nhHienThi = nen.nhaHang.filter((n) => n.trangThai === "hoat_dong" || f.addonLuuTru.some((a) => a.nhaHangId === n.id));

  const idxKs = (id: string) => f.addonLuuTru.findIndex((a) => a.khachSanId === id);
  const idxNh = (id: string) => f.addonLuuTru.findIndex((a) => a.nhaHangId === id);
  const loiDong = (i: number) => loi[`addonLuuTru[${i}].khachSanId`] ?? loi[`addonLuuTru[${i}].phongId`] ?? loi[`addonLuuTru[${i}].nhaHangId`] ?? loi[`addonLuuTru[${i}].monIds`];

  return (
    <>
      <h3 className="cms-section-title">Add-on Khách sạn</h3>
      {ksHienThi.length === 0 && <div className="cms-empty"><p>Chưa có khách sạn nào — tạo ở <Link to="/admin-v2/khach-san" className="cms-linkish">Khách sạn</Link> trước.</p></div>}
      <ul className="cms-add-luutru">
        {ksHienThi.map((k) => {
          const i = idxKs(k.id);
          const co = i >= 0;
          const l = loiDong(i);
          return (
            <li key={k.id}>
              <label className="cms-check">
                <input type="checkbox" checked={co} onChange={(e) => doi((x) => ({
                  ...x, addonLuuTru: e.target.checked
                    ? [...x.addonLuuTru, { khachSanId: k.id, phongId: "" }]
                    : x.addonLuuTru.filter((a) => a.khachSanId !== k.id),
                }))} />
                {k.ten}{k.trangThai === "ngung" && " (đã ngừng)"} <span className="cms-hint">{k.thanhPho}</span>
              </label>
              {co && (
                <div className={`admin-field${l ? " has-error" : ""}`}>
                  <select aria-label={`Loại phòng của ${k.ten}`} value={f.addonLuuTru[i].phongId ?? ""}
                    onChange={(e) => doi((x) => ({ ...x, addonLuuTru: x.addonLuuTru.map((a) => (a.khachSanId === k.id ? { ...a, phongId: e.target.value } : a)) }))}>
                    <option value="">Chọn loại phòng…</option>
                    {k.phongs.map((p) => <option key={p.id} value={p.id}>{p.ten} — {vnd(p.giaDem)}/đêm</option>)}
                  </select>
                  {l && <span className="err-msg" role="alert">{l}</span>}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <h3 className="cms-section-title">Add-on Nhà hàng</h3>
      {nhHienThi.length === 0 && <div className="cms-empty"><p>Chưa có nhà hàng nào — tạo ở <Link to="/admin-v2/nha-hang" className="cms-linkish">Nhà hàng</Link> trước.</p></div>}
      <ul className="cms-add-luutru">
        {nhHienThi.map((n) => {
          const i = idxNh(n.id);
          const co = i >= 0;
          const l = loiDong(i);
          const chon = f.addonLuuTru[i]?.monIds ?? [];
          return (
            <li key={n.id}>
              <label className="cms-check">
                <input type="checkbox" checked={co} onChange={(e) => doi((x) => ({
                  ...x, addonLuuTru: e.target.checked ? [...x.addonLuuTru, { nhaHangId: n.id, monIds: [] }] : x.addonLuuTru.filter((a) => a.nhaHangId !== n.id),
                }))} />
                {n.ten}{n.trangThai === "ngung" && " (đã ngừng)"} <span className="cms-hint">{n.thanhPho}</span>
              </label>
              {co && (
                <div className={`admin-field${l ? " has-error" : ""}`}>
                  <div className="cms-mon-chon" role="group" aria-label={`Món của ${n.ten}`}>
                    {n.mons.map((m) => (
                      <label key={m.id} className="cms-check">
                        <input type="checkbox" checked={chon.includes(m.id)}
                          onChange={() => doi((x) => ({ ...x, addonLuuTru: x.addonLuuTru.map((a) => (a.nhaHangId === n.id
                            ? { ...a, monIds: chon.includes(m.id) ? chon.filter((y) => y !== m.id) : [...chon, m.id] } : a)) }))} />
                        {m.ten} — {vnd(m.gia)}
                      </label>
                    ))}
                  </div>
                  {l && <span className="err-msg" role="alert">{l}</span>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="cms-hint">Tích khách sạn thì phải chọn loại phòng; tích nhà hàng thì phải chọn ít nhất một món. Giá lấy thẳng từ dòng đã chọn — không nhập lại. Chưa cộng vào giá bán ở vòng này.</p>
    </>
  );
}
