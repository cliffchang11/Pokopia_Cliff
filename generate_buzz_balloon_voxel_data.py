#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Pokopia 巴斯光年 (45層氣球版 / Buzz Lightyear Parade Balloon) 3D 體素資料庫生成腳本
- 來源: Sketchfab 官方/高品質模型 UID aa573b92de754a268d693ffaedd16752
- 特色:
  1. 感恩節遊行飛天氣球經典水平飛行姿態 (Superman flying pose)
  2. 嚴格鎖定連續 45 層 (Y = 1 ~ 45)，無任何空層或斷層
  3. 高傳真還原五官神態 (眉眼、膚色、下巴)、白裝甲、黃綠胸甲、紫頭套、紅翼尖
- 輸出: buzz_balloon_voxel_data.js (常數名: BUZZ_BALLOON_VOXEL_DATA)
"""

import os
import json
import time
import numpy as np
import trimesh
from collections import defaultdict, Counter

GLB_PATH = '/home/cliff/Desktop/Pokopia/scratch/buzz_balloon_rip/Buzz_Lightyear_Balloon_3D_Model.glb'
OUTPUT_JS = '/home/cliff/Desktop/Pokopia/buzz_balloon_voxel_data.js'
TARGET_HEIGHT = 45

# Minecraft 建材調色盤 (與 Pokopia 體素系統完全一致)
MC_PALETTE = [
    {'id': 0, 'key': 'white_concrete', 'name': '白色混凝土', 'color': '#eaeaea', 'rgb': np.array([234, 234, 234]), 'raw': 'minecraft:white_concrete'},
    {'id': 1, 'key': 'lime_concrete', 'name': '淺綠色混凝土', 'color': '#5ea918', 'rgb': np.array([94, 169, 24]), 'raw': 'minecraft:lime_concrete'},
    {'id': 2, 'key': 'purple_concrete', 'name': '紫色混凝土', 'color': '#69438f', 'rgb': np.array([105, 67, 143]), 'raw': 'minecraft:purple_concrete'},
    {'id': 3, 'key': 'red_concrete', 'name': '紅色混凝土', 'color': '#c02020', 'rgb': np.array([192, 32, 32]), 'raw': 'minecraft:red_concrete'},
    {'id': 4, 'key': 'blue_concrete', 'name': '藍色混凝土', 'color': '#497dff', 'rgb': np.array([73, 125, 255]), 'raw': 'minecraft:blue_concrete'},
    {'id': 5, 'key': 'yellow_concrete', 'name': '黃色混凝土', 'color': '#ffe818', 'rgb': np.array([255, 232, 24]), 'raw': 'minecraft:yellow_concrete'},
    {'id': 6, 'key': 'black_concrete', 'name': '黑色混凝土', 'color': '#11141a', 'rgb': np.array([17, 20, 26]), 'raw': 'minecraft:black_concrete'},
    {'id': 7, 'key': 'white_terracotta', 'name': '白陶瓦 (膚色)', 'color': '#ffd2a3', 'rgb': np.array([255, 210, 163]), 'raw': 'minecraft:white_terracotta'},
    {'id': 8, 'key': 'green_concrete', 'name': '深綠色混凝土', 'color': '#1f9e08', 'rgb': np.array([31, 158, 8]), 'raw': 'minecraft:green_concrete'},
    {'id': 9, 'key': 'gray_concrete', 'name': '灰色混凝土', 'color': '#717171', 'rgb': np.array([113, 113, 113]), 'raw': 'minecraft:gray_concrete'},
    {'id': 10, 'key': 'smooth_quartz', 'name': '平滑石英', 'color': '#ffffff', 'rgb': np.array([255, 255, 255]), 'raw': 'minecraft:smooth_quartz'},
]

PRIORITY = {
    6: 100,  # 眉毛、瞳孔黑
    7: 90,   # 臉部膚色
    10: 85,  # 眼白、反光白
    3: 80,   # 紅色翼尖、按鈕
    4: 75,   # 藍色胸章
    5: 70,   # 黃色按鈕
    1: 65,   # 淺綠胸甲、膝圈
    8: 60,   # 深綠裝甲
    2: 55,   # 紫色頭套、機翼基座
    9: 50,   # 灰色機械頸環
    0: 40    # 白色裝甲底色
}

def map_rgb_batch(rgbs, mesh_name=''):
    R = rgbs[:, 0].astype(float)
    G = rgbs[:, 1].astype(float)
    B = rgbs[:, 2].astype(float)
    res = np.full(len(rgbs), -1, dtype=int)

    # 1. 臉部五官特化 (CL_head2)
    if 'head' in mesh_name.lower():
        # 黑眉毛、黑瞳孔、深邃邊緣
        is_black = (res == -1) & (R < 50) & (G < 50) & (B < 50)
        res[is_black] = 6

        # 膚色 (臉部正面)
        is_skin = (res == -1) & (R > 180) & (G > 140) & (G < 225) & (B > 110) & (B < 200) & (R > G) & (G > B)
        res[is_skin] = 7

        # 眼白 / 純白牙齒
        is_eye_white = (res == -1) & (R > 230) & (G > 230) & (B > 230)
        res[is_eye_white] = 10

        # 紫色頭套
        is_purple = (res == -1) & (B > G + 15) & (R > G + 10)
        res[is_purple] = 2

    # 2. 機翼與噴射背包 (jetpack)
    if 'jetpack' in mesh_name.lower():
        # 紅色機翼末端
        is_red = (res == -1) & (R > 170) & (G < 70) & (B < 70)
        res[is_red] = 3

        # 綠色機翼飾條
        is_lime = (res == -1) & (G > 140) & (G > R + 30) & (G > B + 30)
        res[is_lime] = 1

        # 紫色噴射引擎 / 接環
        is_purple = (res == -1) & (B > G + 15) & (R > G + 10)
        res[is_purple] = 2

    # 3. 胸甲 (chest plate)
    if 'chest plate' in mesh_name.lower() or 'plate' in mesh_name.lower():
        # 紅色按鈕
        is_red = (res == -1) & (R > 160) & (G < 80) & (B < 80)
        res[is_red] = 3

        # 藍色按鈕
        is_blue = (res == -1) & (B > 160) & (B > R + 40)
        res[is_blue] = 4

        # 黃色按鈕
        is_yellow = (res == -1) & (R > 180) & (G > 160) & (B < 100)
        res[is_yellow] = 5

        # 淺綠色胸甲本體
        is_lime = (res == -1) & (G > 130) & (G > R + 25) & (G > B + 25)
        res[is_lime] = 1

        # 紫色肩甲連結
        is_purple = (res == -1) & (B > G + 15) & (R > G + 10)
        res[is_purple] = 2

    # 4. 手臂與雷射 (arm)
    if 'arm' in mesh_name.lower():
        # 右手雷射紅按鈕
        is_laser_red = (res == -1) & (R > 160) & (G < 70) & (B < 70)
        res[is_laser_red] = 3

        # 綠色手臂環
        is_lime = (res == -1) & (G > 130) & (G > R + 25) & (G > B + 25)
        res[is_lime] = 1

        # 紫色關節球
        is_purple = (res == -1) & (B > G + 15) & (R > G + 10)
        res[is_purple] = 2

    # 5. 雙腿與鞋底 (legs)
    if 'leg' in mesh_name.lower():
        # 紫色鞋底
        is_purple = (res == -1) & (B > G + 15) & (R > G + 10)
        res[is_purple] = 2

        # 綠色膝蓋片
        is_lime = (res == -1) & (G > 130) & (G > R + 25) & (G > B + 25)
        res[is_lime] = 1

    # 6. 通用色彩判定 (白色裝甲、黑色線條、深綠、灰色)
    # 純黑線條
    is_black_gen = (res == -1) & (R < 40) & (G < 40) & (B < 40)
    res[is_black_gen] = 6

    # 紅色
    is_red_gen = (res == -1) & (R > 160) & (G < 70) & (B < 70)
    res[is_red_gen] = 3

    # 藍色
    is_blue_gen = (res == -1) & (B > 150) & (B > R + 30) & (B > G + 20)
    res[is_blue_gen] = 4

    # 黃色
    is_yellow_gen = (res == -1) & (R > 170) & (G > 160) & (B < 100)
    res[is_yellow_gen] = 5

    # 綠色
    is_lime_gen = (res == -1) & (G > 135) & (G > R + 20) & (G > B + 20)
    res[is_lime_gen] = 1

    is_dark_green = (res == -1) & (G > 90) & (G > R + 15) & (G > B + 15)
    res[is_dark_green] = 8

    # 紫色
    is_purple_gen = (res == -1) & (B > G + 12) & (R > G + 8) & (B > 90)
    res[is_purple_gen] = 2

    # 白色主裝甲 (高亮度且色彩平衡)
    is_white_gen = (res == -1) & (R > 150) & (G > 150) & (B > 150)
    res[is_white_gen] = 0

    # 7. 歐氏距離 fallback
    unresolved_idx = np.where(res == -1)[0]
    if len(unresolved_idx) > 0:
        pal_rgbs = np.array([m['rgb'] for m in MC_PALETTE])
        pal_ids = np.array([m['id'] for m in MC_PALETTE])
        unres_rgbs = rgbs[unresolved_idx]
        diff = unres_rgbs[:, None, :] - pal_rgbs[None, :, :]
        sq_dist = (diff ** 2).sum(axis=2)
        best_pal = np.argmin(sq_dist, axis=1)
        res[unresolved_idx] = pal_ids[best_pal]

    return res

def main():
    start_t = time.time()
    print(f"=== [1/4] 載入巴斯光年氣球版 3D 模型: {GLB_PATH} ===")
    scene = trimesh.load(GLB_PATH)

    all_verts = np.concatenate([geom.vertices for geom in scene.geometry.values()], axis=0)
    min_b = all_verts.min(axis=0)
    max_b = all_verts.max(axis=0)
    print(f"  原始邊界: X=[{min_b[0]:.2f}, {max_b[0]:.2f}], Y=[{min_b[1]:.2f}, {max_b[1]:.2f}], Z=[{min_b[2]:.2f}, {max_b[2]:.2f}]")

    orig_height = max_b[1] - min_b[1]
    scale = (TARGET_HEIGHT - 1.0) / orig_height
    print(f"  高度縮放比例: {scale:.6f} (目標 {TARGET_HEIGHT} 層)")

    # 對稱中心 X
    cx = (min_b[0] + max_b[0]) / 2.0
    min_y = min_b[1]
    cz = (min_b[2] + max_b[2]) / 2.0

    voxel_grid = {}

    print(f"=== [2/4] 高精度表面體素化與色彩取樣 ===")
    for name, geom in scene.geometry.items():
        t0 = time.time()
        mat = geom.visual.material
        tex = np.array(mat.baseColorTexture)
        th, tw = tex.shape[:2]

        # 充足取樣保證表面無縫隙
        n_samples = max(40000, int(geom.area * 50))
        pts, f_idx = trimesh.sample.sample_surface(geom, n_samples)
        tris = geom.triangles[f_idx]
        bary = trimesh.triangles.points_to_barycentric(tris, pts)
        tri_uvs = geom.visual.uv[geom.faces[f_idx]]
        uvs = (bary[:, :, None] * tri_uvs).sum(axis=1)

        u = uvs[:, 0] % 1.0
        v = 1.0 - (uvs[:, 1] % 1.0)
        px = np.clip((u * (tw - 1)).astype(int), 0, tw - 1)
        py = np.clip((v * (th - 1)).astype(int), 0, th - 1)
        sampled_rgbs = tex[py, px, :3]

        bids = map_rgb_batch(sampled_rgbs, mesh_name=name)

        # 映射至體素座標:
        # X: 橫向 (左右對稱)
        # Y: 縱向垂直高度 (1 ~ 45 層)
        # Z: 深度 (前後方向)
        txs = np.round((pts[:, 0] - cx) * scale).astype(int)
        tys = np.round((pts[:, 1] - min_y) * scale).astype(int) + 1
        tzs = np.round((pts[:, 2] - cz) * scale).astype(int)
        tys = np.clip(tys, 1, TARGET_HEIGHT)

        for tx, ty, tz, bid in zip(txs, tys, tzs, bids):
            key = (int(tx), int(ty), int(tz))
            if key not in voxel_grid:
                voxel_grid[key] = bid
            else:
                curr_bid = voxel_grid[key]
                if PRIORITY.get(bid, 0) > PRIORITY.get(curr_bid, 0):
                    voxel_grid[key] = bid

        print(f"  網格 {name:25s}: {len(pts):,} 點處理完成，耗時 {time.time()-t0:.2f}s (累計體素: {len(voxel_grid):,} 顆)")

    print(f"=== [3/4] 幾何高度連續性與色彩統計 ===")
    all_ys = [k[1] for k in voxel_grid.keys()]
    min_vy = min(all_ys)
    max_vy = max(all_ys)
    assert min_vy == 1, f"最低層應為 1，實際為 {min_vy}"
    assert max_vy == TARGET_HEIGHT, f"最高層應為 {TARGET_HEIGHT}，實際為 {max_vy}"

    layer_counts = defaultdict(int)
    for k in voxel_grid.keys():
        layer_counts[k[1]] += 1
    for y in range(1, TARGET_HEIGHT + 1):
        assert layer_counts[y] > 0, f"第 {y} 層方塊數為 0！"
    print(f"  連續 45 層檢驗 PASS！每層均有方塊 (第 1 層: {layer_counts[1]} 顆, 第 45 層: {layer_counts[45]} 顆)")

    all_xs = [k[0] for k in voxel_grid.keys()]
    all_zs = [k[2] for k in voxel_grid.keys()]
    min_x, max_x = min(all_xs), max(all_xs)
    min_z, max_z = min(all_zs), max(all_zs)
    width = max_x - min_x + 1
    depth = max_z - min_z + 1
    height = TARGET_HEIGHT
    print(f"  立體維度: 寬 {width} × 高 {height} × 深 {depth} (總方塊數: {len(voxel_grid):,})")

    b_counts = Counter(voxel_grid.values())
    total_materials = {str(k): v for k, v in b_counts.items()}
    print("  色號分佈統計:")
    for p in MC_PALETTE:
        cnt = b_counts.get(p['id'], 0)
        print(f"    [{p['id']:2d}] {p['name']} ({p['key']}): {cnt:5d} ({cnt/len(voxel_grid)*100:4.1f}%)")

    assert b_counts.get(7, 0) > 0, "必須包含膚色方塊 (白陶瓦)！"
    assert b_counts.get(6, 0) > 0, "必須包含黑色五官方塊！"
    assert b_counts.get(1, 0) > 0, "必須包含淺綠色裝甲方塊！"
    assert b_counts.get(2, 0) > 0, "必須包含紫色頭套/關節方塊！"
    assert b_counts.get(3, 0) > 0, "必須包含紅色機翼/按鈕方塊！"
    assert b_counts.get(0, 0) > 0, "必須包含白色裝甲方塊！"

    print(f"=== [4/4] 封裝並寫入 {OUTPUT_JS} ===")
    layers_output = []
    for y in range(1, TARGET_HEIGHT + 1):
        blocks_in_layer = []
        layer_mat_count = Counter()
        for (x, vy, z), bid in voxel_grid.items():
            if vy == y:
                lx = int(x - min_x)
                lz = int(z - min_z)
                blocks_in_layer.append([lx, lz, int(bid)])
                layer_mat_count[bid] += 1
        blocks_in_layer.sort(key=lambda b: (b[1], b[0]))
        layers_output.append({
            'layerIndex': y,
            'blocks': blocks_in_layer,
            'materials': {str(k): v for k, v in layer_mat_count.items()}
        })

    model_data = {
        'dimensions': {
            'width': width,
            'height': height,
            'length': depth
        },
        'totalBlocks': len(voxel_grid),
        'palette': {str(p['id']): {'id': p['id'], 'key': p['key'], 'name': p['name'], 'color': p['color'], 'raw': p['raw']} for p in MC_PALETTE},
        'totalMaterials': total_materials,
        'layers': layers_output
    }

    with open(OUTPUT_JS, 'w', encoding='utf-8') as f:
        f.write('/**\n')
        f.write(' * Pokopia 巴斯光年 (45層氣球版 / Buzz Lightyear Parade Balloon) 3D 方塊建造資料庫 (v4.101.4)\n')
        f.write(' * 姿勢來源: Sketchfab 3D UID aa573b92de754a268d693ffaedd16752 (巴斯光年遊行飛天氣球)\n')
        f.write(f' * 規格：寬 {width} × 高 {height} × 深 {depth} (精準 45 層切片)\n')
        f.write(f' * 總方塊數：{len(voxel_grid):,} 顆角色純本體 (超人俯衝飛行姿態)\n')
        f.write(' * 特點：高傳真還原五官神態 (濃眉大眼、捲下巴)、黃綠胸甲、紫色頭套、紅色翼尖\n')
        f.write(' */\n')
        f.write('const BUZZ_BALLOON_VOXEL_DATA = ')
        f.write(json.dumps(model_data, ensure_ascii=False, separators=(',', ':')))
        f.write(';\n\n')
        f.write('if (typeof module !== "undefined" && module.exports) {\n')
        f.write('  module.exports = BUZZ_BALLOON_VOXEL_DATA;\n')
        f.write('}\n')

    print(f"  成功產出: {OUTPUT_JS} (大小: {os.path.getsize(OUTPUT_JS):,} bytes, 耗時: {time.time()-start_t:.2f}s)")

if __name__ == '__main__':
    main()
