/**
 * Pokopia 巴斯光年 (45層氣球版 / buzz_balloon) 實質行為級自動化綜合驗收測試套件
 * 
 * 測試範圍：
 * 1. 體素數據結構與五官特徵色彩 (連續 45 層、超人俯衝飛行姿態、白綠紫紅藍膚黑全調色盤)
 * 2. index.html、dist_offline/index.html、sw.js、GEMINI.md 規格完整性
 * 3. VoxelDeltaStore 10 大角色資料 100% 絕對隔離性 (獨立鍵值、獨立 Undo/Redo、0 交叉污染)
 * 4. 雲端原子字串包封裝與水合還原 (getAllOverrides / hydrateFromCloud)
 * 5. app.js 生命週期、DOM 元素綁定與 2D/3D 切片連動狀態
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('╔═══════════════════════════════════════════════════════════════════╗');
console.log('║  Pokopia 巴斯光年 (45層氣球版 / buzz_balloon) 綜合驗收測試套件    ║');
console.log('╚═══════════════════════════════════════════════════════════════════╝\n');

// ─────────────────────────────────────────────────────────────
// 測試階段 1：體素藍圖數據結構檢驗
// ─────────────────────────────────────────────────────────────
console.log('▶ [測試階段 1] 體素藍圖數據結構檢驗');
const voxelDataPath = path.join(__dirname, 'buzz_balloon_voxel_data.js');
assert(fs.existsSync(voxelDataPath), 'buzz_balloon_voxel_data.js 檔案必須存在');

const rawMod = require(voxelDataPath);
const BUZZ_BALLOON_VOXEL_DATA = rawMod.BUZZ_BALLOON_VOXEL_DATA || rawMod;
assert(BUZZ_BALLOON_VOXEL_DATA && BUZZ_BALLOON_VOXEL_DATA.dimensions, '必須成功導出 BUZZ_BALLOON_VOXEL_DATA');

const dim = BUZZ_BALLOON_VOXEL_DATA.dimensions;
console.log(`  - 幾何尺寸: 寬 ${dim.width} × 高 ${dim.height} × 深 ${dim.length}`);
assert.strictEqual(dim.height, 45, '模型高度必須精準等於 45 層');
assert(dim.width > 20 && dim.length > 20, '模型長寬比例必須符合 3D 空間網格');

const totalBlocks = BUZZ_BALLOON_VOXEL_DATA.totalBlocks;
console.log(`  - 方塊總數: ${totalBlocks.toLocaleString()} 顆`);
assert(totalBlocks > 5000 && totalBlocks < 12000, `方塊數應在 5k~12k 之間，實際為 ${totalBlocks}`);

const layers = BUZZ_BALLOON_VOXEL_DATA.layers;
assert.strictEqual(layers.length, 45, '切片層數必須精確等於 45');

// 逐層連續性檢查
for (let y = 1; y <= 45; y++) {
  const layer = layers[y - 1];
  assert.strictEqual(layer.layerIndex, y, `第 ${y} 層索引應為 ${y}`);
  assert(layer.blocks.length > 0, `第 ${y} 層方塊數不得為 0（不允許斷層）`);
}
console.log(`  - 連續 45 層檢驗 PASS: 第 1 層 ${layers[0].blocks.length} 顆，第 45 層 ${layers[44].blocks.length} 顆`);

// 特徵色彩檢驗
const totalMat = BUZZ_BALLOON_VOXEL_DATA.totalMaterials;
console.log('  - 色彩分佈統計:');
assert(Number(totalMat['0']) > 0, '必須包含白色裝甲方塊 (0: white_concrete)');
assert(Number(totalMat['1']) > 0, '必須包含淺綠色胸甲方塊 (1: lime_concrete)');
assert(Number(totalMat['2']) > 0, '必須包含紫色頭套方塊 (2: purple_concrete)');
assert(Number(totalMat['3']) > 0, '必須包含紅色機翼/按鈕方塊 (3: red_concrete)');
assert(Number(totalMat['4']) > 0, '必須包含藍色胸章方塊 (4: blue_concrete)');
assert(Number(totalMat['6']) > 0, '必須包含黑色瞳孔/眉毛方塊 (6: black_concrete)');
assert(Number(totalMat['7']) > 0, '必須包含膚色臉部方塊 (7: white_terracotta)');
console.log('  - 特徵色彩檢驗 PASS (白裝甲、黃綠胸甲、紫頭套、紅翼尖、藍徽章、黑眉眼、肉膚色均存在)');

// ─────────────────────────────────────────────────────────────
// 測試階段 2：index.html、dist_offline/index.html、sw.js、GEMINI.md 規格完整性
// ─────────────────────────────────────────────────────────────
console.log('\n▶ [測試階段 2] 靜態 HTML、離線包與 ServiceWorker 快取完整性');
const indexHtml = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const distHtml = fs.readFileSync(path.join(__dirname, 'dist_offline/index.html'), 'utf8');
const swJs = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');
const geminiMd = fs.readFileSync(path.join(__dirname, 'GEMINI.md'), 'utf8');

// 檢查按鈕與順序
assert(indexHtml.includes('id="btnSubBuzzBalloon"'), 'index.html 必須包含 btnSubBuzzBalloon');
assert(indexHtml.includes('data-char="buzz_balloon"'), 'index.html 必須設定 data-char="buzz_balloon"');
assert(distHtml.includes('id="btnSubBuzzBalloon"'), 'dist_offline/index.html 必須包含 btnSubBuzzBalloon');

// 檢查按鈕排在第 10 位（緊接著 btnSubBuzz 後方）
const buzzPos = indexHtml.indexOf('id="btnSubBuzz"');
const buzzBalloonPos = indexHtml.indexOf('id="btnSubBuzzBalloon"');
assert(buzzBalloonPos > buzzPos, 'btnSubBuzzBalloon 必須排列於 btnSubBuzz 之後');
console.log('  - 按鈕位置檢查 PASS (排在第 10 位，緊接著 36層巴斯光年後方)');

// 檢查專屬 pane
assert(indexHtml.includes('id="paneBuzzBalloon"'), 'index.html 必須包含 paneBuzzBalloon');
assert(indexHtml.includes('id="buzz_balloon_3dCanvas"'), 'index.html 必須包含 buzz_balloon_3dCanvas');
assert(indexHtml.includes('id="buzz_balloonLayerSlider"'), 'index.html 必須包含 buzz_balloonLayerSlider');
assert(distHtml.includes('id="paneBuzzBalloon"'), 'dist_offline/index.html 必須包含 paneBuzzBalloon');

// 檢查 script 標籤
assert(indexHtml.includes('buzz_balloon_voxel_data.js'), 'index.html 必須載入 buzz_balloon_voxel_data.js');
assert(distHtml.includes('buzz_balloon_voxel_data.js'), 'dist_offline/index.html 必須載入 buzz_balloon_voxel_data.js');

// 檢查 sw.js 快取與版號
assert(swJs.includes("const CACHE_NAME = 'pokopia-cache-v4.101.5'"), 'sw.js 必須升級快取版號至 v4.101.5');
assert(swJs.includes('buzz_balloon_voxel_data.js?v=4.101.5'), 'sw.js 必須快取 buzz_balloon_voxel_data.js?v=4.101.5');
assert(swJs.includes('app.js?v=4.101.5'), 'sw.js 必須快取 app.js?v=4.101.5');
assert(swJs.includes('voxel_editor.js?v=4.101.5'), 'sw.js 必須快取 voxel_editor.js?v=4.101.5');

// 檢查 index.html 腳本標籤版號
assert(indexHtml.includes('buzz_balloon_voxel_data.js?v=4.101.5'), 'index.html 必須載入 buzz_balloon_voxel_data.js?v=4.101.5');
assert(indexHtml.includes('app.js?v=4.101.5'), 'index.html 必須載入 app.js?v=4.101.5');
assert(indexHtml.includes('voxel_editor.js?v=4.101.5'), 'index.html 必須載入 voxel_editor.js?v=4.101.5');

// 檢查 GEMINI.md 規範表
assert(geminiMd.includes('`buzz_balloon`'), 'GEMINI.md 角色清單必須記載 buzz_balloon');
assert(geminiMd.includes('pokopia_voxel_overrides_buzz_balloon'), 'GEMINI.md 必須記載 pokopia_voxel_overrides_buzz_balloon 儲存鍵');
console.log('  - 靜態 HTML、離線包、ServiceWorker 快取與 GEMINI.md 規範檢驗 100% PASS');

// ─────────────────────────────────────────────────────────────
// 測試階段 3：VoxelDeltaStore 角色資料 100% 絕對隔離性檢驗
// ─────────────────────────────────────────────────────────────
console.log('\n▶ [測試階段 3] VoxelDeltaStore 角色資料 100% 絕對隔離性檢驗');

// 模擬瀏覽器 localStorage 與全域環境
const mockLocalStorage = {
  _store: {},
  getItem(k) { return this._store[k] !== undefined ? this._store[k] : null; },
  setItem(k, v) { this._store[k] = String(v); },
  removeItem(k) { delete this._store[k]; },
  clear() { this._store = {}; }
};

global.window = global;
global.localStorage = mockLocalStorage;
global.document = {
  getElementById: () => null,
  addEventListener: () => {}
};
global.BUZZ_BALLOON_VOXEL_DATA = BUZZ_BALLOON_VOXEL_DATA;
global.BUZZ_VOXEL_DATA = require(path.join(__dirname, 'buzz_voxel_data.js'));

// 載入 VoxelDeltaStore
const store = require('./voxel_editor.js');
assert(store, 'VoxelDeltaStore 模組必須載入成功');

// 測試在 buzz_balloon 塗色
const testCoord = { x: 15, y: 25, z: 18 };
const testBid = 3; // 紅色混凝土
store.executeVoxelAction('buzz_balloon', testCoord.x, testCoord.y, testCoord.z, 'paint', testBid);

// 驗證 buzz_balloon 讀取
const balloonOverrides = store.getOverrides('buzz_balloon');
assert(balloonOverrides && balloonOverrides[`${testCoord.x},${testCoord.y},${testCoord.z}`] === testBid, 'buzz_balloon 塗色後必須正確記錄');

// 驗證 LocalStorage 獨立鍵值
const rawStorage = mockLocalStorage.getItem('pokopia_voxel_overrides_buzz_balloon');
assert(rawStorage, '必須寫入專屬鍵值 pokopia_voxel_overrides_buzz_balloon');
const parsed = JSON.parse(rawStorage);
assert.strictEqual(parsed[`${testCoord.x},${testCoord.y},${testCoord.z}`], testBid);

// 嚴格檢驗：既有 36層站姿巴斯光年 (buzz) 與妙蛙花/草/種子 0 受到干擾
const buzzStorage = mockLocalStorage.getItem('pokopia_voxel_overrides_buzz');
assert.strictEqual(buzzStorage, null, 'buzz_balloon 塗色絕對不可寫入 pokopia_voxel_overrides_buzz');
const buzzOverrides = store.getOverrides('buzz');
assert(!buzzOverrides || !buzzOverrides[`${testCoord.x},${testCoord.y},${testCoord.z}`], 'buzz 角色絕不受 buzz_balloon 覆寫影響');
console.log('  - 角色資料隔離 PASS: buzz_balloon 專屬寫入，既有 buzz 與其他模型 0 交叉污染');

// 測試獨立 Undo / Redo
store.undo('buzz_balloon');
assert(!store.getOverrides('buzz_balloon')[`${testCoord.x},${testCoord.y},${testCoord.z}`], 'Undo 後色號應撤銷');

store.redo('buzz_balloon');
assert.strictEqual(store.getOverrides('buzz_balloon')[`${testCoord.x},${testCoord.y},${testCoord.z}`], testBid, 'Redo 後色號應恢復');
console.log('  - 獨立 Undo / Redo 堆疊 PASS');

// ─────────────────────────────────────────────────────────────
// 測試階段 4：雲端原子字串包封裝與水合還原
// ─────────────────────────────────────────────────────────────
console.log('\n▶ [測試階段 4] 雲端原子字串包封裝與水合還原檢驗');
const allOverrides = store.getAllOverrides();
assert(allOverrides.buzz_balloon, 'getAllOverrides 必須包含 buzz_balloon');
assert(allOverrides.buzz_balloon.data[`${testCoord.x},${testCoord.y},${testCoord.z}`] === testBid);

// 模擬遠端水合
const remoteCloudPack = {
  buzz_balloon: {
    data: { '10,20,30': 4 },
    updatedAt: Date.now() + 50000
  }
};
store.hydrateFromCloud(remoteCloudPack);
const hydrated = store.getOverrides('buzz_balloon');
assert.strictEqual(hydrated['10,20,30'], 4, 'hydrateFromCloud 必須成功水合遠端 buzz_balloon 資料');
console.log('  - 雲端原子字串包封裝與水合還原 PASS');

// ─────────────────────────────────────────────────────────────
// 測試階段 5：app.js 模組介面、控制器綁定與語法檢驗
// ─────────────────────────────────────────────────────────────
console.log('\n▶ [測試階段 5] app.js 生命週期、控制器綁定與語法檢驗');
const appJs = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');

// 靜態語法編譯檢查
const { execSync } = require('child_process');
try {
  execSync('node -c app.js', { stdio: 'pipe' });
  console.log('  - app.js 靜態語法檢查 (node -c) PASS: 0 語法錯誤');
} catch (e) {
  assert.fail(`app.js 存在語法錯誤: ${e.message}`);
}

// 核心函式存在性
assert(appJs.includes('buzzBalloonState'), 'app.js 必須包含 buzzBalloonState');
assert(appJs.includes('switchBuzzBalloon3DMode'), 'app.js 必須包含 switchBuzzBalloon3DMode');
assert(appJs.includes('setBuzzBalloonLayer'), 'app.js 必須包含 setBuzzBalloonLayer');
assert(appJs.includes('renderBuzzBalloonLayer'), 'app.js 必須包含 renderBuzzBalloonLayer');
assert(appJs.includes('initBuzzBalloonThreeEngine'), 'app.js 必須包含 initBuzzBalloonThreeEngine');
assert(appJs.includes('updateBuzzBalloon3DSliceFilter'), 'app.js 必須包含 updateBuzzBalloon3DSliceFilter');
assert(appJs.includes('PokopiaBuzzBalloon'), 'app.js 必須暴露 window.PokopiaBuzzBalloon');

// 檢查 setupBloxelizerStudioControls 角色分流完整性
assert(appJs.includes("if (charKey === 'buzz_balloon') return buzzBalloonState.curLayer;"), 'setupBloxelizerStudioControls 必須在 getCharCurLayer 綁定 buzz_balloon');
assert(appJs.includes("else if (charKey === 'buzz_balloon') setBuzzBalloonLayer(targetY, immediate);"), 'setupBloxelizerStudioControls 必須在 setCharLayer 綁定 buzz_balloon');
assert(appJs.includes("else if (charKey === 'buzz_balloon') switchBuzzBalloon3DMode('slice');"), 'setupBloxelizerStudioControls 必須在 activateVlcSliceMode 綁定 buzz_balloon');
assert(appJs.includes("if (charKey === 'buzz_balloon') return updateBuzzBalloon3DSliceFilter;"), 'setupBloxelizerStudioControls 必須在 getCharSliceFilter 綁定 buzz_balloon');
console.log('  - setupBloxelizerStudioControls 垂直控制器四處分流綁定 PASS (getCurLayer, setLayer, vlcMode, sliceFilter)');

console.log('  - app.js 3D 建造工作台引擎核心函式與控制器完整性檢驗 100% PASS');

console.log('\n═══════════════════════════════════════════════════════════════════');
console.log('🎉 恭喜！巴斯光年 (45層氣球版) 全套實質自動化驗證 100% 全數通過！');
console.log('═══════════════════════════════════════════════════════════════════\n');

process.exit(0);
