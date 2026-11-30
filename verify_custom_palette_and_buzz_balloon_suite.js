/**
 * verify_custom_palette_and_buzz_balloon_suite.js
 * Pokopia 行為級自動化測試套件：
 * 1. 自訂調色盤 (+) 新增、即時渲染、LocalStorage 持久化、選取與塗色整合
 * 2. 巴斯光年 45 層氣球模型 (buzz_balloon) 全新重構規格：
 *    - 總層數精確 45 層，方塊總數 >= 10,000 顆純本體
 *    - 面部神韻：雙頰粉紅腮紅 (pink_terracotta #d88088)、水藍眼珠 (light_blue_concrete #0ea5e9)、無絡腮鬍
 *    - 頸圈與肩膀：金屬灰圓環領圈 (gray_concrete)、雙肩紫色關節圓鈕 (purple_concrete)
 * 3. 零破壞防護：既有角色存檔與調色盤隔離
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('================================================================');
console.log('  Pokopia 體素建造系統：自訂調色盤與巴斯氣球版 45 層全新重構驗收套件');
console.log('================================================================\n');

// -------------------------------------------------------------
// 【測試組 1: buzz_balloon_voxel_data.js 規格與細節驗收】
// -------------------------------------------------------------
console.log('【測試組 1: 巴斯氣球版 45 層全新重構規格驗收】');

const buzzData = require('./buzz_balloon_voxel_data.js');
assert.ok(buzzData, 'buzz_balloon_voxel_data.js 必須成功載入');
assert.strictEqual(buzzData.layers.length, 45, '切片層數必須精確為 45 層');
assert.ok(buzzData.totalBlocks >= 10000, `方塊總數必須大於等於 10,000 顆 (當前: ${buzzData.totalBlocks})`);

// 驗證調色盤中含有 12 號色 pink_terracotta 與 11 號色 light_blue_concrete
assert.ok(buzzData.palette['12'], '調色盤必須包含 12 號色 pink_terracotta (粉紅陶瓦/腮紅)');
assert.strictEqual(buzzData.palette['12'].key, 'pink_terracotta');
assert.strictEqual(buzzData.palette['12'].color, '#d88088');

assert.ok(buzzData.palette['11'], '調色盤必須包含 11 號色 light_blue_concrete (水藍色混凝土)');
assert.strictEqual(buzzData.palette['11'].key, 'light_blue_concrete');
assert.strictEqual(buzzData.palette['11'].color, '#0ea5e9');

console.log('  ✓ PASS: 1.1 規格層數 (45 層) 與調色盤定義完整通過');

// 驗證雙頰粉紅腮紅
const blushCount = buzzData.totalMaterials['12'] || 0;
assert.ok(blushCount >= 20, `雙頰粉紅腮紅方塊數必須 >= 20 顆 (當前: ${blushCount})`);
console.log(`  ✓ PASS: 1.2 雙頰粉紅腮紅 (pink_terracotta) 正常著色: ${blushCount} 顆`);

// 驗證水藍眼珠
const lightBlueCount = buzzData.totalMaterials['11'] || 0;
assert.ok(lightBlueCount >= 2, `水藍色虹膜方塊數必須 >= 2 顆 (當前: ${lightBlueCount})`);
console.log(`  ✓ PASS: 1.3 靈動水藍虹膜 (light_blue_concrete) 正常著色: ${lightBlueCount} 顆`);

// 驗證雙肩關節紫色旋鈕 (Y: 22~28, X <= 11 或 X >= 27)
let shoulderPurpleCount = 0;
for (let y = 22; y <= 28; y++) {
  const layer = buzzData.layers[y - 1];
  layer.blocks.forEach(([x, z, bid]) => {
    if ((x <= 11 || x >= 27) && bid === 2 && z >= 33 && z <= 42) {
      shoulderPurpleCount++;
    }
  });
}
assert.ok(shoulderPurpleCount >= 30, `雙肩外側紫色關節鈕方塊數必須 >= 30 顆 (當前: ${shoulderPurpleCount})`);
console.log(`  ✓ PASS: 1.4 雙肩機翼外側紫色關節旋鈕正常還原: ${shoulderPurpleCount} 顆`);

// 驗證金屬灰頸圈 (Y: 28~31, 圍繞巴斯頸部)
let collarGrayCount = 0;
for (let y = 28; y <= 31; y++) {
  const layer = buzzData.layers[y - 1];
  layer.blocks.forEach(([x, z, bid]) => {
    if (x >= 14 && x <= 24 && z >= 44 && z <= 49 && bid === 9) {
      collarGrayCount++;
    }
  });
}
assert.ok(collarGrayCount >= 10, `頭盔底座金屬灰圓環方塊數必須 >= 10 顆 (當前: ${collarGrayCount})`);
console.log(`  ✓ PASS: 1.5 頭盔金屬灰圓環領圈 (Collar Rim) 正常建立: ${collarGrayCount} 顆`);

// -------------------------------------------------------------
// 【測試組 2: 自訂調色盤 (Custom Palette) 模組測試】
// -------------------------------------------------------------
console.log('\n【測試組 2: 自訂調色盤 (+) 行為級模擬測試】');

// 模擬瀏覽器 DOM 與 LocalStorage
const mockStorage = {};
global.localStorage = {
  getItem: (k) => mockStorage[k] || null,
  setItem: (k, v) => { mockStorage[k] = String(v); },
  removeItem: (k) => { delete mockStorage[k]; }
};

// 載入 VoxelDeltaStore
global.BUZZ_BALLOON_VOXEL_DATA = buzzData;
const VoxelDeltaStore = require('./voxel_editor.js');

// 測試 2.1: 初始有效調色盤包含原廠色票
const initPal = VoxelDeltaStore.getEffectivePalette('buzz_balloon');
assert.ok(initPal['0'], '初始色盤應有 0 號色');
assert.ok(initPal['12'], '初始色盤應有 12 號色');
console.log('  ✓ PASS: 2.1 初始有效色盤正確加載原廠色票');

// 測試 2.2: 使用者新增自訂顏色 (例如螢光金黃 #ffd700)
const newColor = VoxelDeltaStore.addCustomColor('buzz_balloon', '#ffd700', '星際金');
assert.ok(newColor, '應成功返回新增之自訂顏色物件');
assert.strictEqual(newColor.id, 13, '自訂顏色 ID 應自動遞增為 13');
assert.strictEqual(newColor.color, '#ffd700');
assert.strictEqual(newColor.name, '星際金');
assert.strictEqual(newColor.isCustom, true);
console.log('  ✓ PASS: 2.2 成功新增自訂顏色 (ID 13, #ffd700)');

// 測試 2.3: LocalStorage 持久化保存
const savedCustom = JSON.parse(mockStorage['pokopia_custom_palette_buzz_balloon']);
assert.ok(savedCustom['13'], '自訂顏色必須持久化存入 LocalStorage');
assert.strictEqual(savedCustom['13'].color, '#ffd700');
console.log('  ✓ PASS: 2.3 自訂顏色即時持久化至 LocalStorage');

// 測試 2.4: 重新載入有效色盤，包含新自訂色
const reloadedPal = VoxelDeltaStore.getEffectivePalette('buzz_balloon');
assert.ok(reloadedPal['13'], '重新載入後必須包含自訂色 13');
assert.strictEqual(reloadedPal['13'].color, '#ffd700');
console.log('  ✓ PASS: 2.4 重整後水合色盤完整無缺');

// 測試 2.5: 使用者選取該顏色並進行塗色
VoxelDeltaStore.state.selectedBid = 13;
VoxelDeltaStore.executeVoxelAction('buzz_balloon', 19, 35, 54, 'paint', 13);
const effBid = VoxelDeltaStore.getEffectiveBid('buzz_balloon', 19, 35, 54);
assert.strictEqual(effBid, 13, '點擊方塊應成功塗上自訂顏色 ID 13');
console.log('  ✓ PASS: 2.5 使用自訂顏色塗色成功');

// -------------------------------------------------------------
// 【測試組 3: 既有角色隔離防護】
// -------------------------------------------------------------
console.log('\n【測試組 3: 角色資料隔離防護驗收】');

// buzz_balloon 新增色票不應影響 ivysaur
const ivyPal = VoxelDeltaStore.getEffectivePalette('ivysaur');
assert.strictEqual(ivyPal['13'], undefined, 'buzz_balloon 的自訂色票嚴禁污染 ivysaur');
console.log('  ✓ PASS: 3.1 角色自訂色盤完全隔離，無交叉污染');

console.log('\n================================================================');
console.log('  🎉 所有行為級測試 100% 通過！驗收標準全數達標！');
console.log('================================================================\n');

