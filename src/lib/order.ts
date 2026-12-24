import order from "@/data/order.json";

const plurals = new Intl.PluralRules("ru");
export function positionCount(count: number) {
  const form = plurals.select(count);
  return count + " " + (form === "one" ? "позиция" : form === "few" ? "позиции" : "позиций");
}

export const scenarios = [
  [
    "Заявка принята",
    "Получили список из 10 позиций. Дальше проверим цены у поставщиков. От вас пока ничего не требуется.",
  ],
  [
    "Подбираем товары",
    "Подобрали 9 из 10 позиций. Уточняем цену и наличие тройника DN160/110. Пока ничего делать не нужно.",
  ],
  [
    "Предложение готово",
    "Тройника DN160/110 нет в наличии. Проверьте 9 предложенных позиций и скачайте счёт для согласования.",
  ],
  [
    "Заявка согласована",
    "Вы согласовали 9 позиций. Оплата получена, поставщики готовят товары к отгрузке.",
  ],
];

const formatter = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: order.currency,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const money = (kopecks: number) => formatter.format(kopecks / 100);

export function getOrder(step: number) {
  const items = order.items.map((item) => {
    if (step === 0)
      return {
        ...item,
        supplierName: null,
        supplierSku: null,
        unitPriceKopecks: null,
        lineTotalKopecks: null,
        shippingEta: null,
        status: "pending",
      };
    if (item.status === "pending" && step >= 2)
      return { ...item, status: "unavailable" };
    return item;
  });
  const count = items.filter((item) => item.status === "matched").length;
  const total = items.reduce(
    (sum, item) => sum + (item.lineTotalKopecks ?? 0),
    0,
  );
  return { items, count, total, paid: step === 3 };
}

export type Item = ReturnType<typeof getOrder>["items"][number];
