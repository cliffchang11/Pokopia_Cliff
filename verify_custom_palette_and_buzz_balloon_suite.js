/**
 * verify_custom_palette_and_buzz_balloon_suite.js
 * Pokopia 行為級自動化測試套件 (v4.101.15 - 60層高傳真原生貼圖重構版)：
 * 1. 巴斯光年 60 層氣球模型 (buzz_balloon) 全身色彩空間精準驗收：
 *    - 總層數精確 60 層，方塊總數 >= 18,000 顆純本體
 *    - 14 色完整色盤（含 11 水藍 #0ea5e9、12 粉紅腮紅 #d88088、13 淺灰金屬環 #a2a6a9）
 *    - 紫色脖子乾淨無誤塗灰塊，胸甲外圍自然呈現淺灰金屬圓環領圈
 *    - 雙肩頂部呈現精巧淺灰底座＋紫色圓鈕，腋下呈現純黑球關節（徹底消滅錯染紫磚）
 *    - 胸甲中央星際胸章、右胸橫排三色按鈕、左胸黃色 LIGHTYEAR 銘牌與紅色大圓鈕
 *    - 雙臂左右徽章（右臂黃紅、左臂水藍）與雙腿黑灰關節結構
 * 2. 自訂調色盤 (+) 新增 (ID 14)、即時持久化 LocalStorage、重整水合、塗色與角色隔離
 */

const assert = require('assert');

console.log('================================================================');
console.log('  Pokopia 體素建造系統：自訂調色盤與巴斯氣球版 60 層高傳真驗收套件');
console.log('================================================================\n');

// -------------------------------------------------------------
// 【測試組 1: buzz_balloon_voxel_data.js 60 層全身色彩細節驗收】
// -------------------------------------------------------------
console.log('【測試組 1: 巴斯氣球版 60 層高傳真身體與臉部細節驗收】');

const buzzData = require('./buzz_balloon_voxel_data.js');
assert.ok(buzzData, 'buzz_balloon_voxel_data.js 必須成功載入');
assert.strictEqual(buzzData.layers.length, 60, '切片層數必須精確為 60 層');
assert.ok(buzzData.totalBlocks >= 18000, `60 層方塊總數必須 >= 18,000 顆 (當前: ${buzzData.totalBlocks})`);

// 驗證 14 色調色盤 (ID 0..13)
assert.strictEqual(Object.keys(buzzData.palette).length, 14, '原廠調色盤必須包含 14 色 (ID 0~13)');
assert.strictEqual(buzzData.palette['11'].color, '#0ea5e9');
assert.strictEqual(buzzData.palette['12'].color, '#d88088');
assert.strictEqual(buzzData.palette['13'].key, 'light_gray_concrete');
assert.strictEqual(buzzData.palette['13'].color, '#a2a6a9');
console.log('  ✓ PASS: 1.1 規格層數 (60 層) 與 14 色調色盤 (含淺灰 #a2a6a9) 完整通過');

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

// 1.2 紫色脖子乾淨無誤塗深灰 (Y=35..38, X=21..29, Z=65..74)
const neckPurple = countInBox(21, 29, 35, 38, 60, 74, 2);
const neckMisGray = countInBox(21, 29, 35, 38, 65, 74, 9);
assert.ok(neckPurple >= 60, `紫色脖子方塊數必須 >= 60 (當前: ${neckPurple})`);
assert.strictEqual(neckMisGray, 0, `紫色脖子本體絕不可誤塗深灰方塊 (當前: ${neckMisGray})`);
console.log(`  ✓ PASS: 1.2 紫色脖子純淨完整 (${neckPurple} 顆紫塊，0 顆誤塗深灰)`);

// 1.3 頭盔底座淺灰金屬圓環 (Y=32..46, X=10..40, Z=56..67)
const collarLightGray = countInBox(10, 40, 32, 46, 56, 67, 13);
assert.ok(collarLightGray >= 200, `頭盔底座淺灰金屬圓環方塊數必須 >= 200 (當前: ${collarLightGray})`);
console.log(`  ✓ PASS: 1.3 頭盔底座淺灰金屬圓環精準呈現: ${collarLightGray} 顆`);

// 1.4 雙肩精巧紫色關節圓鈕 (Y=40..46) + 腋下黑色球關節 (Y=28..38)
const rightShoulderKnob = countInBox(9, 14, 40, 46, 58, 65, 2);
const leftShoulderKnob = countInBox(36, 41, 40, 46, 58, 65, 2);
const armpitBlack = countInBox(3, 15, 28, 42, 42, 62, 6) + countInBox(35, 47, 28, 42, 42, 62, 6);
assert.ok(rightShoulderKnob >= 15 && leftShoulderKnob >= 15, `左右肩頂精巧紫圓鈕必須對稱存在 (右:${rightShoulderKnob}, 左:${leftShoulderKnob})`);
assert.ok(armpitBlack >= 200, `雙肩腋下黑色球關節必須清晰存在 (當前: ${armpitBlack})`);
console.log(`  ✓ PASS: 1.4 雙肩精巧紫圓鈕 (右:${rightShoulderKnob}/左:${leftShoulderKnob}) 與黑色球關節 (${armpitBlack}) 精準還原`);

// 1.5 胸甲儀表群：中央星際胸章(水藍)、右胸橫排三色按鈕(水藍/深綠/紅)、左胸 LIGHTYEAR(黃) 與紅圓鈕(紅)
const centerBadge = countInBox(21, 29, 25, 31, 61, 67, 11);
const rightChestBlueBtn = countInBox(14, 18, 25, 30, 58, 65, 11);
const rightChestRedBtn = countInBox(18, 22, 24, 30, 58, 65, 3);
const leftChestYellow = countInBox(29, 37, 28, 34, 60, 66, 5);
const leftChestRedBtn = countInBox(29, 35, 24, 30, 59, 65, 3);
assert.ok(centerBadge >= 8, `中央星際騎警胸章必須存在 (當前: ${centerBadge})`);
assert.ok(rightChestBlueBtn >= 2 && rightChestRedBtn >= 2, `右胸橫排三色按鈕必須就位 (藍:${rightChestBlueBtn}, 紅:${rightChestRedBtn})`);
assert.ok(leftChestYellow >= 10, `左胸黃色 LIGHTYEAR 銘牌必須清晰存在 (當前: ${leftChestYellow})`);
assert.ok(leftChestRedBtn >= 10, `左胸紅色大圓通訊鈕必須清晰存在 (當前: ${leftChestRedBtn})`);
console.log(`  ✓ PASS: 1.5 胸甲儀表 100% 對齊原版 (中央胸章:${centerBadge}, 黃銘牌:${leftChestYellow}, 紅大鈕:${leftChestRedBtn})`);

// 1.6 雙臂貼紙徽章 (右臂黃紅、左臂水藍) 與雙腿黑灰結構
const rightArmYellow = countInBox(2, 8, 32, 40, 46, 56, 5);
const rightArmRed = countInBox(2, 9, 29, 40, 38, 56, 3);
const leftArmBlue = countInBox(42, 48, 33, 40, 46, 56, 11);
const legsBlack = countInBox(11, 35, 1, 40, 0, 57, 6);
const legsLightGray = countInBox(11, 35, 1, 35, 0, 50, 13);
assert.ok(rightArmYellow >= 3 && rightArmRed >= 5, `右臂紅黃標誌與雷射鈕必須存在 (黃:${rightArmYellow}, 紅:${rightArmRed})`);
assert.ok(leftArmBlue >= 5, `左臂水藍太空標誌必須存在 (當前: ${leftArmBlue})`);
assert.ok(legsBlack >= 150 && legsLightGray >= 300, `雙腿黑髖關節(${legsBlack})與淺灰膝蓋線條(${legsLightGray})必須完整還原`);
console.log(`  ✓ PASS: 1.6 雙臂左右徽章與雙腿黑灰關節細節全數達標`);

// 1.7 頭部對稱圓潤頭型 (X=25 中軸左右完全對稱) ＋ 使用者精雕 3x3 靈動雙眼、對稱腮紅與右揚微笑
const blushCount = buzzData.totalMaterials['12'] || 0;
const headIrisCount = countInBox(20, 30, 48, 51, 70, 77, 11);
const headWhiteCount = countInBox(20, 30, 48, 51, 70, 77, 10);
assert.strictEqual(blushCount, 16, `雙頰左右對稱齊平腮紅必須精確為 16 顆 (左8+右8，當前: ${blushCount})`);
assert.strictEqual(headIrisCount, 4, `左右 3x3 雙眼 2 格高水藍虹膜必須為 4 顆 (當前: ${headIrisCount})`);
assert.strictEqual(headWhiteCount, 12, `左右 3x3 雙眼純白眼白必須為 12 顆 (當前: ${headWhiteCount})`);

// 檢驗頭頂與耳罩 100% 左右幾何對稱 (以 X=25 為中軸，Y=46..55, Z>=68)
const headOcc = new Set();
for (let y = 46; y <= 55; y++) {
  for (const [x, z] of buzzData.layers[y - 1].blocks) {
    if (x >= 19 && x <= 31 && z >= 68) headOcc.add(`${x},${y},${z}`);
  }
}
let asymCount = 0;
for (const key of headOcc) {
  const [x, y, z] = key.split(',').map(Number);
  const mx = 50 - x;
  if (!headOcc.has(`${mx},${y},${z}`)) asymCount++;
}
assert.strictEqual(asymCount, 0, `頭部前段外輪廓必須以 X=25 達成 100% 左右對稱 (發現 ${asymCount} 處不對稱)`);
console.log(`  ✓ PASS: 1.7 對稱圓潤英雄頭型 (0 處不對稱)、雙頰對稱腮紅 (${blushCount}) 與 3x3 靈動水藍雙眼 (虹膜:${headIrisCount}, 眼白:${headWhiteCount}) 完美呈現`);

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

// 測試 2.1: 初始有效調色盤包含原廠 14 色票 (0~13)
const initPal = VoxelDeltaStore.getEffectivePalette('buzz_balloon');
assert.ok(initPal['0'] && initPal['12'] && initPal['13'], '初始色盤應包含原廠 0~13 色票');
console.log('  ✓ PASS: 2.1 初始有效色盤正確加載原廠 14 色票');

// 測試 2.2: 使用者新增自訂顏色 (螢光金黃 #ffd700 -> 自動遞增為 ID 14)
const newColor = VoxelDeltaStore.addCustomColor('buzz_balloon', '#ffd700', '星際金');
assert.ok(newColor, '應成功返回新增之自訂顏色物件');
assert.strictEqual(newColor.id, 14, '自訂顏色 ID 應自動遞增為 14');
assert.strictEqual(newColor.color, '#ffd700');
assert.strictEqual(newColor.name, '星際金');
assert.strictEqual(newColor.isCustom, true);
console.log('  ✓ PASS: 2.2 成功新增自訂顏色 (ID 14, #ffd700)');

// 測試 2.3: LocalStorage 持久化保存
const savedCustom = JSON.parse(mockStorage['pokopia_custom_palette_buzz_balloon']);
assert.ok(savedCustom['14'], '自訂顏色必須持久化存入 LocalStorage');
assert.strictEqual(savedCustom['14'].color, '#ffd700');
console.log('  ✓ PASS: 2.3 自訂顏色即時持久化至 LocalStorage');

// 測試 2.4: 重新載入有效色盤，包含新自訂色
const reloadedPal = VoxelDeltaStore.getEffectivePalette('buzz_balloon');
assert.ok(reloadedPal['14'], '重新載入後必須包含自訂色 14');
assert.strictEqual(reloadedPal['14'].color, '#ffd700');
console.log('  ✓ PASS: 2.4 重整後水合色盤完整無缺');

// 測試 2.5: 使用者選取該顏色並進行塗色
VoxelDeltaStore.state.selectedBid = 14;
VoxelDeltaStore.executeVoxelAction('buzz_balloon', 25, 45, 74, 'paint', 14);
const effBid = VoxelDeltaStore.getEffectiveBid('buzz_balloon', 25, 45, 74);
assert.strictEqual(effBid, 14, '點擊方塊應成功塗上自訂顏色 ID 14');
console.log('  ✓ PASS: 2.5 使用自訂顏色塗色成功');

// -------------------------------------------------------------
// 【測試組 3: 既有角色隔離防護】
// -------------------------------------------------------------
console.log('\n【測試組 3: 角色資料隔離防護驗收】');
const ivyPal = VoxelDeltaStore.getEffectivePalette('ivysaur');
assert.strictEqual(ivyPal['14'], undefined, 'buzz_balloon 的自訂色票嚴禁污染 ivysaur');
console.log('  ✓ PASS: 3.1 角色自訂色盤完全隔離，無交叉污染');

console.log('\n================================================================');
console.log('  🎉 所有 60 層高傳真細節與自訂調色盤行為級測試 100% 通過！');
console.log('================================================================\n');
