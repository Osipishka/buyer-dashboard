import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import order from "../src/data/order.json";

test("Загрузка страницы, стилей, шрифтов и скриптов", async ({ page }) => {
  const failures: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) {
      failures.push(response.status() + " " + response.url());
    }
  });
  page.on("requestfailed", (request) => {
    failures.push(request.url() + " " + request.failure()?.errorText);
  });
  const response = await page.goto("./");
  expect(response?.status()).toBe(200);
  await expect(page.locator(".overview")).toHaveCSS("display", "grid");
  await page.evaluate(() => document.fonts.ready.then(() => true));
  expect(
    await page.evaluate(() =>
      Array.from(document.fonts).some(
        (font) => font.family.includes("Manrope") && font.status === "loaded",
      ),
    ),
  ).toBe(true);
  await page.getByRole("button", { name: /Подобраны/ }).click();
  await expect(page.locator("tbody tr")).toHaveCount(9);
  expect(failures).toEqual([]);
});

test("Заявка, сумма и оригинал счёта", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: /853933/ })).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(10);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await expect(page.locator(".invoice strong")).toHaveText("131 786 ₽");
  let sum = 0;
  for (const item of order.items) {
    if (item.unitPriceKopecks === null) continue;
    expect(item.quantity * item.unitPriceKopecks).toBe(item.lineTotalKopecks);
    sum += item.lineTotalKopecks!;
  }
  expect(sum).toBe(order.totalKopecks);
  const event = page.waitForEvent("download");
  await page.getByText("Скачать счёт", { exact: false }).click();
  const pdf = await event;
  expect(pdf.suggestedFilename()).toBe(`Счёт-${order.number}.pdf`);
  expect(
    (await readFile(await pdf.path())).equals(
      await readFile("public/materials/invoice-demo.pdf"),
    ),
  ).toBeTruthy();
});

test("Поиск, фильтрация, плательщик и этапы", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Покупатель/ }).click();
  await expect(page.getByText(order.payer.email)).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/демо|учебн|DEMO-|вымышлен/i, { useInnerText: true });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Ждут подбора/ }).click();
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(1);
  await expect(rows).not.toContainText("₽");
  await page.getByRole("button", { name: /Все 10/ }).click();
  await page.getByRole("textbox").fill("demo-008");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("48 700 ₽");
  const demo = page.getByLabel("Сменить этап");
  await demo.selectOption("0");
  await expect(page.locator("a[download]")).toHaveCount(0);
  await expect(rows).toHaveCount(10);
  await demo.selectOption("2");
  await expect(rows.last()).toContainText("Нет в наличии");
  await demo.selectOption("3");
  await expect(page.locator(".invoice .badge")).toHaveText("Оплачен");
});

test("Выбор товара, переход по списку и позиция без цены", async ({ page }) => {
  await page.goto("./");
  await page.locator("#position-3").click();
  const details = page.locator(".details-pane:visible");
  await expect(details.locator("h3")).toHaveText(order.items[2].supplierName!);
  await expect(details.locator("dd").last()).toHaveText("4 920 ₽");
  await details.getByRole("button", { name: "Следующая позиция" }).click();
  await expect(details.locator("h3")).toHaveText(order.items[3].supplierName!);
  await expect(details.locator("dd").last()).toHaveText("4 550 ₽");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Подобрано 9 из 10" }).click();
  await expect(details.locator("h3")).toHaveText(order.items[9].clientName);
  await expect(details.locator("dd").last()).toHaveText("—");
  await expect(
    details.getByText("Позиция не включена в сумму счёта"),
  ).toBeVisible();
  await expect(page.locator(".invoice strong")).toHaveText("131 786 ₽");
});

test("Без WebGL доступна иллюстрация и информация о товаре", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: () => null,
    }),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.locator("#position-5").click();
  const details = page.locator(".details-pane:visible");
  await expect(details.locator(".studio")).toHaveCSS(
    "background-image",
    /products\/5\.webp/,
  );
  await expect(details.locator("h3")).toHaveText(order.items[4].supplierName!);
  await expect(details.locator("dd").last()).toHaveText("5 880 ₽");
});
