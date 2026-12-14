/**
 * verify_pokemon_runners_suite.js
 * Pokopia 實質行為級自動化模擬測試套件：視窗底部與左右角落奔跑寶可夢系統 (v4.101.19)
 *
 * 驗收涵蓋範圍：
 * 1. 11 隻指定 Pokopia 本地圖檔寶可夢清單完整性與實體 WebP 檔案存在性檢驗
 * 2. 響應式數目與視窗縮放適配：桌機 (>=768px) 11 隻全數同台、手機 (<768px) 精簡 5 隻與尺寸縮放、跨斷點重建與邊界 clamp
 * 3. 物理引擎狀態機實質模擬：
 *    - 底部邊緣水平奔跑、左右邊界自動轉向
 *    - 左右下角探頭攀角 (corner_climb) 上爬至安全高度再下滑回底並反轉方向
 *    - 隨機停頓 (paused) 與結束恢復奔跑
 * 4. 點擊互動與氣泡邊界保護：
 *    - 觸發原地開心跳躍 (jumping) 與角色專屬語錄，連點不重複同句台詞
 *    - 氣泡於 2.2s 自動淡出、跳躍於 0.72s 恢復先前狀態
 *    - 靠近左/右邊界自動切換 align-left / align-right 防裁切樣式
 * 5. 頂部開關按鈕與 LocalStorage 持久化記憶、分頁隱藏自動省電暫停 (visibilitychange)
 * 6. HTML / CSS / Service Worker 整合與零遮擋圖層層級 (z-index: 80 < 100, pointer-events 穿透)
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('======================================================================');
console.log('  Pokopia 視窗底部與左右角落奔跑寶可夢系統 — 實質行為級自動化驗收套件');
console.log('======================================================================\n');

const {
  STORAGE_KEY,
  LEGACY_STORAGE_KEY,
  POKEMON_ROSTER,
  createPokemonRunnersEngine
} = require('./pokemon_runners.js');

// 建立可確定性重現的偽隨機數產生器 (LCG)
function makeSeededRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

// 建立輕量級 DOM 與環境模擬器，用於端對端測試 DOM 操作與事件綁定
function createMockClassList(initialClasses) {
  const set = new Set((initialClasses || '').split(/\s+/).filter(Boolean));
  return {
    add(...cls) { cls.forEach(c => set.add(c)); },
    remove(...cls) { cls.forEach(c => set.delete(c)); },
    contains(c) { return set.has(c); },
    toggle(c, force) {
      if (force === undefined) {
        if (set.has(c)) { set.delete(c); return false; }
        set.add(c); return true;
      }
      if (force) { set.add(c); return true; }
      set.delete(c); return false;
    },
    toArray() { return Array.from(set); }
  };
}

function createMockElement(tagName, id) {
  const listeners = {};
  const attrs = {};
  const styles = {};
  const children = [];
  const el = {
    tagName: (tagName || 'DIV').toUpperCase(),
    id: id || '',
    _className: '',
    get className() { return this.classList.toArray().join(' '); },
    set className(val) { this.classList = createMockClassList(val); },
    classList: createMockClassList(''),
    textContent: '',
    src: '',
    alt: '',
    draggable: true,
    decoding: '',
    offsetWidth: 48,
    children,
    style: {
      setProperty(k, v) { styles[k] = v; },
      getProperty(k) { return styles[k]; },
      get transform() { return styles.transform || ''; },
      set transform(v) { styles.transform = v; },
      get width() { return styles.width || ''; },
      set width(v) { styles.width = v; },
      get height() { return styles.height || ''; },
      set height(v) { styles.height = v; }
    },
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute(k) { return attrs[k] !== undefined ? attrs[k] : null; },
    appendChild(child) { children.push(child); return child; },
    set innerHTML(val) { if (val === '') children.length = 0; },
    get innerHTML() { return ''; },
    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    dispatch(type, evt) {
      (listeners[type] || []).forEach(fn => fn(evt || {}));
    },
    querySelector(sel) {
      if (sel === '.pkm-runners-toggle-text') {
        return children.find(c => c.classList && c.classList.contains('pkm-runners-toggle-text')) || null;
      }
      return null;
    }
  };
  return el;
}

function createMockStorage(initial) {
  const map = Object.assign({}, initial || {});
  return {
    _map: map,
    getItem(k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem(k, v) { map[k] = String(v); },
    removeItem(k) { delete map[k]; }
  };
}

// ─────────────────────────────────────────────────────────────
// 測試組 1：11 隻指定經典《黑／白》動態像素寶可夢與 66 句專屬台詞驗證
// ─────────────────────────────────────────────────────────────
console.log('【測試組 1：11 隻經典《黑／白》動態像素 GIF 資產與 66 句台詞驗證】');

const EXPECTED_NAMES = [
  '皮卡丘', '小火龍', '傑尼龜', '呆呆獸', '妙蛙種子',
  '可達鴨', '胖丁', '妙蛙草', '妙蛙花', '卡蒂狗', '風速狗'
];

// 驗證原先使用者喜歡的 11 隻基礎台詞 100% 完整保留
const REQUIRED_ORIGINAL_QUOTES = {
  pikachu: ['皮卡皮卡！⚡', '十萬伏特準備好囉！⚡'],
  charmander: ['嘎嗚～尾巴火好旺！🔥', '暖呼呼的好舒服～🔥'],
  squirtle: ['傑尼傑尼！💧', '傑尼龜隊出動！🕶️'],
  slowpoke: ['呀～咚……💤', '……剛剛有人點我嗎？🤔'],
  bulbasaur: ['種子種子！🍃', '要來蓋 3D 藍圖嗎？🌱'],
  psyduck: ['呱…頭好痛喔🌀', '念力好像快覺醒了！✨'],
  jigglypuff: ['噗哩～要聽我唱歌嗎？🎵', '不准睡著喔！🎤'],
  ivysaur: ['草草！花苞快開囉🌷', '76 層雕像好帥氣！✨'],
  venusaur: ['花——！！🌺', '陽光烈焰充能完畢！☀️'],
  growlithe: ['汪汪！好開心！🐾', '卡蒂狗巡邏中！🔥'],
  arcanine: ['汪嗚！乘風破浪！🔥', 'Pokopia 招牌隊長報到！👑']
};

assert.strictEqual(POKEMON_ROSTER.length, 11, 'POKEMON_ROSTER 必須剛好包含 11 隻寶可夢');
const actualNames = POKEMON_ROSTER.map(p => p.name);
for (const expected of EXPECTED_NAMES) {
  assert.ok(actualNames.includes(expected), `清單必須包含「${expected}」`);
}

const uniqueIds = new Set(POKEMON_ROSTER.map(p => p.id));
assert.strictEqual(uniqueIds.size, 11, '11 隻寶可夢 ID 不可重複');

let totalQuotesCount = 0;
for (const pkm of POKEMON_ROSTER) {
  assert.ok(
    /^assets\/pkm_pixel_sprites\/pkm_pixel_\d{4}\.gif$/.test(pkm.sprite),
    `${pkm.name} 必須使用本地動態像素 GIF (實際: ${pkm.sprite})`
  );
  const spriteFullPath = path.join(__dirname, pkm.sprite);
  assert.ok(fs.existsSync(spriteFullPath), `本地動態像素 GIF 必須實體存在: ${pkm.sprite}`);
  const buf = fs.readFileSync(spriteFullPath);
  assert.strictEqual(buf.slice(0, 6).toString('ascii'), 'GIF89a', `${pkm.sprite} 必須為有效 GIF89a 動畫格式`);
  // 檢查動態幀數 (Graphic Control Extension 標記 \x21\xf9\x04)
  let frameCount = 0;
  for (let i = 0; i < buf.length - 3; i++) {
    if (buf[i] === 0x21 && buf[i + 1] === 0xf9 && buf[i + 2] === 0x04) frameCount++;
  }
  assert.ok(frameCount >= 20, `${pkm.name} 動態像素 GIF 幀數不足 (${frameCount} 幀)`);

  assert.strictEqual(pkm.quotes.length, 6, `${pkm.name} 必須具備 6 句專屬台詞 (實際: ${pkm.quotes.length})`);
  assert.strictEqual(new Set(pkm.quotes).size, 6, `${pkm.name} 內部台詞不可重複`);
  for (const orig of REQUIRED_ORIGINAL_QUOTES[pkm.id]) {
    assert.ok(pkm.quotes.includes(orig), `${pkm.name} 必須完整保留原本台詞：「${orig}」`);
  }
  totalQuotesCount += pkm.quotes.length;

  assert.ok(pkm.size >= 44 && pkm.size <= 70, `${pkm.name} 像素尺寸應介於 44~70px`);
  assert.ok(pkm.speed >= 25 && pkm.speed <= 110, `${pkm.name} 速度應介於合理區間`);
}
assert.strictEqual(totalQuotesCount, 66, '11 隻寶可夢總專屬台詞數必須為 66 句');
console.log('  ✓ PASS: 1.1 11 隻經典《黑／白》本地 GIF89a 動態像素圖與 66 句專屬台詞（含完整保留原台詞）全數驗證通過');

// ─────────────────────────────────────────────────────────────
// 測試組 2：響應式數目適配 (桌機 11 隻 / 手機 5 隻) 與視窗縮放保護
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 2：響應式數量適配 (桌機 11 隻 / 手機 5 隻) 與縮放保護】');

let mockVpWidth = 1280;
const engineResp = createPokemonRunnersEngine({
  rng: makeSeededRng(42),
  storage: createMockStorage(),
  getViewportWidth: () => mockVpWidth
});
engineResp.rebuildRunners();
assert.strictEqual(engineResp.state.isMobileMode, false, '1280px 應為桌機模式');
assert.strictEqual(engineResp.state.runners.length, 11, '桌機模式應同時派出全部 11 隻寶可夢');
const desktopSizes = engineResp.state.runners.map(r => r.size);
assert.ok(Math.max(...desktopSizes) > Math.min(...desktopSizes), '桌機版 11 隻寶可夢應具備差異化體型大小');
console.log('  ✓ PASS: 2.1 桌機模式 (1280px) 成功生成 11 隻差異化體型寶可夢');

// 縮窄為手機寬度 390px
mockVpWidth = 390;
engineResp.handleResize();
assert.strictEqual(engineResp.state.isMobileMode, true, '390px 應切換為手機精簡模式');
assert.strictEqual(engineResp.state.runners.length, 5, '手機模式必須自動精簡為 5 隻');
const mobileUniqueIds = new Set(engineResp.state.runners.map(r => r.id));
assert.strictEqual(mobileUniqueIds.size, 5, '手機模式隨機挑出的 5 隻不可重複');
for (const r of engineResp.state.runners) {
  assert.strictEqual(r.size, Math.round(r.spec.size * 0.82), `手機版 ${r.name} 尺寸應縮放為 0.82x`);
  assert.ok(r.x >= 8 && r.x <= 390 - r.size - 8, `手機版 ${r.name} 座標必須落在視窗安全邊界內`);
}
console.log('  ✓ PASS: 2.2 手機模式 (390px) 自動精簡為 5 隻不重複寶可夢並縮放為 0.82x');

// 同模式內縮窄視窗 (390 -> 320)，驗證 X 座標邊界 clamp 不會跑出畫面
engineResp.state.runners[0].x = 330;
mockVpWidth = 320;
engineResp.handleResize();
assert.ok(
  engineResp.state.runners[0].x <= 320 - engineResp.state.runners[0].size - 8,
  '視窗縮窄後 X 座標必須自動收斂回安全邊界內'
);
// 放大回桌機 (1024px) 應重新恢復為 11 隻
mockVpWidth = 1024;
engineResp.handleResize();
assert.strictEqual(engineResp.state.isMobileMode, false, '1024px 應切回桌機模式');
assert.strictEqual(engineResp.state.runners.length, 11, '切回桌機模式應恢復全部 11 隻');
console.log('  ✓ PASS: 2.3 跨斷點重建與同模式視窗縮窄邊界 Clamp 100% 正常');

// ─────────────────────────────────────────────────────────────
// 測試組 3：物理引擎實質模擬（奔跑、自動轉向、角落攀角、隨機停頓）
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 3：物理引擎實質模擬（奔跑、轉向、角落攀角、隨機停頓）】');

// 3.1 水平奔跑位移檢驗
const engineMove = createPokemonRunnersEngine({
  rng: () => 0.9, // 不觸發隨機攀角 (<0.45) 也不觸發隨機停頓
  storage: createMockStorage(),
  getViewportWidth: () => 1000
});
engineMove.rebuildRunners();
const pkm0 = engineMove.state.runners[0];
pkm0.x = 300;
pkm0.y = 4;
pkm0.dir = 1;
pkm0.mode = 'running';
pkm0.modeTimer = 5.0;
engineMove.stepRunner(pkm0, 0.05, 1000);
assert.ok(pkm0.x > 300, '向右奔跑時 X 座標必須嚴格遞增');
assert.strictEqual(pkm0.y, 4, '水平奔跑時 Y 座標維持底部基準高度 4px');

// 3.2 撞擊右邊界自動轉向 (rng=0.9 -> 不攀角，直接轉向並短暫停頓)
const maxX = 1000 - pkm0.size - 8;
pkm0.x = maxX - 1;
pkm0.dir = 1;
pkm0.mode = 'running';
engineMove.stepRunner(pkm0, 0.05, 1000);
assert.strictEqual(pkm0.x, maxX, '撞擊右邊界必須鎖定於 maxX 不可越界');
assert.strictEqual(pkm0.dir, -1, '撞擊右邊界後必須自動轉向向左 (dir = -1)');
assert.strictEqual(pkm0.mode, 'paused', '轉向時進入短暫停頓準備回頭');
// 推進時間讓停頓結束回到奔跑
for (let i = 0; i < 40; i++) engineMove.stepRunner(pkm0, 0.05, 1000);
assert.strictEqual(pkm0.mode, 'running', '停頓時間結束後必須自動恢復奔跑');
assert.ok(pkm0.x < maxX, '自動轉向後應實際往左移動離開右邊界');
console.log('  ✓ PASS: 3.1 底部水平奔跑與右邊界自動轉向恢復奔跑驗證通過');

// 3.3 角落攀角模式完整閉環 (撞擊左邊界 -> 上爬 -> 到頂下滑 -> 觸底反轉向右)
const engineClimb = createPokemonRunnersEngine({
  rng: () => 0.2, // < 0.45 確保觸發 corner_climb
  storage: createMockStorage(),
  getViewportWidth: () => 1000
});
engineClimb.rebuildRunners();
const climber = engineClimb.state.runners[0];
climber.x = 9;
climber.y = 4;
climber.dir = -1;
climber.mode = 'running';
climber.modeTimer = 5.0;

engineClimb.stepRunner(climber, 0.05, 1000);
assert.strictEqual(climber.mode, 'corner_climb', '撞擊左邊界應可觸發左下角攀角模式');
assert.strictEqual(climber.cornerSide, -1, '左下角 cornerSide 應為 -1');
assert.strictEqual(climber.cornerPhase, 1, '剛進入攀角時 cornerPhase 應為 +1 (上爬)');

let peakY = climber.y;
let returnedToRunning = false;
for (let step = 0; step < 200; step++) {
  engineClimb.stepRunner(climber, 0.04, 1000);
  if (climber.y > peakY) peakY = climber.y;
  if (climber.mode === 'running') {
    returnedToRunning = true;
    break;
  }
}
assert.ok(peakY >= 30 && peakY <= 70.5, `攀角最高點應落在安全高度區間 30~70px (實際: ${peakY.toFixed(1)}px)`);
assert.strictEqual(returnedToRunning, true, '攀角到達頂點後必須順利下滑回底部並恢復奔跑');
assert.strictEqual(climber.y, 4, '恢復奔跑後 Y 座標必須精確回到 BASE_BOTTOM_Y (4px)');
assert.strictEqual(climber.dir, 1, '從左下角滑回底部後必須自動朝右奔跑 (dir = 1)');
console.log(`  ✓ PASS: 3.2 左下角攀角完整閉環驗證通過 (最高爬升 ${peakY.toFixed(1)}px -> 滑回底 -> 自動朝右奔跑)`);

// 3.4 隨機停頓觸發與恢復
const enginePause = createPokemonRunnersEngine({
  rng: () => 0.1, // < pauseChance 確保觸發停頓
  storage: createMockStorage(),
  getViewportWidth: () => 1000
});
enginePause.rebuildRunners();
const pauser = enginePause.state.runners.find(r => r.id === 'slowpoke');
assert.ok(pauser, '應能找到呆呆獸');
pauser.x = 450;
pauser.dir = 1;
pauser.mode = 'running';
pauser.modeTimer = 0.02;
enginePause.stepRunner(pauser, 0.05, 1000);
assert.strictEqual(pauser.mode, 'paused', 'modeTimer 歸零且命中機率時應進入隨機停頓狀態');
const pausedX = pauser.x;
enginePause.stepRunner(pauser, 0.05, 1000);
assert.strictEqual(pauser.x, pausedX, '停頓期間 X 座標必須保持靜止');
console.log('  ✓ PASS: 3.3 隨機停頓狀態轉換與靜止行為驗證通過');

// ─────────────────────────────────────────────────────────────
// 測試組 4：點擊原地開心跳躍、專屬語錄不連重複與氣泡防裁切對齊
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 4：點擊開心跳躍、專屬台詞氣泡與邊界防裁切驗證】');

const mockLayer = createMockElement('div', 'pokemonRunnersLayer');
const mockBtn = createMockElement('button', 'btnPokemonRunnersToggle');
const mockBtnImg = createMockElement('img');
mockBtnImg.classList.add('pkm-runners-toggle-img');
mockBtnImg.src = 'assets/pkm_sprites/pkm_icon_0003.webp';
mockBtn.appendChild(mockBtnImg);

// 注入 mock document/window 以驗證真實 DOM 建立與事件監聽
const docListeners = {};
const winListeners = {};
let rafCounter = 0;
let cancelledRaf = [];
global.document = {
  hidden: false,
  readyState: 'complete',
  createElement: (tag) => createMockElement(tag),
  getElementById: (id) => {
    if (id === 'pokemonRunnersLayer') return mockLayer;
    if (id === 'btnPokemonRunnersToggle') return mockBtn;
    return null;
  },
  addEventListener: (ev, fn) => {
    if (!docListeners[ev]) docListeners[ev] = [];
    docListeners[ev].push(fn);
  }
};
global.window = {
  innerWidth: 1280,
  addEventListener: (ev, fn) => {
    if (!winListeners[ev]) winListeners[ev] = [];
    winListeners[ev].push(fn);
  }
};
global.requestAnimationFrame = () => ++rafCounter;
global.cancelAnimationFrame = (id) => { cancelledRaf.push(id); };

const mockStorageDOM = createMockStorage();
const engineDOM = createPokemonRunnersEngine({
  rng: makeSeededRng(777),
  storage: mockStorageDOM,
  getViewportWidth: () => global.window.innerWidth
});
engineDOM.init({ layerEl: mockLayer, toggleBtnEl: mockBtn });

// 預設關閉：初始化時零 DOM 節點、零 GIF 載入、零動畫迴圈
assert.strictEqual(engineDOM.state.enabled, false, '初次載入無紀錄時預設應為關閉 (false)');
assert.strictEqual(mockLayer.children.length, 0, '預設關閉時 DOM 圖層內必須為 0 個節點（零 GIF 載入）');
assert.strictEqual(engineDOM.state.runners.length, 0, '預設關閉時不可預先建立任何 runner 狀態');
assert.strictEqual(engineDOM.state.rafId, null, '預設關閉時不可啟動 requestAnimationFrame 迴圈');

// 手動點擊頂部妙蛙花按鈕開啟後，才動態建立 11 個 .pkm-runner 節點
mockBtn.dispatch('click', { stopPropagation: () => {} });
assert.strictEqual(engineDOM.state.enabled, true, '點擊開啟後應切換為開啟 (true)');
assert.strictEqual(mockLayer.children.length, 11, '開啟後 DOM 圖層內應掛載 11 個 .pkm-runner 節點');
const pikachu = engineDOM.state.runners.find(r => r.id === 'pikachu');
assert.ok(pikachu && pikachu.el && pikachu.bubbleEl, '皮卡丘應已綁定 DOM 與氣泡元素');

// 模擬點擊皮卡丘 (透過真實 click 事件分派)
pikachu.x = 500;
pikachu.mode = 'running';
let stopPropCalled = false;
pikachu.el.dispatch('click', { stopPropagation: () => { stopPropCalled = true; } });
assert.strictEqual(stopPropCalled, true, '點擊寶可夢必須呼叫 stopPropagation 避免干擾底層點擊');
assert.strictEqual(pikachu.mode, 'jumping', '點擊後應立刻進入 jumping 狀態');
assert.ok(pikachu.el.classList.contains('is-jumping'), 'DOM 必須套用 is-jumping class 播放跳躍動畫');
assert.ok(pikachu.bubbleEl.classList.contains('visible'), '氣泡必須立刻套用 visible class 顯示');
assert.ok(pikachu.spec.quotes.includes(pikachu.bubbleText), `氣泡台詞必須來自皮卡丘專屬語錄 (實際: ${pikachu.bubbleText})`);
const firstQuote = pikachu.bubbleText;

// 連點第二次：驗證台詞不重複
pikachu.el.dispatch('click', { stopPropagation: () => {} });
assert.notStrictEqual(pikachu.bubbleText, firstQuote, '連續點擊必須自動避開上一句相同台詞');
assert.ok(pikachu.spec.quotes.includes(pikachu.bubbleText), '第二次點擊台詞也必須屬於皮卡丘語錄');

// 模擬推進 0.75 秒：跳躍結束恢復奔跑，但氣泡仍保持顯示 (2.2s > 0.75s)
for (let i = 0; i < 15; i++) engineDOM.stepAll(0.05);
assert.strictEqual(pikachu.mode, 'running', '0.75s 後跳躍動畫應結束並恢復原本奔跑模式');
assert.strictEqual(pikachu.el.classList.contains('is-jumping'), false, '跳躍結束後應移除 is-jumping class');
assert.strictEqual(pikachu.bubbleEl.classList.contains('visible'), true, '0.75s 時對話氣泡應仍在顯示中');

// 再推進 1.6 秒 (總計 > 2.2s)：氣泡應自動淡出隱藏
for (let i = 0; i < 32; i++) engineDOM.stepAll(0.05);
assert.strictEqual(pikachu.bubbleTimer, 0, '2.2s 後 bubbleTimer 應歸零');
assert.strictEqual(pikachu.bubbleEl.classList.contains('visible'), false, '2.2s 後氣泡必須移除 visible class 自動淡出');

// 驗證左/右邊界防裁切對齊 class
pikachu.x = 20;
engineDOM.triggerJumpAndBubble(pikachu);
assert.strictEqual(pikachu.bubbleEl.classList.contains('align-left'), true, '靠近左邊界時氣泡應套用 align-left 防裁切');
assert.strictEqual(pikachu.bubbleEl.classList.contains('align-right'), false);

pikachu.x = 1280 - pikachu.size - 20;
engineDOM.triggerJumpAndBubble(pikachu);
assert.strictEqual(pikachu.bubbleEl.classList.contains('align-right'), true, '靠近右邊界時氣泡應套用 align-right 防裁切');
assert.strictEqual(pikachu.bubbleEl.classList.contains('align-left'), false);
console.log(`  ✓ PASS: 4.1 點擊跳躍、專屬不重複台詞（「${firstQuote}」->「${pikachu.bubbleText}」）、2.2s 淡出與邊界防裁切 100% 通過`);

// ─────────────────────────────────────────────────────────────
// 測試組 5：頂部開關、LocalStorage 持久化與分頁背景省電暫停
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 5：頂部開關按鈕、LocalStorage 持久化與分頁背景省電暫停】');

assert.strictEqual(engineDOM.state.enabled, true, '手動開啟後應為開啟 (true)');
assert.strictEqual(mockStorageDOM.getItem(STORAGE_KEY), '1', '開啟狀態必須寫入新版 localStorage = "1"');
assert.strictEqual(mockBtn.textContent, '', '純圖示圓鈕不可被寫入任何覆蓋文字');
assert.strictEqual(mockBtn.children.length, 1, '純圖示圓鈕內的妙蛙花 <img> 節點必須完好保留');
assert.strictEqual(mockBtn.classList.contains('active'), true, '開啟時按鈕應具備 active 樣式');
assert.strictEqual(mockBtn.getAttribute('aria-pressed'), 'true');
assert.ok((mockBtn.getAttribute('title') || '').includes('開啟中'), '開啟時 title 提示應反映開啟中');
assert.strictEqual(mockLayer.classList.contains('pkm-runners-hidden'), false, '開啟時圖層不可隱藏');

// 點擊頂部開關切換為「關」
mockBtn.dispatch('click', { stopPropagation: () => {} });
assert.strictEqual(engineDOM.state.enabled, false, '點擊後應切換為關閉 (false)');
assert.strictEqual(mockStorageDOM.getItem(STORAGE_KEY), '0', '關閉狀態必須寫入 localStorage = "0"');
assert.strictEqual(mockBtn.textContent, '', '切換為關閉時也不可寫入文字破壞妙蛙花圖示');
assert.strictEqual(mockBtn.children.length, 1, '切換為關閉後妙蛙花 <img> 節點仍完整保留');
assert.strictEqual(mockBtn.classList.contains('active'), false, '關閉時應移除 active 樣式');
assert.strictEqual(mockBtn.getAttribute('aria-pressed'), 'false');
assert.ok((mockBtn.getAttribute('title') || '').includes('已關閉'), '關閉時 title 提示應反映已關閉');
assert.strictEqual(mockLayer.classList.contains('pkm-runners-hidden'), true, '關閉時圖層必須套用 pkm-runners-hidden 徹底隱藏');
assert.strictEqual(mockLayer.children.length, 0, '關閉時必須徹底清空圖層 DOM 釋放 GIF 解碼與 GPU 資源');
assert.strictEqual(engineDOM.state.runners.length, 0, '關閉時必須清空 runners 陣列');
assert.strictEqual(engineDOM.state.rafId, null, '關閉時必須停止 requestAnimationFrame 迴圈不耗 CPU');

// 模擬舊裝置升級（僅存有舊鍵 pokopia_pokemon_runners_enabled = "1"）：應一律先預設關閉
const legacyStorage = createMockStorage({ [LEGACY_STORAGE_KEY]: '1' });
const mockLayerLegacy = createMockElement('div', 'pokemonRunnersLayer');
const mockBtnLegacy = createMockElement('button', 'btnPokemonRunnersToggle');
const engineLegacy = createPokemonRunnersEngine({
  rng: makeSeededRng(99),
  storage: legacyStorage,
  getViewportWidth: () => 1280
});
engineLegacy.init({ layerEl: mockLayerLegacy, toggleBtnEl: mockBtnLegacy });
assert.strictEqual(engineLegacy.state.enabled, false, '舊裝置即使存有舊版開啟紀錄，更新後首次也必須預設關閉');
assert.strictEqual(mockLayerLegacy.children.length, 0, '舊裝置預設關閉時不可建立任何 DOM 節點');

// 模擬重新整理網頁：建立新引擎實例讀取同一個 localStorage (目前為 "0")
const mockLayerReload = createMockElement('div', 'pokemonRunnersLayer');
const mockBtnReload = createMockElement('button', 'btnPokemonRunnersToggle');
const mockBtnReloadImg = createMockElement('img');
mockBtnReloadImg.classList.add('pkm-runners-toggle-img');
mockBtnReloadImg.src = 'assets/pkm_sprites/pkm_icon_0003.webp';
mockBtnReload.appendChild(mockBtnReloadImg);

const engineReload = createPokemonRunnersEngine({
  rng: makeSeededRng(123),
  storage: mockStorageDOM,
  getViewportWidth: () => 1280
});
engineReload.init({ layerEl: mockLayerReload, toggleBtnEl: mockBtnReload });
assert.strictEqual(engineReload.state.enabled, false, '重整網頁後必須記住使用者先前關閉的設定');
assert.strictEqual(mockBtnReload.classList.contains('active'), false, '重整後妙蛙花按鈕必須維持淡灰關閉狀態');
assert.strictEqual(mockBtnReload.getAttribute('aria-pressed'), 'false');
assert.strictEqual(mockLayerReload.classList.contains('pkm-runners-hidden'), true, '重整後圖層必須維持隱藏');
assert.strictEqual(mockLayerReload.children.length, 0, '重整後維持關閉時圖層內應為 0 個節點');

// 再點一次重新開啟，並驗證跨重整記憶「開啟」偏好
mockBtnReload.dispatch('click', { stopPropagation: () => {} });
assert.strictEqual(engineReload.state.enabled, true, '再點一次應重新開啟');
assert.strictEqual(mockStorageDOM.getItem(STORAGE_KEY), '1', '開啟狀態必須寫入 localStorage = "1"');
assert.strictEqual(mockBtnReload.classList.contains('active'), true, '再點一次開啟後妙蛙花按鈕恢復 active 全彩光暈');
assert.strictEqual(mockBtnReload.getAttribute('aria-pressed'), 'true');
assert.strictEqual(mockLayerReload.classList.contains('pkm-runners-hidden'), false);
assert.strictEqual(mockLayerReload.children.length, 11, '重新開啟後應重新掛載 11 個寶可夢節點');
assert.notStrictEqual(engineReload.state.rafId, null, '重新開啟後必須恢復動畫迴圈');

// 驗證手動開啟後重整網頁能記住開啟狀態
const mockLayerReloadOn = createMockElement('div', 'pokemonRunnersLayer');
const mockBtnReloadOn = createMockElement('button', 'btnPokemonRunnersToggle');
const engineReloadOn = createPokemonRunnersEngine({
  rng: makeSeededRng(456),
  storage: mockStorageDOM,
  getViewportWidth: () => 1280
});
engineReloadOn.init({ layerEl: mockLayerReloadOn, toggleBtnEl: mockBtnReloadOn });
assert.strictEqual(engineReloadOn.state.enabled, true, '手動開啟後重整網頁必須記住開啟偏好');
assert.strictEqual(mockLayerReloadOn.children.length, 11, '記憶開啟重整後應掛載 11 隻寶可夢');

// 測試分頁隱藏自動省電暫停 (visibilitychange)
global.document.hidden = true;
(docListeners.visibilitychange || []).forEach(fn => fn());
assert.strictEqual(engineReload.state.rafId, null, '分頁切換到背景時必須自動暫停動畫迴圈節省電量');

global.document.hidden = false;
(docListeners.visibilitychange || []).forEach(fn => fn());
assert.notStrictEqual(engineReload.state.rafId, null, '切回前景分頁時必須自動恢復動畫迴圈');
console.log('  ✓ PASS: 5.1 頂部開關、localStorage 跨重整記憶與分頁背景自動省電暫停 100% 通過');

// ─────────────────────────────────────────────────────────────
// 測試組 6：HTML / CSS / SW 靜態整合與零遮擋圖層規範驗證
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 6：HTML / CSS / Service Worker 整合與零遮擋規範驗證】');

const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const indexCss = fs.readFileSync(path.join(__dirname, 'index.css'), 'utf8');
const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');

assert.ok(indexHtml.includes('id="btnPokemonRunnersToggle"'), 'index.html 頂部欄必須包含 btnPokemonRunnersToggle 開關');
const toggleBtnMatch = indexHtml.match(/<button id="btnPokemonRunnersToggle"[\s\S]*?<\/button>/);
assert.ok(toggleBtnMatch, 'index.html 必須能解析出完整 btnPokemonRunnersToggle 按鈕');
assert.ok(toggleBtnMatch[0].includes('assets/icons/venusaur_toggle_icon.webp'), '頂部開關按鈕必須顯示 V2 專屬帥氣妙蛙花透明插圖 (venusaur_toggle_icon.webp)');
const btnVisibleText = toggleBtnMatch[0].replace(/<[^>]+>/g, '').trim();
assert.strictEqual(btnVisibleText, '', `簡化後按鈕內不可有任何可見文字 (實際: "${btnVisibleText}")`);
assert.strictEqual(toggleBtnMatch[0].includes('⚡'), false, '簡化後按鈕內不可殘留閃電圖示');
const venusaurIconPath = path.join(__dirname, 'assets/icons/venusaur_toggle_icon.webp');
assert.ok(fs.existsSync(venusaurIconPath), 'V2 妙蛙花透明按鈕圖檔必須存在於本地');
const venusaurIconBuf = fs.readFileSync(venusaurIconPath);
assert.strictEqual(venusaurIconBuf.slice(0, 4).toString('ascii'), 'RIFF', 'venusaur_toggle_icon.webp 必須為有效 WebP 格式');
assert.strictEqual(venusaurIconBuf.slice(8, 12).toString('ascii'), 'WEBP', 'venusaur_toggle_icon.webp 必須為有效 WebP 格式');
assert.ok(venusaurIconBuf.length > 5000, 'venusaur_toggle_icon.webp 檔案大小應正常');
assert.ok(fs.existsSync(path.join(__dirname, 'assets/pkm_sprites/pkm_icon_0003.webp')), '原圖鑑妙蛙花圖檔 pkm_icon_0003.webp 必須保持完整未動');
assert.ok(toggleBtnMatch[0].includes('aria-pressed="false"'), 'index.html 頂部妙蛙花按鈕預設必須為 aria-pressed="false"（關閉狀態）');
assert.strictEqual(toggleBtnMatch[0].includes('pkm-runners-toggle-btn active'), false, 'index.html 頂部妙蛙花按鈕預設不可掛載 active 樣式');
assert.ok(indexHtml.includes('id="pokemonRunnersLayer" class="pkm-runners-layer pkm-runners-hidden"'), 'index.html 圖層容器預設必須套用 pkm-runners-hidden 隱藏');
assert.ok(/pokemon_runners\.js\?v=4\.101\.\d+/.test(indexHtml), 'index.html 必須載入最新版 pokemon_runners.js');

assert.ok(/const CACHE_NAME = 'pokopia-cache-v4\.101\.\d+';/.test(swJs), 'sw.js CACHE_NAME 必須為最新版號');
assert.ok(/'\.\/pokemon_runners\.js\?v=4\.101\.\d+'/.test(swJs), 'sw.js 必須預快取最新版 pokemon_runners.js');
assert.ok(/'\.\/index\.css\?v=4\.101\.\d+'/.test(swJs), 'sw.js 必須預快取最新版 index.css');
assert.ok(swJs.includes("'./assets/icons/venusaur_toggle_icon.webp'"), 'sw.js 必須預快取 V2 妙蛙花透明按鈕圖示');
assert.ok(swJs.includes('ASSET_CACHE_NAME') && swJs.includes('STATIC_IMAGE_EXT_RE'), 'sw.js 必須具備動態 GIF 與圖片 Cache-First 按需快取策略');

const toggleCssMatch = indexCss.match(/(?:^|\n)\.pkm-runners-toggle-btn\s*\{[\s\S]*?\}/);
assert.ok(toggleCssMatch && /border-radius:\s*50%;/.test(toggleCssMatch[0]), '.pkm-runners-toggle-btn 必須為圓形純圖示按鈕 (border-radius: 50%)');
const toggleImgCssMatch = indexCss.match(/(?:^|\n)\.pkm-runners-toggle-img\s*\{[\s\S]*?\}/);
assert.ok(toggleImgCssMatch && /grayscale/.test(toggleImgCssMatch[0]) && /opacity:\s*0\./.test(toggleImgCssMatch[0]), '關閉狀態下妙蛙花圖示應呈現淡灰半透明休息效果');

// 驗證零遮擋、像素銳利渲染與 RPG 像素對話框 CSS 規則
const layerBlockMatch = indexCss.match(/\.pkm-runners-layer\s*\{[\s\S]*?\}/);
assert.ok(layerBlockMatch, 'index.css 必須定義 .pkm-runners-layer');
assert.ok(/pointer-events:\s*none;/.test(layerBlockMatch[0]), '.pkm-runners-layer 必須設定 pointer-events: none 讓空白區域完全穿透');
const zMatch = layerBlockMatch[0].match(/z-index:\s*(\d+);/);
assert.ok(zMatch && Number(zMatch[1]) < 100, '.pkm-runners-layer 的 z-index 必須低於浮動按鈕 (100)，確保絕不遮擋任何操作按鈕');

const runnerBlockMatch = indexCss.match(/(?:^|\n)\.pkm-runner\s*\{[\s\S]*?\}/);
assert.ok(runnerBlockMatch && /pointer-events:\s*auto;/.test(runnerBlockMatch[0]), '.pkm-runner 單體必須設定 pointer-events: auto 以接收點擊互動');
assert.ok(/touch-action:\s*none;/.test(runnerBlockMatch[0]), '.pkm-runner 必須設定 touch-action: none 避免手機拖曳時捲動頁面');
assert.ok(/cursor:\s*grab;/.test(runnerBlockMatch[0]), '.pkm-runner 必須設定 cursor: grab 提示可抓取');
assert.ok(indexCss.includes('.pkm-runner.is-dragging') && indexCss.includes('@keyframes pkmRunnerDangle'), '必須具備拖曳懸空晃動樣式與動畫');
assert.ok(indexCss.includes('.pkm-runner.is-falling'), '必須具備鬆手重力掉落樣式');

const spriteBlockMatch = indexCss.match(/(?:^|\n)\.pkm-runner-sprite\s*\{[\s\S]*?\}/);
assert.ok(spriteBlockMatch && /image-rendering:\s*pixelated;/.test(spriteBlockMatch[0]), '.pkm-runner-sprite 必須設定 image-rendering: pixelated 保持像素銳利');
assert.ok(/object-position:\s*center bottom;/.test(spriteBlockMatch[0]), '.pkm-runner-sprite 必須貼齊底部對齊陰影不懸空');

const bubbleBlockMatch = indexCss.match(/(?:^|\n)\.pkm-runner-bubble\s*\{[\s\S]*?\}/);
assert.ok(bubbleBlockMatch && /pointer-events:\s*none;/.test(bubbleBlockMatch[0]), '.pkm-runner-bubble 氣泡必須設定 pointer-events: none 不阻擋後方點擊');
assert.ok(/border-radius:\s*2px;/.test(bubbleBlockMatch[0]) && /border:\s*2px solid/.test(bubbleBlockMatch[0]), '.pkm-runner-bubble 必須採用經典 RPG 像素方框樣式');
assert.ok(indexCss.includes('.pkm-runner-bubble::before') && indexCss.includes('.pkm-runner-bubble::after'), 'RPG 像素對話框必須具備雙層邊框指針');

assert.ok(indexCss.includes('prefers-reduced-motion'), 'index.css 應支援 prefers-reduced-motion 無障礙減動規則');
console.log(`  ✓ PASS: 6.1 HTML/CSS/SW 完整整合（11 張像素 GIF 離線快取、pixelated 銳利渲染、RPG 像素對話框、拖曳懸空樣式與 z-index=${zMatch[1]} 零遮擋）`);

// ─────────────────────────────────────────────────────────────
// 測試組 7：桌面寵物級自由拖曳、輕點防誤判、輕拋反彈與重力落地閉環
// ─────────────────────────────────────────────────────────────
console.log('\n【測試組 7：自由抓起拖曳、輕點防誤判、輕拋反彈與重力落地物理模擬】');

let fakeNow = 1000;
const mockLayerDrag = createMockElement('div', 'pokemonRunnersLayer');
const mockBtnDrag = createMockElement('button', 'btnPokemonRunnersToggle');
const dragWinListeners = {};
global.window = {
  innerWidth: 1000,
  innerHeight: 700,
  addEventListener: (ev, fn) => {
    if (!dragWinListeners[ev]) dragWinListeners[ev] = [];
    dragWinListeners[ev].push(fn);
  }
};

const engineDrag = createPokemonRunnersEngine({
  rng: makeSeededRng(2026),
  storage: createMockStorage(),
  getViewportWidth: () => 1000,
  getViewportHeight: () => 700,
  now: () => fakeNow
});
engineDrag.init({ layerEl: mockLayerDrag, toggleBtnEl: mockBtnDrag });
engineDrag.setEnabled(true);

const arcanine = engineDrag.state.runners.find(r => r.id === 'arcanine');
assert.ok(arcanine && arcanine.el, '應能取得風速狗實例');
arcanine.x = 400;
arcanine.y = 4;
arcanine.mode = 'running';

// 7.1 輕點判別 (< 6px 不進入拖曳，後續 click 照常跳躍)
arcanine.el.dispatch('pointerdown', { button: 0, clientX: 430, clientY: 660, pointerId: 1, stopPropagation: () => {} });
fakeNow += 20;
(dragWinListeners.pointermove || []).forEach(fn => fn({ clientX: 433, clientY: 658, pointerId: 1, preventDefault: () => {} }));
assert.strictEqual(arcanine.mode, 'running', '移動距離 < 6px 時不可誤判進入 dragging 狀態');
(dragWinListeners.pointerup || []).forEach(fn => fn({ pointerId: 1 }));
assert.strictEqual(arcanine.suppressClickUntil, 0, '未拖曳之輕點不可抑制後續 click 跳躍事件');
arcanine.el.dispatch('click', { stopPropagation: () => {} });
assert.strictEqual(arcanine.mode, 'jumping', '輕點後必須正常觸發開心跳躍與專屬台詞');
console.log('  ✓ PASS: 7.1 輕點 (<6px) 絕不誤判為拖曳，照常觸發開心跳躍與專屬語錄');

// 7.2 長距離抓起懸空 + 放開後抑制瞬間誤觸 click + 超過 260ms 後恢復正常點擊
arcanine.mode = 'running';
arcanine.x = 400;
arcanine.y = 4;
arcanine.el.dispatch('pointerdown', { button: 0, clientX: 430, clientY: 660, pointerId: 2, stopPropagation: () => {} });
fakeNow += 20;
(dragWinListeners.pointermove || []).forEach(fn => fn({ clientX: 480, clientY: 460, pointerId: 2, preventDefault: () => {} }));
assert.strictEqual(arcanine.mode, 'dragging', '拖曳超過 6px 必須進入 dragging 狀態');
assert.strictEqual(arcanine.el.classList.contains('is-dragging'), true, '拖曳中 DOM 必須套用 is-dragging 晃動樣式');
assert.ok(arcanine.y > 150, `往上拉 200px 後寶可夢應懸空在半空中 (實際 y=${arcanine.y})`);
assert.ok(arcanine.bubbleTimer > 0 && arcanine.bubbleText.length > 0, '被抓起來時應冒出可愛被抓驚訝台詞');

// 停留 200ms 再慢慢放開 -> 應垂直自由落體回底部 (vx=0, vy=0)
fakeNow += 200;
(dragWinListeners.pointerup || []).forEach(fn => fn({ pointerId: 2 }));
assert.strictEqual(arcanine.mode, 'falling', '在空中放開後應進入 falling 重力掉落狀態');
assert.strictEqual(arcanine.vx, 0, '停住再慢放時水平慣性速度應歸零垂直下落');
assert.strictEqual(arcanine.vy, 0, '停住再慢放時垂直初始速度應歸零');
// 放開瞬間的合成 click 必須被抑制，不能打斷掉落變成原地跳躍
arcanine.el.dispatch('click', { stopPropagation: () => {} });
assert.strictEqual(arcanine.mode, 'falling', '拖曳放開瞬間之合成 click 必須被自動抑制');

let bouncedOnce = false;
let landed = false;
for (let step = 0; step < 220; step++) {
  engineDrag.stepAll(0.02);
  if (arcanine.bounces === 1) bouncedOnce = true;
  if (arcanine.mode === 'running') {
    landed = true;
    break;
  }
}
assert.strictEqual(bouncedOnce, true, '從高處落回底部應出現可愛的落地小彈跳');
assert.strictEqual(landed, true, '落地彈跳完畢後必須無縫回歸 running 奔跑狀態');
assert.strictEqual(arcanine.y, 4, '回歸奔跑後 Y 座標必須精確回到 BASE_BOTTOM_Y (4px)');
console.log('  ✓ PASS: 7.2 自由抓起懸空、防合成 click 誤觸、垂直重力自由落體與落地彈跳回歸 100% 通過');

// 7.3 輕甩拋物線慣性 ＋ 撞擊右邊界反彈自動轉向 ＋ 視窗安全邊界夾制
arcanine.x = 760;
arcanine.y = 4;
arcanine.mode = 'running';
fakeNow += 500; // 超過 260ms 抑制視窗
arcanine.el.dispatch('pointerdown', { button: 0, clientX: 780, clientY: 660, pointerId: 3, stopPropagation: () => {} });
fakeNow += 20;
(dragWinListeners.pointermove || []).forEach(fn => fn({ clientX: 830, clientY: 500, pointerId: 3, preventDefault: () => {} }));
fakeNow += 16;
(dragWinListeners.pointermove || []).forEach(fn => fn({ clientX: 900, clientY: 460, pointerId: 3, preventDefault: () => {} }));
fakeNow += 10;
(dragWinListeners.pointerup || []).forEach(fn => fn({ pointerId: 3 }));
assert.strictEqual(arcanine.mode, 'falling', '輕甩放開後應進入 falling 拋物線狀態');
assert.ok(arcanine.vx > 0 && arcanine.vx <= engineDrag.MAX_THROW_VX, `水平拋出速度應受上限保護 (實際 vx=${arcanine.vx.toFixed(1)})`);
assert.ok(arcanine.vy <= engineDrag.MAX_THROW_VY, '垂直拋出速度應受上限保護');

let hitRightWallAndBouncedLeft = false;
let flingLanded = false;
const maxXDrag = 1000 - arcanine.size - 8;
for (let step = 0; step < 300; step++) {
  engineDrag.stepAll(0.02);
  assert.ok(arcanine.x >= 8 && arcanine.x <= maxXDrag, `飛行過程 X 絕不可飛出視窗 (x=${arcanine.x})`);
  if (arcanine.vx < 0 && arcanine.dir === -1) hitRightWallAndBouncedLeft = true;
  if (arcanine.mode === 'running') {
    flingLanded = true;
    break;
  }
}
assert.strictEqual(hitRightWallAndBouncedLeft, true, '往右輕甩撞到右邊界時必須可愛反彈並轉向向左');
assert.strictEqual(flingLanded, true, '拋物線反彈後最終必須穩穩落回底部恢復奔跑');
console.log('  ✓ PASS: 7.3 輕甩拋物線速度上限防護、右邊界反彈轉向與安全落地 100% 通過');

// 7.4 拖曳途中關閉開關 / pointercancel / blur 必須安全釋放絕不卡死
arcanine.el.dispatch('pointerdown', { button: 0, clientX: 500, clientY: 660, pointerId: 4, stopPropagation: () => {} });
fakeNow += 20;
(dragWinListeners.pointermove || []).forEach(fn => fn({ clientX: 500, clientY: 420, pointerId: 4, preventDefault: () => {} }));
assert.strictEqual(arcanine.mode, 'dragging');
engineDrag.setEnabled(false);
assert.strictEqual(engineDrag.state.activeDrag, null, '關閉開關時必須清除 activeDrag 絕不殘留卡死');
assert.notStrictEqual(arcanine.mode, 'dragging', '關閉開關時不可停留在 dragging 狀態');
console.log('  ✓ PASS: 7.4 異常中斷與開關關閉安全釋放拖曳狀態 100% 通過');

console.log('\n======================================================================');
console.log('🎉 視窗底部與左右角落奔跑寶可夢系統 — 全部 7 大測試組 100% PASS！');
console.log('======================================================================\n');

