import { Component, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  AWAJI, BIWA, HONSHU, LABELS, LANDMARKS, ROUTES, SHIKOKU, STATIONS, VIEW_BOX,
  closedPath, dayPath, dayText, project, routeStops, stopsOf, type TransitRoute,
} from "./transitMapData";

// Khối "Xe khách Hop-on Hop-off Nhật Bản" ngay dưới banner trang chủ (vòng 26, AC-120, DESIGN-SYSTEM.md C59) —
// theo thiết kế BA (intake/loops/l26/thiet-ke-trang-chu-BA-2026-11-15.png). Vòng 25 đây là lớp nền banner.
// Màu chỉ dùng token `--color-map-*` qua var(--…).

type RouteId = TransitRoute["id"];

interface Tip {
  id: string;
  left: number;
  top: number;
  /** tooltip hiện phía DƯỚI điểm dừng (khi điểm dừng quá sát mép trên khung bản đồ) */
  below: boolean;
}

/** chiều cao tooltip ước lượng (2 tuyến) + khoảng cách mũi — đủ để quyết lật xuống */
const TIP_SPACE = 190;
/** nửa bề rộng tối đa của tooltip (CSS max-width 260px) — kẹp ngang để không tràn mép màn nhỏ */
const TIP_HALF = 130;
const BUS_SPEED = 70;

function Bus({ token }: { token: string }) {
  return (
    <g className="transit-bus-inner">
      <rect x={-15} y={-7} width={30} height={14} rx={3.5} className="transit-bus-body" />
      <rect x={-15} y={2} width={30} height={3} style={{ fill: `var(${token})` }} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={-11 + i * 6} y={-4.5} width={4.4} height={4} rx={0.8} className="transit-bus-win" />
      ))}
      <rect x={10.5} y={-4.5} width={3} height={6} rx={0.8} className="transit-bus-win" />
    </g>
  );
}

export default function HopOnMap() {
  const hostRef = useRef<HTMLDivElement>(null);
  const trackRefs = useRef<Partial<Record<RouteId, SVGPathElement | null>>>({});
  const dayRef = useRef<SVGPathElement | null>(null);
  const busRefs = useRef<(SVGGElement | null)[]>([]);
  const [tip, setTip] = useState<Tip | null>(null);
  // Thiết kế BA mở sẵn Tuyến Cam; null = "Tất cả tuyến"
  const [routeId, setRouteId] = useState<RouteId | null>("cam");
  const [day, setDay] = useState<number | null>(null);

  const routes = useMemo(
    () => ROUTES.map((r) => ({ r, stops: routeStops(r), d: closedPath(routeStops(r).map((s) => project(...STATIONS[s].ll))) })),
    [],
  );
  const cur = routes.find((x) => x.r.id === routeId) ?? null;

  // Xe nào chạy trên đường nào: Tất cả → 3 xe vòng tuyến; chọn tuyến → 1 xe vòng tuyến; chọn ngày → 1 xe chạy chặng ngày đó
  const buses: { key: string; token: string; route: RouteId; onDay: boolean }[] = cur
    ? [{ key: `${cur.r.id}-${day ?? "vong"}`, token: cur.r.token, route: cur.r.id, onDay: day != null }]
    : routes.map(({ r }) => ({ key: `${r.id}-vong`, token: r.token, route: r.id, onDay: false }));

  // Xe chạy — dừng khi prefers-reduced-motion, khi tab ẩn, và khi môi trường không có getTotalLength (jsdom)
  useEffect(() => {
    const paths = buses.map((b) => (b.onDay ? dayRef.current : trackRefs.current[b.route] ?? null));
    if (!paths.length || paths.some((p) => !p || typeof p.getTotalLength !== "function")) return;
    const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const loop = !buses[0].onDay;
    const state = paths.map((p, i) => ({ len: p!.getTotalLength(), pos: reduce || !loop ? 0 : (i * 140) % 400 }));
    const place = (i: number) => {
      const p = paths[i]!;
      const b = busRefs.current[i];
      if (!b) return;
      const { len, pos } = state[i];
      const q = p.getPointAtLength(pos);
      // lấy mẫu ±10 đơn vị để góc xoay mượt ở khúc quặt (±1 làm xe giật góc)
      const n = p.getPointAtLength(Math.min(pos + 10, len - 0.01));
      const pp = p.getPointAtLength(Math.max(pos - 10, 0));
      const a = (Math.atan2(n.y - pp.y, n.x - pp.x) * 180) / Math.PI;
      b.setAttribute("transform", `translate(${q.x.toFixed(1)},${(q.y - 1).toFixed(1)}) rotate(${a.toFixed(1)})`);
      const inner = b.firstElementChild;
      if (inner) inner.setAttribute("transform", Math.abs(a) > 90 ? "scale(1,-1)" : "");
    };
    state.forEach((_, i) => place(i));
    if (reduce) return;
    let raf = 0;
    let last: number | null = null;
    const tick = (ts: number) => {
      const dt = last == null ? 0 : Math.min((ts - last) / 1000, 0.05);
      last = ts;
      if (!document.hidden) {
        state.forEach((s, i) => {
          s.pos += dt * BUS_SPEED;
          // vòng tuyến: chạy tiếp vòng mới; chặng một ngày: chạy lại từ đầu chặng
          if (s.pos > s.len) s.pos = loop ? s.pos - s.len : 0;
          place(i);
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // buses suy ra hoàn toàn từ routeId + day
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeId, day]);

  const show = (id: string, el: Element) => {
    const host = hostRef.current;
    if (!host) return;
    const r = el.getBoundingClientRect();
    const w = host.getBoundingClientRect();
    // chọn hướng có chỗ: lật xuống khi phía trên không đủ và phía dưới rộng hơn
    const spaceAbove = r.top - w.top;
    const spaceBelow = w.bottom - r.bottom;
    const below = spaceAbove < TIP_SPACE && spaceBelow > spaceAbove;
    const half = Math.min(TIP_HALF, Math.max(w.width / 2 - 8, 0));
    setTip({
      id,
      left: Math.min(Math.max(r.left + r.width / 2 - w.left, half + 8), Math.max(w.width - half - 8, half + 8)),
      top: below ? r.bottom - w.top - 8 : r.top - w.top + 8,
      below,
    });
  };
  const hide = () => setTip(null);

  const chonTuyen = (id: RouteId | null) => {
    hide();
    setRouteId(id);
    setDay(null);
  };
  const chonNgay = (i: number) => {
    hide();
    const boChon = day === i;
    setDay(boChon ? null : i);
    // Bố cục xếp dọc (≤1100px): bản đồ nằm TRÊN lịch nên bấm ngày xong bản đồ đã trôi khỏi màn hình (dogfood vòng 26)
    // → cuộn tới bản đồ; bỏ chọn thì không kéo trang
    const host = hostRef.current;
    if (!boChon && host && typeof matchMedia === "function" && matchMedia("(max-width: 1100px)").matches) {
      const r = host.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) {
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        host.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      }
    }
  };

  const tipStation = tip ? STATIONS[tip.id] : null;
  const tipRoutes = tip ? stopsOf(tip.id) : [];

  return (
    <section className="hopon" aria-labelledby="hopon-title">
      <div className="hopon-in">
        <div className="hopon-head">
          <h2 id="hopon-title">Xe khách Hop-on Hop-off Nhật Bản</h2>
          <ul className="hopon-perks">
            <li>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path className="hopon-ic-fill" d="M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z" />
                <path className="hopon-ic-white" d="M12 7v8M8 11h8" strokeWidth={2.2} strokeLinecap="round" />
              </svg>
              Khách lẻ vẫn khởi hành, ghép phòng miễn phí
            </li>
            <li>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path className="hopon-ic-line" d="M6 3v18" strokeWidth={2.4} strokeLinecap="round" />
                <path className="hopon-ic-fill" d="M7 4h11l-3 4 3 4H7z" />
              </svg>
              Lên xuống xe linh hoạt tại 17 điểm dừng
            </li>
            <li>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle className="hopon-ic-line" cx={12} cy={12} r={9} strokeWidth={2.2} />
                <path className="hopon-ic-line" d="M8 10h8l-2.5-2.5M16 14H8l2.5 2.5" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Chuyển tuyến tại Nagoya và Fuji
            </li>
          </ul>
        </div>

        <div className="hopon-side">
          <div className="hopon-panel" role="group" aria-label="Chọn tuyến">
            <button type="button" className="hopon-route all" aria-pressed={!cur} onClick={() => chonTuyen(null)}>
              <span className="hopon-swatch" />
              <span>
                <span className="hopon-route-name">Tất cả tuyến</span>
                <span className="hopon-route-sub">3 tuyến vòng, 17 điểm dừng</span>
              </span>
            </button>
            {routes.map(({ r }) => (
              <button
                key={r.id}
                type="button"
                className="hopon-route"
                aria-pressed={r.id === routeId}
                style={{ "--route-color": `var(${r.token})` } as CSSProperties}
                onClick={() => chonTuyen(r.id)}
              >
                <span className="hopon-swatch" />
                <span>
                  <span className="hopon-route-name">{r.title}</span>
                  <span className="hopon-route-sub">{r.sub}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="hopon-detail">
            {cur ? (
              <>
                <h3>Lịch trình {cur.r.name.toLocaleLowerCase("vi")}</h3>
                <ol className="hopon-days" style={{ "--route-color": `var(${cur.r.token})` } as CSSProperties}>
                  {cur.r.days.map((d, i) => (
                    <li key={d.d}>
                      <button type="button" className="hopon-day" aria-pressed={day === i} onClick={() => chonNgay(i)}>
                        <b>{d.d}</b>
                        <span>{dayText(d)}</span>
                      </button>
                    </li>
                  ))}
                </ol>
                <p className="hopon-hint">
                  {day == null
                    ? "Chọn một ngày để xe chạy riêng chặng đó."
                    : `Đang xem ${cur.r.days[day].d.toLocaleLowerCase("vi")} · bấm lại để xem cả tuyến.`}
                </p>
              </>
            ) : (
              <p className="hopon-hint">Chọn một tuyến để xem lịch trình từng ngày. Chạm vào điểm dừng để xem tuyến nào đi qua.</p>
            )}
          </div>
        </div>

        <div className="hopon-map" ref={hostRef} onClick={(e) => { if (!(e.target as Element).closest(".transit-stn")) hide(); }}>
          <svg viewBox={VIEW_BOX} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Bản đồ ba tuyến xe khách hop-on hop-off tại Nhật Bản">
            <g>
              <path d={closedPath(HONSHU, 0.75)} className="transit-land" />
              <path d={closedPath(SHIKOKU, 0.75)} className="transit-land" />
              <path d={closedPath(AWAJI, 0.75)} className="transit-land" />
              <path d={closedPath(BIWA, 0.75)} className="transit-lake" />
            </g>
            <g>
              {LABELS.map((l) => {
                const [x, y] = project(...l.ll);
                return (
                  <text key={l.text} x={x} y={y} textAnchor="middle" className={l.kind === "sea" ? "transit-sea" : "transit-region"}>
                    {l.text}
                  </text>
                );
              })}
              {LANDMARKS.map(([id, e, dx, dy]) => {
                const [x, y] = project(...STATIONS[id].ll);
                return (
                  <text key={id} x={x + dx} y={y + dy} textAnchor="middle" className="transit-landmark" aria-hidden="true">
                    {e}
                  </text>
                );
              })}
              <g className="transit-compass" transform="translate(895,60)" aria-hidden="true">
                <circle r={16} strokeWidth={1.2} />
                <line x1={0} y1={-10} x2={0} y2={2} strokeWidth={2} />
                <text y={-22} textAnchor="middle">N</text>
              </g>
            </g>
            <g>
              {cur && day != null && (
                <path ref={dayRef} d={dayPath(cur.r, day)} className="transit-dayhl" style={{ stroke: `var(${cur.r.token})` }} data-day={day} />
              )}
            </g>
            <g>
              {routes.map(({ r, d }) => {
                const mo = cur != null && cur.r.id !== r.id;
                return (
                  <g key={r.id} className={mo ? "transit-dim" : undefined} data-route={r.id}>
                    <path ref={(el) => { trackRefs.current[r.id] = el; }} d={d} className="transit-track" style={{ stroke: `var(${r.token})` }} />
                    {!mo && <path d={d} className="transit-flow" />}
                  </g>
                );
              })}
            </g>
            <g>
              {buses.map((b, i) => (
                <g key={b.key} ref={(el) => { busRefs.current[i] = el; }} data-bus={b.route}>
                  <Bus token={b.token} />
                </g>
              ))}
            </g>
            <g>
              {Object.entries(STATIONS).map(([id, st]) => {
                const [x, y] = project(...st.ll);
                const ls = stopsOf(id);
                const mo = cur != null && !cur.stops.includes(id);
                return (
                  <g
                    key={id}
                    className={`transit-stn${mo ? " transit-dim" : ""}`}
                    tabIndex={0}
                    role="button"
                    aria-label={st.n}
                    data-id={id}
                    transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}
                    onMouseEnter={(e) => show(id, e.currentTarget)}
                    onMouseLeave={hide}
                    onFocus={(e) => show(id, e.currentTarget)}
                    onBlur={hide}
                    onClick={(e) => { e.stopPropagation(); show(id, e.currentTarget); }}
                  >
                    {/* vùng chạm trong suốt rộng hơn chấm (ngón tay), và vòng focus bàn phím */}
                    <circle r={st.small ? 7 : 14} className="transit-hit" />
                    <circle r={16} className="transit-ring" />
                    {ls.length > 1 ? (
                      <>
                        <circle r={10.5} className="transit-dot" strokeWidth={1.5} />
                        <path d="M-6.5,0 A6.5,6.5 0 0 1 6.5,0" fill="none" strokeWidth={3.2} style={{ stroke: `var(${ls[0].token})` }} />
                        <path d="M6.5,0 A6.5,6.5 0 0 1 -6.5,0" fill="none" strokeWidth={3.2} style={{ stroke: `var(${ls[1].token})` }} />
                      </>
                    ) : (
                      <circle r={5.5} className="transit-dot" />
                    )}
                    <text x={st.l[0]} y={st.l[1]} textAnchor={st.l[2]} className={`transit-lbl${st.small ? " small" : ""}`}>
                      {st.n}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>
          <div className={`transit-tip${tip ? " show" : ""}${tip?.below ? " below" : ""}`} style={tip ? { left: tip.left, top: tip.top } : undefined} role="status" aria-live="polite">
            {tipStation && (
              <>
                <b>{tipStation.n}</b>
                <span className="jp">{tipStation.jp}</span>
                {tipRoutes.length > 1 && <div className="transit-tip-sub">Điểm chuyển tuyến</div>}
                <ul>
                  {tipRoutes.map((rt) => {
                    const ds = [...new Set(rt.days.filter((d) => d.s.includes(tip!.id)).map((d) => d.d))];
                    return (
                      <li key={rt.id} style={{ "--route-color": `var(${rt.token})` } as CSSProperties}>
                        <i />
                        {rt.name}: {ds.join(", ")}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Khối lỗi dựng (bản đồ hoặc banner) thì bỏ khối đó, phần còn lại của trang chủ vẫn dùng được (ARCHITECTURE.md §6) */
export class SectionBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn("Khối trang chủ lỗi dựng, bỏ qua khối này", err);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
