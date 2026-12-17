/**
 * verify_ipad_habitat_img_fix.js
 * Pokopia 實質行為級自動化模擬測試套件：v4.101.33 iPadOS WebKit 縮圖白框修復
 *
 * 驗收涵蓋範圍：
 * 1. CSS 結構與多斷點解析：5 處縮圖容器（表格/卡片/詳情/人類紀錄）皆具備 relative + 子 img absolute 防 WebKit 0px 塌縮，
 *    .data-table tbody tr 移除 content-visibility，Flex 卡片保留 content-visibility: auto，且 .is-img-error 亮暗色樣式完備
 * 2. 實質渲染模擬（寶可夢圖鑑表格／卡片、棲息地總覽表格、人類紀錄卡片、寶可夢詳情彈窗）：
 *    驗證真實資料渲染出之每張縮圖皆具備原生 width/height、正確 loading 策略（列表 lazy / 詳情 eager）、data-fallback-label 與 onload/onerror
 * 3. 實質事件行為模擬：逐一執行 5 處 inline onerror/onload 狀態轉移，以及「表格輪播」與「詳情彈窗輪播」切換時
 *    is-img-error 自動重置、data-fallback-label 更新與動態建立 img 補齊寬高與容錯監聽
 * 4. 全部 275 張棲息地 WebP 與 104 張人類紀錄 WebP 實體檔頭 (RIFF..WEBP) 完整性驗證
 * 5. 版本號 v4.101.33、SW 快取池保留策略 (ASSET_CACHE_NAME 不變) 與排除範圍零污染驗證
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const cp = require('child_process');

console.log('========================================================================');
console.log('  Pokopia v4.101.33 iPadOS WebKit 縮圖白框修復 — 實質行為級自動化驗收');
console.log('========================================================================\n');

const indexCss = fs.readFileSync(path.join(__dirname, 'index.css'), 'utf8');
const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');

function extractRuleBlock(cssText, selectorStart) {
  const idx = cssText.indexOf(selectorStart);
  assert.ok(idx !== -1, `找不到 CSS 規則: ${selectorStart}`);
  const end = cssText.indexOf('}', idx);
  assert.ok(end > idx, `CSS 規則未閉合: ${selectorStart}`);
  return cssText.slice(idx, end + 1);
}

// ─────────────────────────────────────────────────────────────
// 測試組 1：CSS 防塌縮結構、表格列衝突解除與失敗佔位樣式
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：CSS 5 處縮圖防塌縮結構、表格列衝突解除與失敗佔位樣式】');

// 1.1 5 處父容器皆具 position: relative
const parentContainers = [
  '.pkm-card-hab-thumb {',
  '.pkm-table-hab-thumb {',
  '.table-hab-thumb-wrap {',
  '.pkm-detail-hab-thumb {',
  '.hr-card-thumb {'
];
for (const sel of parentContainers) {
  const block = extractRuleBlock(indexCss, sel);
  assert.ok(/position:\s*relative\s*(!important)?\s*;/.test(block), `${sel} 必須具備 position: relative`);
}
console.log('✅ [1.1] PASS: 全站 5 處 aspect-ratio 縮圖父容器皆具備 position: relative');

// 1.2 5 處子圖片（含 iPad 平板斷點 641px-1120px）皆具 position: absolute + width/height 100%
const imgRules = [
  '.pkm-card-hab-thumb img {',
  '.pkm-table-hab-thumb img {',
  '.table-hab-img {',
  '.pkm-detail-hab-thumb img {',
  '.hr-card-thumb img {',
  '.pokemon-table td.pkm-col-hab .pkm-table-hab-thumb img,'
];
for (const sel of imgRules) {
  const block = extractRuleBlock(indexCss, sel);
  assert.ok(/position:\s*absolute\s*(!important)?\s*;/.test(block), `${sel} 必須具備 position: absolute 防止 WebKit 0px 塌縮`);
  assert.ok(/width:\s*100%\s*(!important)?\s*;/.test(block), `${sel} 必須具備 width: 100%`);
  assert.ok(/height:\s*100%\s*(!important)?\s*;/.test(block), `${sel} 必須具備 height: 100%`);
}
console.log('✅ [1.2] PASS: 全站 5 處子圖片（含 iPad 平板斷點）皆採 position: absolute 貼滿容器');

// 1.3 平板斷點父容器明確鎖定 position: relative !important
const tabletParentBlock = extractRuleBlock(indexCss, '.pokemon-table td.pkm-col-hab .pkm-table-hab-thumb,');
assert.ok(/position:\s*relative\s*!important\s*;/.test(tabletParentBlock), '平板斷點 .pkm-table-hab-thumb 必須保留 position: relative !important');
console.log('✅ [1.3] PASS: iPad 平板斷點 (641px-1120px) 棲息地父容器鎖定 position: relative !important');

// 1.4 表格列已移除 content-visibility，5 處 Flex 卡片保留 content-visibility: auto
const trBlock = extractRuleBlock(indexCss, '.data-table tbody tr {');
assert.ok(!trBlock.includes('content-visibility'), '.data-table tbody tr 不得保留 content-visibility');
for (const cardSel of ['.item-card {', '.habitat-catalog-card {', '.cs-tray-item {', '.litter-material-card {', '.hr-card {']) {
  const b = extractRuleBlock(indexCss, cardSel);
  assert.ok(/content-visibility:\s*auto\s*;/.test(b), `${cardSel} 應保留 content-visibility: auto 離屏優化`);
}
console.log('✅ [1.4] PASS: .data-table tbody tr 已解除 content-visibility 衝突，5 處 Flex 卡片完整保留離屏優化');

// 1.5 .is-img-error 失敗佔位樣式（亮色與暗色主題）
for (const errSel of [
  '.pkm-table-hab-thumb.is-img-error',
  '.table-hab-thumb-wrap.is-img-error',
  '.pkm-card-hab-thumb.is-img-error',
  '.pkm-detail-hab-thumb.is-img-error',
  '.hr-card-thumb.is-img-error'
]) {
  assert.ok(indexCss.includes(errSel), `index.css 缺少失敗容錯樣式: ${errSel}`);
  assert.ok(indexCss.includes(`${errSel}::after`), `index.css 缺少偽元素提示: ${errSel}::after`);
  assert.ok(indexCss.includes(`:root[data-theme="dark"] ${errSel}`), `index.css 缺少暗色主題容錯樣式: ${errSel}`);
}
assert.ok(indexCss.includes('content: attr(data-fallback-label);'), '失敗佔位必須呈現 data-fallback-label 名稱');
console.log('✅ [1.5] PASS: 5 處縮圖亮／暗色主題載入失敗佔位樣式 (.is-img-error) 完備');

// ─────────────────────────────────────────────────────────────
// 測試組 2：真實資料載入與 5 處視圖實質 HTML 渲染行為驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：真實資料與 5 處視圖實質渲染行為驗證】');

// 載入真實 data.js 與 human_records_data.js
const dataSandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8'), dataSandbox);
const pkmData = dataSandbox.window.POKOPIA_DATA;
assert.ok(pkmData && Array.isArray(pkmData.pokemons) && pkmData.pokemons.length >= 300, 'data.js 寶可夢資料載入失敗');
assert.ok(Array.isArray(pkmData.habitats) && pkmData.habitats.length >= 250, 'data.js 棲息地資料載入失敗');
const hrDb = require('./human_records_data.js');

// 2.1 驗證全部 275 張棲息地 WebP 與 104 張人類紀錄 WebP 實體存在且為有效 RIFF..WEBP
function assertValidWebP(relPath) {
  const fullPath = path.join(__dirname, relPath);
  assert.ok(fs.existsSync(fullPath), `圖檔不存在: ${relPath}`);
  const buf = fs.readFileSync(fullPath);
  assert.ok(buf.length > 32, `圖檔異常過小: ${relPath}`);
  assert.strictEqual(buf.slice(0, 4).toString('ascii'), 'RIFF', `非 RIFF 檔頭: ${relPath}`);
  assert.strictEqual(buf.slice(8, 12).toString('ascii'), 'WEBP', `非 WEBP 檔頭: ${relPath}`);
}

const habImgPaths = [...new Set(pkmData.habitats.map(h => h.image).filter(Boolean))];
habImgPaths.forEach(assertValidWebP);
const hrImgPaths = [...new Set(hrDb.records.map(r => r.img).filter(Boolean))];
hrImgPaths.forEach(assertValidWebP);
console.log(`✅ [2.1] PASS: 全部 ${habImgPaths.length} 張棲息地 WebP 與 ${hrImgPaths.length} 張人類紀錄 WebP 實體完整且檔頭合法`);

// 2.2 在沙盒中實際執行 renderHumanRecords() 檢驗卡片縮圖輸出
const hrFnStart = appJs.indexOf('  function toggleHumanRecord(');
const hrFnEnd = appJs.indexOf('  window.PokopiaHumanRecords = {');
assert.ok(hrFnStart > 0 && hrFnEnd > hrFnStart, '找不到 renderHumanRecords 區段');

function makeMockEl() {
  const cls = new Set();
  const attrs = {};
  return {
    innerHTML: '',
    textContent: '',
    checked: false,
    value: 'all',
    style: {},
    dataset: {},
    classList: {
      add(...cs) { cs.forEach(c => cls.add(c)); },
      remove(...cs) { cs.forEach(c => cls.delete(c)); },
      toggle(c, f) { if (f === undefined) { cls.has(c) ? cls.delete(c) : cls.add(c); } else if (f) cls.add(c); else cls.delete(c); },
      contains(c) { return cls.has(c); }
    },
    setAttribute(k, v) {
      attrs[k] = String(v);
      if (k.startsWith('data-')) {
        const dk = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        this.dataset[dk] = String(v);
      }
    },
    getAttribute(k) { return attrs[k]; }
  };
}

const hrMockDOM = {
  hrRegionPills: makeMockEl(),
  hrTypePills: makeMockEl(),
  btnHrCardView: makeMockEl(),
  btnHrTableView: makeMockEl(),
  chkHrRewardOnly: makeMockEl(),
  chkHrPhotoOnly: makeMockEl(),
  selHrStatus: makeMockEl(),
  hrSummaryPill: makeMockEl(),
  hrCardGrid: makeMockEl(),
  hrTableWrap: makeMockEl(),
  hrTableBody: makeMockEl()
};
const hrSandbox = {
  window: { POKOPIA_HUMAN_RECORDS_DATA: hrDb },
  DOM: hrMockDOM,
  STORAGE_KEY_HUMAN_RECORDS: 'pokopia_human_records_checked_v1',
  state: { searchQuery: '', humanRecordsChecked: {}, hrViewMode: 'card', hrRegion: 'all', hrType: 'all', hrRewardOnly: false, hrPhotoOnly: false, hrStatus: 'all' },
  escapeHTML: s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
  saveProgress: () => {},
  renderStats: () => {}
};
vm.runInNewContext(appJs.slice(hrFnStart, hrFnEnd) + '\nthis._renderHR = renderHumanRecords;', hrSandbox);
hrSandbox._renderHR();

const hrThumbBtns = hrMockDOM.hrCardGrid.innerHTML.match(/<button type="button" class="hr-card-thumb"[\s\S]*?<\/button>/g) || [];
assert.strictEqual(hrThumbBtns.length, 104, `人類紀錄卡片應渲染 104 張截圖（實際: ${hrThumbBtns.length}）`);
for (const btnHtml of hrThumbBtns) {
  assert.ok(btnHtml.includes('data-fallback-label="🖼️ '), '人類紀錄縮圖缺少 data-fallback-label');
  assert.ok(btnHtml.includes('width="800" height="450"'), '人類紀錄縮圖缺少原生 800x450 尺寸');
  assert.ok(btnHtml.includes('loading="lazy"'), '人類紀錄縮圖應保留 loading="lazy"');
  assert.ok(btnHtml.includes('decoding="async"'), '人類紀錄縮圖應保留 decoding="async"');
  assert.ok(btnHtml.includes("this.parentElement.classList.add('is-img-error')"), '人類紀錄縮圖缺少 onerror 容錯');
}
console.log('✅ [2.2] PASS: 人類紀錄 104 張實機截圖卡片實質渲染全數具備 800x450、lazy 與 onerror 容錯');

// 2.3 檢驗 app.js 中其餘 4 處棲息地模板（卡片 / 寶可夢表格單圖與輪播 / 棲息地總覽表格 / 詳情彈窗單圖與輪播）
const templateChecks = [
  {
    name: '寶可夢卡片模式棲息地 1',
    snippet: `data-fallback-label="🖼️ \${escapeHTML(hab1Name)}"`,
    imgSnippet: `<img decoding="async" width="720" height="480" src="\${pkm.habitat1_img}" alt="\${escapeHTML(hab1Name)}" class="img-fade-in" loading="lazy" onload="this.parentElement.classList.remove('is-loading','is-img-error');" onerror="this.parentElement.classList.remove('is-loading');this.parentElement.classList.add('is-img-error');">`
  },
  {
    name: '寶可夢卡片模式棲息地 2',
    snippet: `data-fallback-label="🖼️ \${escapeHTML(hab2Name)}"`,
    imgSnippet: `<img decoding="async" width="720" height="480" src="\${pkm.habitat2_img}" alt="\${escapeHTML(hab2Name)}" class="img-fade-in" loading="lazy" onload="this.parentElement.classList.remove('is-loading','is-img-error');" onerror="this.parentElement.classList.remove('is-loading');this.parentElement.classList.add('is-img-error');">`
  },
  {
    name: '寶可夢表格模式單一棲息地',
    snippet: `data-fallback-label="🖼️ \${escapeHTML(h.name)}"`,
    imgSnippet: `<img decoding="async" width="720" height="480" src="\${h.img}" alt="\${escapeHTML(h.name)}" loading="lazy" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">`
  },
  {
    name: '寶可夢表格模式多棲息地輪播',
    snippet: `data-fallback-label="🖼️ \${escapeHTML(h.name)}"`,
    imgSnippet: `<img decoding="async" width="720" height="480" class="pkm-hab-active-img" src="\${h.img}" alt="\${escapeHTML(h.name)}" loading="lazy" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">`
  },
  {
    name: '棲息地總覽表格縮圖',
    snippet: `data-fallback-label="🖼️ \${escapeHTML(hab.name)}"`,
    imgSnippet: `<img decoding="async" width="720" height="480" src="\${hab.image}" alt="\${escapeHTML(hab.name)}" class="table-hab-img" loading="lazy" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">`
  },
  {
    name: '寶可夢詳情彈窗單一棲息地 (eager)',
    snippet: `<div class="pkm-detail-hab-thumb" data-fallback-label="🖼️ \${escapeHTML(h.name)}">`,
    imgSnippet: `<img decoding="async" width="720" height="480" src="\${h.img}" alt="\${escapeHTML(h.name)}" loading="eager" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">`
  },
  {
    name: '寶可夢詳情彈窗多棲息地輪播 (eager)',
    snippet: `data-fallback-label="🖼️ \${escapeHTML(habList[0].name)}"`,
    imgSnippet: `<img decoding="async" width="720" height="480" class="pkm-hab-active-img" src="\${habList[0].img}" alt="\${escapeHTML(habList[0].name)}" loading="eager" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">`
  }
];
for (const c of templateChecks) {
  assert.ok(appJs.includes(c.snippet), `${c.name} 缺少容器 data-fallback-label`);
  assert.ok(appJs.includes(c.imgSnippet), `${c.name} 圖片屬性／容錯不符規格`);
}
console.log(`✅ [2.3] PASS: 全部 ${templateChecks.length} 組棲息地縮圖模板 100% 符合規格（列表 lazy / 詳情 eager / 原生 720x480 / 容錯）`);

// ─────────────────────────────────────────────────────────────
// 測試組 3：實質事件行為模擬（onerror / onload 狀態機 + 輪播切換狀態重置）
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 3：實質事件行為模擬（onerror/onload 與雙輪播切換狀態重置）】');

// 3.1 模擬 inline onerror 與 onload 在 5 處縮圖之狀態轉移
function testInlineImgHandlers(name, initialClasses, onLoadExpr, onErrorExpr) {
  const parent = makeMockEl();
  initialClasses.forEach(c => parent.classList.add(c));
  const imgObj = { parentElement: parent };

  // 模擬網路異常／離線未快取觸發 onerror
  new Function(onErrorExpr).call(imgObj);
  assert.strictEqual(parent.classList.contains('is-img-error'), true, `${name}: onerror 後必須加上 is-img-error`);
  assert.strictEqual(parent.classList.contains('is-loading'), false, `${name}: onerror 後不得卡在 is-loading`);

  // 模擬重試或切換後圖片載入成功觸發 onload
  new Function(onLoadExpr).call(imgObj);
  assert.strictEqual(parent.classList.contains('is-img-error'), false, `${name}: onload 後必須移除 is-img-error`);
  assert.strictEqual(parent.classList.contains('is-loading'), false, `${name}: onload 後必須移除 is-loading`);
}

testInlineImgHandlers(
  '寶可夢卡片縮圖',
  ['is-loading'],
  "this.parentElement.classList.remove('is-loading','is-img-error');",
  "this.parentElement.classList.remove('is-loading');this.parentElement.classList.add('is-img-error');"
);
for (const label of ['寶可夢表格縮圖', '棲息地總覽表格縮圖', '詳情彈窗縮圖', '人類紀錄卡片縮圖']) {
  testInlineImgHandlers(
    label,
    [],
    "this.parentElement.classList.remove('is-img-error');",
    "this.parentElement.classList.add('is-img-error');"
  );
}
console.log('✅ [3.1] PASS: 5 處縮圖 inline onerror → is-img-error / onload → 恢復正常狀態機全數驗證通過');

// 3.2 提取並實質執行「寶可夢表格多棲息地輪播」click handler
const tableCarouselStart = appJs.indexOf("document.querySelectorAll('.pkm-hab-arrow-btn').forEach(btn => {");
const tableCarouselEnd = appJs.indexOf("// Event listeners for Pokemon Card & Table Habitat Thumbnails");
assert.ok(tableCarouselStart > 0 && tableCarouselEnd > tableCarouselStart, '找不到表格輪播事件程式碼');
const tableCarouselCode = appJs.slice(tableCarouselStart, tableCarouselEnd);

const multiHabPkm = pkmData.pokemons.find(p => p.habitat1_img && p.habitat2_img);
assert.ok(multiHabPkm, '應存在具備 2 個棲息地圖片的寶可夢作為測試案例');
const habsFixture = [
  { id: multiHabPkm.habitat1_id || 'hab_a', name: multiHabPkm.habitat1.split(' - ')[0], img: multiHabPkm.habitat1_img },
  { id: multiHabPkm.habitat2_id || 'hab_b', name: multiHabPkm.habitat2.split(' - ')[0], img: multiHabPkm.habitat2_img },
  { id: 'hab_noimg', name: '無圖測試棲息地', img: '' }
];

// 建構真實 DOM 互動樹（模擬先壞掉第 1 張 → 切換到第 2 張 → 切換到無圖第 3 張 → 切回第 1 張重新動態建立 img）
const tImg = makeMockEl();
tImg.src = habsFixture[0].img;
tImg.alt = habsFixture[0].name;
const tThumb = makeMockEl();
tThumb.classList.add('is-img-error'); // 故意預設第 1 張處於載入失敗狀態
let tImgPresent = tImg;
let tPlaceholder = null;
tThumb.querySelector = (sel) => sel === '.pkm-hab-active-img' ? tImgPresent : (sel === '.hab-thumb-placeholder' ? tPlaceholder : null);
tThumb.prepend = (el) => {
  if (el.className === 'pkm-hab-active-img') tImgPresent = el;
  else tPlaceholder = el;
};

const tNameText = makeMockEl();
const tCarousel = makeMockEl();
tCarousel.setAttribute('data-pkm-name', multiHabPkm.name);
tCarousel.setAttribute('data-current-index', '0');
tCarousel.setAttribute('data-habs', JSON.stringify(habsFixture));
tCarousel.querySelector = (sel) => sel === '.pkm-table-hab-thumb' ? tThumb : (sel === '.pkm-hab-name-text' ? tNameText : null);

let nextClickHandler = null;
const nextBtn = makeMockEl();
nextBtn.classList.add('pkm-hab-next');
nextBtn.closest = () => tCarousel;
nextBtn.addEventListener = (ev, fn) => { if (ev === 'click') nextClickHandler = fn; };

const carouselSandbox = {
  document: {
    querySelectorAll: () => [nextBtn],
    createElement: (tag) => {
      const el = makeMockEl();
      el.tagName = tag.toUpperCase();
      el.querySelector = () => null;
      return el;
    }
  },
  escapeHTML: s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
};
vm.runInNewContext(tableCarouselCode, carouselSandbox);
assert.strictEqual(typeof nextClickHandler, 'function', '表格輪播應成功綁定 click 監聽器');

const mockClickEvent = () => ({ stopPropagation: () => {}, preventDefault: () => {} });

// 點擊下一張 (index 0 -> 1)：應清除 is-img-error 並更新 fallback label 與 src
nextClickHandler(mockClickEvent());
assert.strictEqual(tThumb.classList.contains('is-img-error'), false, '輪播切換下一張後必須清除舊圖的 is-img-error');
assert.strictEqual(tThumb.getAttribute('data-fallback-label'), `🖼️ ${habsFixture[1].name}`, '輪播切換後 data-fallback-label 應更新');
assert.strictEqual(tImgPresent.src, habsFixture[1].img, '輪播切換後 img.src 應更新為第 2 張');
assert.ok(tNameText.textContent.includes('(2/3)'), '輪播計數應顯示 (2/3)');

// 點擊下一張 (index 1 -> 2，無圖) 並移除 img 模擬初始無圖情境，再切回 index 0 動態建立 img
nextClickHandler(mockClickEvent());
assert.strictEqual(tImgPresent.style.display, 'none', '切換至無圖棲息地時應隱藏 img');
tImgPresent = null;
nextClickHandler(mockClickEvent());
assert.ok(tImgPresent && tImgPresent.tagName === 'IMG', '由無圖切回有圖時應動態建立 <img>');
assert.strictEqual(tImgPresent.getAttribute('width'), '720', '動態建立 <img> 須具 width=720');
assert.strictEqual(tImgPresent.getAttribute('height'), '480', '動態建立 <img> 須具 height=480');
assert.strictEqual(tImgPresent.getAttribute('decoding'), 'async', '動態建立 <img> 須具 decoding=async');
assert.strictEqual(typeof tImgPresent.onerror, 'function', '動態建立 <img> 須具 onerror 容錯');
tImgPresent.onerror();
assert.strictEqual(tThumb.classList.contains('is-img-error'), true, '動態建立 <img> 觸發 onerror 應標記 is-img-error');
tImgPresent.onload();
assert.strictEqual(tThumb.classList.contains('is-img-error'), false, '動態建立 <img> 觸發 onload 應清除 is-img-error');
console.log(`✅ [3.2] PASS: 表格多棲息地輪播（${multiHabPkm.name}）切換重置 is-img-error 與動態建圖容錯驗證通過`);

// 3.3 提取並實質執行「寶可夢詳情彈窗輪播」click handler
const modalCarouselStart = appJs.indexOf("DOM.pkmDetailBody.querySelectorAll('.pkm-hab-arrow-btn').forEach(btn => {");
const modalCarouselEnd = appJs.indexOf("// 詳情卡點選棲息地縮圖關閉 Modal 並跳轉");
assert.ok(modalCarouselStart > 0 && modalCarouselEnd > modalCarouselStart, '找不到詳情彈窗輪播事件程式碼');
const modalCarouselCode = appJs.slice(modalCarouselStart, modalCarouselEnd);

const mThumb = makeMockEl();
mThumb.classList.add('is-img-error');
const mImg = makeMockEl();
const mText = makeMockEl();
const mCarousel = makeMockEl();
mCarousel.dataset.habs = JSON.stringify(habsFixture.slice(0, 2));
mCarousel.dataset.currentIndex = '0';
mCarousel.querySelector = (sel) => {
  if (sel === 'img') return mImg;
  if (sel === '.pkm-detail-hab-thumb') return mThumb;
  if (sel === '.pkm-hab-name-text') return mText;
  return null;
};
let modalNextHandler = null;
const mNextBtn = makeMockEl();
mNextBtn.classList.add('pkm-hab-next');
mNextBtn.closest = () => mCarousel;
mNextBtn.addEventListener = (ev, fn) => { if (ev === 'click') modalNextHandler = fn; };

vm.runInNewContext(modalCarouselCode, {
  DOM: { pkmDetailBody: { querySelectorAll: () => [mNextBtn] } }
});
assert.strictEqual(typeof modalNextHandler, 'function', '詳情彈窗輪播應成功綁定 click 監聽器');
modalNextHandler(mockClickEvent());
assert.strictEqual(mThumb.classList.contains('is-img-error'), false, '詳情彈窗輪播切換後必須清除 is-img-error');
assert.strictEqual(mThumb.getAttribute('data-fallback-label'), `🖼️ ${habsFixture[1].name}`, '詳情彈窗輪播 data-fallback-label 應更新');
assert.strictEqual(mImg.src, habsFixture[1].img, '詳情彈窗輪播 img.src 應更新');
console.log('✅ [3.3] PASS: 寶可夢詳情彈窗多棲息地輪播切換與錯誤狀態重置驗證通過');

// ─────────────────────────────────────────────────────────────
// 測試組 4：版本號 v4.101.33、SW 快取策略與排除範圍零污染
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 4：版本號 v4.101.33、SW 快取池保留與排除範圍零污染】');

assert.ok(indexHtml.includes('index.css?v=4.101.33'), 'index.html 必須引用 index.css?v=4.101.33');
assert.ok(indexHtml.includes('app.js?v=4.101.33'), 'index.html 必須引用 app.js?v=4.101.33');
assert.ok(swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.33';"), 'sw.js CACHE_NAME 必須升版至 v4.101.33');
assert.ok(swJs.includes("const ASSET_CACHE_NAME = 'pokopia-assets-v4.101.27';"), 'sw.js ASSET_CACHE_NAME 必須維持不變避免重清圖片快取');
assert.ok(swJs.includes("'./index.css?v=4.101.33'"), 'sw.js STATIC_ASSETS 必須同步 index.css?v=4.101.33');
assert.ok(swJs.includes("'./app.js?v=4.101.33'"), 'sw.js STATIC_ASSETS 必須同步 app.js?v=4.101.33');
console.log('✅ [4.1] PASS: index.html 與 sw.js 版本同步升版至 v4.101.33，ASSET_CACHE_NAME 完整保留');

// 4.2 驗證排除範圍零污染（git diff 不應動到離線包、firebase.js、3D 體素、assets/）
const changedFiles = cp.execSync('git diff --name-only', { cwd: __dirname }).toString().trim().split('\n').filter(Boolean);
const forbiddenPrefixes = ['dist_offline/', 'build_offline_pack.py', 'pokopia_offline', 'firebase.js', 'voxel_editor.js', 'assets/'];
for (const f of changedFiles) {
  assert.ok(!forbiddenPrefixes.some(p => f.startsWith(p) || f.includes('voxel_data.js')), `偵測到排除範圍檔案遭更動: ${f}`);
}
console.log(`✅ [4.2] PASS: 排除範圍零污染（本次變更檔案僅限: ${changedFiles.join(', ')}）`);

console.log('\n🎉 verify_ipad_habitat_img_fix.js 全部 4 大測試組 100% 通過！');
