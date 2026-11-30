import os
import json
import time
import numpy as np
import trimesh

GLB_PATH = '/home/cliff/Desktop/Pokopia/scratch/buzz_balloon_rip/Buzz_Lightyear_Balloon_3D_Model.glb'
OUTPUT_JS = '/home/cliff/Desktop/Pokopia/buzz_balloon_voxel_data.js'
TARGET_HEIGHT = 45

# Minecraft 建材調色盤 (擴充第 12 號色 pink_terracotta)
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
    {'id': 12, 'key': 'pink_terracotta', 'name': '粉紅陶瓦 (腮紅)', 'color': '#d88088', 'rgb': np.array([216, 128, 136]), 'raw': 'minecraft:pink_terracotta'},
]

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
    scale = (TARGET_HEIGHT - 1) / (max_y - min_y)
    min_tx = int(np.round((all_pts[:, 0].min() - (all_pts[:, 0].min() + all_pts[:, 0].max())/2) * scale))
    min_tz = int(np.round((all_pts[:, 2].min() - (all_pts[:, 2].min() + all_pts[:, 2].max())/2) * scale))
    cx = (all_pts[:, 0].min() + all_pts[:, 0].max()) / 2
    cz = (all_pts[:, 2].min() + all_pts[:, 2].max()) / 2

    # 體素空間 grid: (vx, vy, vz) -> (bid, priority)
    grid = {}

    for node in scene.graph.nodes_geometry:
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
        # 1. 頭部與五官 (CL_head2) - 原版 11 層修長英雄臉盤、長下巴、腮紅、水藍眼珠
        # -------------------------------------------------------------
        if 'head' in node_lower:
            bids[:] = 2
            prio_local[:] = 80

            for i in range(len(bids)):
                vx, vy, vz = vxs[i], tys[i], vzs[i]
                # 第 27 ~ 28 層底座外圈：太空頭盔金屬灰圓環領圈 (Collar Rim)
                if 27 <= vy <= 28 and (vx in (15, 16, 23, 24) or vz in (45, 46, 50, 51)):
                    bids[i] = 9 # 金屬灰 (gray_concrete)
                    prio_local[i] = 95
                # 兩側耳朵、耳後 (vx <= 14 或 vx >= 23)、後腦與後頸 (vz < 50)、頭頂 (vy >= 40)：飽滿紫色頭套
                elif vx <= 14 or vx >= 23 or vz < 50 or vy >= 40:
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
                # 第 33 ~ 34 層：自信微笑弧線與下臉頰微暈腮紅
                elif 33 <= vy <= 34:
                    if vz >= 50:
                        if vy == 33 and 17 <= vx <= 20 and vz >= 54:
                            bids[i] = 6 # 自信微笑主唇線
                            prio_local[i] = 94
                        elif vy == 34 and vx in (19, 20) and vz >= 54:
                            bids[i] = 6 # 微揚嘴角弧度
                            prio_local[i] = 93
                        elif vy == 34 and (vx in (15, 16) or vx in (21, 22)) and vz >= 52:
                            bids[i] = 12 # 臉頰下緣微暈腮紅 (pink_terracotta)
                            prio_local[i] = 91
                        else:
                            bids[i] = 7 # 臉頰膚色
                            prio_local[i] = 88
                # 第 35 ~ 36 層：立體顴骨 (雙頰粉紅腮紅暈染) 與挺拔鼻樑
                elif 35 <= vy <= 36:
                    if vz >= 50:
                        if (vx in (15, 16) or vx in (21, 22)) and vz >= 52:
                            bids[i] = 12 # 粉紅陶瓦 (pink_terracotta, bid: 12)
                            prio_local[i] = 92
                        else:
                            bids[i] = 7 # 臉頰與鼻樑膚色
                            prio_local[i] = 88
                # 第 37 層：完美對稱靈動雙眼 (石英眼白 + 水藍虹膜 + 黑色瞳孔)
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
        # 2. 外層胸甲 (chest plate) - 純淨淺綠胸甲、金屬頸圈與儀表按鈕
        # -------------------------------------------------------------
        elif 'plate' in node_lower:
            for i in range(len(bids)):
                vx, vy, vz = vxs[i], tys[i], vzs[i]
                
                # 太空頭盔底座金屬環 (Collar Rim: 圍繞紫色頸部與下顎，Y in 28~31, Z in 44~49, X in 14~24)
                if 28 <= vy <= 31 and 44 <= vz <= 49 and 14 <= vx <= 24:
                    dist_to_neck = np.sqrt((w_pts[i, 0] - cx)**2 + (w_pts[i, 2] - 0.39)**2)
                    if 0.045 < dist_to_neck < 0.08:
                        bids[i] = 9 # 金屬灰 (gray_concrete)
                        prio_local[i] = 85
                        continue

                # 天藍星際胸章 (SPACE RANGER: X: 11~13, Y: 27~29, Z: 43~46)
                if 11 <= vx <= 13 and 27 <= vy <= 29 and 43 <= vz <= 46:
                    bids[i] = 4
                    prio_local[i] = 88
                # 右胸三色按鈕 (縱向排列，嚴格限縮)
                elif 11 <= vx <= 12 and 22 <= vy <= 23 and 45 <= vz <= 46:
                    bids[i] = 4
                    prio_local[i] = 87
                elif 11 <= vx <= 12 and 20 <= vy <= 21 and 45 <= vz <= 46:
                    bids[i] = 8
                    prio_local[i] = 87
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
                    bids[i] = 1
                    prio_local[i] = 70

        # -------------------------------------------------------------
        # 3. 內層軀幹、腹部與雙肩關節 (chest)
        # -------------------------------------------------------------
        elif 'chest' in node_lower:
            for i in range(len(bids)):
                vx, vy, vz = vxs[i], tys[i], vzs[i]
                
                # 雙肩鉸鏈紫色圓柱鈕 (Purple Shoulder Joint Knobs)
                if (vx <= 11 or vx >= 27) and 22 <= vy <= 28 and 33 <= vz <= 42:
                    bids[i] = 2 # 紫色圓鈕 (purple_concrete)
                    prio_local[i] = 86
                    continue

                # 腹部雙層黑色橡膠密封波浪圈
                if 0.12 <= w_pts[i, 1] <= 0.16 and w_pts[i, 2] > 0.31 and R[i] < 80 and G[i] < 80 and B[i] < 80:
                    bids[i] = 6
                    prio_local[i] = 65
                # 淺綠色骨盆腰帶
                elif 0.09 <= w_pts[i, 1] < 0.12 and w_pts[i, 2] > 0.29:
                    bids[i] = 1
                    prio_local[i] = 65
                # 紫色腰側飾紋
                elif (B[i] > G[i] + 10) and (R[i] > G[i] + 5):
                    bids[i] = 2
                    prio_local[i] = 65
                else:
                    bids[i] = 0
                    prio_local[i] = 40

        # -------------------------------------------------------------
        # 4. 雙臂與手套 (arm)
        # -------------------------------------------------------------
        elif 'arm' in node_lower:
            for i in range(len(bids)):
                vx, vy, vz = vxs[i], tys[i], vzs[i]
                # 雙肩關節交界處：優先保障紫色關節鈕
                if (vx <= 11 or vx >= 27) and 22 <= vy <= 28 and 33 <= vz <= 42:
                    bids[i] = 2 # 紫色關節鈕
                    prio_local[i] = 85
                    continue
                # 肩膀內側機械骨架：灰色混凝土 (金屬灰)
                elif w_pts[i, 1] > 0.17 and R[i] < 60 and G[i] < 60 and B[i] < 60:
                    bids[i] = 9
                    prio_local[i] = 65
                # 右手雷射紅按鈕
                elif R[i] > 140 and G[i] < 70 and B[i] < 70:
                    bids[i] = 3
                    prio_local[i] = 75
                # 綠色手臂環
                elif G[i] > 110 and G[i] > R[i] + 15 and G[i] > B[i] + 15:
                    bids[i] = 1
                    prio_local[i] = 60
                # 紫色手肘/手套關節
                elif B[i] > G[i] + 10 and R[i] > G[i] + 5:
                    bids[i] = 2
                    prio_local[i] = 60
                else:
                    bids[i] = 0
                    prio_local[i] = 40

        # -------------------------------------------------------------
        # 5. 噴射背包與機翼 (jetpack)
        # -------------------------------------------------------------
        elif 'jetpack' in node_lower:
            for i in range(len(bids)):
                if R[i] > 140 and G[i] < 70 and B[i] < 70:
                    bids[i] = 3
                    prio_local[i] = 85
                elif G[i] > 110 and G[i] > R[i] + 15 and G[i] > B[i] + 15:
                    bids[i] = 1
                    prio_local[i] = 70
                elif B[i] > G[i] + 10 and R[i] > G[i] + 5:
                    bids[i] = 2
                    prio_local[i] = 70
                else:
                    bids[i] = 0
                    prio_local[i] = 40

        # -------------------------------------------------------------
        # 6. 雙腿與靴子 (legs)
        # -------------------------------------------------------------
        elif 'leg' in node_lower:
            for i in range(len(bids)):
                if B[i] > G[i] + 10 and R[i] > G[i] + 5:
                    bids[i] = 2
                    prio_local[i] = 65
                elif G[i] > 110 and G[i] > R[i] + 15 and G[i] > B[i] + 15:
                    bids[i] = 1
                    prio_local[i] = 60
                else:
                    bids[i] = 0
                    prio_local[i] = 40

        for i in range(len(bids)):
            bid = bids[i]
            if bid == -1: continue
            coord = (vxs[i], tys[i], vzs[i])
            prio = prio_local[i]
            if coord not in grid or prio > grid[coord][1]:
                grid[coord] = (bid, prio)

    # 構造 45 層切片資料
    layers_data = []
    total_materials = {}
    max_w, max_h, max_l = 0, TARGET_HEIGHT, 0

    for vy in range(1, TARGET_HEIGHT + 1):
        layer_blks = []
        layer_mats = {}
        # 篩選該層所有方塊
        layer_coords = [c for c in grid if c[1] == vy]
        # 按 X, Z 排序
        layer_coords.sort(key=lambda c: (c[0], c[2]))

        for c in layer_coords:
            bid, _ = grid[c]
            bx, bz, bbid = int(c[0]), int(c[2]), int(bid)
            layer_blks.append([bx, bz, bbid])
            layer_mats[str(bbid)] = layer_mats.get(str(bbid), 0) + 1
            total_materials[str(bbid)] = total_materials.get(str(bbid), 0) + 1
            if bx + 1 > max_w: max_w = bx + 1
            if bz + 1 > max_l: max_l = bz + 1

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
 * Pokopia 巴斯光年 (45層氣球版 / Buzz Lightyear Parade Balloon) 3D 方塊建造資料庫 (v4.101.14 - 全新高傳真重構版)
 * 姿勢來源: Sketchfab 3D UID aa573b92de754a268d693ffaedd16752 (巴斯光年遊行飛天氣球)
 * 規格：寬 {max_w} × 高 {max_h} × 深 {max_l} (精準 45 層切片)
 * 總方塊數：{total_blocks:,} 顆角色純本體 (超人俯衝飛行姿態)
 * 特點：
 *   1. 臉部神韻：雙頰粉紅腮紅 (pink_terracotta #d88088)、靈動水藍虹膜 (#0ea5e9)、修長下顎與自信微揚笑容
 *   2. 領圈與頸部：金屬灰圓環領圈 (Collar Rim)、收束紫色頭套頸圈，徹底杜絕肩膀水泥雜塊
 *   3. 雙肩關節：精準還原左右紫色鉸鏈圓鈕 (Purple Shoulder Joint Knobs)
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

    print(f"Generated {OUTPUT_JS} successfully in {time.time() - start_t:.2f}s!")
    print(f"Dimensions: {max_w}x{max_h}x{max_l}, Total Blocks: {total_blocks}")
    print("Materials summary:", total_materials)

if __name__ == '__main__':
    main()

