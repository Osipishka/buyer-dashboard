import { useSyncExternalStore } from "react";
import { Boxes, ChartNoAxesCombined, Cuboid, PanelsTopLeft } from "lucide-react";
import { money, positionCount, type Item } from "@/lib/order";
import "./design-lab.css";

const designs = [
  ["industrial", "Инженерный", Boxes],
  ["studio", "Студия", Cuboid],
  ["procurement", "Закупки", ChartNoAxesCombined],
  ["original", "Исходный", PanelsTopLeft],
] as const;

function subscribe(refresh: () => void) {
  window.addEventListener("hashchange", refresh);
  return () => window.removeEventListener("hashchange", refresh);
}
function current() {
  return designs.find(([key]) => location.hash === "#" + key)?.[0] ?? "original";
}
export function useDesign() {
  const design = useSyncExternalStore(subscribe, current, () => "original");
  return process.env.NEXT_PUBLIC_DESIGN_LAB === "1" ? design : "original";
}

export function DesignPicker({ design }: { design: string }) {
  return <nav className="lab" aria-label="Варианты дизайна">
    {designs.map(([key, title, Icon], i) =>
      <a key={key} href={"#" + key} aria-current={key === design ? "true" : undefined}>
        <Icon size={15}/><b>0{i + 1}</b>{title}
      </a>)}
  </nav>;
}

export function ProductSpecs({ item }: {item: Item}) {
  const name = item.clientName;
  const specs = [
    ["Диаметр", name.match(/(?:DN|Ду)\s*\d+(?:\/\d+)?/)?.[0]],
    ["Угол", name.match(/\d+°/)?.[0]],
    ["Длина", name.match(/\d+ м(?=$|[ ,])/)?.[0]],
    ["Класс", name.match(/SN\d+/)?.[0]],
  ];
  return <div className="lab-specs">{specs.map(([label, value]) => value &&
    <div key={label}><small>{label}</small><b>{value}</b></div>)}</div>;
}

export function OrderBreakdown({items}: {items: Item[]}) {
  const groups = new Map<string, Item[]>();
  for (const row of items) {
    const label = row.shippingEta?.replace(" после оплаты","").replace("-","–") ??
      (row.status === "pending" ? "В подборе" : "Нет в наличии");
    groups.set(label, [...(groups.get(label) ?? []), row]);
  }
  const total = items.reduce((n, row) => n + (row.lineTotalKopecks ?? 0), 0);
  return <section className="breakdown" aria-label="Отгрузка после оплаты">
    <h2>Отгрузка <small>после оплаты</small></h2>
    {Array.from(groups, ([label, rows]) => {
      const amount = rows.reduce((n,row) => n + (row.lineTotalKopecks ?? 0), 0);
      return <div key={label}>
        <div>{label} · {positionCount(rows.length)}<b>{rows[0].shippingEta ? money(amount) : "Без суммы"}</b></div>
        <div className="share"><i style={{width: total ? 100*amount/total+"%" : "0%"}}/></div>
      </div>;
    })}
  </section>;
}
