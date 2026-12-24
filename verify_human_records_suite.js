/**
 * verify_human_records_suite.js
 * Pokopia 實質行為級自動化測試套件：「人類的紀錄」完整專頁 (v4.101.32)
 *
 * 驗收涵蓋範圍：
 * 1. human_records_data.js 完整性：190 份完整紀錄、6 大地區分佈、8 大類型、67 項外觀與動作獎勵、0 簡體字
 * 2. 全部 104 張 Vandal 實機找點截圖（主城鎮 82 + 冒泡泡海底 22）本地 WebP 存在性與二進位 RIFF..WEBP 檔頭驗證
 * 3. index.html / index.css / app.js / firebase.js / sw.js 整合結構、目次入口、精簡 SW 快取（不預載 104 張截圖）
 * 4. 實質行為級渲染與互動模擬：卡片圖文 ⇄ 清單表格單視角渲染、地區篩選、類型篩選、僅看外觀獎勵(67)、
 *    僅看實機截圖(104)、中英雙語搜尋、收集勾選切換與進度狀態篩選
 * 5. Firebase 雲端聯集合併 (mergeProgressUnion) 與體素 voxelOverridesPack 絕對隔離驗證
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('========================================================================');
console.log('  Pokopia 「人類的紀錄」完整專頁 (v4.101.32) — 實質行為級自動化驗收');
console.log('========================================================================\n');

const hrDb = require('./human_records_data.js');

// ─────────────────────────────────────────────────────────────
// 測試組 1：190 份紀錄完整性、6 大地區、8 大類型、67 項獎勵與純繁體中文
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：190 份人類的紀錄、6 大地區、8 大類型、67 項獎勵與純繁體中文】');

assert.strictEqual(hrDb.records.length, 190, `人類的紀錄總數必須為 190（實際: ${hrDb.records.length}）`);
assert.strictEqual(hrDb.totalCount, 190, 'totalCount 必須為 190');
assert.strictEqual(hrDb.rewardCount, 67, 'rewardCount 必須為 67');
assert.strictEqual(hrDb.photoCount, 104, 'photoCount 必須為 104');

const seenIds = new Set();
const seenNums = new Set();
const regCounts = {};
const typeCounts = {};
let rewardCount = 0;
let photoCount = 0;
const SIMP_RE = /[简关设筛录奖纸记寻屿图鉴专隐进给为与从这说时们发对无观宝岛张号员气馆电车网书台划乐体总览类样颜数]/;

for (const r of hrDb.records) {
  assert.ok(r.id && !seenIds.has(r.id), `重複或空白 id: ${r.id}`);
  seenIds.add(r.id);
  assert.ok(Number.isInteger(r.num) && r.num >= 1 && r.num <= 190 && !seenNums.has(r.num), `異常編號 num: ${r.num}`);
  seenNums.add(r.num);
  assert.ok(r.name && r.name.trim().length > 0, `缺少繁體中文標題: ${r.id}`);
  assert.ok(r.en && r.en.trim().length > 0, `缺少英文原名: ${r.id}`);
  assert.ok(r.region && r.regionName, `缺少地區欄位: ${r.id}`);
  assert.ok(r.type && r.typeName, `缺少類型欄位: ${r.id}`);

  const zhCombined = `${r.name} ${r.reward} ${r.hint} ${r.regionName} ${r.subRegion} ${r.typeName} ${r.relic}`;
  assert.strictEqual(SIMP_RE.test(zhCombined), false, `偵測到簡體字於 ${r.id}: ${zhCombined}`);

  regCounts[r.region] = (regCounts[r.region] || 0) + 1;
  typeCounts[r.type] = (typeCounts[r.type] || 0) + 1;
  if (r.reward) rewardCount++;
  if (r.img) photoCount++;
}

assert.strictEqual(rewardCount, 67, `含解鎖獎勵之紀錄應為 67 份（實際: ${rewardCount}）`);
assert.strictEqual(photoCount, 104, `附實機找點截圖之紀錄應為 104 份（實際: ${photoCount}）`);

const EXPECTED_REGIONS = {
  withered_wastelands: 22,
  bleak_beach: 22,
  rocky_ridges: 22,
  sparkling_skylands: 19,
  bubbly_basin: 28,
  dream_island: 77
};
for (const [regId, exp] of Object.entries(EXPECTED_REGIONS)) {
  assert.strictEqual(regCounts[regId], exp, `地區 ${regId} 應為 ${exp} 份（實際: ${regCounts[regId]}）`);
}

const EXPECTED_TYPES = {
  newspaper: 20,
  diary: 24,
  magazine: 83,
  note: 19,
  letter: 16,
  paper: 4,
  photo: 18,
  treasure_map: 6
};
for (const [typeId, exp] of Object.entries(EXPECTED_TYPES)) {
  assert.strictEqual(typeCounts[typeId], exp, `類型 ${typeId} 應為 ${exp} 份（實際: ${typeCounts[typeId]}）`);
}

// 抽檢關鍵紀錄、修正拼字與寶石海星夢幻島
const rec002 = hrDb.records.find(r => r.id === 'hr_002');
assert.strictEqual(rec002.name, '傳說中的忍者一族');
assert.strictEqual(rec002.reward, '忍者服裝');
const rec141 = hrDb.records.find(r => r.id === 'hr_141');
assert.strictEqual(rec141.en, 'Comfy Living (Vol. 30)');
assert.strictEqual(rec141.reward, '美人魚服裝');
const rec149 = hrDb.records.find(r => r.id === 'hr_149');
assert.strictEqual(rec149.rewardEn, 'Roar emote');
assert.strictEqual(rec149.subRegion, '寶石海星夢幻島');
const rec187 = hrDb.records.find(r => r.id === 'hr_187');
assert.strictEqual(rec187.reward, '空氣吉他姿勢');
console.log('  ✓ PASS: 1.1 全部 190 份紀錄、6 大地區 (22/22/22/19/28/77)、8 大類型、67 項獎勵與 0 簡體字 100% 通過');

// ─────────────────────────────────────────────────────────────
// 測試組 2：全部 104 張本地 WebP 截圖實體存在與二進位檔頭驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：104 張本地 WebP 找點截圖存在性與 RIFF..WEBP 完整性】');

let totalWebpBytes = 0;
let webpVerified = 0;
for (const r of hrDb.records) {
  if (!r.img) continue;
  const fullPath = path.join(__dirname, r.img);
  assert.ok(fs.existsSync(fullPath), `本地找點截圖缺失: ${r.img} (${r.id})`);
  const buf = fs.readFileSync(fullPath);
  assert.ok(buf.length > 1000, `WebP 圖檔異常過小 (${buf.length} bytes): ${r.img}`);
  assert.strictEqual(buf.slice(0, 4).toString('ascii'), 'RIFF', `非有效 RIFF 檔頭: ${r.img}`);
  assert.strictEqual(buf.slice(8, 12).toString('ascii'), 'WEBP', `非有效 WEBP 檔頭: ${r.img}`);
  totalWebpBytes += buf.length;
  webpVerified++;
}
assert.strictEqual(webpVerified, 104, `應驗證 104 張本地 WebP（實際: ${webpVerified}）`);
console.log(`  ✓ PASS: 2.1 全部 104/104 張本地 WebP 找點截圖完整有效（總大小 ${(totalWebpBytes / 1024 / 1024).toFixed(2)} MB）`);

// ─────────────────────────────────────────────────────────────
// 測試組 3：HTML / CSS / app.js / firebase.js / sw.js 整合結構驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 3：HTML 目次入口、CSS RWD、路由、同步與 SW v4.101.32 驗證】');

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const indexCss = fs.readFileSync(path.join(__dirname, 'index.css'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const firebaseJs = fs.readFileSync(path.join(__dirname, 'firebase.js'), 'utf8');
const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');

assert.ok(indexHtml.includes('id="tabHumanRecords"') && indexHtml.includes('data-tab="humanRecords"'), 'index.html 目次選單必須包含 tabHumanRecords');
assert.ok(indexHtml.includes('id="humanRecordsSection"') && indexHtml.includes('id="hrCardGrid"') && indexHtml.includes('id="hrTableBody"'), 'index.html 必須具備人類的紀錄雙視角容器');
assert.ok(indexHtml.includes('human_records_data.js?v=4.101.32'), 'index.html 必須載入 human_records_data.js?v=4.101.32');
assert.ok(
  (indexHtml.includes('firebase.js?v=4.101.40') || indexHtml.includes('firebase.js?v=4.101.37') || indexHtml.includes('firebase.js?v=4.101.35') || indexHtml.includes('firebase.js?v=4.101.32')) &&
  (indexHtml.includes('app.js?v=4.101.41') || indexHtml.includes('app.js?v=4.101.40') || indexHtml.includes('app.js?v=4.101.38') || indexHtml.includes('app.js?v=4.101.37') || indexHtml.includes('app.js?v=4.101.36') || indexHtml.includes('app.js?v=4.101.34') || indexHtml.includes('app.js?v=4.101.33') || indexHtml.includes('app.js?v=4.101.32')) &&
  (indexHtml.includes('index.css?v=4.101.41') || indexHtml.includes('index.css?v=4.101.40') || indexHtml.includes('index.css?v=4.101.39') || indexHtml.includes('index.css?v=4.101.38') || indexHtml.includes('index.css?v=4.101.37') || indexHtml.includes('index.css?v=4.101.36') || indexHtml.includes('index.css?v=4.101.34') || indexHtml.includes('index.css?v=4.101.33') || indexHtml.includes('index.css?v=4.101.32')),
  'index.html 靜態資源版號必須對齊 v4.101.32 或更新版'
);

assert.ok(indexCss.includes('.hr-card-grid') && indexCss.includes('.hr-reward-badge') && indexCss.includes('[data-theme="dark"] .hr-table th'), 'index.css 必須定義人類的紀錄卡片、獎勵徽章與暗色樣式');
assert.ok(indexCss.includes('content-visibility: auto'), '卡片應套用 content-visibility: auto 維持捲動流暢度');

assert.ok(appJs.includes("STORAGE_KEY_HUMAN_RECORDS = 'pokopia_human_records_checked_v1'"), 'app.js 必須宣告獨立 LocalStorage 鍵值');
assert.ok(appJs.includes("'humanRecords'") && appJs.includes('function renderHumanRecords()') && appJs.includes('function toggleHumanRecord('), 'app.js 必須註冊 humanRecords 路由、渲染器與勾選器');
assert.ok(firebaseJs.includes("'humanRecordsChecked'"), 'firebase.js 必須於 mergeProgressUnion 支援 humanRecordsChecked');

assert.ok(swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.41';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.40';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.39';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.38';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.37';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.36';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.35';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.34';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.33';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.32';"), 'sw.js CACHE_NAME 必須推進至 v4.101.32 或更新版');
assert.ok(swJs.includes("'./human_records_data.js?v=4.101.32'"), 'sw.js 必須預快取 human_records_data.js?v=4.101.32');
assert.strictEqual(swJs.includes('assets/human_records/'), false, 'sw.js 不可於安裝期預快取 104 張截圖，應維持 Cache-First 按需載入');
console.log('  ✓ PASS: 3.1 HTML / CSS / app.js / firebase.js / sw.js 全部結構與版號對齊 100% 通過');

// ─────────────────────────────────────────────────────────────
// 測試組 4：renderHumanRecords() & toggleHumanRecord() 實質行為級模擬
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 4：renderHumanRecords() & toggleHumanRecord() 實質行為級模擬】');

const fnStart = appJs.indexOf('  function toggleHumanRecord(');
const fnEnd = appJs.indexOf('  window.PokopiaHumanRecords = {');
assert.ok(fnStart > 0 && fnEnd > fnStart, '必須能提取完整 toggleHumanRecord & renderHumanRecords 原始碼');
const hrFunctionsSrc = appJs.slice(fnStart, fnEnd);

function makeEl() {
  const cls = new Set();
  const attrs = {};
  return {
    innerHTML: '',
    textContent: '',
    checked: false,
    value: 'all',
    classList: {
      add(c) { cls.add(c); },
      remove(c) { cls.delete(c); },
      toggle(c, f) { if (f === undefined) { cls.has(c) ? cls.delete(c) : cls.add(c); } else if (f) cls.add(c); else cls.delete(c); },
      contains(c) { return cls.has(c); }
    },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k]; }
  };
}

const mockDOM = {
  hrRegionPills: makeEl(),
  hrTypePills: makeEl(),
  btnHrCardView: makeEl(),
  btnHrTableView: makeEl(),
  chkHrRewardOnly: makeEl(),
  chkHrPhotoOnly: makeEl(),
  selHrStatus: makeEl(),
  hrSummaryPill: makeEl(),
  hrCardGrid: makeEl(),
  hrTableWrap: makeEl(),
  hrTableBody: makeEl()
};

const savedCalls = [];
let statsRenderCount = 0;

const simSandbox = {
  window: { POKOPIA_HUMAN_RECORDS_DATA: hrDb },
  DOM: mockDOM,
  STORAGE_KEY_HUMAN_RECORDS: 'pokopia_human_records_checked_v1',
  state: {
    searchQuery: '',
    humanRecordsChecked: {},
    hrViewMode: 'card',
    hrRegion: 'all',
    hrType: 'all',
    hrRewardOnly: false,
    hrPhotoOnly: false,
    hrStatus: 'all'
  },
  escapeHTML: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
  saveProgress: (k, v) => savedCalls.push({ key: k, value: JSON.parse(JSON.stringify(v)) }),
  renderStats: () => { statsRenderCount++; }
};

vm.runInNewContext(hrFunctionsSrc + '\nthis._render = renderHumanRecords; this._toggle = toggleHumanRecord;', simSandbox);

// 4.1 初始卡片圖文模式：190 張卡片、104 張可點擊燈箱縮圖、67 個獎勵徽章、表格清空（單視角渲染）
let ok = simSandbox._render();
assert.strictEqual(ok, true);
assert.strictEqual((mockDOM.hrCardGrid.innerHTML.match(/<article class="hr-card /g) || []).length, 190, '初始卡片視角應渲染 190 張紀錄卡片');
assert.strictEqual((mockDOM.hrCardGrid.innerHTML.match(/data-hr-lightbox="/g) || []).length, 104, '初始卡片視角應渲染 104 個實機找點燈箱按鈕');
assert.strictEqual((mockDOM.hrCardGrid.innerHTML.match(/class="hr-reward-badge"/g) || []).length, 67, '初始卡片視角應顯示 67 個解鎖獎勵徽章');
assert.strictEqual(mockDOM.hrTableWrap.classList.contains('hidden'), true, '卡片模式下表格容器必須隱藏');
assert.strictEqual(mockDOM.hrTableBody.innerHTML, '', '卡片模式下表格 tbody 必須清空維持單視角渲染');
assert.ok(mockDOM.hrSummaryPill.textContent.includes('190 / 190'), '摘要徽章應顯示 190 / 190');

// 4.2 切換清單表格視角：190 列、卡片清空
simSandbox.state.hrViewMode = 'table';
ok = simSandbox._render();
assert.strictEqual(ok, true);
assert.strictEqual((mockDOM.hrTableBody.innerHTML.match(/<tr /g) || []).length, 190, '表格視角應渲染 190 列');
assert.strictEqual(mockDOM.hrCardGrid.classList.contains('hidden'), true, '表格模式下卡片容器必須隱藏');
assert.strictEqual(mockDOM.hrCardGrid.innerHTML, '', '表格模式下卡片網格必須清空維持單視角渲染');

// 4.3 地區篩選 + 類型篩選 + 外觀獎勵 + 實機截圖
simSandbox.state.hrViewMode = 'card';
simSandbox.state.hrRegion = 'bubbly_basin';
simSandbox._render();
assert.strictEqual((mockDOM.hrCardGrid.innerHTML.match(/<article class="hr-card /g) || []).length, 28, '冒泡泡海底篩選應顯示 28 份');

simSandbox.state.hrType = 'treasure_map';
simSandbox._render();
assert.strictEqual((mockDOM.hrCardGrid.innerHTML.match(/<article class="hr-card /g) || []).length, 6, '冒泡泡海底 + 藏寶圖應顯示 6 份');

simSandbox.state.hrRegion = 'all';
simSandbox.state.hrType = 'all';
simSandbox.state.hrRewardOnly = true;
simSandbox._render();
assert.strictEqual((mockDOM.hrCardGrid.innerHTML.match(/<article class="hr-card /g) || []).length, 67, '僅看外觀獎勵應精準顯示 67 份');

simSandbox.state.hrRewardOnly = false;
simSandbox.state.hrPhotoOnly = true;
simSandbox._render();
assert.strictEqual((mockDOM.hrCardGrid.innerHTML.match(/<article class="hr-card /g) || []).length, 104, '僅看實機找點截圖應精準顯示 104 份');

// 4.4 中英雙語搜尋（英文原名 / 英文獎勵 / 中文名稱）
simSandbox.state.hrPhotoOnly = false;
simSandbox.state.searchQuery = 'air guitar';
simSandbox._render();
assert.strictEqual((mockDOM.hrCardGrid.innerHTML.match(/<article class="hr-card /g) || []).length, 1, '搜尋 "air guitar" 應命中 1 份紀錄');
assert.ok(mockDOM.hrCardGrid.innerHTML.includes('誠徵樂團成員') && mockDOM.hrCardGrid.innerHTML.includes('空氣吉他姿勢'), '搜尋 "air guitar" 應呈現誠徵樂團成員與空氣吉他姿勢');

simSandbox.state.searchQuery = '忍者';
simSandbox._render();
assert.ok(mockDOM.hrCardGrid.innerHTML.includes('傳說中的忍者一族') && mockDOM.hrCardGrid.innerHTML.includes('Ninja outfit'), '中文搜尋「忍者」應命中傳說中的忍者一族');

// 4.5 勾選收集切換、LocalStorage 寫入與已收集／尚未收集篩選
simSandbox.state.searchQuery = '';
simSandbox._toggle('hr_002');
assert.strictEqual(simSandbox.state.humanRecordsChecked.hr_002, true, '勾選 hr_002 後狀態必須為 true');
assert.strictEqual(savedCalls.length, 1, '勾選應觸發 1 次 saveProgress');
assert.strictEqual(savedCalls[0].key, 'pokopia_human_records_checked_v1', 'saveProgress 必須寫入專屬鍵值');
assert.strictEqual(statsRenderCount, 1, '勾選後必須即時更新統計 renderStats()');

simSandbox.state.hrStatus = 'collected';
simSandbox._render();
assert.strictEqual((mockDOM.hrCardGrid.innerHTML.match(/<article class="hr-card /g) || []).length, 1, '已收集篩選應僅顯示 1 份');

simSandbox.state.hrStatus = 'uncollected';
simSandbox._render();
assert.strictEqual((mockDOM.hrCardGrid.innerHTML.match(/<article class="hr-card /g) || []).length, 189, '尚未收集篩選應顯示 189 份');

simSandbox._toggle('hr_002');
assert.strictEqual(simSandbox.state.humanRecordsChecked.hr_002, undefined, '再次點擊應取消已收集標記');
console.log('  ✓ PASS: 4.1 雙視角單次渲染、地區/類型/獎勵/截圖/狀態篩選、中英搜尋與勾選持久化 100% 通過');

// ─────────────────────────────────────────────────────────────
// 測試組 5：Firebase mergeProgressUnion 跨裝置聯集合併與體素資料隔離驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 5：Firebase 跨裝置雲端合併與 voxelOverridesPack 隔離驗證】');

const fbSandbox = { window: {}, console, setTimeout, clearTimeout };
vm.runInNewContext(firebaseJs, fbSandbox);
assert.ok(fbSandbox.window.PokopiaFirebase && typeof fbSandbox.window.PokopiaFirebase.mergeProgressUnion === 'function', 'PokopiaFirebase.mergeProgressUnion 必須可用');

const localData = {
  pkmChecked: { pkm_s1_1: true },
  humanRecordsChecked: { hr_001: true, hr_002: true },
  voxelOverrides: { buzz: { '1,2,3': '#ff0000' } }
};
const cloudData = {
  pkmChecked: { pkm_s1_2: true },
  humanRecordsChecked: { hr_002: true, hr_141: true },
  voxelOverrides: { buzz: { '1,2,3': '#ff0000' } }
};
const merged = JSON.parse(JSON.stringify(fbSandbox.window.PokopiaFirebase.mergeProgressUnion(localData, cloudData)));
assert.deepStrictEqual(merged.humanRecordsChecked, { hr_001: true, hr_002: true, hr_141: true }, 'humanRecordsChecked 必須執行跨裝置聯集合併');
assert.deepStrictEqual(merged.pkmChecked, { pkm_s1_1: true, pkm_s1_2: true }, '既有寶可夢勾選合併不可受影響');
assert.deepStrictEqual(merged.voxelOverrides.buzz, { '1,2,3': '#ff0000' }, '體素資料必須維持完整獨立不受污染');
console.log('  ✓ PASS: 5.1 Firebase humanRecordsChecked 跨裝置聯集合併與體素資料隔離 100% 通過');

console.log('\n========================================================================');
console.log('🎉 Pokopia 「人類的紀錄」完整專頁 (v4.101.32) — 全部 5 大測試組 100% PASS！');
console.log('========================================================================');
