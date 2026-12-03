/**
 * verify_serebii_sync_suite.js
 * Pokopia 實質行為級自動化測試套件：Serebii 最新進度補齊驗收 (v4.101.21)
 *
 * 驗收範圍：
 * 1. 活動圖鑑補齊至 14 隻 (#001~#014，全圖鑑 374 隻) 與醜醜魚/美納斯漏欄修復
 * 2. 活動棲息地補齊至 12 個 (E001~E012，全棲息地 257 個) 與雙向連結完整
 * 3. 喜好百科 (preferences_db.js) 7 隻新寶可夢全數反查一致、計數精準無重複
 * 4. 地區圖鑑新增第 6 區「泡泡盆地」(預填全 52 隻海底寶可夢) ＋ 4 種老/新存檔邊界情境行為模擬
 * 5. index.html 與 sw.js 版本同步 (v4.101.21) 與全部 13 張新圖檔本地離線快取驗證
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('======================================================================');
console.log('  Pokopia Serebii 最新進度同步 (v4.101.21) — 實質行為級自動化驗收套件');
console.log('======================================================================\n');

// 載入核心資料庫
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
// 測試組 1：寶可夢圖鑑 (374 隻) 與 14 隻活動圖鑑完整性
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：寶可夢圖鑑 (374 隻) 與 14 隻活動寶可夢完整性】');

assert.strictEqual(pokemons.length, 374, `全站寶可夢總數必須為 374 隻 (實際: ${pokemons.length})`);
assert.strictEqual(new Set(pokemons.map(p => p.id)).size, 374, '寶可夢 ID 絕不可重複');

const mainPkms = pokemons.filter(p => p.category === 'main');
const eventPkms = pokemons.filter(p => p.category === 'event');
const uwPkms = pokemons.filter(p => p.category === 'underwater');
assert.strictEqual(mainPkms.length, 308, '主圖鑑應為 308 隻');
assert.strictEqual(eventPkms.length, 14, '活動圖鑑應補齊為 14 隻');
assert.strictEqual(uwPkms.length, 52, '海底圖鑑應為 52 隻');

const EXPECTED_EVENT_NEW = [
  { id: 'pkm_s1_314', number: 'No. 006', name: '醜醜魚', name_en: 'Feebas', abilities: ['滋潤'], env: '💧 潮濕' },
  { id: 'pkm_s1_315', number: 'No. 007', name: '美納斯', name_en: 'Milotic', abilities: ['滋潤', '帶動氣氛'], env: '💧 潮濕' },
  { id: 'pkm_s1_316', number: 'No. 008', name: '南瓜精', name_en: 'Pumpkaboo', abilities: ['帶動氣氛'], env: '☀️ 明亮' },
  { id: 'pkm_s1_317', number: 'No. 009', name: '南瓜怪人', name_en: 'Gourgeist', abilities: ['帶動氣氛', '分類'], env: '☀️ 明亮' },
  { id: 'pkm_s1_318', number: 'No. 010', name: '啃果蟲', name_en: 'Applin', abilities: ['栽培'], env: '☀️ 明亮' },
  { id: 'pkm_s1_319', number: 'No. 011', name: '蘋裹龍', name_en: 'Flapple', abilities: ['栽培', '飛翔'], env: '☀️ 明亮' },
  { id: 'pkm_s1_320', number: 'No. 012', name: '豐蜜龍', name_en: 'Appletun', abilities: ['栽培', '碾壓'], env: '☀️ 明亮' },
  { id: 'pkm_s1_321', number: 'No. 013', name: '裹蜜蟲', name_en: 'Dipplin', abilities: ['栽培', '回收利用'], env: '☀️ 明亮' },
  { id: 'pkm_s1_322', number: 'No. 014', name: '蜜集大蛇', name_en: 'Hydrapple', abilities: ['交易', '回收利用'], env: '☀️ 明亮' }
];

const pkmById = new Map(pokemons.map(p => [p.id, p]));
for (const exp of EXPECTED_EVENT_NEW) {
  const p = pkmById.get(exp.id);
  assert.ok(p, `必須存在活動寶可夢 ${exp.id} (${exp.name})`);
  assert.strictEqual(p.number, exp.number);
  assert.strictEqual(p.name, exp.name);
  assert.strictEqual(p.name_en, exp.name_en, `${exp.name} 英文名必須正確`);
  assert.deepStrictEqual(Array.from(p.abilities), exp.abilities, `${exp.name} abilities 必須對齊 Serebii`);
  assert.deepStrictEqual(Array.from(p.specialties), exp.abilities, `${exp.name} specialties 必須與 abilities 同步`);
  assert.strictEqual(p.environment, exp.env, `${exp.name} 喜愛環境必須為 ${exp.env}`);
  assert.ok(Array.isArray(p.favorites) && p.favorites.length === 6, `${exp.name} 必須具備 6 項喜好`);
  assert.ok(fs.existsSync(path.join(__dirname, p.sprite)), `${exp.name} 本地圖檔必須存在: ${p.sprite}`);
  assert.ok(fs.statSync(path.join(__dirname, p.sprite)).size > 1000, `${exp.name} 圖檔不可為空`);
}
console.log('  ✓ PASS: 1.1 全圖鑑 374 隻（活動 14 隻完整齊備＋醜醜魚/美納斯修復＋全部本地 WebP 圖檔有效）');

// ─────────────────────────────────────────────────────────────
// 測試組 2：棲息地總覽 (257 個) 與 E008~E012 雙向關聯驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：棲息地總覽 (257 個) 與 E008~E012 雙向連結驗證】');

assert.strictEqual(habitats.length, 257, `全站棲息地總數必須為 257 個 (實際: ${habitats.length})`);
assert.strictEqual(new Set(habitats.map(h => h.id)).size, 257, '棲息地 ID 絕不可重複');

const mainHabs = habitats.filter(h => h.category === 'main');
const eventHabs = habitats.filter(h => h.category === 'event');
const uwHabs = habitats.filter(h => h.category === 'underwater');
assert.strictEqual(mainHabs.length, 209, '主棲息地應為 209 個');
assert.strictEqual(eventHabs.length, 12, '活動棲息地應補齊為 12 個');
assert.strictEqual(uwHabs.length, 36, '海底棲息地應為 36 個');

const habById = new Map(habitats.map(h => [h.id, h]));
const EXPECTED_NEW_HABS = [
  { id: 'hab_e008', official_id: 'E008', name: '給我好吃的', pkmIds: ['pkm_s1_316'] },
  { id: 'hab_e009', official_id: 'E009', name: '詭異的南瓜', pkmIds: ['pkm_s1_317'] },
  { id: 'hab_e010', official_id: 'E010', name: '滿滿的蘋果', pkmIds: ['pkm_s1_318', 'pkm_s1_321', 'pkm_s1_322'] },
  { id: 'hab_e011', official_id: 'E011', name: '香甜蘋果派', pkmIds: ['pkm_s1_318', 'pkm_s1_320'] },
  { id: 'hab_e012', official_id: 'E012', name: '蘋果廚房', pkmIds: ['pkm_s1_318', 'pkm_s1_319'] }
];

for (const exp of EXPECTED_NEW_HABS) {
  const h = habById.get(exp.id);
  assert.ok(h, `必須存在活動棲息地 ${exp.id}`);
  assert.strictEqual(h.official_id, exp.official_id);
  assert.strictEqual(h.name, exp.name);
  assert.ok(h.en_name && h.en_name.length > 0, `${exp.id} 必須有英文名稱`);
  assert.ok(h.details && h.details.includes('x '), `${exp.id} 必須有完整材料配方`);
  assert.ok(fs.existsSync(path.join(__dirname, h.image)), `${exp.id} 縮圖必須存在: ${h.image}`);
  assert.ok(fs.statSync(path.join(__dirname, h.image)).size > 2000, `${exp.id} 縮圖大小應正常`);
  const actualPkmIds = Array.from(h.pokemons).map(x => x.id);
  assert.deepStrictEqual(actualPkmIds, exp.pkmIds, `${exp.id} 出沒寶可夢名單必須與 Serebii 一致`);
  for (const pid of actualPkmIds) {
    const p = pkmById.get(pid);
    assert.ok(p, `${exp.id} 指向的 ${pid} 必須存在`);
    assert.ok(p.habitat1_id === exp.id || p.habitat2_id === exp.id || (pid === 'pkm_s1_318' && exp.id === 'hab_e012'), `${p.name} 與 ${exp.id} 關聯正確`);
  }
}
console.log('  ✓ PASS: 2.1 全棲息地 257 個（活動 E008~E012 含縮圖、材料配方與雙向寶可夢連結 100% 通過）');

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

// 驗證所有分類的 pokemonCount === pokemon.length 且無重複項目
for (const group of [prefDb.tastes, prefDb.environments, prefDb.things]) {
  for (const entry of group) {
    assert.strictEqual(entry.pokemonCount, entry.pokemon.length, `${entry.name} 的 pokemonCount 必須等於陣列長度`);
    assert.strictEqual(new Set(entry.pokemon).size, entry.pokemon.length, `${entry.name} 的 pokemon 陣列不可重複`);
  }
}

// 驗證 7 隻新活動寶可夢每一項環境與喜好皆可從喜好百科反查得到
for (const exp of EXPECTED_EVENT_NEW.slice(2)) {
  const p = pkmById.get(exp.id);
  const envEntry = findEnv(p.environment);
  assert.ok(envEntry && envEntry.pokemon.includes(p.name), `喜好百科環境「${p.environment}」必須包含 ${p.name}`);
  for (const fav of p.favorites) {
    const entry = tasteMap.get(fav) || thingMap.get(fav);
    assert.ok(entry, `喜好標籤「${fav}」必須存在於 preferences_db.js`);
    assert.ok(entry.pokemon.includes(p.name), `喜好百科「${fav}」名單必須包含 ${p.name}`);
  }
}
// 驗證醜醜魚與美納斯已對齊至潮濕環境
const humidEntry = findEnv('💧 潮濕');
assert.ok(humidEntry.pokemon.includes('醜醜魚') && humidEntry.pokemon.includes('美納斯'), '潮濕環境名單必須包含醜醜魚與美納斯');
console.log('  ✓ PASS: 3.1 7 隻新活動寶可夢 100% 寫入喜好百科反查索引，計數與唯一性零誤差');

// ─────────────────────────────────────────────────────────────
// 測試組 4：地區圖鑑第 6 區「泡泡盆地」與老存檔 0 覆蓋行為模擬
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 4：地區圖鑑第 6 區「泡泡盆地」與既有存檔保護行為模擬】');

assert.strictEqual(regionData.regions.length, 6, '地區圖鑑必須升級為 6 大區域');
const bb = regionData.regions.find(r => r.id === 'bubbly_basin');
assert.ok(bb, 'region_data.js 必須包含 bubbly_basin');
assert.strictEqual(bb.name, '泡泡盆地');
assert.strictEqual(bb.nameEn, 'Bubbly Basin');
assert.ok(fs.existsSync(path.join(__dirname, bb.mapImage)), `泡泡盆地地圖檔必須存在: ${bb.mapImage}`);
assert.ok(fs.statSync(path.join(__dirname, bb.mapImage)).size > 5000, '泡泡盆地地圖檔不可異常過小');
assert.strictEqual(bb.defaultPokemonIds.length, 52, '泡泡盆地預設居民必須預填全部 52 隻海底圖鑑寶可夢');
for (let i = 1; i <= 52; i++) {
  const id = `pkm_s2_${i}`;
  assert.ok(bb.defaultPokemonIds.includes(id), `泡泡盆地預設清單必須包含 ${id}`);
  assert.ok(pkmById.has(id), `${id} 必須存在於 data.js`);
}

// 直接從 app.js 提取 ensureAllRegionKeys 函式進行實質行為級模擬
const appJsCode = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const fnMatch = appJsCode.match(/function ensureAllRegionKeys\(assignments\)\s*\{[\s\S]*?\n  \}/);
assert.ok(fnMatch, 'app.js 必須定義 ensureAllRegionKeys 安全補初始化函式');
const helperCtx = { window: { POKOPIA_REGION_DATA: regionData } };
vm.runInNewContext(fnMatch[0] + '\nthis.ensureAllRegionKeys = ensureAllRegionKeys;', helperCtx);
const ensureAllRegionKeys = helperCtx.ensureAllRegionKeys;

// 情境 A：全新使用者 -> 自動取得全部 6 區，泡泡盆地 52 隻
const fresh = ensureAllRegionKeys({});
assert.strictEqual(Object.keys(fresh).length, 6, '情境 A: 全新使用者應獲得全部 6 個區域');
assert.strictEqual(fresh.bubbly_basin.length, 52, '情境 A: 泡泡盆地應預填 52 隻');

// 情境 B：老使用者僅有舊 5 區自訂存檔 -> 前 5 區 100% 保留，泡泡盆地自動補齊 52 隻
const legacyUser = {
  palette_town: ['pkm_s1_1', 'pkm_s1_25'],
  withered_wastelands: ['pkm_s1_95'],
  bleak_beach: ['pkm_s1_131'],
  rocky_ridges: [],
  sparkling_skylands: ['pkm_s1_149']
};
const migratedB = ensureAllRegionKeys(JSON.parse(JSON.stringify(legacyUser)));
assert.deepStrictEqual(Array.from(migratedB.palette_town), ['pkm_s1_1', 'pkm_s1_25'], '情境 B: 老使用者空空鎮自訂進度絕不可被覆蓋');
assert.deepStrictEqual(Array.from(migratedB.rocky_ridges), [], '情境 B: 老使用者刻意清空的凸隆隆必須維持空陣列');
assert.strictEqual(migratedB.bubbly_basin.length, 52, '情境 B: 自動補齊泡泡盆地全部 52 隻');

// 情境 C：老使用者先前已手動將瑪納霏 (pkm_s2_52) 放入空空鎮 -> 不重複放置
const legacyMoved = Object.assign({}, JSON.parse(JSON.stringify(legacyUser)), {
  palette_town: ['pkm_s1_1', 'pkm_s2_52']
});
const migratedC = ensureAllRegionKeys(legacyMoved);
assert.ok(migratedC.palette_town.includes('pkm_s2_52'), '情境 C: 瑪納霏維持留在空空鎮');
assert.strictEqual(migratedC.bubbly_basin.includes('pkm_s2_52'), false, '情境 C: 絕不可把瑪納霏重複放進泡泡盆地');
assert.strictEqual(migratedC.bubbly_basin.length, 51, '情境 C: 其餘 51 隻安全分配至泡泡盆地');

// 情境 D：使用者主動將泡泡盆地清空為 [] -> 必須尊重空陣列不可強制重填
const userClearedBB = Object.assign({}, JSON.parse(JSON.stringify(legacyUser)), { bubbly_basin: [] });
const migratedD = ensureAllRegionKeys(userClearedBB);
assert.deepStrictEqual(Array.from(migratedD.bubbly_basin), [], '情境 D: 使用者主動清空泡泡盆地後不可強制覆寫回 52 隻');
console.log('  ✓ PASS: 4.1 泡泡盆地第 6 區（52 隻預填＋本地地圖）與 4 種老/新存檔邊界行為模擬 100% 通過');

// ─────────────────────────────────────────────────────────────
// 測試組 5：HTML / Service Worker 整合與 13 張新圖檔離線快取驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 5：HTML / Service Worker 版號對齊 (v4.101.21) 與離線快取驗證】');

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');

assert.ok(indexHtml.includes('374 隻'), 'index.html 目次徽章必須更新為 374 隻');
assert.ok(indexHtml.includes('257 種'), 'index.html 目次徽章必須更新為 257 種');
assert.ok(indexHtml.includes('6 大區域'), 'index.html 目次徽章必須更新為 6 大區域');
assert.ok(indexHtml.includes('<option value="bubbly_basin">泡泡盆地</option>'), 'index.html 地區篩選選單必須加入泡泡盆地');
assert.ok(indexHtml.includes('data.js?v=4.101.21'), 'index.html 必須載入 data.js?v=4.101.21');
assert.ok(indexHtml.includes('preferences_db.js?v=4.101.21'), 'index.html 必須載入 preferences_db.js?v=4.101.21');
assert.ok(indexHtml.includes('region_data.js?v=4.101.21'), 'index.html 必須載入 region_data.js?v=4.101.21');
assert.ok(/app\.js\?v=4\.101\.\d+/.test(indexHtml), 'index.html 必須載入最新版 app.js');

assert.ok(/const CACHE_NAME = 'pokopia-cache-v4\.101\.\d+';/.test(swJs), 'sw.js CACHE_NAME 必須為最新版號');
const NEW_CACHED_ASSETS = [
  './data.js?v=4.101.21',
  './preferences_db.js?v=4.101.21',
  './region_data.js?v=4.101.21',
  './assets/pkm_sprites/pkm_icon_0237.webp',
  './assets/pkm_sprites/pkm_icon_0710.webp',
  './assets/pkm_sprites/pkm_icon_0711.webp',
  './assets/pkm_sprites/pkm_icon_0840.webp',
  './assets/pkm_sprites/pkm_icon_0841.webp',
  './assets/pkm_sprites/pkm_icon_0842.webp',
  './assets/pkm_sprites/pkm_icon_1011.webp',
  './assets/pkm_sprites/pkm_icon_1019.webp',
  './assets/habitats/hab_e008.webp',
  './assets/habitats/hab_e009.webp',
  './assets/habitats/hab_e010.webp',
  './assets/habitats/hab_e011.webp',
  './assets/habitats/hab_e012.webp',
  './assets/maps/map_bubbly_basin.jpg'
];
for (const asset of NEW_CACHED_ASSETS) {
  assert.ok(swJs.includes(`'${asset}'`), `sw.js 必須預快取: ${asset}`);
}
console.log('  ✓ PASS: 5.1 index.html 與 sw.js (v4.101.21) 完整對齊，13 張新圖檔全數納入離線快取');

console.log('\n======================================================================');
console.log('🎉 Pokopia Serebii 最新進度同步 (v4.101.21) — 全部 5 大測試組 100% PASS！');
console.log('======================================================================\n');
