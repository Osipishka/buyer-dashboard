import { useRef, useState } from "react";
import { CalendarDays, ChevronDown, ChevronRight, Download, Truck, X } from "lucide-react";
import { type Item, money } from "@/lib/order";
import order from "@/data/order.json";
import { preview } from "./product-view";

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function workingDay(start: string, days: number) {
  const date = new Date(start + "T12:00:00");
  while (days > 0) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() % 6) days--;
  }
  return date;
}

const dates = new Intl.DateTimeFormat("ru", { day: "numeric", month: "short", year: "numeric" });
const sum = (items: Item[]) => items.reduce((total, item) => total + (item.lineTotalKopecks ?? 0), 0);

function batches(items: Item[]) {
  const groups = new Map<string, { first: number; last: number; rows: Item[] }>();
  const excluded: Item[] = [];
  for (const item of items) {
    const range = item.shippingEta?.match(/^(\d+)\s*[-–]\s*(\d+)/);
    if (!range || item.status !== "matched") {
      excluded.push(item);
      continue;
    }
    const group = groups.get(range[0]) ?? { first: +range[1], last: +range[2], rows: [] };
    group.rows.push(item);
    groups.set(range[0], group);
  }
  return { groups: Array.from(groups.values()).sort((a,b) => a.last - b.last), excluded };
}

export function ShippingPlan({ items, paid }: { items: Item[]; paid: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [payment, setPayment] = useState("");
  const [together, setTogether] = useState(false);
  const { groups, excluded } = batches(items);
  if (!groups.length) return null;
  const last = groups[groups.length - 1];
  const rows = groups.flatMap(group => group.rows);
  const plan = together ? [{first: Math.max(...groups.map(g=>g.first)), last:last.last, rows}] : groups;
  const valid = payment.length === 10 && payment >= "1900-01-01" && payment <= "9998-12-31";
  const windowText = (first:number, last:number) => valid ?
    dates.formatRange(workingDay(payment, first), workingDay(payment, last)) : "Выберите дату";
  function save() {
    const lines = [
      ["Заявка", "Дата оплаты (расчёт)", "Партия", "Отгрузка (ориентир)", "В заявке", "Товар поставщика", "Количество", "Ед.", "Сумма, руб."],
      ...plan.flatMap((group,i) => group.rows.map(item => [
        order.number, payment, i + 1, windowText(group.first,group.last), item.clientName, item.supplierName,
        item.quantity, item.unit, (item.lineTotalKopecks! / 100).toFixed(2).replace(".", ",")
      ])),
      ...excluded.map(item => [order.number, payment, "", "Вне плана", item.clientName,"",item.quantity,item.unit,""]),
    ];
    const csv = lines.map(line => line.map(cell => '"' + String(cell).replaceAll('"','""') + '"').join(";")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF", csv], {type:"text/csv;charset=utf-8"}));
    link.download = "Отгрузка-" + order.number + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return <>
    <button className="plan-open" onClick={()=>{
      if (!payment) setPayment(today());
      dialog.current?.showModal();
    }}><CalendarDays size={17}/> План отгрузки <ChevronRight size={15}/></button>
    <dialog className="plan" ref={dialog} aria-label="План отгрузки" onClick={e=>{
      if (e.target === dialog.current) dialog.current.close();
    }}>
      <div className="plan-body">
        <div className="plan-header">
          <div><small>Заявка №{order.number}</small><h2>План отгрузки</h2></div>
          <button aria-label="Закрыть план" onClick={()=>dialog.current?.close()}><X/></button>
        </div>
        <div className="plan-options">
          <label>{paid ? "Дата для расчёта" : "Если оплатить"}
            <input type="date" min="1900-01-01" max="9998-12-31" value={payment}
              onChange={event=>setPayment(event.target.value)} />
          </label>
          <div role="group" aria-label="Способ отгрузки">
            {["По готовности","Всё вместе"].map((text,i)=><button key={text} aria-pressed={together === !!i} onClick={()=>setTogether(!!i)}>{text}</button>)}
          </div>
        </div>
        <div aria-live="polite">
          <div className="plan-highlight">
            <Truck size={24}/>
            <div><small>{together ? "Общая отгрузка" : "Первая отгрузка"}</small>
              <strong>{windowText(plan[0].first, plan[0].last)}</strong>
            </div>
          </div>
          <div className="plan-bars">
            {plan.map((group,i)=><details key={group.first + "-" + together}>
              <summary>
                <span>Партия {i+1} · {group.rows.length} поз.</span>
                <b>{money(sum(group.rows))}</b><ChevronDown size={16}/>
                <div className="track">{Array.from({length:last.last},(_,day)=>
                  <i key={day} data-active={day+1>=group.first && day+1<=group.last}>{day+1}</i>)}</div>
                <small>{group.first}–{group.last} раб. дн. · {windowText(group.first,group.last)}</small>
              </summary>
              {group.rows.map(item=><div key={item.id} className="manifest">
                <i style={{backgroundImage:preview(item.id)}}/>{item.clientName}<b>{item.quantity} {item.unit}</b>
              </div>)}
            </details>)}
          </div>
        </div>
        {excluded.map(item=><p key={item.id}>Вне плана · {item.clientName} — {item.status==="pending"?"в подборе":"нет в наличии"}.</p>)}
        <p>Ориентировочные даты отгрузки со склада. Считаем будни со следующего дня после оплаты без учёта праздников. Разделение на партии нужно согласовать с поставщиком.</p>
        <div className="plan-foot"><div><small>Стоимость товаров</small><strong>{money(sum(rows))}</strong></div>
          <button className="download" disabled={!valid} onClick={save}><Download size={16}/> Скачать CSV</button>
        </div>
      </div>
    </dialog>
  </>;
}
