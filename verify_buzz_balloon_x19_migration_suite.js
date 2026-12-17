/**
 * verify_buzz_balloon_x19_migration_suite.js
 * Pokopia 行為級自動化測試套件 (v4.101.18)：
 * 驗證巴斯光年 (60層氣球版) 展寬至 89 格後之「一次性 X + 19 座標平移遷移」：
 * 1. 舊 51 寬本地存檔 (含改色、新增方塊、刪除方塊 -1) 載入時精準平移 X + 19 並套用於 3D/2D 有效資料
 * 2. 二次／三次重整冪等防護 (pokopia_voxel_schema_buzz_balloon = '60x89_v1')，絕不重複平移成 +38
 * 3. 舊版雲端快照 (無 schemaVer) 水合時自動一次性平移，且與已遷移本地相同時 0 通知死循環
 * 4. 新版雲端快照 (具 schemaVer: '60x89_v1') 水合時原位套用，絕不重複平移
 * 5. firebase.js 原子字串包 schemaVer 讀寫與既有角色 0 污染
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('================================================================');
console.log('  Pokopia 巴斯氣球版 60 層「一次性 X+19 遷移」行為級自動化驗收套件');
console.log('================================================================\n');

const buzzData = require('./buzz_balloon_voxel_data.js');
global.BUZZ_BALLOON_VOXEL_DATA = buzzData;

// 從新版 89 格底稿找真實存在的實體方塊 (以第 45 層臉部區域為例，layerIndex=45 -> y=44)
const layer45 = buzzData.layers[44];
const realBlk1 = layer45.blocks.find(([x, z]) => x >= 40 && x <= 48 && z >= 70);
const realBlk2 = layer45.blocks.find(([x, z]) => x >= 40 && x <= 48 && z >= 70 && (x !== realBlk1[0] || z !== realBlk1[1]));
assert.ok(realBlk1 && realBlk2, '必須能在 89 格底稿第 45 層找到真實實體方塊');

// 模擬使用者在舊 51 寬版所記錄的三種編輯 (座標 X 比新版少 19)
const oldPaintCoord = `${realBlk1[0] - 19},44,${realBlk1[1]}`;
const newPaintCoord = `${realBlk1[0]},44,${realBlk1[1]}`;
const targetNewColorBid = (realBlk1[2] === 11) ? 5 : 11; // 改色成不同顏色

const oldDeleteCoord = `${realBlk2[0] - 19},44,${realBlk2[1]}`;
const newDeleteCoord = `${realBlk2[0]},44,${realBlk2[1]}`;

// 找一顆確定不在 89 格底稿內的空位模擬「新增方塊」
const oldAddCoord = `${44 - 19},44,76`; // (25, 44, 76) -> 平移後 (44, 44, 76)
const newAddCoord = `44,44,76`;
const addColorBid = 12;

const old51Overrides = {
  [oldPaintCoord]: targetNewColorBid, // 改色
  [oldDeleteCoord]: -1,               // 刪除
  [oldAddCoord]: addColorBid          // 新增
};

function reloadStore(mockStorageObj) {
  global.localStorage = {
    getItem: (k) => (mockStorageObj[k] !== undefined ? mockStorageObj[k] : null),
    setItem: (k, v) => { mockStorageObj[k] = String(v); },
    removeItem: (k) => { delete mockStorageObj[k]; }
  };
  delete require.cache[require.resolve('./voxel_editor.js')];
  return require('./voxel_editor.js');
}

// -------------------------------------------------------------
// 【測試組 1: 本地舊 51 寬覆寫 (改色/新增/刪除) 一次性 X + 19 遷移】
// -------------------------------------------------------------
console.log('【測試組 1: 本地舊 51 寬覆寫 (改色＋新增＋刪除) 一次性 X + 19 遷移】');
const store1 = {
  pokopia_voxel_overrides_buzz_balloon: JSON.stringify(old51Overrides)
  // 刻意不設 pokopia_voxel_schema_buzz_balloon，模擬舊版瀏覽器快取
};

const VoxelDeltaStore1 = reloadStore(store1);
const migratedOv = VoxelDeltaStore1.getOverrides('buzz_balloon');

// 1.1 驗證三個座標皆精準平移 +19，舊座標已徹底清除
assert.strictEqual(migratedOv[oldPaintCoord], undefined, '舊改色座標不應殘留');
assert.strictEqual(migratedOv[newPaintCoord], targetNewColorBid, '改色方塊必須精準平移至 X + 19 並保留色號');
assert.strictEqual(migratedOv[newDeleteCoord], -1, '刪除方塊 (-1) 必須精準平移至 X + 19');
assert.strictEqual(migratedOv[newAddCoord], addColorBid, '新增方塊必須精準平移至 X + 19 並保留色號');
assert.strictEqual(store1['pokopia_voxel_schema_buzz_balloon'], '60x89_v1', '遷移後必須寫入本地版本戳 60x89_v1');
console.log(`  ✓ PASS: 1.1 改色(${oldPaintCoord} -> ${newPaintCoord})、刪除、新增全部精準平移 +19 並寫入 schemaVer`);

// 1.2 驗證改色精準作用於既有實體方塊 (不重複新增浮空方塊) 與 2D 有效資料一致
assert.notStrictEqual(VoxelDeltaStore1.getOriginalBid('buzz_balloon', realBlk1[0], 44, realBlk1[1]), -1, '改色新座標必須對應到 89 格底稿既有實體方塊');
assert.strictEqual(VoxelDeltaStore1.getEffectiveBid('buzz_balloon', realBlk1[0], 44, realBlk1[1]), targetNewColorBid, '有效色號必須更新為使用者改色值');
assert.strictEqual(VoxelDeltaStore1.getEffectiveBid('buzz_balloon', realBlk2[0], 44, realBlk2[1]), -1, '刪除位置有效值必須為 -1');
assert.strictEqual(VoxelDeltaStore1.getEffectiveBid('buzz_balloon', 44, 44, 76), addColorBid, '新增方塊位置有效值必須正確');

const effData = VoxelDeltaStore1.getEffectiveVoxelData('buzz_balloon');
// 原本 totalBlocks，改色不增減總數，刪除 -1 顆，新增 +1 顆 (若原本該空位確實是空的)
const wasAddEmpty = (VoxelDeltaStore1.getOriginalBid('buzz_balloon', 44, 44, 76) === -1);
const expectedTotal = buzzData.totalBlocks - 1 + (wasAddEmpty ? 1 : 0);
assert.strictEqual(effData.totalBlocks, expectedTotal, `有效總方塊數應為 ${expectedTotal}，實際為 ${effData.totalBlocks} (確認改色零重複浮空方塊)`);
console.log('  ✓ PASS: 1.2 改色精準覆蓋既有實體方塊 (0 浮空重複)，刪除與新增於 2D/3D 同步生效');

// -------------------------------------------------------------
// 【測試組 2: 重整第 2、3 次冪等防護 (絕不重複平移成 +38)】
// -------------------------------------------------------------
console.log('\n【測試組 2: 多次重新整理冪等防護 (絕不重複平移)】');
const VoxelDeltaStore2 = reloadStore(store1);
const reload2Ov = VoxelDeltaStore2.getOverrides('buzz_balloon');
assert.deepStrictEqual(reload2Ov, migratedOv, '第二次重整後座標必須與首次遷移結果完全一致，絕不重複 +19');

const VoxelDeltaStore3 = reloadStore(store1);
const reload3Ov = VoxelDeltaStore3.getOverrides('buzz_balloon');
assert.deepStrictEqual(reload3Ov, migratedOv, '第三次重整後座標必須維持原位');
console.log('  ✓ PASS: 2.1 連續重整 3 次座標紋絲不動，徹底杜絕重複平移');

// -------------------------------------------------------------
// 【測試組 3: 雲端水合 (舊版無 schemaVer vs 新版有 schemaVer)】
// -------------------------------------------------------------
console.log('\n【測試組 3: Google 雲端水合自動遷移與防重複平移驗證】');

// 3.1 同裝置已遷移本地 + 收到舊版無 schemaVer 雲端快照 -> Deep Diff 無差異，0 Toast、0 重複平移
let toastCount = 0;
global.showToast = () => { toastCount++; };
VoxelDeltaStore3.hydrateFromCloud({
  buzz_balloon: {
    data: old51Overrides, // 模擬雲端尚未升級的舊 51 寬資料 (無 schemaVer)
    updatedAt: Date.now() + 5000
  }
});
assert.strictEqual(toastCount, 0, '本地已遷移且內容與雲端舊資料遷移後完全一致時，不應重複水合或彈通知');
assert.deepStrictEqual(VoxelDeltaStore3.getOverrides('buzz_balloon'), migratedOv, '座標不可被重複平移');
console.log('  ✓ PASS: 3.1 已遷移本地收到相同舊版雲端快照：自動對齊、0 通知死循環、0 重複平移');

// 3.2 全新裝置 (本地空白) 收到舊版無 schemaVer 雲端快照 -> 自動平移 X + 19 並標記 schemaVer
const freshStore = {};
const VoxelDeltaStoreFresh = reloadStore(freshStore);
toastCount = 0;
VoxelDeltaStoreFresh.hydrateFromCloud({
  buzz_balloon: {
    data: old51Overrides,
    updatedAt: Date.now()
  }
});
assert.deepStrictEqual(VoxelDeltaStoreFresh.getOverrides('buzz_balloon'), migratedOv, '新裝置水合舊雲端快照必須自動執行一次 X + 19 平移');
assert.strictEqual(freshStore['pokopia_voxel_schema_buzz_balloon'], '60x89_v1', '新裝置水合後必須寫入本地版本戳');
console.log('  ✓ PASS: 3.2 新裝置登入水合舊版雲端快照：自動完成一次性 X + 19 平移');

// 3.3 收到已帶 schemaVer: '60x89_v1' 的新版雲端快照 -> 直接原位載入，絕不平移！
const newCloud89Overrides = {
  '87,50,55': 3, // 新長翅膀翼尖上的編輯
  [newPaintCoord]: 5
};
const freshStore2 = {};
const VoxelDeltaStoreNewCloud = reloadStore(freshStore2);
VoxelDeltaStoreNewCloud.hydrateFromCloud({
  buzz_balloon: {
    data: newCloud89Overrides,
    updatedAt: Date.now(),
    schemaVer: '60x89_v1'
  }
});
assert.deepStrictEqual(VoxelDeltaStoreNewCloud.getOverrides('buzz_balloon'), newCloud89Overrides, '具 schemaVer: 60x89_v1 的新版雲端資料必須原位套用，嚴禁再次平移');
console.log('  ✓ PASS: 3.3 新版雲端快照 (含 schemaVer: 60x89_v1) 原位水合，長翼尖編輯 0 偏移');

// -------------------------------------------------------------
// 【測試組 4: firebase.js 封裝規範與既有角色隔離】
// -------------------------------------------------------------
console.log('\n【測試組 4: firebase.js 原子封裝與其他角色零影響】');
const firebaseCode = fs.readFileSync(path.join(__dirname, 'firebase.js'), 'utf8');
assert.ok(firebaseCode.includes("packPayload.schemaVer = '60x89_v1'"), 'firebase.js saveVoxelOverrides 必須為 buzz_balloon 寫入 schemaVer');
assert.ok(firebaseCode.includes('if (pack.schemaVer)'), 'firebase.js normalizeCloudData 必須解包保留 schemaVer');

// 驗證其他角色 (如 buzz) 完全不觸發 X + 19 平移
const buzzStore = {
  pokopia_voxel_overrides_buzz: JSON.stringify({ '10,5,10': 3 })
};
const VoxelDeltaStoreOther = reloadStore(buzzStore);
assert.strictEqual(VoxelDeltaStoreOther.getOverrides('buzz')['10,5,10'], 3, '經典巴斯 (buzz) 座標絕不可被平移');
assert.strictEqual(VoxelDeltaStoreOther.getOverrides('buzz')['29,5,10'], undefined, '其他角色絕不可誤觸發 X + 19');
console.log('  ✓ PASS: 4.1 firebase.js schemaVer 封裝完整，其餘角色 0 影響');

console.log('\n================================================================');
console.log('  🎉 巴斯氣球版「一次性 X + 19 遷移」全套行為級驗證 100% PASS！');
console.log('================================================================\n');

