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
        (font) => font.family.includes("Onest") && font.status === "loaded",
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
  expect(pdf.suggestedFilename()).toBe(`Счёт-${order.invoice.number}.pdf`);
  expect(
    (await readFile(await pdf.path())).equals(
      await readFile("public/materials/invoice-demo.pdf"),
    ),
  ).toBeTruthy();
});

test("Поиск, фильтрация, плательщик и этапы", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: order.payer.name }).click();
  await expect(page.getByText(order.payer.email)).toBeVisible();
  await expect(page.getByText(order.payer.address)).toBeVisible();
  await expect(page.locator(".details p")).toHaveText(order.payer.name);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Ждут подбора/ }).click();
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(1);
  await expect(rows).not.toContainText("₽");
  await page.getByRole("button", { name: /Все 10/ }).click();
  await page.getByRole("textbox").fill("demo-008");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("48 700 ₽");
  await expect(rows).toContainText("DEMO-008");
  const demo = page.getByLabel("Сменить этап");
  await demo.selectOption("0");
  await expect(page.getByLabel("Статус оплаты (демо)")).toHaveCount(0);
  await expect(page.locator("a[download]")).toHaveCount(0);
  await expect(rows).toHaveCount(10);
  await demo.selectOption("2");
  await expect(rows.last()).toContainText("Нет в наличии");
  await demo.selectOption("3");
  await expect(page.locator(".invoice .badge span")).toHaveText("Не оплачен");
});

test("Этап заявки и оплата меняются независимо", async ({ page }) => {
  await page.goto("./");
  const stage = page.getByLabel("Сменить этап");
  const payment = page.getByLabel("Статус оплаты (демо)");
  const current = page.locator('li[aria-current="step"]');
  await expect(payment).toHaveValue(order.paymentStatus);
  await expect(page.locator(".invoice-id")).toContainText(order.invoice.number);
  await stage.selectOption("3");
  await expect(current).toContainText("Согласована");
  await expect(payment).toHaveValue("unpaid");
  await expect(page.locator(".invoice")).toContainText("начнётся после оплаты");
  await payment.selectOption("paid");
  await expect(current).toContainText("Согласована");
  await expect(page.locator(".invoice .badge span")).toHaveText("Оплачен");
  await expect(page.locator(".invoice")).toContainText("готовят к отгрузке");
  await page.getByRole("button", { name: "Просмотр счёта" }).click();
  await expect(page.locator(".pdf-window .pdf-note")).toContainText("Не оплачен");
  await page.keyboard.press("Escape");
  await stage.selectOption("2");
  await expect(payment).toHaveValue("paid");
  await payment.selectOption("unpaid");
  await expect(current).toContainText("Предложение");
  await expect(page.locator(".invoice .pdf-note")).toHaveCount(0);
  await expect(page.locator(".invoice strong")).toHaveText("131 786 ₽");
});

test("Выбор товара, переход по списку и позиция без цены", async ({ page }) => {
  await page.goto("./");
  await page.locator("#position-3").click();
  const details = page.locator(".details-pane:visible");
  await expect(details.locator("h3")).toHaveText(order.items[2].supplierName!);
  await expect(details).toContainText(order.items[2].supplierSku!);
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

test("Предпросмотр счёта показывает страницу PDF", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Просмотр счёта" }).click();
  await expect(page.getByLabel("Счёт на оплату", { exact: true })).toBeVisible({ timeout: 15000 });
});

test("План отгрузки считает будни и сохраняет состав партий", async ({ page }) => {
  await page.goto("./");
  await page.locator(".plan-open").click();
  const plan = page.getByRole("dialog", { name: "План отгрузки" });
  await plan.locator("input").fill("2026-03-13");
  await expect(plan.locator("summary strong")).toHaveText([/17.*18.*мар/, /20.*24.*мар/]);
  const groups = plan.locator("details");
  await expect(groups).toHaveCount(2);
  await expect(groups.first().locator("summary")).toContainText("7 позиций");
  await expect(groups.last().locator("summary")).toContainText("2 позиции");
  await expect(groups.first().locator("summary b")).toHaveText("65 844 ₽");
  await expect(groups.last().locator("summary b")).toHaveText("65 942 ₽");
  await groups.first().locator("summary").click();
  await expect(plan.locator(".manifest:visible")).toHaveCount(7);
  await plan.getByText("Всё вместе").click();
  await expect(groups).toHaveCount(1);
  await expect(groups.locator("summary")).toContainText("9 позиций");
  await expect(plan.locator("summary strong")).toHaveText(/20.*24.*мар/);
  await expect(plan.locator("summary b")).toHaveText("131 786 ₽");
  const downloading = page.waitForEvent("download");
  await plan.getByText("Скачать CSV").click();
  const csv = await readFile(await (await downloading).path(), "utf8");
  expect(csv.split("\r\n")).toHaveLength(11);
  expect(csv).toContain("Вне плана");
  expect(csv).toContain("2026-03-13");
  await plan.locator("input").fill("");
  await expect(plan.getByText("Скачать CSV")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(page.locator(".invoice strong")).toHaveText("131 786 ₽");
  await page.getByLabel("Сменить этап").selectOption("0");
  await expect(page.locator(".plan-open")).toHaveCount(0);
});

test("Кнопка разреза и масштаб колёсиком в обоих режимах", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  test.skip(!await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2")), "WebGL 2 недоступен");
  await page.locator("#position-3").click();
  const studio = page.locator(".studio:visible");
  const canvas = studio.locator("canvas");
  const cut = studio.getByRole("button", { name: "В разрезе" });
  const area = () => canvas.evaluate((source: HTMLCanvasElement) => {
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.drawImage(source, 0, 0, 120, 100);
    return ctx.getImageData(0, 0, 120, 100).data.filter((v, i) => i % 4 === 3 && v > 100).length;
  });
  for (const expanded of [false, true]) {
    if (expanded) await studio.getByLabel("На весь экран").click();
    await expect(cut).toBeVisible();
    expect(await cut.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
    await canvas.hover();
    const before = await area();
    expect(before).toBeGreaterThan(0);
    await page.mouse.wheel(0, -100);
    await expect.poll(area).toBeGreaterThan(before);
    await page.mouse.wheel(0, 100);
    await expect.poll(area).toBeCloseTo(before, -1);
  }
});

test("Разрез доступен для отводов, скрыт для тройника", async ({ page }) => {
  await page.goto("./");
  test.skip(!await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2")), "WebGL 2 недоступен");
  await page.locator("#position-3").click();
  const panel = page.locator(".details-pane:visible");
  const button = panel.getByRole("button", {name:"В разрезе"});
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await panel.locator("canvas").press("ArrowRight");
  await panel.getByRole("button", {name:"Вернуть исходный ракурс"}).click();
  await expect(panel.getByText("Без масштаба")).toBeVisible();
  await panel.getByRole("button", {name:"Следующая позиция"}).click();
  await panel.getByRole("button", {name:"Следующая позиция"}).click();
  await expect(button).toHaveCount(0);
});
