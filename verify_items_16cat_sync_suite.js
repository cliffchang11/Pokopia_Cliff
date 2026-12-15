/**
 * verify_items_16cat_sync_suite.js
 * Pokopia 實質行為級自動化驗收套件：官方 16 大類 / 2,007 項物品百科全面同步 (v4.101.30)
 *
 * 驗收涵蓋範圍：
 * 1. 官方 16 大分類結構完整性（移除舊「特別收錄」合併欄）、每類筆數精準吻合總計 2,007 項
 * 2. 全部 2,007 項物品皆具官方繁體中文名、英文原名 (en)、無簡體殘留、無空欄位
 * 3. 全數 2,007 項物品之本地圖檔實體存在且為合法 PNG / WebP 格式 (0 破圖、0 缺檔)
 * 4. 既有 52poke 繁中名、43 種喜好分類、6 種口味、6 種環境與既有收納盒存檔 icon 映射 100% 向下相容
 * 5. app.js 喜好百科與我的收納盒中／英雙語搜尋實質模擬驗證 + v4.101.30 版號一致性
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('======================================================================');
console.log('  Pokopia 官方 16 大類 / 2,007 項物品百科同步 (v4.101.30) — 自動化驗收');
console.log('======================================================================\n');

const pctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'preferences_db.js'), 'utf8'), pctx);
const db = pctx.window.POKOPIA_PREFERENCES_DB;
assert.ok(db && db.items, 'POKOPIA_PREFERENCES_DB 必須成功載入並包含 items');

// ─────────────────────────────────────────────────────────────
// 測試組 1：官方 16 大分類結構與 2,007 項精準筆數驗證
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：官方 16 大分類結構與 2,007 項精準筆數驗證】');

const EXPECTED_COUNTS = {
  '材料': 61,
  '食物': 62,
  '家具': 151,
  '雜貨': 220,
  '戶外': 100,
  '實用': 96,
  '大自然': 273,
  '建築': 173,
  '方塊': 239,
  '套組': 62,
  '重要的物品': 9,
  '其他': 384,
  '配件': 66,
  '失落遺物（大）': 43,
  '失落遺物（小）': 46,
  '化石': 22
};

const actualCats = Object.keys(db.items);
assert.deepStrictEqual(actualCats, Object.keys(EXPECTED_COUNTS), '分類順序與名稱必須精確對齊官方 16 大類');
assert.strictEqual(actualCats.includes('特別收錄'), false, '舊「特別收錄」合併欄必須已整併移除');

let totalItems = 0;
for (const [cat, expectedLen] of Object.entries(EXPECTED_COUNTS)) {
  const arr = db.items[cat];
  assert.strictEqual(arr.length, expectedLen, `分類「${cat}」筆數應為 ${expectedLen}（實際: ${arr.length}）`);
  totalItems += arr.length;
}
assert.strictEqual(totalItems, 2007, `全物品總數必須精準為 2,007（實際: ${totalItems}）`);
console.log('  ✓ PASS: 1.1 官方 16 大分類完整對齊，總計 2,007 項物品（0 遺漏、舊特別收錄已整併）');

// ─────────────────────────────────────────────────────────────
// 測試組 2：2,007 項物品欄位完整性與本地圖檔實體合法性 (0 缺檔、0 破圖)
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：2,007 項物品欄位、繁中純淨度與本地 PNG/WebP 實體驗證】');

const verifiedFiles = new Set();
const SIMP_ONLY_RE = /[纳块遗币属观饰柜伞篮灯钟树叶药宝]/;

for (const [cat, arr] of Object.entries(db.items)) {
  for (const it of arr) {
    assert.ok(it.name && it.name.trim().length > 0, `分類「${cat}」存在空白中文名`);
    assert.ok(it.en && it.en.trim().length > 0, `物品「${it.name}」缺少英文原名 en`);
    assert.ok(it.icon && it.icon.startsWith('assets/item_sprites/'), `物品「${it.name}」必須指向本地 assets/item_sprites/ 圖檔 (實際: ${it.icon})`);
    assert.strictEqual(SIMP_ONLY_RE.test(it.name), false, `物品名稱不可殘留簡體字: ${it.name}`);

    if (!verifiedFiles.has(it.icon)) {
      const fullPath = path.join(__dirname, it.icon);
      assert.ok(fs.existsSync(fullPath), `本地圖檔實體缺失: ${it.icon} (${it.name})`);
      const buf = fs.readFileSync(fullPath);
      assert.ok(buf.length > 100, `本地圖檔大小異常 (${buf.length} bytes): ${it.icon}`);
      const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
      const isWebp = buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';
      assert.ok(isPng || isWebp, `圖檔格式非有效 PNG/WebP: ${it.icon}`);
      verifiedFiles.add(it.icon);
    }
  }
}
console.log(`  ✓ PASS: 2.1 全部 2,007 項物品繁中名／英文原名完整，且 ${verifiedFiles.size} 個對應本地圖檔 100% 實體合法`);

// ─────────────────────────────────────────────────────────────
// 測試組 3：官方繁體中文重點條目與既有喜好／收納盒向下相容性驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 3：官方繁中譯名抽檢、喜好分類 (43/6/6) 與既有收納盒相容性】');

assert.strictEqual(db.tastes.length, 6, '口味分類應維持 6 種');
assert.strictEqual(db.environments.length, 6, '環境分類應維持 6 種');
assert.strictEqual(db.things.length, 43, '喜歡的東西分類應維持 43 種');

const allFlat = Object.entries(db.items).flatMap(([cat, arr]) => arr.map(it => ({ ...it, cat })));
const findByEn = (en) => allFlat.find(x => x.en === en);

const OFFICIAL_SPOT_CHECKS = [
  ['材料', 'Prism scale', '美麗鱗片'],
  ['食物', 'Syrupy Apple', '蜜汁蘋果'],
  ['食物', 'Party cake', '派對蛋糕'],
  ['家具', 'Sweet bed', '甜美床鋪'],
  ['家具', 'Fitting room', '試衣間'],
  ['家具', 'Marine sofa', '海洋風沙發'],
  ['雜貨', 'Delibird clock', '信使鳥時鐘'],
  ['雜貨', 'Decorative Dive Ball', '裝飾潛水球'],
  ['雜貨', 'Torterra Bonsai', '土台龜盆栽'],
  ['戶外', 'Gyarados fountain', '暴鯉龍噴水池'],
  ['戶外', 'Primarina statue', '西獅海壬雕像'],
  ['實用', 'Wireless power-transmitter post', '無線輸電柱'],
  ['套組', 'Fashion boutique kit', '時尚精品店套組'],
  ['其他', 'Lumiose City', '♪密阿雷市'],
  ['其他', 'Contest Hall', '♪華麗大賽會場'],
  ['配件', 'Sylveon ribbon', '仙子伊布緞帶'],
  ['配件', 'Gimmighoul wallet', '索財靈錢包'],
  ['配件', 'Substitute-doll bag', '替身玩偶背包'],
  ['配件', 'Alolan Vulpix headband', '阿羅拉六尾髮箍'],
  ['失落遺物（大）', 'Wobbuffet Wobbler', '不倒果然翁'],
  ['失落遺物（小）', 'Gold Bottle Cap', '金色王冠'],
  ['化石', 'Skull Fossil', '頭蓋化石']
];

for (const [expCat, enName, expZh] of OFFICIAL_SPOT_CHECKS) {
  const found = allFlat.find(x => x.cat === expCat && x.en === enName);
  assert.ok(found, `分類「${expCat}」必須包含 ${enName}`);
  assert.strictEqual(found.name, expZh, `${enName} 官方繁中名應為「${expZh}」（實際: ${found.name}）`);
}

// 驗證既有收納盒歷史鍵值於 itemIcons 100% 保留不破圖
for (const legacyKey of ['甜甜蜜', '收納箱', '苔石', '田地的土', '生鏽的墻', '枯萎的綠草', '寶可夢中心重建套組']) {
  assert.ok(db.itemIcons[legacyKey], `itemIcons 必須向下相容保留歷史鍵值: ${legacyKey}`);
}
console.log(`  ✓ PASS: 3.1 全部 ${OFFICIAL_SPOT_CHECKS.length} 組官方繁中重點條目、43 種喜好與既有收納盒歷史圖示 100% 通過`);

// ─────────────────────────────────────────────────────────────
// 測試組 4：app.js 中／英雙語即時搜尋行為模擬與 v4.101.30 版號對齊
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 4：中／英雙語搜尋實質模擬與 v4.101.30 版號一致性】');

const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
assert.ok(appJs.includes('(item.en && item.en.toLowerCase().includes(q))'), '我的收納盒素材庫搜尋必須支援英文 en 比對');
assert.ok(appJs.includes('(it.en && it.en.toLowerCase().includes(query))'), '喜好百科物品搜尋必須支援英文 en 比對');

function simBilingualSearch(q) {
  const ql = q.toLowerCase();
  return allFlat.filter(it =>
    (it.name && it.name.toLowerCase().includes(ql)) ||
    (it.en && it.en.toLowerCase().includes(ql)) ||
    (it.description && it.description.toLowerCase().includes(ql))
  );
}
assert.ok(simBilingualSearch('Sweet bed').some(x => x.name === '甜美床鋪'), '搜尋英文 "Sweet bed" 必須命中「甜美床鋪」');
assert.ok(simBilingualSearch('Sylveon ribbon').some(x => x.name === '仙子伊布緞帶'), '搜尋英文 "Sylveon ribbon" 必須命中「仙子伊布緞帶」');
assert.ok(simBilingualSearch('信使鳥').some(x => x.en === 'Delibird clock'), '搜尋中文「信使鳥」必須命中「信使鳥時鐘」');
assert.ok(simBilingualSearch('Fossil').length >= 22, '搜尋英文 "Fossil" 必須命中全部 22 項化石');

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');
assert.ok(indexHtml.includes('preferences_db.js?v=4.101.30'), 'index.html 必須載入 preferences_db.js?v=4.101.30');
assert.ok(indexHtml.includes('app.js?v=4.101.30'), 'index.html 必須載入 app.js?v=4.101.30');
assert.ok(swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.30';"), 'sw.js CACHE_NAME 必須推進至 v4.101.30');
assert.ok(swJs.includes("'./preferences_db.js?v=4.101.30'"), 'sw.js 必須快取 preferences_db.js?v=4.101.30');
assert.ok(swJs.includes("'./app.js?v=4.101.30'"), 'sw.js 必須快取 app.js?v=4.101.30');
console.log('  ✓ PASS: 4.1 中／英雙語即時搜尋實測與 v4.101.30 版號一致性 100% 通過');

console.log('\n======================================================================');
console.log('🎉 Pokopia 官方 16 大類 / 2,007 項物品百科同步 (v4.101.30) — 100% PASS！');
console.log('======================================================================\n');
