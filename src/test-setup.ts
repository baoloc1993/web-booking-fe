import "@testing-library/jest-dom/vitest";
import ResizeObserverPolyfill from "resize-observer-polyfill";

// jsdom chưa hiện thực ResizeObserver — antd (Popover/InputNumber) dùng nó nội bộ.
if (!("ResizeObserver" in globalThis)) {
  (globalThis as unknown as { ResizeObserver: typeof ResizeObserverPolyfill }).ResizeObserver =
    ResizeObserverPolyfill;
}
