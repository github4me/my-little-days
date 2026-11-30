import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const origin = "http://127.0.0.1:41907";
const root = resolve(process.env.BROWSER_EXPORT_DIR ?? "dist-web");
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
    const path = resolve(root, "." + pathname);
    await route.fulfill({
      body: await readFile(path),
      contentType: path.endsWith(".js")
        ? "application/javascript"
        : path.endsWith(".html")
          ? "text/html"
          : "application/octet-stream",
    });
  });
  await page.addInitScript(() => {
    localStorage.setItem("little-days-v1-language", "zh");
    if (localStorage.getItem("little-days-v1")) return;
    localStorage.setItem(
      "little-days-v1",
      JSON.stringify({
        schemaVersion: 1,
        profile: { name: "小雨", birthDate: "", sex: "unspecified" },
        entries: [],
      }),
    );
  });
  await page.goto(origin);
  const button = (name) => page.getByRole("button", { name, exact: true });
  const tab = (name) => page.getByRole("tab", { name, exact: true });
  const profileName = () =>
    page.getByRole("textbox", { name: "宝宝名字", exact: true });
  async function openChildProfile(name) {
    await tab("我的").click();
    await button("展开孩子管理").click();
    await button(`展开${name}的档案`).click();
  }

  await button("睡了").click();
  await button("醒了").waitFor();
  await tab("我的").click();
  assert.equal(await button("展开宝宝档案").count(), 0);
  await button("展开孩子管理").click();
  const addButton = button("添加孩子");
  const firstProfile = button("展开小雨的档案");
  assert.ok(
    (await addButton.boundingBox()).y < (await firstProfile.boundingBox()).y,
  );
  assert.equal(
    await firstProfile.evaluate(
      (element) => getComputedStyle(element.parentElement).borderTopWidth,
    ),
    "1px",
  );
  await addButton.click();
  await profileName().fill("小晴");
  await button("保存档案").click();
  await button("展开小晴的档案").click();
  assert.equal(await profileName().inputValue(), "小晴");
  await profileName().fill("晴晴");
  await button("收起小晴的档案").click();
  await button("展开小晴的档案").click();
  assert.equal(await profileName().inputValue(), "晴晴");
  await button("保存档案").click();
  await button("收起晴晴的档案").waitFor();

  await tab("今天").click();
  await button("切换孩子 · 小雨").waitFor();
  await openChildProfile("晴晴");
  assert.equal(await button("查看记录").count(), 0);
  assert.equal(await page.getByText("当前查看", { exact: true }).count(), 0);
  await tab("今天").click();
  await button("切换孩子 · 小雨").click();
  await button("切换到 晴晴").click();
  await button("切换孩子 · 晴晴").waitFor();
  await button("睡了").click();
  await button("醒了").waitFor();

  await page.reload();
  await button("切换孩子 · 晴晴").click();
  await button("切换到 小雨").click();
  await button("切换孩子 · 小雨").waitFor();
  await button("醒了").waitFor();

  await openChildProfile("晴晴");
  await button("不显示 晴晴").click();
  await button("确认不显示 晴晴").click();
  await page.getByRole("alert").getByText("请先结束这个孩子的计时。").waitFor();
  await button("取消").click();
  await tab("今天").click();
  await button("切换孩子 · 小雨").click();
  await button("切换到 晴晴").click();
  await button("切换孩子 · 晴晴").waitFor();
  await button("醒了").click();
  await button("睡了").waitFor();
  await button("切换孩子 · 晴晴").click();
  await button("切换到 小雨").click();
  await button("切换孩子 · 小雨").waitFor();
  await button("醒了").waitFor();

  await openChildProfile("晴晴");
  await button("不显示 晴晴").click();
  await button("确认不显示 晴晴").click();
  await button("展开已隐藏的孩子").waitFor();
  assert.equal(
    await page.getByRole("button", { name: /晴晴的档案/ }).count(),
    0,
  );
  assert.equal(await button("重新显示 晴晴").count(), 0);
  await button("展开已隐藏的孩子").click();
  await button("重新显示 晴晴").waitFor();

  await tab("今天").click();
  await button("醒了").click();
  await button("睡了").waitFor();
  await openChildProfile("小雨");
  await button("不显示 小雨").click();
  await button("确认不显示 小雨").click();
  await page.getByRole("heading", { name: "暂无启用的孩子档案" }).waitFor();

  await page.reload();
  await page.getByRole("heading", { name: "暂无启用的孩子档案" }).waitFor();
  await button("孩子管理").click();
  await button("展开已隐藏的孩子").click();
  await button("重新显示 小雨").click();
  await button("关闭").click();
  await tab("今天").click();
  await page.getByRole("heading", { name: /小雨/ }).waitFor();
  await button("睡了").waitFor();

  // Permanent removal: a hidden child is removed without being shown again,
  // and only after the destructive confirmation is accepted.
  await tab("我的").click();
  await button("展开孩子管理").click();
  await button("展开已隐藏的孩子").click();
  let prompt = "";
  page.once("dialog", (dialog) => {
    prompt = dialog.message();
    void dialog.dismiss();
  });
  await button("移除 晴晴").click();
  assert.match(prompt, /永久删除/);
  await button("重新显示 晴晴").waitFor();
  page.once("dialog", (dialog) => void dialog.accept());
  await button("移除 晴晴").click();
  await button("移除 晴晴").waitFor({ state: "detached" });
  assert.equal(await button("重新显示 晴晴").count(), 0);
  assert.equal(
    await page.evaluate(
      () =>
        Object.keys(localStorage).filter((key) => key.includes("child:"))
          .length,
    ),
    0,
  );

  // Removing the original and last child leaves the empty state, and a
  // restart never recreates an empty profile in its place.
  await button("展开小雨的档案").click();
  page.once("dialog", (dialog) => void dialog.accept());
  await button("移除 小雨").click();
  await page.getByRole("heading", { name: "暂无启用的孩子档案" }).waitFor();
  await page.reload();
  await page.getByRole("heading", { name: "暂无启用的孩子档案" }).waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
