import { useId, useRef, useState } from "react";
import { uploadAnh } from "../../services/adminV2Api";
import { useGhi } from "./cmsUi";

// C52 — Ô upload viền đứt dùng chung (vòng 22, AC-101). Thay MỌI ô chọn tệp mặc định của trình duyệt.
// Bấm hoặc kéo-thả; xem trước + ✕ bỏ; "Đang tải…"; lỗi tiếng Việt ngay dưới ô.
//
// Hợp đồng với form (challenge pha I vòng 22): kéo-thả và ✕ KHÔNG phát sự kiện `change` nên `onChange` của <form> không
// bắt được. Vì vậy ô tự gọi `onDoi(urls)` mỗi lần danh sách ảnh đổi, và form PHẢI `setDirty(true)` trong `onDoi`.
// `onDangTai(±1)` báo từng ảnh bắt đầu (+1) / xong (-1) để form đếm CHUNG số ảnh đang lên và khoá nút Lưu khi > 0.

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,.heic,.heif";
const ACCEPT_GIAY_TO = `${ACCEPT},application/pdf,.pdf`;
const laPdf = (u: string) => /\.pdf($|\?)/i.test(u);

export type OUploadProps = {
  id?: string;
  nhan: string;            // nhãn phía trên ô ("Hình ảnh bìa")
  chu: string;             // chữ trong ô ("Upload ảnh bìa")
  icon?: string;           // mặc định 📎
  nhieu?: boolean;         // true: nhiều ảnh (lưới); false: một ảnh
  urls: string[];          // giá trị hiện tại (một ảnh → mảng 0/1 phần tử)
  onDoi: (urls: string[]) => void;
  onDangTai: (delta: 1 | -1) => void;
  onChonFile?: (tenFile: string) => void; // vòng 28: báo tên file gốc sau khi tải lên xong (form slide điền sẵn "Tên ảnh")
  batBuoc?: boolean;       // dấu * đỏ ở nhãn
  gopY?: string;           // dòng gợi ý xám dưới ô (vd "575 × 602")
  giayTo?: boolean;        // vòng 30: ô giấy tờ (Giấy đăng kiểm Xe) nhận thêm PDF; PDF hiện thành liên kết thay vì ảnh xem trước
  choDan?: boolean;        // giữ lối "hoặc dán đường dẫn ảnh" (Tour — 32 tour cũ trỏ ảnh link ngoài)
};

export default function OUpload({ id, nhan, chu, icon = "📎", nhieu = false, urls, onDoi, onDangTai, onChonFile, batBuoc, gopY, giayTo, choDan }: OUploadProps) {
  const auto = useId();
  const inputId = id ?? `up-${auto}`;
  const ghi = useGhi();
  const [loi, setLoi] = useState<string[]>([]);
  const [dang, setDang] = useState(0);
  const [keo, setKeo] = useState(false);
  const [hong, setHong] = useState<Set<string>>(new Set());
  const [tenFile, setTenFile] = useState<Record<string, string>>({}); // url → tên file gốc (chỉ biết với file vừa tải ở phiên này)
  const [moDan, setMoDan] = useState(false);
  const [dan, setDan] = useState("");
  // urls đổi trong lúc đang tải nhiều tấm: luôn cộng vào bản MỚI NHẤT, không phải bản lúc bắt đầu chọn
  const urlsRef = useRef(urls);
  urlsRef.current = urls;

  async function len(files: File[]) {
    if (!files.length) { setLoi(["Không đọc được file"]); return; }
    const ds = nhieu ? files : files.slice(0, 1);
    setLoi(!nhieu && files.length > 1 ? ["Ô này chỉ nhận 1 ảnh — đã lấy ảnh đầu tiên"] : []);
    setDang((n) => n + ds.length);
    const loiMoi: string[] = [];
    for (const f of ds) {
      onDangTai(1);
      const r = await ghi(() => uploadAnh(f, giayTo));
      onDangTai(-1);
      setDang((n) => n - 1);
      if (r.ok) { setTenFile((m) => ({ ...m, [r.value]: f.name })); onDoi(nhieu ? [...urlsRef.current, r.value] : [r.value]); onChonFile?.(f.name); }
      else loiMoi.push(ds.length > 1 ? `${f.name}: ${r.error.message}` : r.error.message);
    }
    if (loiMoi.length) setLoi(loiMoi);
  }

  function chon(e: React.ChangeEvent<HTMLInputElement>) {
    const f = Array.from(e.target.files ?? []);
    e.target.value = "";
    void len(f);
  }

  function tha(e: React.DragEvent) {
    e.preventDefault();
    setKeo(false);
    void len(Array.from(e.dataTransfer.files));
  }

  function bo(i: number) {
    onDoi(urls.filter((_, j) => j !== i));
  }

  function xacNhanDan() {
    const u = dan.trim();
    if (!u) { setLoi(["Nhập đường dẫn ảnh rồi bấm Dùng"]); return; }
    if (!/^(https?:\/\/|\/uploads\/)/i.test(u)) { setLoi(["Đường dẫn ảnh phải bắt đầu bằng http:// hoặc https://"]); return; }
    setLoi([]);
    onDoi(nhieu ? [...urls, u] : [u]);
    setDan("");
    setMoDan(false);
  }

  const coAnh = urls.length > 0;
  return (
    <div className={`admin-field cms-upload-field${batBuoc ? " is-required" : ""}`}>
      <span className="cms-upload-nhan" id={`${inputId}-nhan`}>{nhan}</span>

      {coAnh && (
        <ul className={`cms-up-grid${nhieu ? " nhieu" : ""}`}>
          {urls.map((u, i) => (
            <li className="cms-up-thumb" key={`${u}-${i}`}>
              {laPdf(u)
                ? <a className="cms-linkish cms-up-pdf" href={u} target="_blank" rel="noreferrer">📄 {tenFile[u] ?? "Xem file PDF"}</a>
                : hong.has(u)
                ? <span className="cms-up-hong">Không tải được ảnh</span>
                : <img src={u} alt={nhieu ? `${nhan} ${i + 1}` : nhan} onError={() => setHong((s) => new Set(s).add(u))} />}
              <button type="button" className="cms-thumb-x" aria-label={nhieu ? `Bỏ ảnh ${i + 1}` : `Bỏ ${nhan.toLowerCase()}`} onClick={() => bo(i)}>✕</button>
            </li>
          ))}
        </ul>
      )}

      {(nhieu || !coAnh) && (
        <label
          htmlFor={inputId}
          className={`cms-upload-box${keo ? " is-drag" : ""}${dang > 0 ? " is-busy" : ""}`}
          onDragOver={(e) => { e.preventDefault(); setKeo(true); }}
          onDragLeave={() => setKeo(false)}
          onDrop={tha}
        >
          <input id={inputId} type="file" className="cms-upload-input" accept={giayTo ? ACCEPT_GIAY_TO : ACCEPT} multiple={nhieu} onChange={chon} aria-labelledby={`${inputId}-nhan`} />
          {dang > 0 ? <span role="status">Đang tải…</span> : <span><span aria-hidden="true">{icon}</span> {chu}</span>}
        </label>
      )}

      {gopY && <span className="cms-hint">{gopY}</span>}

      {choDan && (
        <div className="cms-up-dan">
          {!moDan
            ? <button type="button" className="cms-linkish cms-up-dan-nut" onClick={() => setMoDan(true)}>hoặc dán đường dẫn ảnh</button>
            : (
              <>
              <div className="cms-inline">
                <input
                  type="url" inputMode="url" placeholder="https://…" aria-label={`Đường dẫn ${nhan.toLowerCase()}`} value={dan}
                  onChange={(e) => setDan(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); xacNhanDan(); } }}
                />
                <button type="button" className="admin-btn-ghost" onClick={xacNhanDan}>Dùng</button>
              </div>
              {dan.trim() !== "" && <span className="cms-hint">Bấm “Dùng” (hoặc Enter) để áp dụng đường dẫn — chưa bấm thì ảnh chưa được chọn</span>}
              </>
            )}
        </div>
      )}

      {loi.map((m) => <div className="cms-photo-err" role="alert" key={m}>{m}</div>)}
    </div>
  );
}
