#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Pokopia 巴斯光年 (45層氣球版 / Buzz Lightyear Parade Balloon) 3D 體素資料庫生成腳本 (v4.101.7)
- 來源: Sketchfab 官方/高品質模型 UID aa573b92de754a268d693ffaedd16752
- 特色:
  1. 完整套用 GLB 節點之世界變換矩陣 (World Transform Matrix)，完美還原感恩節遊行飛天氣球原生 34° 俯衝趴飛超人體態
  2. 嚴格鎖定連續 45 層 (Y = 1 ~ 45)，無任何空層或斷層
  3. 純淨高傳真卡通原色 (Clean Toon Palette)：
     - 太空服本體為純淨白混凝土 (white_concrete) 與平滑石英 (smooth_quartz)
     - 胸甲為鮮豔黃綠色 (lime_concrete)
     - 胸前立體三原色按鈕：紅 (red_concrete)、藍 (blue_concrete)、黃 (yellow_concrete)
     - 臉部五官神態：自然膚色 (white_terracotta)、黑眉毛與黑瞳孔 (black_concrete)、白眼球 (smooth_quartz)
     - 紫色頭套、關節球、鞋底與排氣接頭 (purple_concrete)
     - 紅色機翼尖端與雷射按鈕 (red_concrete)
     - 徹底根除胸腹部陰影黑斑與 UV 髒污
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

# 優先級：五官眉眼細節 > 特徵色 (紅藍黃綠紫) > 膚色 > 白色太空服裝甲底色
PRIORITY = {
    6: 100,  # 眉毛、瞳孔黑 (僅限臉部五官)
    10: 95,  # 眼白
    7: 90,   # 臉部膚色
    3: 85,   # 紅色翼尖、按鈕
    4: 80,   # 藍色按鈕
    5: 80,   # 黃色按鈕
    1: 75,   # 淺綠胸甲、膝圈、翼飾
    8: 70,   # 深綠
    2: 65,   # 紫色頭套、關節、翼座
    0: 50,   # 白色主裝甲
    9: 30,   # 灰色
}

def main():
    start_t = time.time()
    print(f"=== [1/4] 載入巴斯光年氣球版 3D 模型與節點矩陣: {GLB_PATH} ===")
    scene = trimesh.load(GLB_PATH)

    # 1. 計算所有節點在世界座標系下的頂點邊界
    all_world_nodes = []
    for node in scene.graph.nodes_geometry:
        transform, geom_name = scene.graph[node]
        geom = scene.geometry[geom_name]
        w_verts = trimesh.transformations.transform_points(geom.vertices, transform)
        all_world_nodes.append(w_verts)

    all_verts = np.concatenate(all_world_nodes, axis=0)
    min_b = all_verts.min(axis=0)
    max_b = all_verts.max(axis=0)
    print(f"  世界邊界: X=[{min_b[0]:.4f}, {max_b[0]:.4f}], Y=[{min_b[1]:.4f}, {max_b[1]:.4f}], Z=[{min_b[2]:.4f}, {max_b[2]:.4f}]")

    orig_height = max_b[1] - min_b[1]
    scale = (TARGET_HEIGHT - 1.0) / orig_height
    print(f"  高度縮放比例: {scale:.6f} (目標 {TARGET_HEIGHT} 層)")

    # 對稱中心 (以 X 為對稱軸，Y 為垂直層數，Z 為縱深前後)
    cx = (min_b[0] + max_b[0]) / 2.0
    min_y = min_b[1]
    cz = (min_b[2] + max_b[2]) / 2.0
    print(f"  對稱與中心點: cx={cx:.4f}, min_y={min_y:.4f}, cz={cz:.4f}")

    voxel_grid = {}

    print(f"=== [2/4] 世界座標表面體素化與純淨卡通調色 ===")
    for node in scene.graph.nodes_geometry:
        t0 = time.time()
        transform, geom_name = scene.graph[node]
        geom = scene.geometry[geom_name]
        mat = geom.visual.material
        tex = np.array(mat.baseColorTexture)
        th, tw = tex.shape[:2]

        # 40,000 點採樣保證表面無縫隙且運算迅速
        n_samples = 40000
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

        # 關鍵：將採樣點套用節點世界矩陣，轉為真實世界坐標
        w_pts = trimesh.transformations.transform_points(pts, transform)

        R = sampled_rgbs[:, 0].astype(float)
        G = sampled_rgbs[:, 1].astype(float)
        B = sampled_rgbs[:, 2].astype(float)
        bids = np.full(len(sampled_rgbs), -1, dtype=int)

        node_lower = node.lower()

        # 1. 頭部與五官 (CL_head2)
        if 'head' in node_lower:
            # 眉毛、瞳孔黑 (僅在臉部正前方五官區域 Z > 0.36)
            is_black = (bids == -1) & (R < 90) & (G < 90) & (B < 90) & (w_pts[:, 2] > 0.36)
            bids[is_black] = 6

            # 臉部膚色
            is_skin = (bids == -1) & (R > 150) & (G > 110) & (G < 230) & (B > 80) & (B < 195) & (R > G) & (G > B)
            bids[is_skin] = 7

            # 純白眼白
            is_eye_white = (bids == -1) & (R > 210) & (G > 210) & (B > 210) & (w_pts[:, 2] > 0.36)
            bids[is_eye_white] = 10

            # 紫色頭套
            is_purple = (bids == -1) & (B > G + 10) & (R > G + 5)
            bids[is_purple] = 2

        # 2. 胸甲 (chest plate)
        elif 'plate' in node_lower:
            # 紅色按鈕
            is_red = (bids == -1) & (R > 150) & (G < 85) & (B < 85)
            bids[is_red] = 3

            # 藍色按鈕
            is_blue = (bids == -1) & (B > 135) & (B > R + 25)
            bids[is_blue] = 4

            # 黃色按鈕
            is_yellow = (bids == -1) & (R > 155) & (G > 135) & (B < 110)
            bids[is_yellow] = 5

            # 紫色肩帶/側環
            is_purple = (bids == -1) & (B > G + 12) & (R > G + 8)
            bids[is_purple] = 2

            # 淺綠色胸甲本體
            is_lime = (bids == -1) & (G > 95) & (G > R) & (G > B)
            bids[is_lime] = 1

        # 3. 噴射背包與機翼 (jetpack)
        elif 'jetpack' in node_lower:
            # 紅色翼尖
            is_red = (bids == -1) & (R > 150) & (G < 85) & (B < 85)
            bids[is_red] = 3

            # 綠色機翼飾條
            is_lime = (bids == -1) & (G > 115) & (G > R + 15) & (G > B + 15)
            bids[is_lime] = 1

            # 紫色噴射引擎/接環
            is_purple = (bids == -1) & (B > G + 10) & (R > G + 5)
            bids[is_purple] = 2

        # 4. 手臂與雷射發射器 (arm)
        elif 'arm' in node_lower:
            # 右手雷射紅按鈕
            is_laser_red = (bids == -1) & (R > 150) & (G < 75) & (B < 75)
            bids[is_laser_red] = 3

            # 綠色手臂環
            is_lime = (bids == -1) & (G > 115) & (G > R + 15) & (G > B + 15)
            bids[is_lime] = 1

            # 紫色手肘/肩關節
            is_purple = (bids == -1) & (B > G + 10) & (R > G + 5)
            bids[is_purple] = 2

        # 5. 雙腿與靴子 (legs)
        elif 'leg' in node_lower:
            # 紫色鞋底
            is_purple = (bids == -1) & (B > G + 10) & (R > G + 5)
            bids[is_purple] = 2

            # 綠色膝蓋片
            is_lime = (bids == -1) & (G > 115) & (G > R + 15) & (G > B + 15)
            bids[is_lime] = 1

        # 6. 胸腹軀幹 (chest - 太空裝甲本體)
        elif 'chest' in node_lower:
            # 紫色腰帶
            is_purple = (bids == -1) & (B > G + 10) & (R > G + 5)
            bids[is_purple] = 2

            # 綠色邊環
            is_lime = (bids == -1) & (G > 115) & (G > R + 15) & (G > B + 15)
            bids[is_lime] = 1

        # 其餘純淨太空衣裝甲底色：一律為白色混凝土 (bid: 0)
        unres = np.where(bids == -1)[0]
        if len(unres) > 0:
            bids[unres] = 0

        # 映射至體素空間網格
        txs = np.round((w_pts[:, 0] - cx) * scale).astype(int)
        tys = np.round((w_pts[:, 1] - min_y) * scale).astype(int) + 1
        tzs = np.round((w_pts[:, 2] - cz) * scale).astype(int)
        tys = np.clip(tys, 1, TARGET_HEIGHT)

        for tx, ty, tz, bid in zip(txs, tys, tzs, bids):
            key = (int(tx), int(ty), int(tz))
            if key not in voxel_grid:
                voxel_grid[key] = bid
            else:
                curr_bid = voxel_grid[key]
                if PRIORITY.get(bid, 0) > PRIORITY.get(curr_bid, 0):
                    voxel_grid[key] = bid

        print(f"  網格節點 {node:25s}: {len(pts):,} 點處理完成，耗時 {time.time()-t0:.2f}s (累計體素: {len(voxel_grid):,} 顆)")

    print(f"=== [3/4] 連續 45 層幾何檢驗與色彩統計 ===")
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
        f.write(' * Pokopia 巴斯光年 (45層氣球版 / Buzz Lightyear Parade Balloon) 3D 方塊建造資料庫 (v4.101.7)\n')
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
