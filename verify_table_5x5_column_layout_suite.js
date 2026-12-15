/**
 * verify_table_5x5_column_layout_suite.js
 * Pokopia 實質行為級 CSS 層疊與三斷點幾何模擬驗收套件 (v4.101.28)
 *
 * 驗收目標：
 * 1. 檢查 index.html 寶可夢表格 9 欄表頭類別完整性（含第 8 欄補齊 col-favorites）
 * 2. 以真實 CSS 層疊解析器 + 媒體查詢評估器，在 7 組實機視窗寬度 (1440 / 1280 / 1024 / 768 / 430 / 390 / 360px)
 *    計算各欄位最終生效之 width / min-width / max-width / display / text-align / padding：
 *    - 各斷點可見欄位總寬度嚴格等於 100.0%（杜絕欄位總和超標推擠右緣）
 *    - 確認中窄螢幕 (641px~1279px) 絕不覆寫手機端 (<=640px)
 *    - 驗證「棲息地」微縮（桌機 31.8% / 平板 32.5% / 手機 23.0%）、「5x5」明顯加寬（桌機 6.0% / 平板 7.0% / 手機 11.0%）
 *    - 驗證 5x5 標題與 YouTube 紅色播放鈕於所有視窗寬度下皆具備對稱置中留白（0 裁切、0 貼邊）
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('======================================================================');
console.log('  Pokopia 表格 5x5 加寬置中 & 棲息地微縮 (v4.101.28) — 三斷點幾何驗收');
console.log('======================================================================\n');

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const indexCss = fs.readFileSync(path.join(__dirname, 'index.css'), 'utf8');

// ─────────────────────────────────────────────────────────────
// 測試組 1：index.html 表格表頭結構與類別對齊檢查
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：index.html 寶可夢表格 9 欄表頭與類別對齊】');

const theadMatch = indexHtml.match(/<table class="data-table pokemon-table">[\s\S]*?<thead>([\s\S]*?)<\/thead>/);
assert.ok(theadMatch, 'index.html 必須包含 .data-table.pokemon-table 表頭');
const thTags = theadMatch[1].match(/<th\b[^>]*>[\s\S]*?<\/th>/g) || [];
assert.strictEqual(thTags.length, 9, `寶可夢表格應為 9 欄（實際: ${thTags.length}）`);
assert.ok(thTags[5].includes('class="col-th-region"'), '第 6 欄必須為 col-th-region (目前位置)');
assert.ok(thTags[6].includes('class="col-th-habitat"'), '第 7 欄必須為 col-th-habitat (棲息地)');
assert.ok(thTags[7].includes('class="col-favorites"'), '第 8 欄「喜好」表頭必須補齊 class="col-favorites" 以與資料欄對齊');
assert.ok(thTags[8].includes('class="col-th-habitat-5x5"'), '第 9 欄必須為 col-th-habitat-5x5 (5x5)');
assert.ok(indexHtml.includes('index.css?v=4.101.28'), 'index.html 必須載入 index.css?v=4.101.28');
console.log('  ✓ PASS: 1.1 9 欄表頭類別完整對齊（含第 8 欄 col-favorites 與第 9 欄 col-th-habitat-5x5）');

// ─────────────────────────────────────────────────────────────
// CSS 解析器與媒體查詢評估器（支援 !important、原始順序與 @media 巢狀）
// ─────────────────────────────────────────────────────────────
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function parseMediaMatch(condStr, vpWidth) {
  const parts = condStr.split(',').map(s => s.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('prefers-reduced-motion') || part.includes('prefers-color-scheme')) continue;
    let ok = true;
    const minMatches = [...part.matchAll(/min-width\s*:\s*([\d.]+)(px|rem)/g)];
    const maxMatches = [...part.matchAll(/max-width\s*:\s*([\d.]+)(px|rem)/g)];
    for (const m of minMatches) {
      const px = m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
      if (vpWidth < px) ok = false;
    }
    for (const m of maxMatches) {
      const px = m[2] === 'rem' ? parseFloat(m[1]) * 16 : parseFloat(m[1]);
      if (vpWidth > px) ok = false;
    }
    if (ok && (minMatches.length > 0 || maxMatches.length > 0)) return true;
  }
  return false;
}

function parseCssRules(rawCss) {
  const css = stripComments(rawCss);
  const rules = [];
  let i = 0;
  const len = css.length;

  function readBlock(mediaCond) {
    while (i < len) {
      while (i < len && /\s/.test(css[i])) i++;
      if (i >= len || css[i] === '}') {
        i++;
        return;
      }
      if (css[i] === '@') {
        const atStart = i;
        while (i < len && css[i] !== '{' && css[i] !== ';') i++;
        const header = css.slice(atStart, i).trim();
        if (css[i] === ';') {
          i++;
          continue;
        }
        i++; // skip '{'
        if (header.startsWith('@media')) {
          const cond = header.slice(6).trim();
          readBlock(cond);
        } else {
          // 跳過 @keyframes 等區塊
          let depth = 1;
          while (i < len && depth > 0) {
            if (css[i] === '{') depth++;
            else if (css[i] === '}') depth--;
            i++;
          }
        }
        continue;
      }
      const selStart = i;
      while (i < len && css[i] !== '{' && css[i] !== '}') i++;
      if (css[i] !== '{') {
        i++;
        continue;
      }
      const selectorText = css.slice(selStart, i).trim();
      i++; // skip '{'
      const bodyStart = i;
      let depth = 1;
      while (i < len && depth > 0) {
        if (css[i] === '{') depth++;
        else if (css[i] === '}') depth--;
        i++;
      }
      const body = css.slice(bodyStart, i - 1);
      const decls = {};
      for (const piece of body.split(';')) {
        const colon = piece.indexOf(':');
        if (colon === -1) continue;
        const prop = piece.slice(0, colon).trim().toLowerCase();
        const valRaw = piece.slice(colon + 1).trim();
        const important = /!important\s*$/i.test(valRaw);
        const value = valRaw.replace(/!important\s*$/i, '').trim();
        if (prop) decls[prop] = { value, important };
      }
      const selectors = selectorText.split(',').map(s => s.trim()).filter(Boolean);
      rules.push({ media: mediaCond, selectors, decls });
    }
  }

  readBlock(null);
  return rules;
}

// 9 欄模擬結構描述 (index 1..9)
const COLUMNS = [
  { idx: 1, name: '解鎖', thClasses: [], tdClasses: [] },
  { idx: 2, name: '寶可夢', thClasses: [], tdClasses: ['pkm-col-identity'] },
  { idx: 3, name: '外觀', thClasses: [], tdClasses: ['pkm-col-avatar'] },
  { idx: 4, name: '環境屬性', thClasses: [], tdClasses: [] },
  { idx: 5, name: '工作專長', thClasses: [], tdClasses: [] },
  { idx: 6, name: '目前位置', thClasses: ['col-th-region'], tdClasses: ['col-td-region'] },
  { idx: 7, name: '棲息地', thClasses: ['col-th-habitat'], tdClasses: ['pkm-col-hab'] },
  { idx: 8, name: '喜好', thClasses: ['col-favorites'], tdClasses: ['col-favorites'] },
  { idx: 9, name: '5x5', thClasses: ['col-th-habitat-5x5'], tdClasses: ['col-td-habitat-5x5'] }
];

function selectorMatchesCol(sel, tag, col) {
  const s = sel.replace(/\s+/g, ' ').trim();
  const classes = tag === 'th' ? col.thClasses : col.tdClasses;

  // 只比對目標為此表格 cell 本身的選擇器（排除後代元素如 .pkm-btn-habitat-5x5）
  const parts = s.split(' ');
  const last = parts[parts.length - 1];
  const prefix = parts.slice(0, -1).join(' ');

  if (prefix && prefix !== '.pokemon-table' && prefix !== '.data-table') return false;

  // 不處理偽元素 ::after / ::before
  if (last.includes('::') || last.includes(':hover') || last.includes(':active')) return false;

  // 解析最後一段中的 tag、class、pseudo
  const tagMatch = last.match(/^(th|td)(?=[.:]|$)/);
  if (tagMatch && tagMatch[1] !== tag) return false;
  if (!tagMatch && prefix !== '.pokemon-table' && !last.startsWith('.col-')) return false;

  const clsMatches = [...last.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map(m => m[1]);
  for (const c of clsMatches) {
    if (!classes.includes(c)) return false;
  }

  if (last.includes(':first-child') && col.idx !== 1) return false;
  const nthMatch = last.match(/:nth-child\((\d+)\)/);
  if (nthMatch && parseInt(nthMatch[1], 10) !== col.idx) return false;

  // 確保至少有一個條件確實指向此 cell（避免空匹配）
  if (!tagMatch && clsMatches.length === 0) return false;
  return true;
}

function computeSpecificity(sel) {
  const s = sel.trim();
  const classes = (s.match(/\.[a-zA-Z0-9_-]+/g) || []).length + (s.match(/:[a-z-]+(\([^)]*\))?/g) || []).length;
  const tags = (s.match(/(^|[\s>+~])(th|td|table|tr)\b/g) || []).length;
  return classes * 10 + tags;
}

function computeColStyle(rules, vpWidth, tag, col) {
  const resolved = {};
  rules.forEach((rule, orderIdx) => {
    if (rule.media && !parseMediaMatch(rule.media, vpWidth)) return;
    for (const sel of rule.selectors) {
      if (!selectorMatchesCol(sel, tag, col)) continue;
      const spec = computeSpecificity(sel);
      for (const [prop, info] of Object.entries(rule.decls)) {
        const cur = resolved[prop];
        if (!cur) {
          resolved[prop] = { value: info.value, important: info.important, spec, orderIdx };
        } else {
          const wins =
            (info.important && !cur.important) ||
            (info.important === cur.important && (spec > cur.spec || (spec === cur.spec && orderIdx >= cur.orderIdx)));
          if (wins) {
            resolved[prop] = { value: info.value, important: info.important, spec, orderIdx };
          }
        }
      }
    }
  });
  return resolved;
}

function parseLengthPx(val, containerPx) {
  if (!val || val === 'none' || val === 'auto') return 0;
  if (val.endsWith('%')) return (parseFloat(val) / 100) * containerPx;
  if (val.endsWith('rem')) return parseFloat(val) * 16;
  if (val.endsWith('px')) return parseFloat(val);
  return 0;
}

const parsedRules = parseCssRules(indexCss);

// ─────────────────────────────────────────────────────────────
// 測試組 2：三斷點 × 7 組實機視窗寬度之總寬度 100% 與 5x5 置中防裁切模擬
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：7 組實機視窗寬度 (360px ~ 1440px) 實質 CSS 層疊與幾何置中模擬】');

const VIEWPORTS = [
  { label: '桌機大螢幕 1440px', vpWidth: 1440, tableWidth: 1200, expectedVisible: 9, expectedHabPct: 31.8, expected5x5Pct: 6.0, btnPx: 26.4 },
  { label: '桌機標準 1280px', vpWidth: 1280, tableWidth: 1200, expectedVisible: 9, expectedHabPct: 31.8, expected5x5Pct: 6.0, btnPx: 26.4 },
  { label: '平板橫向 1024px', vpWidth: 1024, tableWidth: 980, expectedVisible: 8, expectedHabPct: 32.5, expected5x5Pct: 7.0, btnPx: 26.4 },
  { label: '平板直向 768px', vpWidth: 768, tableWidth: 736, expectedVisible: 8, expectedHabPct: 32.5, expected5x5Pct: 7.0, btnPx: 26.4 },
  { label: '大手機 430px', vpWidth: 430, tableWidth: 414, expectedVisible: 7, expectedHabPct: 23.0, expected5x5Pct: 11.0, btnPx: 24.8 },
  { label: '主流手機 390px', vpWidth: 390, tableWidth: 374, expectedVisible: 7, expectedHabPct: 23.0, expected5x5Pct: 11.0, btnPx: 24.8 },
  { label: '小螢幕手機 360px', vpWidth: 360, tableWidth: 344, expectedVisible: 7, expectedHabPct: 23.0, expected5x5Pct: 11.0, btnPx: 24.8 }
];

for (const vp of VIEWPORTS) {
  let visibleCount = 0;
  let pctSum = 0;
  let habStyle = null;
  let col5x5ThStyle = null;
  let col5x5TdStyle = null;

  for (const col of COLUMNS) {
    const thSt = computeColStyle(parsedRules, vp.vpWidth, 'th', col);
    const tdSt = computeColStyle(parsedRules, vp.vpWidth, 'td', col);
    const hidden = (thSt.display && thSt.display.value === 'none') || (tdSt.display && tdSt.display.value === 'none');
    if (hidden) continue;

    visibleCount++;
    assert.ok(thSt.width && thSt.width.value.endsWith('%'), `${vp.label} 第 ${col.idx} 欄 (${col.name}) th 必須有百分比寬度`);
    assert.ok(tdSt.width && tdSt.width.value.endsWith('%'), `${vp.label} 第 ${col.idx} 欄 (${col.name}) td 必須有百分比寬度`);
    assert.strictEqual(thSt.width.value, tdSt.width.value, `${vp.label} 第 ${col.idx} 欄 th 與 td 寬度必須 100% 一致`);

    pctSum += parseFloat(thSt.width.value);
    if (col.idx === 7) habStyle = thSt;
    if (col.idx === 9) {
      col5x5ThStyle = thSt;
      col5x5TdStyle = tdSt;
    }
  }

  assert.strictEqual(visibleCount, vp.expectedVisible, `${vp.label} 可見欄數應為 ${vp.expectedVisible}（實際: ${visibleCount}）`);
  assert.ok(Math.abs(pctSum - 100.0) < 0.01, `${vp.label} 可見欄位總寬度必須嚴格等於 100.0%（實際: ${pctSum.toFixed(2)}%）`);

  const actualHabPct = parseFloat(habStyle.width.value);
  const actual5x5Pct = parseFloat(col5x5ThStyle.width.value);
  assert.strictEqual(actualHabPct, vp.expectedHabPct, `${vp.label} 棲息地欄寬應為 ${vp.expectedHabPct}%（實際: ${actualHabPct}%）`);
  assert.strictEqual(actual5x5Pct, vp.expected5x5Pct, `${vp.label} 5x5 欄寬應為 ${vp.expected5x5Pct}%（實際: ${actual5x5Pct}%）`);

  // 驗證 5x5 不受舊 max-width: 2.6rem 限制，且表頭與內容皆置中對齊
  assert.notStrictEqual(col5x5ThStyle['max-width'] && col5x5ThStyle['max-width'].value, '2.6rem', `${vp.label} 5x5 不可被舊 max-width: 2.6rem 鎖死`);
  assert.strictEqual(col5x5ThStyle['text-align'] && col5x5ThStyle['text-align'].value, 'center', `${vp.label} 5x5 表頭必須置中對齊`);
  assert.strictEqual(col5x5TdStyle['text-align'] && col5x5TdStyle['text-align'].value, 'center', `${vp.label} 5x5 內容欄必須置中對齊`);

  // 計算 5x5 實際像素寬度與按鈕置中左右餘裕
  const col5x5Px = Math.max(
    parseLengthPx(col5x5ThStyle.width.value, vp.tableWidth),
    parseLengthPx(col5x5ThStyle['min-width'] && col5x5ThStyle['min-width'].value, vp.tableWidth)
  );
  const headerTextPx = 22; // "5x5" 字寬約 20~22px
  const sideMarginHeader = (col5x5Px - headerTextPx) / 2;
  const sideMarginBtn = (col5x5Px - vp.btnPx) / 2;

  assert.ok(sideMarginHeader >= 6, `${vp.label} 5x5 標題兩側留白不足（欄寬 ${col5x5Px.toFixed(1)}px，單側僅 ${sideMarginHeader.toFixed(1)}px）`);
  assert.ok(sideMarginBtn >= 5.5, `${vp.label} YouTube 紅鈕兩側留白不足（欄寬 ${col5x5Px.toFixed(1)}px，單側僅 ${sideMarginBtn.toFixed(1)}px）`);

  // 手機端更需確認 min-width 不會撐破百分比導致右側溢出
  if (vp.vpWidth <= 640) {
    const minPx = parseLengthPx(col5x5ThStyle['min-width'] && col5x5ThStyle['min-width'].value, vp.tableWidth);
    assert.strictEqual(minPx, 0, `${vp.label} 手機端 5x5 min-width 必須為 0 確保 7 欄精準 100% 絕不右溢`);
  }

  console.log(
    `  ✓ PASS: ${vp.label.padEnd(16)} | ${visibleCount} 欄總和=${pctSum.toFixed(1)}% | 棲息地=${actualHabPct}% | 5x5=${actual5x5Pct}% (${col5x5Px.toFixed(1)}px，YouTube 紅鈕兩側各留白 ${sideMarginBtn.toFixed(1)}px)`
  );
}

// ─────────────────────────────────────────────────────────────
// 測試組 3：YouTube 按鈕置中樣式與 sw.js 版本同步檢驗
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 3：YouTube 播放鈕置中樣式與 Service Worker v4.101.28 同步】');

const btnBlock = indexCss.match(/(?:^|\n)\.pkm-btn-habitat-5x5\s*\{[\s\S]*?\}/);
assert.ok(btnBlock, '必須定義 .pkm-btn-habitat-5x5');
assert.ok(/margin:\s*0 auto;/.test(btnBlock[0]), '.pkm-btn-habitat-5x5 必須設定 margin: 0 auto 確保置中');
assert.ok(/justify-content:\s*center;/.test(btnBlock[0]), '.pkm-btn-habitat-5x5 內部播放三角形必須置中');

const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');
assert.ok(/const CACHE_NAME = 'pokopia-cache-v4\.101\.\d+';/.test(swJs), 'sw.js CACHE_NAME 必須為最新 v4.101.x 版號');
assert.ok(swJs.includes("'./index.css?v=4.101.28'"), 'sw.js 必須預快取 index.css?v=4.101.28');
console.log('  ✓ PASS: 3.1 YouTube 按鈕置中規則與 sw.js v4.101.28 同步驗證 100% 通過');

console.log('\n======================================================================');
console.log('🎉 Pokopia 表格 5x5 加寬置中 & 棲息地微縮 (v4.101.28) — 全部測試 100% PASS！');
console.log('======================================================================\n');

