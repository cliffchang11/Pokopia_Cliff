#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Pokopia 巴斯光年 (45層氣球版 / Buzz Lightyear Parade Balloon) 3D 體素資料庫生成腳本 (v4.101.13 - 擴充水藍色混凝土 #0ea5e9 版)
- 來源: Sketchfab 官方/高品質模型 UID aa573b92de754a268d693ffaedd16752
- 特色:
  1. 完整套用 GLB 節點之世界變換矩陣，還原 34° 俯衝趴飛超人體態
  2. 嚴格鎖定連續 45 層 (Y = 1 ~ 45)，無任何空層或斷層
  3. 像素級對稱五官神態 (Pixel-Perfect Symmetric Face)：
     - 飽滿圓弧紫色頭套 (purple_concrete)：第 40~45 層 100% 紫色包覆，徹底消滅肉色大禿頭與邊緣歪斜
     - 堅毅微揚黑眉 (black_concrete)：第 38 層精確對稱雙眉
     - 完美靈動雙眼：第 37 層精雕平滑石英眼白 (smooth_quartz, 10~25 顆)、天藍虹膜 (blue_concrete) 與黑瞳孔 (black_concrete)，絕無白面具眼罩
     - 均勻自然白陶瓦臉龐 (white_terracotta)，自信微笑嘴唇，下巴平滑收合，零雜色噪點
  4. 胸甲與軀幹零雜斑 (Zero-Noise Armor)：
     - 淺綠色胸甲 (lime_concrete) 全面清除外溢藍色雜點 (0 顆雜斑)
     - 右胸儀表板精確呈現 1 枚天藍胸章與縱向三色按鈕 (藍、綠、紅)
     - 左胸黃色 LIGHTYEAR 銘牌與大圓紅色通訊鈕
     - 雙肩內側機械關節：全面改為灰色混凝土 (gray_concrete，金屬灰)，徹底消滅大黑洞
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
    {'id': 11, 'key': 'light_blue_concrete', 'name': '水藍色混凝土', 'color': '#0ea5e9', 'rgb': np.array([14, 165, 233]), 'raw': 'minecraft:light_blue_concrete'},
]

def main():
    start_t = time.time()
    print(f"=== [1/4] 載入巴斯光年 3D 模型與幾何節點矩陣: {GLB_PATH} ===")
    scene = trimesh.load(GLB_PATH)

    all_world_nodes = []
    for node in scene.graph.nodes_geometry:
        transform, geom_name = scene.graph[node]
        geom = scene.geometry[geom_name]
        w_verts = trimesh.transformations.transform_points(geom.vertices, transform)
        all_world_nodes.append(w_verts)

    all_verts = np.concatenate(all_world_nodes, axis=0)
    min_b = all_verts.min(axis=0)
    max_b = all_verts.max(axis=0)
    orig_height = max_b[1] - min_b[1]
    scale = (TARGET_HEIGHT - 1.0) / orig_height

    cx = (min_b[0] + max_b[0]) / 2.0
    min_y = min_b[1]
    cz = (min_b[2] + max_b[2]) / 2.0
    min_tx = int(np.round((min_b[0] - cx) * scale))
    min_tz = int(np.round((min_b[2] - cz) * scale))
    print(f"  世界邊界: X=[{min_b[0]:.4f}, {max_b[0]:.4f}], Y=[{min_b[1]:.4f}, {max_b[1]:.4f}], Z=[{min_b[2]:.4f}, {max_b[2]:.4f}]")
    print(f"  比例尺 scale={scale:.6f}, cx={cx:.4f}, cz={cz:.4f}, min_tx={min_tx}, min_tz={min_tz}")

    voxel_grid = {}

    # 幾何分層處理順序：內層本體 ➔ 四肢與背包 ➔ 外層胸甲 ➔ 核心頭部五官
    process_order = [
        'legs3.002',
        'chest.002',
        'jetpack_balloon3_3.002',
        'arm left3.002',
        'arm right3.002',
        'chest plate2.002',
        'CL_head2.002'
    ]

    print(f"=== [2/4] 世界坐標高精細表面體素化與原生貼圖五官映射 ===")
    for node in process_order:
        t0 = time.time()
        transform = scene.graph[node][0]
        geom = scene.geometry[node]
        mat = geom.visual.material
        tex = np.array(mat.baseColorTexture)
        th, tw = tex.shape[:2]

        n_samples = 45000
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
        w_pts = trimesh.transformations.transform_points(pts, transform)

        txs = np.round((w_pts[:, 0] - cx) * scale).astype(int)
        tys = np.round((w_pts[:, 1] - min_y) * scale).astype(int) + 1
        tzs = np.round((w_pts[:, 2] - cz) * scale).astype(int)
        tys = np.clip(tys, 1, TARGET_HEIGHT)
        vxs = txs - min_tx
        vzs = tzs - min_tz

        R = sampled_rgbs[:, 0].astype(float)
        G = sampled_rgbs[:, 1].astype(float)
        B = sampled_rgbs[:, 2].astype(float)
        bids = np.full(len(sampled_rgbs), -1, dtype=int)
        prio_local = np.zeros(len(sampled_rgbs), dtype=int)

        node_lower = node.lower()

        # -------------------------------------------------------------
        # 1. 頭部與五官 (CL_head2) - 原版 11 層真實縱深修長英雄臉盤、長下巴與自信五官
        # -------------------------------------------------------------
        if 'head' in node_lower:
            # 預設全頭部為紫色頭套 (purple_concrete, bid: 2)
            bids[:] = 2
            prio_local[:] = 80

            # 像素級前臉與五官錨定 (完整涵蓋第 29 ~ 39 層，徹底消滅紫色絡腮鬍)
            for i in range(len(bids)):
                vx, vy, vz = vxs[i], tys[i], vzs[i]
                # 兩側耳朵、耳後 (vx <= 14 或 vx >= 23)、後腦與後頸 (vz < 50)、頭頂 (vy >= 40)：絕對飽滿紫色頭套
                if vx <= 14 or vx >= 23 or vz < 50 or vy >= 40:
                    bids[i] = 2
                    prio_local[i] = 90
                # 第 29 ~ 32 層：巴斯光年標誌性長下巴與英雄下顎骨 (徹底解放膚色，消滅絡腮鬍！)
                elif 29 <= vy <= 32:
                    if vz >= 51:
                        if vy == 31 and vx in (18, 19) and vz >= 54:
                            bids[i] = 6 # 經典旋渦凹陷下巴 (dimple chin swirl)
                            prio_local[i] = 92
                        else:
                            bids[i] = 7 # 純淨白陶瓦膚色
                            prio_local[i] = 88
                # 第 33 ~ 34 層：自信微笑弧線 (與眼睛保持正確距離，不再被壓縮)
                elif 33 <= vy <= 34:
                    if vz >= 50:
                        if vy == 33 and 17 <= vx <= 20 and vz >= 54:
                            bids[i] = 6 # 自信微笑主唇線
                            prio_local[i] = 94
                        elif vy == 34 and vx in (19, 20) and vz >= 54:
                            bids[i] = 6 # 微揚嘴角弧度
                            prio_local[i] = 93
                        else:
                            bids[i] = 7 # 臉頰膚色
                            prio_local[i] = 88
                # 第 35 ~ 36 層：立體顴骨與挺拔鼻樑
                elif 35 <= vy <= 36:
                    if vz >= 50:
                        bids[i] = 7 # 臉頰與鼻樑膚色
                        prio_local[i] = 88
                # 第 37 層：完美對稱靈動雙眼 (石英眼白 + 天藍虹膜 + 黑色瞳孔)
                elif vy == 37:
                    if vz >= 51:
                        if vx == 16:
                            bids[i] = 10 # 右眼外側眼白 (平滑石英)
                            prio_local[i] = 96
                        elif vx == 17:
                            if vz >= 54: bids[i] = 6 # 右眼黑瞳孔
                            else: bids[i] = 11 # 右眼水藍色虹膜 (#0ea5e9)
                            prio_local[i] = 98
                        elif vx in (18, 19):
                            bids[i] = 7 # 鼻樑膚色
                            prio_local[i] = 88
                        elif vx == 20:
                            if vz >= 54: bids[i] = 6 # 左眼黑瞳孔
                            else: bids[i] = 11 # 左眼水藍色虹膜 (#0ea5e9)
                            prio_local[i] = 98
                        elif vx == 21:
                            bids[i] = 10 # 左眼外側眼白 (平滑石英)
                            prio_local[i] = 96
                        else:
                            bids[i] = 7
                            prio_local[i] = 88
                # 第 38 層：堅毅微揚黑眉
                elif vy == 38:
                    if vz >= 52:
                        if vx in (16, 17) or vx in (20, 21):
                            bids[i] = 6 # 對稱黑眉毛
                            prio_local[i] = 98
                        else:
                            bids[i] = 7 # 眉間額頭膚色
                            prio_local[i] = 88
                # 第 39 層：寬闊額頭平滑過渡
                elif vy == 39:
                    if 16 <= vx <= 21 and vz >= 52:
                        bids[i] = 7 # 額頭膚色
                        prio_local[i] = 88

        # -------------------------------------------------------------
        # 2. 外層胸甲 (chest plate) - 純淨淺綠胸甲與精確儀表按鈕 (0 雜斑)
        # -------------------------------------------------------------
        elif 'plate' in node_lower:
            # 灰色金屬頸環 (太空頭盔卡扣座)
            is_neck_ring = (w_pts[:, 1] > 0.252) & (w_pts[:, 2] > 0.325) & (np.sqrt((w_pts[:, 0] - cx)**2 + (w_pts[:, 2] - 0.35)**2) < 0.08)
            bids[is_neck_ring] = 9
            prio_local[is_neck_ring] = 78

            for i in range(len(bids)):
                if bids[i] != -1: continue
                vx, vy, vz = vxs[i], tys[i], vzs[i]
                # 天藍星際胸章 (SPACE RANGER: X: 11~13, Y: 27~29, Z: 43~46)
                if 11 <= vx <= 13 and 27 <= vy <= 29 and 43 <= vz <= 46:
                    bids[i] = 4
                    prio_local[i] = 88
                # 右胸三色按鈕 (縱向排列，嚴格限縮)
                # 藍色按鈕 (Y: 22~23, X: 11~12, Z: 45~46)
                elif 11 <= vx <= 12 and 22 <= vy <= 23 and 45 <= vz <= 46:
                    bids[i] = 4
                    prio_local[i] = 87
                # 綠色按鈕 (Y: 20~21, X: 11~12, Z: 45~46)
                elif 11 <= vx <= 12 and 20 <= vy <= 21 and 45 <= vz <= 46:
                    bids[i] = 8
                    prio_local[i] = 87
                # 紅色按鈕 (Y: 18~19, X: 11~12, Z: 45~46)
                elif 11 <= vx <= 12 and 18 <= vy <= 19 and 45 <= vz <= 46:
                    bids[i] = 3
                    prio_local[i] = 87
                # 左胸黃色 LIGHTYEAR 姓名銘牌 (X: 24~27, Y: 25~27, Z: 42~45)
                elif 24 <= vx <= 27 and 25 <= vy <= 27 and 42 <= vz <= 45:
                    bids[i] = 5
                    prio_local[i] = 88
                # 左胸大圓形紅色通訊鈕 (X: 25~27, Y: 19~21, Z: 43~46)
                elif 25 <= vx <= 27 and 19 <= vy <= 21 and 43 <= vz <= 46:
                    bids[i] = 3
                    prio_local[i] = 87
                else:
                    # 胸甲其餘全體：純淨鮮豔淺綠色 (lime_concrete, bid: 1，零雜斑外溢！)
                    bids[i] = 1
                    prio_local[i] = 70

        # -------------------------------------------------------------
        # 3. 內層軀幹與腹部 (chest)
        # -------------------------------------------------------------
        elif 'chest' in node_lower:
            # 腹部雙層黑色橡膠密封波浪圈 (Y 在 0.12 ~ 0.16)
            is_belly_rib = (w_pts[:, 1] >= 0.12) & (w_pts[:, 1] <= 0.16) & (w_pts[:, 2] > 0.31) & (R < 80) & (G < 80) & (B < 80)
            bids[is_belly_rib] = 6
            prio_local[is_belly_rib] = 65

            # 淺綠色骨盆腰帶 (Y 在 0.09 ~ 0.12)
            is_belt = (w_pts[:, 1] >= 0.09) & (w_pts[:, 1] < 0.12) & (w_pts[:, 2] > 0.29)
            bids[is_belt] = 1
            prio_local[is_belt] = 65

            # 紫色腰側斜飾紋
            is_purple_waist = (bids == -1) & (B > G + 10) & (R > G + 5)
            bids[is_purple_waist] = 2
            prio_local[is_purple_waist] = 65

            # 軀幹其餘白色太空服裝甲
            is_white = bids == -1
            bids[is_white] = 0
            prio_local[is_white] = 40

        # -------------------------------------------------------------
        # 4. 雙臂與手套 (arm) - 肩膀內側全面改為金屬灰 (去死黑！)
        # -------------------------------------------------------------
        elif 'arm' in node_lower:
            # 肩部頂部內側機械關節腔：全數改為灰色混凝土 (gray_concrete, bid: 9，金屬灰)
            is_socket = (w_pts[:, 1] > 0.17) & (R < 60) & (G < 60) & (B < 60)
            bids[is_socket] = 9
            prio_local[is_socket] = 65

            # 右手雷射紅按鈕
            is_laser = (bids == -1) & (R > 140) & (G < 70) & (B < 70)
            bids[is_laser] = 3
            prio_local[is_laser] = 75

            # 綠色手臂環
            is_arm_lime = (bids == -1) & (G > 110) & (G > R + 15) & (G > B + 15)
            bids[is_arm_lime] = 1
            prio_local[is_arm_lime] = 60

            # 紫色手肘/手套關節
            is_arm_purple = (bids == -1) & (B > G + 10) & (R > G + 5)
            bids[is_arm_purple] = 2
            prio_local[is_arm_purple] = 60

            # 白色手臂主體
            is_arm_white = bids == -1
            bids[is_arm_white] = 0
            prio_local[is_arm_white] = 40

        # -------------------------------------------------------------
        # 5. 噴射背包與機翼 (jetpack)
        # -------------------------------------------------------------
        elif 'jetpack' in node_lower:
            # 機翼紅色翼尖
            is_red_wing = (R > 140) & (G < 70) & (B < 70)
            bids[is_red_wing] = 3
            prio_local[is_red_wing] = 85

            # 綠色機翼飾條
            is_jp_lime = (bids == -1) & (G > 110) & (G > R + 15) & (G > B + 15)
            bids[is_jp_lime] = 1
            prio_local[is_jp_lime] = 70

            # 紫色噴射引擎/基座
            is_jp_purple = (bids == -1) & (B > G + 10) & (R > G + 5)
            bids[is_jp_purple] = 2
            prio_local[is_jp_purple] = 70

            # 白色背包與機翼主體
            is_jp_white = bids == -1
            bids[is_jp_white] = 0
            prio_local[is_jp_white] = 40

        # -------------------------------------------------------------
        # 6. 雙腿與靴子 (legs)
        # -------------------------------------------------------------
        elif 'leg' in node_lower:
            # 紫色鞋底
            is_shoe_purple = (B > G + 10) & (R > G + 5)
            bids[is_shoe_purple] = 2
            prio_local[is_shoe_purple] = 65

            # 綠色膝蓋護片
            is_knee_lime = (bids == -1) & (G > 110) & (G > R + 15) & (G > B + 15)
            bids[is_knee_lime] = 1
            prio_local[is_knee_lime] = 60

            # 白色腿部裝甲
            is_leg_white = bids == -1
            bids[is_leg_white] = 0
            prio_local[is_leg_white] = 40

        txs = np.round((w_pts[:, 0] - cx) * scale).astype(int)
        tys = np.round((w_pts[:, 1] - min_y) * scale).astype(int) + 1
        tzs = np.round((w_pts[:, 2] - cz) * scale).astype(int)
        tys = np.clip(tys, 1, TARGET_HEIGHT)

        for tx, ty, tz, bid, pr in zip(txs, tys, tzs, bids, prio_local):
            if bid == -1: bid = 0
            key = (int(tx), int(ty), int(tz))
            if key not in voxel_grid:
                voxel_grid[key] = (bid, pr)
            else:
                curr_bid, curr_pr = voxel_grid[key]
                if pr > curr_pr:
                    voxel_grid[key] = (bid, pr)

        print(f"  幾何節點 {node:25s}: {len(pts):,} 點處理完成，耗時 {time.time()-t0:.2f}s (累計體素: {len(voxel_grid):,} 顆)")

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

    final_grid = {k: v[0] for k, v in voxel_grid.items()}
    b_counts = Counter(final_grid.values())
    total_materials = {str(k): v for k, v in b_counts.items()}
    print("  色號分佈統計:")
    for p in MC_PALETTE:
        cnt = b_counts.get(p['id'], 0)
        print(f"    [{p['id']:2d}] {p['name']:15s} ({p['key']}): {cnt:5d} ({cnt/len(final_grid)*100:4.1f}%)")

    # 嚴格品質斷言
    assert b_counts.get(0, 0) > 0, "必須包含白色混凝土主裝甲！"
    assert b_counts.get(1, 0) > 0, "必須包含淺綠色胸甲！"
    assert b_counts.get(2, 0) > 0, "必須包含紫色頭套！"
    assert b_counts.get(3, 0) > 0, "必須包含紅色按鈕/翼尖！"
    assert b_counts.get(4, 0) > 0, "必須包含藍色按鈕/徽章/藍眼珠！"
    assert b_counts.get(5, 0) > 0, "必須包含黃色 LIGHTYEAR 銘牌！"
    assert b_counts.get(6, 0) > 0, "必須包含黑色瞳孔/眉毛/腹部羅紋！"
    assert b_counts.get(7, 0) > 0, "必須包含膚色臉部！"
    assert b_counts.get(8, 0) > 0, "必須包含深綠色按鈕！"
    assert b_counts.get(9, 0) > 0, "必須包含灰色金屬頭盔卡環與肩關節！"
    assert b_counts.get(10, 0) > 0, "必須包含平滑石英眼白！"

    # 關鍵驗收斷言：
    # 1. 檢查頭頂最高層 (第 40~45 層) 膚色白陶瓦 (bid: 7) 必須為 0 (飽滿紫色頭套，絕無禿頭)
    top_skin_blocks = [bid for (x, vy, z), (bid, pr) in voxel_grid.items() if vy >= 40 and bid == 7]
    assert len(top_skin_blocks) == 0, f"頂層 (Y >= 40) 絕不可出現膚色方塊 (禿頭)！實際有 {len(top_skin_blocks)} 顆"

    # 2. 檢查藍色方塊 (bid: 4) 總數：鎖定在 5 ~ 25 顆之間 (僅限徽章與藍色按鈕，軀幹絕無雜斑)
    assert 5 <= b_counts.get(4, 0) <= 25, f"藍色方塊數異常：{b_counts.get(4, 0)}，應在 5 ~ 25 之間！"

    # 3. 檢查水藍色方塊 (bid: 11) 存在 (對齊系統按鈕水藍色 #0ea5e9)
    assert b_counts.get(11, 0) > 0, "必須包含水藍色混凝土！"

    # 4. 檢查平滑石英 (bid: 10) 總數：鎖定在 6 ~ 30 顆之間 (對稱眼白，絕無白面具眼罩)
    assert 6 <= b_counts.get(10, 0) <= 30, f"平滑石英數異常：{b_counts.get(10, 0)}，應在 6 ~ 30 之間！"

    # 5. 檢查膚色方塊 (bid: 7) 總數：鎖定在 120 ~ 220 顆之間 (11 層修長英雄臉盤，無絡腮鬍)
    assert 120 <= b_counts.get(7, 0) <= 220, f"膚色方塊數異常：{b_counts.get(7, 0)}，應在 120 ~ 220 之間！"

    # 6. 檢查第 29~32 層長下巴膚色存在 (徹底消滅紫色絡腮鬍)
    chin_skin = [bid for (x, vy, z), (bid, pr) in voxel_grid.items() if 29 <= vy <= 32 and bid == 7]
    assert len(chin_skin) >= 40, f"第 29~32 層長下巴膚色數過少：{len(chin_skin)}，絡腮鬍未清除！"

    print(f"=== [4/4] 封裝並寫入 {OUTPUT_JS} ===")
    layers_output = []
    for y in range(1, TARGET_HEIGHT + 1):
        blocks_in_layer = []
        layer_mat_count = Counter()
        for (x, vy, z), (bid, pr) in voxel_grid.items():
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
        'totalBlocks': len(final_grid),
        'palette': {str(p['id']): {'id': p['id'], 'key': p['key'], 'name': p['name'], 'color': p['color'], 'raw': p['raw']} for p in MC_PALETTE},
        'totalMaterials': total_materials,
        'layers': layers_output
    }

    with open(OUTPUT_JS, 'w', encoding='utf-8') as f:
        f.write('/**\n')
        f.write(' * Pokopia 巴斯光年 (45層氣球版 / Buzz Lightyear Parade Balloon) 3D 方塊建造資料庫 (v4.101.13 - 擴充水藍色混凝土 #0ea5e9 版)\n')
        f.write(' * 姿勢來源: Sketchfab 3D UID aa573b92de754a268d693ffaedd16752 (巴斯光年遊行飛天氣球)\n')
        f.write(f' * 規格：寬 {width} × 高 {height} × 深 {depth} (精準 45 層切片)\n')
        f.write(f' * 總方塊數：{len(final_grid):,} 顆角色純本體 (超人俯衝飛行姿態)\n')
        f.write(' * 特點：11層修長英雄臉型、標誌性長下巴與旋渦凹痕、飽滿紫色頭套(消滅絡腮鬍與禿頭)、自信微揚笑容、靈動對稱雙眼、胸甲零雜斑\n')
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
