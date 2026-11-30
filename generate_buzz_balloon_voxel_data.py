#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Pokopia 巴斯光年 (45層氣球版 / Buzz Lightyear Parade Balloon) 3D 體素資料庫生成腳本 (v4.101.9 - 像素級五官與金屬灰版)
- 來源: Sketchfab 官方/高品質模型 UID aa573b92de754a268d693ffaedd16752
- 特色:
  1. 完整套用 GLB 節點之世界變換矩陣，還原 34° 俯衝趴飛超人體態
  2. 嚴格鎖定連續 45 層 (Y = 1 ~ 45)，無任何空層或斷層
  3. 像素級黃金比例對稱五官 (Pixel-Perfect Face Template)：
     - 雙眼結構嚴格對稱：上方微揚黑眉 (black_concrete)，外圈純白眼白 (smooth_quartz)，內圈天藍虹膜 (blue_concrete) 與中心黑瞳孔
     - 徹底杜絕太陽穴藍斑：藍色僅限眼眶內部，太陽穴與額頭為純紫色頭套 (purple_concrete)
     - 臉頰與下巴純淨膚色 (white_terracotta)，絕無下巴孤立黑點
     - 紫色頭套左右對稱完整包裹雙耳與後頸
  4. 清爽金屬灰去死黑 (No-Dead-Black Armor)：
     - 雙肩內側關節全面改為灰色混凝土 (gray_concrete，金屬灰)，徹底消滅刺眼大黑洞
     - 太空頭盔金屬卡圈：灰色混凝土 (gray_concrete)
     - 黑色混凝土嚴格限縮於五官眉眼與腹部細線羅紋
  5. 規整清晰之胸前儀表：
     - 右胸天藍胸章 ＋ 藍/綠/紅三色按鈕
     - 左胸黃色 LIGHTYEAR 銘牌 ＋ 大圓紅通訊鈕
     - 外層胸甲優先於內層軀幹，表面平滑無白色穿模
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
    print(f"  世界邊界: X=[{min_b[0]:.4f}, {max_b[0]:.4f}], Y=[{min_b[1]:.4f}, {max_b[1]:.4f}], Z=[{min_b[2]:.4f}, {max_b[2]:.4f}]")
    print(f"  比例尺 scale={scale:.6f}, cx={cx:.4f}, cz={cz:.4f}")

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

    print(f"=== [2/4] 世界坐標高精細表面體素化與黃金五官雕琢 ===")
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

        R = sampled_rgbs[:, 0].astype(float)
        G = sampled_rgbs[:, 1].astype(float)
        B = sampled_rgbs[:, 2].astype(float)
        bids = np.full(len(sampled_rgbs), -1, dtype=int)
        prio_local = np.zeros(len(sampled_rgbs), dtype=int)

        node_lower = node.lower()

        # -------------------------------------------------------------
        # 1. 頭部與五官 (CL_head2) - 像素級黃金對稱五官雕琢
        # -------------------------------------------------------------
        if 'head' in node_lower:
            is_front = w_pts[:, 2] > 0.38
            dx = w_pts[:, 0] - cx  # 相對臉部對稱中心之水平位移

            # 下巴區域一律純淨膚色，禁止任何黑斑
            is_chin = is_front & (w_pts[:, 1] < 0.252)
            bids[is_chin] = 7
            prio_local[is_chin] = 90

            # 雙眼眼眶核心幾何區間：左右對稱 |dx| 在 0.004 ~ 0.015 之間，高度 Y 在 0.255 ~ 0.272
            is_in_eye_box = is_front & (abs(dx) >= 0.0035) & (abs(dx) <= 0.0155) & (w_pts[:, 1] >= 0.255) & (w_pts[:, 1] <= 0.272)

            # 眉毛：在雙眼眼眶正上方微揚黑線
            is_eyebrow = is_front & (abs(dx) >= 0.0035) & (abs(dx) <= 0.0165) & (w_pts[:, 1] >= 0.270) & (w_pts[:, 1] <= 0.280) & (R < 70) & (G < 70) & (B < 70)
            bids[is_eyebrow] = 6
            prio_local[is_eyebrow] = 95

            # 藍色眼珠 (虹膜)：僅限於眼眶內部核心
            is_blue_eye = is_in_eye_box & (abs(dx) >= 0.006) & (abs(dx) <= 0.012) & (w_pts[:, 1] >= 0.258) & (w_pts[:, 1] <= 0.268) & (B > 95) & (B > R + 10)
            bids[is_blue_eye] = 4
            prio_local[is_blue_eye] = 98

            # 黑瞳孔：眼睛正中心點
            is_pupil = is_in_eye_box & (abs(dx) >= 0.0075) & (abs(dx) <= 0.0105) & (w_pts[:, 1] >= 0.261) & (w_pts[:, 1] <= 0.266) & (R < 60) & (G < 60) & (B < 60)
            bids[is_pupil] = 6
            prio_local[is_pupil] = 99

            # 純白眼白 (平滑石英)：填補眼眶內虹膜四周
            is_sclera = is_in_eye_box & (bids == -1)
            bids[is_sclera] = 10
            prio_local[is_sclera] = 100

            # 臉頰、鼻樑與額頭正面其餘部分：純淨膚色
            is_face = is_front & (bids == -1) & (abs(dx) < 0.017)
            bids[is_face] = 7
            prio_local[is_face] = 90

            # 紫色頭套：包裹後腦、雙耳側與太陽穴 (優先權 80，高於胸甲綠 70)
            is_purple = (bids == -1)
            bids[is_purple] = 2
            prio_local[is_purple] = 80

        # -------------------------------------------------------------
        # 2. 外層胸甲 (chest plate) - 外層優先杜絕白色穿模
        # -------------------------------------------------------------
        elif 'plate' in node_lower:
            # 灰色金屬頸環 (太空頭盔卡扣座)
            is_neck_ring = (w_pts[:, 1] > 0.252) & (w_pts[:, 2] > 0.325) & (np.sqrt((w_pts[:, 0] - cx)**2 + (w_pts[:, 2] - 0.35)**2) < 0.08)
            bids[is_neck_ring] = 9
            prio_local[is_neck_ring] = 78

            # 右胸區域 (巴斯右胸 / 畫面左側: w_pts[:, 0] < cx)
            is_right_chest = (w_pts[:, 0] < cx - 0.003) & (w_pts[:, 1] >= 0.15) & (w_pts[:, 1] <= 0.25) & (w_pts[:, 2] > 0.35)
            # 天藍星際胸章 (SPACE RANGER, Y 較高)
            is_badge = is_right_chest & (w_pts[:, 1] > 0.205) & (B > 110) & (B > R + 15)
            bids[is_badge] = 4
            prio_local[is_badge] = 88

            # 右胸三色按鈕 (Y 較低: 藍、綠、紅)
            is_btns = is_right_chest & (w_pts[:, 1] <= 0.205) & (w_pts[:, 1] >= 0.15)
            is_btn_blue = is_btns & (B > 110) & (B > R + 15)
            bids[is_btn_blue] = 4
            prio_local[is_btn_blue] = 87
            is_btn_green = is_btns & (G > 110) & (G > R + 15) & (G > B + 15)
            bids[is_btn_green] = 8
            prio_local[is_btn_green] = 87
            is_btn_red = is_btns & (R > 120) & (G < 75) & (B < 75)
            bids[is_btn_red] = 3
            prio_local[is_btn_red] = 87

            # 左胸區域 (巴斯左胸 / 畫面右側: w_pts[:, 0] > cx)
            is_left_chest = (w_pts[:, 0] > cx + 0.003) & (w_pts[:, 1] >= 0.14) & (w_pts[:, 1] <= 0.25) & (w_pts[:, 2] > 0.35)
            # 黃色 LIGHTYEAR 姓名銘牌
            is_nameplate = is_left_chest & (w_pts[:, 1] > 0.19) & (R > 120) & (G > 100) & (B < 60)
            bids[is_nameplate] = 5
            prio_local[is_nameplate] = 88
            # 大圓形紅色通訊鈕
            is_big_red = is_left_chest & (w_pts[:, 1] <= 0.19) & (w_pts[:, 1] >= 0.14) & (R > 125) & (G < 75) & (B < 75)
            bids[is_big_red] = 3
            prio_local[is_big_red] = 87

            # 胸甲主體：鮮豔黃綠色 (優先權 70，高於內層白色 40，杜絕穿模！)
            is_lime = (bids == -1) & (G > 80)
            bids[is_lime] = 1
            prio_local[is_lime] = 70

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
        f.write(' * Pokopia 巴斯光年 (45層氣球版 / Buzz Lightyear Parade Balloon) 3D 方塊建造資料庫 (v4.101.9 - 像素級五官與金屬灰版)\n')
        f.write(' * 姿勢來源: Sketchfab 3D UID aa573b92de754a268d693ffaedd16752 (巴斯光年遊行飛天氣球)\n')
        f.write(f' * 規格：寬 {width} × 高 {height} × 深 {depth} (精準 45 層切片)\n')
        f.write(f' * 總方塊數：{len(final_grid):,} 顆角色純本體 (超人俯衝飛行姿態)\n')
        f.write(' * 特點：像素級對稱五官(純白眼白/藍虹膜/黑瞳孔)、肩關節金屬灰去死黑、胸前儀表、腹部細羅紋\n')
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
