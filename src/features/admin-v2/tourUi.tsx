import { useEffect, useRef, type CSSProperties } from "react";
import type { DiemTrongTour, MauTuyen, MocGio, Thu } from "../../services/adminV2Api";
import { mauVar, thuNhan } from "./tuyenLogic";
import { BUOC } from "./tourLogic";

// Nhãn thanh bước đúng chữ bản thiết kế (vòng 22, AC-100). BUOC (tourLogic) giữ tên ngắn cho logic/thông báo lỗi cũ.
export const BUOC_NHAN: Record<number, string> = { 1: "Thông tin tour", 2: "Thời gian", 3: "4 Tab nội dung", 4: "Giá bán", 5: "Add-on & Trạng thái" };

// Khối giao diện dùng chung của Tour v2 (vòng 17, DESIGN-SYSTEM.md C46..C49). Chỉ lắp từ token Hệ Tuyến.

// C46 — thanh bước wizard. Bước có lỗi viền + chữ --color-danger kèm ⚠; bước đang mở aria-current="step".
export function ThanhBuoc({ buoc, daQua, loi, onChon }: { buoc: number; daQua: Set<number>; loi: Set<number>; onChon: (n: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // bước đang mở phải nằm trong tầm nhìn của dải cuộn ngang (màn hẹp)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[aria-current=step]")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [buoc]);
  return (
    <div className="cms-steps" ref={ref} role="group" aria-label="Các bước của tour">
      {BUOC.map((b) => {
        const cls = loi.has(b.n) ? "err" : b.n === buoc ? "" : daQua.has(b.n) ? "done" : "";
        return (
          <button key={b.n} type="button" className={cls} aria-current={b.n === buoc ? "step" : undefined} onClick={() => onChon(b.n)}>
            <span className="n">{loi.has(b.n) ? "⚠" : b.n}</span>{BUOC_NHAN[b.n]}
            {loi.has(b.n) && <span className="cms-sr">có lỗi</span>}
          </button>
        );
      })}
    </div>
  );
}

// C47 — chip mục đã chọn, gỡ được (onGo bỏ đi thì chip chỉ đọc)
export function Chips({ items, onGo }: { items: { key: string; nhan: string; phu?: string }[]; onGo?: (key: string) => void }) {
  if (items.length === 0) return null;
  return (
    <div className="cms-chips">
      {items.map((i) => (
        <span className="chip" key={i.key}>
          {i.nhan}{i.phu && <em>{i.phu}</em>}
          {onGo && <button type="button" className="admin-btn-ghost" aria-label={`Gỡ ${i.nhan}`} onClick={() => onGo(i.key)}>✕</button>}
        </span>
      ))}
    </div>
  );
}

export const diemChip = (d: DiemTrongTour) => ({ key: d.id, nhan: d.ten + (d.trangThai === "ngung" ? " (đã ngừng)" : ""), phu: d.tuDong ? "tự động" : undefined });

// C48 — dạng đọc: chip Thứ + tên + các mốc giờ "HH:MM — nội dung" (ghi chú trong ngoặc)
export function KhoiChangDoc({ mau, thu, ten, ngung, mocGios, anhBiaUrl, tuyenTen }: {
  mau: MauTuyen | string; thu: Thu; ten: string; ngung?: boolean; mocGios: MocGio[]; anhBiaUrl?: string | null; tuyenTen?: string;
}) {
  return (
    <div className="cms-daycard" style={{ "--route-color": mauVar(mau) } as CSSProperties}>
      <div className="cms-daycard-head">
        <span className="cms-thu"><span className="chip">{thuNhan(thu)}</span></span>
        <strong>{ten}</strong>
        {ngung && <span className="cms-muted">(đã ngừng)</span>}
        {tuyenTen && <span className="cms-muted cms-hint">{tuyenTen}</span>}
      </div>
      {anhBiaUrl && <img className="cms-daycard-img" src={anhBiaUrl} alt="" loading="lazy" />}
      {mocGios.length === 0 ? (
        <p className="cms-muted cms-used-empty">Chưa có mốc giờ nào</p>
      ) : (
        <ul className="cms-moc">
          {mocGios.map((m, i) => (
            <li key={i}><span className="gio">{m.gio}</span> — {m.hoatDong}{m.ghiChu && <span className="ghi"> ({m.ghiChu})</span>}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

// C49 — dải nhắc: bảng giá nội dung là marketing hiển thị công khai, KHÔNG phải giá vé
export function DaiNhacNoiDung() {
  return (
    <p className="cms-callout" role="note">
      Đây là bảng giá <strong>nội dung marketing</strong> hiển thị công khai — <strong>KHÔNG phải giá vé</strong>. Giá bán thật nằm ở bước Giá bán (bước 4) của wizard Tour.
    </p>
  );
}

// C49 — dạng đọc: mỗi dòng của nội dung thành một đoạn có dấu •
export function MucNoiDungDoc({ tieuDe, moTa, noiDung }: { tieuDe: string; moTa: string | null; noiDung: string }) {
  const dong = noiDung.split("\n").map((d) => d.trim()).filter(Boolean);
  return (
    <div className="cms-nd">
      <div className="tieu">{tieuDe}</div>
      {moTa && <div className="mo">{moTa}</div>}
      <ul>{dong.map((d, i) => <li key={i}>{d}</li>)}</ul>
    </div>
  );
}
