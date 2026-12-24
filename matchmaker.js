/**
 * Pokopia 室友配對（合住規劃）核心演算法引擎 (v4.101.40)
 * 支援：
 *  - 同環境零衝突分組（每屋最多 4 隻）
 *  - 🧬 優先同進化鏈合住開關 (preferEvolution)
 *  - 兩兩喜歡風格重疊分數計算 (滿分 30/30 · 100%)
 *  - 多標籤「推薦傢俱」反查與命中數排序（附本地物品縮圖）
 *  - 自訂房屋（My Groups）未滿 4 隻補位室友相容度排行
 */
(function (global) {
  'use strict';

  function getTasteSet(prefDb) {
    const tastes = (prefDb && Array.isArray(prefDb.tastes)) ? prefDb.tastes : [];
    return new Set(tastes.map(t => t && t.name).filter(Boolean));
  }

  function getPkmThings(pkm, tasteSet) {
    if (!pkm || !Array.isArray(pkm.favorites)) return [];
    return pkm.favorites.filter(f => f && !tasteSet.has(f));
  }

  function getPkmTaste(pkm, tasteSet) {
    if (!pkm || !Array.isArray(pkm.favorites)) return '';
    return pkm.favorites.find(f => f && tasteSet.has(f)) || '';
  }

  function getEnvKey(envStr) {
    const s = String(envStr || '');
    if (s.includes('明亮')) return 'bright';
    if (s.includes('溫暖')) return 'warm';
    if (s.includes('潮濕')) return 'humid';
    if (s.includes('乾燥')) return 'dry';
    if (s.includes('涼爽')) return 'cool';
    if (s.includes('黑暗')) return 'dark';
    return 'neutral';
  }

  // 建立 564+ 傢俱 -> 對應喜歡風格標籤與本地圖示的反查快取索引
  let _cachedItemIndex = null;
  let _cachedPrefRef = null;

  function buildItemTagIndex(prefDb) {
    if (_cachedItemIndex && _cachedPrefRef === prefDb) return _cachedItemIndex;
    const itemMap = new Map();
    const icons = (prefDb && prefDb.itemIcons) || {};
    const things = (prefDb && Array.isArray(prefDb.things)) ? prefDb.things : [];

    things.forEach(th => {
      if (!th || !th.name || !Array.isArray(th.items)) return;
      th.items.forEach(itemName => {
        if (!itemName) return;
        let entry = itemMap.get(itemName);
        if (!entry) {
          entry = { name: itemName, icon: icons[itemName] || '', tags: new Set() };
          itemMap.set(itemName, entry);
        }
        entry.tags.add(th.name);
      });
    });

    const list = Array.from(itemMap.values());
    _cachedPrefRef = prefDb;
    _cachedItemIndex = list;
    return list;
  }

  function pairOverlapCount(tagsA, tagsB) {
    if (!tagsA || !tagsB || tagsA.length === 0 || tagsB.length === 0) return 0;
    let c = 0;
    for (let i = 0; i < tagsA.length; i++) {
      if (tagsB.includes(tagsA[i])) c++;
    }
    return c;
  }

  // 計算單一房屋組別的相容分數、共同喜好與共同專長
  function scoreGroup(members, tasteSet) {
    const list = Array.isArray(members) ? members.filter(Boolean) : [];
    const n = list.length;
    const thingsPerMember = list.map(p => getPkmThings(p, tasteSet));

    let pairScore = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        pairScore += pairOverlapCount(thingsPerMember[i], thingsPerMember[j]);
      }
    }
    const pairs = (n * (n - 1)) / 2;
    const maxScore = pairs * 5;
    const pct = maxScore > 0 ? Math.round((pairScore / maxScore) * 100) : 100;

    // 統計每個喜歡風格被幾隻室友共享
    const tagCounts = {};
    thingsPerMember.forEach(tags => {
      const seen = new Set();
      tags.forEach(t => {
        if (seen.has(t)) return;
        seen.add(t);
        tagCounts[t] = (tagCounts[t] || 0) + 1;
      });
    });

    // 統計專長與環境一致性
    const specCounts = {};
    const envSet = new Set();
    list.forEach(p => {
      if (p.environment) envSet.add(p.environment);
      const specs = p.specialties || p.abilities || [];
      specs.forEach(s => {
        if (!s) return;
        specCounts[s] = (specCounts[s] || 0) + 1;
      });
    });

    const sharedSpecialties = Object.entries(specCounts)
      .filter(([, cnt]) => cnt >= Math.min(2, n))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hant'))
      .map(([name, count]) => ({ name, count }));

    const envs = Array.from(envSet);
    const environment = envs.length === 1 ? envs[0] : (envs.length > 1 ? '混合環境' : '無指定');
    const envKey = envs.length === 1 ? getEnvKey(envs[0]) : 'mixed';
    const hasEnvConflict = envs.length > 1;

    return {
      score: pairScore,
      maxScore,
      pct,
      tagCounts,
      sharedSpecialties,
      environment,
      envKey,
      hasEnvConflict
    };
  }

  // 計算該屋「推薦傢俱」（單件傢俱同時命中該組多少項共同喜歡風格）
  function getSuggestedItemsForGroup(members, prefDb, limit) {
    const list = Array.isArray(members) ? members.filter(Boolean) : [];
    if (list.length === 0) return [];
    const tasteSet = getTasteSet(prefDb);
    const { tagCounts } = scoreGroup(list, tasteSet);
    const n = list.length;

    // 優先取至少 2 隻室友共享的風格（若組內僅 1 隻或完全無重疊，則退回組內全部風格）
    const sharedTags = Object.keys(tagCounts).filter(t => tagCounts[t] >= 2);
    const targetTags = sharedTags.length > 0 ? sharedTags : Object.keys(tagCounts);
    if (targetTags.length === 0) return [];

    const itemIndex = buildItemTagIndex(prefDb);
    const scored = [];
    for (let i = 0; i < itemIndex.length; i++) {
      const it = itemIndex[i];
      let hitCount = 0;
      let weightedHits = 0;
      const matchedTags = [];
      for (let j = 0; j < targetTags.length; j++) {
        const tag = targetTags[j];
        if (it.tags.has(tag)) {
          hitCount++;
          weightedHits += tagCounts[tag] || 1;
          matchedTags.push(tag);
        }
      }
      if (hitCount > 0) {
        // 優先過濾單一命中但組內有更高命中的情況，全數排序後取前 limit 筆
        scored.push({
          name: it.name,
          icon: it.icon,
          hitCount,
          weightedHits,
          matchedTags
        });
      }
    }

    scored.sort((a, b) =>
      b.hitCount - a.hitCount ||
      b.weightedHits - a.weightedHits ||
      a.name.localeCompare(b.name, 'zh-Hant')
    );

    // 過濾出最有價值的推薦（若存在 >= 2 標籤命中的傢俱，僅保留命中 >= 2 或前 30 筆，避免膨脹成數百筆無差異單標籤項）
    const highValue = scored.filter(x => x.hitCount >= 2);
    const result = (highValue.length >= 5) ? highValue : scored.slice(0, 40);
    return typeof limit === 'number' && limit > 0 ? result.slice(0, limit) : result;
  }

  // 在同一環境內做最佳化分組（支援「優先同進化鏈」開關）
  function partitionEnvironmentBucket(bucket, tasteSet, preferEvolution, maxSize) {
    const tagsById = new Map();
    bucket.forEach(p => tagsById.set(p.id, getPkmThings(p, tasteSet)));

    function crossScore(groupA, groupB) {
      let sum = 0;
      for (let i = 0; i < groupA.length; i++) {
        const tA = tagsById.get(groupA[i].id);
        for (let j = 0; j < groupB.length; j++) {
          sum += pairOverlapCount(tA, tagsById.get(groupB[j].id));
        }
      }
      return sum;
    }

    // 步驟 1：建立初始種子群組
    let clusters = [];
    if (preferEvolution) {
      const byChain = new Map();
      bucket.forEach(p => {
        const cid = p.evoChain != null ? `evo_${p.evoChain}` : `solo_${p.id}`;
        if (!byChain.has(cid)) byChain.set(cid, []);
        byChain.get(cid).push(p);
      });
      byChain.forEach(members => {
        // 若同一環境內某進化鏈超過 4 隻（例如伊布家族），依相容度切為每組 <= maxSize
        if (members.length <= maxSize) {
          clusters.push(members.slice());
        } else {
          const rem = members.slice();
          while (rem.length > 0) {
            const grp = [rem.shift()];
            while (grp.length < maxSize && rem.length > 0) {
              let bestIdx = 0;
              let bestS = -1;
              for (let k = 0; k < rem.length; k++) {
                const s = crossScore(grp, [rem[k]]);
                if (s > bestS) { bestS = s; bestIdx = k; }
              }
              grp.push(rem.splice(bestIdx, 1)[0]);
            }
            clusters.push(grp);
          }
        }
      });
    } else {
      clusters = bucket.map(p => [p]);
    }

    // 步驟 2：貪婪合併群組（維持每個群組 <= maxSize，且不拆散既有的進化鏈種子）
    // 優先合併後平均兩兩重疊分數最高者（同分時優先湊滿 4 隻）
    const finished = [];
    const active = [];
    clusters.forEach(c => {
      if (c.length >= maxSize) finished.push(c);
      else active.push(c);
    });

    while (active.length > 1) {
      let bestI = -1;
      let bestJ = -1;
      let bestMetric = -1;
      let bestRaw = -1;
      let bestNewLen = 0;

      for (let i = 0; i < active.length; i++) {
        const gA = active[i];
        for (let j = i + 1; j < active.length; j++) {
          const gB = active[j];
          const newLen = gA.length + gB.length;
          if (newLen > maxSize) continue;

          const addedScore = crossScore(gA, gB);
          const addedPairs = gA.length * gB.length;
          // 平均每對新增重疊分數（範圍 0..5），再加微幅滿員偏好讓完整 4 人屋更自然
          const avgAdded = addedPairs > 0 ? (addedScore / addedPairs) : 0;
          const fullBonus = newLen === maxSize ? 0.08 : (newLen === 3 ? 0.03 : 0);
          const metric = avgAdded + fullBonus;

          if (
            metric > bestMetric + 1e-9 ||
            (Math.abs(metric - bestMetric) <= 1e-9 && (addedScore > bestRaw || (addedScore === bestRaw && newLen > bestNewLen)))
          ) {
            bestMetric = metric;
            bestRaw = addedScore;
            bestNewLen = newLen;
            bestI = i;
            bestJ = j;
          }
        }
      }

      if (bestI < 0) break;

      const merged = active[bestI].concat(active[bestJ]);
      active.splice(bestJ, 1);
      active.splice(bestI, 1);

      if (merged.length >= maxSize) {
        finished.push(merged);
      } else {
        active.push(merged);
      }
    }

    return finished.concat(active);
  }

  // 產生完整系統推薦分組清單
  function generateSuggestedGroups(pokemons, prefDb, options) {
    const opts = options || {};
    const preferEvolution = opts.preferEvolution !== false;
    const maxSize = opts.maxGroupSize || 4;
    const excludedSet = opts.excludedIds instanceof Set
      ? opts.excludedIds
      : new Set(Array.isArray(opts.excludedIds) ? opts.excludedIds : []);
    const tasteSet = getTasteSet(prefDb);

    const available = (Array.isArray(pokemons) ? pokemons : []).filter(p => p && !excludedSet.has(p.id));
    if (available.length === 0) return [];

    // 依環境分桶（零環境衝突）
    const envBuckets = new Map();
    available.forEach(p => {
      const env = p.environment || '未指定';
      if (!envBuckets.has(env)) envBuckets.set(env, []);
      envBuckets.get(env).push(p);
    });

    const rawGroups = [];
    envBuckets.forEach(bucket => {
      const parts = partitionEnvironmentBucket(bucket, tasteSet, preferEvolution, maxSize);
      parts.forEach(members => {
        // 組內成員依圖鑑順序排序
        members.sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
        const stats = scoreGroup(members, tasteSet);
        rawGroups.push({
          members,
          ...stats
        });
      });
    });

    // 排序：優先高相容度完整組（滿分 30/30 · 100% 置頂），人數多者優先
    rawGroups.sort((a, b) => {
      const aFull = a.members.length >= 2 ? 1 : 0;
      const bFull = b.members.length >= 2 ? 1 : 0;
      if (aFull !== bFull) return bFull - aFull;
      if (b.pct !== a.pct) return b.pct - a.pct;
      if (b.score !== a.score) return b.score - a.score;
      if (b.members.length !== a.members.length) return b.members.length - a.members.length;
      return ((a.members[0] && a.members[0].order) || 9999) - ((b.members[0] && b.members[0].order) || 9999);
    });

    return rawGroups.map((g, idx) => ({
      id: `sg_${idx + 1}`,
      index: idx + 1,
      ...g
    }));
  }

  // 針對「我的房屋」未滿 4 隻的自訂分組，推薦最適合補位的室友
  function suggestRoommatesForGroup(currentMembers, candidatePool, prefDb, options) {
    const opts = options || {};
    const preferEvolution = opts.preferEvolution !== false;
    const limit = opts.limit || 12;
    const query = String(opts.query || '').trim().toLowerCase();
    const tasteSet = getTasteSet(prefDb);
    const curList = Array.isArray(currentMembers) ? currentMembers.filter(Boolean) : [];
    const curIds = new Set(curList.map(p => p.id));
    const curChains = new Set(curList.map(p => p.evoChain).filter(v => v != null));
    const curEnv = curList.length > 0 ? curList[0].environment : null;
    const curTagsList = curList.map(p => getPkmThings(p, tasteSet));

    const results = [];
    (candidatePool || []).forEach(p => {
      if (!p || curIds.has(p.id)) return;
      if (query) {
        const hay = `${p.number || ''} ${p.name || ''} ${p.name_jp || ''} ${p.name_en || ''} ${p.environment || ''}`.toLowerCase();
        if (!hay.includes(query)) return;
      }
      const sameEnv = !curEnv || p.environment === curEnv;
      // 沒搜尋字時預設僅推同環境避免衝突；有搜尋字時允許看到但標記環境是否一致
      if (!query && !sameEnv) return;

      const pTags = getPkmThings(p, tasteSet);
      let addedOverlap = 0;
      for (let i = 0; i < curTagsList.length; i++) {
        addedOverlap += pairOverlapCount(pTags, curTagsList[i]);
      }
      const sameEvo = preferEvolution && p.evoChain != null && curChains.has(p.evoChain);
      const nextStats = scoreGroup(curList.concat([p]), tasteSet);

      results.push({
        pokemon: p,
        sameEnv,
        sameEvo,
        addedOverlap,
        nextScore: nextStats.score,
        nextMaxScore: nextStats.maxScore,
        nextPct: nextStats.pct
      });
    });

    results.sort((a, b) => {
      if (a.sameEnv !== b.sameEnv) return a.sameEnv ? -1 : 1;
      if (a.sameEvo !== b.sameEvo) return a.sameEvo ? -1 : 1;
      if (b.addedOverlap !== a.addedOverlap) return b.addedOverlap - a.addedOverlap;
      if (b.nextPct !== a.nextPct) return b.nextPct - a.nextPct;
      return (a.pokemon.order ?? 9999) - (b.pokemon.order ?? 9999);
    });

    return results.slice(0, limit);
  }

  const API = {
    getTasteSet,
    getPkmThings,
    getPkmTaste,
    getEnvKey,
    buildItemTagIndex,
    scoreGroup,
    getSuggestedItemsForGroup,
    generateSuggestedGroups,
    suggestRoommatesForGroup
  };

  if (typeof global !== 'undefined') global.PokopiaMatchmaker = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
