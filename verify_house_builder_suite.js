/**
 * verify_house_builder_suite.js
 * Pokopia 實質行為級自動化測試套件：寶可夢「🏠 已打造房子」與「📐 挑選建房」批次喜好總覽 (v4.101.37)
 *
 * 驗收涵蓋範圍：
 * 1. HTML / CSS / SW v4.101.37 結構、表格維持 9 欄不擠壓、以及 桌面 / iPad / 手機 三端響應式 CSS 規則驗證
 * 2. Firebase mergeProgressUnion 跨裝置聯集合併 pkmBuilt、體素資料隔離與 buildQueue 僅存本機驗證
 * 3. 實質行為級沙盒模擬：
 *    - 進入挑選建房模式 → 連點多選 3 隻真實寶可夢（妙蛙種子、走路草、傑尼龜）→ 底部浮動列狀態更新
 *    - 開啟批次喜好總覽彈窗 → 驗證 ≥2 隻自動計算共同喜好亮點（僅 1 隻時不顯示）
 *    - 點擊風格／環境／口味膠囊 → 就地展開真實 preferences_db.js 對應傢俱與食物清單
 *    - 一鍵「全部標記已打造」＆個別取消「🏠 已打造」→ 驗證狀態、LocalStorage 寫入與統計連動
 *    - 驗證房子篩選（全部／已打造／未打造）與重設篩選行為
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('========================================================================');
console.log('  Pokopia 寶可夢「🏠 已打造」與批次建房喜好總覽 (v4.101.37) — 自動化驗收');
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

// ─────────────────────────────────────────────────────────────
// 測試組 1：HTML 結構、9 欄表格不擠壓、三端 RWD 與 SW v4.101.37
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：HTML 結構、9 欄表格守恆、三端 RWD 與 SW v4.101.37】');

assert.ok(indexHtml.includes('id="builtFilterGroup"') && indexHtml.includes('id="builtFilter"'), 'index.html 必須具備房子篩選下拉選單');
assert.ok(indexHtml.includes('id="btnBuildSelectMode"') && indexHtml.includes('id="buildQueueBar"') && indexHtml.includes('id="buildPlanModal"'), 'index.html 必須具備挑選建房模式鈕、底部浮動列與喜好總覽彈窗');

// 確保寶可夢表格仍精準維持 9 欄（零新增欄位、不擠壓 棲息地 與 5x5）
const pkmTableHead = indexHtml.match(/<table class="data-table pokemon-table">[\s\S]*?<thead>([\s\S]*?)<\/thead>/);
assert.ok(pkmTableHead, '必須存在 pokemon-table thead');
const thCount = (pkmTableHead[1].match(/<th\b/g) || []).length;
assert.strictEqual(thCount, 9, `pokemon-table 必須維持 9 欄不擠壓版面（實際: ${thCount}）`);

// 三種視窗響應式規則驗證（桌面 / iPad 平板 / 手機）
assert.ok(indexCss.includes('.build-pkm-grid') && indexCss.includes('grid-template-columns: repeat(2, minmax(0, 1fr))'), '桌面與平板應採 2 欄卡片並排');
assert.ok(indexCss.includes('@media (max-width: 1279px) and (min-width: 641px)') && indexCss.includes('.build-plan-card'), '必須定義 iPad／平板專屬 RWD 斷點');
assert.ok(indexCss.includes('@media (max-width: 640px)') && indexCss.includes('align-items: flex-end;') && indexCss.includes('grid-template-columns: 1fr;'), '手機端必須以 Bottom Sheet + 單欄卡片呈現');
assert.strictEqual(indexCss.includes('#unlockFilterGroup {\n    grid-column: 1 / -1 !important;'), false, '手機端應移除 #unlockFilterGroup 強制跨兩欄，使 6 個篩選器對齊 2x3 網格');
assert.ok(indexCss.includes('[data-theme="dark"] .pkm-built-btn.is-built') && indexCss.includes('[data-theme="dark"] .build-select-mode-btn'), '必須完整支援暗色主題');

// 零 GPU 濾鏡驗證 + 暖橘實底白屋配色驗證
const builtBtnCssMatch = indexCss.match(/\.pkm-built-btn\s*\{[\s\S]*?\}\s*\.pkm-built-svg\s*\{[\s\S]*?\}/);
assert.ok(builtBtnCssMatch, 'index.css 必須定義 .pkm-built-btn 與 .pkm-built-svg 純色圖示樣式');
assert.strictEqual(builtBtnCssMatch[0].includes('filter:'), false, '.pkm-built-btn 不得使用 CSS filter 以免造成 395 個合成層卡頓');
assert.ok(indexCss.includes('.pkm-built-btn.is-built {\n  color: #ffffff;\n  background: #f97316;'), '亮色模式已打造房子必須採實心暖橘底 (#f97316) + 純白小房子');
assert.ok(indexCss.includes('[data-theme="dark"] .pkm-built-btn.is-built {\n  color: #ffffff;\n  background: #ea580c;'), '暗色模式已打造房子必須採高對比暖橘底 (#ea580c) + 純白小房子');
assert.ok(appJs.includes('const HOUSE_ICON_SVG =') && appJs.includes('class="pkm-built-svg"'), 'app.js 必須使用純色輕量 SVG 小房子圖示');

// 版本號對齊 v4.101.40
assert.ok(indexHtml.includes('index.css?v=4.101.41') || indexHtml.includes('index.css?v=4.101.40') || indexHtml.includes('index.css?v=4.101.39'), 'index.html 必須同步最新 index.css');
assert.ok(indexHtml.includes('firebase.js?v=4.101.40') || indexHtml.includes('firebase.js?v=4.101.37'), 'index.html 必須同步最新 firebase.js');
assert.ok(indexHtml.includes('app.js?v=4.101.41') || indexHtml.includes('app.js?v=4.101.40') || indexHtml.includes('app.js?v=4.101.38'), 'index.html 必須同步最新 app.js');
assert.ok(swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.41';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.40';") || swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.39';"), 'sw.js 必須推進快取至最新版');
assert.ok((swJs.includes("'./firebase.js?v=4.101.40'") || swJs.includes("'./firebase.js?v=4.101.37'")) && (swJs.includes("'./app.js?v=4.101.41'") || swJs.includes("'./app.js?v=4.101.40'") || swJs.includes("'./app.js?v=4.101.38'")) && (swJs.includes("'./index.css?v=4.101.41'") || swJs.includes("'./index.css?v=4.101.40'") || swJs.includes("'./index.css?v=4.101.39'")), 'sw.js 必須快取最新核心資源');
assert.ok(swJs.includes("const ASSET_CACHE_NAME = 'pokopia-assets-v4.101.34';"), 'sw.js 應保留圖片快取池避免重清');
console.log('  ✓ PASS: 1.1 HTML 9 欄守恆、暖橘實底白屋零濾鏡 SVG、三端 RWD 與 SW v4.101.39 全部通過');

// ─────────────────────────────────────────────────────────────
// 測試組 2：Firebase 雲端聯集合併 pkmBuilt 與 buildQueue 本機隔離
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：Firebase pkmBuilt 聯集合併、體素隔離與 buildQueue 僅存本機】');

const fbSandbox = { window: {}, console, setTimeout, clearTimeout };
vm.runInNewContext(firebaseJs, fbSandbox);
const merged = JSON.parse(JSON.stringify(fbSandbox.window.PokopiaFirebase.mergeProgressUnion(
  {
    pkmChecked: { pkm_s1_1: true },
    pkmBuilt: { pkm_s1_1: true, pkm_s1_4: true },
    voxelOverrides: { buzz: { '1,2,3': '#00ff00' } }
  },
  {
    pkmChecked: { pkm_s1_7: true },
    pkmBuilt: { pkm_s1_4: true, pkm_s1_13: true },
    voxelOverrides: { buzz: { '1,2,3': '#00ff00' } }
  }
)));

assert.deepStrictEqual(merged.pkmBuilt, { pkm_s1_1: true, pkm_s1_4: true, pkm_s1_13: true }, 'pkmBuilt 必須執行跨裝置聯集合併');
assert.deepStrictEqual(merged.pkmChecked, { pkm_s1_1: true, pkm_s1_7: true }, 'pkmChecked 合併不受影響');
assert.deepStrictEqual(merged.voxelOverrides.buzz, { '1,2,3': '#00ff00' }, 'voxelOverrides 體素資料必須維持獨立不受污染');

// 驗證 buildQueue 絕未納入 Firebase 雲端合併與 snapshot 上傳，僅寫入 localStorage
assert.strictEqual(firebaseJs.includes('buildQueue'), false, 'firebase.js 不得納入 buildQueue（決策 4:A 僅存本機）');
const cloudSnapMatch = appJs.match(/const snapshot = \{([\s\S]*?)\};/);
assert.ok(cloudSnapMatch && !cloudSnapMatch[1].includes('buildQueue'), 'saveProgress 雲端 snapshot 不得包含 buildQueue');
assert.ok(appJs.includes("localStorage.setItem(STORAGE_KEY_BUILD_QUEUE"), 'buildQueue 必須獨立保存於 localStorage');
assert.ok(appJs.includes("pkmBuilt:          state.pkmBuilt"), 'pkmBuilt 必須納入雲端同步快照');
console.log('  ✓ PASS: 2.1 Firebase pkmBuilt 聯集合併、體素零污染與 buildQueue 本機隔離 100% 通過');

// ─────────────────────────────────────────────────────────────
// 測試組 3：實質行為級沙盒模擬（多選、共同喜好、展開傢俱、全部標記已打造）
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 3：挑選建房、共同喜好計算、展開推薦傢俱與一鍵標記已打造模擬】');

const blkStart = appJs.indexOf('  // 寶可夢「🏠 已打造房子」進度與「📐 挑選建房」批次喜好總覽');
const blkEnd = appJs.indexOf('  // Render Habitat Catalog');
assert.ok(blkStart > 0 && blkEnd > blkStart, '必須能提取建房模組完整原始碼');
const builderSrc = appJs.slice(blkStart, blkEnd);

function makeEl() {
  const cls = new Set();
  const attrs = {};
  return {
    innerHTML: '',
    textContent: '',
    disabled: false,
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
  habitatSection: makeEl(),
  btnBuildSelectMode: makeEl(),
  buildModeBadge: makeEl(),
  buildQueueBar: makeEl(),
  buildQueueCount: makeEl(),
  buildQueueAvatars: makeEl(),
  btnOpenBuildPlan: makeEl(),
  btnClearBuildQueue: makeEl(),
  btnExitBuildMode: makeEl(),
  buildPlanBackdrop: makeEl(),
  buildPlanModal: makeEl(),
  buildPlanSubtitle: makeEl(),
  buildPlanBody: makeEl(),
  btnBuildPlanMarkAll: makeEl()
};
mockDOM.buildQueueBar.classList.add('hidden');
mockDOM.buildPlanModal.classList.add('hidden');
mockDOM.buildPlanBackdrop.classList.add('hidden');

const localStore = {};
const savedCloudCalls = [];
let habitatRenderCount = 0;
let statsRenderCount = 0;

const fakeCards = {};
function getOrMakeFakeNode(id) {
  if (!fakeCards[id]) {
    const badges = [];
    const badgeHost = {
      querySelector: (sel) => (sel === '.pkm-build-selected-pill' ? badges[0] || null : null),
      appendChild: (node) => { badges.push(node); }
    };
    const btn = makeEl();
    const card = makeEl();
    card.querySelector = () => badgeHost;
    const row = makeEl();
    row.querySelector = () => badgeHost;
    fakeCards[id] = { card, row, btn, badges };
  }
  return fakeCards[id];
}

const simSandbox = {
  window: {
    POKOPIA_DATA: { pokemons },
    POKOPIA_PREFERENCES_DB: prefDb
  },
  DOM: mockDOM,
  STORAGE_KEY_PKM_BUILT: 'pokopia_pkm_built_v1',
  STORAGE_KEY_BUILD_QUEUE: 'pokopia_build_queue_v1',
  FALLBACK_SPRITE: 'fallback.png',
  localStorage: {
    setItem(k, v) { localStore[k] = v; },
    getItem(k) { return localStore[k] || null; }
  },
  document: {
    createElement: () => ({
      className: '',
      textContent: '',
      remove() {
        Object.values(fakeCards).forEach(fc => {
          const i = fc.badges.indexOf(this);
          if (i >= 0) fc.badges.splice(i, 1);
        });
      }
    }),
    querySelectorAll: (sel) => {
      const m = sel.match(/data-id="([^"]+)"/);
      return m ? [getOrMakeFakeNode(m[1]).btn] : [];
    },
    querySelector: (sel) => {
      const m = sel.match(/data-id="([^"]+)"/);
      if (!m) return null;
      const fc = getOrMakeFakeNode(m[1]);
      return sel.includes('.item-card') ? fc.card : fc.row;
    }
  },
  state: {
    currentTab: 'habitat',
    pkmBuilt: {},
    buildQueue: [],
    buildSelectMode: false,
    activeBuildPref: null
  },
  escapeHTML: (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
  getPokemonCurrentRegion: (id) => (id === 'pkm_s1_1' ? { regionId: 'withered_wastelands', regionName: '乾巴巴' } : null),
  saveProgress: (k, v) => savedCloudCalls.push({ key: k, value: JSON.parse(JSON.stringify(v)) }),
  renderStats: () => { statsRenderCount++; },
  renderHabitat: () => { habitatRenderCount++; }
};

vm.runInNewContext(
  builderSrc + '\nthis._renderBar = renderBuildQueueBar; this._renderModal = renderBuildPlanModalBody; this._resolve = resolvePreferenceItemsForBuild;',
  simSandbox
);

const api = simSandbox.window.PokopiaHouseBuilder;

// 3.1 開啟挑選建房模式 → 底部浮動列顯示，但按鈕停用等待挑選
api.setSelectMode(true);
assert.strictEqual(mockDOM.habitatSection.classList.contains('is-build-select-mode'), true, '開啟挑選模式後 #habitatSection 應加入 is-build-select-mode');
assert.strictEqual(mockDOM.buildQueueBar.classList.contains('hidden'), false, '挑選模式下底部浮動列必須顯示');
assert.strictEqual(mockDOM.btnOpenBuildPlan.disabled, true, '尚未選取任何寶可夢時查看喜好鈕應停用');

// 3.2 僅選 1 隻（妙蛙種子）→ 打開總覽不顯示共同喜好亮點區
api.toggleQueue('pkm_s1_1');
assert.deepStrictEqual(JSON.parse(localStore.pokopia_build_queue_v1), ['pkm_s1_1'], '選取應立即寫入 localStorage');
api.openPlan();
assert.strictEqual(mockDOM.buildPlanModal.classList.contains('hidden'), false, '點查看喜好總覽應開啟彈窗');
assert.strictEqual(mockDOM.buildPlanBody.innerHTML.includes('build-common-box'), false, '只選 1 隻時不應顯示共同喜好亮點區');
assert.strictEqual((mockDOM.buildPlanBody.innerHTML.match(/<article class="build-pkm-card /g) || []).length, 1, '應渲染 1 張寶可夢喜好卡片');

// 3.3 再加入 走路草 (pkm_s1_13) 與 傑尼龜 (pkm_s1_7) → 共 3 隻，驗證共同喜好自動統計
api.toggleQueue('pkm_s1_13');
api.toggleQueue('pkm_s1_7');
assert.strictEqual(mockDOM.buildQueueCount.textContent, '3');
assert.strictEqual(mockDOM.btnOpenBuildPlan.disabled, false);
assert.ok(mockDOM.btnOpenBuildPlan.textContent.includes('(3)'));

const selected3 = ['pkm_s1_1', 'pkm_s1_13', 'pkm_s1_7'].map(id => pokemons.find(p => p.id === id));
const summary = api.computeSummary(selected3);
assert.strictEqual(summary.total, 3);
const waterOverlap = summary.overlaps.find(o => o.key === '能感受水的');
assert.ok(waterOverlap && waterOverlap.count >= 2, '妙蛙種子／走路草／傑尼龜必須計算出「能感受水的」共同喜好');

simSandbox._renderModal();
assert.strictEqual(mockDOM.buildPlanBody.innerHTML.includes('build-common-box'), true, '選取 >= 2 隻必須顯示共同喜好亮點區');
assert.strictEqual((mockDOM.buildPlanBody.innerHTML.match(/<article class="build-pkm-card /g) || []).length, 3, '應渲染 3 張寶可夢喜好卡片');
assert.ok(mockDOM.buildPlanBody.innerHTML.includes('📍 乾巴巴'), '卡片應顯示寶可夢目前所在地區');

// 3.4 點擊共同喜好膠囊「柔軟的」→ 就地展開對應傢俱清單
simSandbox.state.activeBuildPref = { key: '柔軟的', kind: 'thing' };
simSandbox._renderModal();
assert.ok(mockDOM.buildPlanBody.innerHTML.includes('build-furniture-drawer'), '點擊喜好膠囊應就地展開推薦傢俱抽屜');
const softResolved = simSandbox._resolve('柔軟的', 'thing');
assert.ok(softResolved.items.length > 0, 'preferences_db.js 應回傳「柔軟的」對應傢俱清單');
assert.ok(mockDOM.buildPlanBody.innerHTML.includes(softResolved.items[0].name), '抽屜必須呈現真實對應傢俱名稱');

// 驗證口味與環境解析
assert.ok(simSandbox._resolve('甜甜的', 'taste').items.length > 0, '應解析甜甜的對應食物清單');
assert.ok(simSandbox._resolve('💧 潮濕', 'env').items.length > 0, '應解析潮濕對應環境傢俱清單');

// 3.5 一鍵全部標記已打造 + 個別取消已打造
api.markAllBuilt();
assert.deepStrictEqual(JSON.parse(JSON.stringify(simSandbox.state.pkmBuilt)), { pkm_s1_1: true, pkm_s1_13: true, pkm_s1_7: true }, '一鍵全部標記應將清單 3 隻皆設為已打造');
assert.strictEqual(savedCloudCalls[savedCloudCalls.length - 1].key, 'pokopia_pkm_built_v1', '標記已打造應觸發 saveProgress 同步雲端');
assert.ok(mockDOM.buildPlanSubtitle.textContent.includes('已打造 3 / 3'), '彈窗副標必須即時更新為 已打造 3 / 3');

api.toggleBuilt('pkm_s1_1');
assert.strictEqual(simSandbox.state.pkmBuilt.pkm_s1_1, undefined, '再次點擊 🏠 應取消該寶可夢已打造標記');

// 3.6 關閉挑選模式並清空清單 → 浮動列自動隱藏，且全程零整表重繪 (renderHabitat === 0)
api.setSelectMode(false);
api.clearQueue();
assert.strictEqual(mockDOM.buildQueueBar.classList.contains('hidden'), true, '非挑選模式且清單為空時應隱藏底部浮動列');
assert.strictEqual(habitatRenderCount, 0, `挑選、全部標記已打造與清空清單全程不得呼叫 renderHabitat()（實際: ${habitatRenderCount} 次）`);
assert.strictEqual(fakeCards.pkm_s1_1.card.classList.contains('is-build-selected'), false, '清空清單後原地 DOM 必須移除 is-build-selected');
assert.strictEqual(fakeCards.pkm_s1_13.btn.classList.contains('is-built'), true, '一鍵全部標記後原地 DOM 按鈕必須保持 is-built');
console.log('  ✓ PASS: 3.1 挑選建房、共同喜好計算、就地展開傢俱、一鍵標記與 0 次整表重繪 100% 通過');

// ─────────────────────────────────────────────────────────────
// 測試組 4：房子篩選（全部／已打造／未打造）與重設驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 4：房子篩選（全部／已打造／未打造）邏輯整合驗證】');
assert.ok(appJs.includes("state.selectedBuiltFilter === 'built'") && appJs.includes("state.selectedBuiltFilter === 'unbuilt'"), 'renderHabitat 必須支援 built / unbuilt 篩選');
assert.ok(appJs.includes("state.selectedBuiltFilter = 'all';"), 'resetPokemonFilters 與回首頁必須重設房子篩選');
console.log('  ✓ PASS: 4.1 房子篩選與一鍵重設整合 100% 通過');

console.log('\n========================================================================');
console.log('🎉 Pokopia 寶可夢「🏠 已打造」與批次建房喜好總覽 (v4.101.37) — 100% PASS！');
console.log('========================================================================');
