import { useEffect, useRef, useState } from "react";
import {
  Rotate3D,
  RotateCcw,
  Plus,
  Minus,
  Maximize,
  Minimize,
  Slice,
} from "lucide-react";
import type { mount } from "./fittings";

export function preview(id: number) {
  return `url("${process.env.NEXT_PUBLIC_BASE_PATH}/products/${id}.webp")`;
}

export function ProductView({ id }: { id: number }) {
  const element = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof mount> | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const velocity = useRef({ speed: 0, time: 0 });
  const [expanded, expand] = useState(false);
  const [cut, setCut] = useState(false);
  const canCut = [1, 2, 3, 4, 6, 8].includes(id);
  const section = canCut && cut;
  useEffect(() => {
    if (!expanded) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        expand(false);
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [expanded]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const canvas = element.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => {
      if (!canvas.clientWidth) return;
      observer.disconnect();
      if (
        !canvas.getContext("webgl2", {
          alpha: true,
          antialias: true,
          preserveDrawingBuffer: true,
        })
      )
        return;
      import("./fittings")
        .then(({ mount }) => {
          if (cancelled) return;
          viewer.current = mount(canvas);
          setReady(true);
        })
        .catch(() => setReady(false));
    });
    observer.observe(canvas);
    return () => {
      cancelled = true;
      observer.disconnect();
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, []);
  useEffect(() => {
    if (ready) viewer.current?.show(id, section);
  }, [id, ready, section]);
  useEffect(() => {
    const canvas = element.current;
    if (!ready || !canvas) return;
    function zoomWithWheel(event: WheelEvent) {
      if (!event.deltaY || event.ctrlKey || event.metaKey || !viewer.current) return;
      event.preventDefault();
      const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? 500 : 1;
      const delta = Math.max(-180, Math.min(180, event.deltaY * unit));
      viewer.current.zoom(Math.exp(-delta * 0.0018));
    }
    canvas.addEventListener("wheel", zoomWithWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", zoomWithWheel);
  }, [ready]);
  return (
    <div
      className={expanded ? "studio expanded" : "studio"}
      style={{ backgroundImage: ready ? undefined : preview(id) }}
    >
      <canvas
        ref={element}
        aria-label={section ? "Условный разрез без масштаба. Вращение стрелками" : "Иллюстрация товара. Для вращения используйте стрелки"}
        tabIndex={ready ? 0 : -1}
        onPointerDown={(e) => {
          velocity.current = { time: e.timeStamp, speed: 0 };
          viewer.current?.rotate(0, 0);
          pointer.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const v = velocity.current;
          v.speed = Math.max(
            -0.8,
            Math.min(
              0.8,
              (e.clientX - pointer.current.x) /
                Math.max(8, e.timeStamp - v.time),
            ),
          );
          v.time = e.timeStamp;
          viewer.current?.rotate(
            e.clientX - pointer.current.x,
            e.clientY - pointer.current.y,
          );
          pointer.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          if (e.timeStamp - velocity.current.time < 70)
            viewer.current?.coast(velocity.current.speed);
        }}
        onPointerCancel={() => { velocity.current.speed = 0; }}
        onKeyDown={(e) => {
          const delta: Record<string, [number, number]> = {
            ArrowLeft: [-24, 0],
            ArrowRight: [24, 0],
            ArrowUp: [0, -15],
            ArrowDown: [0, 15],
          };
          if (delta[e.key]) {
            e.preventDefault();
            viewer.current?.rotate(...delta[e.key]);
          }
        }}
      />
      {ready && (
        <>
          {canCut && <button className="cut-mode" aria-pressed={section}
            onClick={() => setCut(!cut)} title="Условный разрез, без масштаба">
            <Slice size={15}/> В разрезе
          </button>}
          {section && <small className="cut-note">Без масштаба</small>}
          <span>
            <Rotate3D size={17} /> Вращайте
          </span>
          <div className="tools3d">
            <button
              aria-label="Уменьшить"
              onClick={() => viewer.current?.zoom(0.8)}
            >
              <Minus size={16} />
            </button>
            <button
              aria-label="Приблизить"
              onClick={() => viewer.current?.zoom(1.25)}
            >
              <Plus size={16} />
            </button>
            <button
              aria-label="Вернуть исходный ракурс"
              title="Вернуть исходный ракурс"
              onClick={() => viewer.current?.show(id, section)}
            >
              <RotateCcw size={16} />
            </button>
            <button
              aria-label={expanded ? "Свернуть" : "На весь экран"}
              onClick={() => expand(!expanded)}
            >
              {expanded ? <Minimize size={16} /> : <Maximize size={16} />}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
