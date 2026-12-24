import { useEffect, useRef, useState } from "react";
import { Rotate3D, RotateCcw } from "lucide-react";
import type { mount } from "./fittings";

export function preview(id: number) {
  return `url("${process.env.NEXT_PUBLIC_BASE_PATH}/products/${id}.webp")`;
}

export function ProductView({ id }: { id: number }) {
  const element = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof mount> | null>(null);
  const pointer = useRef({ x: 0, y: 0 });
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
    if (ready) viewer.current?.show(id);
  }, [id, ready]);
  return (
    <div
      className="studio"
      style={{ backgroundImage: ready ? undefined : preview(id) }}
    >
      <canvas
        ref={element}
        aria-label="Иллюстрация товара. Для вращения используйте стрелки"
        tabIndex={ready ? 0 : -1}
        onPointerDown={(e) => {
          pointer.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          viewer.current?.rotate(
            e.clientX - pointer.current.x,
            e.clientY - pointer.current.y,
          );
          pointer.current = { x: e.clientX, y: e.clientY };
        }}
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
          <span>
            <Rotate3D size={17} /> Вращайте
          </span>
          <button
            aria-label="Вернуть исходный ракурс"
            title="Вернуть исходный ракурс"
            onClick={() => viewer.current?.show(id)}
          >
            <RotateCcw size={16} />
          </button>
        </>
      )}
    </div>
  );
}
