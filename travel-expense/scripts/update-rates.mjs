// 下載臺灣銀行牌告匯率，取出「現金賣出」價，寫入 travel-expense/rates.json
// 用法：node travel-expense/scripts/update-rates.mjs [--file 已下載的.csv]
// 匯率沒變時不改檔案（避免每天產生沒有意義的 commit）。
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "https://rate.bot.com.tw/xrt/flcsv/0/day";
const OUT = join(dirname(dirname(fileURLToPath(import.meta.url))), "rates.json");

async function getCsv() {
  const i = process.argv.indexOf("--file");
  if (i > 0) return readFileSync(process.argv[i + 1], "utf8");
  const res = await fetch(SOURCE, { headers: { "User-Agent": "travel-split-rates/1.0" } });
  if (!res.ok) throw new Error(`臺銀回應 HTTP ${res.status}`);
  return await res.text();
}

export function parseCashSell(csv) {
  const rates = {};
  for (const line of csv.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const cols = line.split(",").map(x => x.trim());
    const code = cols[0];
    if (!/^[A-Z]{3}$/.test(code)) continue; // 標題列或空白列
    const i = cols.indexOf("本行賣出");
    if (i < 0) continue;
    const cash = Number(cols[i + 1]); // 「本行賣出」後第一欄是現金，第二欄是即期
    if (cash > 0) rates[code] = cash;
  }
  return rates;
}

const rates = parseCashSell(await getCsv());
// 基本檢查：避免網站改版時寫入錯誤資料
const ok = rates.USD > 20 && rates.USD < 60 && rates.JPY > 0.1 && rates.JPY < 0.5 && Object.keys(rates).length >= 8;
if (!ok) { console.error("臺銀資料格式不如預期，不更新：", rates); process.exit(1); }

const sorted = Object.fromEntries(Object.entries(rates).sort(([a], [b]) => a.localeCompare(b)));
const prev = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : null;
if (prev && JSON.stringify(prev.rates) === JSON.stringify(sorted)) {
  console.log("匯率沒有變動，不更新。");
  process.exit(0);
}
const data = {
  source: "臺灣銀行牌告匯率",
  sourceUrl: SOURCE,
  type: "cash_sell",
  note: "1 單位外幣 = ? 新台幣（本行現金賣出）",
  fetchedAt: new Date().toISOString(),
  rates: sorted
};
writeFileSync(OUT, JSON.stringify(data, null, 2) + "\n");
console.log(`已更新 ${Object.keys(sorted).length} 種幣別：`, sorted);
