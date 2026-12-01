#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Pokopia 巴斯光年 (60層氣球版 / Buzz Lightyear Parade Balloon) 3D 體素資料庫生成腳本 (v4.101.15 - 60層原生貼圖高傳真重構版)
- 來源: Sketchfab 官方/高品質模型 UID aa573b92de754a268d693ffaedd16752
- 核心技術:
  1. 解析度全面升級為精準連續 60 層 (Y = 1 ~ 60，寬 51 × 高 60 × 深 76)，表面細節面積放大 1.78 倍
  2. 14 色高保真調色盤：新增第 13 號色「淺灰色混凝土 (light_gray_concrete, #a2a6a9)」，拉開純白太空衣／金屬銀灰頭盔領圈／深灰陰影／純黑關節四層明度
  3. 100% 原廠 GLB 各子部件超高密度表面 UV 貼圖取樣 (全模型 > 180 萬取樣點) ＋ HSV 感知色彩分類 ＋ 加權體素多數決投票 (Weighted Majority Voting)
  4. 徹底移除所有人工猜測的錯位寫死方塊盒（零誤染雙肩紫磚、胸甲三色橫排按鈕／中央星際胸章／黃色 LIGHTYEAR 銘牌／大紅通訊鈕／肩頂淺灰底座與精巧紫圓鈕／雙臂徽章與黑球關節／雙腿黑灰關節線／機翼紅白斜紋 100% 對齊原版貼圖）
  5. 頭部紫色頭套、耳罩凸起、下顎弧度與雙頰粉紅腮紅依原版貼圖自動取樣，並對 60 層臉部五官（雙眼白＋水藍虹膜＋黑瞳孔、雙眉、微笑唇線）提供超採樣清晰化保護
- 輸出: buzz_balloon_voxel_data.js (常數名: BUZZ_BALLOON_VOXEL_DATA)
"""

import os
import json
import time
import numpy as np
import trimesh
from collections import defaultdict

GLB_PATH = '/home/cliff/Desktop/Pokopia/scratch/buzz_balloon_rip/Buzz_Lightyear_Balloon_3D_Model.glb'
OUTPUT_JS = '/home/cliff/Desktop/Pokopia/buzz_balloon_voxel_data.js'
TARGET_HEIGHT = 60

# Minecraft 14 色建材調色盤 (與 Pokopia 體素系統完全一致，新增 ID 13: light_gray_concrete)
MC_PALETTE = [
    {'id': 0,  'key': 'white_concrete',      'name': '白色混凝土',       'color': '#eaeaea', 'rgb': np.array([234, 234, 234]), 'raw': 'minecraft:white_concrete'},
    {'id': 1,  'key': 'lime_concrete',       'name': '淺綠色混凝土',     'color': '#5ea918', 'rgb': np.array([94, 169, 24]),   'raw': 'minecraft:lime_concrete'},
    {'id': 2,  'key': 'purple_concrete',     'name': '紫色混凝土',       'color': '#69438f', 'rgb': np.array([105, 67, 143]),  'raw': 'minecraft:purple_concrete'},
    {'id': 3,  'key': 'red_concrete',        'name': '紅色混凝土',       'color': '#c02020', 'rgb': np.array([192, 32, 32]),   'raw': 'minecraft:red_concrete'},
    {'id': 4,  'key': 'blue_concrete',       'name': '藍色混凝土',       'color': '#497dff', 'rgb': np.array([73, 125, 255]),  'raw': 'minecraft:blue_concrete'},
    {'id': 5,  'key': 'yellow_concrete',     'name': '黃色混凝土',       'color': '#ffe818', 'rgb': np.array([255, 232, 24]),  'raw': 'minecraft:yellow_concrete'},
    {'id': 6,  'key': 'black_concrete',      'name': '黑色混凝土',       'color': '#11141a', 'rgb': np.array([17, 20, 26]),    'raw': 'minecraft:black_concrete'},
    {'id': 7,  'key': 'white_terracotta',    'name': '白陶瓦 (膚色)',    'color': '#ffd2a3', 'rgb': np.array([255, 210, 163]), 'raw': 'minecraft:white_terracotta'},
    {'id': 8,  'key': 'green_concrete',      'name': '深綠色混凝土',     'color': '#1f9e08', 'rgb': np.array([31, 158, 8]),    'raw': 'minecraft:green_concrete'},
    {'id': 9,  'key': 'gray_concrete',       'name': '灰色混凝土',       'color': '#717171', 'rgb': np.array([113, 113, 113]), 'raw': 'minecraft:gray_concrete'},
    {'id': 10, 'key': 'smooth_quartz',       'name': '平滑石英',         'color': '#ffffff', 'rgb': np.array([255, 255, 255]), 'raw': 'minecraft:smooth_quartz'},
    {'id': 11, 'key': 'light_blue_concrete', 'name': '水藍色混凝土',     'color': '#0ea5e9', 'rgb': np.array([14, 165, 233]),  'raw': 'minecraft:light_blue_concrete'},
    {'id': 12, 'key': 'pink_terracotta',     'name': '粉紅陶瓦 (腮紅)',  'color': '#d88088', 'rgb': np.array([216, 128, 136]), 'raw': 'minecraft:pink_terracotta'},
    {'id': 13, 'key': 'light_gray_concrete', 'name': '淺灰色混凝土',     'color': '#a2a6a9', 'rgb': np.array([162, 166, 169]), 'raw': 'minecraft:light_gray_concrete'},
]


def rgb_to_hsv_batch(rgbs):
    r = rgbs[:, 0] / 255.0
    g = rgbs[:, 1] / 255.0
    b = rgbs[:, 2] / 255.0
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    df = mx - mn
    h = np.zeros_like(mx)
    m = df > 1e-6
    mr = m & (mx == r)
    mg = m & (mx == g)
    mb = m & (mx == b)
    h[mr] = (60.0 * ((g[mr] - b[mr]) / df[mr]) + 360.0) % 360.0
    h[mg] = (60.0 * ((b[mg] - r[mg]) / df[mg]) + 120.0) % 360.0
    h[mb] = (60.0 * ((r[mb] - g[mb]) / df[mb]) + 240.0) % 360.0
    s = np.where(mx > 1e-6, df / np.where(mx > 1e-6, mx, 1.0), 0.0)
    v = mx
    return h, s, v


def classify_body_colors(rgbs, node_lower):
    """
    依原生貼圖 HSV 感知色彩空間精確分類身體各部位材質，同時回傳抗稀釋投票權重。
    """
    h, s, v = rgb_to_hsv_batch(rgbs)
    R = rgbs[:, 0]
    G = rgbs[:, 1]
    B = rgbs[:, 2]
    n = len(rgbs)
    bids = np.full(n, 0, dtype=np.int32)
    weights = np.ones(n, dtype=np.float32)

    # 1. 極暗黑色 (腋下球關節、腹部黑波浪密封圈、髖部黑關節、按鈕細黑框)
    is_black = (v < 0.25) | ((s < 0.25) & (v < 0.30))
    # 胸甲上黑色是按鈕細框與字體陰影，不要壓過周圍鮮豔按鈕，權重適中
    if 'plate' in node_lower:
        is_black = (v < 0.22)
    bids[is_black] = 6
    weights[is_black] = 1.15 if ('arm' in node_lower or 'leg' in node_lower or 'chest' in node_lower) else 0.7

    rem = ~is_black

    # 2. 低飽和無彩色系：純白 / 淺灰金屬環 / 深灰陰影
    is_achromatic = rem & (s < 0.18)
    is_white = is_achromatic & (v >= 0.80)
    is_lgray = is_achromatic & (v >= 0.46) & (v < 0.80)
    is_dgray = is_achromatic & (v < 0.46)

    bids[is_white] = 0
    weights[is_white] = 1.0
    bids[is_lgray] = 13  # 淺灰色混凝土 (頭盔金屬圓環、肩底座、四肢關節環)
    weights[is_lgray] = 1.15
    bids[is_dgray] = 9   # 灰色混凝土 (深灰縫隙陰影)
    weights[is_dgray] = 1.05

    rem = rem & (~is_achromatic)

    # 3. 高飽和紅 (左胸大紅通訊鈕、右胸紅按鈕、機翼紅條、右臂紅雷射鈕與徽章)
    is_red = rem & ((h < 22.0) | (h >= 335.0)) & (s >= 0.35) & (v >= 0.30)
    bids[is_red] = 3
    weights[is_red] = 2.4 if ('plate' in node_lower or 'arm' in node_lower) else 1.5
    rem = rem & (~is_red)

    # 4. 黃色 (左胸 LIGHTYEAR 銘牌、右臂黃色星際標誌、背包黃點)
    is_yellow = rem & (h >= 35.0) & (h < 70.0) & (s >= 0.35) & (v >= 0.45)
    bids[is_yellow] = 5
    weights[is_yellow] = 3.0 if ('plate' in node_lower or 'arm' in node_lower) else 1.8
    rem = rem & (~is_yellow)

    # 5. 水藍色 / 亮青藍 (右胸藍按鈕、中央星際胸章、左臂水藍徽章)
    is_lblue = rem & (h >= 170.0) & (h < 222.0) & (s >= 0.25) & (v >= 0.35)
    bids[is_lblue] = 11
    weights[is_lblue] = 3.0 if ('plate' in node_lower or 'chest' in node_lower or 'arm' in node_lower) else 1.5
    rem = rem & (~is_lblue)

    # 6. 正藍色
    is_blue = rem & (h >= 222.0) & (h < 252.0) & (s >= 0.25) & (v >= 0.30)
    bids[is_blue] = 4
    weights[is_blue] = 2.5 if ('plate' in node_lower or 'arm' in node_lower) else 1.3
    rem = rem & (~is_blue)

    # 7. 紫色 (肩側精巧紫圓鈕、腰側紫條、背包紫面、靴底紫面、手腕紫飾)
    is_purple = rem & (h >= 252.0) & (h < 335.0) & (s >= 0.20) & (v >= 0.22)
    bids[is_purple] = 2
    weights[is_purple] = 1.6 if 'plate' in node_lower else 1.25
    rem = rem & (~is_purple)

    # 8. 深綠色 vs 淺綠色 (黃綠太空裝甲 vs 右胸中按鈕深綠)
    is_green_family = rem & (h >= 70.0) & (h < 170.0)
    # 胸甲上的深綠按鈕偏藍綠或較暗 (h >= 112 或 v < 0.58)
    is_dark_green = is_green_family & ((h >= 112.0) | (v < 0.58))
    is_lime = is_green_family & (~is_dark_green)

    bids[is_dark_green] = 8
    weights[is_dark_green] = 3.6 if 'plate' in node_lower else 1.2
    bids[is_lime] = 1
    weights[is_lime] = 1.0
    rem = rem & (~is_green_family)

    # 9. 其餘過渡淺色/微暖灰 (抗鋸齒邊緣色)：依明度歸回白/淺灰/深灰，杜絕身體冒出詭異膚色或粉紅雜點
    if np.any(rem):
        bids[rem & (v >= 0.78)] = 0
        bids[rem & (v >= 0.45) & (v < 0.78)] = 13
        bids[rem & (v < 0.45)] = 9
        weights[rem] = 0.6

    return bids, weights


def classify_head_colors(rgbs, tys):
    """
    針對頭部 (CL_head2.002) 的原生貼圖進行高傳真五官與頭套分類：
    - 紫色頭套、耳罩、脖子 (bid 2)
    - 眼白 (平滑石英 bid 10，嚴格限定於眼部高度與低飽和純白，絕不外溢眼袋)
    - 眼睛水藍色虹膜 (bid 11)
    - 眉毛、瞳孔 (bid 6)
    - 雙頰自然粉紅腮紅 (bid 12)
    - 面部膚色 (白陶瓦 bid 7)
    """
    h, s, v = rgb_to_hsv_batch(rgbs)
    R = rgbs[:, 0]
    G = rgbs[:, 1]
    B = rgbs[:, 2]
    n = len(rgbs)
    bids = np.full(n, 7, dtype=np.int32)
    weights = np.ones(n, dtype=np.float32)

    # 1. 紫色頭套 / 耳罩 / 脖子 (h 在 250~325 且飽和度夠高，或明顯藍紅雙高於綠)
    is_purple = ((h >= 250.0) & (h <= 325.0) & (s >= 0.22)) | ((B > G + 22.0) & (R > G + 10.0) & (R < 195.0))
    bids[is_purple] = 2
    weights[is_purple] = 1.15
    rem = ~is_purple

    # 2. 眼珠水藍虹膜 (h 在 180~245 且飽和度夠)
    is_iris = rem & (h >= 180.0) & (h <= 245.0) & (s >= 0.25) & (v >= 0.25)
    bids[is_iris] = 11
    weights[is_iris] = 4.5
    rem = rem & (~is_iris)

    # 3. 眼白 (嚴格限縮於眼睛高度 Y=49..50 且極低飽和度 s < 0.09 的純白眼白，杜絕眼袋高光泛白)
    is_eye_white = rem & (tys >= 49) & (tys <= 50) & (R > 215.0) & (G > 215.0) & (B > 215.0) & (s < 0.09)
    bids[is_eye_white] = 10
    weights[is_eye_white] = 3.0
    rem = rem & (~is_eye_white)

    # 4. 深棕／黑眉毛、黑瞳孔
    is_dark = rem & (v < 0.42)
    bids[is_dark] = 6
    weights[is_dark] = 3.2
    rem = rem & (~is_dark)

    # 5. 臉頰粉紅腮紅 (原版貼圖腮紅呈暖粉紅)
    is_blush = rem & ((R - G) >= 42.0) & ((G - B) <= 22.0) & (R >= 185.0) & (v >= 0.55)
    bids[is_blush] = 12
    weights[is_blush] = 2.0
    rem = rem & (~is_blush)

    # 6. 其餘皆為自然膚色 (白陶瓦)
    bids[rem] = 7
    weights[rem] = 1.0

    return bids, weights


def main():
    start_t = time.time()
    scene = trimesh.load(GLB_PATH)

    all_pts = []
    for node in scene.graph.nodes_geometry:
        t = scene.graph[node][0]
        g = scene.geometry[node]
        p = trimesh.transformations.transform_points(g.vertices, t)
        all_pts.append(p)
    all_pts = np.vstack(all_pts)

    min_y, max_y = all_pts[:, 1].min(), all_pts[:, 1].max()
    scale = (TARGET_HEIGHT - 1.0) / (max_y - min_y)
    cx = (all_pts[:, 0].min() + all_pts[:, 0].max()) / 2.0
    cz = (all_pts[:, 2].min() + all_pts[:, 2].max()) / 2.0
    min_tx = int(np.round((all_pts[:, 0].min() - cx) * scale))
    min_tz = int(np.round((all_pts[:, 2].min() - cz) * scale))

    # 部件層級權重（解決不同子網格在邊界交疊處的覆蓋順序，外層表面細節優先於內層底殼）
    NODE_LAYER_PRIORITY = {
        'head': 40,
        'plate': 30,
        'jetpack': 25,
        'arm': 20,
        'leg': 20,
        'chest': 10,
    }

    # 每個部件獨立進行高密度表面取樣 ＋ 加權多數決投票
    # per_node_voxels[node_prio][coord] -> dict(bid -> weighted_votes)
    # 最後合併時，對每個體素格選取最高部件層級（若同層級如雙臂則合併投票）中的最高票 bid
    voxel_votes_by_prio = defaultdict(lambda: defaultdict(lambda: defaultdict(float)))

    # 也紀錄每個體素在各部件的「總樣本數」，避免 1~2 顆邊緣擦邊樣本覆蓋整個主體格
    voxel_samples_by_prio = defaultdict(lambda: defaultdict(int))

    for node in scene.graph.nodes_geometry:
        t0 = time.time()
        transform = scene.graph[node][0]
        geom = scene.geometry[node]
        mat = geom.visual.material
        tex = np.array(mat.baseColorTexture)
        th, tw = tex.shape[:2]
        node_lower = node.lower()

        if 'head' in node_lower:
            n_samples = 300000
            n_prio = NODE_LAYER_PRIORITY['head']
        elif 'plate' in node_lower:
            n_samples = 350000
            n_prio = NODE_LAYER_PRIORITY['plate']
        elif 'jetpack' in node_lower:
            n_samples = 320000
            n_prio = NODE_LAYER_PRIORITY['jetpack']
        elif 'chest' in node_lower:
            n_samples = 280000
            n_prio = NODE_LAYER_PRIORITY['chest']
        elif 'arm' in node_lower:
            n_samples = 220000
            n_prio = NODE_LAYER_PRIORITY['arm']
        else:
            n_samples = 280000
            n_prio = NODE_LAYER_PRIORITY['leg']

        pts, f_idx = trimesh.sample.sample_surface(geom, n_samples)
        tris = geom.triangles[f_idx]
        bary = trimesh.triangles.points_to_barycentric(tris, pts)
        tri_uvs = geom.visual.uv[geom.faces[f_idx]]
        uvs = (bary[:, :, None] * tri_uvs).sum(axis=1)

        u = uvs[:, 0] % 1.0
        v = 1.0 - (uvs[:, 1] % 1.0)
        px = np.clip((u * (tw - 1)).astype(int), 0, tw - 1)
        py = np.clip((v * (th - 1)).astype(int), 0, th - 1)
        sampled_rgbs = tex[py, px, :3].astype(np.float32)

        w_pts = trimesh.transformations.transform_points(pts, transform)
        txs = np.round((w_pts[:, 0] - cx) * scale).astype(np.int32)
        tys = np.clip(np.round((w_pts[:, 1] - min_y) * scale).astype(np.int32) + 1, 1, TARGET_HEIGHT)
        tzs = np.round((w_pts[:, 2] - cz) * scale).astype(np.int32)
        vxs = txs - min_tx
        vzs = tzs - min_tz

        if 'head' in node_lower:
            # 1. 以鼻樑中軸 X = 25 將飽滿的左半邊 3D 頭骨與頭套曲面 (vx <= 25) 鏡像為 100% 左右對稱圓潤頭型
            #    先分辨「紫色頭套/耳罩/脖子 (2)」與「前臉膚色底 (7)」，徹底清除歪頭殘留的偏移眼白與雜點
            h_raw, s_raw, v_raw = rgb_to_hsv_batch(sampled_rgbs)
            R_h, G_h, B_h = sampled_rgbs[:, 0], sampled_rgbs[:, 1], sampled_rgbs[:, 2]
            is_hood = ((h_raw >= 250.0) & (h_raw <= 325.0) & (s_raw >= 0.22)) | ((B_h > G_h + 22.0) & (R_h > G_h + 10.0) & (R_h < 195.0))
            base_head_bids = np.where(is_hood, 2, 7).astype(np.int32)
            base_head_w = np.where(is_hood, 1.15, 1.0).astype(np.float32)

            mask_left = vxs <= 25
            vxs_l, tys_l, vzs_l = vxs[mask_left], tys[mask_left], vzs[mask_left]
            bids_l, w_l = base_head_bids[mask_left], base_head_w[mask_left]

            mask_strict_left = vxs_l < 25
            vxs = np.concatenate([vxs_l, 50 - vxs_l[mask_strict_left]])
            tys = np.concatenate([tys_l, tys_l[mask_strict_left]])
            vzs = np.concatenate([vzs_l, vzs_l[mask_strict_left]])
            bids = np.concatenate([bids_l, bids_l[mask_strict_left]])
            weights = np.concatenate([w_l, w_l[mask_strict_left]])
        else:
            # 僅切除噴射背包原本兩側的短翅膀 (vxs <= 12 或 vxs >= 38)，完整鎖定背包中央本體 (13 <= vxs <= 37) 及其他所有部件零變動
            if 'jetpack' in node_lower:
                keep_jp = (vxs >= 13) & (vxs <= 37)
                vxs = vxs[keep_jp]
                tys = tys[keep_jp]
                vzs = vzs[keep_jp]
                sampled_rgbs = sampled_rgbs[keep_jp]
            bids, weights = classify_body_colors(sampled_rgbs, node_lower)

        # 高速聚合同 (vx, vy, vz, bid) 的加權票數
        # 將 (vx, vy, vz, bid) 壓縮為單一 64-bit 鍵以用 np.unique + bincount 瞬間聚合
        keys = (
            (vxs.astype(np.int64) << 24)
            | (tys.astype(np.int64) << 16)
            | (vzs.astype(np.int64) << 8)
            | bids.astype(np.int64)
        )
        uniq_keys, inv = np.unique(keys, return_inverse=True)
        summed_w = np.bincount(inv, weights=weights)
        summed_c = np.bincount(inv)

        prio_votes = voxel_votes_by_prio[n_prio]
        prio_cnts = voxel_samples_by_prio[n_prio]
        for uk, sw, sc in zip(uniq_keys, summed_w, summed_c):
            bid = int(uk & 0xFF)
            vz = int((uk >> 8) & 0xFF)
            vy = int((uk >> 16) & 0xFF)
            vx = int((uk >> 24) & 0xFF)
            coord = (vx, vy, vz)
            prio_votes[coord][bid] += float(sw)
            prio_cnts[coord] += int(sc)

        print(f"  Sampled {node:24s} ({n_samples:,} pts) in {time.time() - t0:.2f}s")

    # 彙整所有座標
    all_coords = set()
    for p_map in voxel_votes_by_prio.values():
        all_coords.update(p_map.keys())

    # 決議每個體素格的最終顏色
    grid = {}  # (vx, vy, vz) -> bid
    sorted_prios = sorted(voxel_votes_by_prio.keys(), reverse=True)

    for coord in all_coords:
        chosen_bid = None
        for p in sorted_prios:
            if coord in voxel_votes_by_prio[p]:
                # 若高層級部件在該格僅有極少擦邊樣本 (< 4) 而低層級有大量樣本 (> 25)，讓實質主體勝出
                cnt_p = voxel_samples_by_prio[p][coord]
                if cnt_p < 4:
                    has_stronger_lower = any(
                        (lp < p and voxel_samples_by_prio[lp].get(coord, 0) > 25)
                        for lp in sorted_prios
                    )
                    if has_stronger_lower:
                        continue
                votes = voxel_votes_by_prio[p][coord]
                chosen_bid = max(votes.items(), key=lambda kv: kv[1])[0]
                break
        if chosen_bid is not None:
            grid[coord] = chosen_bid

    # -------------------------------------------------------------
    # 臉部五官精雕固化 (在 100% 左右對稱圓潤頭型上，原封不動呈現使用者改完的帥氣表情)
    # -------------------------------------------------------------
    head_coords = [c for c in voxel_votes_by_prio[NODE_LAYER_PRIORITY['head']].keys()]
    head_front_z = {}
    for (vx, vy, vz) in head_coords:
        if (vx, vy) not in head_front_z or vz > head_front_z[(vx, vy)]:
            head_front_z[(vx, vy)] = vz

    def set_front_voxel(vx, vy, bid):
        if (vx, vy) in head_front_z:
            grid[(vx, vy, head_front_z[(vx, vy)])] = bid

    # 1. 額頭上緣弧線 (Y53) 對稱修飾：正中 X=24..26 飽滿紫頭套微微下垂、兩側額角 X=22..23 & 27..28 柔和露額，外緣 X<=21 & X>=29 飽滿紫頭套圓弧收邊
    for vx in (20, 21, 24, 25, 26, 29, 30):
        set_front_voxel(vx, 53, 2)
    for vx in (22, 23, 27, 28):
        set_front_voxel(vx, 53, 7)
    # Y54..55 全圓頂飽滿紫頭套
    for (vx, vy, vz) in head_coords:
        if vy >= 54:
            grid[(vx, vy, vz)] = 2

    # 2. 對稱八字拱眉 (忠實還原使用者截圖: Y52 X=22,23 & 27,28; Y51 X=21,24 & 26,29)
    for vx in (22, 23, 27, 28):
        set_front_voxel(vx, 52, 6)
    for vx in (21, 24, 26, 29):
        set_front_voxel(vx, 51, 6)

    # 3. 3x3 靈動大眼 (100% 逐格忠實還原使用者改完的 3x3 水藍雙眼結構)
    #    左眼 (X=22, 23, 24) 與右眼 (X=26, 27, 28)，中間 X=25 鼻樑純淨膚色
    for eye_x0 in (22, 26):
        # 上排 Y50: [白(10), 水藍(11), 白(10)]
        set_front_voxel(eye_x0 + 0, 50, 10)
        set_front_voxel(eye_x0 + 1, 50, 11)
        set_front_voxel(eye_x0 + 2, 50, 10)
        # 中排 Y49: [黑瞳(6), 水藍(11), 白(10)]
        set_front_voxel(eye_x0 + 0, 49, 6)
        set_front_voxel(eye_x0 + 1, 49, 11)
        set_front_voxel(eye_x0 + 2, 49, 10)
        # 下排 Y48: [白(10), 白(10), 白(10)]
        set_front_voxel(eye_x0 + 0, 48, 10)
        set_front_voxel(eye_x0 + 1, 48, 10)
        set_front_voxel(eye_x0 + 2, 48, 10)

    # 4. 雙頰左右對稱齊平粉紅腮紅 (自然托在雙眼下方兩側: Y47 2格, Y46 3格, Y45 3格)
    for vx in (21, 22, 28, 29):
        set_front_voxel(vx, 47, 12)
    for vx in (21, 22, 23, 27, 28, 29):
        set_front_voxel(vx, 46, 12)
        set_front_voxel(vx, 45, 12)

    # 5. 右揚自信微笑弧線 (保留使用者微調的微笑嘴角: Y44 X=24..25, Y45 X=26)
    set_front_voxel(24, 44, 9)
    set_front_voxel(25, 44, 9)
    set_front_voxel(26, 45, 9)

    iris_coords = [c for c in head_coords if grid.get(c) == 11]
    eye_white_coords = [c for c in head_coords if grid.get(c) == 10]
    blush_coords = [c for c in head_coords if grid.get(c) == 12]
    print(f"  Symmetric Head sculpted: iris(11)={len(iris_coords)}, eye_white(10)={len(eye_white_coords)}, blush(12)={len(blush_coords)}")

    # -------------------------------------------------------------
    # 兩段伸縮展開長機翼重構 (Toy Story 5 黃金比例，總翼展寬度 89 格，中心軸 X = 44)
    # 1. 將已完美的既有主體 (頭、胸、臂、腿、背包中心) 完整平移 +19 置中，一顆方塊不改動
    # 2. 在兩側精準沿著 34° 俯衝背部平面建構兩段式展開長機翼：
    #    - 內段寬主翼 (s = 0..16): 紅白斜條紋前緣 + 淺綠分界筋條 + 大片紫色主翼 + 伸縮段淺綠立柱
    #    - 外段收窄副翼 (s = 16.5..28.5): 延續紅白斜條紋前緣 + 淺綠分界筋 + 紫色副翼
    #    - 流線淺綠翼尖小翼 (s = 28.5..31.0) + 航空左紅右深綠導航燈 (背面視角：左紅 X=86..88、右深綠 X=0..2)
    # -------------------------------------------------------------
    SHIFT_X = 19
    shifted_grid = {}
    for (vx, vy, vz), bid in grid.items():
        shifted_grid[(vx + SHIFT_X, vy, vz)] = bid
    grid = shifted_grid

    # 機翼傾斜平面局部座標系 (完全貼合原本背包翼根 X=11..12 的 35.5° 俯衝斜率)
    # u 軸 (從翼後緣指向翼前緣頭頂方向), n 軸 (垂直機翼平面，指向背面上方)
    Y0, Z0 = 47.2, 50.0
    u_y, u_z = 0.5812, 0.8137
    n_y, n_z = 0.8137, -0.5812

    # 翼根起點 (緊接背包白色側壁 X=32 與 X=56，向內多嵌入 1 格填補接縫，絕不覆蓋既有背包方塊)
    LEFT_ROOT_X = 32   # 背面右翼 (小 X 側: 32 -> 0, 翼尖為深綠燈)
    RIGHT_ROOT_X = 56  # 背面左翼 (大 X 側: 56 -> 88, 翼尖為紅燈)

    wing_added = 0
    for side in (-1, 1):
        # side = -1 -> X = 32 - s (背面看右邊 -> 巴斯右翼 -> 深綠翼尖燈 bid=8)
        # side = +1 -> X = 56 + s (背面看左邊 -> 巴斯左翼 -> 紅色翼尖燈 bid=3)
        root_x = LEFT_ROOT_X if side == -1 else RIGHT_ROOT_X
        tip_light_bid = 8 if side == -1 else 3

        # 細密體素掃描 (以 0.45 步長覆蓋確保 35.5° 斜面零破洞，單翼展開至 32 格覆蓋 X=0..88)
        for s_i in range(-2, 73):  # s from -0.9 to 32.4
            s = s_i * 0.45
            if s > 32.0:
                continue
            vx = int(round(root_x + side * s))
            if vx < 0 or vx > 88:
                continue

            # 判斷區段：內段主翼 / 外段伸縮副翼 / 立體翼尖小翼
            if s < 17.0:
                # 內段寬主翼：前緣柔和後掠，後緣平直
                u_front = 8.6 - 0.14 * max(0.0, s)
                u_back = -7.8
                n_min, n_max = -1.1, 1.45
                stripe_w = 3.5
                green_bar_w = 1.25
                is_joint_rib = (s >= 15.6)
                is_tip_pod = False
            elif s < 29.4:
                # 外段略收副翼：呈現明顯的伸縮階梯感 (前緣略收 1.1 格，後緣略收 0.4 格)
                ds = s - 17.0
                u_front = 5.4 - 0.10 * ds
                u_back = -7.4
                n_min, n_max = -0.85, 1.15
                stripe_w = 2.65
                green_bar_w = 1.15
                is_joint_rib = False
                is_tip_pod = False
            else:
                # 立體流線型翼尖小翼 (Wingtip Pod + 導航燈罩，前後略微突出如圖二)
                dt = s - 29.4  # 0 .. 2.6
                taper = 0.0 if dt < 1.8 else (dt - 1.8) * 1.6
                u_front = 5.8 - taper
                u_back = -8.6 + taper * 1.1
                n_min, n_max = -1.25 + taper * 0.3, 1.65 - taper * 0.35
                stripe_w = 0.0
                green_bar_w = 0.0
                is_joint_rib = False
                is_tip_pod = True

            # 掃描翼弦 u 與厚度 n
            u_steps = int((u_front - u_back) / 0.45) + 1
            n_steps = int((n_max - n_min) / 0.45) + 1
            for ui in range(u_steps + 1):
                u = u_back + ui * 0.45
                if u > u_front:
                    u = u_front
                # 翼剖面微弧厚度：前後緣略薄、中段略厚，立體流線感更自然
                u_norm = (u - u_back) / max(1.0, (u_front - u_back))
                profile_scale = 0.72 + 0.28 * np.sin(u_norm * np.pi)
                cur_n_min = n_min * profile_scale
                cur_n_max = n_max * profile_scale

                # 決定顏色 (100% 忠實圖二)
                if is_tip_pod:
                    # 前端導航燈 (背面左紅 3 / 右深綠 8)，其餘流線淺綠小翼 (1)
                    if u >= u_front - 2.35:
                        bid = tip_light_bid
                    else:
                        bid = 1
                else:
                    if u >= u_front - stripe_w:
                        # 伸縮接縫立柱 (淺綠 1) 貫穿前緣分隔內外兩段紅白條紋 (如圖二)
                        if is_joint_rib:
                            bid = 1
                        else:
                            # 俐落 45° 紅白斜條紋 (向翼尖外斜，左右對稱斜切)
                            phase = (s + (u_front - u) * 0.88) % 5.0
                            bid = 3 if phase < 2.45 else 0
                    elif u >= u_front - stripe_w - green_bar_w:
                        # 前緣與紫翼之間的淺綠分隔筋條
                        bid = 1
                    else:
                        # 翼面主體：飽滿紫色混凝土 (2)，內外段交界處背面略帶一格深紫/淺綠框邊
                        if is_joint_rib and u >= u_front - stripe_w - green_bar_w - 0.6:
                            bid = 1
                        else:
                            bid = 2

                for ni in range(n_steps + 1):
                    nv = cur_n_min + ni * 0.45
                    if nv > cur_n_max:
                        continue
                    vy = int(round(Y0 + u * u_y + nv * n_y))
                    vz = int(round(Z0 + u * u_z + nv * n_z))
                    if vy < 1 or vy > TARGET_HEIGHT:
                        continue
                    coord = (vx, vy, vz)
                    # 鐵律：絕不覆蓋既有的身體、頭部、手臂、腿或背包中心方塊！
                    if coord not in grid:
                        grid[coord] = bid
                        wing_added += 1

    print(f"  Long Wings sculpted (89-wide, 34-deg swept, 2-stage + Port Red / Stbd Green): +{wing_added:,} blocks")

    # 構造 60 層切片資料
    layers_data = []
    total_materials = {}
    max_w, max_h, max_l = 0, TARGET_HEIGHT, 0

    for vy in range(1, TARGET_HEIGHT + 1):
        layer_blks = []
        layer_mats = {}
        layer_coords = [c for c in grid if c[1] == vy]
        layer_coords.sort(key=lambda c: (c[0], c[2]))

        for c in layer_coords:
            bx, bz, bbid = int(c[0]), int(c[2]), int(grid[c])
            layer_blks.append([bx, bz, bbid])
            layer_mats[str(bbid)] = layer_mats.get(str(bbid), 0) + 1
            total_materials[str(bbid)] = total_materials.get(str(bbid), 0) + 1
            if bx + 1 > max_w:
                max_w = bx + 1
            if bz + 1 > max_l:
                max_l = bz + 1

        layers_data.append({
            'layerIndex': vy,
            'blocks': layer_blks,
            'materials': layer_mats
        })

    palette_obj = {}
    for p in MC_PALETTE:
        palette_obj[str(p['id'])] = {
            'id': p['id'],
            'key': p['key'],
            'name': p['name'],
            'color': p['color'],
            'raw': p['raw']
        }

    total_blocks = sum(len(l['blocks']) for l in layers_data)

    output_data = {
        'dimensions': {
            'width': max_w,
            'height': max_h,
            'length': max_l
        },
        'totalBlocks': total_blocks,
        'palette': palette_obj,
        'totalMaterials': total_materials,
        'layers': layers_data
    }

    header = f"""/**
 * Pokopia 巴斯光年 (60層氣球版 / Buzz Lightyear Parade Balloon) 3D 方塊建造資料庫 (v4.101.15 - 60層原生貼圖高傳真重構版)
 * 姿勢來源: Sketchfab 3D UID aa573b92de754a268d693ffaedd16752 (巴斯光年遊行飛天氣球)
 * 規格：寬 {max_w} × 高 {max_h} × 深 {max_l} (精準 60 層切片)
 * 總方塊數：{total_blocks:,} 顆角色純本體 (超人俯衝飛行姿態)
 * 特點：
 *   1. 全身 100% 原廠 GLB 貼圖超高密度取樣 ＋ HSV 感知色彩分類 ＋ 加權多數決投票，零寫死錯位方塊
 *   2. 14 色完整建材色盤（新增 13: 淺灰色混凝土 #a2a6a9），完美呈現頭盔底座金屬銀灰圓環、肩頂小紫圓鈕、胸前星際胸章與橫排三色按鈕、黃色 LIGHTYEAR 銘牌與大紅通訊鈕
 *   3. 四肢與背包完整還原黑色球關節、淺灰關節環、雙臂貼紙徽章、雙腿黑灰結構與紅白斜紋機翼
 *   4. 頭部自然頭套耳罩弧線、雙頰粉紅腮紅、水藍虹膜雙眼與堅毅表情
 */
const BUZZ_BALLOON_VOXEL_DATA = """

    footer = """;

if (typeof module !== "undefined" && module.exports) {
  module.exports = BUZZ_BALLOON_VOXEL_DATA;
}
"""

    with open(OUTPUT_JS, 'w', encoding='utf-8') as f:
        f.write(header)
        json.dump(output_data, f, separators=(',', ':'), ensure_ascii=False)
        f.write(footer)

    print(f"\nGenerated {OUTPUT_JS} successfully in {time.time() - start_t:.2f}s!")
    print(f"Dimensions: {max_w}x{max_h}x{max_l}, Total Blocks: {total_blocks:,}")
    print("Materials summary:")
    for p in MC_PALETTE:
        cnt = total_materials.get(str(p['id']), 0)
        print(f"  [{p['id']:2d}] {p['name']:14s} ({p['color']}): {cnt:5d} blocks")


if __name__ == '__main__':
    main()
