"use client";

import { useRef, useState, useLayoutEffect } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Search,
  SlidersHorizontal,
  Truck,
  X,
  CircleCheck,
  Info,
} from "lucide-react";
import { InvoicePreview } from "./invoice-preview";
import { Popover } from "radix-ui";
import order from "@/data/order.json";
import { getOrder, money, scenarios, type Item } from "@/lib/order";
import { ProductView, preview } from "./product-view";
import { ShippingPlan } from "./shipping-plan";
import { DesignPicker, OrderBreakdown, ProductSpecs, useDesign } from "./design-lab";

const { payer, invoice } = order;
const steps = ["Принята", "Подбор товаров", "Предложение", "Согласована"];

function Header({
  step,
  change,
}: {
  step: number;
  change: (step: number) => void;
}) {
  return (
    <header>
      <div className="wrap flex items-center">
        <div className="brand">
          <svg width="35" height="36" viewBox="0 0 36 36" aria-hidden="true">
            <path fill="#ff612b" d="M1 9 18 0l17 9-17 9z" />
            <path fill="#f3410b" d="M1 9l17 9v18L1 27z" />
            <path fill="#ce3100" d="M35 9l-17 9v18l17-9z" />
            <path
              fill="white"
              d="M9 13.3l9-4.8 9 4.8-7.5 4v9.2L18 28l-1.5-1.5v-9.2z"
            />
          </svg>
          Складно
        </div>
        <label className="stage-selector">
          <SlidersHorizontal size={16} /> <span>Сменить этап</span>{" "}
          <ChevronDown size={14} />
          <select
            aria-label="Сменить этап"
            value={step}
            onChange={(event) => change(Number(event.target.value))}
          >
            {scenarios.map(([name], i) => (
              <option key={i} value={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <Popover.Root>
          <Popover.Trigger className="payer">
            <Building2 size={18} />
            <span>{payer.name}</span>
            <ChevronDown size={16} />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="end"
              sideOffset={14}
              collisionPadding={12}
              className="details panel"
            >
              <h2>Реквизиты плательщика</h2>
              <p>{payer.name}</p>
              <dl>
                {Object.entries({
                  ИНН: payer.inn,
                  КПП: payer.kpp,
                  Адрес: payer.address,
                  "Эл. почта": payer.email,
                }).map(([label, value]) => (
                  <div className="flex justify-between gap-2" key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </header>
  );
}

function PaymentStatus({
  paid,
  change,
}: {
  paid: boolean;
  change: (paid: boolean) => void;
}) {
  return (
    <label className={paid ? "badge ok" : "badge"} title="Сменить статус оплаты в демо">
      <span>{paid ? "Оплачен" : "Не оплачен"}</span>
      <ChevronDown size={14} />
      <select
        aria-label="Статус оплаты (демо)"
        value={paid ? "paid" : "unpaid"}
        onChange={(event) => change(event.target.value === "paid")}
      >
        <optgroup label="Демо · статус счёта">
          <option value="unpaid">Не оплачен</option>
          <option value="paid">Оплачен</option>
        </optgroup>
      </select>
    </label>
  );
}

function Summary({
  step,
  showPending,
}: {
  step: number;
  showPending: () => void;
}) {
  const { items, count, total } = getOrder(step);
  const [paid, setPaid] = useState(order.paymentStatus === "paid");
  return (
    <section className="overview">
      <div className="status">
        <div className="title">
          <h1>Заявка №{order.number}</h1>
          {step === 1 && (
            <button
              className="pending-link"
              title="Показать позицию в подборе"
              onClick={showPending}
            >
              Подобрано {count} из {order.totalCount} <ChevronRight size={15} />
            </button>
          )}
        </div>
        <ol aria-label="Обработка заявки">
          {steps.map((label, i) => (
            <li
              className={i <= step ? "passed" : ""}
              key={label}
              aria-current={step === i ? "step" : undefined}
            >
              <b>{i < step ? <Check size={13} strokeWidth={3} /> : i + 1}</b>
              {label}
            </li>
          ))}
        </ol>
        <p key={step} aria-live="polite">
          {step === 1
            ? "Уточняем цену тройника DN160/110. Пока ничего делать не нужно."
            : scenarios[step][1]}
        </p>
        <ShippingPlan items={items} paid={paid} />
      </div>
      <section className="invoice" aria-label="Счёт и оплата">
        <div>
          {!!count && <div className="invoice-id">Счёт №{invoice.number}</div>}
          <div className="flex items-center gap-3 flex-wrap">
            <strong>{count ? money(total) : "Счёт готовится"}</strong>
            {!!count && <PaymentStatus paid={paid} change={setPaid} />}
          </div>
        </div>
        <p aria-live="polite">
          {!count
            ? "Сумма появится после подбора."
            : step === 1
              ? "За 9 позиций. Итог заявки может измениться."
              : step === 2
                ? "За 9 позиций без тройника DN160/110."
                : paid
                  ? "Оплата получена. Товары готовят к отгрузке."
                  : "Подготовка к отгрузке начнётся после оплаты."}
          {paid && !!count && <span className="pdf-note">В PDF указан статус на дату выставления.</span>}
        </p>
        {!!count && (
          <div className="bill-actions">
            <a
              className="download"
              href={process.env.NEXT_PUBLIC_BASE_PATH + invoice.url}
              download={`Счёт-${invoice.number}.pdf`}
            >
              <Download size={18} />
              Скачать счёт <span>PDF</span>
            </a>
            <InvoicePreview
              url={process.env.NEXT_PUBLIC_BASE_PATH + invoice.url}
              number={invoice.number}
              paid={paid}
            />
          </div>
        )}
      </section>
    </section>
  );
}

function Details({
  item,
  index,
  length,
  move,
  close,
}: {
  item: Item;
  index: number;
  length: number;
  move: (by: number) => void;
  close?: () => void;
}) {
  const matched = item.status === "matched";
  const pending = item.status === "pending";
  return (
    <section className="details-pane" aria-label="Предложение поставщика">
      <div className="pane-head">
        <h2>Предложение поставщика</h2>
        <div className="pager">
          <span>
            {index + 1} / {length}
          </span>
          <button
            aria-label="Предыдущая позиция"
            disabled={!index}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            aria-label="Следующая позиция"
            disabled={index === length - 1}
            onClick={() => move(1)}
          >
            <ChevronRight size={18} />
          </button>
          {close && (
            <button aria-label="Закрыть" onClick={close}>
              <X size={20} />
            </button>
          )}
        </div>
      </div>
      <div className="feature">
        <ProductView id={item.id} />
        <div
          className="product-copy"
          key={item.id + item.status}
          aria-live="polite"
        >
          <span className="match" data-status={item.status}>
            {matched ? <CircleCheck size={16} /> : pending ? <Clock3 size={16} /> : <Info size={16} />}
            {matched ? "Подобрано" : pending ? "Ждёт подбора" : "Нет в наличии"}
          </span>
          <h3>{item.supplierName ?? item.clientName}</h3>
          {process.env.NEXT_PUBLIC_DESIGN_LAB === "1" && <ProductSpecs item={item} />}
          <p>
            {item.supplierSku
              ? "Арт. " + item.supplierSku
              : pending
                ? "Предложение ещё не поступило."
                : "Поставщик подтвердил отсутствие товара."}
          </p>
        </div>
      </div>
      <div className="comparison">
        <div>
          <small>В вашей заявке</small>
          {item.clientName}
        </div>
        <ArrowRight size={20} />
        <div>
          <small>У поставщика</small>
          {item.supplierName ?? (pending ? "Ожидаем ответ" : "Нет в наличии")}
        </div>
      </div>
      <dl className="amounts" key={item.id + "-" + item.status}>
        <div>
          <dt>Количество</dt>
          <dd>
            {item.quantity} {item.unit}
          </dd>
        </div>
        <div>
          <dt>Цена за ед.</dt>
          <dd>
            {item.unitPriceKopecks === null
              ? "—"
              : money(item.unitPriceKopecks)}
          </dd>
        </div>
        <div>
          <dt>Сумма</dt>
          <dd>
            {item.lineTotalKopecks === null
              ? "—"
              : money(item.lineTotalKopecks)}
          </dd>
        </div>
      </dl>
      <div className="shipping">
        {matched ? <Truck size={20} /> : <Info size={19} />}
        {item.shippingEta
          ? "Отгрузка через " + item.shippingEta.replace("-", "–")
          : "Позиция не включена в сумму счёта"}
      </div>
    </section>
  );
}

export default function Home() {
  const design = useDesign();
  const [step, setStep] = useState(1);
  const [filter, setFilter] = useState(0);
  const [query, setQuery] = useState("");
  const [selected, select] = useState(3);
  const [mobile, setMobile] = useState(false);
  const popup = useRef<HTMLDialogElement>(null);
  const { items, count } = getOrder(step);
  const visible = items.filter(
    (item) =>
      (!filter || (item.status === "matched") === (filter === 1)) &&
      [item.clientName, item.supplierName, item.supplierSku]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const index = Math.max(
    0,
    visible.findIndex((item) => item.id === selected),
  );
  const item = visible[index];
  const highlight = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const marker = highlight.current;
    const row = item && document.getElementById("position-" + item.id);
    if (!marker || !row) return;
    const list = marker.parentElement!;
    function sync() {
      if (!marker || !row) return;
      marker.style.transform =
        "translateY(" +
        (row.getBoundingClientRect().top - list.getBoundingClientRect().top) +
        "px)";
      marker.style.height = row.offsetHeight + "px";
    }
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(list);
    observer.observe(row);
    return () => observer.disconnect();
  }, [item, query, filter, step, design]);
  function reset() {
    setQuery("");
    setFilter(0);
  }
  function choose(id: number) {
    select(id);
    if (matchMedia("(max-width: 820px)").matches) {
      setMobile(true);
      popup.current?.showModal();
      popup.current?.scrollTo(0, 0);
    }
  }
  function move(by: number) {
    const target = visible[index + by];
    if (!target) return;
    select(target.id);
    if (!mobile)
      document
        .getElementById("position-" + target.id)
        ?.scrollIntoView({ block: "nearest" });
    popup.current?.scrollTo(0, 0);
  }
  const details = { item, index, length: visible.length };
  return (
    <div data-design={design}>
      {process.env.NEXT_PUBLIC_DESIGN_LAB === "1" && <DesignPicker design={design} />}
      <Header
        step={step}
        change={(i) => {
          setStep(i);
          reset();
        }}
      />
      <main className="wrap">
        <Summary
          step={step}
          showPending={() => {
            setQuery("");
            setFilter(2);
            choose(items.find((i) => i.status === "pending")!.id);
          }}
        />
        {(design === "procurement" || design === "studio") && <OrderBreakdown items={items} />}
        <div className="workspace">
          <section className="positions">
            <h2>
              Позиции заявки <span>{items.length}</span>
            </h2>
            <label className="search">
              <Search size={18} />
              <input
                aria-label="Поиск по товарам"
                placeholder="Название или артикул"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  aria-label="Очистить поиск"
                  onClick={() => setQuery("")}
                >
                  <X size={16} />
                </button>
              )}
            </label>
            <div className="filters">
              {[
                "Все",
                "Подобраны",
                step < 2 ? "Ждут подбора" : "Нет в наличии",
              ].map((label, i) => (
                <button
                  key={i}
                  aria-pressed={i === filter}
                  onClick={() => setFilter(i)}
                >
                  {label}{" "}
                  <span>{[items.length, count, items.length - count][i]}</span>
                </button>
              ))}
            </div>
            <div className="rows">
              {item && <div ref={highlight} className="selection" />}
              <table
                aria-label="Товары из заявки"
                onKeyDown={(e) => {
                  if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
                  e.preventDefault();
                  const current = visible.findIndex(
                    (row) =>
                      "position-" + row.id === (e.target as HTMLElement).id,
                  );
                  const next =
                    visible[current + (e.key === "ArrowUp" ? -1 : 1)];
                  if (next) {
                    select(next.id);
                    document.getElementById("position-" + next.id)?.focus();
                  }
                }}
              >
                <tbody>
                  {visible.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <button
                          className="position"
                          id={"position-" + row.id}
                          aria-pressed={item.id === row.id}
                          onClick={() => choose(row.id)}
                        >
                          <span
                            className="thumb"
                            style={{ backgroundImage: preview(row.id) }}
                          />
                          <span className="name">
                            {row.clientName}
                            <small>
                              {row.quantity} {row.unit}
                              {row.supplierSku &&
                                " · Арт. " + row.supplierSku}
                            </small>
                          </span>
                          {row.lineTotalKopecks === null ? (
                            <span className="missing" data-status={row.status}>
                              {row.status === "pending"
                                ? "В подборе"
                                : "Нет в наличии"}
                            </span>
                          ) : (
                            <b>{money(row.lineTotalKopecks)}</b>
                          )}
                          <ChevronRight size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!item && (
              <div className="empty">
                Нет подходящих позиций.{" "}
                <button onClick={reset}>Сбросить фильтры</button>
              </div>
            )}
          </section>
          <div className="desktop">
            {item && !mobile ? (
              <Details {...details} move={move} />
            ) : (
              !item && (
                <div className="empty">
                  Измените запрос или выберите другой фильтр
                </div>
              )
            )}
          </div>
        </div>
      </main>
      <dialog
        aria-label="Карточка товара"
        ref={popup}
        onClose={() => setMobile(false)}
        onClick={(e) => {
          if (e.target === popup.current) popup.current?.close();
        }}
      >
        {mobile && item && (
          <Details
            {...details}
            move={move}
            close={() => popup.current?.close()}
          />
        )}
      </dialog>
    </div>
  );
}
