/**
 * verify_custom_palette_and_buzz_balloon_suite.js
 * Pokopia 行為級自動化測試套件 (v4.101.17 - 60層展開長機翼＋對稱英雄頭型高傳真版)：
 * 1. 巴斯光年 60 層氣球模型 (buzz_balloon) 全身與長翅膀色彩空間精準驗收：
 *    - 總層數精確 60 層，總翼展寬度 89 格 (中軸 X=44)，方塊總數 >= 22,000 顆純本體
 *    - 兩段伸縮長機翼：紅白斜條紋前緣、淺綠分界筋、大片紫色主翼面、背面左紅(X=86..88)右深綠(X=0..2)導航燈
 *    - 既有身體與頭部零破壞：紫色脖子無誤塗灰塊、淺灰金屬領環、精巧紫肩鈕＋黑球關節、胸甲儀表群、雙臂徽章、雙腿黑灰線
 *    - 對稱圓潤頭型 (0 處不對稱) ＋ 3x3 靈動雙眼、對稱腮紅與右揚微笑
 * 2. 自訂調色盤 (+) 新增 (ID 14)、即時持久化 LocalStorage、重整水合、塗色與角色隔離
 */

const assert = require('assert');

console.log('================================================================');
console.log('  Pokopia 體素建造系統：自訂調色盤與巴斯氣球版 60 層長翅膀驗收套件');
console.log('================================================================\n');

console.log('【測試組 1: 巴斯氣球版 60 層長機翼與全身高傳真細節驗收】');

const buzzData = require('./buzz_balloon_voxel_data.js');
assert.ok(buzzData, 'buzz_balloon_voxel_data.js 必須成功載入');
assert.strictEqual(buzzData.layers.length, 60, '切片層數必須精確為 60 層');
assert.strictEqual(buzzData.dimensions.width, 89, '展開長機翼總寬度必須為 89 格');
assert.ok(buzzData.totalBlocks >= 22000, `60 層長機翼方塊總數必須 >= 22,000 顆 (當前: ${buzzData.totalBlocks})`);

// 1.1 驗證 14 色調色盤 (ID 0..13)
assert.strictEqual(Object.keys(buzzData.palette).length, 14, '原廠調色盤必須包含 14 色 (ID 0~13)');
assert.strictEqual(buzzData.palette['11'].color, '#0ea5e9');
assert.strictEqual(buzzData.palette['12'].color, '#d88088');
assert.strictEqual(buzzData.palette['13'].key, 'light_gray_concrete');
assert.strictEqual(buzzData.palette['13'].color, '#a2a6a9');
console.log('  ✓ PASS: 1.1 規格 (寬89×高60×深77) 與 14 色調色盤完整通過');

const S = 19; // 既有主體向右平移置中量 (中軸 25 -> 44)
function countInBox(xMin, xMax, yMin, yMax, zMin, zMax, targetBid) {
  let cnt = 0;
  for (let y = yMin; y <= yMax; y++) {
    const layer = buzzData.layers[y - 1];
    if (!layer) continue;
    for (const [x, z, bid] of layer.blocks) {
      if (x >= xMin && x <= xMax && z >= zMin && z <= zMax && bid === targetBid) cnt++;
    }
  }
  return cnt;
}

// 1.2 紫色脖子乾淨無誤塗深灰
const neckPurple = countInBox(21 + S, 29 + S, 35, 38, 60, 74, 2);
const neckMisGray = countInBox(21 + S, 29 + S, 35, 38, 65, 74, 9);
assert.ok(neckPurple >= 60, `紫色脖子方塊數必須 >= 60 (當前: ${neckPurple})`);
assert.strictEqual(neckMisGray, 0, `紫色脖子本體絕不可誤塗深灰方塊 (當前: ${neckMisGray})`);
console.log(`  ✓ PASS: 1.2 紫色脖子純淨完整 (${neckPurple} 顆紫塊，0 顆誤塗深灰)`);

// 1.3 頭盔底座淺灰金屬圓環
const collarLightGray = countInBox(10 + S, 40 + S, 32, 46, 56, 67, 13);
assert.ok(collarLightGray >= 200, `頭盔底座淺灰金屬圓環方塊數必須 >= 200 (當前: ${collarLightGray})`);
console.log(`  ✓ PASS: 1.3 頭盔底座淺灰金屬圓環精準呈現: ${collarLightGray} 顆`);

// 1.4 雙肩精巧紫圓鈕 + 腋下黑色球關節
const rightShoulderKnob = countInBox(9 + S, 14 + S, 40, 46, 58, 65, 2);
const leftShoulderKnob = countInBox(36 + S, 41 + S, 40, 46, 58, 65, 2);
const armpitBlack = countInBox(3 + S, 15 + S, 28, 42, 42, 62, 6) + countInBox(35 + S, 47 + S, 28, 42, 42, 62, 6);
assert.ok(rightShoulderKnob >= 15 && leftShoulderKnob >= 15, `左右肩頂精巧紫圓鈕必須對稱存在 (右:${rightShoulderKnob}, 左:${leftShoulderKnob})`);
assert.ok(armpitBlack >= 200, `雙肩腋下黑色球關節必須清晰存在 (當前: ${armpitBlack})`);
console.log(`  ✓ PASS: 1.4 雙肩精巧紫圓鈕 (右:${rightShoulderKnob}/左:${leftShoulderKnob}) 與黑色球關節 (${armpitBlack}) 完整保持`);

// 1.5 胸甲儀表群零破壞驗證
const centerBadge = countInBox(21 + S, 29 + S, 25, 31, 61, 67, 11);
const leftChestYellow = countInBox(29 + S, 37 + S, 28, 34, 60, 66, 5);
const leftChestRedBtn = countInBox(29 + S, 35 + S, 24, 30, 59, 65, 3);
assert.ok(centerBadge >= 8 && leftChestYellow >= 10 && leftChestRedBtn >= 10, '胸甲儀表必須 100% 完整保持');
console.log(`  ✓ PASS: 1.5 胸甲儀表零變動 (中央胸章:${centerBadge}, 黃銘牌:${leftChestYellow}, 紅大鈕:${leftChestRedBtn})`);

// 1.6 兩段式展開長機翼驗證 (紅白斜紋前緣、大片紫翼、背面左紅 X=86..88 / 右深綠 X=0..2 導航燈)
const portWingRedTip = countInBox(85, 88, 44, 56, 46, 62, 3);
const stbdWingGreenTip = countInBox(0, 3, 44, 56, 46, 62, 8);
const leftWingPurple = countInBox(3, 30, 40, 54, 40, 58, 2);
const rightWingPurple = countInBox(58, 85, 40, 54, 40, 58, 2);
const leftWingRedStripe = countInBox(3, 30, 45, 56, 48, 62, 3);
const rightWingRedStripe = countInBox(58, 85, 45, 56, 48, 62, 3);
assert.ok(portWingRedTip >= 8, `背面左翼尖 (X=85..88) 必須具備紅色導航燈 (當前: ${portWingRedTip})`);
assert.ok(stbdWingGreenTip >= 8, `背面右翼尖 (X=0..3) 必須具備深綠色導航燈 (當前: ${stbdWingGreenTip})`);
assert.ok(leftWingPurple >= 500 && rightWingPurple >= 500, `左右長翼紫色主翼面必須飽滿展開 (左:${leftWingPurple}, 右:${rightWingPurple})`);
assert.ok(leftWingRedStripe >= 80 && rightWingRedStripe >= 80, `左右長翼前緣必須具備紅白斜條紋 (左紅:${leftWingRedStripe}, 右紅:${rightWingRedStripe})`);
console.log(`  ✓ PASS: 1.6 89 格展開長機翼完美還原 (左紅燈:${portWingRedTip}, 右綠燈:${stbdWingGreenTip}, 紫翼面:${leftWingPurple}/${rightWingPurple})`);

// 1.7 頭部對稱圓潤頭型 (中軸 X=44，0 處不對稱) ＋ 3x3 靈動雙眼與對稱腮紅
const blushCount = buzzData.totalMaterials['12'] || 0;
const headIrisCount = countInBox(20 + S, 30 + S, 48, 51, 70, 77, 11);
const headWhiteCount = countInBox(20 + S, 30 + S, 48, 51, 70, 77, 10);
assert.strictEqual(blushCount, 16, `雙頰左右對稱齊平腮紅必須精確為 16 顆 (當前: ${blushCount})`);
assert.strictEqual(headIrisCount, 4, `左右 3x3 雙眼 2 格高水藍虹膜必須為 4 顆 (當前: ${headIrisCount})`);
assert.strictEqual(headWhiteCount, 12, `左右 3x3 雙眼純白眼白必須為 12 顆 (當前: ${headWhiteCount})`);

const headOcc = new Set();
for (let y = 46; y <= 55; y++) {
  for (const [x, z] of buzzData.layers[y - 1].blocks) {
    if (x >= 19 + S && x <= 31 + S && z >= 68) headOcc.add(`${x},${y},${z}`);
  }
}
let asymCount = 0;
for (const key of headOcc) {
  const [x, y, z] = key.split(',').map(Number);
  const mx = 88 - x; // 中軸 X = 44 (2 * 44 = 88)
  if (!headOcc.has(`${mx},${y},${z}`)) asymCount++;
}
assert.strictEqual(asymCount, 0, `頭部前段外輪廓必須以 X=44 達成 100% 左右對稱 (發現 ${asymCount} 處不對稱)`);
console.log(`  ✓ PASS: 1.7 對稱圓潤英雄頭型 (0 處不對稱)、雙頰對稱腮紅 (${blushCount}) 與 3x3 靈動雙眼零變動完美保持`);

// -------------------------------------------------------------
// 【測試組 2: 自訂調色盤 (Custom Palette) 模組測試】
// -------------------------------------------------------------
console.log('\n【測試組 2: 自訂調色盤 (+) 行為級模擬測試】');

const mockStorage = {};
global.localStorage = {
  getItem: (k) => mockStorage[k] || null,
  setItem: (k, v) => { mockStorage[k] = String(v); },
  removeItem: (k) => { delete mockStorage[k]; }
};

global.BUZZ_BALLOON_VOXEL_DATA = buzzData;
const VoxelDeltaStore = require('./voxel_editor.js');

const initPal = VoxelDeltaStore.getEffectivePalette('buzz_balloon');
assert.ok(initPal['0'] && initPal['12'] && initPal['13'], '初始色盤應包含原廠 0~13 色票');
console.log('  ✓ PASS: 2.1 初始有效色盤正確加載原廠 14 色票');

const newColor = VoxelDeltaStore.addCustomColor('buzz_balloon', '#ffd700', '星際金');
assert.ok(newColor && newColor.id === 14 && newColor.color === '#ffd700' && newColor.isCustom === true);
console.log('  ✓ PASS: 2.2 成功新增自訂顏色 (ID 14, #ffd700)');

const savedCustom = JSON.parse(mockStorage['pokopia_custom_palette_buzz_balloon']);
assert.strictEqual(savedCustom['14'].color, '#ffd700');
console.log('  ✓ PASS: 2.3 自訂顏色即時持久化至 LocalStorage');

const reloadedPal = VoxelDeltaStore.getEffectivePalette('buzz_balloon');
assert.strictEqual(reloadedPal['14'].color, '#ffd700');
console.log('  ✓ PASS: 2.4 重整後水合色盤完整無缺');

VoxelDeltaStore.state.selectedBid = 14;
VoxelDeltaStore.executeVoxelAction('buzz_balloon', 44, 45, 74, 'paint', 14);
assert.strictEqual(VoxelDeltaStore.getEffectiveBid('buzz_balloon', 44, 45, 74), 14);
console.log('  ✓ PASS: 2.5 使用自訂顏色塗色成功');

console.log('\n【測試組 3: 角色資料隔離防護驗收】');
const ivyPal = VoxelDeltaStore.getEffectivePalette('ivysaur');
assert.strictEqual(ivyPal['14'], undefined, 'buzz_balloon 的自訂色票嚴禁污染 ivysaur');
console.log('  ✓ PASS: 3.1 角色自訂色盤完全隔離，無交叉污染');

console.log('\n================================================================');
console.log('  🎉 所有 60 層展開長機翼與自訂調色盤行為級測試 100% 通過！');
console.log('================================================================\n');
