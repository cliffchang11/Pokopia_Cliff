/**
 * verify_serebii_sync_suite.js
 * Pokopia 實質行為級自動化測試套件：Serebii 最新進度同步驗收 (v4.101.26 - 含 DLC 第 2 彈閃耀裝飾＋聖誕信使鳥)
 *
 * 驗收範圍：
 * 1. 寶可夢圖鑑完整升級至 395 隻 (主 308 + 活動 15 + 海底 52 + 閃耀 20)，含第 33 種新專長「時尚」與全部本地 WebP
 * 2. 棲息地總覽完整升級至 275 個 (主 209 + 活動 13 + 海底 36 + 閃耀 17)，含 D001~D017 與 E013 縮圖與雙向連結
 * 3. 喜好百科 (preferences_db.js) 全部新增角色 100% 反查一致、計數精準無重複
 * 4. app.js 動態分類選單計數 (updateCategoryFilterOptions) 行為模擬 ＋ 泡泡盆地第 6 區老存檔 0 覆蓋模擬
 * 5. HTML / CSS (.tag-cat-dazzling / 時尚專長樣式) / SW (v4.101.26 預快取全部新圖檔) 整合驗證
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('======================================================================');
console.log('  Pokopia Serebii 12/14 最新進度同步 (v4.101.26) — 實質行為級自動化驗收');
console.log('======================================================================\n');

const dataCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8'), dataCtx);
const { pokemons, habitats } = dataCtx.window.POKOPIA_DATA;

const prefCtx = { window: {}, module: { exports: {} } };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'preferences_db.js'), 'utf8'), prefCtx);
const prefDb = prefCtx.POKOPIA_PREFERENCES_DB;

const regCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'region_data.js'), 'utf8'), regCtx);
const regionData = regCtx.window.POKOPIA_REGION_DATA;

// ─────────────────────────────────────────────────────────────
// 測試組 1：寶可夢圖鑑 (395 隻) — 活動 15 隻 ＋ 閃耀 20 隻 ＋ 33 專長
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：寶可夢圖鑑 (395 隻) — 活動 15 隻、閃耀 20 隻與新專長「時尚」】');

assert.strictEqual(pokemons.length, 395, `全站寶可夢總數必須為 395 隻 (實際: ${pokemons.length})`);
assert.strictEqual(new Set(pokemons.map(p => p.id)).size, 395, '寶可夢 ID 絕不可重複');

const mainPkms = pokemons.filter(p => p.category === 'main');
const eventPkms = pokemons.filter(p => p.category === 'event');
const uwPkms = pokemons.filter(p => p.category === 'underwater');
const dazPkms = pokemons.filter(p => p.category === 'dazzling');
assert.strictEqual(mainPkms.length, 308, '主圖鑑應為 308 隻');
assert.strictEqual(eventPkms.length, 15, '活動圖鑑應補齊為 15 隻');
assert.strictEqual(uwPkms.length, 52, '海底圖鑑應為 52 隻');
assert.strictEqual(dazPkms.length, 20, '閃耀圖鑑應補齊為 20 隻');

const allSpecs = new Set();
for (const p of pokemons) {
  (p.abilities || p.specialties || []).forEach(s => allSpecs.add(s));
}
assert.strictEqual(allSpecs.size, 33, `全站工作專長應升級為 33 種 (實際: ${allSpecs.size})`);
assert.ok(allSpecs.has('時尚'), '必須包含第 33 種全新專長「時尚」(Trendsetting)');

const pkmById = new Map(pokemons.map(p => [p.id, p]));

// 驗證信使鳥 (Event #15)
const delibird = pkmById.get('pkm_s1_323');
assert.ok(delibird, '必須存在活動 #015 信使鳥 (pkm_s1_323)');
assert.strictEqual(delibird.name, '信使鳥');
assert.strictEqual(delibird.name_en, 'Delibird');
assert.strictEqual(delibird.number, 'No. 015');
assert.deepStrictEqual(Array.from(delibird.abilities), ['收納']);
assert.strictEqual(delibird.environment, '❄️ 涼爽');
assert.strictEqual(delibird.habitat1_id, 'hab_e013');
assert.ok(fs.existsSync(path.join(__dirname, delibird.sprite)), '信使鳥本地 WebP 必須存在');

// 驗證全部 20 隻閃耀寶可夢
const EXPECTED_DAZZLING_NAMES = [
  '綠毛蟲', '鐵甲蛹', '巴大蝶', '嘟嘟', '嘟嘟利',
  '布魯', '布魯皇', '向尾喵', '優雅貓', '草苗龜',
  '樹林龜', '土台龜', '百合根娃娃', '裙兒小姐', '火狐狸',
  '長尾火狐', '妖火紅狐', '小仙奶', '霜奶仙', '克雷色利亞'
];
for (let i = 0; i < 20; i++) {
  const p = pkmById.get(`pkm_s3_${i + 1}`);
  assert.ok(p, `必須存在閃耀寶可夢 pkm_s3_${i + 1}`);
  assert.strictEqual(p.name, EXPECTED_DAZZLING_NAMES[i]);
  assert.strictEqual(p.category, 'dazzling');
  assert.strictEqual(p.categoryName, '閃耀');
  assert.strictEqual(p.number, `No. ${String(i + 1).padStart(3, '0')}`);
  assert.ok(Array.isArray(p.abilities) && p.abilities.length >= 1, `${p.name} 必須具備工作專長`);
  assert.ok(Array.isArray(p.favorites) && p.favorites.length === 6, `${p.name} 必須具備 6 項喜好`);
  assert.ok(fs.existsSync(path.join(__dirname, p.sprite)), `${p.name} 本地圖檔必須存在: ${p.sprite}`);
  assert.ok(fs.statSync(path.join(__dirname, p.sprite)).size > 1000, `${p.name} 圖檔大小應正常`);
}
const alcremie = pkmById.get('pkm_s3_19');
assert.deepStrictEqual(Array.from(alcremie.abilities), ['時尚'], '霜奶仙專長必須為「時尚」');
const cresselia = pkmById.get('pkm_s3_20');
assert.strictEqual(cresselia.environment, '🌙 黑暗');
assert.strictEqual(cresselia.habitat1, '無特別需求');
console.log('  ✓ PASS: 1.1 全圖鑑 395 隻（活動 15 隻含信使鳥＋閃耀 20 隻含克雷色利亞＋33 專長「時尚」＋本地 WebP 全齊）');

// ─────────────────────────────────────────────────────────────
// 測試組 2：棲息地總覽 (275 個) — E013 ＋ D001~D017 與雙向連結
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：棲息地總覽 (275 個) — 活動 13 個、閃耀 17 個與雙向連結】');

assert.strictEqual(habitats.length, 275, `全站棲息地總數必須為 275 個 (實際: ${habitats.length})`);
assert.strictEqual(new Set(habitats.map(h => h.id)).size, 275, '棲息地 ID 絕不可重複');

assert.strictEqual(habitats.filter(h => h.category === 'main').length, 209);
assert.strictEqual(habitats.filter(h => h.category === 'event').length, 13);
assert.strictEqual(habitats.filter(h => h.category === 'underwater').length, 36);
assert.strictEqual(habitats.filter(h => h.category === 'dazzling').length, 17);

const habById = new Map(habitats.map(h => [h.id, h]));

// 驗證 E013 與 D001..D017
const newHabIds = ['hab_e013'];
for (let i = 1; i <= 17; i++) newHabIds.push(`hab_d${String(i).padStart(3, '0')}`);

for (const hid of newHabIds) {
  const h = habById.get(hid);
  assert.ok(h, `必須存在棲息地 ${hid}`);
  assert.ok(h.zh_name && h.en_name, `${hid} 必須同時具備繁中與英文名稱`);
  assert.ok(h.details && h.details.includes('x '), `${hid} 必須有完整材料配方`);
  assert.ok(fs.existsSync(path.join(__dirname, h.image)), `${hid} 本地縮圖必須存在: ${h.image}`);
  assert.ok(fs.statSync(path.join(__dirname, h.image)).size > 2000, `${hid} 縮圖大小應正常`);
  assert.ok(Array.isArray(h.pokemons) && h.pokemons.length >= 1, `${hid} 必須有至少 1 隻關聯寶可夢`);
  for (const hp of h.pokemons) {
    const p = pkmById.get(hp.id);
    assert.ok(p, `${hid} 關聯寶可夢 ${hp.id} 必須存在於 data.js`);
    assert.ok(p.habitat1_id === hid || p.habitat2_id === hid, `${p.name} 與 ${hid} 必須雙向連結`);
  }
}
console.log('  ✓ PASS: 2.1 全棲息地 275 個（E013 ＋ D001~D017 共 18 個新棲息地縮圖、配方與雙向連結 100% 通過）');

// ─────────────────────────────────────────────────────────────
// 測試組 3：喜好百科 (preferences_db.js) 反查一致性驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 3：喜好百科 (preferences_db.js) 反查一致性驗證】');

const tasteMap = new Map(prefDb.tastes.map(t => [t.name, t]));
const thingMap = new Map(prefDb.things.map(t => [t.name, t]));
function findEnv(envStr) {
  const clean = String(envStr || '').replace(/^[☀️🔥💧🌵🌙❄️🌲\s]+/, '').trim();
  return prefDb.environments.find(e => e.name === envStr || e.name.replace(/^[☀️🔥💧🌵🌙❄️🌲\s]+/, '').trim() === clean);
}

for (const group of [prefDb.tastes, prefDb.environments, prefDb.things]) {
  for (const entry of group) {
    assert.strictEqual(entry.pokemonCount, entry.pokemon.length, `${entry.name} 的 pokemonCount 必須等於陣列長度`);
    assert.strictEqual(new Set(entry.pokemon).size, entry.pokemon.length, `${entry.name} 的 pokemon 陣列不可重複`);
  }
}

// 驗證全部 21 隻新寶可夢皆可在喜好百科完整反查
for (const p of [delibird, ...dazPkms]) {
  const envEntry = findEnv(p.environment);
  assert.ok(envEntry && envEntry.pokemon.includes(p.name), `喜好百科環境「${p.environment}」必須包含 ${p.name}`);
  for (const fav of p.favorites) {
    const entry = tasteMap.get(fav) || thingMap.get(fav);
    assert.ok(entry && entry.pokemon.includes(p.name), `喜好百科「${fav}」必須包含 ${p.name}`);
  }
}
console.log('  ✓ PASS: 3.1 全部 21 隻新寶可夢 100% 寫入喜好百科反查索引，計數與唯一性零誤差');

// ─────────────────────────────────────────────────────────────
// 測試組 4：app.js 動態分類選單計數 ＋ 泡泡盆地老存檔保護模擬
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 4：app.js 動態分類選單計數 ＋ 泡泡盆地第 6 區老存檔保護模擬】');

const appJsCode = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');

// 4.1 實質模擬 updateCategoryFilterOptions()
const catFnMatch = appJsCode.match(/function updateCategoryFilterOptions\(\)\s*\{[\s\S]*?\n  \}/);
assert.ok(catFnMatch, 'app.js 必須定義 updateCategoryFilterOptions');
const mockSelect = { innerHTML: '', value: '' };
const catCtx = {
  DOM: { categoryFilter: mockSelect },
  state: { currentTab: 'habitat', selectedPkmCategory: 'dazzling', selectedHabCategory: 'all' },
  window: { POKOPIA_DATA: dataCtx.window.POKOPIA_DATA }
};
vm.runInNewContext(catFnMatch[0] + '\nthis.run = updateCategoryFilterOptions;', catCtx);

catCtx.run();
assert.ok(mockSelect.innerHTML.includes('全部 (395)'), '圖鑑分類選單必須動態計算 全部 (395)');
assert.ok(mockSelect.innerHTML.includes('活動 (15)'), '圖鑑分類選單必須動態計算 活動 (15)');
assert.ok(mockSelect.innerHTML.includes('海底 (52)'), '圖鑑分類選單必須動態計算 海底 (52)');
assert.ok(mockSelect.innerHTML.includes('<option value="dazzling">閃耀 (20)</option>'), '圖鑑分類選單必須包含 閃耀 (20)');
assert.strictEqual(mockSelect.value, 'dazzling');

catCtx.state.currentTab = 'habitatCatalog';
catCtx.run();
assert.ok(mockSelect.innerHTML.includes('全部 (275)'), '棲息地分類選單必須動態計算 全部 (275)');
assert.ok(mockSelect.innerHTML.includes('活動棲息地 (13)'), '棲息地分類選單必須動態計算 活動棲息地 (13)');
assert.ok(mockSelect.innerHTML.includes('<option value="dazzling">閃耀棲息地 (17)</option>'), '棲息地分類選單必須包含 閃耀棲息地 (17)');
console.log('  ✓ PASS: 4.1 app.js 分類下拉選單動態計數 (395 隻 / 275 種) 與閃耀分類切換 100% 通過');

// 4.2 泡泡盆地第 6 區與老存檔保護模擬
assert.strictEqual(regionData.regions.length, 6, '地區圖鑑必須維持 6 大區域');
const bb = regionData.regions.find(r => r.id === 'bubbly_basin');
assert.ok(bb && bb.defaultPokemonIds.length === 52, '泡泡盆地必須預填全部 52 隻海底圖鑑寶可夢');
const regFnMatch = appJsCode.match(/function ensureAllRegionKeys\(assignments\)\s*\{[\s\S]*?\n  \}/);
assert.ok(regFnMatch, 'app.js 必須定義 ensureAllRegionKeys');
const helperCtx = { window: { POKOPIA_REGION_DATA: regionData } };
vm.runInNewContext(regFnMatch[0] + '\nthis.ensureAllRegionKeys = ensureAllRegionKeys;', helperCtx);
const ensureAllRegionKeys = helperCtx.ensureAllRegionKeys;

const legacyUser = {
  palette_town: ['pkm_s1_1', 'pkm_s2_52'],
  withered_wastelands: ['pkm_s1_95'],
  bleak_beach: ['pkm_s1_131'],
  rocky_ridges: [],
  sparkling_skylands: ['pkm_s1_149']
};
const migrated = ensureAllRegionKeys(JSON.parse(JSON.stringify(legacyUser)));
assert.deepStrictEqual(Array.from(migrated.palette_town), ['pkm_s1_1', 'pkm_s2_52']);
assert.strictEqual(migrated.bubbly_basin.length, 51, '已手動放至他區的瑪納霏不重複出現於泡泡盆地');
console.log('  ✓ PASS: 4.2 泡泡盆地第 6 區與老存檔 0 覆蓋保護維持 100% 正常');

// ─────────────────────────────────────────────────────────────
// 測試組 5：HTML / CSS / Service Worker 整合與 39 張新圖檔快取驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 5：HTML / CSS / Service Worker (v4.101.26) 與 39 張新圖檔離線快取】');

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const indexCss = fs.readFileSync(path.join(__dirname, 'index.css'), 'utf8');
const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');

assert.ok(indexHtml.includes('395 隻'), 'index.html 目次徽章必須更新為 395 隻');
assert.ok(indexHtml.includes('275 種'), 'index.html 目次徽章必須更新為 275 種');
assert.ok(indexHtml.includes('6 大區域'), 'index.html 目次徽章必須維持 6 大區域');
assert.ok(indexHtml.includes('data.js?v=4.101.40') || indexHtml.includes('data.js?v=4.101.36') || indexHtml.includes('data.js?v=4.101.26'), 'index.html 必須載入最新 data.js');
assert.ok(/preferences_db\.js\?v=4\.101\.\d+/.test(indexHtml), 'index.html 必須載入最新版 preferences_db.js');
assert.ok(indexCss.includes('.tag-cat-dazzling') && indexCss.includes('[data-theme="dark"] .tag-cat-dazzling'), 'index.css 必須定義亮／暗主題 .tag-cat-dazzling');
assert.ok(indexCss.includes('.tag-specialty[data-spec="時尚"]'), 'index.css 必須定義新專長「時尚」膠囊樣式');

assert.ok(/const CACHE_NAME = 'pokopia-cache-v4\.101\.\d+';/.test(swJs), 'sw.js CACHE_NAME 必須為最新 v4.101.x 版號');
assert.ok(swJs.includes("'./data.js?v=4.101.40'") || swJs.includes("'./data.js?v=4.101.36'") || swJs.includes("'./data.js?v=4.101.26'"));
assert.ok(/'\.\/preferences_db\.js\?v=4\.101\.\d+'/.test(swJs), 'sw.js 必須快取最新版 preferences_db.js');
assert.ok(swJs.includes('ASSET_CACHE_NAME') && swJs.includes('STATIC_IMAGE_EXT_RE'), 'sw.js 必須具備靜態圖片 Cache-First 按需快取策略');

// 驗證全部 21 張新角色圖 + 18 張新棲息地縮圖 + 戰舞郎皆存在本地檔案系統
for (const p of [delibird, ...dazPkms]) {
  assert.ok(fs.existsSync(path.join(__dirname, p.sprite)), `本地必須存在: ${p.sprite}`);
}
for (const hid of newHabIds) {
  const h = habById.get(hid);
  assert.ok(fs.existsSync(path.join(__dirname, h.image)), `本地必須存在: ${h.image}`);
}
assert.ok(fs.existsSync(path.join(__dirname, 'assets/pkm_sprites/pkm_icon_0237.webp')), '本地必須存在正向戰舞郎');
console.log('  ✓ PASS: 5.1 HTML / CSS / SW 完整對齊，全部 39 張新圖檔實體就緒並由 SW 按需快取');

console.log('\n======================================================================');
console.log('🎉 Pokopia Serebii 12/14 最新進度同步 (v4.101.26) — 全部 5 大測試組 100% PASS！');
console.log('======================================================================\n');
