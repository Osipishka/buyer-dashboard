import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import order from "../src/data/order.json";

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
  expect(
    (await readFile(await pdf.path())).equals(
      await readFile("public/materials/invoice-demo.pdf"),
    ),
  ).toBeTruthy();
});

test("Поиск, фильтрация, плательщик и этапы", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Учебный покупатель/ }).click();
  await expect(page.getByText(order.payer.email)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Ждут подбора/ }).click();
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(1);
  await expect(rows).not.toContainText("₽");
  await page.getByRole("button", { name: /Все 10/ }).click();
  await page.getByRole("textbox").fill("demo-008");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("48 700 ₽");
  const demo = page.getByLabel("Демонстрация этапов");
  await demo.selectOption("0");
  await expect(page.locator("a[download]")).toHaveCount(0);
  await expect(rows).toHaveCount(10);
  await demo.selectOption("2");
  await expect(rows.last()).toContainText("Нет в наличии");
  await demo.selectOption("3");
  await expect(page.locator(".invoice .badge")).toHaveText("Оплачен");
});
