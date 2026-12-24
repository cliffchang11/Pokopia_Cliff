/**
 * verify_pkm_detail_jp_en_suite.js
 * Pokopia 實質行為級自動化測試套件：寶可夢詳情彈窗並排日／英文名稱與日文搜尋支援 (v4.101.36)
 *
 * 驗收涵蓋範圍：
 * 1. data.js 全 395 隻寶可夢官方 name_jp（日文片假名／平假名）與純英文 name_en 完整性（0 遺漏、0 中文殘留）
 * 2. 特殊稱號與形態校正驗證（巨蔓藤／博士對調修復、Hoppip 拼字修復、西海／東海、帕底亞、米立龍、洛托姆、顫弦蠑螈、輕飄飄／胖嘟嘟）
 * 3. index.html / index.css / sw.js 結構、並排彈性換行樣式、暗色模式與 v4.101.36 版號對齊
 * 4. 實質行為級模擬：執行 app.js openPkmDetailModal 標題渲染（一般／形態／缺省邊界）與日／英雙語搜尋命中驗證
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('========================================================================');
console.log('  Pokopia 寶可夢詳情彈窗日／英文名稱 (v4.101.36) — 實質行為級自動化驗收');
console.log('========================================================================\n');

const dataCtx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8'), dataCtx);
const pokemons = dataCtx.window.POKOPIA_DATA.pokemons;

// ─────────────────────────────────────────────────────────────
// 測試組 1：全 395 隻寶可夢 name_jp / name_en 完整性與形態校正
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：全 395 隻寶可夢官方日文名與校正後英文名完整性】');

assert.strictEqual(pokemons.length, 395, `寶可夢總數必須為 395（實際: ${pokemons.length}）`);

const KANA_RE = /[\u3040-\u30FF]/;
const NON_ASCII_RE = /[^\x00-\x7F]/;

for (const p of pokemons) {
  assert.ok(typeof p.name_jp === 'string' && p.name_jp.trim().length >= 2, `缺少 name_jp: ${p.id} (${p.name})`);
  assert.ok(KANA_RE.test(p.name_jp), `name_jp 必須包含日文假名: ${p.id} -> ${p.name_jp}`);
  assert.ok(typeof p.name_en === 'string' && p.name_en.trim().length >= 2, `缺少 name_en: ${p.id} (${p.name})`);
  assert.strictEqual(NON_ASCII_RE.test(p.name_en), false, `name_en 不應含非 ASCII／中文殘留: ${p.id} -> ${p.name_en}`);
}

const SPOT_CHECKS = [
  ['pkm_s1_1',   '妙蛙種子',         'フシギダネ',               'Bulbasaur'],
  ['pkm_s1_13',  '走路草',           'ナゾノクサ',               'Oddish'],
  ['pkm_s1_41',  '巨蔓藤',           'モジャンボ',               'Tangrowth'],
  ['pkm_s1_42',  '巨蔓藤（博士）',    'モジャンボ（はかせ）',       'Professor Tangrowth'],
  ['pkm_s1_60',  '無殼海兔（西海）',  'カラナクシ（にしのうみ）',   'Shellos (West Sea)'],
  ['pkm_s1_61',  '無殼海兔（東海）',  'カラナクシ（ひがしのうみ）', 'Shellos (East Sea)'],
  ['pkm_s1_82',  '皮卡丘（淺色）',    'ピカチュウ（うすいろ）',     'Peakychu'],
  ['pkm_s1_94',  '大蔥鴨',           'カモネギ',                 "Farfetch'd"],
  ['pkm_s1_112', '卡比獸（萌苔）',    'カビゴン（こけむし）',       'Mosslax'],
  ['pkm_s1_122', '烏波（帕底亞的樣子）', 'ウパー（パルデアのすがた）', 'Paldean Wooper'],
  ['pkm_s1_150', '米立龍（上弓）',    'シャリタツ（そったすがた）', 'Tatsugiri (Curly)'],
  ['pkm_s1_189', '洛托姆',           'ロトム（ステレオロトム）',   'DJ Rotom'],
  ['pkm_s1_204', '顫弦蠑螈（低調）',  'ストリンダー（ローなすがた）', 'Toxtricity (Low Key)'],
  ['pkm_s1_205', '顫弦蠑螈（高調）',  'ストリンダー（ハイなすがた）', 'Toxtricity (Amped)'],
  ['pkm_s1_309', '毽子草',           'ハネッコ',                 'Hoppip'],
  ['pkm_s2_28',  '輕飄飄（雄性）',    'プルリル（オスのすがた）',   'Frillish (Male)'],
  ['pkm_s2_29',  '輕飄飄（雌性）',    'プルリル（メスのすがた）',   'Frillish (Female)'],
  ['pkm_s2_30',  '胖嘟嘟（雄性）',    'ブルンゲル（オスのすがた）', 'Jellicent (Male)'],
  ['pkm_s2_31',  '胖嘟嘟（雌性）',    'ブルンゲル（メスのすがた）', 'Jellicent (Female)'],
  ['pkm_s3_20',  '克雷色利亞',       'クレセリア',               'Cresselia']
];

for (const [id, zh, jp, en] of SPOT_CHECKS) {
  const p = pokemons.find(x => x.id === id);
  assert.ok(p, `找不到寶可夢 ${id}`);
  assert.strictEqual(p.name, zh);
  assert.strictEqual(p.name_jp, jp, `${id} 日文名不符: ${p.name_jp}`);
  assert.strictEqual(p.name_en, en, `${id} 英文名不符: ${p.name_en}`);
}
console.log('  ✓ PASS: 1.1 全 395 隻寶可夢日文名與英文名 100% 補齊與校正（0 遺漏、0 中文殘留）');

// ─────────────────────────────────────────────────────────────
// 測試組 2：HTML / CSS / app.js / SW v4.101.36 結構驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：HTML 並排結構、CSS 換行／暗色模式與 SW v4.101.36 對齊】');

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const indexCss = fs.readFileSync(path.join(__dirname, 'index.css'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');

assert.ok(indexHtml.includes('class="pkm-detail-name-row"'), 'index.html 必須具備 .pkm-detail-name-row 並排容器');
assert.ok(indexHtml.includes('id="pkmDetailAltNames"'), 'index.html 必須具備 #pkmDetailAltNames 元素');
assert.ok(indexHtml.includes('index.css?v=4.101.41') || indexHtml.includes('index.css?v=4.101.40') || indexHtml.includes('index.css?v=4.101.39') || indexHtml.includes('index.css?v=4.101.38') || indexHtml.includes('index.css?v=4.101.37') || indexHtml.includes('index.css?v=4.101.36'), 'index.html 必須對齊最新 index.css');
assert.ok(indexHtml.includes('data.js?v=4.101.40') || indexHtml.includes('data.js?v=4.101.36'), 'index.html 必須載入最新 data.js');
assert.ok(indexHtml.includes('app.js?v=4.101.41') || indexHtml.includes('app.js?v=4.101.40') || indexHtml.includes('app.js?v=4.101.38') || indexHtml.includes('app.js?v=4.101.37') || indexHtml.includes('app.js?v=4.101.36'), 'index.html 必須對齊最新 app.js');

assert.ok(indexCss.includes('.pkm-detail-name-row') && indexCss.includes('flex-wrap: wrap'), 'index.css 必須支援窄螢幕自動換行');
assert.ok(indexCss.includes('.pkm-detail-alt-names') && indexCss.includes('[data-theme="dark"] .pkm-detail-alt-names'), 'index.css 必須定義日英文副標亮／暗色樣式');

assert.ok(appJs.includes("pkmDetailAltNames: document.getElementById('pkmDetailAltNames')"), 'app.js 必須快取 DOM.pkmDetailAltNames');
assert.ok(appJs.includes("(pkm.name_jp || '') + ' ' +"), 'app.js 圖鑑搜尋必須納入 pkm.name_jp');

assert.ok(swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.41';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.40';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.39';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.38';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.37';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.36';"), 'sw.js CACHE_NAME 必須推進至 v4.101.36 或更新版');
assert.ok((swJs.includes("'./data.js?v=4.101.40'") || swJs.includes("'./data.js?v=4.101.36'")) && (swJs.includes("'./app.js?v=4.101.41'") || swJs.includes("'./app.js?v=4.101.40'") || swJs.includes("'./app.js?v=4.101.38'") || swJs.includes("'./app.js?v=4.101.37'") || swJs.includes("'./app.js?v=4.101.36'")) && (swJs.includes("'./index.css?v=4.101.41'") || swJs.includes("'./index.css?v=4.101.40'") || swJs.includes("'./index.css?v=4.101.39'") || swJs.includes("'./index.css?v=4.101.38'") || swJs.includes("'./index.css?v=4.101.37'") || swJs.includes("'./index.css?v=4.101.36'")), 'sw.js STATIC_ASSETS 必須快取最新核心檔案');
assert.ok(swJs.includes("const ASSET_CACHE_NAME = 'pokopia-assets-v4.101.34';"), 'sw.js 應保留 ASSET_CACHE_NAME 不重清圖片快取');
console.log('  ✓ PASS: 2.1 HTML / CSS / app.js / SW v4.101.36 全部整合通過');

// ─────────────────────────────────────────────────────────────
// 測試組 3：openPkmDetailModal 標題渲染與日／英搜尋實質行為級模擬
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 3：openPkmDetailModal 標題渲染與日／英搜尋實質行為模擬】');

const hdrStart = appJs.indexOf('    // 1. 設定頂部標題資訊');
const hdrEnd = appJs.indexOf('    // 2. 組合屬性與專長');
assert.ok(hdrStart > 0 && hdrEnd > hdrStart, '必須能提取 openPkmDetailModal 標題設定區塊');
const headerBlockSrc = appJs.slice(hdrStart, hdrEnd);

function makeEl() {
  const cls = new Set();
  return {
    src: '',
    alt: '',
    title: '',
    textContent: '',
    innerHTML: '',
    className: '',
    dataset: {},
    classList: {
      add(c) { cls.add(c); },
      remove(c) { cls.delete(c); },
      contains(c) { return cls.has(c); }
    }
  };
}

function runModalHeaderFor(pkm) {
  const DOM = {
    pkmDetailAvatar: makeEl(),
    pkmDetailNumber: makeEl(),
    pkmDetailName: makeEl(),
    pkmDetailAltNames: makeEl(),
    pkmDetailCategory: makeEl(),
    pkmDetailForm: makeEl()
  };
  const sandbox = {
    pkm,
    DOM,
    FALLBACK_SPRITE: 'fallback.png',
    document: { querySelector: () => makeEl() },
    escapeHTML: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  };
  vm.runInNewContext(headerBlockSrc, sandbox);
  return DOM;
}

// 3.1 走路草 (No. 013)
const oddish = pokemons.find(p => p.id === 'pkm_s1_13');
let dom = runModalHeaderFor(oddish);
assert.strictEqual(dom.pkmDetailName.textContent, '走路草');
assert.strictEqual(dom.pkmDetailForm.classList.contains('hidden'), true);
assert.strictEqual(dom.pkmDetailAltNames.classList.contains('hidden'), false);
assert.ok(dom.pkmDetailAltNames.innerHTML.includes('ナゾノクサ') && dom.pkmDetailAltNames.innerHTML.includes('Oddish') && dom.pkmDetailAltNames.innerHTML.includes('·'), '走路草應並排顯示 ナゾノクサ · Oddish');

// 3.2 巨蔓藤（博士）
const prof = pokemons.find(p => p.id === 'pkm_s1_42');
dom = runModalHeaderFor(prof);
assert.strictEqual(dom.pkmDetailName.textContent, '巨蔓藤');
assert.strictEqual(dom.pkmDetailForm.textContent, '博士');
assert.strictEqual(dom.pkmDetailForm.classList.contains('hidden'), false);
assert.ok(dom.pkmDetailAltNames.innerHTML.includes('モジャンボ（はかせ）') && dom.pkmDetailAltNames.innerHTML.includes('Professor Tangrowth'));

// 3.3 邊界測試：無 name_jp 與 name_en 時應隱藏 altNames
dom = runModalHeaderFor({ id: 'test_empty', number: 'No. 999', name: '測試寶可夢', name_jp: '', name_en: '' });
assert.strictEqual(dom.pkmDetailAltNames.classList.contains('hidden'), true, '無日英文名稱時應自動隱藏 #pkmDetailAltNames');
assert.strictEqual(dom.pkmDetailAltNames.innerHTML, '');

// 3.4 實質執行 app.js 搜尋過濾運算式驗證日文與英文搜尋
const searchBlockStart = appJs.indexOf('      const pkmText = (');
const searchBlockEnd = appJs.indexOf('      return pkmText.includes(query);', searchBlockStart) + '      return pkmText.includes(query);'.length;
assert.ok(searchBlockStart > 0 && searchBlockEnd > searchBlockStart, '必須能提取 renderHabitat 搜尋運算式');
const searchFnSrc = `function matchPkm(pkm, query) {\n  const specs = pkm.specialties || pkm.abilities || [];\n  query = query.toLowerCase();\n${appJs.slice(searchBlockStart, searchBlockEnd)}\n}`;
const searchCtx = {};
vm.runInNewContext(searchFnSrc + '\nthis.matchPkm = matchPkm;', searchCtx);

const hitOddishJp = pokemons.filter(p => searchCtx.matchPkm(p, 'ナゾノクサ'));
assert.strictEqual(hitOddishJp.length, 1);
assert.strictEqual(hitOddishJp[0].name, '走路草');

const hitPikachuJp = pokemons.filter(p => searchCtx.matchPkm(p, 'ピカチュウ'));
assert.strictEqual(hitPikachuJp.length, 2, '日文搜尋 ピカチュウ 應命中皮卡丘與皮卡丘（淺色）');

const hitHoppipEn = pokemons.filter(p => searchCtx.matchPkm(p, 'hoppip'));
assert.strictEqual(hitHoppipEn.length, 1);
assert.strictEqual(hitHoppipEn[0].name, '毽子草');

const hitFrillishEn = pokemons.filter(p => searchCtx.matchPkm(p, 'frillish'));
assert.strictEqual(hitFrillishEn.length, 2, '英文搜尋 Frillish 應命中輕飄飄雄性與雌性');

console.log('  ✓ PASS: 3.1 openPkmDetailModal 標題並排呈現、邊界隱藏與日／英搜尋 100% 通過');

console.log('\n========================================================================');
console.log('🎉 Pokopia 寶可夢詳情彈窗日／英文名稱 (v4.101.36) — 全部 3 大測試組 100% PASS！');
console.log('========================================================================');

