/**
 * verify_habitat_5x5_sync_suite.js
 * Pokopia 實質行為級自動化測試套件：FancyCharmander 5x5 棲息地 Shorts 完整同步 (v4.101.29)
 *
 * 驗收涵蓋範圍：
 * 1. 73 支專屬 5x5 Shorts 清單完整性（原 47 支 + 新同步 26 支）、11 碼合法 vid、0 重複、排除非 5x5 短片
 * 2. 全圖鑑 395 隻寶可夢進化鏈家族對應實測：命中總數精準為 180 隻（原 113 + 新增 67），0 誤判
 * 3. 代表性新家族驗證（信使鳥、卡蒂狗/風速狗、御三家 9 隻、伊布全家 9 隻、多邊獸全線、啃果蟲 5 隻、炭小侍 3 隻等）
 * 4. O(1) 查詢效能壓測（39,500 次查詢 < 100ms）與中／英文／括號型態名容錯
 * 5. index.html 與 sw.js (v4.101.29) 快取版號一致性驗證
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('======================================================================');
console.log('  Pokopia FancyCharmander 5x5 Shorts 完整同步 (v4.101.29) — 自動化驗收');
console.log('======================================================================\n');

const Habitat5x5 = require('./habitat_5x5_data.js');
const dataCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8'), dataCtx);
const pokemons = dataCtx.window.POKOPIA_DATA.pokemons;

// ─────────────────────────────────────────────────────────────
// 測試組 1：73 支 5x5 Shorts 清單完整性、vid 格式與雜項排除
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：73 支 5x5 Shorts 清單完整性、vid 合法性與雜項排除】');

assert.strictEqual(Habitat5x5.catalog.length, 73, `5x5 資料庫必須精確包含 73 支（實際: ${Habitat5x5.catalog.length}）`);

const vidSet = new Set();
for (const entry of Habitat5x5.catalog) {
  assert.ok(/^[A-Za-z0-9_-]{11}$/.test(entry.vid), `非法 YouTube vid 格式: ${entry.vid}`);
  assert.strictEqual(vidSet.has(entry.vid), false, `發現重複的 vid: ${entry.vid}`);
  vidSet.add(entry.vid);
  assert.ok(entry.title && entry.title.trim().length > 0, `缺少標題: ${entry.vid}`);
  assert.ok(Array.isArray(entry.family) && entry.family.length >= 2, `家族映射不足: ${entry.vid}`);
}

const EXPECTED_NEW_26_VIDS = [
  'Jm4HjiJyGm4', 'OcwcQ1_BotU', 'VRkaAFnfSGE', '5CEO1AyDsLQ', 'BrFhzb_1vyY',
  '1Qld6zq7uNo', 'aaYDGJ_YkkU', '6OVVCjjI6ug', 'fKFIFD10fpI', 'wpzqBACB__s',
  'FW-7RLcDllg', '4-7vjpf-Mv4', 'TuCGFIDV-oc', 'f9Rd3fC5KKs', '4u2mORDrEHA',
  '4-1SpHHi1dU', '7f9eBR5pIYI', 'xu8uMOpwU3Y', '3Fsazl0PDGM', 'NKHA9RiUW0g',
  '1b7U46mto-I', 'n_0BEU2q0Z8', 'OKU0e3NUr9E', 'lB7x4RjU7V4', 'h3EsYJV3kHc',
  'nb8o0uryx8E'
];
for (const vid of EXPECTED_NEW_26_VIDS) {
  assert.ok(vidSet.has(vid), `遺漏新同步 5x5 影片 vid: ${vid}`);
}

// 排除非 5x5 雜項短片（DLC 總覽、活動攻略、2 Types 挑戰、無線電力教學）
const EXCLUDED_NON_5X5_VIDS = ['UjbApuR0m94', 'A3ozbAsnE6o', 'z7SngBPREYE', 'lsbrSxNudOY'];
for (const badVid of EXCLUDED_NON_5X5_VIDS) {
  assert.strictEqual(vidSet.has(badVid), false, `不可收錄非 5x5 雜項短片: ${badVid}`);
}
console.log('  ✓ PASS: 1.1 73 支 5x5 Shorts (原 47 + 新 26) 0 重複、11 碼 vid 合法且已排除非 5x5 雜項');

// ─────────────────────────────────────────────────────────────
// 測試組 2：395 隻寶可夢全圖鑑對應覆蓋數 (180 隻) 與精準度驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：395 隻全圖鑑進化鏈家族對應（113 → 180 隻）與防誤判驗證】');

assert.strictEqual(pokemons.length, 395, '圖鑑總數必須為 395 隻');
const matchedPkms = pokemons.filter(p => !!Habitat5x5.getHabitat5x5(p));
assert.strictEqual(matchedPkms.length, 180, `全圖鑑 5x5 命中數應精準為 180 隻（實際: ${matchedPkms.length}）`);

// 逐組驗證代表性新家族與對應 URL
const SPOT_CHECKS = [
  ['信使鳥', 'Jm4HjiJyGm4'],
  ['卡蒂狗', 'OcwcQ1_BotU'],
  ['風速狗', 'OcwcQ1_BotU'],
  ['利歐路', 'VRkaAFnfSGE'],
  ['路卡利歐', 'VRkaAFnfSGE'],
  ['多邊獸', 'BrFhzb_1vyY'],
  ['多邊獸Ⅱ', 'BrFhzb_1vyY'],
  ['多邊獸Ｚ', 'BrFhzb_1vyY'],
  ['蘋裹龍', 'aaYDGJ_YkkU'],
  ['豐蜜龍', 'aaYDGJ_YkkU'],
  ['啃果蟲', '6OVVCjjI6ug'],
  ['裹蜜蟲', '6OVVCjjI6ug'],
  ['蜜集大蛇', '6OVVCjjI6ug'],
  ['炭小侍', 'fKFIFD10fpI'],
  ['紅蓮鎧騎', 'fKFIFD10fpI'],
  ['蒼炎刃鬼', 'fKFIFD10fpI'],
  ['伊布', 'xu8uMOpwU3Y'],
  ['月亮伊布', 'xu8uMOpwU3Y'],
  ['太陽伊布', 'xu8uMOpwU3Y'],
  ['雷伊布', '4-1SpHHi1dU'],
  ['火伊布', '4-1SpHHi1dU'],
  ['水伊布', '4-1SpHHi1dU'],
  ['冰伊布', '7f9eBR5pIYI'],
  ['仙子伊布', '7f9eBR5pIYI'],
  ['葉伊布', '7f9eBR5pIYI'],
  ['妙蛙種子', 'nb8o0uryx8E'],
  ['妙蛙草', 'nb8o0uryx8E'],
  ['妙蛙花', 'nb8o0uryx8E'],
  ['小火龍', 'h3EsYJV3kHc'],
  ['火恐龍', 'h3EsYJV3kHc'],
  ['噴火龍', 'h3EsYJV3kHc'],
  ['傑尼龜', 'lB7x4RjU7V4'],
  ['卡咪龜', 'lB7x4RjU7V4'],
  ['水箭龜', 'lB7x4RjU7V4'],
  ['可達鴨', '3Fsazl0PDGM'],
  ['哥達鴨', '3Fsazl0PDGM'],
  ['凱西', 'n_0BEU2q0Z8'],
  ['胡地', 'n_0BEU2q0Z8'],
  ['水晶燈火靈', '1b7U46mto-I'],
  ['多龍巴魯托', 'NKHA9RiUW0g'],
  ['沙漠蜻蜓', 'TuCGFIDV-oc'],
  ['蚊香蝌蚪', 'FW-7RLcDllg'],
  ['蚊香蛙皇', 'FW-7RLcDllg'],
  ['快拳郎', 'OKU0e3NUr9E'],
  ['戰舞郎', 'OKU0e3NUr9E'],
  ['圖圖犬', '4u2mORDrEHA']
];

for (const [zhName, expectedVid] of SPOT_CHECKS) {
  const pkm = pokemons.find(p => p.name === zhName);
  assert.ok(pkm, `data.js 必須能找到寶可夢: ${zhName}`);
  const hit = Habitat5x5.getHabitat5x5(pkm);
  assert.ok(hit, `${zhName} 必須命中 5x5 Shorts`);
  assert.strictEqual(hit.vid, expectedVid, `${zhName} 的 vid 應為 ${expectedVid}（實際: ${hit.vid}）`);
  assert.strictEqual(hit.url, `https://www.youtube.com/shorts/${expectedVid}`, `${zhName} 的 URL 格式錯誤`);
}

// 驗證不誤判（例如地鼠絕不可誤判為螺釘地鼠）
const diglett = pokemons.find(p => p.name === '地鼠');
if (diglett) {
  assert.strictEqual(Habitat5x5.getHabitat5x5(diglett), null, '地鼠不可誤判為螺釘地鼠');
}

// 驗證英文單獨查詢與括號型態名容錯
assert.strictEqual(Habitat5x5.getHabitat5x5({ name_en: 'Hydrapple' }).vid, '6OVVCjjI6ug');
assert.strictEqual(Habitat5x5.getHabitat5x5({ name: '妙蛙花（測試型態）' }).vid, 'nb8o0uryx8E');
console.log(`  ✓ PASS: 2.1 全圖鑑 395 隻精準命中 180 隻（+67 隻新覆蓋），全部 ${SPOT_CHECKS.length} 組重點家族抽檢 100% 吻合`);

// ─────────────────────────────────────────────────────────────
// 測試組 3：O(1) 查詢效能壓測（39,500 次查詢 < 100ms）
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 3：O(1) 字典查詢效能壓測】');

const t0 = Date.now();
for (let r = 0; r < 100; r++) {
  for (const p of pokemons) {
    Habitat5x5.getHabitat5x5(p);
  }
}
const dt = Date.now() - t0;
assert.ok(dt < 100, `39,500 次 O(1) 查詢耗時過長: ${dt}ms`);
console.log(`  ✓ PASS: 3.1 39,500 次查詢總耗時 ${dt}ms (< 100ms)，維持極速 O(1) 零卡頓表現`);

// ─────────────────────────────────────────────────────────────
// 測試組 4：index.html 與 sw.js (v4.101.29) 版本一致性驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 4：index.html 與 sw.js (v4.101.29) 快取版號對齊驗證】');

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');
assert.ok(indexHtml.includes('habitat_5x5_data.js?v=4.101.29'), 'index.html 必須載入 habitat_5x5_data.js?v=4.101.29');
assert.ok(/const CACHE_NAME = 'pokopia-cache-v4\.101\.\d+';/.test(swJs), 'sw.js CACHE_NAME 必須為最新 v4.101.x 版號');
assert.ok(swJs.includes("'./habitat_5x5_data.js?v=4.101.29'"), 'sw.js 必須預快取 habitat_5x5_data.js?v=4.101.29');
console.log('  ✓ PASS: 4.1 index.html 與 sw.js 100% 對齊 v4.101.29');

console.log('\n======================================================================');
console.log('🎉 Pokopia FancyCharmander 5x5 Shorts 完整同步 (v4.101.29) — 100% PASS！');
console.log('======================================================================\n');

