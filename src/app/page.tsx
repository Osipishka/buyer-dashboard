"use client";

import { useState } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  Clock3,
  Download,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Popover } from "radix-ui";
import order from "@/data/order.json";
import { getOrder, money, scenarios, type Item } from "@/lib/order";
import { Cargo } from "./cargo";

const { payer, invoice } = order;
const steps = ["Принята", "Подбор товаров", "Предложение", "Согласована"];

function Header() {
  return (
    <header>
      <div className="wrap flex items-center justify-between">
        <div className="flex items-center gap-3">
          <svg width="35" height="36" viewBox="0 0 36 36" aria-hidden="true">
            <path fill="#79acff" d="M1 10 18 1l17 9-17 9z" />
            <path fill="#4382ff" d="m1 14 15 8v13L1 27z" />
            <path fill="#fff" d="m35 14-15 8v13l15-8z" />
          </svg>
          <strong>Складно</strong>
          <span className="subtitle">Кабинет покупателя</span>
        </div>
        <Popover.Root>
          <Popover.Trigger className="payer">
            <Building2 size={18} />
            {payer.name}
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
              <small>{payer.note}</small>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </header>
  );
}

function Position({ item }: { item: Item }) {
  const {
    clientName,
    supplierName,
    supplierSku,
    quantity,
    unit,
    unitPriceKopecks,
    lineTotalKopecks,
    shippingEta,
  } = item;
  return (
    <tr>
      <td className="index">{String(item.id).padStart(2, "0")}</td>
      <td data-label="В заявке">{clientName}</td>
      <td data-label="Предложение">
        {supplierName ? (
          <>
            {supplierName}
            <small>{supplierSku}</small>
          </>
        ) : (
          <span className="badge amber">
            <Clock3 size={14} />
            {item.status === "pending" ? "Ждёт подбора" : "Нет в наличии"}
          </span>
        )}
      </td>
      <td data-label="Количество">
        {quantity} {unit}
      </td>
      <td data-label="Цена за ед.">
        {unitPriceKopecks === null ? "—" : money(unitPriceKopecks)}
      </td>
      <td data-label="Сумма">
        {lineTotalKopecks === null ? "—" : money(lineTotalKopecks)}
      </td>
      <td data-label="Отгрузка">
        {shippingEta ? (
          <>
            {shippingEta.split(" после")[0].replace("-", "–")}
            <small>после оплаты</small>
          </>
        ) : (
          "—"
        )}
      </td>
    </tr>
  );
}

export default function Home() {
  const [step, setStep] = useState(1);
  const [filter, setFilter] = useState(0);
  const [query, setQuery] = useState("");
  const { items, count, total, paid } = getOrder(step);
  const [title, note] = scenarios[step];
  const visible = items.filter(
    (item) =>
      (!filter || (item.status === "matched") === (filter === 1)) &&
      [item.clientName, item.supplierName, item.supplierSku]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const labels = [
    "Все",
    "Подобраны",
    step < 2 ? "Ждут подбора" : "Нет в наличии",
  ];
  const reset = () => {
    setQuery("");
    setFilter(0);
  };

  return (
    <>
      <Header />
      <main className="wrap">
        <div className="intro">
          <h1>Заявка №{order.number}</h1>
          <label className="demo">
            <SlidersHorizontal size={16} /> Демо-режим <ChevronDown size={16} />
            <select
              aria-label="Демонстрация этапов"
              value={step}
              onChange={(event) => {
                setStep(Number(event.target.value));
                reset();
              }}
            >
              {scenarios.map(([name], i) => (
                <option key={i} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="overview" aria-live="polite">
          <section className="panel progress">
            <Cargo />
            <div className="copy">
              <div className="eyebrow">Статус заявки</div>
              <h2>{title}</h2>
              <p>{note}</p>
            </div>
            <ol>
              {steps.map((label, i) => (
                <li
                  key={label}
                  aria-current={step === i ? "step" : undefined}
                  className={i < step ? "done" : i === step ? "current" : ""}
                >
                  <b>
                    {i < step ? <Check size={16} strokeWidth={3} /> : i + 1}
                  </b>
                  {label}
                </li>
              ))}
            </ol>
          </section>
          <section className="panel invoice">
            <div className="flex items-center justify-between gap-1">
              <h2>Счёт</h2>
              <span className={"badge " + (paid ? "green" : "amber")}>
                {paid ? "Оплачен" : count ? "Не оплачен" : "Готовится"}
              </span>
            </div>
            <strong>{count ? money(total) : "Сумма уточняется"}</strong>
            <p>
              {!count
                ? "Счёт появится после подбора товаров."
                : step === 1
                  ? "За 9 позиций. После подбора последней позиции сумма может измениться."
                  : "За 9 позиций. Товар без предложения в счёт не включён."}
            </p>
            {count > 0 && (
              <a
                className="download"
                href={process.env.NEXT_PUBLIC_BASE_PATH + invoice.url}
                download={invoice.filename}
              >
                <Download size={18} />
                Скачать счёт <span>PDF</span>
              </a>
            )}
            <small>
              {count ? "№ " + invoice.number + " · " : ""}Учебный, не для оплаты
            </small>
          </section>
        </div>
        <section className="panel products">
          <div className="toolbar">
            <h2>Состав заявки</h2>
            <div className="filters">
              {labels.map((label, i) => (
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
            <label className="search">
              <Search size={18} />
              <input
                aria-label="Поиск по товарам"
                placeholder="Поиск по товарам"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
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
          </div>
          <table>
            <thead>
              <tr>
                {[
                  "№",
                  "В вашей заявке",
                  "Предложение поставщика",
                  "Кол-во",
                  "Цена за ед.",
                  "Сумма",
                  "Отгрузка",
                ].map((label) => (
                  <th key={label}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <Position key={item.id} item={item} />
              ))}
            </tbody>
          </table>
          {!visible.length && (
            <div className="text-center p-8">
              Нет подходящих позиций.{" "}
              <button className="text-blue-700 underline" onClick={reset}>
                Сбросить фильтры
              </button>
            </div>
          )}
          <footer>
            Итого по всей заявке{" "}
            {count ? <strong>{money(total)}</strong> : "· Ожидаем цены"}
          </footer>
        </section>
      </main>
    </>
  );
}
