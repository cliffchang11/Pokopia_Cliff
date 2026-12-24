/**
 * verify_matchmaker_suite.js
 * Pokopia 實質行為級自動化測試套件：「🏠 室友配對（合住規劃）」繁體中文專頁 (v4.101.41)
 *
 * 驗收涵蓋範圍：
 * 1. data.js 全 395 隻寶可夢官方 evoChain 完整性與重點進化鏈一致性
 * 2. matchmaker.js 核心演算法：395/395 全覆蓋 0 重複 0 遺漏、同環境零衝突、進化鏈優先開關、
 *    兩兩重疊分數 (無畏小子四隻 30/30 · 100%)、多標籤推薦傢俱排序、補位室友推薦 (小炭仔+大炭車 → 優先推巨炭山)
 * 3. HTML / CSS / SW v4.101.41 結構、地區雙模式切換器、互動裝潢抽屜、六大環境主題色系、0 GPU 濾鏡與三端 RWD
 * 4. Firebase mergeProgressUnion 跨裝置同步 matchmakerGroups 與體素資料零污染
 * 5. 實質行為級 UI 控制器模擬：初始 24 組＋載入更多、收編推薦組自動去重、一鍵整組標記已打造、
 *    切換「尚未建房」與中／日／英關鍵字搜尋、刪除房屋歸還成員
 * 6. 地區篩選 ＋ 雙模式切換（📍 同區重配 100% 同區 vs 🌐 跨區找組保留全圖鑑最佳組＋高亮）與即時人數統計
 * 7. 卡片內就地展開互動分類裝潢抽屜（綜合共用／環境全 42 項／共同風格／口味食物／1/4 單人喜好直達）＋ 0 次全頁重算效能驗證
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('========================================================================');
console.log('  Pokopia 「🏠 室友配對（合住規劃）」繁體中文專頁 (v4.101.41) — 自動化驗收');
console.log('========================================================================\n');

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const indexCss = fs.readFileSync(path.join(__dirname, 'index.css'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const firebaseJs = fs.readFileSync(path.join(__dirname, 'firebase.js'), 'utf8');
const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');

const dataCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8'), dataCtx);
const pokemons = dataCtx.window.POKOPIA_DATA.pokemons;

const prefCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'preferences_db.js'), 'utf8'), prefCtx);
const prefDb = prefCtx.window.POKOPIA_PREFERENCES_DB;

const regCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'region_data.js'), 'utf8'), regCtx);
const regionData = regCtx.window.POKOPIA_REGION_DATA;

const mm = require('./matchmaker.js');

// ─────────────────────────────────────────────────────────────
// 測試組 1：395 隻官方 evoChain 進化鏈完整性
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：全 395 隻寶可夢官方進化鏈 (evoChain) 完整性】');

assert.strictEqual(pokemons.length, 395);
for (const p of pokemons) {
  assert.ok(Number.isInteger(p.evoChain) && p.evoChain > 0, `缺少合法 evoChain: ${p.id} (${p.name})`);
}
const getChain = (name) => pokemons.find(p => p.name === name).evoChain;
assert.strictEqual(new Set(['無畏小子', '飛腿郎', '快拳郎', '戰舞郎'].map(getChain)).size, 1, '無畏小子家族必須同 evoChain');
assert.strictEqual(new Set(['小炭仔', '大炭車', '巨炭山'].map(getChain)).size, 1, '小炭仔家族必須同 evoChain');
assert.strictEqual(new Set(['妙蛙種子', '妙蛙草', '妙蛙花'].map(getChain)).size, 1, '妙蛙種子家族必須同 evoChain');
console.log('  ✓ PASS: 1.1 全 395 隻寶可夢官方 evoChain 完整且進化鏈一致');

// ─────────────────────────────────────────────────────────────
// 測試組 2：matchmaker.js 核心配對演算法、多標籤推薦傢俱與補位推薦
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：配對演算法 395/395 覆蓋、分數、推薦傢俱與補位推薦】');

const t0 = Date.now();
const groupsEvo = mm.generateSuggestedGroups(pokemons, prefDb, { preferEvolution: true });
const elapsed = Date.now() - t0;
assert.ok(elapsed < 1000, `全量 395 隻分組應於 1 秒內完成（實際: ${elapsed}ms）`);

const seenEvo = new Set();
for (const g of groupsEvo) {
  assert.ok(g.members.length >= 1 && g.members.length <= 4, `每組人數必須介於 1..4（實際: ${g.members.length}）`);
  assert.strictEqual(g.hasEnvConflict, false, `系統推薦分組絕不可出現環境衝突: ${g.id}`);
  g.members.forEach(m => {
    assert.strictEqual(seenEvo.has(m.id), false, `重複分配寶可夢: ${m.id}`);
    seenEvo.add(m.id);
  });
}
assert.strictEqual(seenEvo.size, 395, `preferEvolution=true 必須完整分配全部 395 隻（實際: ${seenEvo.size}）`);

// 驗證 Group #1 為無畏小子四兄弟 30/30 · 100%
const top1 = groupsEvo[0];
assert.strictEqual(top1.score, 30);
assert.strictEqual(top1.maxScore, 30);
assert.strictEqual(top1.pct, 100);
assert.ok(top1.members.some(m => m.name === '無畏小子') && top1.members.some(m => m.name === '戰舞郎'), '首組滿分應包含無畏小子與戰舞郎家族');

// 驗證推薦傢俱命中數排序
const top1Items = mm.getSuggestedItemsForGroup(top1.members, prefDb);
assert.ok(top1Items.length >= 5, '應計算出多項推薦共用傢俱');
assert.ok(top1Items[0].hitCount >= 3, `首推傢俱應命中 >= 3 項共同喜好（實際: ${top1Items[0].name}(${top1Items[0].hitCount})）`);

// 驗證 preferEvolution=false 同樣完整涵蓋 395/395
const groupsFree = mm.generateSuggestedGroups(pokemons, prefDb, { preferEvolution: false });
const seenFree = new Set();
groupsFree.forEach(g => g.members.forEach(m => seenFree.add(m.id)));
assert.strictEqual(seenFree.size, 395, 'preferEvolution=false 必須同樣覆蓋 395 隻');

// 驗證補位室友推薦：小炭仔 + 大炭車 → 優先推同進化鏈的 巨炭山
const rolycoly = pokemons.find(p => p.name === '小炭仔');
const carkol = pokemons.find(p => p.name === '大炭車');
const recs = mm.suggestRoommatesForGroup([rolycoly, carkol], pokemons, prefDb, { preferEvolution: true, limit: 5 });
assert.ok(recs.length > 0 && recs[0].pokemon.name === '巨炭山' && recs[0].sameEvo === true, `小炭仔+大炭車首位補位推薦應為巨炭山（實際: ${recs[0] && recs[0].pokemon.name}）`);
console.log(`  ✓ PASS: 2.1 配對引擎 (${groupsEvo.length} 組 / ${elapsed}ms)、滿分 30/30、多標籤推薦傢俱與補位推薦 100% 通過`);

// ─────────────────────────────────────────────────────────────
// 測試組 3：HTML / CSS 六大環境色系 / 三端 RWD / 零濾鏡 / SW v4.101.41
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 3：HTML 結構、地區雙模式與抽屜樣式、三端 RWD、零濾鏡與 SW v4.101.41】');

assert.ok(indexHtml.includes('id="tabMatchmaker"') && indexHtml.includes('data-tab="matchmaker"'), 'index.html 目次選單必須包含室友配對入口');
assert.ok(indexHtml.includes('id="matchmakerSection"') && indexHtml.includes('id="chkMmPreferEvo" checked') && indexHtml.includes('id="mmMyGroupsList"') && indexHtml.includes('id="mmSuggestedList"'), 'index.html 必須具備室友配對完整容器與預設開啟進化鏈開關');
assert.ok(indexHtml.includes('id="mmRegionFilter"') && indexHtml.includes('id="mmRegionModeSeg"') && indexHtml.includes('data-mm-region-mode="local"') && indexHtml.includes('data-mm-region-mode="cross"'), 'index.html 必須包含地區篩選選單與同區重配／跨區找組雙模式切換器');
assert.ok(indexHtml.includes('matchmaker.js?v=4.101.40') && indexHtml.includes('data.js?v=4.101.40') && indexHtml.includes('firebase.js?v=4.101.40') && indexHtml.includes('app.js?v=4.101.41') && indexHtml.includes('index.css?v=4.101.41'), 'index.html 必須對齊 v4.101.41 最新樣式與主腳本');

const mmCssStart = indexCss.indexOf('室友配對（合住規劃）專頁高質感樣式');
assert.ok(mmCssStart > 0, 'index.css 必須定義室友配對樣式區塊');
const mmCss = indexCss.slice(mmCssStart);
['warm', 'humid', 'dry', 'cool', 'dark'].forEach(env => {
  assert.ok(mmCss.includes(`.mm-group-card[data-env="${env}"]`), `缺少環境主題色系: ${env}`);
});
assert.ok(mmCss.includes('.mm-region-mode-seg') && mmCss.includes('.mm-drawer-highlight-box') && mmCss.includes('.mm-drawer-pill.active') && mmCss.includes('.mm-drawer-item-card'), 'index.css 必須具備地區雙模式與互動裝潢抽屜完整樣式');
assert.strictEqual(mmCss.includes('filter:'), false, '室友配對樣式不得使用 CSS filter 確保捲動流暢');
assert.ok(mmCss.includes('grid-template-columns: repeat(4, minmax(0, 1fr))'), '桌機必須為 4 欄室友格');
assert.ok(mmCss.includes('@media (max-width: 1099px)') && mmCss.includes('grid-template-columns: repeat(2, minmax(0, 1fr))'), 'iPad／平板必須為 2 欄室友格');
assert.ok(mmCss.includes('@media (max-width: 640px)') && mmCss.includes('grid-template-columns: 1fr;') && mmCss.includes('.mm-region-mode-seg'), '手機必須為 1 欄清爽排版並支援雙模式滿寬');

assert.ok(swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.41';") && swJs.includes("'./app.js?v=4.101.41'") && swJs.includes("'./index.css?v=4.101.41'") && swJs.includes("'./matchmaker.js?v=4.101.40'"), 'sw.js 必須推進至 v4.101.41 並預快取最新檔案');
assert.ok(swJs.includes("const ASSET_CACHE_NAME = 'pokopia-assets-v4.101.34';"), 'sw.js 必須保留既有圖片快取池');
console.log('  ✓ PASS: 3.1 HTML、地區雙模式、抽屜樣式、0 GPU 濾鏡、三端 RWD 與 SW v4.101.41 全部通過');

// ─────────────────────────────────────────────────────────────
// 測試組 4：Firebase matchmakerGroups 雲端合併與體素零污染
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 4：Firebase matchmakerGroups 跨裝置同步與體素隔離】');

const fbSandbox = { window: {}, console, setTimeout, clearTimeout };
vm.runInNewContext(firebaseJs, fbSandbox);
const merged = JSON.parse(JSON.stringify(fbSandbox.window.PokopiaFirebase.mergeProgressUnion(
  {
    matchmakerGroups: [{ id: 'g_local', name: '本機屋', memberIds: ['pkm_s1_1'] }],
    pkmBuilt: { pkm_s1_1: true },
    voxelOverrides: { buzz: { '1,2,3': '#ff0000' } }
  },
  {
    matchmakerGroups: [{ id: 'g_cloud', name: '雲端屋', memberIds: ['pkm_s1_4', 'pkm_s1_5'] }],
    pkmBuilt: { pkm_s1_4: true },
    voxelOverrides: { buzz: { '1,2,3': '#ff0000' } }
  }
)));
assert.strictEqual(merged.matchmakerGroups.length, 1);
assert.strictEqual(merged.matchmakerGroups[0].id, 'g_cloud', '雲端 matchmakerGroups 應正確同步');
assert.deepStrictEqual(merged.pkmBuilt, { pkm_s1_1: true, pkm_s1_4: true }, 'pkmBuilt 聯集合併維持正確');
assert.deepStrictEqual(merged.voxelOverrides.buzz, { '1,2,3': '#ff0000' }, 'voxelOverrides 必須 100% 獨立不受污染');
console.log('  ✓ PASS: 4.1 Firebase matchmakerGroups 同步與體素零污染 100% 通過');

// ─────────────────────────────────────────────────────────────
// 測試組 5：室友配對 UI 控制器實質行為模擬（收編、整組已打造、篩選、地區雙模式、互動抽屜）
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 5：renderMatchmaker 與我的房屋互動實質行為模擬】');

// 同時提取 resolvePreferenceItemsForBuild 讓抽屜完整執行真實解析邏輯
const resStart = appJs.indexOf('  function resolvePreferenceItemsForBuild(');
const resEnd = appJs.indexOf('  function computeBatchPreferencesSummary(');
assert.ok(resStart > 0 && resEnd > resStart, '必須能提取 resolvePreferenceItemsForBuild 原始碼');
const resSrc = appJs.slice(resStart, resEnd);

const ctrlStart = appJs.indexOf('  // 室友配對（合住規劃）專頁控制器');
const ctrlEnd = appJs.indexOf('  // Render All depending on active tab');
assert.ok(ctrlStart > 0 && ctrlEnd > ctrlStart, '必須能提取完整室友配對控制器原始碼');
const ctrlSrc = resSrc + '\n' + appJs.slice(ctrlStart, ctrlEnd);

function makeEl(extraAttrs) {
  const cls = new Set();
  const attrs = { ...(extraAttrs || {}) };
  return {
    innerHTML: '',
    textContent: '',
    checked: true,
    value: 'all',
    options: [{ value: 'all' }],
    classList: {
      add(c) { cls.add(c); },
      remove(c) { cls.delete(c); },
      toggle(c, f) { if (f === undefined) { cls.has(c) ? cls.delete(c) : cls.add(c); } else if (f) cls.add(c); else cls.delete(c); },
      contains(c) { return cls.has(c); }
    },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k]; },
    querySelectorAll: () => []
  };
}

const modeBtnLocal = makeEl({ 'data-mm-region-mode': 'local' });
const modeBtnCross = makeEl({ 'data-mm-region-mode': 'cross' });
const mmRegionModeSeg = makeEl();
mmRegionModeSeg.classList.add('hidden');
mmRegionModeSeg.querySelectorAll = (sel) => sel === '.mm-region-mode-btn' ? [modeBtnLocal, modeBtnCross] : [];

const mockDOM = {
  chkMmPreferEvo: makeEl(),
  mmScopeSeg: makeEl(),
  mmRegionFilter: makeEl(),
  mmRegionModeSeg,
  mmEnvFilter: makeEl(),
  mmSpecFilter: makeEl(),
  mmMyGroupsBadge: makeEl(),
  mmMyGroupsBody: makeEl(),
  btnMmToggleMyGroups: makeEl(),
  mmMyGroupsList: makeEl(),
  mmSuggestedBadge: makeEl(),
  mmSuggestedMeta: makeEl(),
  mmSuggestedBody: makeEl(),
  btnMmToggleSuggested: makeEl(),
  mmSuggestedList: makeEl(),
  mmLoadMoreWrap: makeEl(),
  btnMmLoadMore: makeEl()
};

// 記錄實質卡片局部 DOM（供 updateMatchmakerCardDrawerDOM 直接驗證 O(1) 局部更新）
const liveCardFooters = new Map();
const liveCardPrefBtns = new Map();

let generateCalls = 0;
const spiedMm = {
  ...mm,
  generateSuggestedGroups(...args) {
    generateCalls++;
    return mm.generateSuggestedGroups(...args);
  }
};

// 預置 6 區真實預設居民分佈（含空空鎮 6 隻、乾巴巴 5 隻等）
const mockRegionAssignments = {};
regionData.regions.forEach(r => {
  mockRegionAssignments[r.id] = [...(r.defaultPokemonIds || [])];
});
// 額外多配幾隻至空空鎮方便驗證同區多環境分組（無畏小子＋飛腿郎＋快拳郎＋戰舞郎全進空空鎮之外再加小火龍/火恐龍）
const paletteIdSet = new Set(mockRegionAssignments.palette_town);
['pkm_s1_1', 'pkm_s1_2', 'pkm_s1_3', 'pkm_s1_4', 'pkm_s1_5', 'pkm_s1_6', 'pkm_s1_7', 'pkm_s1_8'].forEach(id => {
  if (!paletteIdSet.has(id)) {
    mockRegionAssignments.palette_town.push(id);
    paletteIdSet.add(id);
  }
});

const savedCalls = [];
const pkmMap = new Map(pokemons.map(p => [p.id, p]));
const simCtx = {
  window: {
    PokopiaMatchmaker: spiedMm,
    POKOPIA_DATA: { pokemons },
    POKOPIA_PREFERENCES_DB: prefDb,
    POKOPIA_REGION_DATA: regionData
  },
  DOM: mockDOM,
  STORAGE_KEY_MATCHMAKER_GROUPS: 'pokopia_matchmaker_groups_v1',
  STORAGE_KEY_PKM_BUILT: 'pokopia_pkm_built_v1',
  FALLBACK_SPRITE: 'fallback.png',
  SPECIALTY_ICONS: {},
  document: {
    querySelector: (sel) => {
      const m = sel.match(/^article\.mm-group-card\[data-mm-card="([^"]+)"\]$/);
      if (!m) return null;
      const key = m[1];
      if (!liveCardFooters.has(key)) {
        liveCardFooters.set(key, makeEl());
      }
      if (!liveCardPrefBtns.has(key)) {
        liveCardPrefBtns.set(key, []);
      }
      return {
        querySelector: (sub) => sub === '.mm-items-footer' ? liveCardFooters.get(key) : null,
        querySelectorAll: (sub) => sub === '[data-mm-pref-card]' ? liveCardPrefBtns.get(key) : []
      };
    }
  },
  state: {
    searchQuery: '',
    pkmChecked: {},
    pkmBuilt: {},
    matchmakerGroups: [],
    mmPreferEvo: true,
    mmScope: 'all',
    mmRegionFilter: 'all',
    mmRegionMode: 'local',
    mmEnvFilter: 'all',
    mmSpecFilter: 'all',
    mmVisibleLimit: 24,
    mmExpandedItems: {},
    mmCardDrawers: {},
    mmActivePickerGroupId: null,
    mmPickerQuery: '',
    mmMyGroupsCollapsed: false,
    mmSuggestedCollapsed: false
  },
  escapeHTML: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
  getPkmByIdMap: () => pkmMap,
  getRegionAssignments: () => mockRegionAssignments,
  getPokemonCurrentRegion: (pid) => {
    for (const r of regionData.regions) {
      if ((mockRegionAssignments[r.id] || []).includes(pid)) {
        return { regionId: r.id, regionName: r.name };
      }
    }
    return null;
  },
  saveProgress: (k, v) => savedCalls.push({ key: k, value: JSON.parse(JSON.stringify(v)) }),
  renderStats: () => {}
};

vm.runInNewContext(ctrlSrc, simCtx);
const ui = simCtx.window.PokopiaMatchmakerUI;

// 5.1 初始渲染：先顯示 24 組 ＋ 顯示載入更多鈕
ui.render();
assert.strictEqual((mockDOM.mmSuggestedList.innerHTML.match(/<article class="mm-group-card"/g) || []).length, 24, '初次應僅渲染前 24 組維持流暢度');
assert.strictEqual(mockDOM.mmLoadMoreWrap.classList.contains('hidden'), false, '剩餘組別應顯示載入更多按鈕');
assert.ok(mockDOM.mmSuggestedList.innerHTML.includes('無畏小子') && mockDOM.mmSuggestedList.innerHTML.includes('相容 30/30 · 100%'), '首頁應呈現滿分無畏小子家族組');

// 5.2 收編第 1 組（4 隻）→ 我的房屋變 1 棟，且這 4 隻從下方推薦清單自動排除
const top1Ids = top1.members.map(m => m.id);
const adopted = ui.adoptGroup(top1Ids, '無畏小子之家');
assert.ok(adopted && simCtx.state.matchmakerGroups.length === 1);
assert.strictEqual(mockDOM.mmMyGroupsBadge.textContent, '1 棟');
assert.strictEqual(mockDOM.mmSuggestedList.innerHTML.includes('無畏小子'), false, '已收編至我的房屋的寶可夢應自動從推薦清單排除');
assert.strictEqual(savedCalls[savedCalls.length - 1].key, 'pokopia_matchmaker_groups_v1', '收編應觸發雲端存檔');

// 5.3 整組標記已打造 → 同步更新 pkmBuilt，且切換「尚未建房」不會出現已打造者
ui.markGroupBuilt(top1Ids);
top1Ids.forEach(id => assert.strictEqual(simCtx.state.pkmBuilt[id], true, `整組標記已打造必須設 ${id} 為 true`));
assert.strictEqual(savedCalls[savedCalls.length - 1].key, 'pokopia_pkm_built_v1');

// 5.4 刪除該我的房屋 → 成員歸還，切換 scope='all' 重新出現，scope='unbuilt' 仍排除（因已打造）
ui.deleteGroup(adopted.id);
assert.strictEqual(simCtx.state.matchmakerGroups.length, 0);
simCtx.state.mmScope = 'unbuilt';
ui.render();
assert.strictEqual(mockDOM.mmSuggestedList.innerHTML.includes('無畏小子'), false, '切換「尚未建房」時已打造組應被排除');

// 5.5 搜尋日文名「ナゾノクサ」定位走路草所在推薦組
simCtx.state.mmScope = 'all';
simCtx.state.searchQuery = 'ナゾノクサ';
ui.render();
assert.ok(mockDOM.mmSuggestedList.innerHTML.includes('走路草'), '搜尋日文名「ナゾノクサ」應精準定位走路草所在分組');

console.log('  ✓ PASS: 5.1 初始 24 組分頁、收編去重、整組已打造、進度範圍切換與中英日搜尋 100% 通過');

// ─────────────────────────────────────────────────────────────
// 測試組 6：地區篩選 ＋ 雙模式切換（📍 同區重配 ⇄ 🌐 跨區找組）實質行為
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 6：地區篩選與雙模式（📍 同區重配 ⇄ 🌐 跨區找組）實質行為】');

simCtx.state.searchQuery = '';
ui.setRegionFilter('all', 'local');

// 6.1 全部地區選項含 6 大城鎮＋未安置且總數恰等於 395，且雙模式切換器隱藏
assert.ok(mockDOM.mmRegionFilter.innerHTML.includes('📍 全部地區 (395)'), '地區下拉必須顯示全部 395 隻');
['空空鎮', '乾巴巴', '暗沉沉', '凸隆隆', '亮晶晶', '泡泡盆地', '未安置'].forEach(label => {
  assert.ok(mockDOM.mmRegionFilter.innerHTML.includes(label), `地區下拉缺少選項：${label}`);
});
assert.strictEqual(mockDOM.mmRegionModeSeg.classList.contains('hidden'), true, '選全部地區時必須隱藏雙模式切換器');

// 6.2 選擇「空空鎮」+ 預設「📍 同區重配」：顯示切換器，且產出房屋 100% 成員皆屬空空鎮
ui.setRegionFilter('palette_town', 'local');
assert.strictEqual(mockDOM.mmRegionModeSeg.classList.contains('hidden'), false, '選特定地區時必須顯示雙模式切換器');
assert.strictEqual(modeBtnLocal.classList.contains('active'), true, '預設必須啟用「同區重配」');
assert.strictEqual(modeBtnCross.classList.contains('active'), false);
assert.ok(mockDOM.mmSuggestedMeta.textContent.includes('📍 空空鎮同區重配'), `Meta 必須標示同區重配（實際：${mockDOM.mmSuggestedMeta.textContent}）`);

const localRenderedIds = Array.from(mockDOM.mmSuggestedList.innerHTML.matchAll(/data-pkm-id="([^"]+)"/g)).map(m => m[1]);
assert.strictEqual(localRenderedIds.length, mockRegionAssignments.palette_town.length, '同區重配應完整涵蓋空空鎮全數居民');
localRenderedIds.forEach(pid => {
  assert.ok(paletteIdSet.has(pid), `同區重配絕不可混入非空空鎮居民：${pid}`);
});

// 6.3 切換為「🌐 跨區找組」：保留全圖鑑最佳組合並篩出含空空鎮居民的組別（會包含跨區室友！）
ui.setRegionFilter('palette_town', 'cross');
assert.strictEqual(modeBtnCross.classList.contains('active'), true, '必須切換為啟用「跨區找組」');
assert.ok(mockDOM.mmSuggestedMeta.textContent.includes('🌐 含空空鎮居民'), `Meta 必須標示跨區找組（實際：${mockDOM.mmSuggestedMeta.textContent}）`);
const crossRenderedIds = Array.from(mockDOM.mmSuggestedList.innerHTML.matchAll(/data-pkm-id="([^"]+)"/g)).map(m => m[1]);
assert.ok(crossRenderedIds.length > localRenderedIds.length, '跨區找組因保留原全圖鑑最佳室友，總人數應多於純空空鎮居民數');
assert.ok(crossRenderedIds.some(pid => !paletteIdSet.has(pid)), '跨區找組應能見到跨區同組的最佳室友');
assert.ok(mockDOM.mmSuggestedList.innerHTML.includes('mm-member-reg-chip is-match'), '命中選定地區的居民應顯示高亮徽章');

// 6.4 選擇「未安置」+ 同區重配：100% 成員皆未安置於任何區域
const allAssignedIds = new Set(Object.values(mockRegionAssignments).flat());
ui.setRegionFilter('unassigned', 'local');
const unassignedRenderedIds = Array.from(mockDOM.mmSuggestedList.innerHTML.matchAll(/data-pkm-id="([^"]+)"/g)).map(m => m[1]);
assert.ok(unassignedRenderedIds.length > 0);
unassignedRenderedIds.forEach(pid => {
  assert.strictEqual(allAssignedIds.has(pid), false, `未安置同區重配不得混入已安置寶可夢：${pid}`);
});
console.log(`  ✓ PASS: 6.1 地區雙模式（空空鎮同區 ${localRenderedIds.length} 隻 100% 純淨 / 跨區含室友 ${crossRenderedIds.length} 隻 / 未安置隔離）全部通過`);

// ─────────────────────────────────────────────────────────────
// 測試組 7：卡片內互動分類裝潢抽屜 ＋ O(1) 局部更新（0 次全頁重算）
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 7：卡片互動分類裝潢抽屜（綜合／環境全42項／風格／口味／1/4 單人）與零重算效能】');

ui.setRegionFilter('all', 'local');
const firstCardKey = 'sg_sg_1'; // 無畏小子四兄弟（☀️ 明亮 4/4，運動/布製的/圓滾滾的/石頭做的/群體活動，口味 辣辣的 2/4 & 甜甜的 2/4）

// 7.1 收合預設態：只露前 6 顆預覽，不含展開抽屜區塊
const firstCardHtmlMatch = mockDOM.mmSuggestedList.innerHTML.match(/<article class="mm-group-card"[^>]*data-mm-card="sg_sg_1"[\s\S]*?<\/article>/);
assert.ok(firstCardHtmlMatch, '應渲染 sg_sg_1 卡片');
assert.strictEqual(firstCardHtmlMatch[0].includes('mm-drawer-highlight-box'), false, '收合預設態不應展開互動分類抽屜');
assert.strictEqual((firstCardHtmlMatch[0].match(/class="mm-item-chip"/g) || []).length, 6, '收合預設態應僅顯示前 6 顆一物多用預覽傢俱');

// 記錄展開前配對演算法呼叫次數，驗證接下來 6 次抽屜互動「0 次」重算！
const callsBeforeDrawer = generateCalls;

// 7.2 展開抽屜（預設亮起 ⭐ 一物多用共用）並檢查四大分類膠囊齊全
ui.toggleCardDrawer(firstCardKey, null);
const footerEl = liveCardFooters.get(firstCardKey);
assert.ok(footerEl.classList.contains('is-drawer-open'), '展開後 footer 應標記 is-drawer-open');
assert.ok(footerEl.innerHTML.includes('mm-drawer-highlight-box') && footerEl.innerHTML.includes('✨ 共同喜好亮點'), '應呈現共同喜好亮點區塊');
assert.ok(footerEl.innerHTML.includes('⭐ 一物多用共用') && footerEl.innerHTML.includes('☀️ 明亮') && footerEl.innerHTML.includes('4/4'), '應同時包含一物多用共用與環境營造膠囊');
assert.ok(footerEl.innerHTML.includes('訓練用的') && footerEl.innerHTML.includes('🍽️ 辣辣的') && footerEl.innerHTML.includes('2/4'), '應包含共同風格（訓練用的）與組內重複口味膠囊（辣辣的 2/4）');
assert.ok(footerEl.innerHTML.includes('data-mm-drawer-panel="combo"'), '預設應亮起 combo 綜合共用清單');

// 7.3 切換至環境營造（☀️ 明亮）→ 必須完整渲染全部 42 項（不可截斷為 24 項！）
const brightEnv = (prefDb.environments || []).find(e => e.name === '明亮');
assert.ok(brightEnv && brightEnv.items.length >= 40, '資料庫明亮環境應含 40+ 營造傢俱');
ui.openCardDrawerTab(firstCardKey, 'env', '☀️ 明亮', false);
assert.ok(footerEl.innerHTML.includes(`環境營造傢俱：☀️ 明亮（共 ${brightEnv.items.length} 項）`), '環境標題應標示真實完整項數');
assert.strictEqual((footerEl.innerHTML.match(/class="mm-drawer-item-card"/g) || []).length, brightEnv.items.length, `環境營造應完整顯示全部 ${brightEnv.items.length} 項，不可截斷`);

// 7.4 切換至共同風格（訓練用的）與重複口味（辣辣的）
const exThing = (prefDb.things || []).find(t => t.name === '訓練用的');
assert.ok(exThing && exThing.items.length > 0, '資料庫必須收錄「訓練用的」風格物品');
ui.openCardDrawerTab(firstCardKey, 'thing', '訓練用的', false);
assert.strictEqual((footerEl.innerHTML.match(/class="mm-drawer-item-card"/g) || []).length, exThing.items.length, '共同風格應顯示全部對應傢俱');

const spicyTaste = (prefDb.tastes || []).find(t => t.name === '辣辣的');
ui.openCardDrawerTab(firstCardKey, 'taste', '辣辣的', false);
assert.strictEqual((footerEl.innerHTML.match(/class="mm-drawer-item-card"/g) || []).length, spicyTaste.foods.length, '口味膠囊應顯示全部對應食物');

// 7.5 實測點擊 1/N 單人獨有喜好（動態定位前 24 組中含單人獨有風格的房屋）→ 直接展開、附上 is-solo 膠囊並亮起卡片按鈕
const groupWithSolo = groupsEvo.slice(0, 24).find(g => Object.values(g.tagCounts || {}).includes(1));
assert.ok(groupWithSolo, '前 24 組中應存在具單人獨有風格的房屋可供驗證');
const soloTag = Object.entries(groupWithSolo.tagCounts).find(([, cnt]) => cnt === 1)[0];
const soloCardKey = `sg_${groupWithSolo.id}`;
const soloBtnMock = makeEl({ 'data-mm-pref-card': soloCardKey, 'data-mm-pref-type': 'thing', 'data-mm-pref-key': soloTag });
liveCardPrefBtns.set(soloCardKey, [soloBtnMock]);
ui.openCardDrawerTab(soloCardKey, 'thing', soloTag, true);
const soloFooter = liveCardFooters.get(soloCardKey);
assert.ok(soloFooter.innerHTML.includes('mm-drawer-pill is-solo active') && soloFooter.innerHTML.includes(soloTag), `點擊單人喜好「${soloTag}」應動態呈現高亮 is-solo 上下文膠囊`);
assert.ok(soloFooter.innerHTML.includes(`喜歡風格傢俱／物品：${soloTag}`), '應正確顯示該單人喜好的完整傢俱清單');
assert.strictEqual(soloBtnMock.classList.contains('is-pref-active'), true, '卡片上該單人標籤按鈕應同步亮起 is-pref-active');

// 7.6 點擊 ✕ 收合抽屜 → 回到精簡 6 顆預覽狀態
ui.closeCardDrawer(firstCardKey);
assert.strictEqual(footerEl.classList.contains('is-drawer-open'), false, '收合後應移除 is-drawer-open');
assert.strictEqual(footerEl.innerHTML.includes('mm-drawer-highlight-box'), false, '收合後應隱藏抽屜');
assert.strictEqual((footerEl.innerHTML.match(/class="mm-item-chip"/g) || []).length, 6, '收合後應恢復 6 顆預覽傢俱');

// 7.7 效能斷言：上述所有展開／切換／單人查詢／收合操作均為 O(1) 局部更新，0 次觸發全頁配對重算！
assert.strictEqual(generateCalls, callsBeforeDrawer, `卡片互動抽屜所有操作不得觸發全頁重算（實際多了 ${generateCalls - callsBeforeDrawer} 次）`);

console.log(`  ✓ PASS: 7.1 互動分類抽屜（綜合／明亮全 ${brightEnv.items.length} 項／風格／口味／1/4 單人直達／收合）＋ 0 次重算效能驗證 100% 通過`);

console.log('\n========================================================================');
console.log('🎉 Pokopia 「🏠 室友配對（合住規劃）」進階升級 (v4.101.41) — 100% PASS！');
console.log('========================================================================');

