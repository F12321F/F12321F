// 把網頁版（../index.html 與圖示）複製到 www/，供 Capacitor 打包
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const app = dirname(dirname(fileURLToPath(import.meta.url)));
const src = dirname(app);
const www = join(app, "www");
rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
for (const f of ["index.html", "config.js", "manifest.webmanifest", "icons", "rates.json"]) {
  if (existsSync(join(src, f))) cpSync(join(src, f), join(www, f), { recursive: true }); // rates.json：打包當下的臺銀匯率，離線時使用
}
console.log("已複製網頁到", www);
