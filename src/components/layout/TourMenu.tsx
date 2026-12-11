import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Dropdown } from "antd";
import { routeColor, THU_TU_TUYEN } from "../../theme/routeColors";
import { fetchTours, type TourSummary } from "../../services/tourApi";
import { FlagUK, IconCaret } from "./icons";

const COUNTRIES = ["Nước Anh", "Pháp", "Đức", "Hà Lan", "Ý", "Nhật Bản"];

const TOUR_TYPES = [
  { id: "demotravel", label: "DemoTravel", featured: true },
  { id: "stour", label: "STour", featured: false },
  { id: "minitour", label: "MiniTour", featured: false },
];

// Short label on the strip: remove "Tuyến" since cells are narrow.
function shortRouteName(routeName: string): string {
  return routeName.replace(/^Tuyến\s+/, "");
}

export default function TourMenu({ open, overlay = false }: { open: boolean; overlay?: boolean }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Danh sách tour thật (1 tuyến = 1 tour, đúng seed hiện tại) — dùng để: (1) đưa
  // "Tuyến X" ở menu sang thẳng tour thật (không có route /booking/:slug), (2) biết
  // tuyến nào đang xem để tô active khi đang ở /tour/:id.
  const [tours, setTours] = useState<TourSummary[]>([]);
  useEffect(() => {
    fetchTours().then(setTours).catch(() => setTours([]));
  }, []);

  const currentTourId = pathname.startsWith("/tour/") ? pathname.split("/")[2] : "";
  const activeRoute = tours.find((t) => t.id === currentTourId)?.tenTuyen ?? "";

  return (
    <div
      className={["tour-menu-wrap", overlay && "is-overlay", open && "is-open"].filter(Boolean).join(" ")}
      inert={!open}
    >
      <div className="tour-menu">
        <div className="container tour-menu-inner">
          <div className="tour-menu-row1">
            <Dropdown
              trigger={["click"]}
              menu={{ items: COUNTRIES.map((name) => ({ key: name, label: name })) }}
            >
              <button type="button" className="tour-menu-country">
                <FlagUK />
                <span>Nước Anh</span>
                <span className="tour-menu-caret">
                  <IconCaret />
                </span>
              </button>
            </Dropdown>

            {TOUR_TYPES.map((type, i) => (
              <div key={type.id} className="tour-menu-type-wrap">
                {i > 0 && <span className="tour-menu-divider" aria-hidden="true" />}
                <button
                  type="button"
                  className={type.featured ? "tour-menu-type is-accent" : "tour-menu-type"}
                >
                  {type.label}
                </button>
              </div>
            ))}
          </div>

          <div className="tour-menu-row2">
            {THU_TU_TUYEN.map((routeName) => {
              const isActive = activeRoute === routeName;
              return (
                <button
                  key={routeName}
                  type="button"
                  className={isActive ? "tour-menu-route is-active" : "tour-menu-route"}
                  style={{ "--route-color": routeColor(routeName) } as React.CSSProperties}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => {
                    const found = tours.find((t) => t.tenTuyen === routeName);
                    if (found) navigate(`/tour/${found.id}`);
                  }}
                >
                  Tuyến {shortRouteName(routeName)}
                </button>
              );
            })}
          </div>
        </div>
        </div>
      </div>
  );
}
