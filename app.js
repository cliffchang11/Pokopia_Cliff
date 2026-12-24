/**
 * Pokopia Storage & Habitat Manager Application Controller
 * 全量 367 隻寶可夢 + 高清 Sprite 大頭像 + 本地 LocalStorage 進度控制
 */

(function () {
  'use strict';

  // LocalStorage Keys
  const STORAGE_KEY_CAT = 'pokopia_cat_checked_v1';
  const STORAGE_KEY_PKM = 'pokopia_pkm_checked_v1';
  const STORAGE_KEY_PKM_BUILT = 'pokopia_pkm_built_v1';
  const STORAGE_KEY_BUILD_QUEUE = 'pokopia_build_queue_v1';
  const STORAGE_KEY_HAB = 'pokopia_hab_checked_v1';
  const STORAGE_KEY_BENCH = 'pokopia_bench_overrides_v1';
  const STORAGE_KEY_AUTOFARM = 'pokopia_autofarm_checked_v1';
  const STORAGE_KEY_HUMAN_RECORDS = 'pokopia_human_records_checked_v1';
  const STORAGE_KEY_MATCHMAKER_GROUPS = 'pokopia_matchmaker_groups_v1';
  const STORAGE_KEY_NAV_TAB = 'pokopia_active_tab_v2';
  const STORAGE_KEY_NAV_VIEW = 'pokopia_active_view_v2';
  const STORAGE_KEY_THEME = 'pokopia_theme_v1';
  const STORAGE_KEY_AUTOFARM_AUTHED = 'pokopia_autofarm_authed_v1';
  const STORAGE_KEY_CUSTOM_STORAGE = 'pokopia_custom_boxes_v1';
  const STORAGE_KEY_CUSTOM_VIDEOS = 'pokopia_custom_videos_v1';
  const STORAGE_KEY_CUSTOM_VIDEO_TAGS = 'pokopia_custom_video_tags_v1';
  const STORAGE_KEY_DELETED_VIDEO_TAGS = 'pokopia_deleted_video_tags_v1';
  const STORAGE_KEY_DELETED_VIDEO_IDS = 'pokopia_deleted_video_ids_v1';
  const STORAGE_KEY_VIDEO_PLAYBACK_PROGRESS = 'pokopia_video_progress_v1';
  const STORAGE_KEY_ACTIVE_VIDEO = 'pokopia_active_video_id_v1';
  const STORAGE_KEY_3D_CUR_CHAR = 'pokopia_3d_cur_char_v1';
  const STORAGE_KEY_3D_LAYER_PREFIX = 'pokopia_3d_layer_v1_';
  const STORAGE_KEY_3D_MODE_PREFIX = 'pokopia_3d_mode_v1_';

  function getSaved3DChar() {
    try {
      const v = localStorage.getItem(STORAGE_KEY_3D_CUR_CHAR);
      if (['buzz', 'bulba', 'bulba28', 'bulba28_v2', 'ivysaur', 'ivysaur40', 'ivysaur43', 'venusaur80', 'venusaur80_v2', 'venusaur', 'buzz_balloon'].includes(v)) return v;
    } catch (_) {}
    return 'buzz';
  }

  function getSaved3DLayer(charKey, defaultLayer = 1) {
    try {
      const v = Number(localStorage.getItem(STORAGE_KEY_3D_LAYER_PREFIX + charKey));
      if (!isNaN(v) && v >= 1) return v;
    } catch (_) {}
    return defaultLayer;
  }

  function getSaved3DMode(charKey, defaultMode = 'full') {
    try {
      const v = localStorage.getItem(STORAGE_KEY_3D_MODE_PREFIX + charKey);
      if (['full', 'slice', 'sketchfab'].includes(v)) return v;
    } catch (_) {}
    return defaultMode;
  }

  function save3DState(charKey, layer = null, mode = null) {
    try {
      if (charKey) {
        localStorage.setItem(STORAGE_KEY_3D_CUR_CHAR, charKey);
      }
      if (charKey && layer !== null) {
        localStorage.setItem(STORAGE_KEY_3D_LAYER_PREFIX + charKey, String(layer));
      }
      if (charKey && mode !== null) {
        localStorage.setItem(STORAGE_KEY_3D_MODE_PREFIX + charKey, String(mode));
      }

      // 同步至 Google 雲端帳號
      if (typeof window !== 'undefined' && window.PokopiaFirebase) {
        const u = window.PokopiaFirebase.getCurrentUser();
        if (u) {
          const bpData = {
            curChar: charKey || getSaved3DChar(),
            layers: {
              buzz: getSaved3DLayer('buzz', 1),
              bulba: getSaved3DLayer('bulba', 1),
              bulba28: getSaved3DLayer('bulba28', 1),
              bulba28_v2: getSaved3DLayer('bulba28_v2', 1),
              ivysaur: getSaved3DLayer('ivysaur', 1),
              ivysaur40: getSaved3DLayer('ivysaur40', 1),
              ivysaur43: getSaved3DLayer('ivysaur43', 1),
              venusaur80: getSaved3DLayer('venusaur80', 1),
              venusaur80_v2: getSaved3DLayer('venusaur80_v2', 1),
              venusaur: getSaved3DLayer('venusaur', 1),
              buzz_balloon: getSaved3DLayer('buzz_balloon', 1)
            }
          };
          if (charKey && layer !== null) bpData.layers[charKey] = layer;
          window.PokopiaFirebase.debouncedSave(u.uid, { blueprint3D: bpData });
        }
      }
    } catch (_) {}
  }

  // 我的收納盒預設初始箱號配置 (6 個預設收納盒，使用者可自由增刪與修改)
  const DEFAULT_CUSTOM_BOXES = [
    { id: 'box_1', no: '01', name: '食材與烹飪', items: ['甜甜蜜', '小麥', '番茄'] },
    { id: 'box_2', no: '02', name: '木材與纖維', items: ['結實的樹枝', '小圓木', '木材'] },
    { id: 'box_3', no: '03', name: '石材與黏土', items: ['石頭', '磚塊', '軟塌塌黏土'] },
    { id: 'box_4', no: '04', name: '礦石與金屬', items: ['鐵', '銅', '金子'] },
    { id: 'box_5', no: '05', name: '海洋與素材', items: ['海玻璃碎片', '貝殼', '線團'] },
    { id: 'box_6', no: '06', name: '稀有與特殊', items: ['水晶碎片', '寶可金屬碎片', '發光蘑菇'] }
  ];

  // 終局農場與自訂收納限定授權 Email (僅 cliff210689cliff@gmail.com 具備存取權限)
  const AUTOFARM_ALLOWED_EMAIL = 'cliff210689cliff@gmail.com';

  // Fallback SVG Badge for sprite images
  const FALLBACK_SPRITE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 24 24' fill='%230284c7'><circle cx='12' cy='12' r='10' fill-opacity='0.15' stroke='%230284c7' stroke-width='2'/><text x='12' y='16' font-size='12' text-anchor='middle' fill='%230284c7'>🐾</text></svg>";

  // Determine initial navigation state from URL hash or LocalStorage
  const initialNav = getInitialNavState();
  const initialTheme = getInitialTheme();

  // Apply theme immediately to prevent flash
  document.documentElement.setAttribute('data-theme', initialTheme);

  // 52poke 官方專長圖示對應 (33 種官方專長)
  const SPECIALTY_ICONS = {
    '栽培': '🌱',
    '點火': '🔥',
    '滋潤': '💧',
    '飛翔': '🍃',
    '伐木': '🪵',
    '找東西': '🔍',
    '亂撒': '📦',
    '交易': '💼',
    '發電': '⚡',
    '帶動氣氛': '📣',
    '建造': '🔨',
    '分類': '📂',
    '碾壓': '🪨',
    '重踏': '🐾',
    '瞬間移動': '🌀',
    '回收利用': '♻️',
    '擦亮': '✨',
    '時尚': '🎀',
    '收納': '🗃️',
    '爆炸': '💥',
    '收藏家': '💎',
    '哈欠': '🥱',
    '鑑定': '🔎',
    '變身': '🎭',
    '採蜜': '🍯',
    '夢島': '🏝️',
    '發光': '💡',
    '貪喫鬼': '🍖',
    '彩繪': '🎨',
    'DJ': '🎧',
    '開派對': '🎉',
    '稀有物': '🌟',
    '工匠': '🛠️',
    '不明': '❓'
  };

  // 環境中英對照映射表 (解決按鈕英文與資料庫中文環境匹對問題)
  const ENV_FILTER_MAP = {
    'Bright': '明亮',
    'Warm': '溫暖',
    'Humid': '潮濕',
    'Dry': '乾燥',
    'Cool': '涼爽',
    'Dark': '黑暗',
    'env-Bright': '明亮',
    'env-Warm': '溫暖',
    'env-Humid': '潮濕',
    'env-Dry': '乾燥',
    'env-Cool': '涼爽',
    'env-Dark': '黑暗'
  };

  // Application State
  const state = {
    currentTab: initialNav.tab,   // 'storage' | 'habitat' | 'habitatCatalog'
    currentView: initialNav.view, // 'card' | 'table'
    currentTheme: initialTheme,   // 'light' | 'dark'
    searchQuery: '',
    selectedEnvFilter: 'env-all',
    selectedSpecialtyFilter: 'all',
    selectedUnlockFilter: 'all',
    selectedBuiltFilter: 'all',   // 'all' | 'built' | 'unbuilt'
    selectedRegionFilter: 'all',
    buildSelectMode: false,
    buildQueue: (function() {
      const saved = loadProgress(STORAGE_KEY_BUILD_QUEUE, null);
      return Array.isArray(saved) ? saved.filter(id => typeof id === 'string' && id.trim()) : [];
    })(),
    selectedPkmCategory: 'all',   // 'all' | 'main' | 'event' | 'underwater' | 'dazzling'
    selectedHabCategory: 'all',   // 'all' | 'main' | 'event' | 'underwater' | 'dazzling'
    catChecked: loadProgress(STORAGE_KEY_CAT),
    pkmChecked: loadProgress(STORAGE_KEY_PKM),
    pkmBuilt: loadProgress(STORAGE_KEY_PKM_BUILT) || {},
    habChecked: loadProgress(STORAGE_KEY_HAB),
    benchOverrides: loadProgress(STORAGE_KEY_BENCH),
    autoFarmChecked: loadProgress(STORAGE_KEY_AUTOFARM) || {},
    humanRecordsChecked: loadProgress(STORAGE_KEY_HUMAN_RECORDS) || {},
    matchmakerGroups: (function() {
      const saved = loadProgress(STORAGE_KEY_MATCHMAKER_GROUPS, null);
      return Array.isArray(saved) ? saved.filter(g => g && g.id && Array.isArray(g.memberIds)) : [];
    })(),
    mmPreferEvo: true,
    mmScope: 'all',          // 'all' | 'unbuilt' | 'unlocked'
    mmRegionFilter: 'all',   // 'all' | regionId | 'unassigned'
    mmRegionMode: 'local',   // 'local' (同區重配) | 'cross' (跨區找組)
    mmEnvFilter: 'all',
    mmSpecFilter: 'all',
    mmVisibleLimit: 24,
    mmExpandedItems: {},
    mmCardDrawers: {},       // { [cardKey]: { tabType: 'combo'|'env'|'thing'|'taste', tabKey: string } }
    mmActivePickerGroupId: null,
    mmPickerQuery: '',
    mmMyGroupsCollapsed: false,
    mmSuggestedCollapsed: false,
    customBoxes: (function() {
      const saved = loadProgress(STORAGE_KEY_CUSTOM_STORAGE, null);
      return (Array.isArray(saved) && saved.length > 0) ? saved : JSON.parse(JSON.stringify(DEFAULT_CUSTOM_BOXES));
    })(),
    activeTraySearch: '',
    activeTrayCategory: 'all',
    reverseSearchItem: '',
    prefTab: 'tastes',            // 'tastes' | 'environments' | 'things' | 'items'
    prefSearch: '',
    prefItemCat: '材料',
    regionAssignments: (function() {
      const saved = loadProgress('pokopia_region_assignments', null);
      const regData = (window.POKOPIA_REGION_DATA && window.POKOPIA_REGION_DATA.regions) || [];
      if (saved && typeof saved === 'object') {
        const assignedElsewhere = new Set();
        Object.values(saved).forEach(list => {
          if (Array.isArray(list)) list.forEach(id => assignedElsewhere.add(id));
        });
        let addedNewRegion = false;
        regData.forEach(r => {
          if (!Array.isArray(saved[r.id])) {
            saved[r.id] = (r.defaultPokemonIds || []).filter(id => !assignedElsewhere.has(id));
            addedNewRegion = true;
          }
        });
        if (addedNewRegion) {
          try { localStorage.setItem('pokopia_region_assignments', JSON.stringify(saved)); } catch (e) {}
        }
        return saved;
      }
      const initial = {};
      regData.forEach(r => {
        initial[r.id] = [...(r.defaultPokemonIds || [])];
      });
      return initial;
    })(),
    activeAssignRegionId: null,
    customVideos: (function() {
      const saved = loadProgress(STORAGE_KEY_CUSTOM_VIDEOS, null);
      const defaults = (window.POKOPIA_DEFAULT_VIDEOS || []);
      const deletedIds = new Set(loadProgress(STORAGE_KEY_DELETED_VIDEO_IDS, []));

      // 若為全新裝置，載入預設影片（過濾黑名單）
      if (!Array.isArray(saved) || saved.length === 0) {
        return JSON.parse(JSON.stringify(defaults.filter(d => !deletedIds.has(d.id))));
      }

      // 平滑遷移舊資料標籤（將「建築造景」自動轉為「建築」）
      const list = saved.map(v => {
        if (v && Array.isArray(v.tags)) {
          const newTags = v.tags.map(t => t === '建築造景' ? '建築' : t);
          return { ...v, tags: Array.from(new Set(newTags)) };
        }
        return v;
      });

      const existingIds = new Set(list.map(v => v.id));
      defaults.forEach(def => {
        // 關鍵防復活：命中 deletedIds 黑名單的影片絕不自動增補
        if (def && def.id && !existingIds.has(def.id) && !deletedIds.has(def.id)) {
          list.push(JSON.parse(JSON.stringify(def)));
          existingIds.add(def.id);
        }
      });
      return list;
    })(),
    customVideoTags: (function() {
      const saved = loadProgress(STORAGE_KEY_CUSTOM_VIDEO_TAGS, null);
      if (Array.isArray(saved)) {
        // 平滑遷移標籤庫中的「建築造景」為「建築」
        const migrated = saved.map(t => t === '建築造景' ? '建築' : t);
        return Array.from(new Set(migrated));
      }
      const defaultTags = (window.POKOPIA_DEFAULT_TAGS || ['建築', '終局農場', '環境等級', '自動化', '資源收集', '傢俱攻略']);
      return defaultTags.filter(t => t !== '全部' && t !== '我的自訂');
    })(),
    deletedVideoTags: (function() {
      const saved = loadProgress(STORAGE_KEY_DELETED_VIDEO_TAGS, null);
      return (Array.isArray(saved)) ? saved : [];
    })(),
    deletedVideoIds: (function() {
      const saved = loadProgress(STORAGE_KEY_DELETED_VIDEO_IDS, null);
      return (Array.isArray(saved)) ? saved : [];
    })(),
    videoProgress: (function() {
      const saved = loadProgress(STORAGE_KEY_VIDEO_PLAYBACK_PROGRESS, null);
      return (saved && typeof saved === 'object' && !Array.isArray(saved)) ? saved : {};
    })(),
    currentVideoId: (function() {
      const saved = loadProgress(STORAGE_KEY_ACTIVE_VIDEO, null);
      return (typeof saved === 'string' && saved.trim()) ? saved.trim() : null;
    })(),
    selectedVideoTag: '全部',
    litterMode: 'material', // 'material' | 'pokemon'
    litterUnlockedOnly: false,
    hrViewMode: 'card', // 'card' | 'table'
    hrRegion: 'all',
    hrType: 'all',
    hrRewardOnly: false,
    hrPhotoOnly: false,
    hrStatus: 'all',
    isStaggerAnim: true
  };

  // DOM Elements Cache
  const DOM = {
    btnScrollTop: document.getElementById('btnScrollTop'),
    floatingBackBtn: document.getElementById('floatingBackBtn'),
    btnTocMenu: document.getElementById('btnTocMenu'),
    tocDropdown: document.getElementById('tocDropdown'),
    tabStorage: document.getElementById('tabStorage'),
    tabHabitat: document.getElementById('tabHabitat'),
    tabHabitatCatalog: document.getElementById('tabHabitatCatalog'),
    tabMatchmaker: document.getElementById('tabMatchmaker'),
    tabLitter: document.getElementById('tabLitter'),
    tabHumanRecords: document.getElementById('tabHumanRecords'),
    tabRecipe: document.getElementById('tabRecipe'),
    tabPreferences: document.getElementById('tabPreferences'),
    tabAutoFarm: document.getElementById('tabAutoFarm'),
    tabCustomStorage: document.getElementById('tabCustomStorage'),
    tabVideo: document.getElementById('tabVideo'),
    tabBuzz3d: document.getElementById('tabBuzz3d'),
    btnAutoFarmNav: document.getElementById('btnAutoFarmNav'),
    btnCustomStorageNav: document.getElementById('btnCustomStorageNav'),
    btnVideoNav: document.getElementById('btnVideoNav'),
    btnBuzz3dNav: document.getElementById('btnBuzz3dNav'),
    autoFarmSection: document.getElementById('autoFarmSection'),
    customStorageSection: document.getElementById('customStorageSection'),
    preferencesSection: document.getElementById('preferencesSection'),
    videoSection: document.getElementById('videoSection'),
    buzz3dSection: document.getElementById('buzz3dSection'),
    buzz3dIframe: document.getElementById('buzz3dIframe'),
    btnSubBuzz: document.getElementById('btnSubBuzz'),
    btnSubBulba: document.getElementById('btnSubBulba'),
    paneBuzz: document.getElementById('paneBuzz'),
    paneBulba: document.getElementById('paneBulba'),
    btnBuzzModeFull: document.getElementById('btnBuzzModeFull'),
    btnBuzzModeSlice: document.getElementById('btnBuzzModeSlice'),
    btnBuzzModeSketchfab: document.getElementById('btnBuzzModeSketchfab'),
    buzz3dCanvasWrap: document.getElementById('buzz3dCanvasWrap'),
    buzz3dCanvas: document.getElementById('buzz3dCanvas'),
    buzz3dIframeWrap: document.getElementById('buzz3dIframeWrap'),
    buzzSliceCard: document.getElementById('buzzSliceCard'),
    buzzLayerBadge: document.getElementById('buzzLayerBadge'),
    buzzLayerBlockCount: document.getElementById('buzzLayerBlockCount'),
    btnBuzzPrevLayer: document.getElementById('btnBuzzPrevLayer'),
    btnBuzzNextLayer: document.getElementById('btnBuzzNextLayer'),
    buzzLayerSlider: document.getElementById('buzzLayerSlider'),
    buzzVoxelGrid: document.getElementById('buzzVoxelGrid'),
    buzzDimTop: document.getElementById('buzzDimTop'),
    buzzDimRight: document.getElementById('buzzDimRight'),
    buzzHoverTooltip: document.getElementById('buzzHoverTooltip'),
    buzzTooltipColor: document.getElementById('buzzTooltipColor'),
    buzzTooltipText: document.getElementById('buzzTooltipText'),
    buzzMatTypesCount: document.getElementById('buzzMatTypesCount'),
    buzzMatList: document.getElementById('buzzMatList'),
    btnBuzzZoomIn: document.getElementById('btnBuzzZoomIn'),
    btnBuzzZoomOut: document.getElementById('btnBuzzZoomOut'),
    btnBuzzZoomReset: document.getElementById('btnBuzzZoomReset'),
    btnBulbaModeFull: document.getElementById('btnBulbaModeFull'),
    btnBulbaModeSlice: document.getElementById('btnBulbaModeSlice'),
    bulba3dCanvas: document.getElementById('bulba3dCanvas'),
    bulbaLayerBadge: document.getElementById('bulbaLayerBadge'),
    bulbaLayerBlockCount: document.getElementById('bulbaLayerBlockCount'),
    btnBulbaPrevLayer: document.getElementById('btnBulbaPrevLayer'),
    btnBulbaNextLayer: document.getElementById('btnBulbaNextLayer'),
    bulbaLayerSlider: document.getElementById('bulbaLayerSlider'),
    bulbaVoxelGrid: document.getElementById('bulbaVoxelGrid'),
    bulbaDimTop: document.getElementById('bulbaDimTop'),
    bulbaDimRight: document.getElementById('bulbaDimRight'),
    bulbaHoverTooltip: document.getElementById('bulbaHoverTooltip'),
    bulbaTooltipColor: document.getElementById('bulbaTooltipColor'),
    bulbaTooltipText: document.getElementById('bulbaTooltipText'),
    bulbaMatTypesCount: document.getElementById('bulbaMatTypesCount'),
    bulbaMatList: document.getElementById('bulbaMatList'),
    btnBulbaZoomIn: document.getElementById('btnBulbaZoomIn'),
    btnBulbaZoomOut: document.getElementById('btnBulbaZoomOut'),
    btnBulbaZoomReset: document.getElementById('btnBulbaZoomReset'),
    btnSubBulba28: document.getElementById('btnSubBulba28'),
    btnSubBulba28V2: document.getElementById('btnSubBulba28V2'),
    paneBulba28: document.getElementById('paneBulba28'),
    paneBulba28V2: document.getElementById('paneBulba28V2'),
    btnBulba28ModeFull: document.getElementById('btnBulba28ModeFull'),
    btnBulba28V2ModeFull: document.getElementById('btnBulba28V2ModeFull'),
    btnBulba28ModeSlice: document.getElementById('btnBulba28ModeSlice'),
    btnBulba28V2ModeSlice: document.getElementById('btnBulba28V2ModeSlice'),
    bulba28_3dCanvasWrap: document.getElementById('bulba28_3dCanvasWrap'),
    bulba28V2_3dCanvasWrap: document.getElementById('bulba28V2_3dCanvasWrap'),
    bulba28_3dCanvas: document.getElementById('bulba28_3dCanvas'),
    bulba28V2_3dCanvas: document.getElementById('bulba28V2_3dCanvas'),
    bulba28SliceCard: document.getElementById('bulba28SliceCard'),
    bulba28V2SliceCard: document.getElementById('bulba28V2SliceCard'),
    bulba28LayerBadge: document.getElementById('bulba28LayerBadge'),
    bulba28V2LayerBadge: document.getElementById('bulba28V2LayerBadge'),
    bulba28LayerBlockCount: document.getElementById('bulba28LayerBlockCount'),
    bulba28V2LayerBlockCount: document.getElementById('bulba28V2LayerBlockCount'),
    btnBulba28PrevLayer: document.getElementById('btnBulba28PrevLayer'),
    btnBulba28V2PrevLayer: document.getElementById('btnBulba28V2PrevLayer'),
    btnBulba28NextLayer: document.getElementById('btnBulba28NextLayer'),
    btnBulba28V2NextLayer: document.getElementById('btnBulba28V2NextLayer'),
    bulba28LayerSlider: document.getElementById('bulba28LayerSlider'),
    bulba28V2LayerSlider: document.getElementById('bulba28V2LayerSlider'),
    bulba28VoxelGrid: document.getElementById('bulba28VoxelGrid'),
    bulba28V2VoxelGrid: document.getElementById('bulba28V2VoxelGrid'),
    bulba28DimTop: document.getElementById('bulba28DimTop'),
    bulba28V2DimTop: document.getElementById('bulba28V2DimTop'),
    bulba28DimRight: document.getElementById('bulba28DimRight'),
    bulba28V2DimRight: document.getElementById('bulba28V2DimRight'),
    bulba28HoverTooltip: document.getElementById('bulba28HoverTooltip'),
    bulba28V2HoverTooltip: document.getElementById('bulba28V2HoverTooltip'),
    bulba28TooltipColor: document.getElementById('bulba28TooltipColor'),
    bulba28V2TooltipColor: document.getElementById('bulba28V2TooltipColor'),
    bulba28TooltipText: document.getElementById('bulba28TooltipText'),
    bulba28V2TooltipText: document.getElementById('bulba28V2TooltipText'),
    bulba28MatTypesCount: document.getElementById('bulba28MatTypesCount'),
    bulba28V2MatTypesCount: document.getElementById('bulba28V2MatTypesCount'),
    bulba28MatList: document.getElementById('bulba28MatList'),
    bulba28V2MatList: document.getElementById('bulba28V2MatList'),
    btnBulba28ZoomIn: document.getElementById('btnBulba28ZoomIn'),
    btnBulba28V2ZoomIn: document.getElementById('btnBulba28V2ZoomIn'),
    btnBulba28ZoomOut: document.getElementById('btnBulba28ZoomOut'),
    btnBulba28V2ZoomOut: document.getElementById('btnBulba28V2ZoomOut'),
    btnBulba28ZoomReset: document.getElementById('btnBulba28ZoomReset'),
    btnBulba28V2ZoomReset: document.getElementById('btnBulba28V2ZoomReset'),
    btnSubIvysaur40: document.getElementById('btnSubIvysaur40'),
    paneIvysaur40: document.getElementById('paneIvysaur40'),
    btnIvysaur40ModeFull: document.getElementById('btnIvysaur40ModeFull'),
    btnIvysaur40ModeSlice: document.getElementById('btnIvysaur40ModeSlice'),
    ivysaur40_3dCanvasWrap: document.getElementById('ivysaur40_3dCanvasWrap'),
    ivysaur40_3dCanvas: document.getElementById('ivysaur40_3dCanvas'),
    ivysaur40SliceCard: document.getElementById('ivysaur40SliceCard'),
    ivysaur40LayerBadge: document.getElementById('ivysaur40LayerBadge'),
    ivysaur40LayerBlockCount: document.getElementById('ivysaur40LayerBlockCount'),
    btnIvysaur40PrevLayer: document.getElementById('btnIvysaur40PrevLayer'),
    btnIvysaur40NextLayer: document.getElementById('btnIvysaur40NextLayer'),
    ivysaur40LayerSlider: document.getElementById('ivysaur40LayerSlider'),
    ivysaur40VoxelGrid: document.getElementById('ivysaur40VoxelGrid'),
    ivysaur40DimTop: document.getElementById('ivysaur40DimTop'),
    ivysaur40DimRight: document.getElementById('ivysaur40DimRight'),
    ivysaur40HoverTooltip: document.getElementById('ivysaur40HoverTooltip'),
    ivysaur40TooltipColor: document.getElementById('ivysaur40TooltipColor'),
    ivysaur40TooltipText: document.getElementById('ivysaur40TooltipText'),
    ivysaur40MatTypesCount: document.getElementById('ivysaur40MatTypesCount'),
    ivysaur40MatList: document.getElementById('ivysaur40MatList'),
    btnIvysaur40ZoomIn: document.getElementById('btnIvysaur40ZoomIn'),
    btnIvysaur40ZoomOut: document.getElementById('btnIvysaur40ZoomOut'),
    btnIvysaur40ZoomReset: document.getElementById('btnIvysaur40ZoomReset'),
    // 相容別名
    btnSubIvysaur43: document.getElementById('btnSubIvysaur40') || document.getElementById('btnSubIvysaur43'),
    paneIvysaur43: document.getElementById('paneIvysaur40') || document.getElementById('paneIvysaur43'),
    btnSubIvysaur: document.getElementById('btnSubIvysaur'),
    paneIvysaur: document.getElementById('paneIvysaur'),
    btnIvysaurModeFull: document.getElementById('btnIvysaurModeFull'),
    btnIvysaurModeSlice: document.getElementById('btnIvysaurModeSlice'),
    btnIvysaurModeSketchfab: document.getElementById('btnIvysaurModeSketchfab'),
    ivysaur3dCanvasWrap: document.getElementById('ivysaur3dCanvasWrap'),
    ivysaur3dCanvas: document.getElementById('ivysaur3dCanvas'),
    ivysaur3dIframeWrap: document.getElementById('ivysaur3dIframeWrap'),
    ivysaurSliceCard: document.getElementById('ivysaurSliceCard'),
    ivysaurLayerBadge: document.getElementById('ivysaurLayerBadge'),
    ivysaurLayerBlockCount: document.getElementById('ivysaurLayerBlockCount'),
    btnIvysaurPrevLayer: document.getElementById('btnIvysaurPrevLayer'),
    btnIvysaurNextLayer: document.getElementById('btnIvysaurNextLayer'),
    ivysaurLayerSlider: document.getElementById('ivysaurLayerSlider'),
    ivysaurVoxelGrid: document.getElementById('ivysaurVoxelGrid'),
    ivysaurDimTop: document.getElementById('ivysaurDimTop'),
    ivysaurDimRight: document.getElementById('ivysaurDimRight'),
    ivysaurHoverTooltip: document.getElementById('ivysaurHoverTooltip'),
    ivysaurTooltipColor: document.getElementById('ivysaurTooltipColor'),
    ivysaurTooltipText: document.getElementById('ivysaurTooltipText'),
    ivysaurMatTypesCount: document.getElementById('ivysaurMatTypesCount'),
    ivysaurMatList: document.getElementById('ivysaurMatList'),
    btnIvysaurZoomIn: document.getElementById('btnIvysaurZoomIn'),
    btnIvysaurZoomOut: document.getElementById('btnIvysaurZoomOut'),
    btnIvysaurZoomReset: document.getElementById('btnIvysaurZoomReset'),
    btnSubVenusaur80: document.getElementById('btnSubVenusaur80'),
    paneVenusaur80: document.getElementById('paneVenusaur80'),
    btnVenusaur80ModeFull: document.getElementById('btnVenusaur80ModeFull'),
    btnVenusaur80ModeSlice: document.getElementById('btnVenusaur80ModeSlice'),
    btnVenusaur80ModeSketchfab: document.getElementById('btnVenusaur80ModeSketchfab'),
    venusaur80_3dCanvasWrap: document.getElementById('venusaur80_3dCanvasWrap'),
    venusaur80_3dCanvas: document.getElementById('venusaur80_3dCanvas'),
    venusaur80_3dIframeWrap: document.getElementById('venusaur80_3dIframeWrap'),
    venusaur80SliceCard: document.getElementById('venusaur80SliceCard'),
    venusaur80LayerBadge: document.getElementById('venusaur80LayerBadge'),
    venusaur80LayerBlockCount: document.getElementById('venusaur80LayerBlockCount'),
    btnVenusaur80PrevLayer: document.getElementById('btnVenusaur80PrevLayer'),
    btnVenusaur80NextLayer: document.getElementById('btnVenusaur80NextLayer'),
    venusaur80LayerSlider: document.getElementById('venusaur80LayerSlider'),
    venusaur80VoxelGrid: document.getElementById('venusaur80VoxelGrid'),
    venusaur80DimTop: document.getElementById('venusaur80DimTop'),
    venusaur80DimRight: document.getElementById('venusaur80DimRight'),
    venusaur80HoverTooltip: document.getElementById('venusaur80HoverTooltip'),
    venusaur80TooltipColor: document.getElementById('venusaur80TooltipColor'),
    venusaur80TooltipText: document.getElementById('venusaur80TooltipText'),
    venusaur80MatTypesCount: document.getElementById('venusaur80MatTypesCount'),
    venusaur80MatList: document.getElementById('venusaur80MatList'),
    btnVenusaur80ZoomIn: document.getElementById('btnVenusaur80ZoomIn'),
    btnVenusaur80ZoomOut: document.getElementById('btnVenusaur80ZoomOut'),
    btnVenusaur80ZoomReset: document.getElementById('btnVenusaur80ZoomReset'),
    btnSubVenusaur80V2: document.getElementById('btnSubVenusaur80V2'),
    paneVenusaur80V2: document.getElementById('paneVenusaur80V2'),
    btnVenusaur80V2ModeFull: document.getElementById('btnVenusaur80V2ModeFull'),
    btnVenusaur80V2ModeSlice: document.getElementById('btnVenusaur80V2ModeSlice'),
    btnVenusaur80V2ModeSketchfab: document.getElementById('btnVenusaur80V2ModeSketchfab'),
    venusaur80_v2_3dCanvasWrap: document.getElementById('venusaur80_v2_3dCanvasWrap'),
    venusaur80_v2_3dCanvas: document.getElementById('venusaur80_v2_3dCanvas'),
    venusaur80_v2_3dIframeWrap: document.getElementById('venusaur80_v2_3dIframeWrap'),
    venusaur80_v2SliceCard: document.getElementById('venusaur80_v2SliceCard'),
    venusaur80_v2LayerBadge: document.getElementById('venusaur80_v2LayerBadge'),
    venusaur80_v2LayerBlockCount: document.getElementById('venusaur80_v2LayerBlockCount'),
    btnVenusaur80V2PrevLayer: document.getElementById('btnVenusaur80V2PrevLayer'),
    btnVenusaur80V2NextLayer: document.getElementById('btnVenusaur80V2NextLayer'),
    venusaur80_v2LayerSlider: document.getElementById('venusaur80_v2LayerSlider'),
    venusaur80_v2VoxelGrid: document.getElementById('venusaur80_v2VoxelGrid'),
    venusaur80_v2DimTop: document.getElementById('venusaur80_v2DimTop'),
    venusaur80_v2DimRight: document.getElementById('venusaur80_v2DimRight'),
    venusaur80_v2HoverTooltip: document.getElementById('venusaur80_v2HoverTooltip'),
    venusaur80_v2TooltipColor: document.getElementById('venusaur80_v2TooltipColor'),
    venusaur80_v2TooltipText: document.getElementById('venusaur80_v2TooltipText'),
    venusaur80_v2MatTypesCount: document.getElementById('venusaur80_v2MatTypesCount'),
    venusaur80_v2MatList: document.getElementById('venusaur80_v2MatList'),
    btnVenusaur80V2ZoomIn: document.getElementById('btnVenusaur80V2ZoomIn'),
    btnVenusaur80V2ZoomOut: document.getElementById('btnVenusaur80V2ZoomOut'),
    btnVenusaur80V2ZoomReset: document.getElementById('btnVenusaur80V2ZoomReset'),
    btnSubVenusaur: document.getElementById('btnSubVenusaur'),
    paneVenusaur: document.getElementById('paneVenusaur'),
    btnVenusaurModeFull: document.getElementById('btnVenusaurModeFull'),
    btnVenusaurModeSlice: document.getElementById('btnVenusaurModeSlice'),
    btnVenusaurModeSketchfab: document.getElementById('btnVenusaurModeSketchfab'),
    venusaur3dCanvasWrap: document.getElementById('venusaur3dCanvasWrap'),
    venusaur3dCanvas: document.getElementById('venusaur3dCanvas'),
    venusaur3dIframeWrap: document.getElementById('venusaur3dIframeWrap'),
    venusaurSliceCard: document.getElementById('venusaurSliceCard'),
    venusaurLayerBadge: document.getElementById('venusaurLayerBadge'),
    venusaurLayerBlockCount: document.getElementById('venusaurLayerBlockCount'),
    btnVenusaurPrevLayer: document.getElementById('btnVenusaurPrevLayer'),
    btnVenusaurNextLayer: document.getElementById('btnVenusaurNextLayer'),
    venusaurLayerSlider: document.getElementById('venusaurLayerSlider'),
    venusaurVoxelGrid: document.getElementById('venusaurVoxelGrid'),
    venusaurDimTop: document.getElementById('venusaurDimTop'),
    venusaurDimRight: document.getElementById('venusaurDimRight'),
    venusaurHoverTooltip: document.getElementById('venusaurHoverTooltip'),
    venusaurTooltipColor: document.getElementById('venusaurTooltipColor'),
    venusaurTooltipText: document.getElementById('venusaurTooltipText'),
    venusaurMatTypesCount: document.getElementById('venusaurMatTypesCount'),
    venusaurMatList: document.getElementById('venusaurMatList'),
    btnVenusaurZoomIn: document.getElementById('btnVenusaurZoomIn'),
    btnVenusaurZoomOut: document.getElementById('btnVenusaurZoomOut'),
    btnVenusaurZoomReset: document.getElementById('btnVenusaurZoomReset'),
    btnSubBuzzBalloon: document.getElementById('btnSubBuzzBalloon'),
    paneBuzzBalloon: document.getElementById('paneBuzzBalloon'),
    btnBuzzBalloonModeFull: document.getElementById('btnBuzzBalloonModeFull'),
    btnBuzzBalloonModeSlice: document.getElementById('btnBuzzBalloonModeSlice'),
    btnBuzzBalloonModeSketchfab: document.getElementById('btnBuzzBalloonModeSketchfab'),
    buzz_balloon_3dCanvasWrap: document.getElementById('buzz_balloon_3dCanvasWrap'),
    buzz_balloon_3dCanvas: document.getElementById('buzz_balloon_3dCanvas'),
    buzz_balloon_3dIframeWrap: document.getElementById('buzz_balloon_3dIframeWrap'),
    buzz_balloonSliceCard: document.getElementById('buzz_balloonSliceCard'),
    buzz_balloonLayerBadge: document.getElementById('buzz_balloonLayerBadge'),
    buzz_balloonLayerBlockCount: document.getElementById('buzz_balloonLayerBlockCount'),
    btnBuzzBalloonPrevLayer: document.getElementById('btnBuzzBalloonPrevLayer'),
    btnBuzzBalloonNextLayer: document.getElementById('btnBuzzBalloonNextLayer'),
    buzz_balloonLayerSlider: document.getElementById('buzz_balloonLayerSlider'),
    buzz_balloonVoxelGrid: document.getElementById('buzz_balloonVoxelGrid'),
    buzz_balloonDimTop: document.getElementById('buzz_balloonDimTop'),
    buzz_balloonDimRight: document.getElementById('buzz_balloonDimRight'),
    buzz_balloonHoverTooltip: document.getElementById('buzz_balloonHoverTooltip'),
    buzz_balloonTooltipColor: document.getElementById('buzz_balloonTooltipColor'),
    buzz_balloonTooltipText: document.getElementById('buzz_balloonTooltipText'),
    buzz_balloonMatTypesCount: document.getElementById('buzz_balloonMatTypesCount'),
    buzz_balloonMatList: document.getElementById('buzz_balloonMatList'),
    btnBuzzBalloonZoomIn: document.getElementById('btnBuzzBalloonZoomIn'),
    btnBuzzBalloonZoomOut: document.getElementById('btnBuzzBalloonZoomOut'),
    btnBuzzBalloonZoomReset: document.getElementById('btnBuzzBalloonZoomReset'),
    videoPlayerIframe: document.getElementById('videoPlayerIframe'),
    videoPlayerNative: document.getElementById('videoPlayerNative'),
    shortsModal: document.getElementById('shortsModal'),
    btnShortsClose: document.getElementById('btnShortsClose'),
    shortsPlayerNative: document.getElementById('shortsPlayerNative'),
    videoResumeBanner: document.getElementById('videoResumeBanner'),
    videoResumeText: document.getElementById('videoResumeText'),
    btnVideoRestart: document.getElementById('btnVideoRestart'),
    btnVideoResumeDismiss: document.getElementById('btnVideoResumeDismiss'),
    videoCurrentAuthor: document.getElementById('videoCurrentAuthor'),
    videoCurrentDate: document.getElementById('videoCurrentDate'),
    videoExternalLink: document.getElementById('videoExternalLink'),
    btnEditCurrentVideo: document.getElementById('btnEditCurrentVideo'),
    videoCurrentTitle: document.getElementById('videoCurrentTitle'),
    videoCurrentNote: document.getElementById('videoCurrentNote'),
    videoCurrentCloudCodeWrap: document.getElementById('videoCurrentCloudCodeWrap'),
    videoCurrentCloudCode: document.getElementById('videoCurrentCloudCode'),
    btnCopyCloudCode: document.getElementById('btnCopyCloudCode'),
    videoCurrentTags: document.getElementById('videoCurrentTags'),
    videoTagsContainer: document.getElementById('videoTagsContainer'),
    btnAddVideoBtn: document.getElementById('btnAddVideoBtn'),
    videoCardsGrid: document.getElementById('videoCardsGrid'),
    videoModal: document.getElementById('videoModal'),
    videoModalBackdrop: document.getElementById('videoModalBackdrop'),
    videoModalCloseBtn: document.getElementById('videoModalCloseBtn'),
    videoModalBadge: document.getElementById('videoModalBadge'),
    videoModalTitle: document.getElementById('videoModalTitle'),
    videoForm: document.getElementById('videoForm'),
    videoFormId: document.getElementById('videoFormId'),
    videoFormUrl: document.getElementById('videoFormUrl'),
    btnAutoFetchVideoInfo: document.getElementById('btnAutoFetchVideoInfo'),
    videoFormTitle: document.getElementById('videoFormTitle'),
    btnToggleTitleLang: document.getElementById('btnToggleTitleLang'),
    toggleLangText: document.getElementById('toggleLangText'),
    videoFormAuthor: document.getElementById('videoFormAuthor'),
    videoFormNote: document.getElementById('videoFormNote'),
    videoFormCloudCode: document.getElementById('videoFormCloudCode'),
    videoFormTagsPool: document.getElementById('videoFormTagsPool'),
    videoFormNewTagInput: document.getElementById('videoFormNewTagInput'),
    btnVideoAddTag: document.getElementById('btnVideoAddTag'),
    btnVideoDelete: document.getElementById('btnVideoDelete'),
    btnVideoCancel: document.getElementById('btnVideoCancel'),
    btnVideoSave: document.getElementById('btnVideoSave'),
    csBoxesContainer: document.getElementById('csBoxesContainer'),
    csReverseSearchInput: document.getElementById('csReverseSearchInput'),
    csClearSearchBtn: document.getElementById('csClearSearchBtn'),
    csSearchResultBanner: document.getElementById('csSearchResultBanner'),
    btnCsAddBox: document.getElementById('btnCsAddBox'),
    btnCsAddBoxBottom: document.getElementById('btnCsAddBoxBottom'),
    btnCsToggleDrawer: document.getElementById('btnCsToggleDrawer'),
    csItemTray: document.getElementById('csItemTray'),
    csTrayBackdrop: document.getElementById('csTrayBackdrop'),
    btnCsCloseTray: document.getElementById('btnCsCloseTray'),
    csTrayGrid: document.getElementById('csTrayGrid'),
    csTraySearchInput: document.getElementById('csTraySearchInput'),
    csTrayCategorySelect: document.getElementById('csTrayCategorySelect'),
    csTrayTargetBoxSelect: document.getElementById('csTrayTargetBoxSelect'),
    csTrayCategoryPills: document.getElementById('csTrayCategoryPills'),
    csTrayItemCount: document.getElementById('csTrayItemCount'),
    csTrayTargetHint: document.getElementById('csTrayTargetHint'),
    autoFarmModulesContainer: document.getElementById('autoFarmModulesContainer'),
    autoFarmProgressBar: document.getElementById('autoFarmProgressBar'),
    autoFarmProgressText: document.getElementById('autoFarmProgressText'),
    btnCardView: document.getElementById('btnCardView'),
    btnTableView: document.getElementById('btnTableView'),
    btnThemeToggle: document.getElementById('btnThemeToggle'),
    btnPrefDrawer: document.getElementById('btnPrefDrawer'),
    prefDrawer: document.getElementById('prefDrawer'),
    prefDrawerBackdrop: document.getElementById('prefDrawerBackdrop'),
    prefDrawerCloseBtn: document.getElementById('prefDrawerCloseBtn'),
    prefDrawerSearch: document.getElementById('prefDrawerSearch'),
    prefDrawerClearSearch: document.getElementById('prefDrawerClearSearch'),
    prefDrawerBody: document.getElementById('prefDrawerBody'),
    searchInput: document.getElementById('searchInput'),
    clearSearchBtn: document.getElementById('clearSearchBtn'),
    searchRow: document.querySelector('.search-row'),
    filterToolbar: document.getElementById('filterToolbar'),
    toolbarContainer: document.getElementById('toolbarContainer'),
    toolbarHeaderRow: document.getElementById('toolbarHeaderRow'),
    toolbarTitle: document.getElementById('toolbarTitle'),
    viewToggleGroup: document.getElementById('viewToggleGroup'),
    categoryFilterGroup: document.getElementById('categoryFilterGroup'),
    categoryFilter: document.getElementById('categoryFilter'),
    envFilterGroup: document.getElementById('envFilterGroup'),
    envFilter: document.getElementById('envFilter'),
    specialtyFilterGroup: document.getElementById('specialtyFilterGroup'),
    specialtyFilter: document.getElementById('specialtyFilter'),
    unlockFilterGroup: document.getElementById('unlockFilterGroup'),
    unlockFilter: document.getElementById('unlockFilter'),
    builtFilterGroup: document.getElementById('builtFilterGroup'),
    builtFilter: document.getElementById('builtFilter'),
    buildSelectModeGroup: document.getElementById('buildSelectModeGroup'),
    btnBuildSelectMode: document.getElementById('btnBuildSelectMode'),
    buildModeBadge: document.getElementById('buildModeBadge'),
    buildQueueBar: document.getElementById('buildQueueBar'),
    buildQueueCount: document.getElementById('buildQueueCount'),
    buildQueueAvatars: document.getElementById('buildQueueAvatars'),
    btnOpenBuildPlan: document.getElementById('btnOpenBuildPlan'),
    btnClearBuildQueue: document.getElementById('btnClearBuildQueue'),
    btnExitBuildMode: document.getElementById('btnExitBuildMode'),
    buildPlanBackdrop: document.getElementById('buildPlanBackdrop'),
    buildPlanModal: document.getElementById('buildPlanModal'),
    buildPlanSubtitle: document.getElementById('buildPlanSubtitle'),
    btnCloseBuildPlan: document.getElementById('btnCloseBuildPlan'),
    buildPlanBody: document.getElementById('buildPlanBody'),
    btnBuildPlanClear: document.getElementById('btnBuildPlanClear'),
    btnBuildPlanMarkAll: document.getElementById('btnBuildPlanMarkAll'),
    regionFilterGroup: document.getElementById('regionFilterGroup'),
    regionFilter: document.getElementById('regionFilter'),
    filterResultGroup: document.getElementById('filterResultGroup'),
    filterResultBadge: document.getElementById('filterResultBadge'),
    filterResultIcon: document.getElementById('filterResultIcon'),
    filterResultText: document.getElementById('filterResultText'),
    btnResetFilters: document.getElementById('btnResetFilters'),
    catalogProgressBadge: document.getElementById('catalogProgressBadge'),
    catalogBadgeIcon: document.getElementById('catalogBadgeIcon'),
    catalogBadgeText: document.getElementById('catalogBadgeText'),
    catalogDoneCount: document.getElementById('catalogDoneCount'),
    catalogTotalCount: document.getElementById('catalogTotalCount'),
    storageSection: document.getElementById('storageSection'),
    habitatSection: document.getElementById('habitatSection'),
    habitatCatalogSection: document.getElementById('habitatCatalogSection'),
    recipeSection: document.getElementById('recipeSection'),
    recipeCardGrid: document.getElementById('recipeCardGrid'),
    litterSection: document.getElementById('litterSection'),
    btnLitterByMaterial: document.getElementById('btnLitterByMaterial'),
    btnLitterByPokemon: document.getElementById('btnLitterByPokemon'),
    chkLitterUnlockedOnly: document.getElementById('chkLitterUnlockedOnly'),
    litterSummaryPill: document.getElementById('litterSummaryPill'),
    litterMaterialGrid: document.getElementById('litterMaterialGrid'),
    litterPokemonTableWrap: document.getElementById('litterPokemonTableWrap'),
    litterPokemonTableBody: document.getElementById('litterPokemonTableBody'),
    humanRecordsSection: document.getElementById('humanRecordsSection'),
    hrRegionPills: document.getElementById('hrRegionPills'),
    hrTypePills: document.getElementById('hrTypePills'),
    btnHrCardView: document.getElementById('btnHrCardView'),
    btnHrTableView: document.getElementById('btnHrTableView'),
    chkHrRewardOnly: document.getElementById('chkHrRewardOnly'),
    chkHrPhotoOnly: document.getElementById('chkHrPhotoOnly'),
    selHrStatus: document.getElementById('selHrStatus'),
    hrSummaryPill: document.getElementById('hrSummaryPill'),
    hrCardGrid: document.getElementById('hrCardGrid'),
    hrTableWrap: document.getElementById('hrTableWrap'),
    hrTableBody: document.getElementById('hrTableBody'),
    matchmakerSection: document.getElementById('matchmakerSection'),
    chkMmPreferEvo: document.getElementById('chkMmPreferEvo'),
    mmScopeSeg: document.getElementById('mmScopeSeg'),
    mmRegionFilter: document.getElementById('mmRegionFilter'),
    mmRegionModeSeg: document.getElementById('mmRegionModeSeg'),
    mmEnvFilter: document.getElementById('mmEnvFilter'),
    mmSpecFilter: document.getElementById('mmSpecFilter'),
    mmMyGroupsBadge: document.getElementById('mmMyGroupsBadge'),
    btnMmAddGroup: document.getElementById('btnMmAddGroup'),
    btnMmToggleMyGroups: document.getElementById('btnMmToggleMyGroups'),
    mmMyGroupsBody: document.getElementById('mmMyGroupsBody'),
    mmMyGroupsList: document.getElementById('mmMyGroupsList'),
    mmSuggestedBadge: document.getElementById('mmSuggestedBadge'),
    mmSuggestedMeta: document.getElementById('mmSuggestedMeta'),
    btnMmToggleSuggested: document.getElementById('btnMmToggleSuggested'),
    mmSuggestedBody: document.getElementById('mmSuggestedBody'),
    mmSuggestedList: document.getElementById('mmSuggestedList'),
    mmLoadMoreWrap: document.getElementById('mmLoadMoreWrap'),
    btnMmLoadMore: document.getElementById('btnMmLoadMore'),
    storageCardGrid: document.getElementById('storageCardGrid'),
    storageTableContainer: document.getElementById('storageTableContainer'),
    storageTableBody: document.getElementById('storageTableBody'),
    habitatCardGrid: document.getElementById('habitatCardGrid'),
    habitatTableContainer: document.getElementById('habitatTableContainer'),
    habitatTableBody: document.getElementById('habitatTableBody'),
    habitatCatalogCardGrid: document.getElementById('habitatCatalogCardGrid'),
    habitatCatalogTableContainer: document.getElementById('habitatCatalogTableContainer'),
    habitatCatalogTableBody: document.getElementById('habitatCatalogTableBody'),
    catDoneCount: document.getElementById('catDoneCount'),
    pkmDoneCount: document.getElementById('pkmDoneCount'),
    pkmTotalCount: document.getElementById('pkmTotalCount'),
    habDoneCount: document.getElementById('habDoneCount'),
    habTotalCount: document.getElementById('habTotalCount'),
    pkmProgressBadge: document.getElementById('pkmProgressBadge'),
    habProgressBadge: document.getElementById('habProgressBadge'),
    emptyResult: document.getElementById('emptyResult'),
    lightboxModal: document.getElementById('lightboxModal'),
    lightboxBackdrop: document.getElementById('lightboxBackdrop'),
    lightboxCloseBtn: document.getElementById('lightboxCloseBtn'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxCaption: document.getElementById('lightboxCaption'),
    floatingBackBtn: document.getElementById('floatingBackBtn'),
    floatingBackText: document.getElementById('floatingBackText'),
    pkmDetailModal: document.getElementById('pkmDetailModal'),
    pkmDetailBackdrop: document.getElementById('pkmDetailBackdrop'),
    pkmDetailCloseBtn: document.getElementById('pkmDetailCloseBtn'),
    pkmDetailAvatar: document.getElementById('pkmDetailAvatar'),
    pkmDetailNumber: document.getElementById('pkmDetailNumber'),
    pkmDetailName: document.getElementById('pkmDetailName'),
    pkmDetailAltNames: document.getElementById('pkmDetailAltNames'),
    pkmDetailCategory: document.getElementById('pkmDetailCategory'),
    pkmDetailForm: document.getElementById('pkmDetailForm'),
    pkmDetailBody: document.getElementById('pkmDetailBody'),
    csHeaderRow: document.getElementById('csHeaderRow'),
    csTitle: document.getElementById('csTitle'),
    csBadgeText: document.getElementById('csBadgeText'),
    tabRegionMap: document.getElementById('tabRegionMap'),
    regionMapSection: document.getElementById('regionMapSection'),
    regionMapContainer: document.getElementById('regionMapContainer'),
    regionPkmAssignModal: document.getElementById('regionPkmAssignModal'),
    regionPkmBackdrop: document.getElementById('regionPkmBackdrop'),
    regionPkmCloseBtn: document.getElementById('regionPkmCloseBtn'),
    regionPkmTargetBadge: document.getElementById('regionPkmTargetBadge'),
    regionPkmModalTitle: document.getElementById('regionPkmModalTitle'),
    regionPkmSearchInput: document.getElementById('regionPkmSearchInput'),
    regionPkmCandidateList: document.getElementById('regionPkmCandidateList')
  };

  // 官方口味集合 (用於純文字喜好標籤柔和色系微區分，絕無 emoji)
  const TASTE_SET = new Set(['甜甜的', '酸酸的', '辣辣的', '苦苦的', '澀澀的', '平淡無奇的', '多滋味']);

  // 渲染純文字喜好藥丸標籤 (純文字無圖標，粉暖色為口味、冷藍色為特徵)
  function renderPrefPill(f) {
    if (!f) return '';
    const isTaste = TASTE_SET.has(f);
    const pillClass = isTaste ? 'pref-pill pref-pill-taste' : 'pref-pill pref-pill-thing';
    const typeLabel = isTaste ? '口味' : '特徵';
    return `<span class="${pillClass}" data-fav="${escapeHTML(f)}" data-fav-type="${isTaste ? 'taste' : 'thing'}" title="點擊在喜好百科查看「${escapeHTML(f)}」(${typeLabel})">${escapeHTML(f)}</span>`;
  }

  // Theme Management (Default to Harmony Light Theme)
  function getInitialTheme() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
    } catch (e) {}
    return 'light'; // 預設為和諧亮色模式
  }

  function applyTheme(theme) {
    state.currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch (e) {}

    if (DOM.btnThemeToggle) {
      if (theme === 'dark') {
        DOM.btnThemeToggle.innerHTML = '<span class="theme-toggle-icon">🌙</span>';
        DOM.btnThemeToggle.title = '點擊切換為亮色模式';
        DOM.btnThemeToggle.setAttribute('aria-label', '點擊切換為亮色模式');
      } else {
        DOM.btnThemeToggle.innerHTML = '<span class="theme-toggle-icon">☀️</span>';
        DOM.btnThemeToggle.title = '點擊切換為暗色模式';
        DOM.btnThemeToggle.setAttribute('aria-label', '點擊切換為暗色模式');
      }
    }
  }

  // Navigation State Persistence (URL Hash 絕對第一優先權 + LocalStorage 回退)
  function getInitialNavState() {
    const validTabs = ['storage', 'habitat', 'habitatCatalog', 'matchmaker', 'litter', 'humanRecords', 'recipe', 'preferences', 'autofarm', 'customStorage', 'regionMap', 'video', 'buzz3d'];
    const validViews = ['card', 'table'];
    const valid3DChars = ['buzz', 'bulba', 'bulba28', 'bulba28_v2', 'ivysaur', 'ivysaur40', 'ivysaur43', 'venusaur80', 'venusaur80_v2', 'venusaur', 'buzz_balloon'];

    let tab = null;
    let view = null;
    let targetId = null;
    let subChar = null;

    // 1. 嚴格優先讀取 URL Hash (如 #habitatCatalog-table 或 #customStorage-card 或 #video-card 或 #buzz3d-card-ivysaur)
    try {
      const hash = (window.location.hash || '').replace(/^#/, '');
      if (hash) {
        const parts = hash.split('-');
        if (validTabs.includes(parts[0])) {
          tab = parts[0];
          // 專屬安全攔截：未授權使用者直接輸入 #autofarm, #customStorage, #video 或 #buzz3d 時強制跳轉回首頁
          if ((tab === 'autofarm' || tab === 'customStorage' || tab === 'video' || tab === 'buzz3d') && !isAutoFarmAuthorized()) {
            tab = 'habitat';
            try {
              if (window.location.hash.includes('autofarm') || window.location.hash.includes('customStorage') || window.location.hash.includes('video') || window.location.hash.includes('buzz3d')) {
                history.replaceState(null, '', '#habitat-table');
              }
            } catch (e) {}
          }
        }
        if (parts[1] && validViews.includes(parts[1])) {
          view = parts[1];
        }
        if (parts.length >= 3) {
          targetId = parts.slice(2).join('-');
          if (tab === 'buzz3d' && valid3DChars.includes(parts[2])) {
            subChar = parts[2];
          }
        }
      }
    } catch (e) {}

    // 2. 僅在 URL Hash 未指定時才回退至 LocalStorage
    if (!tab) {
      try {
        const savedTab = localStorage.getItem(STORAGE_KEY_NAV_TAB);
        if (savedTab && validTabs.includes(savedTab)) {
          tab = savedTab;
        }
      } catch (e) {}
    }
    if (!view) {
      try {
        const savedView = localStorage.getItem(STORAGE_KEY_NAV_VIEW);
        if (savedView && validViews.includes(savedView)) {
          view = savedView;
        }
      } catch (e) {}
    }

    if (!subChar) {
      subChar = getSaved3DChar();
    }

    return {
      tab: tab || 'habitat',
      view: view || 'table',
      targetId: targetId || null,
      subChar: subChar || 'buzz'
    };
  }

  function pushNavHistory(customState = {}) {
    const tab = customState.tab || state.currentTab;
    const view = customState.view || state.currentView;
    const targetId = customState.targetId || null;
    const targetType = customState.targetType || null; // 'pokemon' | 'habitat'
    const modal = customState.modal || null;
    const pkmId = customState.pkmId || null;
    const pkmName = customState.pkmName || null;
    const targetHash = `#${tab}-${view}${targetId ? `-${targetId}` : ''}`;

    try {
      localStorage.setItem(STORAGE_KEY_NAV_TAB, tab);
      localStorage.setItem(STORAGE_KEY_NAV_VIEW, view);
    } catch (e) {}

    try {
      const stateObj = { tab, view, targetId, targetType, modal, pkmId, pkmName, timestamp: Date.now() };
      if (window.location.hash !== targetHash) {
        history.pushState(stateObj, '', targetHash);
      } else {
        history.replaceState(stateObj, '', targetHash);
      }
    } catch (e) {}
  }

  function syncNavStateToURLAndStorage() {
    try {
      localStorage.setItem(STORAGE_KEY_NAV_TAB, state.currentTab);
      localStorage.setItem(STORAGE_KEY_NAV_VIEW, state.currentView);
      if (state.currentTab === 'buzz3d' && bulbaState && bulbaState.curChar) {
        save3DState(bulbaState.curChar);
      }
    } catch (e) {}

    try {
      const search = window.location.search || '';
      const charSuffix = (state.currentTab === 'buzz3d' && bulbaState && bulbaState.curChar) ? `-${bulbaState.curChar}` : '';
      const targetHash = `${search}#${state.currentTab}-${state.currentView}${charSuffix}`;
      if (window.location.hash !== targetHash) {
        history.replaceState({ tab: state.currentTab, view: state.currentView, subChar: bulbaState ? bulbaState.curChar : null }, '', targetHash);
      }
    } catch (e) {}
  }

  // Floating Back Button Helpers
  function showFloatingBackBtn(label, extra = {}) {
    if (!DOM.floatingBackBtn) return;
    if (DOM.floatingBackText) {
      DOM.floatingBackText.textContent = label ? (label.startsWith('返回') ? label : `返回 ${label}`) : '返回上一頁';
    }
    const fields = ['returnTab', 'returnPkmId', 'returnPrefTab', 'returnHighlightItem', 'returnTargetId', 'returnTargetType', 'returnScrollY'];
    fields.forEach(field => {
      if (extra[field] !== undefined && extra[field] !== null) {
        DOM.floatingBackBtn.dataset[field] = extra[field];
      } else {
        delete DOM.floatingBackBtn.dataset[field];
      }
    });
    if (extra.returnPkmId) {
      DOM.floatingBackBtn.dataset.returnPkmId = extra.returnPkmId;
    }
    DOM.floatingBackBtn.classList.remove('hidden');
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.add('has-floating-back');
    }
  }

  function hideFloatingBackBtn() {
    if (!DOM.floatingBackBtn) return;
    DOM.floatingBackBtn.classList.add('hidden');
    const fields = ['returnTab', 'returnPkmId', 'returnPrefTab', 'returnHighlightItem', 'returnTargetId', 'returnTargetType', 'returnScrollY'];
    fields.forEach(field => delete DOM.floatingBackBtn.dataset[field]);
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove('has-floating-back');
    }
  }

  // Helper: LocalStorage Loader & Saver
  function loadProgress(key, fallback = {}) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch (e) {
      console.warn('Failed to load progress from LocalStorage:', e);
      return fallback;
    }
  }

  function saveProgress(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to save progress to LocalStorage:', e);
    }

    // 若已登入 Google，自動觸發雲端 Firestore 防抖上傳
    const fb = window.PokopiaFirebase;
    if (fb && typeof fb.getCurrentUser === 'function') {
      const user = fb.getCurrentUser();
      if (user) {
        const snapshot = {
          catChecked:        state.catChecked        || {},
          pkmChecked:        state.pkmChecked        || {},
          pkmBuilt:          state.pkmBuilt          || {},
          habChecked:        state.habChecked        || {},
          benchOverrides:    state.benchOverrides    || {},
          autoFarmChecked:   state.autoFarmChecked   || {},
          humanRecordsChecked: state.humanRecordsChecked || {},
          matchmakerGroups:  state.matchmakerGroups  || [],
          customBoxes:       state.customBoxes       || [],
          customVideos:      state.customVideos      || [],
          customVideoTags:   state.customVideoTags   || [],
          deletedVideoTags:  state.deletedVideoTags  || [],
          regionAssignments: state.regionAssignments || {}
        };
        if (typeof fb.debouncedSave === 'function') {
          fb.debouncedSave(user.uid, snapshot);
        }
      }
    }
  }

  // 同時寫 LocalStorage + Firestore（相容保留）
  function saveProgressWithCloud(key, data) {
    saveProgress(key, data);
  }

  // Helper: Crafting Bench Override Manager
  function getBenchVal(catId, subIdx, defaultVal) {
    const key = `${catId}_sub_${subIdx}`;
    if (state.benchOverrides && state.benchOverrides[key] !== undefined) {
      return state.benchOverrides[key];
    }
    return defaultVal || '';
  }

  function setBenchVal(catId, subIdx, newVal) {
    const key = `${catId}_sub_${subIdx}`;
    if (!state.benchOverrides) state.benchOverrides = {};
    state.benchOverrides[key] = newVal;
    saveProgress(STORAGE_KEY_BENCH, state.benchOverrides);
  }

  // Lightbox Handlers
  function openLightbox(src, caption) {
    if (!src) return;
    DOM.lightboxImg.src = src;
    DOM.lightboxCaption.innerHTML = caption || '';
    DOM.lightboxModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    DOM.lightboxModal.classList.add('hidden');
    DOM.lightboxImg.src = '';
    document.body.style.overflow = '';
  }

  // Precise Target Scrolling (鎖定可見容器，具備短間隔重試確保動態 DOM 就緒)
  function scrollToTarget(type, id, retryCount = 0) {
    if (!id) return;
    setTimeout(() => {
      let targetEl = null;
      if (type === 'pokemon') {
        if (state.currentView === 'card') {
          targetEl = DOM.habitatCardGrid ? DOM.habitatCardGrid.querySelector(`.item-card[data-id="${id}"]`) : null;
        } else {
          targetEl = DOM.habitatTableBody ? DOM.habitatTableBody.querySelector(`tr[data-id="${id}"]`) : null;
        }
        if (!targetEl) {
          targetEl = document.querySelector(`.item-card[data-id="${id}"]`) || document.querySelector(`tr[data-id="${id}"]`);
        }
      } else if (type === 'habitat') {
        if (state.currentView === 'card') {
          targetEl = DOM.habitatCatalogCardGrid ? DOM.habitatCatalogCardGrid.querySelector(`.habitat-catalog-card[data-id="${id}"]`) : null;
        } else {
          targetEl = DOM.habitatCatalogTableBody ? DOM.habitatCatalogTableBody.querySelector(`tr[data-id="${id}"]`) : null;
        }
        if (!targetEl) {
          targetEl = document.querySelector(`.habitat-catalog-card[data-id="${id}"]`) || document.querySelector(`tr[data-id="${id}"]`);
        }
      }

      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.classList.remove('highlight-target');
        void targetEl.offsetWidth; // 強制重繪
        targetEl.classList.add('highlight-target');
        setTimeout(() => targetEl.classList.remove('highlight-target'), 2600);
      } else if (retryCount < 2) {
        scrollToTarget(type, id, retryCount + 1);
      }
    }, retryCount === 0 ? 120 : 180);
  }

  // Bidirectional Navigation Helpers (支援上一頁/下一頁歷史堆疊與來源精準記憶)
  function jumpToHabitat(habId, pushHistory = true, sourcePkmId = null) {
    if (!habId) return;
    const fromTab = state.currentTab;
    const fromView = state.currentView;
    const currentScroll = window.scrollY || 0;

    if (pushHistory) {
      // 1. 先將跳轉前「當前寶可夢」位置與 scrollY 記錄到當前歷史節點中
      try {
        const fromHash = `#${fromTab}-${fromView}${sourcePkmId ? `-${sourcePkmId}` : ''}`;
        history.replaceState({
          tab: fromTab,
          view: fromView,
          targetId: sourcePkmId,
          targetType: 'pokemon',
          scrollY: currentScroll
        }, '', fromHash);
      } catch (e) {}

      // 2. 推入目標棲息地節點
      pushNavHistory({
        tab: 'habitatCatalog',
        view: state.currentView,
        targetId: habId,
        targetType: 'habitat'
      });
    }

    state.selectedEnvFilter = 'env-all';
    state.selectedHabCategory = 'all';
    state.searchQuery = '';
    if (DOM.searchInput) DOM.searchInput.value = '';
    if (DOM.envFilter) DOM.envFilter.value = 'env-all';
    if (DOM.categoryFilter) DOM.categoryFilter.value = 'all';

    switchTab('habitatCatalog', true);
    scrollToTarget('habitat', habId);
    showFloatingBackBtn('寶可夢圖鑑', {
      returnTab: fromTab || 'habitat',
      returnTargetId: sourcePkmId,
      returnTargetType: 'pokemon',
      returnScrollY: currentScroll
    });
  }

  function jumpToPokemon(pkmId, pushHistory = true, sourceHabId = null) {
    if (!pkmId) return;
    const fromTab = state.currentTab;
    const fromView = state.currentView;
    const currentScroll = window.scrollY || 0;

    if (pushHistory) {
      // 1. 先將跳轉前「當前棲息地」位置與 scrollY 記錄到當前歷史節點中
      try {
        const fromHash = `#${fromTab}-${fromView}${sourceHabId ? `-${sourceHabId}` : ''}`;
        history.replaceState({
          tab: fromTab,
          view: fromView,
          targetId: sourceHabId,
          targetType: 'habitat',
          scrollY: currentScroll
        }, '', fromHash);
      } catch (e) {}

      // 2. 推入目標寶可夢節點
      pushNavHistory({
        tab: 'habitat',
        view: state.currentView,
        targetId: pkmId,
        targetType: 'pokemon'
      });
    }

    state.selectedEnvFilter = 'env-all';
    state.selectedSpecialtyFilter = 'all';
    state.selectedPkmCategory = 'all';
    state.searchQuery = '';
    state.isStaggerAnim = false; // 定向跳轉保護：零延遲立即顯現
    if (DOM.searchInput) DOM.searchInput.value = '';
    if (DOM.specialtyFilter) DOM.specialtyFilter.value = 'all';
    if (DOM.envFilter) DOM.envFilter.value = 'env-all';
    if (DOM.categoryFilter) DOM.categoryFilter.value = 'all';

    switchTab('habitat', true);
    scrollToTarget('pokemon', pkmId);
    showFloatingBackBtn('棲息地總覽', {
      returnTab: fromTab || 'habitatCatalog',
      returnTargetId: sourceHabId,
      returnTargetType: 'habitat',
      returnScrollY: currentScroll
    });
  }

  // 自適應搜尋框提示文字 (避免窄螢幕時文字過長被擠壓)
  function updateResponsivePlaceholders() {
    if (!DOM.searchInput) return;
    if (window.innerWidth <= 768) {
      DOM.searchInput.placeholder = '搜尋物品、寶可夢、棲息地、傢俱...';
    } else {
      DOM.searchInput.placeholder = '搜尋物品名稱、分類、寶可夢、棲息地或傢俱 (如: 樹枝, 綠意長椅, 妙蛙種子)...';
    }
  }

  // 右下角「回頂部」懸浮按鈕監聽 (一鍵滑順回頂端，不強奪焦點)
  function initScrollTopButton() {
    if (!DOM.btnScrollTop) return;

    function checkScrollTopVisibility() {
      const scrollY = window.scrollY || 0;
      if (scrollY > 300) {
        DOM.btnScrollTop.classList.remove('hidden');
      } else {
        DOM.btnScrollTop.classList.add('hidden');
      }

      // 檢查是否同時存在浮動返回按鈕，動態調整層疊位置
      if (DOM.floatingBackBtn && !DOM.floatingBackBtn.classList.contains('hidden')) {
        document.body.classList.add('has-floating-back');
      } else {
        document.body.classList.remove('has-floating-back');
      }
    }

    window.addEventListener('scroll', checkScrollTopVisibility, { passive: true });

    DOM.btnScrollTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Initialize App
  function init() {
    applyTheme(state.currentTheme);
    initSpecialtyDropdown();
    bindEvents();
    initRegionMapEvents();
    initVideoEvents();
    renderStats();
    updateAutoFarmAuthUI();
    initScrollTopButton();

    // Restore saved navigation state (tab & view mode)
    switchTab(state.currentTab, true);
    switchView(state.currentView, true);
    syncNavStateToURLAndStorage();

    // 視窗自適應 Placeholder，防窄螢幕擠壓
    updateResponsivePlaceholders();
    window.addEventListener('resize', updateResponsivePlaceholders);

    // Listen to popstate & hashchange for browser forward/back navigation
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handleHashChange);

    // URL 參數即時展開支援 (便利無障礙深層連結與自動化視覺驗證)
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.has('openToc')) {
        toggleTocDropdown(true);
      }
      if (urlParams.has('openFilter')) {
        openMobileFilterDrawer();
        if (DOM.filterDrawerWrapper) {
          DOM.filterDrawerWrapper.style.transition = 'none';
          const panel = DOM.filterDrawerWrapper.querySelector('.filter-drawer-panel');
          if (panel) {
            panel.style.transition = 'none';
            panel.style.transform = 'translateY(0)';
          }
        }
      }
    } catch (e) {}

    // ─── Firebase 初始化 + Google 登入整合 ──────────────────────────────
    const fb = window.PokopiaFirebase;
    if (fb) {
      const btnSignIn = document.getElementById('btnGoogleSignIn');
      if (btnSignIn) {
        btnSignIn.addEventListener('click', function () { fb.signInWithGoogle(); });
      }
      const btnSignOutEl = document.getElementById('btnSignOut');
      if (btnSignOutEl) {
        btnSignOutEl.addEventListener('click', function () {
          try { localStorage.removeItem(STORAGE_KEY_AUTOFARM_AUTHED); } catch (e) {}
          fb.signOut();
        });
      }

      // 點擊頭像登出
      const elAvatarClick = document.getElementById('authUserAvatar');
      if (elAvatarClick) {
        elAvatarClick.addEventListener('click', function () {
          const user = fb.getCurrentUser();
          const name = (user && (user.displayName || user.email)) || '目前使用者';
          if (confirm('確定要登出 Google 帳號（' + name + '）嗎？')) {
            try { localStorage.removeItem(STORAGE_KEY_AUTOFARM_AUTHED); } catch (e) {}
            fb.signOut();
          }
        });
      }

      fb.onAuthChange(async function (user) {
        const elSignIn   = document.getElementById('btnGoogleSignIn');
        const elUserInfo = document.getElementById('authUserInfo');
        const elAvatar   = document.getElementById('authUserAvatar');
        const elName     = document.getElementById('authUserName');
        const elSync     = document.getElementById('authSyncStatus');

        if (user) {
          if (elSignIn)   elSignIn.classList.add('hidden');
          if (elUserInfo) elUserInfo.classList.remove('hidden');
          const displayName = user.displayName || user.email || '使用者';
          if (elAvatar)   {
            elAvatar.src = user.photoURL || '';
            elAvatar.title = displayName + '（點擊登出）';
            elAvatar.setAttribute('aria-label', displayName + '（點擊登出）');
          }
          if (elName)     elName.textContent = displayName;
          if (elSync) {
            elSync.classList.remove('hidden');
            if (typeof window !== 'undefined' && window.POKOPIA_OFFLINE) {
              elSync.textContent = '✈️ 飛航離線模式 (本機即時保存)';
              elSync.style.color = '#10b981';
            }
          }

          const cloudData = await fb.loadCloudProgress(user.uid);
          const localSnapshot = {
            catChecked:        state.catChecked        || {},
            pkmChecked:        state.pkmChecked        || {},
            pkmBuilt:          state.pkmBuilt          || {},
            habChecked:        state.habChecked        || {},
            benchOverrides:    state.benchOverrides    || {},
            autoFarmChecked:   state.autoFarmChecked   || {},
            humanRecordsChecked: state.humanRecordsChecked || {},
            matchmakerGroups:  state.matchmakerGroups  || [],
            customBoxes:       state.customBoxes       || [],
            customVideos:      state.customVideos      || [],
            customVideoTags:   state.customVideoTags   || [],
            deletedVideoTags:  state.deletedVideoTags  || [],
            regionAssignments: state.regionAssignments || (typeof getRegionAssignments === 'function' ? getRegionAssignments() : {}),
            voxelOverrides:    (typeof VoxelDeltaStore !== 'undefined' && typeof VoxelDeltaStore.getAllOverrides === 'function') ? VoxelDeltaStore.getAllOverrides() : {},
            blueprint3D: {
              curChar: getSaved3DChar(),
              layers: {
                buzz: getSaved3DLayer('buzz', 1),
                bulba: getSaved3DLayer('bulba', 1),
                bulba28: getSaved3DLayer('bulba28', 1),
                bulba28_v2: getSaved3DLayer('bulba28_v2', 1),
                ivysaur: getSaved3DLayer('ivysaur', 1),
                ivysaur40: getSaved3DLayer('ivysaur40', 1),
                ivysaur43: getSaved3DLayer('ivysaur43', 1),
                venusaur80: getSaved3DLayer('venusaur80', 1),
                venusaur80_v2: getSaved3DLayer('venusaur80_v2', 1),
                venusaur: getSaved3DLayer('venusaur', 1),
                buzz_balloon: getSaved3DLayer('buzz_balloon', 1)
              }
            }
          };
          const merged = fb.mergeProgressUnion(localSnapshot, cloudData);

          state.catChecked      = merged.catChecked      || {};
          state.pkmChecked      = merged.pkmChecked      || {};
          state.pkmBuilt        = merged.pkmBuilt        || {};
          state.habChecked      = merged.habChecked      || {};
          state.benchOverrides  = merged.benchOverrides  || {};
          state.autoFarmChecked = merged.autoFarmChecked || {};
          state.humanRecordsChecked = merged.humanRecordsChecked || {};
          if (merged.matchmakerGroups && Array.isArray(merged.matchmakerGroups)) {
            state.matchmakerGroups = merged.matchmakerGroups;
          }
          if (merged.customBoxes && Array.isArray(merged.customBoxes)) {
            state.customBoxes   = merged.customBoxes;
          }
          if (merged.regionAssignments && typeof merged.regionAssignments === 'object') {
            state.regionAssignments = ensureAllRegionKeys(merged.regionAssignments);
            try {
              localStorage.setItem('pokopia_region_assignments', JSON.stringify(state.regionAssignments));
            } catch (e) {}
          }
          if (merged.customVideos && Array.isArray(merged.customVideos)) {
            state.customVideos = merged.customVideos;
          }
          if (merged.customVideoTags && Array.isArray(merged.customVideoTags)) {
            state.customVideoTags = merged.customVideoTags;
          }
          if (merged.deletedVideoTags && Array.isArray(merged.deletedVideoTags)) {
            const currentDels = new Set(state.deletedVideoTags || []);
            merged.deletedVideoTags.forEach(t => currentDels.add(t));
            state.deletedVideoTags = Array.from(currentDels);
          }
          if (merged.deletedVideoIds && Array.isArray(merged.deletedVideoIds)) {
            const currentDelIds = new Set(state.deletedVideoIds || []);
            merged.deletedVideoIds.forEach(id => currentDelIds.add(id));
            state.deletedVideoIds = Array.from(currentDelIds);
          }

          // 體素自訂修改 (Voxel Overrides) 雲端水合
          if (merged.voxelOverrides && typeof VoxelDeltaStore !== 'undefined' && typeof VoxelDeltaStore.hydrateFromCloud === 'function') {
            VoxelDeltaStore.hydrateFromCloud(merged.voxelOverrides);
            // 雲端水合成功後，自動刷新當前活躍角色的 2D 切片、3D 模型與材料統計
            const activeChar = (bulbaState && bulbaState.curChar) || getSaved3DChar() || 'buzz';
            if (typeof VoxelDeltaStore !== 'undefined' && typeof VoxelDeltaStore.syncCurrentMesh === 'function') {
              const normSyncKey = (activeChar === 'bulba') ? 'bulbasaur' : (activeChar === 'bulba28') ? 'bulbasaur28' : (activeChar === 'bulba28_v2') ? 'bulbasaur28_v2' : activeChar;
              VoxelDeltaStore.syncCurrentMesh(normSyncKey);
            }
            if (activeChar === 'ivysaur') {
              renderIvysaurLayer(ivysaurState.curLayer);
              if (typeof updateIvysaur3DSliceFilter === 'function') updateIvysaur3DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('ivysaur');
            } else if (activeChar === 'ivysaur40') {
              renderIvysaur40Layer(ivysaur40State.curLayer);
              if (typeof updateIvysaur403DSliceFilter === 'function') updateIvysaur403DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('ivysaur40');
            } else if (activeChar === 'ivysaur43') {
              renderIvysaur43Layer(ivysaur43State.curLayer);
              if (typeof updateIvysaur433DSliceFilter === 'function') updateIvysaur433DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('ivysaur43');
            } else if (activeChar === 'bulba28' || activeChar === 'bulbasaur28') {
              renderBulba28Layer(bulba28State.curLayer);
              if (typeof updateBulba283DSliceFilter === 'function') updateBulba283DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('bulba28');
            } else if (activeChar === 'bulba28_v2' || activeChar === 'bulbasaur28_v2') {
              renderBulba28V2Layer(bulba28V2State.curLayer);
              if (typeof updateBulba28V23DSliceFilter === 'function') updateBulba28V23DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('bulba28_v2');
            } else if (activeChar === 'bulbasaur' || activeChar === 'bulba') {
              renderBulbaLayer(bulbaState.curLayer);
              if (typeof updateBulba3DSliceFilter === 'function') updateBulba3DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('bulbasaur');
            } else if (activeChar === 'venusaur80' || activeChar === 'venusaur_80') {
              renderVenusaur80Layer(venusaur80State.curLayer);
              if (typeof updateVenusaur803DSliceFilter === 'function') updateVenusaur803DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('venusaur80');
            } else if (activeChar === 'venusaur80_v2' || activeChar === 'venusaur80v2') {
              renderVenusaur80V2Layer(venusaur80V2State.curLayer);
              if (typeof updateVenusaur80V23DSliceFilter === 'function') updateVenusaur80V23DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('venusaur80_v2');
            } else if (activeChar === 'venusaur') {
              renderVenusaurLayer(venusaurState.curLayer);
              if (typeof updateVenusaur3DSliceFilter === 'function') updateVenusaur3DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('venusaur');
            } else if (activeChar === 'buzz') {
              renderBuzzLayer(buzzState.curLayer);
              if (typeof updateBuzz3DSliceFilter === 'function') updateBuzz3DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('buzz');
            } else if (activeChar === 'buzz_balloon') {
              renderBuzzBalloonLayer(buzzBalloonState.curLayer);
              if (typeof updateBuzzBalloon3DSliceFilter === 'function') updateBuzzBalloon3DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('buzz_balloon');
            }
          }
          // 3D 藍圖停留狀態雲端對齊
          if (merged.blueprint3D && typeof merged.blueprint3D === 'object') {
            if (merged.blueprint3D.curChar) {
              try { localStorage.setItem(STORAGE_KEY_3D_CUR_CHAR, merged.blueprint3D.curChar); } catch (e) {}
              if (bulbaState) bulbaState.curChar = merged.blueprint3D.curChar;
            }
            if (merged.blueprint3D.layers && typeof merged.blueprint3D.layers === 'object') {
              Object.keys(merged.blueprint3D.layers).forEach(ck => {
                try { localStorage.setItem(STORAGE_KEY_3D_LAYER_PREFIX + ck, String(merged.blueprint3D.layers[ck])); } catch (e) {}
              });
            }
          }
          saveProgress(STORAGE_KEY_CAT,            state.catChecked);
          saveProgress(STORAGE_KEY_PKM,            state.pkmChecked);
          saveProgress(STORAGE_KEY_PKM_BUILT,      state.pkmBuilt);
          saveProgress(STORAGE_KEY_HAB,            state.habChecked);
          saveProgress(STORAGE_KEY_BENCH,          state.benchOverrides);
          saveProgress(STORAGE_KEY_AUTOFARM,       state.autoFarmChecked);
          saveProgress(STORAGE_KEY_HUMAN_RECORDS,  state.humanRecordsChecked);
          saveProgress(STORAGE_KEY_MATCHMAKER_GROUPS, state.matchmakerGroups);
          saveProgress(STORAGE_KEY_CUSTOM_STORAGE, state.customBoxes);
          saveProgress(STORAGE_KEY_CUSTOM_VIDEOS,  state.customVideos);
          saveProgress(STORAGE_KEY_CUSTOM_VIDEO_TAGS, state.customVideoTags);
          saveProgress(STORAGE_KEY_DELETED_VIDEO_TAGS, state.deletedVideoTags);
          saveProgress(STORAGE_KEY_DELETED_VIDEO_IDS, state.deletedVideoIds);

          await fb.saveCloudProgress(user.uid, merged);
          if (elSync) elSync.classList.add('hidden');
          updateAutoFarmAuthUI(user);
          renderAll();
          renderStats();
          if (state.currentTab === 'customStorage') renderCustomStorage();
          if (state.currentTab === 'regionMap') renderRegionMap();
          if (state.currentTab === 'video') renderVideoSection();

          // ─── 多裝置實時雙向監聽 (Real-time Sync) ─────────────────
          if (typeof fb.subscribeCloudProgress === 'function') {
            fb.subscribeCloudProgress(user.uid, function (remoteData, hasPendingWrites) {
            if (hasPendingWrites || !remoteData) return;
            const currentSnap = {
              catChecked:        state.catChecked        || {},
              pkmChecked:        state.pkmChecked        || {},
              pkmBuilt:          state.pkmBuilt          || {},
              habChecked:        state.habChecked        || {},
              benchOverrides:    state.benchOverrides    || {},
              autoFarmChecked:   state.autoFarmChecked   || {},
              humanRecordsChecked: state.humanRecordsChecked || {},
              matchmakerGroups:  state.matchmakerGroups  || [],
              customBoxes:       state.customBoxes       || [],
              customVideos:      state.customVideos      || [],
              customVideoTags:   state.customVideoTags   || [],
              deletedVideoTags:  state.deletedVideoTags  || [],
              deletedVideoIds:   state.deletedVideoIds   || [],
              regionAssignments: state.regionAssignments || (typeof getRegionAssignments === 'function' ? getRegionAssignments() : {}),
              voxelOverrides:    (typeof VoxelDeltaStore !== 'undefined' && typeof VoxelDeltaStore.getAllOverrides === 'function') ? VoxelDeltaStore.getAllOverrides() : {},
              blueprint3D: {
                curChar: getSaved3DChar(),
                layers: {
                  buzz: getSaved3DLayer('buzz', 1),
                  bulba: getSaved3DLayer('bulba', 1),
                  bulba28: getSaved3DLayer('bulba28', 1),
                  bulba28_v2: getSaved3DLayer('bulba28_v2', 1),
                  ivysaur: getSaved3DLayer('ivysaur', 1),
                  ivysaur40: getSaved3DLayer('ivysaur40', 1),
                  ivysaur43: getSaved3DLayer('ivysaur43', 1),
                  venusaur: getSaved3DLayer('venusaur', 1)
                }
              }
            };
            const updated = fb.mergeProgressUnion(currentSnap, remoteData);
            const isChanged = JSON.stringify(state.pkmChecked) !== JSON.stringify(updated.pkmChecked) ||
                              JSON.stringify(state.pkmBuilt) !== JSON.stringify(updated.pkmBuilt) ||
                              JSON.stringify(state.catChecked) !== JSON.stringify(updated.catChecked) ||
                              JSON.stringify(state.habChecked) !== JSON.stringify(updated.habChecked) ||
                              JSON.stringify(state.autoFarmChecked) !== JSON.stringify(updated.autoFarmChecked) ||
                              JSON.stringify(state.humanRecordsChecked) !== JSON.stringify(updated.humanRecordsChecked) ||
                              JSON.stringify(state.matchmakerGroups) !== JSON.stringify(updated.matchmakerGroups) ||
                              JSON.stringify(state.customBoxes) !== JSON.stringify(updated.customBoxes) ||
                              !areVideoListsEqual(state.customVideos, updated.customVideos) ||
                              JSON.stringify(state.customVideoTags) !== JSON.stringify(updated.customVideoTags) ||
                              JSON.stringify(state.deletedVideoTags) !== JSON.stringify(updated.deletedVideoTags) ||
                              JSON.stringify(state.deletedVideoIds) !== JSON.stringify(updated.deletedVideoIds) ||
                              JSON.stringify(state.regionAssignments) !== JSON.stringify(updated.regionAssignments) ||
                              JSON.stringify(currentSnap.voxelOverrides) !== JSON.stringify(updated.voxelOverrides) ||
                              JSON.stringify(currentSnap.blueprint3D) !== JSON.stringify(updated.blueprint3D);
            if (isChanged) {
              state.catChecked      = updated.catChecked      || {};
              state.pkmChecked      = updated.pkmChecked      || {};
              state.pkmBuilt        = updated.pkmBuilt        || {};
              state.habChecked      = updated.habChecked      || {};
              state.benchOverrides  = updated.benchOverrides  || {};
              state.autoFarmChecked = updated.autoFarmChecked || {};
              state.humanRecordsChecked = updated.humanRecordsChecked || {};
              if (updated.matchmakerGroups && Array.isArray(updated.matchmakerGroups)) {
                state.matchmakerGroups = updated.matchmakerGroups;
              }
              if (updated.customBoxes && Array.isArray(updated.customBoxes)) {
                state.customBoxes   = updated.customBoxes;
              }
              if (updated.customVideos && Array.isArray(updated.customVideos)) {
                state.customVideos  = updated.customVideos;
              }
              if (updated.customVideoTags && Array.isArray(updated.customVideoTags)) {
                state.customVideoTags = updated.customVideoTags;
              }
              if (updated.deletedVideoTags && Array.isArray(updated.deletedVideoTags)) {
                state.deletedVideoTags = updated.deletedVideoTags;
              }
              if (updated.deletedVideoIds && Array.isArray(updated.deletedVideoIds)) {
                state.deletedVideoIds = updated.deletedVideoIds;
              }
              if (updated.regionAssignments && typeof updated.regionAssignments === 'object') {
                state.regionAssignments = ensureAllRegionKeys(updated.regionAssignments);
                try {
                  localStorage.setItem('pokopia_region_assignments', JSON.stringify(state.regionAssignments));
                } catch (e) {}
              }

              // 實時監聽體素修改水合 (跨裝置即塗即現)
              if (updated.voxelOverrides && typeof VoxelDeltaStore !== 'undefined' && typeof VoxelDeltaStore.hydrateFromCloud === 'function') {
                VoxelDeltaStore.hydrateFromCloud(updated.voxelOverrides);
                // 雲端水合成功後，自動刷新當前活躍角色的 2D 切片、3D 模型與材料統計
                const activeChar = (bulbaState && bulbaState.curChar) || getSaved3DChar() || 'buzz';
                if (typeof VoxelDeltaStore !== 'undefined' && typeof VoxelDeltaStore.syncCurrentMesh === 'function') {
                  const normSyncKey = (activeChar === 'bulba') ? 'bulbasaur' : (activeChar === 'bulba28') ? 'bulbasaur28' : (activeChar === 'bulba28_v2') ? 'bulbasaur28_v2' : activeChar;
                  VoxelDeltaStore.syncCurrentMesh(normSyncKey);
                }
                if (activeChar === 'ivysaur') {
                  renderIvysaurLayer(ivysaurState.curLayer);
                  if (typeof updateIvysaur3DSliceFilter === 'function') updateIvysaur3DSliceFilter();
                  if (typeof requestThreeRender === 'function') requestThreeRender('ivysaur');
                } else if (activeChar === 'ivysaur40') {
              renderIvysaur40Layer(ivysaur40State.curLayer);
              if (typeof updateIvysaur403DSliceFilter === 'function') updateIvysaur403DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('ivysaur40');
            } else if (activeChar === 'ivysaur43') {
                  renderIvysaur43Layer(ivysaur43State.curLayer);
                  if (typeof updateIvysaur433DSliceFilter === 'function') updateIvysaur433DSliceFilter();
                  if (typeof requestThreeRender === 'function') requestThreeRender('ivysaur43');
                } else if (activeChar === 'bulba28' || activeChar === 'bulbasaur28') {
                  renderBulba28Layer(bulba28State.curLayer);
                  if (typeof updateBulba283DSliceFilter === 'function') updateBulba283DSliceFilter();
                  if (typeof requestThreeRender === 'function') requestThreeRender('bulba28');
                } else if (activeChar === 'bulba28_v2' || activeChar === 'bulbasaur28_v2') {
                  renderBulba28V2Layer(bulba28V2State.curLayer);
                  if (typeof updateBulba28V23DSliceFilter === 'function') updateBulba28V23DSliceFilter();
                  if (typeof requestThreeRender === 'function') requestThreeRender('bulba28_v2');
                } else if (activeChar === 'bulbasaur' || activeChar === 'bulba') {
                  renderBulbaLayer(bulbaState.curLayer);
                  if (typeof updateBulba3DSliceFilter === 'function') updateBulba3DSliceFilter();
                  if (typeof requestThreeRender === 'function') requestThreeRender('bulbasaur');
                } else if (activeChar === 'venusaur80' || activeChar === 'venusaur_80') {
              renderVenusaur80Layer(venusaur80State.curLayer);
              if (typeof updateVenusaur803DSliceFilter === 'function') updateVenusaur803DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('venusaur80');
            } else if (activeChar === 'venusaur80_v2' || activeChar === 'venusaur80v2') {
              renderVenusaur80V2Layer(venusaur80V2State.curLayer);
              if (typeof updateVenusaur80V23DSliceFilter === 'function') updateVenusaur80V23DSliceFilter();
              if (typeof requestThreeRender === 'function') requestThreeRender('venusaur80_v2');
            } else if (activeChar === 'venusaur') {
                  renderVenusaurLayer(venusaurState.curLayer);
                  if (typeof updateVenusaur3DSliceFilter === 'function') updateVenusaur3DSliceFilter();
                  if (typeof requestThreeRender === 'function') requestThreeRender('venusaur');
                } else if (activeChar === 'buzz') {
                  renderBuzzLayer(buzzState.curLayer);
                  if (typeof updateBuzz3DSliceFilter === 'function') updateBuzz3DSliceFilter();
                  if (typeof requestThreeRender === 'function') requestThreeRender('buzz');
                } else if (activeChar === 'buzz_balloon') {
                  renderBuzzBalloonLayer(buzzBalloonState.curLayer);
                  if (typeof updateBuzzBalloon3DSliceFilter === 'function') updateBuzzBalloon3DSliceFilter();
                  if (typeof requestThreeRender === 'function') requestThreeRender('buzz_balloon');
                }
              }
              // 實時監聽 3D 狀態水合
              if (updated.blueprint3D && typeof updated.blueprint3D === 'object') {
                if (updated.blueprint3D.curChar && bulbaState && bulbaState.curChar !== updated.blueprint3D.curChar) {
                  switchCharacterBlueprint(updated.blueprint3D.curChar);
                }
              }
              try {
                localStorage.setItem(STORAGE_KEY_CAT,            JSON.stringify(state.catChecked));
                localStorage.setItem(STORAGE_KEY_PKM,            JSON.stringify(state.pkmChecked));
                localStorage.setItem(STORAGE_KEY_PKM_BUILT,      JSON.stringify(state.pkmBuilt));
                localStorage.setItem(STORAGE_KEY_HAB,            JSON.stringify(state.habChecked));
                localStorage.setItem(STORAGE_KEY_BENCH,          JSON.stringify(state.benchOverrides));
                localStorage.setItem(STORAGE_KEY_AUTOFARM,       JSON.stringify(state.autoFarmChecked));
                localStorage.setItem(STORAGE_KEY_HUMAN_RECORDS,  JSON.stringify(state.humanRecordsChecked));
                localStorage.setItem(STORAGE_KEY_MATCHMAKER_GROUPS, JSON.stringify(state.matchmakerGroups));
                localStorage.setItem(STORAGE_KEY_CUSTOM_STORAGE, JSON.stringify(state.customBoxes));
                localStorage.setItem(STORAGE_KEY_CUSTOM_VIDEOS,  JSON.stringify(state.customVideos));
                localStorage.setItem(STORAGE_KEY_CUSTOM_VIDEO_TAGS, JSON.stringify(state.customVideoTags));
                localStorage.setItem(STORAGE_KEY_DELETED_VIDEO_TAGS, JSON.stringify(state.deletedVideoTags));
                localStorage.setItem(STORAGE_KEY_DELETED_VIDEO_IDS, JSON.stringify(state.deletedVideoIds));
              } catch (e) {}
              renderStats();
              if (state.currentTab === 'customStorage') {
                renderCustomStorage();
              } else if (state.currentTab === 'regionMap') {
                renderRegionMap();
              } else if (state.currentTab === 'video') {
                renderVideoCards();
                renderVideoTags();
                const active = getActiveVideo();
                if (active) renderTheaterPlayer(active);
              } else {
                renderAll();
              }
            }
          });
          }

        } else {
          if (elSignIn)   elSignIn.classList.remove('hidden');
          if (elUserInfo) elUserInfo.classList.add('hidden');
          if (elSync)     elSync.classList.add('hidden');
          updateAutoFarmAuthUI(null);
        }
      });

      if (typeof fb.init === 'function') {
        fb.init();
      }
    }

    // ─── PWA Service Worker 註冊與自動即時更新 ────────────────────────
    registerServiceWorker();
  }

  function registerServiceWorker() {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
          .then((registration) => {
            // 若已有等待接管的新版 SW，立即通知接管
            if (registration.waiting && navigator.serviceWorker.controller && registration.waiting.postMessage) {
              registration.waiting.postMessage({ action: 'skipWaiting' });
            }

            // 每當偵測到 sw.js 有新版本時
            registration.onupdatefound = () => {
              const installingWorker = registration.installing;
              if (installingWorker) {
                installingWorker.onstatechange = () => {
                  if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    console.log('Pokopia PWA 偵測到新版本，立即接管更新');
                    if (installingWorker.postMessage) {
                      installingWorker.postMessage({ action: 'skipWaiting' });
                    }
                  }
                };
              }
            };

            // iPad 獨立 PWA 從背景切回前景時主動檢查新版 Service Worker
            if (typeof document !== 'undefined' && document.addEventListener && typeof registration.update === 'function') {
              document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'visible') {
                  try {
                    const p = registration.update();
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                  } catch (e) {}
                }
              });
            }
          })
          .catch((err) => {
            console.warn('Pokopia ServiceWorker 註冊失敗或略過:', err);
          });

        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!refreshing) {
            refreshing = true;
            // 延遲 250ms 待 Service Worker 底層快取穩定，杜絕 Linux Chrome mmap SIGBUS 7
            setTimeout(() => {
              window.location.reload();
            }, 250);
          }
        });
      });
    }
  }

  function handlePopState(e) {
    const navState = e.state;
    if (navState && navState.tab) {
      switchTab(navState.tab, true, navState.scrollY);
      if (navState.view && navState.view !== state.currentView) {
        switchView(navState.view, true);
      }
      if (navState.modal === 'pokemonDetail' && navState.pkmId) {
        // 彈窗與底層雙重同步：底層先對齊該寶可夢卡片，同時打開彈窗
        scrollToTarget('pokemon', navState.pkmId);
        openPkmDetailModal(navState.pkmId);
        hideFloatingBackBtn();
      } else if (navState.targetId && navState.targetType) {
        closePkmDetailModal();
        scrollToTarget(navState.targetType, navState.targetId);
        showFloatingBackBtn(navState.targetType === 'pokemon' ? '棲息地總覽' : '寶可夢圖鑑');
      } else if (navState.highlightItem) {
        closePkmDetailModal();
        if (navState.prefTab) state.prefTab = navState.prefTab;
        if (typeof scrollHighlightItem === 'function') {
          scrollHighlightItem(navState.highlightItem);
        }
        hideFloatingBackBtn();
      } else {
        closePkmDetailModal();
        hideFloatingBackBtn();
        if (typeof navState.scrollY === 'number' && typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
          if (typeof setTimeout === 'function') {
            setTimeout(() => {
              if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
                window.scrollTo({ top: navState.scrollY, behavior: 'instant' });
              }
            }, 40);
          } else {
            window.scrollTo({ top: navState.scrollY, behavior: 'instant' });
          }
        }
      }
    } else {
      closePkmDetailModal();
      handleHashChange();
    }
  }

  function handleHashChange() {
    const nav = getInitialNavState();
    if (nav.tab !== state.currentTab) {
      switchTab(nav.tab, true);
    }
    if (nav.view !== state.currentView) {
      switchView(nav.view, true);
    }
    if (nav.targetId) {
      const type = nav.tab === 'habitat' ? 'pokemon' : (nav.tab === 'habitatCatalog' ? 'habitat' : null);
      if (type) {
        scrollToTarget(type, nav.targetId);
        showFloatingBackBtn(type === 'pokemon' ? '棲息地總覽' : '寶可夢圖鑑');
      }
    } else {
      hideFloatingBackBtn();
    }
  }

  // Populate Specialty Filter Dropdown (33 Official Specialties from 52poke)
  function initSpecialtyDropdown() {
    if (!DOM.specialtyFilter) return;
    const pokemons = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
    const counts = {};
    pokemons.forEach(p => {
      const specs = p.specialties || p.abilities || [];
      specs.forEach(s => {
        counts[s] = (counts[s] || 0) + 1;
      });
    });

    const sortedSpecs = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
    let html = '<option value="all">全部 (33)</option>';
    sortedSpecs.forEach(s => {
      const icon = SPECIALTY_ICONS[s] || '⭐';
      html += `<option value="${escapeHTML(s)}">${icon} ${escapeHTML(s)} (${counts[s]})</option>`;
    });
    DOM.specialtyFilter.innerHTML = html;
  }

  // TOC 目次選單 (Popover) 控制函數
  function toggleTocDropdown(show) {
    if (!DOM.tocDropdown) return;
    const isCurrentlyOpen = !DOM.tocDropdown.classList.contains('hidden');
    const targetState = typeof show === 'boolean' ? show : !isCurrentlyOpen;
    if (targetState) {
      DOM.tocDropdown.classList.remove('hidden');
      if (DOM.btnTocMenu) DOM.btnTocMenu.setAttribute('aria-expanded', 'true');
    } else {
      DOM.tocDropdown.classList.add('hidden');
      if (DOM.btnTocMenu) DOM.btnTocMenu.setAttribute('aria-expanded', 'false');
    }
  }

  function closeTocDropdown() {
    toggleTocDropdown(false);
  }

  // Event Binding
  function bindEvents() {
    // TOC 目次按鈕開關與點選外部關閉
    if (DOM.btnTocMenu) {
      DOM.btnTocMenu.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTocDropdown();
      });
    }

    // 風速狗 Logo 點擊完整回歸首頁（寶可夢圖鑑 ‧ 表格視窗）
    const brandLogo = document.getElementById('brandLogo');
    if (brandLogo) {
      brandLogo.addEventListener('click', (e) => {
        e.preventDefault();

        // 1. 清空搜尋框與重設所有篩選狀態
        if (DOM.searchInput) DOM.searchInput.value = '';
        state.searchQuery = '';
        state.selectedPkmCategory = 'all';
        state.selectedEnvFilter = 'env-all';
        state.selectedSpecialtyFilter = 'all';
        state.selectedUnlockFilter = 'all';
        state.selectedBuiltFilter = 'all';
        state.selectedRegionFilter = 'all';
        if (DOM.categoryFilter) DOM.categoryFilter.value = 'all';
        if (DOM.envFilter) DOM.envFilter.value = 'env-all';
        if (DOM.specialtyFilter) DOM.specialtyFilter.value = 'all';
        if (DOM.unlockFilter) DOM.unlockFilter.value = 'all';
        if (DOM.builtFilter) DOM.builtFilter.value = 'all';
        if (DOM.regionFilter) DOM.regionFilter.value = 'all';

        // 2. 切換至首頁（寶可夢圖鑑 + 表格視窗）
        closeTocDropdown();
        switchTab('habitat', true);
        switchView('table', true);
        pushNavHistory({ tab: 'habitat', view: 'table' });
        hideFloatingBackBtn();

        // 3. 重新渲染畫面並平滑滾動至最頂端
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    document.addEventListener('click', (e) => {
      if (DOM.tocDropdown && !DOM.tocDropdown.classList.contains('hidden')) {
        if (!DOM.tocDropdown.contains(e.target) && (!DOM.btnTocMenu || !DOM.btnTocMenu.contains(e.target))) {
          closeTocDropdown();
        }
      }
    });

    // Tab switching (推入瀏覽器歷史堆疊並自動收合目次選單)
    DOM.tabStorage.addEventListener('click', () => {
      closeTocDropdown();
      switchTab('storage', true);
      pushNavHistory({ tab: 'storage' });
      hideFloatingBackBtn();
    });
    DOM.tabHabitat.addEventListener('click', () => {
      closeTocDropdown();
      switchTab('habitat', true);
      pushNavHistory({ tab: 'habitat' });
      hideFloatingBackBtn();
    });
    DOM.tabHabitatCatalog.addEventListener('click', () => {
      closeTocDropdown();
      switchTab('habitatCatalog', true);
      pushNavHistory({ tab: 'habitatCatalog' });
      hideFloatingBackBtn();
    });

    if (DOM.tabMatchmaker) {
      DOM.tabMatchmaker.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('matchmaker', true);
        pushNavHistory({ tab: 'matchmaker' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.chkMmPreferEvo) {
      DOM.chkMmPreferEvo.addEventListener('change', (e) => {
        state.mmPreferEvo = !!e.target.checked;
        state.mmVisibleLimit = 24;
        clearSuggestedCardDrawers();
        renderMatchmaker();
      });
    }
    if (DOM.mmScopeSeg) {
      DOM.mmScopeSeg.addEventListener('click', (e) => {
        const btn = e.target.closest('.mm-scope-btn[data-mm-scope]');
        if (!btn) return;
        state.mmScope = btn.getAttribute('data-mm-scope') || 'all';
        state.mmVisibleLimit = 24;
        clearSuggestedCardDrawers();
        renderMatchmaker();
      });
    }
    if (DOM.mmRegionFilter) {
      DOM.mmRegionFilter.addEventListener('change', (e) => {
        state.mmRegionFilter = e.target.value || 'all';
        state.mmVisibleLimit = 24;
        clearSuggestedCardDrawers();
        renderMatchmaker();
      });
    }
    if (DOM.mmRegionModeSeg) {
      DOM.mmRegionModeSeg.addEventListener('click', (e) => {
        const btn = e.target.closest('.mm-region-mode-btn[data-mm-region-mode]');
        if (!btn) return;
        const nextMode = btn.getAttribute('data-mm-region-mode') || 'local';
        if (state.mmRegionMode === nextMode) return;
        state.mmRegionMode = nextMode;
        state.mmVisibleLimit = 24;
        clearSuggestedCardDrawers();
        renderMatchmaker();
      });
    }
    if (DOM.mmEnvFilter) {
      DOM.mmEnvFilter.addEventListener('change', (e) => {
        state.mmEnvFilter = e.target.value || 'all';
        state.mmVisibleLimit = 24;
        clearSuggestedCardDrawers();
        renderMatchmaker();
      });
    }
    if (DOM.mmSpecFilter) {
      DOM.mmSpecFilter.addEventListener('change', (e) => {
        state.mmSpecFilter = e.target.value || 'all';
        state.mmVisibleLimit = 24;
        clearSuggestedCardDrawers();
        renderMatchmaker();
      });
    }
    if (DOM.btnMmAddGroup) {
      DOM.btnMmAddGroup.addEventListener('click', () => {
        addMyMatchmakerGroup();
      });
    }
    if (DOM.btnMmToggleMyGroups) {
      DOM.btnMmToggleMyGroups.addEventListener('click', () => {
        state.mmMyGroupsCollapsed = !state.mmMyGroupsCollapsed;
        renderMatchmaker();
      });
    }
    if (DOM.btnMmToggleSuggested) {
      DOM.btnMmToggleSuggested.addEventListener('click', () => {
        state.mmSuggestedCollapsed = !state.mmSuggestedCollapsed;
        renderMatchmaker();
      });
    }
    if (DOM.btnMmLoadMore) {
      DOM.btnMmLoadMore.addEventListener('click', () => {
        state.mmVisibleLimit = (state.mmVisibleLimit || 24) + 24;
        renderMatchmaker();
      });
    }
    const handleMatchmakerClick = (e) => {
      const pkmTrigger = e.target.closest('.mm-member-trigger[data-pkm-id]');
      if (pkmTrigger) {
        const pid = pkmTrigger.getAttribute('data-pkm-id');
        if (pid) openPkmDetailModal(pid);
        return;
      }
      const adoptBtn = e.target.closest('[data-mm-adopt]');
      if (adoptBtn) {
        const idsRaw = adoptBtn.getAttribute('data-mm-adopt') || '';
        const nameHint = adoptBtn.getAttribute('data-mm-adopt-name') || '';
        const ids = idsRaw.split(',').filter(Boolean);
        if (ids.length > 0) adoptSuggestedMatchmakerGroup(ids, nameHint);
        return;
      }
      const markBuiltBtn = e.target.closest('[data-mm-mark-built]');
      if (markBuiltBtn) {
        const idsRaw = markBuiltBtn.getAttribute('data-mm-mark-built') || '';
        const ids = idsRaw.split(',').filter(Boolean);
        if (ids.length > 0) markMatchmakerGroupBuilt(ids);
        return;
      }
      const expandItemsBtn = e.target.closest('[data-mm-expand-items]');
      if (expandItemsBtn) {
        const key = expandItemsBtn.getAttribute('data-mm-expand-items');
        if (key) {
          toggleMatchmakerCardDrawer(key, null);
        }
        return;
      }
      const closeDrawerBtn = e.target.closest('[data-mm-drawer-close]');
      if (closeDrawerBtn) {
        const key = closeDrawerBtn.getAttribute('data-mm-drawer-close');
        if (key) {
          closeMatchmakerCardDrawer(key);
        }
        return;
      }
      const drawerTabBtn = e.target.closest('[data-mm-drawer-tab]');
      if (drawerTabBtn) {
        const key = drawerTabBtn.getAttribute('data-mm-drawer-card');
        const tabType = drawerTabBtn.getAttribute('data-mm-drawer-tab');
        const tabKey = drawerTabBtn.getAttribute('data-mm-drawer-key') || '';
        if (key && tabType) {
          openMatchmakerCardDrawerTab(key, tabType, tabKey, false);
        }
        return;
      }
      const prefTagBtn = e.target.closest('[data-mm-pref-card]');
      if (prefTagBtn) {
        const key = prefTagBtn.getAttribute('data-mm-pref-card');
        const tabType = prefTagBtn.getAttribute('data-mm-pref-type');
        const tabKey = prefTagBtn.getAttribute('data-mm-pref-key') || '';
        if (key && tabType && tabKey) {
          openMatchmakerCardDrawerTab(key, tabType, tabKey, true);
        }
        return;
      }
      const openPickerBtn = e.target.closest('[data-mm-open-picker]');
      if (openPickerBtn) {
        const gid = openPickerBtn.getAttribute('data-mm-open-picker');
        state.mmActivePickerGroupId = (state.mmActivePickerGroupId === gid) ? null : gid;
        state.mmPickerQuery = '';
        renderMatchmaker();
        return;
      }
      const pickOptBtn = e.target.closest('[data-mm-pick-pkm]');
      if (pickOptBtn) {
        const gid = pickOptBtn.getAttribute('data-mm-pick-group');
        const pid = pickOptBtn.getAttribute('data-mm-pick-pkm');
        if (gid && pid) addMemberToMyMatchmakerGroup(gid, pid);
        return;
      }
      const removeMemberBtn = e.target.closest('[data-mm-remove-member]');
      if (removeMemberBtn) {
        const gid = removeMemberBtn.getAttribute('data-mm-group-id');
        const pid = removeMemberBtn.getAttribute('data-mm-remove-member');
        if (gid && pid) removeMemberFromMyMatchmakerGroup(gid, pid);
        return;
      }
      const delGroupBtn = e.target.closest('[data-mm-delete-group]');
      if (delGroupBtn) {
        const gid = delGroupBtn.getAttribute('data-mm-delete-group');
        if (gid) deleteMyMatchmakerGroup(gid);
        return;
      }
    };
    if (DOM.mmMyGroupsList) {
      DOM.mmMyGroupsList.addEventListener('click', handleMatchmakerClick);
      DOM.mmMyGroupsList.addEventListener('change', (e) => {
        const nameInput = e.target.closest('.mm-group-name-input[data-mm-rename]');
        if (nameInput) {
          const gid = nameInput.getAttribute('data-mm-rename');
          const grp = (state.matchmakerGroups || []).find(g => g.id === gid);
          if (grp) {
            grp.name = nameInput.value.trim() || '我的房屋';
            saveProgress(STORAGE_KEY_MATCHMAKER_GROUPS, state.matchmakerGroups);
          }
        }
      });
      DOM.mmMyGroupsList.addEventListener('input', (e) => {
        const searchInp = e.target.closest('.mm-picker-search[data-mm-picker-search]');
        if (searchInp) {
          state.mmPickerQuery = searchInp.value || '';
          const gid = searchInp.getAttribute('data-mm-picker-search');
          renderMatchmakerPickerGrid(gid);
        }
      });
    }
    if (DOM.mmSuggestedList) {
      DOM.mmSuggestedList.addEventListener('click', handleMatchmakerClick);
    }

    if (DOM.tabLitter) {
      DOM.tabLitter.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('litter', true);
        pushNavHistory({ tab: 'litter' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.tabHumanRecords) {
      DOM.tabHumanRecords.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('humanRecords', true);
        pushNavHistory({ tab: 'humanRecords' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.btnHrCardView) {
      DOM.btnHrCardView.addEventListener('click', () => {
        state.hrViewMode = 'card';
        renderHumanRecords();
      });
    }
    if (DOM.btnHrTableView) {
      DOM.btnHrTableView.addEventListener('click', () => {
        state.hrViewMode = 'table';
        renderHumanRecords();
      });
    }
    if (DOM.chkHrRewardOnly) {
      DOM.chkHrRewardOnly.addEventListener('change', (e) => {
        state.hrRewardOnly = !!e.target.checked;
        renderHumanRecords();
      });
    }
    if (DOM.chkHrPhotoOnly) {
      DOM.chkHrPhotoOnly.addEventListener('change', (e) => {
        state.hrPhotoOnly = !!e.target.checked;
        renderHumanRecords();
      });
    }
    if (DOM.selHrStatus) {
      DOM.selHrStatus.addEventListener('change', (e) => {
        state.hrStatus = e.target.value || 'all';
        renderHumanRecords();
      });
    }
    if (DOM.hrRegionPills) {
      DOM.hrRegionPills.addEventListener('click', (e) => {
        const pill = e.target && e.target.closest ? e.target.closest('.hr-filter-pill[data-region]') : null;
        if (pill) {
          state.hrRegion = pill.dataset.region || 'all';
          renderHumanRecords();
        }
      });
    }
    if (DOM.hrTypePills) {
      DOM.hrTypePills.addEventListener('click', (e) => {
        const pill = e.target && e.target.closest ? e.target.closest('.hr-filter-pill[data-type]') : null;
        if (pill) {
          state.hrType = pill.dataset.type || 'all';
          renderHumanRecords();
        }
      });
    }
    const handleHrContainerClick = (e) => {
      const chkBtn = e.target && e.target.closest ? e.target.closest('[data-hr-toggle]') : null;
      if (chkBtn && chkBtn.dataset.hrToggle) {
        e.stopPropagation();
        toggleHumanRecord(chkBtn.dataset.hrToggle);
        return;
      }
      const thumbBtn = e.target && e.target.closest ? e.target.closest('[data-hr-lightbox]') : null;
      if (thumbBtn && thumbBtn.dataset.hrLightbox) {
        e.stopPropagation();
        const recId = thumbBtn.dataset.hrLightbox;
        const db = window.POKOPIA_HUMAN_RECORDS_DATA;
        const rec = db && Array.isArray(db.records) ? db.records.find(r => r.id === recId) : null;
        if (rec && rec.img) {
          const cap = `#${String(rec.num).padStart(3, '0')} ${rec.name}（${rec.en}）· ${rec.regionName}${rec.hint ? ' — ' + rec.hint : ''}`;
          openLightbox(rec.img, cap);
        }
      }
    };
    if (DOM.hrCardGrid) DOM.hrCardGrid.addEventListener('click', handleHrContainerClick);
    if (DOM.hrTableBody) DOM.hrTableBody.addEventListener('click', handleHrContainerClick);

    if (DOM.btnLitterByMaterial) {
      DOM.btnLitterByMaterial.addEventListener('click', () => {
        state.litterMode = 'material';
        renderLitter();
      });
    }
    if (DOM.btnLitterByPokemon) {
      DOM.btnLitterByPokemon.addEventListener('click', () => {
        state.litterMode = 'pokemon';
        renderLitter();
      });
    }
    if (DOM.chkLitterUnlockedOnly) {
      DOM.chkLitterUnlockedOnly.addEventListener('change', (e) => {
        state.litterUnlockedOnly = !!e.target.checked;
        renderLitter();
      });
    }
    if (DOM.litterMaterialGrid) {
      DOM.litterMaterialGrid.addEventListener('click', (e) => {
        const chip = e.target && e.target.closest ? e.target.closest('.litter-pkm-chip[data-pkm-id]') : null;
        if (chip && chip.dataset.pkmId) {
          openPkmDetailModal(chip.dataset.pkmId);
        }
      });
    }
    if (DOM.litterPokemonTableBody) {
      DOM.litterPokemonTableBody.addEventListener('click', (e) => {
        const row = e.target && e.target.closest ? e.target.closest('tr[data-pkm-id]') : null;
        if (row && row.dataset.pkmId) {
          openPkmDetailModal(row.dataset.pkmId);
        }
      });
    }

    if (DOM.tabRecipe) {
      DOM.tabRecipe.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('recipe', true);
        pushNavHistory({ tab: 'recipe' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.tabPreferences) {
      DOM.tabPreferences.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('preferences', true);
        pushNavHistory({ tab: 'preferences' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.tabAutoFarm) {
      DOM.tabAutoFarm.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('autofarm', true);
        pushNavHistory({ tab: 'autofarm' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.btnAutoFarmNav) {
      DOM.btnAutoFarmNav.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('autofarm', true);
        pushNavHistory({ tab: 'autofarm' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.tabCustomStorage) {
      DOM.tabCustomStorage.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('customStorage', true);
        pushNavHistory({ tab: 'customStorage' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.tabRegionMap) {
      DOM.tabRegionMap.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('regionMap', true);
        pushNavHistory({ tab: 'regionMap' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.tabVideo) {
      DOM.tabVideo.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('video', true);
        pushNavHistory({ tab: 'video' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.tabBuzz3d) {
      DOM.tabBuzz3d.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('buzz3d', true);
        pushNavHistory({ tab: 'buzz3d' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.btnCustomStorageNav) {
      DOM.btnCustomStorageNav.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('customStorage', true);
        pushNavHistory({ tab: 'customStorage' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.btnVideoNav) {
      DOM.btnVideoNav.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('video', true);
        pushNavHistory({ tab: 'video' });
        hideFloatingBackBtn();
      });
    }

    if (DOM.btnBuzz3dNav) {
      DOM.btnBuzz3dNav.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('buzz3d', true);
        pushNavHistory({ tab: 'buzz3d' });
        hideFloatingBackBtn();
      });
    }

    // 3D 藍圖次級角色切換與巴斯光年 / 妙蛙種子雙工作台事件綁定
    if (DOM.btnSubBuzz) {
      DOM.btnSubBuzz.addEventListener('click', () => switchCharacterBlueprint('buzz'));
    }
    if (DOM.btnSubBulba28) {
      DOM.btnSubBulba28.addEventListener('click', () => switchCharacterBlueprint('bulba28'));
    }
    if (DOM.btnSubBulba28V2) {
      DOM.btnSubBulba28V2.addEventListener('click', () => switchCharacterBlueprint('bulba28_v2'));
    }
    if (DOM.btnSubBulba) {
      DOM.btnSubBulba.addEventListener('click', () => switchCharacterBlueprint('bulba'));
    }
    if (DOM.btnSubIvysaur40) {
      DOM.btnSubIvysaur40.addEventListener('click', () => switchCharacterBlueprint('ivysaur40'));
    }
    if (DOM.btnSubIvysaur43) {
      DOM.btnSubIvysaur43.addEventListener('click', () => switchCharacterBlueprint('ivysaur40'));
    }
    if (DOM.btnSubIvysaur) {
      DOM.btnSubIvysaur.addEventListener('click', () => switchCharacterBlueprint('ivysaur'));
    }
    if (DOM.btnSubVenusaur80) {
      DOM.btnSubVenusaur80.addEventListener('click', () => switchCharacterBlueprint('venusaur80'));
    }
    if (DOM.btnSubVenusaur80V2) {
      DOM.btnSubVenusaur80V2.addEventListener('click', () => switchCharacterBlueprint('venusaur80_v2'));
    }
    if (DOM.btnSubVenusaur) {
      DOM.btnSubVenusaur.addEventListener('click', () => switchCharacterBlueprint('venusaur'));
    }
    if (DOM.btnSubBuzzBalloon) {
      DOM.btnSubBuzzBalloon.addEventListener('click', () => switchCharacterBlueprint('buzz_balloon'));
    }
    // 巴斯光年事件
    if (DOM.btnBuzzModeFull) {
      DOM.btnBuzzModeFull.addEventListener('click', () => switchBuzz3DMode('full'));
    }
    if (DOM.btnBuzzModeSlice) {
      DOM.btnBuzzModeSlice.addEventListener('click', () => switchBuzz3DMode('slice'));
    }
    if (DOM.btnBuzzModeSketchfab) {
      DOM.btnBuzzModeSketchfab.addEventListener('click', () => switchBuzz3DMode('sketchfab'));
    }
    if (DOM.btnBuzzPrevLayer) {
      DOM.btnBuzzPrevLayer.addEventListener('click', () => setBuzzLayer(buzzState.curLayer - 1));
    }
    if (DOM.btnBuzzNextLayer) {
      DOM.btnBuzzNextLayer.addEventListener('click', () => setBuzzLayer(buzzState.curLayer + 1));
    }
    if (DOM.buzzLayerSlider) {
      DOM.buzzLayerSlider.addEventListener('input', (e) => setBuzzLayer(Number(e.target.value)));
    }
    // 妙蛙種子事件
    if (DOM.btnBulbaModeFull) {
      DOM.btnBulbaModeFull.addEventListener('click', () => switchBulba3DMode('full'));
    }
    if (DOM.btnBulbaModeSlice) {
      DOM.btnBulbaModeSlice.addEventListener('click', () => switchBulba3DMode('slice'));
    }
    if (DOM.btnBulbaPrevLayer) {
      DOM.btnBulbaPrevLayer.addEventListener('click', () => setBulbaLayer(bulbaState.curLayer - 1));
    }
    if (DOM.btnBulbaNextLayer) {
      DOM.btnBulbaNextLayer.addEventListener('click', () => setBulbaLayer(bulbaState.curLayer + 1));
    }
    if (DOM.bulbaLayerSlider) {
      DOM.bulbaLayerSlider.addEventListener('input', (e) => setBulbaLayer(Number(e.target.value)));
    }

    // 切片指南縮放按鈕與拖曳平移 (Zoom & Pan)
    const buzzContainer = DOM.buzzVoxelGrid ? DOM.buzzVoxelGrid.closest('.bulba-grid-container') : null;
    const buzzWorkspace = DOM.buzzVoxelGrid ? DOM.buzzVoxelGrid.closest('.bulba-grid-workspace') : null;
    if (buzzContainer && buzzWorkspace) {
      setupSliceZoomPan(buzzContainer, buzzWorkspace, buzzState.zoom);
    }
    if (DOM.btnBuzzZoomIn) {
      DOM.btnBuzzZoomIn.addEventListener('click', () => changeSliceZoom(buzzWorkspace, buzzState.zoom, 1.25));
    }
    if (DOM.btnBuzzZoomOut) {
      DOM.btnBuzzZoomOut.addEventListener('click', () => changeSliceZoom(buzzWorkspace, buzzState.zoom, 0.8));
    }
    if (DOM.btnBuzzZoomReset) {
      DOM.btnBuzzZoomReset.addEventListener('click', () => changeSliceZoom(buzzWorkspace, buzzState.zoom, 1.0, true, buzzContainer));
    }

    const bulbaContainer = DOM.bulbaVoxelGrid ? DOM.bulbaVoxelGrid.closest('.bulba-grid-container') : null;
    const bulbaWorkspace = DOM.bulbaVoxelGrid ? DOM.bulbaVoxelGrid.closest('.bulba-grid-workspace') : null;
    if (bulbaContainer && bulbaWorkspace) {
      setupSliceZoomPan(bulbaContainer, bulbaWorkspace, bulbaState.zoom);
    }
    if (DOM.btnBulbaZoomIn) {
      DOM.btnBulbaZoomIn.addEventListener('click', () => changeSliceZoom(bulbaWorkspace, bulbaState.zoom, 1.25));
    }
    if (DOM.btnBulbaZoomOut) {
      DOM.btnBulbaZoomOut.addEventListener('click', () => changeSliceZoom(bulbaWorkspace, bulbaState.zoom, 0.8));
    }
    if (DOM.btnBulbaZoomReset) {
      DOM.btnBulbaZoomReset.addEventListener('click', () => changeSliceZoom(bulbaWorkspace, bulbaState.zoom, 1.0, true, bulbaContainer));
    }

    // 妙蛙種子 (28層精巧版) 事件
    if (DOM.btnBulba28ModeFull) {
      DOM.btnBulba28ModeFull.addEventListener('click', () => switchBulba283DMode('full'));
    }
    if (DOM.btnBulba28ModeSlice) {
      DOM.btnBulba28ModeSlice.addEventListener('click', () => switchBulba283DMode('slice'));
    }
    if (DOM.btnBulba28PrevLayer) {
      DOM.btnBulba28PrevLayer.addEventListener('click', () => setBulba28Layer(bulba28State.curLayer - 1));
    }
    if (DOM.btnBulba28NextLayer) {
      DOM.btnBulba28NextLayer.addEventListener('click', () => setBulba28Layer(bulba28State.curLayer + 1));
    }
    if (DOM.bulba28LayerSlider) {
      DOM.bulba28LayerSlider.addEventListener('input', (e) => setBulba28Layer(Number(e.target.value)));
    }

    const bulba28Container = DOM.bulba28VoxelGrid ? DOM.bulba28VoxelGrid.closest('.bulba-grid-container') : null;
    const bulba28Workspace = DOM.bulba28VoxelGrid ? DOM.bulba28VoxelGrid.closest('.bulba-grid-workspace') : null;
    if (bulba28Container && bulba28Workspace) {
      setupSliceZoomPan(bulba28Container, bulba28Workspace, bulba28State.zoom);
    }
    if (DOM.btnBulba28ZoomIn) {
      DOM.btnBulba28ZoomIn.addEventListener('click', () => changeSliceZoom(bulba28Workspace, bulba28State.zoom, 1.25));
    }
    if (DOM.btnBulba28ZoomOut) {
      DOM.btnBulba28ZoomOut.addEventListener('click', () => changeSliceZoom(bulba28Workspace, bulba28State.zoom, 0.8));
    }
    if (DOM.btnBulba28ZoomReset) {
      DOM.btnBulba28ZoomReset.addEventListener('click', () => changeSliceZoom(bulba28Workspace, bulba28State.zoom, 1.0, true, bulba28Container));
    }

    // 妙蛙種子 (28層・超採樣) 事件
    if (DOM.btnBulba28V2ModeFull) {
      DOM.btnBulba28V2ModeFull.addEventListener('click', () => switchBulba28V23DMode('full'));
    }
    if (DOM.btnBulba28V2ModeSlice) {
      DOM.btnBulba28V2ModeSlice.addEventListener('click', () => switchBulba28V23DMode('slice'));
    }
    if (DOM.btnBulba28V2PrevLayer) {
      DOM.btnBulba28V2PrevLayer.addEventListener('click', () => setBulba28V2Layer(bulba28V2State.curLayer - 1));
    }
    if (DOM.btnBulba28V2NextLayer) {
      DOM.btnBulba28V2NextLayer.addEventListener('click', () => setBulba28V2Layer(bulba28V2State.curLayer + 1));
    }
    if (DOM.bulba28V2LayerSlider) {
      DOM.bulba28V2LayerSlider.addEventListener('input', (e) => setBulba28V2Layer(Number(e.target.value)));
    }

    const bulba28V2Container = DOM.bulba28V2VoxelGrid ? DOM.bulba28V2VoxelGrid.closest('.bulba-grid-container') : null;
    const bulba28V2Workspace = DOM.bulba28V2VoxelGrid ? DOM.bulba28V2VoxelGrid.closest('.bulba-grid-workspace') : null;
    if (bulba28V2Container && bulba28V2Workspace) {
      setupSliceZoomPan(bulba28V2Container, bulba28V2Workspace, bulba28V2State.zoom);
    }
    if (DOM.btnBulba28V2ZoomIn) {
      DOM.btnBulba28V2ZoomIn.addEventListener('click', () => changeSliceZoom(bulba28V2Workspace, bulba28V2State.zoom, 1.25));
    }
    if (DOM.btnBulba28V2ZoomOut) {
      DOM.btnBulba28V2ZoomOut.addEventListener('click', () => changeSliceZoom(bulba28V2Workspace, bulba28V2State.zoom, 0.8));
    }
    if (DOM.btnBulba28V2ZoomReset) {
      DOM.btnBulba28V2ZoomReset.addEventListener('click', () => changeSliceZoom(bulba28V2Workspace, bulba28V2State.zoom, 1.0, true, bulba28V2Container));
    }

    // 妙蛙草 (40層精巧版) 事件
    const ivysaur40FullBtn = DOM.btnIvysaur40ModeFull || DOM.btnIvysaur43ModeFull;
    if (ivysaur40FullBtn) {
      ivysaur40FullBtn.addEventListener('click', () => switchIvysaur403DMode('full'));
    }
    const ivysaur40SliceBtn = DOM.btnIvysaur40ModeSlice || DOM.btnIvysaur43ModeSlice;
    if (ivysaur40SliceBtn) {
      ivysaur40SliceBtn.addEventListener('click', () => switchIvysaur403DMode('slice'));
    }
    const ivysaur40PrevBtn = DOM.btnIvysaur40PrevLayer || DOM.btnIvysaur43PrevLayer;
    if (ivysaur40PrevBtn) {
      ivysaur40PrevBtn.addEventListener('click', () => setIvysaur40Layer(ivysaur40State.curLayer - 1));
    }
    const ivysaur40NextBtn = DOM.btnIvysaur40NextLayer || DOM.btnIvysaur43NextLayer;
    if (ivysaur40NextBtn) {
      ivysaur40NextBtn.addEventListener('click', () => setIvysaur40Layer(ivysaur40State.curLayer + 1));
    }
    const ivysaur40Slider = DOM.ivysaur40LayerSlider || DOM.ivysaur43LayerSlider;
    if (ivysaur40Slider) {
      ivysaur40Slider.addEventListener('input', (e) => setIvysaur40Layer(Number(e.target.value)));
    }

    const ivysaur40Grid = DOM.ivysaur40VoxelGrid || DOM.ivysaur43VoxelGrid;
    const ivysaur40Container = ivysaur40Grid ? ivysaur40Grid.closest('.bulba-grid-container') : null;
    const ivysaur40Workspace = ivysaur40Grid ? ivysaur40Grid.closest('.bulba-grid-workspace') : null;
    if (ivysaur40Container && ivysaur40Workspace) {
      setupSliceZoomPan(ivysaur40Container, ivysaur40Workspace, ivysaur40State.zoom);
    }
    const ivysaur40ZoomInBtn = DOM.btnIvysaur40ZoomIn || DOM.btnIvysaur43ZoomIn;
    if (ivysaur40ZoomInBtn) {
      ivysaur40ZoomInBtn.addEventListener('click', () => changeSliceZoom(ivysaur40Workspace, ivysaur40State.zoom, 1.25));
    }
    const ivysaur40ZoomOutBtn = DOM.btnIvysaur40ZoomOut || DOM.btnIvysaur43ZoomOut;
    if (ivysaur40ZoomOutBtn) {
      ivysaur40ZoomOutBtn.addEventListener('click', () => changeSliceZoom(ivysaur40Workspace, ivysaur40State.zoom, 0.8));
    }
    const ivysaur40ZoomResetBtn = DOM.btnIvysaur40ZoomReset || DOM.btnIvysaur43ZoomReset;
    if (ivysaur40ZoomResetBtn) {
      ivysaur40ZoomResetBtn.addEventListener('click', () => changeSliceZoom(ivysaur40Workspace, ivysaur40State.zoom, 1.0, true, ivysaur40Container));
    }

    // 妙蛙草事件
    if (DOM.btnIvysaurModeFull) {
      DOM.btnIvysaurModeFull.addEventListener('click', () => switchIvysaur3DMode('full'));
    }
    if (DOM.btnIvysaurModeSlice) {
      DOM.btnIvysaurModeSlice.addEventListener('click', () => switchIvysaur3DMode('slice'));
    }
    if (DOM.btnIvysaurModeSketchfab) {
      DOM.btnIvysaurModeSketchfab.addEventListener('click', () => switchIvysaur3DMode('sketchfab'));
    }
    if (DOM.btnIvysaurPrevLayer) {
      DOM.btnIvysaurPrevLayer.addEventListener('click', () => setIvysaurLayer(ivysaurState.curLayer - 1));
    }
    if (DOM.btnIvysaurNextLayer) {
      DOM.btnIvysaurNextLayer.addEventListener('click', () => setIvysaurLayer(ivysaurState.curLayer + 1));
    }
    if (DOM.ivysaurLayerSlider) {
      DOM.ivysaurLayerSlider.addEventListener('input', (e) => setIvysaurLayer(Number(e.target.value)));
    }

    const ivysaurContainer = DOM.ivysaurVoxelGrid ? DOM.ivysaurVoxelGrid.closest('.bulba-grid-container') : null;
    const ivysaurWorkspace = DOM.ivysaurVoxelGrid ? DOM.ivysaurVoxelGrid.closest('.bulba-grid-workspace') : null;
    if (ivysaurContainer && ivysaurWorkspace) {
      setupSliceZoomPan(ivysaurContainer, ivysaurWorkspace, ivysaurState.zoom);
    }
    if (DOM.btnIvysaurZoomIn) {
      DOM.btnIvysaurZoomIn.addEventListener('click', () => changeSliceZoom(ivysaurWorkspace, ivysaurState.zoom, 1.25));
    }
    if (DOM.btnIvysaurZoomOut) {
      DOM.btnIvysaurZoomOut.addEventListener('click', () => changeSliceZoom(ivysaurWorkspace, ivysaurState.zoom, 0.8));
    }
    if (DOM.btnIvysaurZoomReset) {
      DOM.btnIvysaurZoomReset.addEventListener('click', () => changeSliceZoom(ivysaurWorkspace, ivysaurState.zoom, 1.0, true, ivysaurContainer));
    }

    // 妙蛙花 (80層精巧版) 事件
    if (DOM.btnVenusaur80ModeFull) {
      DOM.btnVenusaur80ModeFull.addEventListener('click', () => switchVenusaur803DMode('full'));
    }
    if (DOM.btnVenusaur80ModeSlice) {
      DOM.btnVenusaur80ModeSlice.addEventListener('click', () => switchVenusaur803DMode('slice'));
    }
    if (DOM.btnVenusaur80ModeSketchfab) {
      DOM.btnVenusaur80ModeSketchfab.addEventListener('click', () => switchVenusaur803DMode('sketchfab'));
    }
    if (DOM.btnVenusaur80PrevLayer) {
      DOM.btnVenusaur80PrevLayer.addEventListener('click', () => setVenusaur80Layer(venusaur80State.curLayer - 1));
    }
    if (DOM.btnVenusaur80NextLayer) {
      DOM.btnVenusaur80NextLayer.addEventListener('click', () => setVenusaur80Layer(venusaur80State.curLayer + 1));
    }
    if (DOM.venusaur80LayerSlider) {
      DOM.venusaur80LayerSlider.addEventListener('input', (e) => setVenusaur80Layer(Number(e.target.value)));
    }

    const venusaur80Container = DOM.venusaur80VoxelGrid ? DOM.venusaur80VoxelGrid.closest('.bulba-grid-container') : null;
    const venusaur80Workspace = DOM.venusaur80VoxelGrid ? DOM.venusaur80VoxelGrid.closest('.bulba-grid-workspace') : null;
    if (venusaur80Container && venusaur80Workspace) {
      setupSliceZoomPan(venusaur80Container, venusaur80Workspace, venusaur80State.zoom);
    }
    if (DOM.btnVenusaur80ZoomIn) {
      DOM.btnVenusaur80ZoomIn.addEventListener('click', () => changeSliceZoom(venusaur80Workspace, venusaur80State.zoom, 1.25));
    }
    if (DOM.btnVenusaur80ZoomOut) {
      DOM.btnVenusaur80ZoomOut.addEventListener('click', () => changeSliceZoom(venusaur80Workspace, venusaur80State.zoom, 0.8));
    }
    if (DOM.btnVenusaur80ZoomReset) {
      DOM.btnVenusaur80ZoomReset.addEventListener('click', () => changeSliceZoom(venusaur80Workspace, venusaur80State.zoom, 1.0, true, venusaur80Container));
    }

    // 妙蛙花 (80層動態版) 事件
    if (DOM.btnVenusaur80V2ModeFull) {
      DOM.btnVenusaur80V2ModeFull.addEventListener('click', () => switchVenusaur80V23DMode('full'));
    }
    if (DOM.btnVenusaur80V2ModeSlice) {
      DOM.btnVenusaur80V2ModeSlice.addEventListener('click', () => switchVenusaur80V23DMode('slice'));
    }
    if (DOM.btnVenusaur80V2ModeSketchfab) {
      DOM.btnVenusaur80V2ModeSketchfab.addEventListener('click', () => switchVenusaur80V23DMode('sketchfab'));
    }
    if (DOM.btnVenusaur80V2PrevLayer) {
      DOM.btnVenusaur80V2PrevLayer.addEventListener('click', () => setVenusaur80V2Layer(venusaur80V2State.curLayer - 1));
    }
    if (DOM.btnVenusaur80V2NextLayer) {
      DOM.btnVenusaur80V2NextLayer.addEventListener('click', () => setVenusaur80V2Layer(venusaur80V2State.curLayer + 1));
    }
    if (DOM.venusaur80_v2LayerSlider) {
      DOM.venusaur80_v2LayerSlider.addEventListener('input', (e) => setVenusaur80V2Layer(Number(e.target.value)));
    }

    const venusaur80V2Container = DOM.venusaur80_v2VoxelGrid ? DOM.venusaur80_v2VoxelGrid.closest('.bulba-grid-container') : null;
    const venusaur80V2Workspace = DOM.venusaur80_v2VoxelGrid ? DOM.venusaur80_v2VoxelGrid.closest('.bulba-grid-workspace') : null;
    if (venusaur80V2Container && venusaur80V2Workspace) {
      setupSliceZoomPan(venusaur80V2Container, venusaur80V2Workspace, venusaur80V2State.zoom);
    }
    if (DOM.btnVenusaur80V2ZoomIn) {
      DOM.btnVenusaur80V2ZoomIn.addEventListener('click', () => changeSliceZoom(venusaur80V2Workspace, venusaur80V2State.zoom, 1.25));
    }
    if (DOM.btnVenusaur80V2ZoomOut) {
      DOM.btnVenusaur80V2ZoomOut.addEventListener('click', () => changeSliceZoom(venusaur80V2Workspace, venusaur80V2State.zoom, 0.8));
    }
    if (DOM.btnVenusaur80V2ZoomReset) {
      DOM.btnVenusaur80V2ZoomReset.addEventListener('click', () => changeSliceZoom(venusaur80V2Workspace, venusaur80V2State.zoom, 1.0, true, venusaur80V2Container));
    }

    // 妙蛙花事件
    if (DOM.btnVenusaurModeFull) {
      DOM.btnVenusaurModeFull.addEventListener('click', () => switchVenusaur3DMode('full'));
    }
    if (DOM.btnVenusaurModeSlice) {
      DOM.btnVenusaurModeSlice.addEventListener('click', () => switchVenusaur3DMode('slice'));
    }
    if (DOM.btnVenusaurModeSketchfab) {
      DOM.btnVenusaurModeSketchfab.addEventListener('click', () => switchVenusaur3DMode('sketchfab'));
    }
    if (DOM.btnVenusaurPrevLayer) {
      DOM.btnVenusaurPrevLayer.addEventListener('click', () => setVenusaurLayer(venusaurState.curLayer - 1));
    }
    if (DOM.btnVenusaurNextLayer) {
      DOM.btnVenusaurNextLayer.addEventListener('click', () => setVenusaurLayer(venusaurState.curLayer + 1));
    }
    if (DOM.venusaurLayerSlider) {
      DOM.venusaurLayerSlider.addEventListener('input', (e) => setVenusaurLayer(Number(e.target.value)));
    }

    const venusaurContainer = DOM.venusaurVoxelGrid ? DOM.venusaurVoxelGrid.closest('.bulba-grid-container') : null;
    const venusaurWorkspace = DOM.venusaurVoxelGrid ? DOM.venusaurVoxelGrid.closest('.bulba-grid-workspace') : null;
    if (venusaurContainer && venusaurWorkspace) {
      setupSliceZoomPan(venusaurContainer, venusaurWorkspace, venusaurState.zoom);
    }
    if (DOM.btnVenusaurZoomIn) {
      DOM.btnVenusaurZoomIn.addEventListener('click', () => changeSliceZoom(venusaurWorkspace, venusaurState.zoom, 1.25));
    }
    if (DOM.btnVenusaurZoomOut) {
      DOM.btnVenusaurZoomOut.addEventListener('click', () => changeSliceZoom(venusaurWorkspace, venusaurState.zoom, 0.8));
    }
    if (DOM.btnVenusaurZoomReset) {
      DOM.btnVenusaurZoomReset.addEventListener('click', () => changeSliceZoom(venusaurWorkspace, venusaurState.zoom, 1.0, true, venusaurContainer));
    }

    // 巴斯光年 (45層氣球版) 事件
    if (DOM.btnBuzzBalloonModeFull) {
      DOM.btnBuzzBalloonModeFull.addEventListener('click', () => switchBuzzBalloon3DMode('full'));
    }
    if (DOM.btnBuzzBalloonModeSlice) {
      DOM.btnBuzzBalloonModeSlice.addEventListener('click', () => switchBuzzBalloon3DMode('slice'));
    }
    if (DOM.btnBuzzBalloonModeSketchfab) {
      DOM.btnBuzzBalloonModeSketchfab.addEventListener('click', () => switchBuzzBalloon3DMode('sketchfab'));
    }
    if (DOM.btnBuzzBalloonPrevLayer) {
      DOM.btnBuzzBalloonPrevLayer.addEventListener('click', () => setBuzzBalloonLayer(buzzBalloonState.curLayer - 1));
    }
    if (DOM.btnBuzzBalloonNextLayer) {
      DOM.btnBuzzBalloonNextLayer.addEventListener('click', () => setBuzzBalloonLayer(buzzBalloonState.curLayer + 1));
    }
    if (DOM.buzz_balloonLayerSlider) {
      DOM.buzz_balloonLayerSlider.addEventListener('input', (e) => setBuzzBalloonLayer(Number(e.target.value)));
    }

    const buzzBalloonContainer = DOM.buzz_balloonVoxelGrid ? DOM.buzz_balloonVoxelGrid.closest('.bulba-grid-container') : null;
    const buzzBalloonWorkspace = DOM.buzz_balloonVoxelGrid ? DOM.buzz_balloonVoxelGrid.closest('.bulba-grid-workspace') : null;
    if (buzzBalloonContainer && buzzBalloonWorkspace) {
      setupSliceZoomPan(buzzBalloonContainer, buzzBalloonWorkspace, buzzBalloonState.zoom);
    }
    if (DOM.btnBuzzBalloonZoomIn) {
      DOM.btnBuzzBalloonZoomIn.addEventListener('click', () => changeSliceZoom(buzzBalloonWorkspace, buzzBalloonState.zoom, 1.25));
    }
    if (DOM.btnBuzzBalloonZoomOut) {
      DOM.btnBuzzBalloonZoomOut.addEventListener('click', () => changeSliceZoom(buzzBalloonWorkspace, buzzBalloonState.zoom, 0.8));
    }
    if (DOM.btnBuzzBalloonZoomReset) {
      DOM.btnBuzzBalloonZoomReset.addEventListener('click', () => changeSliceZoom(buzzBalloonWorkspace, buzzBalloonState.zoom, 1.0, true, buzzBalloonContainer));
    }

    // 同步初始化各角色滑桿數值為保存之層數
    if (DOM.buzzLayerSlider) DOM.buzzLayerSlider.value = buzzState.curLayer;
    if (DOM.buzz_balloonLayerSlider) DOM.buzz_balloonLayerSlider.value = buzzBalloonState.curLayer;
    if (DOM.bulbaLayerSlider) DOM.bulbaLayerSlider.value = bulbaState.curLayer;
    if (DOM.bulba28LayerSlider) DOM.bulba28LayerSlider.value = bulba28State.curLayer;
    if (DOM.bulba28V2LayerSlider) DOM.bulba28V2LayerSlider.value = bulba28V2State.curLayer;
    if (DOM.ivysaur40LayerSlider) DOM.ivysaur40LayerSlider.value = ivysaur40State.curLayer;
    if (DOM.ivysaur43LayerSlider) DOM.ivysaur43LayerSlider.value = ivysaur40State.curLayer;
    if (DOM.ivysaurLayerSlider) DOM.ivysaurLayerSlider.value = ivysaurState.curLayer;
    if (DOM.venusaur80LayerSlider) DOM.venusaur80LayerSlider.value = venusaur80State.curLayer;
    if (DOM.venusaur80_v2LayerSlider) DOM.venusaur80_v2LayerSlider.value = venusaur80V2State.curLayer;
    if (DOM.venusaurLayerSlider) DOM.venusaurLayerSlider.value = venusaurState.curLayer;

    // View mode switching
    DOM.btnCardView.addEventListener('click', () => {
      switchView('card', true);
      pushNavHistory({ view: 'card' });
    });
    DOM.btnTableView.addEventListener('click', () => {
      switchView('table', true);
      pushNavHistory({ view: 'table' });
    });

    // Floating Back Button Click (一鍵返回上一個頁面 / 項目)
    if (DOM.floatingBackBtn) {
      DOM.floatingBackBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const returnTab = DOM.floatingBackBtn.dataset.returnTab;
        const returnPkmId = DOM.floatingBackBtn.dataset.returnPkmId;
        const returnHighlightItem = DOM.floatingBackBtn.dataset.returnHighlightItem;
        const returnPrefTab = DOM.floatingBackBtn.dataset.returnPrefTab;
        const returnTargetId = DOM.floatingBackBtn.dataset.returnTargetId;
        const returnTargetType = DOM.floatingBackBtn.dataset.returnTargetType;
        const returnScrollY = DOM.floatingBackBtn.dataset.returnScrollY ? parseInt(DOM.floatingBackBtn.dataset.returnScrollY, 10) : null;

        if (returnPkmId) {
          // 確定性直連保險：切回原分頁、底層對齊卡片並彈出卡片
          if (returnTab) switchTab(returnTab, true, returnScrollY);
          scrollToTarget('pokemon', returnPkmId);
          openPkmDetailModal(returnPkmId);
          hideFloatingBackBtn();
          return;
        }

        if (returnHighlightItem) {
          if (returnTab) switchTab(returnTab, true, returnScrollY);
          if (returnPrefTab) state.prefTab = returnPrefTab;
          if (typeof scrollHighlightItem === 'function') {
            scrollHighlightItem(returnHighlightItem);
          }
          hideFloatingBackBtn();
          return;
        }

        if (returnTargetId && returnTargetType) {
          if (returnTab) switchTab(returnTab, true, returnScrollY);
          scrollToTarget(returnTargetType, returnTargetId);
          hideFloatingBackBtn();
          return;
        }

        if (returnTab && returnScrollY !== null) {
          switchTab(returnTab, true, returnScrollY);
          hideFloatingBackBtn();
          return;
        }

        if (window.history.length > 1) {
          window.history.back();
        } else {
          switchTab(returnTab || 'habitatCatalog', true, returnScrollY);
          pushNavHistory({ tab: returnTab || 'habitatCatalog' });
          hideFloatingBackBtn();
        }
      });
    }

    // Theme Switcher
    if (DOM.btnThemeToggle) {
      DOM.btnThemeToggle.addEventListener('click', () => {
        const nextTheme = state.currentTheme === 'light' ? 'dark' : 'light';
        applyTheme(nextTheme);
      });
    }

    // Search Input (打字即時回饋，零階梯延遲)
    DOM.searchInput.addEventListener('input', (e) => {
      state.isStaggerAnim = false;
      state.searchQuery = e.target.value.trim().toLowerCase();
      renderAll();
    });

    DOM.clearSearchBtn.addEventListener('click', () => {
      state.isStaggerAnim = true;
      DOM.searchInput.value = '';
      state.searchQuery = '';
      renderAll();
    });

    // Unified Single-Row Select Dropdowns (選單切換時套用微瀑布進場動效)
    if (DOM.categoryFilter) {
      DOM.categoryFilter.addEventListener('change', (e) => {
        state.isStaggerAnim = true;
        if (state.currentTab === 'habitat') {
          state.selectedPkmCategory = e.target.value;
        } else if (state.currentTab === 'habitatCatalog') {
          state.selectedHabCategory = e.target.value;
        }
        renderAll();
      });
    }

    if (DOM.envFilter) {
      DOM.envFilter.addEventListener('change', (e) => {
        state.isStaggerAnim = true;
        state.selectedEnvFilter = e.target.value;
        renderAll();
      });
    }

    if (DOM.specialtyFilter) {
      DOM.specialtyFilter.addEventListener('change', (e) => {
        state.isStaggerAnim = true;
        state.selectedSpecialtyFilter = e.target.value;
        renderAll();
      });
    }

    if (DOM.unlockFilter) {
      DOM.unlockFilter.addEventListener('change', (e) => {
        state.isStaggerAnim = true;
        state.selectedUnlockFilter = e.target.value;
        renderAll();
      });
    }

    if (DOM.builtFilter) {
      DOM.builtFilter.addEventListener('change', (e) => {
        state.isStaggerAnim = true;
        state.selectedBuiltFilter = e.target.value;
        renderAll();
      });
    }

    if (DOM.btnBuildSelectMode) {
      DOM.btnBuildSelectMode.addEventListener('click', () => {
        toggleBuildSelectMode();
      });
    }
    if (DOM.btnOpenBuildPlan) {
      DOM.btnOpenBuildPlan.addEventListener('click', () => {
        openBuildPlanModal();
      });
    }
    if (DOM.btnClearBuildQueue) {
      DOM.btnClearBuildQueue.addEventListener('click', () => {
        clearBuildQueue();
      });
    }
    if (DOM.btnExitBuildMode) {
      DOM.btnExitBuildMode.addEventListener('click', () => {
        setBuildSelectMode(false);
      });
    }
    if (DOM.btnCloseBuildPlan) {
      DOM.btnCloseBuildPlan.addEventListener('click', closeBuildPlanModal);
    }
    if (DOM.buildPlanBackdrop) {
      DOM.buildPlanBackdrop.addEventListener('click', closeBuildPlanModal);
    }
    if (DOM.btnBuildPlanClear) {
      DOM.btnBuildPlanClear.addEventListener('click', () => {
        clearBuildQueue();
        closeBuildPlanModal();
      });
    }
    if (DOM.btnBuildPlanMarkAll) {
      DOM.btnBuildPlanMarkAll.addEventListener('click', () => {
        markAllBuildQueueBuilt();
      });
    }
    if (DOM.buildPlanBody) {
      DOM.buildPlanBody.addEventListener('click', (e) => {
        const closeDrawerBtn = e.target.closest('[data-build-drawer-close]');
        if (closeDrawerBtn) {
          state.activeBuildPref = null;
          renderBuildPlanModalBody();
          return;
        }
        const prefChip = e.target.closest('[data-build-pref]');
        if (prefChip) {
          const prefKey = prefChip.getAttribute('data-build-pref') || '';
          const prefKind = prefChip.getAttribute('data-build-pref-kind') || 'thing';
          if (state.activeBuildPref && state.activeBuildPref.key === prefKey && state.activeBuildPref.kind === prefKind) {
            state.activeBuildPref = null;
          } else {
            state.activeBuildPref = { key: prefKey, kind: prefKind };
          }
          renderBuildPlanModalBody();
          return;
        }
        const removeBtn = e.target.closest('[data-build-remove]');
        if (removeBtn) {
          const id = removeBtn.getAttribute('data-build-remove');
          if (id) {
            toggleBuildQueuePokemon(id);
            if (!state.buildQueue || state.buildQueue.length === 0) {
              closeBuildPlanModal();
            } else {
              renderBuildPlanModalBody();
            }
          }
          return;
        }
        const builtBtn = e.target.closest('.pkm-built-btn[data-id]');
        if (builtBtn) {
          const id = builtBtn.getAttribute('data-id');
          if (id) {
            togglePokemonBuilt(id);
            renderBuildPlanModalBody();
          }
        }
      });
    }

    if (DOM.regionFilter) {
      DOM.regionFilter.addEventListener('change', (e) => {
        state.isStaggerAnim = true;
        state.selectedRegionFilter = e.target.value;
        renderAll();
      });
    }

    if (DOM.btnResetFilters) {
      DOM.btnResetFilters.addEventListener('click', resetPokemonFilters);
    }

    // 喜好百科入口按鈕切換
    if (DOM.btnPrefDrawer) {
      DOM.btnPrefDrawer.addEventListener('click', () => {
        closeTocDropdown();
        switchTab('preferences', true);
        pushNavHistory({ tab: 'preferences' });
        hideFloatingBackBtn();
      });
    }
    if (DOM.prefDrawerCloseBtn) {
      DOM.prefDrawerCloseBtn.addEventListener('click', closePrefDrawer);
    }
    if (DOM.prefDrawerBackdrop) {
      DOM.prefDrawerBackdrop.addEventListener('click', closePrefDrawer);
    }

    // 喜好百科 4 大子分頁切換
    document.querySelectorAll('.pref-tab-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetTab = btn.dataset.prefTab;
        if (targetTab) {
          state.prefTab = targetTab;
          document.querySelectorAll('.pref-tab-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          renderPrefDrawerContent();
        }
      });
    });

    // 喜好百科搜尋框即時過濾
    if (DOM.prefDrawerSearch) {
      DOM.prefDrawerSearch.addEventListener('input', (e) => {
        state.prefSearch = e.target.value;
        if (DOM.prefDrawerClearSearch) {
          DOM.prefDrawerClearSearch.classList.toggle('hidden', !state.prefSearch);
        }
        renderPrefDrawerContent();
      });
    }
    if (DOM.prefDrawerClearSearch) {
      DOM.prefDrawerClearSearch.addEventListener('click', () => {
        state.prefSearch = '';
        if (DOM.prefDrawerSearch) DOM.prefDrawerSearch.value = '';
        DOM.prefDrawerClearSearch.classList.add('hidden');
        renderPrefDrawerContent();
      });
    }

    // 喜好百科極速父層事件委派 (單一監聽器接管 2500+ 按鈕點擊，零遍歷消耗)
    if (DOM.prefDrawerBody) {
      DOM.prefDrawerBody.addEventListener('click', (e) => {
        // 1. 點擊道具方格
        const itemSlot = e.target.closest('.pref-item-slot');
        if (itemSlot) {
          e.stopPropagation();
          const itemName = itemSlot.dataset.itemName;
          if (!itemName) return;
          if (navigateItemToRecipe(itemName)) return;

          state.prefTab = 'items';
          document.querySelectorAll('.pref-tab-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.prefTab === 'items');
          });
          state.prefItemCat = 'all';
          state.prefSearch = '';
          if (DOM.prefDrawerSearch) DOM.prefDrawerSearch.value = '';
          const db = (typeof window !== 'undefined' && window.POKOPIA_PREFERENCES_DB) || (typeof POKOPIA_PREFERENCES_DB !== 'undefined' ? POKOPIA_PREFERENCES_DB : null);
          renderPrefDrawerItems(db ? (db.items || {}) : {}, '', itemName, db);
          return;
        }

        // 2. 點擊寶可夢方格或頭像 Chip
        const pkmSlot = e.target.closest('.pref-pkm-slot, .pref-pkm-chip');
        if (pkmSlot) {
          e.stopPropagation();
          const pkmId = pkmSlot.dataset.pkmId;
          const pkmName = pkmSlot.dataset.pkmName;
          const curScroll = window.scrollY || 0;
          const fromPrefTab = state.prefTab;
          if (pkmId) {
            jumpToPokemon(pkmId, true);
          } else if (pkmName) {
            const pokemons = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
            const found = pokemons.find(p => p.name === pkmName);
            if (found) jumpToPokemon(found.id, true);
          }
          showFloatingBackBtn('喜好百科', {
            returnTab: 'preferences',
            returnPrefTab: fromPrefTab,
            returnScrollY: curScroll
          });
          return;
        }

        // 3. 點擊特徵或口味藥丸標籤
        const favChip = e.target.closest('.pref-fav-chip');
        if (favChip) {
          e.stopPropagation();
          const targetFav = favChip.dataset.fav;
          if (targetFav) {
            openPrefDrawer('things', targetFav);
          }
          return;
        }
      });
    }

    // 全域事件委派：點擊任一純文字喜好標籤或環境標籤，連動開啟右側喜好百科並定位！
    document.addEventListener('click', (e) => {
      // 1. 環境標籤跳轉（支援卡片、表格與彈窗中的所有環境屬性標籤）
      const envTag = e.target.closest('.tag-env, .env-pill, .pkm-pref-env-link');
      if (envTag) {
        e.stopPropagation();
        let rawEnv = envTag.dataset.env || envTag.textContent.trim();
        rawEnv = rawEnv.replace(/[☀️🔥💧🌵❄️🌙【】維度：]/g, '').trim();
        const matchEnv = ['明亮', '溫暖', '潮濕', '乾燥', '涼爽', '黑暗'].find(en => rawEnv.includes(en));
        const targetEnv = matchEnv || rawEnv;
        openPrefDrawer('environments', targetEnv, state.activeDetailPkm);
        return;
      }

      // 2. 喜好藥丸標籤與「查看全部」跳轉 (支援喜歡的東西、口味)
      const pill = e.target.closest('.pref-pill, .fav-pill, .taste-pill, .pkm-pref-thing-link, .pkm-pref-taste-link');
      if (pill) {
        e.stopPropagation();
        let fav = pill.dataset.fav || pill.textContent.trim();
        // 清理文字前綴與查看全部字樣
        fav = fav.replace(/^(喜歡的口味：|喜歡的東西：|🛋️\s*特徵風格：|特徵風格：)/, '').replace(/查看全部\s*↗?/, '').trim();
        if (!fav && pill.dataset.fav) fav = pill.dataset.fav.trim();
        if (!fav) return;
        const isTaste = TASTE_SET.has(fav) || pill.classList.contains('pkm-pref-taste-link') || pill.classList.contains('taste-pill');
        const targetTab = isTaste ? 'tastes' : 'things';
        openPrefDrawer(targetTab, fav, state.activeDetailPkm);
      }
    });

    // Lightbox Close Events
    DOM.lightboxCloseBtn.addEventListener('click', closeLightbox);
    DOM.lightboxBackdrop.addEventListener('click', closeLightbox);

    // Pokemon Detail Modal Close Events
    if (DOM.pkmDetailCloseBtn) {
      DOM.pkmDetailCloseBtn.addEventListener('click', closePkmDetailModal);
    }
    if (DOM.pkmDetailBackdrop) {
      DOM.pkmDetailBackdrop.addEventListener('click', closePkmDetailModal);
    }

    // 點擊百科彈窗頭像跳轉至寶可夢圖鑑並平滑高亮聚焦
    const detailAvatarWrap = document.querySelector('.pkm-detail-avatar-wrap');
    if (detailAvatarWrap) {
      detailAvatarWrap.addEventListener('click', (e) => {
        e.stopPropagation();
        const pkmId = detailAvatarWrap.dataset.pkmId || (DOM.pkmDetailAvatar ? DOM.pkmDetailAvatar.dataset.pkmId : null);
        if (pkmId) {
          const fromTab = state.currentTab;
          closePkmDetailModal();
          jumpToPokemon(pkmId, true);
          if (fromTab && fromTab !== 'habitat') {
            const tabNameMap = {
              regionMap: '地區地圖',
              autofarm: '終局農場',
              customStorage: '我的收納盒',
              habitatCatalog: '棲息地總覽',
              storage: '儲存庫'
            };
            showFloatingBackBtn(tabNameMap[fromTab] || '上一頁');
          }
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLightbox();
        closePrefDrawer();
        closePkmDetailModal();
        closeBuildPlanModal();
      }
    });

    // 點擊表格列名稱或頭像喚起寶可夢個人百科卡 (挑選建房模式下改為快速選取；點擊 🏠 切換已打造)
    if (DOM.habitatTableBody) {
      DOM.habitatTableBody.addEventListener('click', (e) => {
        const builtBtn = e.target.closest('.pkm-built-btn[data-id]');
        if (builtBtn) {
          e.stopPropagation();
          togglePokemonBuilt(builtBtn.dataset.id);
          return;
        }
        if (state.buildSelectMode) {
          if (e.target.closest('.checkbox-container, input, select, a, button, .pkm-location-chip, .tag-specialty, .pref-pill-btn, .pkm-table-hab-thumb, .pkm-hab-arrow-btn')) {
            return;
          }
          const row = e.target.closest('tr[data-id]');
          if (row && row.dataset.id) {
            toggleBuildQueuePokemon(row.dataset.id);
          }
          return;
        }
        const trigger = e.target.closest('.pkm-cell-identity, .pkm-avatar-cell, .pkm-col-identity, .pkm-col-avatar');
        if (trigger) {
          const row = trigger.closest('tr');
          if (row && row.dataset.id) {
            openPkmDetailModal(row.dataset.id);
          }
        }
      });
    }

    // 點擊卡片視圖頭像或標題喚起寶可夢個人百科卡 (挑選建房模式下改為快速選取；點擊 🏠 切換已打造)
    if (DOM.habitatCardGrid) {
      DOM.habitatCardGrid.addEventListener('click', (e) => {
        const builtBtn = e.target.closest('.pkm-built-btn[data-id]');
        if (builtBtn) {
          e.stopPropagation();
          togglePokemonBuilt(builtBtn.dataset.id);
          return;
        }
        if (state.buildSelectMode) {
          if (e.target.closest('.checkbox-container, input, select, a, button, .pkm-location-chip, .tag-specialty, .pref-pill-btn, .pkm-card-hab-thumb')) {
            return;
          }
          const card = e.target.closest('.item-card[data-id]');
          if (card && card.dataset.id) {
            toggleBuildQueuePokemon(card.dataset.id);
          }
          return;
        }
        const trigger = e.target.closest('.card-title-group, .pkm-avatar-box, .card-name');
        if (trigger) {
          const card = trigger.closest('.item-card');
          if (card && card.dataset.id) {
            openPkmDetailModal(card.dataset.id);
          }
        }
      });
    }
  }

  // Update Category Select Options dynamically based on active tab & live data counts
  function updateCategoryFilterOptions() {
    if (!DOM.categoryFilter) return;
    if (state.currentTab === 'habitat') {
      const pkms = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
      const counts = { all: pkms.length, main: 0, event: 0, underwater: 0, dazzling: 0 };
      pkms.forEach(p => { if (counts[p.category] !== undefined) counts[p.category]++; });
      DOM.categoryFilter.innerHTML = `
        <option value="all">全部 (${counts.all})</option>
        <option value="main">主圖鑑 (${counts.main})</option>
        <option value="event">活動 (${counts.event})</option>
        <option value="underwater">海底 (${counts.underwater})</option>
        <option value="dazzling">閃耀 (${counts.dazzling})</option>
      `;
      DOM.categoryFilter.value = state.selectedPkmCategory || 'all';
    } else if (state.currentTab === 'habitatCatalog') {
      const habs = (window.POKOPIA_DATA && window.POKOPIA_DATA.habitats) || [];
      const counts = { all: habs.length, main: 0, event: 0, underwater: 0, dazzling: 0 };
      habs.forEach(h => { if (counts[h.category] !== undefined) counts[h.category]++; });
      DOM.categoryFilter.innerHTML = `
        <option value="all">全部 (${counts.all})</option>
        <option value="main">主棲息地 (${counts.main})</option>
        <option value="event">活動棲息地 (${counts.event})</option>
        <option value="underwater">海底棲息地 (${counts.underwater})</option>
        <option value="dazzling">閃耀棲息地 (${counts.dazzling})</option>
      `;
      DOM.categoryFilter.value = state.selectedHabCategory || 'all';
    }
  }

  // Update Unlock Filter Options dynamically based on active tab & progress
  function updateUnlockFilterOptions() {
    if (!DOM.unlockFilter) return;
    const currentVal = state.selectedUnlockFilter || 'all';
    let total = 0, done = 0;
    if (state.currentTab === 'habitatCatalog') {
      const habitats = (window.POKOPIA_DATA && window.POKOPIA_DATA.habitats) || [];
      total = habitats.length;
      done = habitats.filter(hab => 
        hab.pokemons && hab.pokemons.length > 0 && hab.pokemons.every(p => !!(state.pkmChecked && state.pkmChecked[p.id]))
      ).length;
    } else {
      const pokemons = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
      total = pokemons.length;
      done = Object.values(state.pkmChecked || {}).filter(Boolean).length;
    }
    const locked = Math.max(0, total - done);
    DOM.unlockFilter.innerHTML = `
      <option value="all">全部 (${total})</option>
      <option value="unlocked">已解鎖 (${done})</option>
      <option value="locked">未解鎖 (${locked})</option>
    `;
    DOM.unlockFilter.value = currentVal;
  }

  function updateBuiltFilterOptions() {
    if (!DOM.builtFilter) return;
    const currentVal = state.selectedBuiltFilter || 'all';
    const pokemons = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
    const total = pokemons.length;
    const built = Object.values(state.pkmBuilt || {}).filter(Boolean).length;
    const unbuilt = Math.max(0, total - built);
    DOM.builtFilter.innerHTML = `
      <option value="all">全部 (${total})</option>
      <option value="built">🏠 已打造 (${built})</option>
      <option value="unbuilt">未打造 (${unbuilt})</option>
    `;
    DOM.builtFilter.value = currentVal;
  }

  // 全域分頁滾動高度記憶池 (Tab Scroll Restoration Cache)
  const tabScrollPositions = {};

  // Switch Tab (支援精準滾動還原 targetScrollY)
  function switchTab(tab, skipSync = false, targetScrollY = null) {
    if (state.currentTab && typeof window !== 'undefined') {
      tabScrollPositions[state.currentTab] = window.scrollY || 0;
      try {
        const curState = history.state || {};
        history.replaceState({ ...curState, tab: state.currentTab, scrollY: window.scrollY || 0 }, '', window.location.hash);
      } catch (e) {}
    }

    state.currentTab = tab;
    state.isStaggerAnim = true;
    closeTocDropdown();

    // 3D 藍圖寬螢幕版心解鎖：切換分頁時動態管理 is-buzz3d-active
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('is-buzz3d-active', tab === 'buzz3d');
    }

    // 3D 渲染後台休眠：離開 3D 藍圖分頁時立即停止所有 WebGL requestAnimationFrame，零背景佔用
    if (tab !== 'buzz3d' && typeof stopThreeRendering === 'function') {
      ['buzz', 'bulbasaur', 'ivysaur', 'venusaur'].forEach(stopThreeRendering);
    }

    // Reset Tabs
    DOM.tabStorage.classList.remove('active');
    DOM.tabHabitat.classList.remove('active');
    DOM.tabHabitatCatalog.classList.remove('active');
    if (DOM.tabMatchmaker) DOM.tabMatchmaker.classList.remove('active');
    if (DOM.tabLitter) DOM.tabLitter.classList.remove('active');
    if (DOM.tabHumanRecords) DOM.tabHumanRecords.classList.remove('active');
    if (DOM.tabRecipe) DOM.tabRecipe.classList.remove('active');
    if (DOM.tabPreferences) DOM.tabPreferences.classList.remove('active');
    if (DOM.btnPrefDrawer) DOM.btnPrefDrawer.classList.remove('active');
    if (DOM.tabAutoFarm) DOM.tabAutoFarm.classList.remove('active');
    if (DOM.btnAutoFarmNav) DOM.btnAutoFarmNav.classList.remove('active');
    if (DOM.tabCustomStorage) DOM.tabCustomStorage.classList.remove('active');
    if (DOM.btnCustomStorageNav) DOM.btnCustomStorageNav.classList.remove('active');
    if (DOM.tabRegionMap) DOM.tabRegionMap.classList.remove('active');
    if (DOM.tabVideo) DOM.tabVideo.classList.remove('active');
    if (DOM.btnVideoNav) DOM.btnVideoNav.classList.remove('active');
    if (DOM.tabBuzz3d) DOM.tabBuzz3d.classList.remove('active');
    if (DOM.btnBuzz3dNav) DOM.btnBuzz3dNav.classList.remove('active');

    DOM.storageSection.classList.add('hidden-section');
    DOM.storageSection.classList.remove('active-section');
    DOM.habitatSection.classList.add('hidden-section');
    DOM.habitatSection.classList.remove('active-section');
    DOM.habitatCatalogSection.classList.add('hidden-section');
    DOM.habitatCatalogSection.classList.remove('active-section');
    if (DOM.matchmakerSection) {
      DOM.matchmakerSection.classList.add('hidden-section');
      DOM.matchmakerSection.classList.remove('active-section');
    }
    if (DOM.litterSection) {
      DOM.litterSection.classList.add('hidden-section');
      DOM.litterSection.classList.remove('active-section');
    }
    if (DOM.humanRecordsSection) {
      DOM.humanRecordsSection.classList.add('hidden-section');
      DOM.humanRecordsSection.classList.remove('active-section');
    }
    if (DOM.recipeSection) {
      DOM.recipeSection.classList.add('hidden-section');
      DOM.recipeSection.classList.remove('active-section');
    }
    if (DOM.preferencesSection) {
      DOM.preferencesSection.classList.add('hidden-section');
      DOM.preferencesSection.classList.remove('active-section');
    }
    if (DOM.autoFarmSection) {
      DOM.autoFarmSection.classList.add('hidden-section');
      DOM.autoFarmSection.classList.remove('active-section');
    }
    if (DOM.customStorageSection) {
      DOM.customStorageSection.classList.add('hidden-section');
      DOM.customStorageSection.classList.remove('active-section');
    }
    if (DOM.regionMapSection) {
      DOM.regionMapSection.classList.add('hidden-section');
      DOM.regionMapSection.classList.remove('active-section');
    }
    if (DOM.videoSection) {
      DOM.videoSection.classList.add('hidden-section');
      DOM.videoSection.classList.remove('active-section');
    }
    if (DOM.buzz3dSection) {
      DOM.buzz3dSection.classList.add('hidden-section');
      DOM.buzz3dSection.classList.remove('active-section');
    }
    if (tab !== 'habitat') {
      if (DOM.builtFilterGroup) DOM.builtFilterGroup.classList.add('hidden');
      if (DOM.buildSelectModeGroup) DOM.buildSelectModeGroup.classList.add('hidden');
      if (DOM.buildQueueBar) DOM.buildQueueBar.classList.add('hidden');
      closeBuildPlanModal();
    }

    if (tab === 'storage') {
      DOM.tabStorage.classList.add('active');
      DOM.storageSection.classList.remove('hidden-section');
      DOM.storageSection.classList.add('active-section');
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '儲存庫分類';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '📦';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = '<strong>9</strong> 大分類 ‧ 44 方案';
      if (DOM.searchRow) DOM.searchRow.classList.remove('hidden');
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
    } else if (tab === 'habitat') {
      DOM.tabHabitat.classList.add('active');
      DOM.habitatSection.classList.remove('hidden-section');
      DOM.habitatSection.classList.add('active-section');
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '寶可夢圖鑑';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '✨';
      if (DOM.catalogBadgeText) {
        DOM.catalogBadgeText.innerHTML = '已解鎖 <strong id="catalogDoneCount">0</strong> / <span id="catalogTotalCount">0</span> · 🏠 <strong id="catalogBuiltCount">0</strong>';
        DOM.catalogDoneCount = document.getElementById('catalogDoneCount');
        DOM.catalogTotalCount = document.getElementById('catalogTotalCount');
        DOM.catalogBuiltCount = document.getElementById('catalogBuiltCount');
      }
      if (DOM.searchRow) DOM.searchRow.classList.remove('hidden');
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.remove('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.remove('hidden');
      if (DOM.filterResultGroup) DOM.filterResultGroup.classList.remove('hidden');
      if (DOM.specialtyFilterGroup) DOM.specialtyFilterGroup.classList.remove('hidden');
      if (DOM.regionFilterGroup) DOM.regionFilterGroup.classList.remove('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.remove('hidden');
      if (DOM.builtFilterGroup) DOM.builtFilterGroup.classList.remove('hidden');
      if (DOM.buildSelectModeGroup) DOM.buildSelectModeGroup.classList.remove('hidden');
      updateCategoryFilterOptions();
      updateUnlockFilterOptions();
      updateBuiltFilterOptions();
      renderBuildQueueBar();
    } else if (tab === 'habitatCatalog') {
      DOM.tabHabitatCatalog.classList.add('active');
      DOM.habitatCatalogSection.classList.remove('hidden-section');
      DOM.habitatCatalogSection.classList.add('active-section');
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '棲息地總覽';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '✨';
      if (DOM.catalogBadgeText) {
        DOM.catalogBadgeText.innerHTML = '已解鎖 <strong id="catalogDoneCount">0</strong> / <span id="catalogTotalCount">0</span>';
        DOM.catalogDoneCount = document.getElementById('catalogDoneCount');
        DOM.catalogTotalCount = document.getElementById('catalogTotalCount');
      }
      if (DOM.searchRow) DOM.searchRow.classList.remove('hidden');
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.remove('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.remove('hidden');
      if (DOM.filterResultGroup) DOM.filterResultGroup.classList.add('hidden');
      if (DOM.specialtyFilterGroup) DOM.specialtyFilterGroup.classList.add('hidden');
      if (DOM.regionFilterGroup) DOM.regionFilterGroup.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.remove('hidden');
      updateCategoryFilterOptions();
      updateUnlockFilterOptions();
    } else if (tab === 'matchmaker') {
      if (DOM.tabMatchmaker) DOM.tabMatchmaker.classList.add('active');
      if (DOM.matchmakerSection) {
        DOM.matchmakerSection.classList.remove('hidden-section');
        DOM.matchmakerSection.classList.add('active-section');
      }
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '室友配對';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🏡';
      if (DOM.catalogBadgeText) {
        DOM.catalogBadgeText.innerHTML = '我的房屋 <strong id="catalogDoneCount">0</strong> 棟 · 🟠 已有家 <span id="catalogTotalCount">0</span> 隻';
        DOM.catalogDoneCount = document.getElementById('catalogDoneCount');
        DOM.catalogTotalCount = document.getElementById('catalogTotalCount');
      }
      if (DOM.searchRow) DOM.searchRow.classList.remove('hidden');
      if (DOM.searchInput) DOM.searchInput.placeholder = '搜尋寶可夢（中／英／日）或推薦傢俱名稱（如：無畏小子、妙蛙種子、編織套組）...';
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.filterResultGroup) DOM.filterResultGroup.classList.add('hidden');
      if (DOM.categoryFilterGroup) DOM.categoryFilterGroup.classList.add('hidden');
      if (DOM.envFilterGroup) DOM.envFilterGroup.classList.add('hidden');
      if (DOM.specialtyFilterGroup) DOM.specialtyFilterGroup.classList.add('hidden');
      if (DOM.regionFilterGroup) DOM.regionFilterGroup.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
    } else if (tab === 'litter') {
      if (DOM.tabLitter) DOM.tabLitter.classList.add('active');
      if (DOM.litterSection) {
        DOM.litterSection.classList.remove('hidden-section');
        DOM.litterSection.classList.add('active-section');
      }
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '亂撒掉落一覽';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🧺';
      const litterDb = window.POKOPIA_LITTER_DATA;
      const matCnt = litterDb && litterDb.materials ? litterDb.materials.length : 15;
      const pkmCnt = litterDb && litterDb.entries ? litterDb.entries.length : 44;
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = '<strong>' + matCnt + '</strong> 種材料 · <strong>' + pkmCnt + '</strong> 隻亂撒寶可夢';
      if (DOM.searchRow) DOM.searchRow.classList.remove('hidden');
      if (DOM.searchInput) DOM.searchInput.placeholder = '搜尋掉落材料或寶可夢（如：線團、藤蔓繩、星星沙子、基拉祈、小仙奶）...';
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.filterResultGroup) DOM.filterResultGroup.classList.add('hidden');
      if (DOM.categoryFilterGroup) DOM.categoryFilterGroup.classList.add('hidden');
      if (DOM.envFilterGroup) DOM.envFilterGroup.classList.add('hidden');
      if (DOM.specialtyFilterGroup) DOM.specialtyFilterGroup.classList.add('hidden');
      if (DOM.regionFilterGroup) DOM.regionFilterGroup.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
    } else if (tab === 'humanRecords') {
      if (DOM.tabHumanRecords) DOM.tabHumanRecords.classList.add('active');
      if (DOM.humanRecordsSection) {
        DOM.humanRecordsSection.classList.remove('hidden-section');
        DOM.humanRecordsSection.classList.add('active-section');
      }
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '人類的紀錄';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '📜';
      if (DOM.catalogBadgeText) {
        DOM.catalogBadgeText.innerHTML = '已收集 <strong id="catalogDoneCount">0</strong> / <span id="catalogTotalCount">190</span> 份';
        DOM.catalogDoneCount = document.getElementById('catalogDoneCount');
        DOM.catalogTotalCount = document.getElementById('catalogTotalCount');
      }
      if (DOM.searchRow) DOM.searchRow.classList.remove('hidden');
      if (DOM.searchInput) DOM.searchInput.placeholder = '搜尋人類的紀錄名稱、英文、地區或外觀獎勵（如：忍者、美人魚、冒泡泡、Ninja、Air Guitar）...';
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.filterResultGroup) DOM.filterResultGroup.classList.add('hidden');
      if (DOM.categoryFilterGroup) DOM.categoryFilterGroup.classList.add('hidden');
      if (DOM.envFilterGroup) DOM.envFilterGroup.classList.add('hidden');
      if (DOM.specialtyFilterGroup) DOM.specialtyFilterGroup.classList.add('hidden');
      if (DOM.regionFilterGroup) DOM.regionFilterGroup.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
    } else if (tab === 'recipe') {
      if (DOM.tabRecipe) DOM.tabRecipe.classList.add('active');
      if (DOM.recipeSection) {
        DOM.recipeSection.classList.remove('hidden-section');
        DOM.recipeSection.classList.add('active-section');
      }
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '料理食譜';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🍲';
      const recipeTotal = window.POKOPIA_RECIPES_DB ? window.POKOPIA_RECIPES_DB.length : 35;
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = '<strong>' + recipeTotal + '</strong> 道美味料理全收錄';
      if (DOM.searchRow) DOM.searchRow.classList.remove('hidden');
      if (DOM.searchInput) DOM.searchInput.placeholder = '搜尋料理名稱、食材、設施、招式或口味 (如: 西瓜麵包, 小麥, 番茄)...';
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.filterResultGroup) DOM.filterResultGroup.classList.add('hidden');
      if (DOM.categoryFilterGroup) DOM.categoryFilterGroup.classList.add('hidden');
      if (DOM.envFilterGroup) DOM.envFilterGroup.classList.add('hidden');
      if (DOM.specialtyFilterGroup) DOM.specialtyFilterGroup.classList.add('hidden');
      if (DOM.regionFilterGroup) DOM.regionFilterGroup.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
      if (window.RecipeModule) {
        window.RecipeModule.init();
        window.RecipeModule.render();
      }
    } else if (tab === 'autofarm') {
      if (!isAutoFarmAuthorized()) {
        switchTab('habitat', skipSync);
        return;
      }
      if (DOM.tabAutoFarm) DOM.tabAutoFarm.classList.add('active');
      if (DOM.btnAutoFarmNav) DOM.btnAutoFarmNav.classList.add('active');
      if (DOM.autoFarmSection) {
        DOM.autoFarmSection.classList.remove('hidden-section');
        DOM.autoFarmSection.classList.add('active-section');
      }
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '終局農場';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🌾';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = '<strong>7</strong> 大全自動流水線';
      if (DOM.searchRow) DOM.searchRow.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
    } else if (tab === 'customStorage') {
      if (!isAutoFarmAuthorized()) {
        switchTab('habitat', skipSync);
        return;
      }
      if (DOM.tabCustomStorage) DOM.tabCustomStorage.classList.add('active');
      if (DOM.btnCustomStorageNav) DOM.btnCustomStorageNav.classList.add('active');
      if (DOM.customStorageSection) {
        DOM.customStorageSection.classList.remove('hidden-section');
        DOM.customStorageSection.classList.add('active-section');
      }
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '我的收納盒';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '📦';
      const boxCount = (state.customBoxes || []).length;
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = boxCount > 0 ? '<strong>' + boxCount + '</strong> 箱收納管理' : '自訂收納管理';
      if (DOM.searchRow) DOM.searchRow.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
      renderCustomStorage();
    } else if (tab === 'regionMap') {
      if (DOM.tabRegionMap) DOM.tabRegionMap.classList.add('active');
      if (DOM.regionMapSection) {
        DOM.regionMapSection.classList.remove('hidden-section');
        DOM.regionMapSection.classList.add('active-section');
      }
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '地區地圖';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🗺️';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = '<strong>5</strong> 大世界區域';
      if (DOM.searchRow) DOM.searchRow.classList.add('hidden');
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
      renderRegionMap();
    } else if (tab === 'video') {
      if (!isAutoFarmAuthorized()) {
        switchTab('habitat', skipSync);
        return;
      }
      if (DOM.tabVideo) DOM.tabVideo.classList.add('active');
      if (DOM.btnVideoNav) DOM.btnVideoNav.classList.add('active');
      if (DOM.videoSection) {
        DOM.videoSection.classList.remove('hidden-section');
        DOM.videoSection.classList.add('active-section');
      }
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '參考影片';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🎬';
      const totalVids = (typeof getAllVideos === 'function') ? getAllVideos().length : 0;
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = totalVids > 0 ? '<strong>' + totalVids + '</strong> 部精選攻略影音' : '攻略影音';
      if (DOM.searchRow) DOM.searchRow.classList.add('hidden');
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
      if (typeof renderVideoSection === 'function') {
        renderVideoSection();
      }
    } else if (tab === 'buzz3d') {
      if (!isAutoFarmAuthorized()) {
        switchTab('habitat', skipSync);
        return;
      }
      if (DOM.tabBuzz3d) DOM.tabBuzz3d.classList.add('active');
      if (DOM.btnBuzz3dNav) DOM.btnBuzz3dNav.classList.add('active');
      if (DOM.buzz3dSection) {
        DOM.buzz3dSection.classList.remove('hidden-section');
        DOM.buzz3dSection.classList.add('active-section');
      }
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '3D 藍圖';
      if (typeof startThreeRendering === 'function') startThreeRendering(bulbaState.curChar || 'buzz');
      const targetChar = bulbaState.curChar || getSaved3DChar();
      switchCharacterBlueprint(targetChar);
      if (DOM.searchRow) DOM.searchRow.classList.add('hidden');
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
    } else if (tab === 'preferences') {
      if (DOM.tabPreferences) DOM.tabPreferences.classList.add('active');
      if (DOM.btnPrefDrawer) DOM.btnPrefDrawer.classList.add('active');
      if (DOM.preferencesSection) {
        DOM.preferencesSection.classList.remove('hidden-section');
        DOM.preferencesSection.classList.add('active-section');
      }
      if (DOM.toolbarContainer) DOM.toolbarContainer.classList.remove('hidden');
      if (DOM.toolbarHeaderRow) DOM.toolbarHeaderRow.classList.remove('hidden');
      if (DOM.toolbarTitle) DOM.toolbarTitle.textContent = '喜好百科';
      if (DOM.catalogProgressBadge) DOM.catalogProgressBadge.classList.remove('hidden');
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '💖';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = '<strong>48</strong> 種偏好 ‧ 12 大類物品';
      if (DOM.searchRow) DOM.searchRow.classList.add('hidden');
      if (DOM.viewToggleGroup) DOM.viewToggleGroup.classList.add('hidden');
      if (DOM.filterToolbar) DOM.filterToolbar.classList.add('hidden');
      if (DOM.unlockFilterGroup) DOM.unlockFilterGroup.classList.add('hidden');
      renderPrefDrawerContent();
    }

    if (!skipSync) {
      syncNavStateToURLAndStorage();
    }
    renderStats();
    renderAll();

    // 跨分頁精確滾動高度還原
    const restoreY = (targetScrollY !== null && typeof targetScrollY === 'number')
      ? targetScrollY
      : (typeof tabScrollPositions[tab] === 'number' ? tabScrollPositions[tab] : null);

    if (restoreY !== null && typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      if (typeof setTimeout === 'function') {
        setTimeout(() => {
          if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
            window.scrollTo({ top: restoreY, behavior: 'instant' });
          }
        }, 40);
      } else {
        window.scrollTo({ top: restoreY, behavior: 'instant' });
      }
    }
  }

  // Switch View (Card vs Table)
  function switchView(view, skipSync = false) {
    state.currentView = view;
    if (view === 'card') {
      DOM.btnCardView.classList.add('active');
      DOM.btnTableView.classList.remove('active');
      DOM.storageCardGrid.classList.remove('hidden');
      DOM.storageTableContainer.classList.add('hidden');
      DOM.habitatCardGrid.classList.remove('hidden');
      DOM.habitatTableContainer.classList.add('hidden');
      DOM.habitatCatalogCardGrid.classList.remove('hidden');
      DOM.habitatCatalogTableContainer.classList.add('hidden');
    } else {
      DOM.btnTableView.classList.add('active');
      DOM.btnCardView.classList.remove('active');
      DOM.storageCardGrid.classList.add('hidden');
      DOM.storageTableContainer.classList.remove('hidden');
      DOM.habitatCardGrid.classList.add('hidden');
      DOM.habitatTableContainer.classList.remove('hidden');
      DOM.habitatCatalogCardGrid.classList.add('hidden');
      DOM.habitatCatalogTableContainer.classList.remove('hidden');
    }

    if (!skipSync) {
      syncNavStateToURLAndStorage();
    }
    renderAll();
  }

  // Update Progress Counters
  function renderStats() {
    if (DOM.catDoneCount) {
      const doneCat = Object.values(state.catChecked || {}).filter(Boolean).length;
      DOM.catDoneCount.textContent = doneCat;
    }

    const totalPkm = window.POKOPIA_DATA.pokemons.length;
    const donePkm = Object.values(state.pkmChecked || {}).filter(Boolean).length;
    if (DOM.pkmDoneCount) DOM.pkmDoneCount.textContent = donePkm;
    if (DOM.pkmTotalCount) DOM.pkmTotalCount.textContent = totalPkm;

    const habitats = (window.POKOPIA_DATA && window.POKOPIA_DATA.habitats) || [];
    const totalHab = habitats.length;
    const doneHab = habitats.filter(hab => 
      hab.pokemons && hab.pokemons.length > 0 && hab.pokemons.every(p => !!(state.pkmChecked && state.pkmChecked[p.id]))
    ).length;
    if (DOM.habDoneCount) DOM.habDoneCount.textContent = doneHab;
    if (DOM.habTotalCount) DOM.habTotalCount.textContent = totalHab;

    if (state.currentTab === 'storage') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '📦';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = '<strong>9</strong> 大分類 ‧ 44 方案';
    } else if (state.currentTab === 'autofarm') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🌾';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = '<strong>7</strong> 大全自動流水線';
    } else if (state.currentTab === 'customStorage') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '📦';
      const boxCount = (state.customBoxes || []).length;
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = boxCount > 0 ? '<strong>' + boxCount + '</strong> 箱收納管理' : '自訂收納管理';
    } else if (state.currentTab === 'regionMap') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🗺️';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = '<strong>5</strong> 大世界區域';
    } else {
      if (DOM.catalogDoneCount && DOM.catalogTotalCount) {
        if (state.currentTab === 'habitat') {
          DOM.catalogDoneCount.textContent = donePkm;
          DOM.catalogTotalCount.textContent = totalPkm;
          const doneBuilt = Object.values(state.pkmBuilt || {}).filter(Boolean).length;
          if (DOM.catalogBuiltCount) DOM.catalogBuiltCount.textContent = doneBuilt;
        } else if (state.currentTab === 'habitatCatalog') {
          DOM.catalogDoneCount.textContent = doneHab;
          DOM.catalogTotalCount.textContent = totalHab;
        } else if (state.currentTab === 'humanRecords') {
          const hrDb = window.POKOPIA_HUMAN_RECORDS_DATA;
          const totalHr = (hrDb && Array.isArray(hrDb.records)) ? hrDb.records.length : 190;
          const doneHr = Object.values(state.humanRecordsChecked || {}).filter(Boolean).length;
          DOM.catalogDoneCount.textContent = doneHr;
          DOM.catalogTotalCount.textContent = totalHr;
        } else if (state.currentTab === 'matchmaker') {
          const myCnt = (state.matchmakerGroups || []).length;
          const builtCnt = Object.values(state.pkmBuilt || {}).filter(Boolean).length;
          DOM.catalogDoneCount.textContent = myCnt;
          DOM.catalogTotalCount.textContent = builtCnt;
        }
      }
    }
    updateUnlockFilterOptions();
    updateBuiltFilterOptions();
  }

  // Render Storage Categories (Card View & Table View)
  function renderStorage() {
    const query = state.searchQuery;
    const categories = window.POKOPIA_DATA.categories.filter(cat => {
      if (!query) return true;
      const catText = (
        cat.name + ' ' + 
        cat.subCategories.map((s, idx) => {
          const bench = getBenchVal(cat.id, idx, s.craftingBench);
          const comm = s.comments || s.note || '';
          const en = s.name_en || '';
          return `${s.name} ${en} ${s.items.join(' ')} ${comm} ${bench}`;
        }).join(' ')
      ).toLowerCase();
      return catText.includes(query);
    });

    let hasResults = categories.length > 0;

    // Render Cards
    DOM.storageCardGrid.innerHTML = categories.map(cat => {
      const subCatsHTML = cat.subCategories.map((sub, idx) => {
        const commentText = sub.note || sub.comments || '';
        return `
          <div class="sub-cat-item">
            <div class="sub-cat-header">
              <div class="sub-cat-name">📌 ${escapeHTML(sub.name)}</div>
            </div>
            <div class="items-pills">
              ${sub.items.map(item => `<span class="item-pill">${escapeHTML(item)}</span>`).join('')}
            </div>
            <div class="item-note">💡 ${escapeHTML(commentText)}</div>
          </div>
        `;
      }).join('');

      return `
        <div class="item-card" data-id="${cat.id}">
          <div class="card-header">
            <div class="card-title-group">
              <div class="card-icon" style="border-color: ${cat.borderColor}">${cat.icon}</div>
              <div>
                <div class="card-number">分類 ${cat.number}</div>
                <div class="card-title">${escapeHTML(cat.name)}</div>
              </div>
            </div>
          </div>
          <div class="sub-cat-list">
            ${subCatsHTML}
          </div>
        </div>
      `;
    }).join('');

    // Render Table Rows (子分類獨立橫列，大分類跨列合併且垂直靠頂對齊)
    const tableRows = [];
    categories.forEach(cat => {
      const subCats = cat.subCategories || [];
      const rowSpan = subCats.length;

      subCats.forEach((sub, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === rowSpan - 1;
        const rowClass = [
          isFirst ? 'cat-row-first' : '',
          isLast ? 'cat-row-last' : ''
        ].filter(Boolean).join(' ');

        const noteContent = (sub.note || sub.comments) 
          ? escapeHTML(sub.note || sub.comments) 
          : '<span class="empty-note">—</span>';

        const trHTML = `
          <tr class="${rowClass}">
            ${isFirst ? `
              <td rowspan="${rowSpan}" class="col-storage-name">
                <div class="storage-cat-title-group">
                  <strong class="storage-cat-title">${cat.number}. ${cat.icon} ${escapeHTML(cat.name)}</strong>
                </div>
              </td>
            ` : ''}
            <td class="col-storage-sub">
              <strong class="sub-cat-title">${escapeHTML(sub.name)}</strong>
            </td>
            <td class="col-storage-items">
              <div class="storage-items-wrap">
                ${sub.items.map(i => `<span class="item-pill">${escapeHTML(i)}</span>`).join('')}
              </div>
            </td>
            <td class="col-storage-note">
              <div class="storage-note-text">${noteContent}</div>
            </td>
          </tr>
        `;
        tableRows.push(trHTML);
      });
    });

    DOM.storageTableBody.innerHTML = tableRows.join('');

    return hasResults;
  }

  // 更新即時結果計數膠囊 (如: 🎯 24 / 308 隻 或 全部 308 隻)
  function updateFilterResultBadge(filteredCount, categoryTotalCount, isFiltered) {
    if (!DOM.filterResultBadge || !DOM.filterResultText) return;
    
    if (isFiltered) {
      if (filteredCount === 0) {
        DOM.filterResultBadge.className = 'filter-result-badge is-empty';
        if (DOM.filterResultIcon) DOM.filterResultIcon.textContent = '⚠️';
        DOM.filterResultText.textContent = `0 / ${categoryTotalCount} 隻`;
      } else {
        DOM.filterResultBadge.className = 'filter-result-badge is-filtered';
        if (DOM.filterResultIcon) DOM.filterResultIcon.textContent = '🎯';
        DOM.filterResultText.textContent = `${filteredCount} / ${categoryTotalCount} 隻`;
      }
      if (DOM.btnResetFilters) DOM.btnResetFilters.classList.remove('hidden');
    } else {
      DOM.filterResultBadge.className = 'filter-result-badge';
      if (DOM.filterResultIcon) DOM.filterResultIcon.textContent = '🎯';
      DOM.filterResultText.textContent = `全部 ${categoryTotalCount} 隻`;
      if (DOM.btnResetFilters) DOM.btnResetFilters.classList.add('hidden');
    }
  }

  // 一鍵重設所有篩選為全部
  function resetPokemonFilters() {
    state.selectedEnvFilter = 'env-all';
    state.selectedSpecialtyFilter = 'all';
    state.selectedUnlockFilter = 'all';
    state.selectedBuiltFilter = 'all';
    state.selectedRegionFilter = 'all';
    state.searchQuery = '';
    if (DOM.envFilter) DOM.envFilter.value = 'env-all';
    if (DOM.specialtyFilter) DOM.specialtyFilter.value = 'all';
    if (DOM.unlockFilter) DOM.unlockFilter.value = 'all';
    if (DOM.builtFilter) DOM.builtFilter.value = 'all';
    if (DOM.regionFilter) DOM.regionFilter.value = 'all';
    if (DOM.searchInput) DOM.searchInput.value = '';
    if (DOM.clearSearchBtn) DOM.clearSearchBtn.classList.add('hidden');
    if (state.currentTab === 'recipe' && window.RecipeModule) {
      window.RecipeModule.resetFilters();
    }
    renderAll();
  }

  // Render Pokemon Habitats (Card View & Table View with Sprite Avatars + Habitat Screenshots)
  function renderHabitat() {
    const query = state.searchQuery;
    const filterEnv = state.selectedEnvFilter;
    const filterSpec = state.selectedSpecialtyFilter;

    const pokemons = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons || []).filter(pkm => {
      // Category filter (全部 / 主圖鑑 / 活動 / 海底)
      if (state.selectedPkmCategory !== 'all' && pkm.category !== state.selectedPkmCategory) {
        return false;
      }
      // Env filter (使用 ENV_FILTER_MAP 轉換為中文關鍵字進行匹對)
      if (filterEnv !== 'env-all') {
        const envKey = filterEnv.replace('env-', '');
        const envZh = ENV_FILTER_MAP[envKey] || envKey;
        if (!pkm.environment || !pkm.environment.includes(envZh)) return false;
      }
      // Specialty filter (52poke official specialties)
      if (filterSpec !== 'all') {
        const specs = pkm.specialties || pkm.abilities || [];
        if (!specs.includes(filterSpec)) return false;
      }
      // Unlock filter (all / unlocked / locked)
      if (state.selectedUnlockFilter === 'unlocked' && !state.pkmChecked[pkm.id]) {
        return false;
      }
      if (state.selectedUnlockFilter === 'locked' && state.pkmChecked[pkm.id]) {
        return false;
      }
      // Built house filter (all / built / unbuilt)
      if (state.selectedBuiltFilter === 'built' && !(state.pkmBuilt && state.pkmBuilt[pkm.id])) {
        return false;
      }
      if (state.selectedBuiltFilter === 'unbuilt' && state.pkmBuilt && state.pkmBuilt[pkm.id]) {
        return false;
      }
      // Region filter (all / specific regionId / unassigned)
      if (state.selectedRegionFilter && state.selectedRegionFilter !== 'all') {
        const curReg = getPokemonCurrentRegion(pkm.id);
        if (state.selectedRegionFilter === 'unassigned') {
          if (curReg !== null) return false;
        } else {
          if (!curReg || curReg.regionId !== state.selectedRegionFilter) return false;
        }
      }
      // Search query filter
      if (!query) return true;
      const specs = pkm.specialties || pkm.abilities || [];
      const pkmText = (
        (pkm.number || '') + ' ' + 
        (pkm.name || '') + ' ' + 
        (pkm.categoryName || '') + ' ' + 
        (pkm.name_jp || '') + ' ' + 
        (pkm.name_en || '') + ' ' + 
        specs.join(' ') + ' ' + 
        (pkm.environment || '') + ' ' + 
        (pkm.habitat1 || '') + ' ' + 
        (pkm.habitat2 || '') + ' ' + 
        (pkm.favorites || []).join(' ')
      ).toLowerCase();
      return pkmText.includes(query);
    });

    // 計算當前大分類下的全部寶可夢總數 (分母)
    const allCategoryPokemons = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons || []).filter(pkm => {
      if (state.selectedPkmCategory !== 'all' && pkm.category !== state.selectedPkmCategory) return false;
      return true;
    });
    const categoryTotalCount = allCategoryPokemons.length;
    const isFiltered = !!(
      query ||
      filterEnv !== 'env-all' ||
      filterSpec !== 'all' ||
      state.selectedUnlockFilter !== 'all' ||
      state.selectedBuiltFilter !== 'all' ||
      (state.selectedRegionFilter && state.selectedRegionFilter !== 'all')
    );
    updateFilterResultBadge(pokemons.length, categoryTotalCount, isFiltered);
    if (DOM.habitatSection) {
      DOM.habitatSection.classList.toggle('is-build-select-mode', !!state.buildSelectMode);
    }
    const buildQueueSet = new Set(state.buildQueue || []);

    let hasResults = pokemons.length > 0;
    const isCardView = state.currentView === 'card';

    // 單視圖渲染優化：僅建立目前顯示中的視圖（卡片或表格），避免 395 隻雙倍 DOM 與圖片節點常駐記憶體
    if (isCardView) {
      if (DOM.habitatTableBody && DOM.habitatTableBody.innerHTML) {
        DOM.habitatTableBody.innerHTML = '';
      }
      // Render Cards
      DOM.habitatCardGrid.innerHTML = pokemons.map((pkm, index) => {
      const isChecked = !!state.pkmChecked[pkm.id];
      const isBuilt = !!(state.pkmBuilt && state.pkmBuilt[pkm.id]);
      const isSelectedForBuild = buildQueueSet.has(pkm.id);
      const specs = pkm.specialties || pkm.abilities || [];
      const specialtiesHTML = specs.map(s => {
        const icon = SPECIALTY_ICONS[s] || '⚡';
        return `<span class="tag-specialty" data-spec="${escapeHTML(s)}" title="點擊篩選專長：${escapeHTML(s)}">${icon} ${escapeHTML(s)}</span>`;
      }).join(' ');
      const favoritesHTML = pkm.favorites.map(f => renderPrefPill(f)).join(' ');

      const habThumbs = [];
      if (pkm.habitat1 && pkm.habitat1 !== '無特別需求') {
        const hab1Name = pkm.habitat1.split(' - ')[0] || '棲息地 1';
        if (pkm.habitat1_img) {
          habThumbs.push(`
            <div class="pkm-card-hab-thumb is-loading" data-hab-id="${pkm.habitat1_id || ''}" data-img="${escapeHTML(pkm.habitat1_img)}" data-fallback-label="🖼️ ${escapeHTML(hab1Name)}" data-caption="<strong>${escapeHTML(pkm.name)}</strong> - ${escapeHTML(hab1Name)}" title="${escapeHTML(hab1Name)}（點擊查看 52poke 官方實機全景）">
              <img decoding="async" width="720" height="480" src="${pkm.habitat1_img}" alt="${escapeHTML(hab1Name)}" class="img-fade-in" loading="lazy" onload="this.parentElement.classList.remove('is-loading','is-img-error');" onerror="this.parentElement.classList.remove('is-loading');this.parentElement.classList.add('is-img-error');">
            </div>
          `);
        } else {
          habThumbs.push(`
            <div class="pkm-card-hab-thumb hab-thumb-placeholder" data-hab-id="${pkm.habitat1_id || ''}" title="${escapeHTML(hab1Name)}（點擊跳轉棲息地圖鑑）">
              <span>${escapeHTML(hab1Name)}</span>
            </div>
          `);
        }
      }
      if (pkm.habitat2 && pkm.habitat2 !== '無特別需求') {
        const hab2Name = pkm.habitat2.split(' - ')[0] || '棲息地 2';
        if (pkm.habitat2_img) {
          habThumbs.push(`
            <div class="pkm-card-hab-thumb is-loading" data-hab-id="${pkm.habitat2_id || ''}" data-img="${escapeHTML(pkm.habitat2_img)}" data-fallback-label="🖼️ ${escapeHTML(hab2Name)}" data-caption="<strong>${escapeHTML(pkm.name)}</strong> - ${escapeHTML(hab2Name)}" title="${escapeHTML(hab2Name)}（點擊跳轉棲息地圖鑑）">
              <img decoding="async" width="720" height="480" src="${pkm.habitat2_img}" alt="${escapeHTML(hab2Name)}" class="img-fade-in" loading="lazy" onload="this.parentElement.classList.remove('is-loading','is-img-error');" onerror="this.parentElement.classList.remove('is-loading');this.parentElement.classList.add('is-img-error');">
            </div>
          `);
        } else {
          habThumbs.push(`
            <div class="pkm-card-hab-thumb hab-thumb-placeholder" data-hab-id="${pkm.habitat2_id || ''}" title="${escapeHTML(hab2Name)}（點擊跳轉棲息地圖鑑）">
              <span>${escapeHTML(hab2Name)}</span>
            </div>
          `);
        }
      }

      const habsCardHTML = habThumbs.length > 0 ? `
        <div class="pkm-card-hab-container">
          <div class="pkm-card-hab-label">棲息地</div>
          <div class="pkm-card-hab-group ${habThumbs.length === 1 ? 'single-hab' : 'dual-hab'}">
            ${habThumbs.join('')}
          </div>
        </div>
      ` : '';

      const currentReg = getPokemonCurrentRegion(pkm.id);
      const locationChipHTML = currentReg ? `
        <span class="pkm-location-chip" data-region-id="${currentReg.regionId}" style="--loc-theme:${currentReg.themeColor};" title="目前位於【${escapeHTML(currentReg.regionName)}】（點擊跳轉至地圖）">
          📍 ${escapeHTML(currentReg.regionName)}
        </span>
      ` : `
        <span class="pkm-location-chip unassigned" data-region-id="" title="尚未安置至任何度假村（點擊跳轉至地圖進行配置）">
          📍 未安置
        </span>
      `;

      const isStagger = state.isStaggerAnim && index < 16;
      const staggerClass = isStagger ? 'stagger-in' : '';
      const staggerStyle = isStagger ? `style="--stagger-i: ${index};"` : '';

      return `
        <div class="item-card ${staggerClass} ${isChecked ? 'completed' : ''} ${isBuilt ? 'is-built' : ''} ${isSelectedForBuild ? 'is-build-selected' : ''}" ${staggerStyle} data-id="${pkm.id}">
          <div class="card-header">
            <div class="card-title-group">
              <div class="pkm-avatar-box is-loading">
                <img decoding="async" src="${pkm.sprite}" alt="${escapeHTML(pkm.name)}" class="img-fade-in" loading="lazy" onload="this.parentElement.classList.remove('is-loading');" onerror="this.src='${FALLBACK_SPRITE}'; this.parentElement.classList.remove('is-loading');">
              </div>
              <div>
                <div class="card-number-group">
                  <span class="card-number">${escapeHTML(pkm.number)}</span>
                  <span class="tag-badge tag-cat-${escapeHTML(pkm.category || 'main')}">${escapeHTML(pkm.categoryName || '主圖鑑')}</span>
                  ${isSelectedForBuild ? '<span class="pkm-build-selected-pill">✓ 已選</span>' : ''}
                </div>
                <div class="card-title">${escapeHTML(pkm.name)}</div>
              </div>
            </div>
            <div class="pkm-card-actions">
              <label class="checkbox-container" title="標記為已成功吸引/已解鎖">
                <input type="checkbox" class="pkm-checkbox" data-id="${pkm.id}" ${isChecked ? 'checked' : ''}>
                <span class="custom-checkbox"></span>
              </label>
              <button type="button" class="pkm-built-btn ${isBuilt ? 'is-built' : ''}" data-id="${pkm.id}" aria-pressed="${isBuilt ? 'true' : 'false'}" title="${isBuilt ? '已打造房子（點擊取消）' : '標記為已打造房子'}">${HOUSE_ICON_SVG}</button>
            </div>
          </div>
          <div class="pokemon-meta">
            <span class="tag-badge tag-env" data-env="${escapeHTML(pkm.environment)}" title="點擊在喜好百科查看「${escapeHTML(pkm.environment)}」營造家具與說明">${escapeHTML(pkm.environment)}</span>
            ${locationChipHTML}
            ${specialtiesHTML}
          </div>
          ${habsCardHTML}
          <div style="font-size:0.8rem; color:var(--text-sub);">
            <strong>❤️ 喜好：</strong>
            <div class="items-pills" style="margin-top:4px;">${favoritesHTML}</div>
          </div>
        </div>
      `;
    }).join('');
    } else {
      if (DOM.habitatCardGrid && DOM.habitatCardGrid.innerHTML) {
        DOM.habitatCardGrid.innerHTML = '';
      }
      // Render Table Rows
      DOM.habitatTableBody.innerHTML = pokemons.map(pkm => {
      const isChecked = !!state.pkmChecked[pkm.id];
      const isBuilt = !!(state.pkmBuilt && state.pkmBuilt[pkm.id]);
      const isSelectedForBuild = buildQueueSet.has(pkm.id);
      const specs = pkm.specialties || pkm.abilities || [];
      const currentReg = getPokemonCurrentRegion(pkm.id);
      const locationChipHTML = currentReg ? `
        <span class="pkm-location-chip" data-region-id="${currentReg.regionId}" style="--loc-theme:${currentReg.themeColor};" title="目前位於【${escapeHTML(currentReg.regionName)}】（點擊跳轉至地圖）">
          📍 ${escapeHTML(currentReg.regionName)}
        </span>
      ` : `
        <span class="pkm-location-chip unassigned" data-region-id="" title="尚未安置至任何度假村（點擊跳轉至地圖進行配置）">
          📍 未安置
        </span>
      `;
      
      const habList = [];
      if (pkm.habitat1 && pkm.habitat1 !== '無特別需求') {
        habList.push({
          id: pkm.habitat1_id || '',
          name: pkm.habitat1.split(' - ')[0] || '棲息地 1',
          img: pkm.habitat1_img || ''
        });
      }
      if (pkm.habitat2 && pkm.habitat2 !== '無特別需求') {
        habList.push({
          id: pkm.habitat2_id || '',
          name: pkm.habitat2.split(' - ')[0] || '棲息地 2',
          img: pkm.habitat2_img || ''
        });
      }

      let habsCell = '<span style="color:var(--text-muted);">-</span>';
      if (habList.length === 1) {
        const h = habList[0];
        habsCell = `
          <div class="pkm-table-hab-single-wrap">
            <div class="pkm-table-hab-thumb" data-hab-id="${h.id}" data-img="${escapeHTML(h.img)}" data-fallback-label="🖼️ ${escapeHTML(h.name)}" data-caption="<strong>${escapeHTML(pkm.name)}</strong> - ${escapeHTML(h.name)}" title="${escapeHTML(h.name)}（點擊跳轉棲息地圖鑑）">
              ${h.img ? `<img decoding="async" width="720" height="480" src="${h.img}" alt="${escapeHTML(h.name)}" loading="eager" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">` : `<div class="hab-thumb-placeholder"><span>${escapeHTML(h.name)}</span></div>`}
            </div>
            <div class="pkm-hab-bottom-bar">
              <span class="pkm-hab-name-text" title="${escapeHTML(h.name)}">${escapeHTML(h.name)}</span>
            </div>
          </div>
        `;
      } else if (habList.length >= 2) {
        const h = habList[0];
        const habsDataAttr = escapeHTML(JSON.stringify(habList));
        habsCell = `
          <div class="pkm-table-hab-carousel" data-pkm-name="${escapeHTML(pkm.name)}" data-current-index="0" data-habs='${habsDataAttr}'>
            <div class="pkm-table-hab-thumb" data-hab-id="${h.id}" data-img="${escapeHTML(h.img)}" data-fallback-label="🖼️ ${escapeHTML(h.name)}" data-caption="<strong>${escapeHTML(pkm.name)}</strong> - ${escapeHTML(h.name)}" title="${escapeHTML(h.name)}（點擊跳轉棲息地圖鑑）">
              ${h.img ? `<img decoding="async" width="720" height="480" class="pkm-hab-active-img" src="${h.img}" alt="${escapeHTML(h.name)}" loading="eager" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">` : `<div class="hab-thumb-placeholder"><span class="pkm-hab-placeholder-text">${escapeHTML(h.name)}</span></div>`}
            </div>
            <div class="pkm-hab-bottom-bar">
              <button type="button" class="pkm-hab-arrow-btn pkm-hab-prev" title="切換至上一個棲息地" aria-label="上一個棲息地">‹</button>
              <span class="pkm-hab-name-text" title="${escapeHTML(h.name)}">${escapeHTML(h.name)} (1/${habList.length})</span>
              <button type="button" class="pkm-hab-arrow-btn pkm-hab-next" title="切換至下一個棲息地" aria-label="下一個棲息地">›</button>
            </div>
          </div>
        `;
      }

      const allRegions = (window.POKOPIA_REGION_DATA && window.POKOPIA_REGION_DATA.regions) || [];
      const regOptionsHTML = allRegions.map(r => `
        <option value="${r.id}" ${currentReg && currentReg.regionId === r.id ? 'selected' : ''}>
          📍 ${escapeHTML(r.name)}
        </option>
      `).join('');

      // 整合於第 2 欄名稱下方的小巧膠囊下拉選擇器
      const tableLocationSelectHTML = `
        <select class="pkm-table-region-select ${!currentReg ? 'is-unassigned' : ''}" data-pkm-id="${pkm.id}" style="--loc-theme: ${currentReg ? currentReg.themeColor : '#64748b'};" title="點擊切換此寶可夢安置的地區">
          <option value="unassigned" ${!currentReg ? 'selected' : ''}>⚪ 未安置</option>
          ${regOptionsHTML}
        </select>
      `;

      const formMatch = pkm.name.match(/^(.*?)[（\(](.*?)[）\)]$/);
      const baseName = formMatch ? formMatch[1].trim() : pkm.name;
      const formName = formMatch ? formMatch[2].trim() : '';

      return `
        <tr class="${isChecked ? 'completed' : ''} ${isBuilt ? 'is-built' : ''} ${isSelectedForBuild ? 'is-build-selected' : ''}" data-id="${pkm.id}">
          <td>
            <div class="pkm-table-status-stack">
              <label class="checkbox-container" title="標記為已解鎖">
                <input type="checkbox" class="pkm-checkbox" data-id="${pkm.id}" ${isChecked ? 'checked' : ''}>
                <span class="custom-checkbox"></span>
              </label>
              <button type="button" class="pkm-built-btn ${isBuilt ? 'is-built' : ''}" data-id="${pkm.id}" aria-pressed="${isBuilt ? 'true' : 'false'}" title="${isBuilt ? '已打造房子（點擊取消）' : '標記為已打造房子'}">${HOUSE_ICON_SVG}</button>
            </div>
          </td>
          <td class="pkm-col-identity" title="點擊查看 ${escapeHTML(pkm.name)} 完整百科與喜好">
            <div class="pkm-cell-identity">
              <span class="card-number">${escapeHTML(pkm.number)}</span>
              <strong class="pkm-table-name">${escapeHTML(baseName)}</strong>
              ${formName ? `<span class="pkm-form-badge">${escapeHTML(formName)}</span>` : ''}
              <span class="tag-badge tag-cat-${escapeHTML(pkm.category || 'main')}">${escapeHTML(pkm.categoryName || '主圖鑑')}</span>
              ${isSelectedForBuild ? '<span class="pkm-build-selected-pill">✓ 已選</span>' : ''}
              <div class="pkm-name-region-wrap">
                ${tableLocationSelectHTML}
              </div>
            </div>
          </td>
          <td class="pkm-col-avatar" title="點擊查看 ${escapeHTML(pkm.name)} 完整百科與喜好">
            <div class="pkm-avatar-cell">
              <img decoding="async" class="pkm-avatar-table-large" src="${pkm.sprite}" alt="${escapeHTML(pkm.name)}" onerror="this.src='${FALLBACK_SPRITE}'" loading="lazy">
            </div>
          </td>
          <td><span class="tag-badge tag-env" data-env="${escapeHTML(pkm.environment)}" title="點擊在喜好百科查看「${escapeHTML(pkm.environment)}」營造家具與說明">${escapeHTML(pkm.environment)}</span></td>
          <td>
            <div class="spec-column-group">
              ${specs.map(s => {
                const icon = SPECIALTY_ICONS[s] || '⚡';
                return `<span class="tag-specialty" data-spec="${escapeHTML(s)}" title="點擊篩選專長：${escapeHTML(s)}">${icon} ${escapeHTML(s)}</span>`;
              }).join('')}
            </div>
          </td>
          <td class="col-td-region">
            <div class="pkm-standalone-region-wrap">
              ${tableLocationSelectHTML}
            </div>
          </td>
          <td class="pkm-col-hab">${habsCell}</td>
          <td class="col-favorites">
            <div class="fav-column-group">
              ${pkm.favorites.map(f => renderPrefPill(f)).join('')}
            </div>
          </td>
          <td class="col-td-habitat-5x5">
            ${(() => {
              if (typeof window !== 'undefined' && window.POKOPIA_HABITAT_5X5_DATA && typeof window.POKOPIA_HABITAT_5X5_DATA.getHabitat5x5 === 'function') {
                const shortInfo = window.POKOPIA_HABITAT_5X5_DATA.getHabitat5x5(pkm);
                if (shortInfo && shortInfo.url) {
                  const isOffline = (typeof window !== 'undefined' && window.POKOPIA_OFFLINE);
                  const vid = shortInfo.vid || shortInfo.videoId || '';
                  const btnHref = isOffline ? (vid ? `assets/videos/5x5/${encodeURIComponent(vid)}.mp4` : '#') : escapeHTML(shortInfo.url);
                  const targetAttr = isOffline ? '' : 'target="_blank" rel="noopener noreferrer"';
                  return `
                    <a href="${btnHref}" ${targetAttr} class="pkm-btn-habitat-5x5" data-vid="${escapeHTML(vid)}" title="${escapeHTML(shortInfo.title)}" aria-label="觀看 ${escapeHTML(pkm.name)} 專屬 5x5 棲息地造景教學 Shorts">
                      <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                    </a>
                  `;
                }
              }
              return '<span class="pkm-habitat-5x5-empty">-</span>';
            })()}
          </td>
        </tr>
      `;
    }).join('');
    }

    // Event listeners for Pokemon checkboxes (支援勾選暫留機制，不因重新過濾導致卡片瞬間消失)
    document.querySelectorAll('.pkm-checkbox').forEach(box => {
      box.addEventListener('change', (e) => {
        const id = e.target.dataset.id;
        const isChecked = e.target.checked;
        state.pkmChecked[id] = isChecked;
        saveProgress(STORAGE_KEY_PKM, state.pkmChecked);
        renderStats();

        const card = document.querySelector(`.card-grid .item-card[data-id="${id}"]`);
        if (card) {
          if (isChecked) card.classList.add('completed');
          else card.classList.remove('completed');
        }
        const row = document.querySelector(`.data-table tr[data-id="${id}"]`);
        if (row) {
          if (isChecked) row.classList.add('completed');
          else row.classList.remove('completed');
        }
        document.querySelectorAll(`.pkm-checkbox[data-id="${id}"]`).forEach(cb => {
          cb.checked = isChecked;
        });
      });
    });

    // Event listeners for Thumbnail Lightbox
    document.querySelectorAll('.habitat-thumb-box').forEach(box => {
      box.addEventListener('click', (e) => {
        e.stopPropagation();
        openLightbox(box.dataset.img, box.dataset.caption);
      });
    });

    // Event listeners for Jump to Habitat Button
    document.querySelectorAll('.habitat-jump-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const parentPkm = btn.closest('.item-card, tr[data-id]');
        const sourcePkmId = parentPkm ? parentPkm.dataset.id : null;
        jumpToHabitat(btn.dataset.habId, true, sourcePkmId);
      });
    });

    // Event listeners for Table Habitat Carousel Navigation (‹ and › in Bottom Bar)
    document.querySelectorAll('.pkm-hab-arrow-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        const carousel = btn.closest('.pkm-table-hab-carousel');
        if (!carousel) return;
        
        const rawHabs = carousel.getAttribute('data-habs');
        if (!rawHabs) return;
        
        let habs = [];
        try {
          habs = JSON.parse(rawHabs);
        } catch (err) {
          return;
        }
        if (!habs || habs.length <= 1) return;

        let currentIndex = parseInt(carousel.getAttribute('data-current-index') || '0', 10);
        if (btn.classList.contains('pkm-hab-prev')) {
          currentIndex = (currentIndex - 1 + habs.length) % habs.length;
        } else {
          currentIndex = (currentIndex + 1) % habs.length;
        }
        carousel.setAttribute('data-current-index', currentIndex);

        const currentHab = habs[currentIndex];
        const pkmName = carousel.getAttribute('data-pkm-name') || '';
        const thumb = carousel.querySelector('.pkm-table-hab-thumb');
        const nameText = carousel.querySelector('.pkm-hab-name-text');

        if (thumb) {
          thumb.setAttribute('data-hab-id', currentHab.id || '');
          thumb.setAttribute('data-img', currentHab.img || '');
          thumb.setAttribute('data-fallback-label', `🖼️ ${currentHab.name || ''}`);
          thumb.setAttribute('data-caption', `<strong>${escapeHTML(pkmName)}</strong> - ${escapeHTML(currentHab.name)}`);
          thumb.setAttribute('title', `${currentHab.name}（點擊查看官方實機全景）`);
          thumb.classList.remove('is-img-error');
          
          let imgEl = thumb.querySelector('.pkm-hab-active-img');
          let placeholderEl = thumb.querySelector('.hab-thumb-placeholder');
          if (currentHab.img) {
            if (!imgEl) {
              imgEl = document.createElement('img');
              imgEl.className = 'pkm-hab-active-img';
              imgEl.setAttribute('decoding', 'async');
              imgEl.setAttribute('width', '720');
              imgEl.setAttribute('height', '480');
              imgEl.setAttribute('loading', 'eager');
              imgEl.onload = () => thumb.classList.remove('is-img-error');
              imgEl.onerror = () => thumb.classList.add('is-img-error');
              thumb.prepend(imgEl);
            }
            imgEl.src = currentHab.img;
            imgEl.alt = currentHab.name;
            imgEl.style.display = 'block';
            if (placeholderEl) placeholderEl.style.display = 'none';
          } else {
            if (imgEl) imgEl.style.display = 'none';
            if (!placeholderEl) {
              placeholderEl = document.createElement('div');
              placeholderEl.className = 'hab-thumb-placeholder';
              placeholderEl.innerHTML = `<span class="pkm-hab-placeholder-text">${escapeHTML(currentHab.name)}</span>`;
              thumb.prepend(placeholderEl);
            } else {
              placeholderEl.style.display = 'flex';
              const textSpan = placeholderEl.querySelector('.pkm-hab-placeholder-text');
              if (textSpan) textSpan.textContent = `${currentHab.name}`;
            }
          }
        }

        if (nameText) {
          nameText.textContent = `${currentHab.name} (${currentIndex + 1}/${habs.length})`;
          nameText.setAttribute('title', currentHab.name);
        }
      });
    });

    // Event listeners for Pokemon Card & Table Habitat Thumbnails (點擊直接跳轉至棲息地圖鑑)
    document.querySelectorAll('.pkm-card-hab-thumb, .pkm-table-hab-thumb').forEach(box => {
      box.addEventListener('click', (e) => {
        e.stopPropagation();
        const habId = box.dataset.habId;
        if (habId) {
          const parentPkm = box.closest('.item-card, tr[data-id]');
          const sourcePkmId = parentPkm ? parentPkm.dataset.id : null;
          jumpToHabitat(habId, true, sourcePkmId);
        } else if (box.dataset.img) {
          openLightbox(box.dataset.img, box.dataset.caption);
        }
      });
    });

    // Event listeners for Specialty Badges quick filter
    document.querySelectorAll('.tag-specialty').forEach(badge => {
      badge.addEventListener('click', (e) => {
        e.stopPropagation();
        const spec = badge.dataset.spec;
        if (spec) {
          state.selectedSpecialtyFilter = spec;
          if (DOM.specialtyFilter) {
            DOM.specialtyFilter.value = spec;
          }
          renderAll();
        }
      });
    });

    // Event listeners for Pokemon Location Chips (點擊直接跳轉至地區地圖)
    document.querySelectorAll('.pkm-location-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const rId = chip.getAttribute('data-region-id');
        navigateToRegion(rId || 'palette_town');
      });
    });

    // Event listeners for Table & Mobile Location Selects (表格內直接更換地區)
    document.querySelectorAll('.pkm-table-region-select, .pkm-mobile-location-select').forEach(sel => {
      sel.addEventListener('change', (e) => {
        e.stopPropagation();
        const pkmId = sel.getAttribute('data-pkm-id');
        const targetRegionId = sel.value;
        setPokemonRegion(pkmId, targetRegionId);
      });
      sel.addEventListener('click', (e) => {
        e.stopPropagation();
      });
    });

    renderBuildQueueBar();
    return hasResults;
  }

  // ==========================================================================
  // 寶可夢「🏠 已打造房子」進度與「📐 挑選建房」批次喜好總覽 (v4.101.38 零重繪優化)
  // ==========================================================================
  const HOUSE_ICON_SVG = '<svg class="pkm-built-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z"/></svg>';
  let _pkmByIdCache = null;
  let _pkmByIdSource = null;

  function getPkmByIdMap() {
    const allPkms = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
    if (_pkmByIdCache && _pkmByIdSource === allPkms) return _pkmByIdCache;
    _pkmByIdSource = allPkms;
    _pkmByIdCache = new Map(allPkms.map(p => [p.id, p]));
    return _pkmByIdCache;
  }

  function saveBuildQueueLocal() {
    try {
      localStorage.setItem(STORAGE_KEY_BUILD_QUEUE, JSON.stringify(state.buildQueue || []));
    } catch (e) {}
  }

  function syncBuiltStatusDOM(pkmId, isBuilt) {
    document.querySelectorAll(`.pkm-built-btn[data-id="${pkmId}"]`).forEach(btn => {
      btn.classList.toggle('is-built', isBuilt);
      btn.setAttribute('aria-pressed', isBuilt ? 'true' : 'false');
      btn.setAttribute('title', isBuilt ? '已打造房子（點擊取消）' : '標記為已打造房子');
    });
    const card = document.querySelector(`.card-grid .item-card[data-id="${pkmId}"]`);
    if (card) card.classList.toggle('is-built', isBuilt);
    const row = document.querySelector(`.data-table tr[data-id="${pkmId}"]`);
    if (row) row.classList.toggle('is-built', isBuilt);
  }

  function syncBuildSelectedDOM(pkmId, isSelected) {
    const updateBadge = (container) => {
      if (!container || typeof container.querySelector !== 'function') return;
      const existing = container.querySelector('.pkm-build-selected-pill');
      if (isSelected && !existing && typeof document.createElement === 'function') {
        const pill = document.createElement('span');
        pill.className = 'pkm-build-selected-pill';
        pill.textContent = '✓ 已選';
        container.appendChild(pill);
      } else if (!isSelected && existing && typeof existing.remove === 'function') {
        existing.remove();
      }
    };
    const card = document.querySelector(`.card-grid .item-card[data-id="${pkmId}"]`);
    if (card) {
      card.classList.toggle('is-build-selected', isSelected);
      updateBadge(card.querySelector('.card-number-group'));
    }
    const row = document.querySelector(`.data-table tr[data-id="${pkmId}"]`);
    if (row) {
      row.classList.toggle('is-build-selected', isSelected);
      updateBadge(row.querySelector('.pkm-cell-identity'));
    }
  }

  function togglePokemonBuilt(pkmId, forceVal) {
    if (!pkmId) return;
    if (!state.pkmBuilt || typeof state.pkmBuilt !== 'object') state.pkmBuilt = {};
    const nextBuilt = typeof forceVal === 'boolean' ? forceVal : !state.pkmBuilt[pkmId];
    if (nextBuilt) {
      state.pkmBuilt[pkmId] = true;
    } else {
      delete state.pkmBuilt[pkmId];
    }
    saveProgress(STORAGE_KEY_PKM_BUILT, state.pkmBuilt);
    renderStats();
    syncBuiltStatusDOM(pkmId, nextBuilt);
  }

  function setBuildSelectMode(enabled) {
    state.buildSelectMode = !!enabled;
    if (DOM.habitatSection) {
      DOM.habitatSection.classList.toggle('is-build-select-mode', state.buildSelectMode);
    }
    renderBuildQueueBar();
  }

  function toggleBuildSelectMode() {
    setBuildSelectMode(!state.buildSelectMode);
  }

  function toggleBuildQueuePokemon(pkmId) {
    if (!pkmId) return;
    if (!Array.isArray(state.buildQueue)) state.buildQueue = [];
    const idx = state.buildQueue.indexOf(pkmId);
    let isSelected = false;
    if (idx >= 0) {
      state.buildQueue.splice(idx, 1);
      isSelected = false;
    } else {
      state.buildQueue.push(pkmId);
      isSelected = true;
    }
    saveBuildQueueLocal();
    syncBuildSelectedDOM(pkmId, isSelected);
    renderBuildQueueBar();
  }

  function clearBuildQueue() {
    const prevIds = Array.isArray(state.buildQueue) ? state.buildQueue.slice() : [];
    state.buildQueue = [];
    state.activeBuildPref = null;
    saveBuildQueueLocal();
    prevIds.forEach(id => syncBuildSelectedDOM(id, false));
    renderBuildQueueBar();
  }

  function markAllBuildQueueBuilt() {
    const queue = Array.isArray(state.buildQueue) ? state.buildQueue : [];
    if (queue.length === 0) return;
    if (!state.pkmBuilt || typeof state.pkmBuilt !== 'object') state.pkmBuilt = {};
    queue.forEach(id => { state.pkmBuilt[id] = true; });
    saveProgress(STORAGE_KEY_PKM_BUILT, state.pkmBuilt);
    renderStats();
    queue.forEach(id => syncBuiltStatusDOM(id, true));
    if (DOM.buildPlanModal && !DOM.buildPlanModal.classList.contains('hidden')) {
      renderBuildPlanModalBody();
    }
  }

  function renderBuildQueueBar() {
    const queue = Array.isArray(state.buildQueue) ? state.buildQueue : [];
    const count = queue.length;

    if (DOM.btnBuildSelectMode) {
      DOM.btnBuildSelectMode.classList.toggle('active', !!state.buildSelectMode);
      DOM.btnBuildSelectMode.setAttribute('aria-pressed', state.buildSelectMode ? 'true' : 'false');
    }
    if (DOM.buildModeBadge) {
      DOM.buildModeBadge.textContent = String(count);
      DOM.buildModeBadge.classList.toggle('hidden', count === 0);
    }

    if (!DOM.buildQueueBar) return;
    const shouldShow = state.currentTab === 'habitat' && (state.buildSelectMode || count > 0);
    if (!shouldShow) {
      DOM.buildQueueBar.classList.add('hidden');
      return;
    }

    DOM.buildQueueBar.classList.remove('hidden');
    if (DOM.buildQueueCount) DOM.buildQueueCount.textContent = String(count);
    if (DOM.btnOpenBuildPlan) {
      DOM.btnOpenBuildPlan.disabled = count === 0;
      DOM.btnOpenBuildPlan.textContent = count > 0 ? `查看喜好總覽 (${count})` : '請點選寶可夢';
    }
    if (DOM.btnClearBuildQueue) {
      DOM.btnClearBuildQueue.classList.toggle('hidden', count === 0);
    }
    if (DOM.btnExitBuildMode) {
      DOM.btnExitBuildMode.classList.toggle('hidden', !state.buildSelectMode);
    }

    if (DOM.buildQueueAvatars) {
      const pkmMap = getPkmByIdMap();
      const previewLimit = 6;
      const shown = queue.slice(0, previewLimit).map(id => pkmMap.get(id)).filter(Boolean);
      const rest = Math.max(0, queue.length - shown.length);
      DOM.buildQueueAvatars.innerHTML = shown.map(p => `
        <span class="build-queue-avatar-chip" title="${escapeHTML(p.name)}">
          <img decoding="async" src="${p.sprite || FALLBACK_SPRITE}" alt="${escapeHTML(p.name)}">
        </span>
      `).join('') + (rest > 0 ? `<span class="build-queue-more-chip">+${rest}</span>` : '');
    }
  }

  function resolvePreferenceItemsForBuild(prefKey, prefKind) {
    const db = (typeof window !== 'undefined' && window.POKOPIA_PREFERENCES_DB) || {};
    const icons = db.itemIcons || {};
    if (prefKind === 'env') {
      const clean = String(prefKey || '').replace(/[☀️🔥💧🌵❄️🌙【】維度：]/g, '').trim();
      const envObj = (db.environments || []).find(e => clean && (e.name === clean || clean.includes(e.name) || e.name.includes(clean)));
      return {
        title: `環境營造傢俱：${prefKey}`,
        items: (envObj && envObj.items ? envObj.items : []).map(n => ({ name: n, icon: icons[n] || '' }))
      };
    }
    if (prefKind === 'taste') {
      const tObj = (db.tastes || []).find(t => t.name === prefKey);
      return {
        title: `喜歡口味食物：${prefKey}`,
        items: (tObj && tObj.foods ? tObj.foods : []).map(n => ({ name: n, icon: icons[n] || '' }))
      };
    }
    const thObj = (db.things || []).find(th => th.name === prefKey);
    return {
      title: `喜歡風格傢俱／物品：${prefKey}`,
      items: (thObj && thObj.items ? thObj.items : []).map(n => ({ name: n, icon: icons[n] || '' }))
    };
  }

  function computeBatchPreferencesSummary(selectedPokemons) {
    const db = (typeof window !== 'undefined' && window.POKOPIA_PREFERENCES_DB) || {};
    const tasteNames = new Set((db.tastes || []).map(t => t.name));
    const total = selectedPokemons.length;
    const freqMap = new Map();

    selectedPokemons.forEach(pkm => {
      if (pkm.environment) {
        const k = `env::${pkm.environment}`;
        if (!freqMap.has(k)) freqMap.set(k, { key: pkm.environment, kind: 'env', count: 0 });
        freqMap.get(k).count += 1;
      }
      const seenFav = new Set();
      (pkm.favorites || []).forEach(fav => {
        if (!fav || seenFav.has(fav)) return;
        seenFav.add(fav);
        const kind = tasteNames.has(fav) ? 'taste' : 'thing';
        const k = `${kind}::${fav}`;
        if (!freqMap.has(k)) freqMap.set(k, { key: fav, kind, count: 0 });
        freqMap.get(k).count += 1;
      });
    });

    const overlaps = Array.from(freqMap.values())
      .filter(entry => entry.count >= 2)
      .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key, 'zh-Hant'));

    return { total, overlaps };
  }

  function renderBuildPlanModalBody() {
    if (!DOM.buildPlanBody) return;
    const pkmMap = getPkmByIdMap();
    const selected = (state.buildQueue || []).map(id => pkmMap.get(id)).filter(Boolean);
    const db = (typeof window !== 'undefined' && window.POKOPIA_PREFERENCES_DB) || {};
    const tasteNames = new Set((db.tastes || []).map(t => t.name));

    const builtInSelected = selected.filter(p => state.pkmBuilt && state.pkmBuilt[p.id]).length;
    if (DOM.buildPlanSubtitle) {
      DOM.buildPlanSubtitle.textContent = `共選取 ${selected.length} 隻寶可夢（已打造 ${builtInSelected} / ${selected.length}）`;
    }
    if (DOM.btnBuildPlanMarkAll) {
      DOM.btnBuildPlanMarkAll.disabled = selected.length === 0;
    }

    if (selected.length === 0) {
      DOM.buildPlanBody.innerHTML = `<div style="text-align:center; padding:2rem 1rem; color:var(--text-muted);">尚未選取寶可夢，請在圖鑑開啟「📐 挑選建房」後點選想要打造房子的寶可夢。</div>`;
      return;
    }

    // 1. 共同喜好亮點區（選 >= 2 隻時自動顯示）
    let commonHTML = '';
    if (selected.length >= 2) {
      const { overlaps } = computeBatchPreferencesSummary(selected);
      if (overlaps.length > 0) {
        const pillsHTML = overlaps.map(o => {
          const isActive = state.activeBuildPref && state.activeBuildPref.key === o.key && state.activeBuildPref.kind === o.kind;
          return `
            <button type="button" class="build-pref-chip ${isActive ? 'active' : ''}" data-build-pref="${escapeHTML(o.key)}" data-build-pref-kind="${escapeHTML(o.kind)}" title="點擊展開「${escapeHTML(o.key)}」對應的傢俱／物品清單">
              <span>${escapeHTML(o.key)}</span>
              <span class="build-pref-chip-ratio">${o.count}/${selected.length}</span>
            </button>
          `;
        }).join('');
        commonHTML = `
          <div class="build-common-box">
            <div class="build-common-title">
              <span>✨ 共同喜好亮點（重複出現）</span>
              <span class="build-common-hint">點擊標籤可直接展開推薦傢俱</span>
            </div>
            <div class="build-common-pills">${pillsHTML}</div>
          </div>
        `;
      } else {
        commonHTML = `
          <div class="build-common-box">
            <div class="build-common-title">
              <span>✨ 共同喜好亮點</span>
              <span class="build-common-hint">這批寶可夢偏好各自獨立，可點擊下方任一喜好膠囊查看對應傢俱</span>
            </div>
          </div>
        `;
      }
    }

    // 2. 點擊喜好膠囊就地展開的推薦傢俱抽屜
    let drawerHTML = '';
    if (state.activeBuildPref && state.activeBuildPref.key) {
      const resolved = resolvePreferenceItemsForBuild(state.activeBuildPref.key, state.activeBuildPref.kind);
      const itemsHTML = resolved.items.length > 0
        ? resolved.items.slice(0, 24).map(it => `
            <div class="pkm-pref-item-badge" title="${escapeHTML(it.name)}">
              ${it.icon ? `<img decoding="async" src="${it.icon}" alt="${escapeHTML(it.name)}" loading="lazy">` : ''}
              <span>${escapeHTML(it.name)}</span>
            </div>
          `).join('')
        : '<span style="font-size:0.78rem; color:var(--text-muted);">目前無收錄對應代表物品</span>';
      drawerHTML = `
        <div class="build-furniture-drawer">
          <div class="build-furniture-drawer-head">
            <span>🛋️ ${escapeHTML(resolved.title)}（共 ${resolved.items.length} 項）</span>
            <button type="button" class="build-furniture-close-btn" data-build-drawer-close="1" title="收合清單">✕</button>
          </div>
          <div class="build-furniture-grid">${itemsHTML}</div>
        </div>
      `;
    }

    // 3. 各隻寶可夢精簡喜好卡片
    const cardsHTML = selected.map(pkm => {
      const isBuilt = !!(state.pkmBuilt && state.pkmBuilt[pkm.id]);
      const curReg = getPokemonCurrentRegion(pkm.id);
      const regText = curReg ? `📍 ${curReg.regionName}` : '📍 未安置';
      const tastes = [];
      const things = [];
      (pkm.favorites || []).forEach(fav => {
        if (tasteNames.has(fav)) tastes.push(fav);
        else things.push(fav);
      });

      const envActive = state.activeBuildPref && state.activeBuildPref.kind === 'env' && state.activeBuildPref.key === pkm.environment;
      const thingsHTML = things.map(th => {
        const act = state.activeBuildPref && state.activeBuildPref.kind === 'thing' && state.activeBuildPref.key === th;
        return `<button type="button" class="build-mini-pill ${act ? 'active' : ''}" data-build-pref="${escapeHTML(th)}" data-build-pref-kind="thing" title="點擊查看「${escapeHTML(th)}」對應傢俱">${escapeHTML(th)}</button>`;
      }).join('');
      const tastesHTML = tastes.map(t => {
        const act = state.activeBuildPref && state.activeBuildPref.kind === 'taste' && state.activeBuildPref.key === t;
        return `<button type="button" class="build-mini-pill is-taste ${act ? 'active' : ''}" data-build-pref="${escapeHTML(t)}" data-build-pref-kind="taste" title="點擊查看「${escapeHTML(t)}」食物">${escapeHTML(t)}</button>`;
      }).join('');

      return `
        <article class="build-pkm-card ${isBuilt ? 'is-built' : ''}" data-build-pkm-id="${escapeHTML(pkm.id)}">
          <div class="build-pkm-card-head">
            <div class="build-pkm-card-identity">
              <img decoding="async" class="build-pkm-card-avatar" src="${pkm.sprite || FALLBACK_SPRITE}" alt="${escapeHTML(pkm.name)}">
              <div class="build-pkm-card-name-col">
                <div class="build-pkm-card-name">${escapeHTML(pkm.name)}</div>
                <div class="build-pkm-card-meta">
                  <span>${escapeHTML(pkm.number)}</span>
                  <span>${escapeHTML(regText)}</span>
                </div>
              </div>
            </div>
            <div class="build-pkm-card-btns">
              <button type="button" class="pkm-built-btn ${isBuilt ? 'is-built' : ''}" data-id="${escapeHTML(pkm.id)}" aria-pressed="${isBuilt ? 'true' : 'false'}" title="${isBuilt ? '已打造房子（點擊取消）' : '標記為已打造房子'}">${HOUSE_ICON_SVG}</button>
              <button type="button" class="build-pkm-remove-btn" data-build-remove="${escapeHTML(pkm.id)}" title="從本次建房清單移除">✕</button>
            </div>
          </div>
          <div class="build-pkm-pref-row">
            <span class="build-pkm-pref-label">環境：</span>
            <div class="build-pkm-pref-pills">
              <button type="button" class="build-mini-pill ${envActive ? 'active' : ''}" data-build-pref="${escapeHTML(pkm.environment || '')}" data-build-pref-kind="env" title="點擊查看環境營造傢俱">${escapeHTML(pkm.environment || '—')}</button>
            </div>
          </div>
          <div class="build-pkm-pref-row">
            <span class="build-pkm-pref-label">喜歡：</span>
            <div class="build-pkm-pref-pills">${thingsHTML || '<span style="color:var(--text-muted);">—</span>'}</div>
          </div>
          ${tastesHTML ? `
          <div class="build-pkm-pref-row">
            <span class="build-pkm-pref-label">口味：</span>
            <div class="build-pkm-pref-pills">${tastesHTML}</div>
          </div>
          ` : ''}
        </article>
      `;
    }).join('');

    DOM.buildPlanBody.innerHTML = `${commonHTML}${drawerHTML}<div class="build-pkm-grid">${cardsHTML}</div>`;
  }

  function openBuildPlanModal() {
    if (!DOM.buildPlanModal || !state.buildQueue || state.buildQueue.length === 0) return;
    renderBuildPlanModalBody();
    if (DOM.buildPlanBackdrop) DOM.buildPlanBackdrop.classList.remove('hidden');
    DOM.buildPlanModal.classList.remove('hidden');
  }

  function closeBuildPlanModal() {
    if (DOM.buildPlanBackdrop) DOM.buildPlanBackdrop.classList.add('hidden');
    if (DOM.buildPlanModal) DOM.buildPlanModal.classList.add('hidden');
  }

  window.PokopiaHouseBuilder = {
    toggleBuilt: togglePokemonBuilt,
    setSelectMode: setBuildSelectMode,
    toggleQueue: toggleBuildQueuePokemon,
    clearQueue: clearBuildQueue,
    markAllBuilt: markAllBuildQueueBuilt,
    openPlan: openBuildPlanModal,
    closePlan: closeBuildPlanModal,
    computeSummary: computeBatchPreferencesSummary,
    getState: () => ({
      pkmBuilt: state.pkmBuilt || {},
      buildQueue: state.buildQueue || [],
      buildSelectMode: !!state.buildSelectMode
    })
  };

  // Render Habitat Catalog (New Tab 3: Habitat-first View)
  function renderHabitatCatalog() {
    const query = state.searchQuery;
    const filterEnv = state.selectedEnvFilter;

    const habitats = (window.POKOPIA_DATA.habitats || []).filter(hab => {
      // Hab category filter (全部 / 主棲息地 / 活動棲息地 / 海底棲息地)
      if (state.selectedHabCategory !== 'all' && hab.category !== state.selectedHabCategory) {
        return false;
      }
      // Env filter (使用 ENV_FILTER_MAP 轉換為中文關鍵字進行匹對)
      if (filterEnv !== 'env-all') {
        const envKey = filterEnv.replace('env-', '');
        const envZh = ENV_FILTER_MAP[envKey] || envKey;
        if (!hab.environment || !hab.environment.includes(envZh)) return false;
      }
      // Unlock filter (all / unlocked / locked)
      if (state.selectedUnlockFilter !== 'all') {
        const isAllUnlocked = hab.pokemons && hab.pokemons.length > 0 && hab.pokemons.every(p => !!(state.pkmChecked && state.pkmChecked[p.id]));
        if (state.selectedUnlockFilter === 'unlocked' && !isAllUnlocked) return false;
        if (state.selectedUnlockFilter === 'locked' && isAllUnlocked) return false;
      }
      // Search query filter
      if (!query) return true;
      const habText = (
        (hab.official_id || '') + ' ' + 
        hab.name + ' ' + 
        (hab.categoryName || '') + ' ' + 
        (hab.desc || '') + ' ' + 
        hab.details + ' ' + 
        hab.environment + ' ' + 
        hab.pokemons.map(p => p.number + ' ' + p.name).join(' ')
      ).toLowerCase();
      return habText.includes(query);
    });

    let hasResults = habitats.length > 0;
    const isCardView = state.currentView === 'card';

    const parseHabitatDetailItems = (details) => {
      if (!details || details === '—') return [];
      const regex = /([^\s].*?)\s+x\s+(\d+)/g;
      const items = [];
      let match;
      while ((match = regex.exec(details)) !== null) {
        items.push(`${match[1].trim()} x ${match[2]}`);
      }
      return items.length > 0 ? items : [details];
    };

    // 單視圖渲染優化：僅建立目前顯示中的棲息地視圖（卡片或表格），避免 275 筆雙倍 DOM 常駐
    if (isCardView) {
      if (DOM.habitatCatalogTableBody && DOM.habitatCatalogTableBody.innerHTML) {
        DOM.habitatCatalogTableBody.innerHTML = '';
      }
      // Render Cards
      DOM.habitatCatalogCardGrid.innerHTML = habitats.map(hab => {
      const pkmCount = hab.pokemons.length;
      const isAllPkmUnlocked = pkmCount > 0 && hab.pokemons.every(p => !!(state.pkmChecked && state.pkmChecked[p.id]));
      const isChecked = isAllPkmUnlocked;
      const detailItems = parseHabitatDetailItems(hab.details);
      const cardDetailsHTML = detailItems.length > 0
        ? detailItems.map(item => `<span class="hab-furniture-item">${escapeHTML(item)}</span>`).join('<span class="hab-sep">•</span>')
        : '—';
      const cardDetailsPlainText = detailItems.join('  •  ');
      const thumbBadgeHTML = isAllPkmUnlocked
        ? `<div class="habitat-thumb-badge is-unlocked" title="此棲息地寶可夢已全數吸引（點擊查看實機全景）">✔</div>`
        : `<div class="habitat-thumb-badge" title="點擊查看高清實機全景">🔍</div>`;
      const imgThumbHTML = hab.image ? `
        <div class="hab-catalog-thumb-box" data-img="${escapeHTML(hab.image)}" data-caption="<strong>${escapeHTML(hab.official_id)} ${escapeHTML(hab.name)}</strong> - ${escapeHTML(cardDetailsPlainText)}" title="點擊查看高清實機全景">
          <img decoding="async" src="${hab.image}" alt="${escapeHTML(hab.name)}" loading="lazy">
          ${thumbBadgeHTML}
        </div>
      ` : `
        <div class="hab-catalog-thumb-box hab-thumb-placeholder" title="暫無實機截圖">
          <span>🏡</span>
        </div>
      `;

      const pkmChipsHTML = [...hab.pokemons].sort((a, b) => parseInt((a.number || '0').replace(/\D/g, '')) - parseInt((b.number || '0').replace(/\D/g, ''))).map(p => {
        const isPkmUnlocked = !!(state.pkmChecked && state.pkmChecked[p.id]);
        const unlockBadge = isPkmUnlocked ? '<span class="pkm-unlocked-badge" title="已解鎖">✔</span>' : '';
        const statusText = isPkmUnlocked ? '【已解鎖】' : '';
        return `
          <div class="hab-pkm-chip ${isPkmUnlocked ? 'is-unlocked' : ''}" data-pkm-id="${p.id}" title="${statusText}${escapeHTML(p.name)} - 點擊跳轉圖鑑">
            <img decoding="async" src="${p.sprite}" alt="${escapeHTML(p.name)}" onerror="this.src='${FALLBACK_SPRITE}'" loading="lazy">
            <span>${escapeHTML(p.name)}</span>
            ${unlockBadge}
          </div>
        `;
      }).join('');

      return `
        <div class="habitat-catalog-card ${isChecked ? 'completed' : ''}" data-id="${hab.id}">
          <div class="hab-content-body">
            <div class="hab-card-top-row">
              <div class="hab-card-info-col">
                <div class="hab-header-title-row">
                  <div class="hab-header-title">
                    <span class="hab-num-pill">${escapeHTML(hab.official_id || hab.id)}</span>
                    🏡 ${escapeHTML(hab.zh_name || hab.name)}
                  </div>
                  <div class="hab-badge-row">
                    <span class="tag-badge tag-cat-${escapeHTML(hab.category || 'main')}">${escapeHTML(hab.categoryName || '主棲息地')}</span>
                    <span class="tag-badge tag-env" data-env="${escapeHTML(hab.environment)}" title="點擊在喜好百科查看「${escapeHTML(hab.environment)}」營造家具與說明">${escapeHTML(hab.environment)}</span>
                    <span class="hab-count-badge">🐾 可吸引 ${pkmCount} 隻</span>
                    ${isChecked ? '<span class="tag-badge" style="background:#10b981; color:#fff;">✔ 全數解鎖</span>' : ''}
                  </div>
                </div>
                ${hab.desc ? `<div class="hab-desc-quote">${escapeHTML(hab.desc)}</div>` : ''}
                <div class="hab-furniture-box">
                  <div class="hab-furniture-label">🪑 構成傢俱與擺設需求：</div>
                  <div class="hab-furniture-text">${cardDetailsHTML}</div>
                </div>
              </div>
              <div class="hab-card-right-group">
                ${imgThumbHTML}
              </div>
            </div>
            <div class="hab-pokemon-section">
              <div class="hab-pokemon-label">
                <span>🎯 能吸引的寶可夢 (${pkmCount} 隻)：</span>
                <small style="color:var(--text-muted); font-weight:normal;">點擊可跳轉圖鑑</small>
              </div>
              <div class="hab-pokemon-grid">
                ${pkmChipsHTML}
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');
    } else {
      if (DOM.habitatCatalogCardGrid && DOM.habitatCatalogCardGrid.innerHTML) {
        DOM.habitatCatalogCardGrid.innerHTML = '';
      }
      // Render Table Rows (4 欄：棲息地、外觀、擺設條件、可吸引寶可夢)
      DOM.habitatCatalogTableBody.innerHTML = habitats.map(hab => {
      const pkmCount = hab.pokemons.length;
      const isAllPkmUnlocked = pkmCount > 0 && hab.pokemons.every(p => !!(state.pkmChecked && state.pkmChecked[p.id]));
      const isChecked = isAllPkmUnlocked;
      const detailItems = parseHabitatDetailItems(hab.details);
      const tableDetailsHTML = detailItems.length > 0
        ? detailItems.map(item => `<div class="hab-detail-line">${escapeHTML(item)}</div>`).join('')
        : '—';
      const thumbBadgeHTML = isAllPkmUnlocked
        ? `<div class="habitat-thumb-badge is-unlocked" title="此棲息地寶可夢已全數吸引（點擊放大全景）">✔</div>`
        : `<div class="habitat-thumb-badge" title="點擊放大全景">🔍</div>`;
      const imgPreview = hab.image ? `
        <div class="table-hab-thumb-wrap" data-img="${escapeHTML(hab.image)}" data-fallback-label="🖼️ ${escapeHTML(hab.name)}" data-caption="<strong>${escapeHTML(hab.official_id)} ${escapeHTML(hab.name)}</strong> - ${escapeHTML(detailItems.join('   '))}" title="點擊放大全景">
          <img decoding="async" width="720" height="480" src="${hab.image}" alt="${escapeHTML(hab.name)}" class="table-hab-img" loading="eager" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">
          ${thumbBadgeHTML}
        </div>
      ` : `
        <div class="table-hab-thumb-wrap table-hab-thumb-empty">
          <span>🏡</span>
        </div>
      `;

      const pkmIconsHTML = [...hab.pokemons].sort((a, b) => parseInt((a.number || '0').replace(/\D/g, '')) - parseInt((b.number || '0').replace(/\D/g, ''))).map(p => {
        const isPkmUnlocked = !!(state.pkmChecked && state.pkmChecked[p.id]);
        const unlockBadge = isPkmUnlocked ? '<span class="pkm-unlocked-badge" title="已解鎖">✔</span>' : '';
        const statusText = isPkmUnlocked ? '【已解鎖】' : '';
        return `
          <div class="hab-pkm-icon-btn ${isPkmUnlocked ? 'is-unlocked' : ''}" data-pkm-id="${p.id}" title="${statusText}${escapeHTML(p.name)} (${escapeHTML(p.number)}) - 點擊跳轉圖鑑">
            <img decoding="async" src="${p.sprite}" alt="${escapeHTML(p.name)}" onerror="this.src='${FALLBACK_SPRITE}'" loading="lazy">
            ${unlockBadge}
          </div>
        `;
      }).join('');

      return `
        <tr data-id="${hab.id}" class="${isChecked ? 'completed' : ''}">
          <td class="col-hab-identity">
            <div class="table-hab-id-cell">
              <span class="hab-num-pill">${escapeHTML(hab.official_id || hab.id)}</span>
              <div class="table-hab-name-zh">${escapeHTML(hab.zh_name || hab.name.split(' (')[0])}</div>
              <div class="table-hab-tags-row">
                <span class="tag-badge tag-cat-${escapeHTML(hab.category || 'main')}">${escapeHTML(hab.categoryName || '主棲息地')}</span>
                <span class="tag-badge tag-env" data-env="${escapeHTML(hab.environment)}" title="點擊在喜好百科查看「${escapeHTML(hab.environment)}」營造家具與說明">${escapeHTML(hab.environment)}</span>
              </div>
            </div>
          </td>
          <td class="col-hab-appearance">
            <div class="table-hab-appearance-cell">
              ${imgPreview}
            </div>
          </td>
          <td class="col-hab-details">
            <div class="table-hab-detail-box">${tableDetailsHTML}</div>
          </td>
          <td class="col-hab-pokemons">
            <div class="table-pkm-icon-grid">
              ${pkmIconsHTML}
            </div>
          </td>
        </tr>
      `;
    }).join('');
    }

    // Event listeners for Lightbox in Catalog
    document.querySelectorAll('.hab-catalog-thumb-box[data-img], .table-hab-thumb-wrap[data-img]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        openLightbox(el.dataset.img, el.dataset.caption);
      });
    });

    // Event listeners for Jumping to Pokemon
    document.querySelectorAll('.hab-pkm-chip, .hab-pkm-icon-btn').forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const parentItem = chip.closest('.habitat-catalog-card, tr[data-id]');
        const sourceHabId = parentItem ? parentItem.dataset.id : null;
        jumpToPokemon(chip.dataset.pkmId, true, sourceHabId);
      });
    });

    return hasResults;
  }

  // Render Litter Specialty Drops Page (亂撒掉落一覽：依掉落材料分組 / 依寶可夢清單 雙視角)
  function renderLitter() {
    const litterDb = window.POKOPIA_LITTER_DATA;
    if (!litterDb || !Array.isArray(litterDb.entries)) return false;

    const query = (state.searchQuery || '').toLowerCase().trim();
    const unlockedOnly = !!state.litterUnlockedOnly;
    const mode = state.litterMode === 'pokemon' ? 'pokemon' : 'material';

    const isEntryUnlocked = (entry) => {
      if (state.pkmChecked && state.pkmChecked[entry.pkmId]) return true;
      if (Array.isArray(entry.altPkmIds)) {
        return entry.altPkmIds.some(aid => state.pkmChecked && state.pkmChecked[aid]);
      }
      return false;
    };

    const getEntryRegion = (entry) => {
      let reg = getPokemonCurrentRegion(entry.pkmId);
      if (!reg && Array.isArray(entry.altPkmIds)) {
        for (const aid of entry.altPkmIds) {
          reg = getPokemonCurrentRegion(aid);
          if (reg) break;
        }
      }
      return reg;
    };

    const filteredEntries = litterDb.entries.filter(entry => {
      if (unlockedOnly && !isEntryUnlocked(entry)) return false;
      if (!query) return true;
      const hay = [
        entry.name,
        entry.name_en,
        entry.number,
        entry.dropItem,
        entry.dropItemEn,
        entry.dropDesc,
        ...(entry.specialties || [])
      ].filter(Boolean).join(' ').toLowerCase();
      return hay.includes(query);
    });

    // 同步雙視角按鈕與容器狀態
    if (DOM.btnLitterByMaterial) {
      DOM.btnLitterByMaterial.classList.toggle('active', mode === 'material');
      DOM.btnLitterByMaterial.setAttribute('aria-selected', mode === 'material' ? 'true' : 'false');
    }
    if (DOM.btnLitterByPokemon) {
      DOM.btnLitterByPokemon.classList.toggle('active', mode === 'pokemon');
      DOM.btnLitterByPokemon.setAttribute('aria-selected', mode === 'pokemon' ? 'true' : 'false');
    }
    if (DOM.chkLitterUnlockedOnly) {
      DOM.chkLitterUnlockedOnly.checked = unlockedOnly;
    }

    // 依材料分組（保留原排序，只顯示有符合條目的材料）
    const entryByMat = new Map();
    for (const e of filteredEntries) {
      if (!entryByMat.has(e.dropItem)) entryByMat.set(e.dropItem, []);
      entryByMat.get(e.dropItem).push(e);
    }
    const visibleMaterials = (litterDb.materials || []).filter(m => entryByMat.has(m.name));

    if (DOM.litterSummaryPill) {
      const unlockedCount = filteredEntries.filter(isEntryUnlocked).length;
      DOM.litterSummaryPill.textContent = `顯示 ${visibleMaterials.length} 種材料 · ${filteredEntries.length} 隻（已解鎖 ${unlockedCount}）`;
    }

    const hasResults = filteredEntries.length > 0;

    if (mode === 'material') {
      if (DOM.litterMaterialGrid) DOM.litterMaterialGrid.classList.remove('hidden');
      if (DOM.litterPokemonTableWrap) DOM.litterPokemonTableWrap.classList.add('hidden');
      if (DOM.litterPokemonTableBody && DOM.litterPokemonTableBody.innerHTML) {
        DOM.litterPokemonTableBody.innerHTML = '';
      }

      if (DOM.litterMaterialGrid) {
        DOM.litterMaterialGrid.innerHTML = visibleMaterials.map(mat => {
          const pkms = entryByMat.get(mat.name) || [];
          const unlockedHere = pkms.filter(isEntryUnlocked).length;
          const chipsHTML = pkms.map(e => {
            const unlocked = isEntryUnlocked(e);
            const reg = getEntryRegion(e);
            const regText = reg ? `📍 ${escapeHTML(reg.regionName)}` : escapeHTML(e.number);
            return `
              <button type="button" class="litter-pkm-chip ${unlocked ? 'is-unlocked' : ''}" data-pkm-id="${escapeHTML(e.pkmId)}" title="點擊查看 ${escapeHTML(e.name)} 完整百科與棲息地">
                <img decoding="async" src="${e.sprite}" alt="${escapeHTML(e.name)}" loading="lazy" onerror="this.src='${FALLBACK_SPRITE}'">
                <span class="litter-pkm-chip-info">
                  <span class="litter-pkm-chip-top">
                    <span class="litter-pkm-chip-name">${escapeHTML(e.name)}</span>
                    ${unlocked ? '<span class="litter-pkm-chip-check" title="已解鎖">✔</span>' : ''}
                  </span>
                  <span class="litter-pkm-chip-meta">${regText}</span>
                </span>
              </button>
            `;
          }).join('');

          return `
            <article class="litter-material-card" data-material="${escapeHTML(mat.name)}">
              <div class="litter-mat-header">
                <div class="litter-mat-icon-wrap">
                  <img decoding="async" src="${mat.icon}" alt="${escapeHTML(mat.name)}" loading="lazy">
                </div>
                <div class="litter-mat-title-col">
                  <div class="litter-mat-name">${escapeHTML(mat.name)}</div>
                  <div class="litter-mat-en">${escapeHTML(mat.en)}</div>
                </div>
                <div class="litter-mat-count-badge">
                  <span class="litter-mat-total-pill">${pkms.length} 隻會撒</span>
                  <span class="litter-mat-unlocked-sub">已解鎖 ${unlockedHere}/${pkms.length}</span>
                </div>
              </div>
              ${mat.description ? `<div class="litter-mat-desc">${escapeHTML(mat.description)}</div>` : ''}
              <div class="litter-pkm-list">${chipsHTML}</div>
            </article>
          `;
        }).join('');
      }
    } else {
      if (DOM.litterMaterialGrid) {
        DOM.litterMaterialGrid.classList.add('hidden');
        if (DOM.litterMaterialGrid.innerHTML) DOM.litterMaterialGrid.innerHTML = '';
      }
      if (DOM.litterPokemonTableWrap) DOM.litterPokemonTableWrap.classList.remove('hidden');

      if (DOM.litterPokemonTableBody) {
        DOM.litterPokemonTableBody.innerHTML = filteredEntries.map(e => {
          const unlocked = isEntryUnlocked(e);
          const reg = getEntryRegion(e);
          const specsHTML = (e.specialties || ['亂撒']).map(s => {
            const icon = SPECIALTY_ICONS[s] || '⚡';
            return `<span class="tag-specialty" data-spec="${escapeHTML(s)}">${icon} ${escapeHTML(s)}</span>`;
          }).join(' ');
          const locHTML = reg
            ? `<span class="pkm-location-chip" style="--loc-theme:${reg.themeColor};">📍 ${escapeHTML(reg.regionName)}</span>`
            : `<span class="pkm-location-chip unassigned">📍 未安置</span>`;

          return `
            <tr class="is-clickable ${unlocked ? 'completed' : ''}" data-pkm-id="${escapeHTML(e.pkmId)}" title="點擊查看 ${escapeHTML(e.name)} 完整百科與棲息地">
              <td><span class="card-number">${escapeHTML(e.number)}</span></td>
              <td>
                <div class="litter-table-pkm-cell">
                  <img decoding="async" src="${e.sprite}" alt="${escapeHTML(e.name)}" loading="lazy" onerror="this.src='${FALLBACK_SPRITE}'">
                  <div>
                    <strong>${escapeHTML(e.name)}</strong>
                    <div style="margin-top:2px;"><span class="tag-badge tag-cat-${escapeHTML(e.category)}">${escapeHTML(e.categoryName)}</span></div>
                  </div>
                </div>
              </td>
              <td><div class="spec-column-group">${specsHTML}</div></td>
              <td>
                <span class="litter-table-drop-cell">
                  <img decoding="async" src="${e.dropIcon}" alt="${escapeHTML(e.dropItem)}" loading="lazy">
                  <span>${escapeHTML(e.dropItem)}</span>
                </span>
              </td>
              <td>${locHTML}</td>
              <td><span class="litter-status-badge ${unlocked ? 'unlocked' : 'locked'}">${unlocked ? '✔ 已解鎖' : '未解鎖'}</span></td>
            </tr>
          `;
        }).join('');
      }
    }

    return hasResults;
  }

  // Toggle Human Record collected state (0ms LocalStorage + Firebase Cloud Sync)
  function toggleHumanRecord(recId) {
    if (!recId) return;
    if (!state.humanRecordsChecked || typeof state.humanRecordsChecked !== 'object') {
      state.humanRecordsChecked = {};
    }
    if (state.humanRecordsChecked[recId]) {
      delete state.humanRecordsChecked[recId];
    } else {
      state.humanRecordsChecked[recId] = true;
    }
    saveProgress(STORAGE_KEY_HUMAN_RECORDS, state.humanRecordsChecked);
    renderStats();
    renderHumanRecords();
  }

  // Render Human Records Page (人類的紀錄 · 190 份完整清單 + 104 張實機找點截圖)
  function renderHumanRecords() {
    const db = window.POKOPIA_HUMAN_RECORDS_DATA;
    if (!db || !Array.isArray(db.records)) return false;

    const allRecords = db.records;
    const checkedMap = state.humanRecordsChecked || {};
    const query = (state.searchQuery || '').trim().toLowerCase();
    const activeRegion = state.hrRegion || 'all';
    const activeType = state.hrType || 'all';
    const rewardOnly = !!state.hrRewardOnly;
    const photoOnly = !!state.hrPhotoOnly;
    const statusFilter = state.hrStatus || 'all';
    const viewMode = state.hrViewMode === 'table' ? 'table' : 'card';

    const isCollected = (r) => !!(checkedMap && checkedMap[r.id]);

    // 1. 地區進度膠囊
    if (DOM.hrRegionPills) {
      const totalCollected = allRecords.filter(isCollected).length;
      const pills = [
        {
          id: 'all',
          label: '🌍 全部地區',
          done: totalCollected,
          total: allRecords.length
        },
        ...(db.regions || []).map(reg => {
          const list = allRecords.filter(r => r.region === reg.id);
          return {
            id: reg.id,
            label: `${reg.icon} ${reg.name}`,
            done: list.filter(isCollected).length,
            total: list.length
          };
        })
      ];
      DOM.hrRegionPills.innerHTML = pills.map(p => `
        <button type="button" class="hr-filter-pill ${activeRegion === p.id ? 'active' : ''}" data-region="${escapeHTML(p.id)}" aria-pressed="${activeRegion === p.id ? 'true' : 'false'}">
          <span>${escapeHTML(p.label)}</span>
          <span class="hr-pill-count">${p.done}/${p.total}</span>
        </button>
      `).join('');
    }

    // 2. 紀錄類型膠囊
    if (DOM.hrTypePills) {
      const typePills = [
        { id: 'all', label: '📚 全部類型', count: allRecords.length },
        ...(db.types || []).map(t => ({
          id: t.id,
          label: `${t.icon} ${t.name}`,
          count: t.count
        }))
      ];
      DOM.hrTypePills.innerHTML = typePills.map(t => `
        <button type="button" class="hr-filter-pill ${activeType === t.id ? 'active' : ''}" data-type="${escapeHTML(t.id)}" aria-pressed="${activeType === t.id ? 'true' : 'false'}">
          <span>${escapeHTML(t.label)}</span>
          <span class="hr-pill-count">${t.count}</span>
        </button>
      `).join('');
    }

    // 3. 同步視角按鈕與開關狀態
    if (DOM.btnHrCardView) {
      DOM.btnHrCardView.classList.toggle('active', viewMode === 'card');
      DOM.btnHrCardView.setAttribute('aria-selected', viewMode === 'card' ? 'true' : 'false');
    }
    if (DOM.btnHrTableView) {
      DOM.btnHrTableView.classList.toggle('active', viewMode === 'table');
      DOM.btnHrTableView.setAttribute('aria-selected', viewMode === 'table' ? 'true' : 'false');
    }
    if (DOM.chkHrRewardOnly) DOM.chkHrRewardOnly.checked = rewardOnly;
    if (DOM.chkHrPhotoOnly) DOM.chkHrPhotoOnly.checked = photoOnly;
    if (DOM.selHrStatus) DOM.selHrStatus.value = statusFilter;

    // 4. 篩選資料
    const filtered = allRecords.filter(r => {
      if (activeRegion !== 'all' && r.region !== activeRegion) return false;
      if (activeType !== 'all' && r.type !== activeType) return false;
      if (rewardOnly && !r.reward) return false;
      if (photoOnly && !r.img) return false;
      const done = isCollected(r);
      if (statusFilter === 'collected' && !done) return false;
      if (statusFilter === 'uncollected' && done) return false;
      if (query) {
        const hay = [
          String(r.num),
          `#${String(r.num).padStart(3, '0')}`,
          r.name,
          r.en,
          r.typeName,
          r.regionName,
          r.subRegion,
          r.relic,
          r.reward,
          r.rewardEn,
          r.hint
        ].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (DOM.hrSummaryPill) {
      const doneInView = filtered.filter(isCollected).length;
      DOM.hrSummaryPill.textContent = `顯示 ${filtered.length} / ${allRecords.length} 份（已收 ${doneInView}）`;
    }

    const hasResults = filtered.length > 0;

    if (viewMode === 'card') {
      if (DOM.hrCardGrid) DOM.hrCardGrid.classList.remove('hidden');
      if (DOM.hrTableWrap) DOM.hrTableWrap.classList.add('hidden');
      if (DOM.hrTableBody && DOM.hrTableBody.innerHTML) DOM.hrTableBody.innerHTML = '';

      if (DOM.hrCardGrid) {
        DOM.hrCardGrid.innerHTML = filtered.map(r => {
          const done = isCollected(r);
          const numStr = `#${String(r.num).padStart(3, '0')}`;
          const regLabel = r.subRegion ? `${r.regionName} · ${r.subRegion.replace('夢幻島', '')}` : r.regionName;
          const mediaHTML = r.img
            ? `
              <button type="button" class="hr-card-thumb" data-hr-lightbox="${escapeHTML(r.id)}" data-fallback-label="🖼️ ${escapeHTML(r.name)}" title="點擊放大檢視「${escapeHTML(r.name)}」實機找點截圖">
                <img decoding="async" width="800" height="450" loading="lazy" src="${r.img}" alt="${escapeHTML(r.name)} 找點截圖" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">
                <span class="hr-thumb-zoom-badge">🔍 放大找點圖</span>
              </button>
            `
            : `
              <div class="hr-card-noimg-banner">
                <span>${r.region === 'dream_island' ? '🌙 夢幻島中央地下洞窟隨機輪替' : '📌 依下方條件或區域取得'}</span>
                <span>${escapeHTML(r.relic || '')}</span>
              </div>
            `;

          const rewardHTML = r.reward
            ? `<div class="hr-reward-badge" title="${escapeHTML(r.rewardEn || r.reward)}">🎁 解鎖：${escapeHTML(r.reward)}</div>`
            : '';

          const hintHTML = r.hint
            ? `<div class="hr-card-hint">💡 ${escapeHTML(r.hint)}</div>`
            : '';

          return `
            <article class="hr-card ${done ? 'is-collected' : ''}" data-hr-id="${escapeHTML(r.id)}">
              ${mediaHTML}
              <div class="hr-card-body">
                <div class="hr-card-meta-row">
                  <div class="hr-meta-left">
                    <span class="hr-num-badge">${numStr}</span>
                    <span class="hr-type-badge">${r.typeIcon} ${escapeHTML(r.typeName)}</span>
                    <span class="hr-region-badge" data-region="${escapeHTML(r.region)}">${escapeHTML(regLabel)}</span>
                  </div>
                  <button type="button" class="hr-check-btn ${done ? 'is-checked' : ''}" data-hr-toggle="${escapeHTML(r.id)}" aria-pressed="${done ? 'true' : 'false'}" title="${done ? '取消已收集標記' : '標記為已收集'}">
                    ${done ? '✔ 已收集' : '○ 收集'}
                  </button>
                </div>
                <h3 class="hr-card-title">${escapeHTML(r.name)}</h3>
                <div class="hr-card-en">${escapeHTML(r.en)}</div>
                ${rewardHTML}
                ${hintHTML}
                <div class="hr-card-footer">
                  <span>遺物外觀：${escapeHTML(r.relic || '髒兮兮的紀錄')}</span>
                  <span>${r.img ? '📸 附找點圖' : '📝 純清單紀錄'}</span>
                </div>
              </div>
            </article>
          `;
        }).join('');
      }
    } else {
      if (DOM.hrCardGrid) {
        DOM.hrCardGrid.classList.add('hidden');
        if (DOM.hrCardGrid.innerHTML) DOM.hrCardGrid.innerHTML = '';
      }
      if (DOM.hrTableWrap) DOM.hrTableWrap.classList.remove('hidden');

      if (DOM.hrTableBody) {
        DOM.hrTableBody.innerHTML = filtered.map(r => {
          const done = isCollected(r);
          const numStr = `#${String(r.num).padStart(3, '0')}`;
          const regLabel = r.subRegion ? `${r.regionName} (${r.subRegion.replace('夢幻島', '')})` : r.regionName;
          const thumbCell = r.img
            ? `
              <button type="button" class="hr-table-thumb-btn" data-hr-lightbox="${escapeHTML(r.id)}" title="點擊放大找點截圖">
                <img decoding="async" loading="lazy" src="${r.img}" alt="${escapeHTML(r.name)}">
              </button>
            `
            : `<span style="font-size:0.74rem;color:var(--text-muted);">${r.region === 'dream_island' ? '🌙 夢幻島洞窟' : '—'}</span>`;

          return `
            <tr class="${done ? 'is-collected' : ''}" data-hr-id="${escapeHTML(r.id)}">
              <td>
                <button type="button" class="hr-check-btn ${done ? 'is-checked' : ''}" data-hr-toggle="${escapeHTML(r.id)}" aria-pressed="${done ? 'true' : 'false'}" title="${done ? '取消已收集' : '標記已收集'}">
                  ${done ? '✔' : '○'}
                </button>
              </td>
              <td><span class="hr-num-badge">${numStr}</span></td>
              <td><span class="hr-type-badge">${r.typeIcon} ${escapeHTML(r.typeName)}</span></td>
              <td class="hr-td-title">
                <strong>${escapeHTML(r.name)}</strong>
                <div class="hr-card-en" style="margin-top:1px;">${escapeHTML(r.en)}</div>
                ${r.hint ? `<div class="hr-table-hint-text">💡 ${escapeHTML(r.hint)}</div>` : ''}
              </td>
              <td><span class="hr-region-badge" data-region="${escapeHTML(r.region)}">${escapeHTML(regLabel)}</span></td>
              <td>${r.reward ? `<span class="hr-reward-badge">🎁 ${escapeHTML(r.reward)}</span>` : '<span style="color:var(--text-muted);font-size:0.76rem;">—</span>'}</td>
              <td>${thumbCell}</td>
            </tr>
          `;
        }).join('');
      }
    }

    return hasResults;
  }

  window.PokopiaHumanRecords = {
    render: renderHumanRecords,
    toggle: toggleHumanRecord,
    getChecked: () => state.humanRecordsChecked || {}
  };

  // ==========================================================================
  // 室友配對（合住規劃）專頁控制器 (v4.101.40)
  // ==========================================================================
  function getAllMyGroupMemberIds() {
    const set = new Set();
    (state.matchmakerGroups || []).forEach(g => {
      (g.memberIds || []).forEach(id => set.add(id));
    });
    return set;
  }

  function addMyMatchmakerGroup() {
    if (!Array.isArray(state.matchmakerGroups)) state.matchmakerGroups = [];
    const nextNum = state.matchmakerGroups.length + 1;
    const newGroup = {
      id: `mm_grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `我的房屋 #${nextNum}`,
      memberIds: []
    };
    state.matchmakerGroups.unshift(newGroup);
    state.mmMyGroupsCollapsed = false;
    state.mmActivePickerGroupId = newGroup.id;
    state.mmPickerQuery = '';
    saveProgress(STORAGE_KEY_MATCHMAKER_GROUPS, state.matchmakerGroups);
    renderStats();
    renderMatchmaker();
    return newGroup;
  }

  function adoptSuggestedMatchmakerGroup(memberIds, nameHint) {
    if (!Array.isArray(memberIds) || memberIds.length === 0) return null;
    if (!Array.isArray(state.matchmakerGroups)) state.matchmakerGroups = [];
    const used = getAllMyGroupMemberIds();
    const cleanIds = memberIds.filter(id => id && !used.has(id)).slice(0, 4);
    if (cleanIds.length === 0) return null;
    const nextNum = state.matchmakerGroups.length + 1;
    const newGroup = {
      id: `mm_grp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: nameHint || `合住房屋 #${nextNum}`,
      memberIds: cleanIds
    };
    state.matchmakerGroups.unshift(newGroup);
    state.mmMyGroupsCollapsed = false;
    saveProgress(STORAGE_KEY_MATCHMAKER_GROUPS, state.matchmakerGroups);
    renderStats();
    renderMatchmaker();
    return newGroup;
  }

  function addMemberToMyMatchmakerGroup(groupId, pkmId) {
    const grp = (state.matchmakerGroups || []).find(g => g.id === groupId);
    if (!grp || !pkmId) return;
    if (!Array.isArray(grp.memberIds)) grp.memberIds = [];
    if (grp.memberIds.length >= 4 || grp.memberIds.includes(pkmId)) return;
    // 確保每隻寶可夢僅住一棟（若原本在別棟則先移出）
    (state.matchmakerGroups || []).forEach(other => {
      if (other.id !== groupId && Array.isArray(other.memberIds)) {
        const i = other.memberIds.indexOf(pkmId);
        if (i >= 0) other.memberIds.splice(i, 1);
      }
    });
    grp.memberIds.push(pkmId);
    if (grp.memberIds.length >= 4) {
      state.mmActivePickerGroupId = null;
      state.mmPickerQuery = '';
    }
    saveProgress(STORAGE_KEY_MATCHMAKER_GROUPS, state.matchmakerGroups);
    renderStats();
    renderMatchmaker();
  }

  function removeMemberFromMyMatchmakerGroup(groupId, pkmId) {
    const grp = (state.matchmakerGroups || []).find(g => g.id === groupId);
    if (!grp || !Array.isArray(grp.memberIds)) return;
    const idx = grp.memberIds.indexOf(pkmId);
    if (idx >= 0) {
      grp.memberIds.splice(idx, 1);
      saveProgress(STORAGE_KEY_MATCHMAKER_GROUPS, state.matchmakerGroups);
      renderStats();
      renderMatchmaker();
    }
  }

  function deleteMyMatchmakerGroup(groupId) {
    if (!Array.isArray(state.matchmakerGroups)) return;
    state.matchmakerGroups = state.matchmakerGroups.filter(g => g.id !== groupId);
    if (state.mmActivePickerGroupId === groupId) {
      state.mmActivePickerGroupId = null;
      state.mmPickerQuery = '';
    }
    saveProgress(STORAGE_KEY_MATCHMAKER_GROUPS, state.matchmakerGroups);
    renderStats();
    renderMatchmaker();
  }

  function markMatchmakerGroupBuilt(memberIds) {
    if (!Array.isArray(memberIds) || memberIds.length === 0) return;
    if (!state.pkmBuilt || typeof state.pkmBuilt !== 'object') state.pkmBuilt = {};
    const allBuilt = memberIds.every(id => !!state.pkmBuilt[id]);
    memberIds.forEach(id => {
      if (allBuilt) delete state.pkmBuilt[id];
      else state.pkmBuilt[id] = true;
    });
    saveProgress(STORAGE_KEY_PKM_BUILT, state.pkmBuilt);
    renderStats();
    renderMatchmaker();
  }

  function renderMatchmakerPickerGrid(groupId) {
    const container = document.querySelector(`.mm-picker-grid[data-mm-picker-grid="${groupId}"]`);
    if (!container) return;
    const mm = window.PokopiaMatchmaker;
    const prefDb = window.POKOPIA_PREFERENCES_DB || {};
    const allPkms = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
    const pkmMap = getPkmByIdMap();
    const grp = (state.matchmakerGroups || []).find(g => g.id === groupId);
    if (!mm || !grp) return;

    const curMembers = (grp.memberIds || []).map(id => pkmMap.get(id)).filter(Boolean);
    const usedElsewhere = getAllMyGroupMemberIds();
    const candidates = allPkms.filter(p => !usedElsewhere.has(p.id));
    const recs = mm.suggestRoommatesForGroup(curMembers, candidates, prefDb, {
      preferEvolution: state.mmPreferEvo,
      query: state.mmPickerQuery || '',
      limit: 12
    });

    if (recs.length === 0) {
      container.innerHTML = `<div style="font-size:0.78rem; color:var(--text-muted); padding:0.4rem;">找不到符合條件的候選室友</div>`;
      return;
    }

    container.innerHTML = recs.map(r => {
      const p = r.pokemon;
      const badge = r.sameEvo ? '🧬 同進化鏈' : (r.sameEnv ? `相容 ${r.nextPct}%` : '⚠️ 不同環境');
      return `
        <button type="button" class="mm-picker-option" data-mm-pick-group="${escapeHTML(groupId)}" data-mm-pick-pkm="${escapeHTML(p.id)}" title="點擊將 ${escapeHTML(p.name)} 加入此房屋">
          <img decoding="async" src="${p.sprite || FALLBACK_SPRITE}" alt="${escapeHTML(p.name)}">
          <div class="mm-picker-opt-info">
            <div class="mm-picker-opt-name">${escapeHTML(p.name)}</div>
            <div class="mm-picker-opt-meta">${escapeHTML(p.environment || '')} · ${badge}</div>
          </div>
        </button>
      `;
    }).join('');
  }

  // ── 室友配對 v4.101.41：地區查詢映射 & 卡片互動分類裝潢抽屜（局部更新零重算） ──
  let _mmRenderedCardsMap = new Map();

  function buildMatchmakerPkmRegionMap() {
    const assignments = getRegionAssignments();
    const regData = (window.POKOPIA_REGION_DATA && window.POKOPIA_REGION_DATA.regions) || [];
    const map = new Map();
    regData.forEach(reg => {
      const list = assignments[reg.id] || [];
      list.forEach(pid => {
        if (pid && !map.has(pid)) {
          map.set(pid, { regionId: reg.id, regionName: reg.name });
        }
      });
    });
    return map;
  }

  function matchesMatchmakerRegion(pkmId, regionFilter, pkmRegionMap) {
    if (!regionFilter || regionFilter === 'all') return true;
    const entry = pkmRegionMap.get(pkmId);
    if (regionFilter === 'unassigned') return !entry;
    return !!(entry && entry.regionId === regionFilter);
  }

  function clearSuggestedCardDrawers() {
    if (!state.mmCardDrawers) return;
    Object.keys(state.mmCardDrawers).forEach(k => {
      if (k.startsWith('sg_')) {
        delete state.mmCardDrawers[k];
        if (state.mmExpandedItems) delete state.mmExpandedItems[k];
      }
    });
  }

  function buildMatchmakerDrawerData(groupObj, prefDb, tasteSet) {
    const mm = window.PokopiaMatchmaker;
    const members = groupObj.members || [];
    const n = members.length;
    const comboItems = n > 0 ? mm.getSuggestedItemsForGroup(members, prefDb) : [];

    // 1. 環境（該屋成員的環境統計，通常為 1 項 n/n；自訂混合屋可有多項）
    const envCounts = new Map();
    members.forEach(m => {
      if (m && m.environment) {
        envCounts.set(m.environment, (envCounts.get(m.environment) || 0) + 1);
      }
    });
    const envEntries = Array.from(envCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hant'))
      .map(([key, count]) => ({ key, count, total: n }));

    // 2. 共同風格（>= 2 人共享；若組內僅 1 隻則列出該隻風格）
    const minShared = Math.min(2, n);
    const sharedThingEntries = Object.entries(groupObj.tagCounts || {})
      .filter(([, cnt]) => cnt >= minShared)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hant'))
      .map(([key, count]) => ({ key, count, total: n }));

    // 3. 組內重複口味（>= 2 人共享；若組內僅 1 隻則列出該隻口味）
    const tasteCounts = new Map();
    members.forEach(m => {
      const t = mm.getPkmTaste(m, tasteSet);
      if (t) tasteCounts.set(t, (tasteCounts.get(t) || 0) + 1);
    });
    const sharedTasteEntries = Array.from(tasteCounts.entries())
      .filter(([, cnt]) => cnt >= minShared)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hant'))
      .map(([key, count]) => ({ key, count, total: n }));

    let defaultTab = null;
    if (comboItems.length > 0) {
      defaultTab = { tabType: 'combo', tabKey: '__combo__' };
    } else if (envEntries.length > 0) {
      defaultTab = { tabType: 'env', tabKey: envEntries[0].key };
    } else if (sharedThingEntries.length > 0) {
      defaultTab = { tabType: 'thing', tabKey: sharedThingEntries[0].key };
    } else if (sharedTasteEntries.length > 0) {
      defaultTab = { tabType: 'taste', tabKey: sharedTasteEntries[0].key };
    }

    return {
      n,
      comboItems,
      envEntries,
      sharedThingEntries,
      sharedTasteEntries,
      tasteCounts,
      defaultTab
    };
  }

  function renderMatchmakerFooterInnerHTML(cardKey, groupObj, prefDb, tasteSet) {
    const members = groupObj.members || [];
    if (members.length === 0) return '';

    const data = buildMatchmakerDrawerData(groupObj, prefDb, tasteSet);
    const activeDrawer = (state.mmCardDrawers && state.mmCardDrawers[cardKey]) || null;
    const previewCnt = 6;

    // ── 收合態：精簡預覽前 6 顆一物多用高命中傢俱 + 「展開詳細裝潢 →」 ──
    if (!activeDrawer) {
      const previewItems = data.comboItems.slice(0, previewCnt);
      const previewHTML = previewItems.length > 0
        ? previewItems.map(it => `
            <span class="mm-item-chip" title="同時滿足：${escapeHTML((it.matchedTags || []).join('、'))}">
              ${it.icon ? `<img decoding="async" loading="lazy" src="${it.icon}" alt="${escapeHTML(it.name)}">` : ''}
              <span>${escapeHTML(it.name)}</span>
              <span class="mm-item-hit-badge">${it.hitCount}</span>
            </span>
          `).join('')
        : `<span class="mm-items-empty-hint">點擊右側「展開詳細裝潢」或上方任一環境／喜好標籤，檢視全部傢俱與食物清單</span>`;

      const labelText = data.comboItems.length > 0
        ? '🛋️ 推薦共用傢俱（數字＝命中喜好數）'
        : '🛋️ 房屋裝潢建議';
      const expandText = data.comboItems.length > 0
        ? `展開詳細裝潢（共 ${data.comboItems.length} 綜合＋環境／風格）→`
        : '展開詳細裝潢（環境／風格／口味）→';

      return `
        <div class="mm-items-head">
          <span class="mm-items-label">${labelText}</span>
          <button type="button" class="mm-items-expand-btn" data-mm-expand-items="${escapeHTML(cardKey)}" aria-expanded="false">${expandText}</button>
        </div>
        <div class="mm-items-pills">${previewHTML}</div>
      `;
    }

    // ── 展開態：比照「挑選建房」高質感互動分類抽屜（膠囊列 + 完整圖示物品網格） ──
    const pills = [];
    if (data.comboItems.length > 0) {
      pills.push({
        tabType: 'combo',
        tabKey: '__combo__',
        label: '⭐ 一物多用共用',
        badge: `${data.comboItems.length}`,
        isCombo: true
      });
    }
    data.envEntries.forEach(e => {
      pills.push({
        tabType: 'env',
        tabKey: e.key,
        label: e.key,
        badge: `${e.count}/${e.total}`
      });
    });
    data.sharedThingEntries.forEach(th => {
      pills.push({
        tabType: 'thing',
        tabKey: th.key,
        label: th.key,
        badge: `${th.count}/${th.total}`
      });
    });
    data.sharedTasteEntries.forEach(ta => {
      pills.push({
        tabType: 'taste',
        tabKey: ta.key,
        label: `🍽️ ${ta.key}`,
        badge: `${ta.count}/${ta.total}`
      });
    });

    // 若使用者直接點擊卡片上「單人獨有 (1/n)」的風格或口味，動態附上該上下文膠囊以利辨識與切回
    const hasMatchInPills = pills.some(p => p.tabType === activeDrawer.tabType && p.tabKey === activeDrawer.tabKey);
    if (!hasMatchInPills && activeDrawer.tabKey) {
      let soloCount = 1;
      if (activeDrawer.tabType === 'thing') {
        soloCount = (groupObj.tagCounts && groupObj.tagCounts[activeDrawer.tabKey]) || 1;
      } else if (activeDrawer.tabType === 'taste') {
        soloCount = data.tasteCounts.get(activeDrawer.tabKey) || 1;
      }
      pills.push({
        tabType: activeDrawer.tabType,
        tabKey: activeDrawer.tabKey,
        label: activeDrawer.tabType === 'taste' ? `🍽️ ${activeDrawer.tabKey}` : activeDrawer.tabKey,
        badge: `${soloCount}/${data.n}`,
        isSolo: true
      });
    }

    const pillsHTML = pills.map(p => {
      const isActive = p.tabType === activeDrawer.tabType && p.tabKey === activeDrawer.tabKey;
      const extraCls = p.isCombo ? ' is-combo' : (p.isSolo ? ' is-solo' : '');
      return `
        <button type="button" class="mm-drawer-pill${extraCls}${isActive ? ' active' : ''}" data-mm-drawer-card="${escapeHTML(cardKey)}" data-mm-drawer-tab="${escapeHTML(p.tabType)}" data-mm-drawer-key="${escapeHTML(p.tabKey)}" aria-pressed="${isActive ? 'true' : 'false'}">
          <span>${escapeHTML(p.label)}</span>
          <span class="mm-drawer-pill-ratio">${escapeHTML(p.badge)}</span>
        </button>
      `;
    }).join('');

    // 解析目前選中分類的完整清單
    let panelTitle = '';
    let itemCardsHTML = '';
    if (activeDrawer.tabType === 'combo') {
      panelTitle = `一物多用共用傢俱（共 ${data.comboItems.length} 項 · 數字＝同時命中風格數）`;
      itemCardsHTML = data.comboItems.length > 0
        ? data.comboItems.map(it => `
            <div class="mm-drawer-item-card" title="同時滿足：${escapeHTML((it.matchedTags || []).join('、'))}">
              ${it.icon ? `<img decoding="async" loading="lazy" src="${it.icon}" alt="${escapeHTML(it.name)}">` : ''}
              <span>${escapeHTML(it.name)}</span>
              <span class="mm-item-hit-badge">${it.hitCount}</span>
            </div>
          `).join('')
        : `<span class="mm-items-empty-hint">此組尚無跨風格共用傢俱，請點選上方環境或風格標籤查看完整傢俱</span>`;
    } else {
      const resolved = resolvePreferenceItemsForBuild(activeDrawer.tabKey, activeDrawer.tabType);
      panelTitle = `${resolved.title}（共 ${resolved.items.length} 項）`;
      itemCardsHTML = resolved.items.length > 0
        ? resolved.items.map(it => `
            <div class="mm-drawer-item-card" title="${escapeHTML(it.name)}">
              ${it.icon ? `<img decoding="async" loading="lazy" src="${it.icon}" alt="${escapeHTML(it.name)}">` : ''}
              <span>${escapeHTML(it.name)}</span>
            </div>
          `).join('')
        : `<span class="mm-items-empty-hint">目前無收錄對應代表物品</span>`;
    }

    return `
      <div class="mm-items-head">
        <span class="mm-items-label">🛋️ 詳細裝潢清單</span>
        <button type="button" class="mm-items-expand-btn" data-mm-expand-items="${escapeHTML(cardKey)}" aria-expanded="true">收合詳細裝潢 ↑</button>
      </div>
      <div class="mm-drawer-highlight-box">
        <div class="mm-drawer-highlight-head">
          <span class="mm-drawer-highlight-title">✨ 共同喜好亮點（重複出現）</span>
          <span class="mm-drawer-highlight-hint">點擊標籤切換完整傢俱清單 · 亦可點上方任一單人喜好</span>
        </div>
        <div class="mm-drawer-pills">${pillsHTML}</div>
      </div>
      <div class="mm-drawer-items-box" data-mm-drawer-panel="${escapeHTML(activeDrawer.tabType)}">
        <div class="mm-drawer-items-head">
          <span class="mm-drawer-items-title">🛋️ ${escapeHTML(panelTitle)}</span>
          <button type="button" class="mm-drawer-close-btn" data-mm-drawer-close="${escapeHTML(cardKey)}" title="收合詳細裝潢" aria-label="收合詳細裝潢">✕</button>
        </div>
        <div class="mm-drawer-items-grid">${itemCardsHTML}</div>
      </div>
    `;
  }

  // O(1) 局部更新單張卡片底部裝潢抽屜與卡片上標籤高亮（絕對不重跑全頁 395 隻配對）
  function updateMatchmakerCardDrawerDOM(cardKey) {
    const cached = _mmRenderedCardsMap.get(cardKey);
    if (!cached) return false;
    const prefDb = window.POKOPIA_PREFERENCES_DB || {};
    const mm = window.PokopiaMatchmaker;
    if (!mm) return false;
    const tasteSet = mm.getTasteSet(prefDb);
    const activeDrawer = (state.mmCardDrawers && state.mmCardDrawers[cardKey]) || null;

    if (state.mmExpandedItems) {
      state.mmExpandedItems[cardKey] = !!activeDrawer;
    }

    const cardEl = document.querySelector(`article.mm-group-card[data-mm-card="${cardKey}"]`);
    if (!cardEl) return false;

    const footerEl = cardEl.querySelector('.mm-items-footer');
    if (footerEl) {
      footerEl.innerHTML = renderMatchmakerFooterInnerHTML(cardKey, cached.groupObj, prefDb, tasteSet);
      footerEl.classList.toggle('is-drawer-open', !!activeDrawer);
    }

    // 同步卡片上方環境／風格／口味按鈕的啟用高亮
    if (typeof cardEl.querySelectorAll === 'function') {
      cardEl.querySelectorAll('[data-mm-pref-card]').forEach(btn => {
        const tType = btn.getAttribute('data-mm-pref-type');
        const tKey = btn.getAttribute('data-mm-pref-key');
        const isHit = !!(activeDrawer && activeDrawer.tabType === tType && activeDrawer.tabKey === tKey);
        btn.classList.toggle('is-pref-active', isHit);
      });
    }
    return true;
  }

  function toggleMatchmakerCardDrawer(cardKey, explicitTab) {
    if (!state.mmCardDrawers) state.mmCardDrawers = {};
    const cur = state.mmCardDrawers[cardKey];
    if (cur && !explicitTab) {
      delete state.mmCardDrawers[cardKey];
    } else if (explicitTab) {
      state.mmCardDrawers[cardKey] = explicitTab;
    } else {
      const cached = _mmRenderedCardsMap.get(cardKey);
      const prefDb = window.POKOPIA_PREFERENCES_DB || {};
      const mm = window.PokopiaMatchmaker;
      const tasteSet = mm ? mm.getTasteSet(prefDb) : new Set();
      const data = cached ? buildMatchmakerDrawerData(cached.groupObj, prefDb, tasteSet) : null;
      state.mmCardDrawers[cardKey] = (data && data.defaultTab) || { tabType: 'combo', tabKey: '__combo__' };
    }
    if (!updateMatchmakerCardDrawerDOM(cardKey)) {
      renderMatchmaker();
    }
  }

  function openMatchmakerCardDrawerTab(cardKey, tabType, tabKey, toggleIfSame) {
    if (!state.mmCardDrawers) state.mmCardDrawers = {};
    const cur = state.mmCardDrawers[cardKey];
    if (toggleIfSame && cur && cur.tabType === tabType && cur.tabKey === tabKey) {
      delete state.mmCardDrawers[cardKey];
    } else {
      state.mmCardDrawers[cardKey] = { tabType, tabKey };
    }
    if (!updateMatchmakerCardDrawerDOM(cardKey)) {
      renderMatchmaker();
    }
  }

  function closeMatchmakerCardDrawer(cardKey) {
    if (state.mmCardDrawers) delete state.mmCardDrawers[cardKey];
    if (!updateMatchmakerCardDrawerDOM(cardKey)) {
      renderMatchmaker();
    }
  }

  function renderMatchmakerGroupCardHTML(groupObj, isMyGroup, prefDb, tasteSet, pkmRegionMap) {
    const mm = window.PokopiaMatchmaker;
    const members = groupObj.members || [];
    const n = members.length;
    const memberIdsStr = members.map(m => m.id).join(',');
    const allBuilt = n > 0 && members.every(m => !!(state.pkmBuilt && state.pkmBuilt[m.id]));
    const cardKey = `${isMyGroup ? 'my' : 'sg'}_${groupObj.id}`;
    const activeDrawer = (state.mmCardDrawers && state.mmCardDrawers[cardKey]) || null;
    const activeRegFilter = state.mmRegionFilter || 'all';

    // 註冊至局部更新快取
    _mmRenderedCardsMap.set(cardKey, { groupObj, isMyGroup });

    // 共同專長膠囊
    const headSpecsHTML = (groupObj.sharedSpecialties || []).slice(0, 3).map(s => {
      const icon = SPECIALTY_ICONS[s.name] || '⚡';
      return `<span class="mm-head-spec-pill">${icon} ${escapeHTML(s.name)}</span>`;
    }).join('');

    // 標題左側
    const headTitleHTML = isMyGroup
      ? `<input type="text" class="mm-group-name-input" data-mm-rename="${escapeHTML(groupObj.id)}" value="${escapeHTML(groupObj.name || '我的房屋')}" aria-label="房屋名稱">`
      : `<span class="mm-group-name">推薦房屋 #${groupObj.index}</span>`;

    // 標題右側動作
    const scoreText = n >= 2 ? `相容 ${groupObj.score}/${groupObj.maxScore} · ${groupObj.pct}%` : (n === 1 ? '1 隻入住' : '尚無室友');
    const adoptName = members.length > 0 ? `${members[0].name}的家` : '我的房屋';
    const rightActionsHTML = isMyGroup
      ? `
        ${n > 0 ? `<button type="button" class="mm-head-action-btn ${allBuilt ? 'is-all-built' : ''}" data-mm-mark-built="${escapeHTML(memberIdsStr)}" title="${allBuilt ? '取消整組已打造標記' : '將這組全部標記為已打造房子'}">🏠 ${allBuilt ? '已整組打造' : '整組已打造'}</button>` : ''}
        <button type="button" class="mm-head-action-btn is-danger" data-mm-delete-group="${escapeHTML(groupObj.id)}" title="刪除此房屋並將成員釋回推薦清單">刪除</button>
      `
      : `
        <button type="button" class="mm-head-action-btn ${allBuilt ? 'is-all-built' : ''}" data-mm-mark-built="${escapeHTML(memberIdsStr)}" title="${allBuilt ? '取消整組已打造標記' : '將這組全部標記為已打造房子'}">🏠 ${allBuilt ? '已打造' : '整組已打造'}</button>
        <button type="button" class="mm-head-action-btn" data-mm-adopt="${escapeHTML(memberIdsStr)}" data-mm-adopt-name="${escapeHTML(adoptName)}" title="收編至上方「我的房屋」方便微調與雲端同步">＋ 收編</button>
      `;

    // 環境膠囊（非混合環境時可點擊直接展開該環境全部傢俱）
    const envActive = !!(activeDrawer && activeDrawer.tabType === 'env' && activeDrawer.tabKey === groupObj.environment);
    const headEnvHTML = (!groupObj.hasEnvConflict && groupObj.environment && groupObj.environment !== '無指定')
      ? `<button type="button" class="mm-env-pill mm-clickable-pref${envActive ? ' is-pref-active' : ''}" data-mm-pref-card="${escapeHTML(cardKey)}" data-mm-pref-type="env" data-mm-pref-key="${escapeHTML(groupObj.environment)}" title="點擊展開「${escapeHTML(groupObj.environment)}」全部環境營造傢俱">${escapeHTML(groupObj.environment)}</button>`
      : `<span class="mm-env-pill ${groupObj.hasEnvConflict ? 'is-conflict' : ''}">${escapeHTML(groupObj.environment || '—')}</span>`;

    // 組內室友卡片
    const memberCellsHTML = members.map(pkm => {
      const isUnlocked = !!(state.pkmChecked && state.pkmChecked[pkm.id]);
      const isBuilt = !!(state.pkmBuilt && state.pkmBuilt[pkm.id]);
      const curReg = pkmRegionMap ? pkmRegionMap.get(pkm.id) : getPokemonCurrentRegion(pkm.id);
      const regText = curReg ? `📍 ${curReg.regionName}` : '';
      const isRegMatch = activeRegFilter !== 'all' && matchesMatchmakerRegion(pkm.id, activeRegFilter, pkmRegionMap || buildMatchmakerPkmRegionMap());
      const taste = mm.getPkmTaste(pkm, tasteSet);
      const things = mm.getPkmThings(pkm, tasteSet);
      const specs = pkm.specialties || pkm.abilities || [];

      const favsHTML = things.map(t => {
        const cnt = (groupObj.tagCounts && groupObj.tagCounts[t]) || 1;
        const cls = (n >= 2 && cnt === n) ? 'is-all' : (cnt >= 2 ? 'is-shared' : '');
        const prefix = (n >= 2 && cnt === n) ? '✦ ' : (cnt >= 2 ? '★ ' : '');
        const isPrefActive = !!(activeDrawer && activeDrawer.tabType === 'thing' && activeDrawer.tabKey === t);
        return `<button type="button" class="mm-fav-tag ${cls}${isPrefActive ? ' is-pref-active' : ''}" data-mm-pref-card="${escapeHTML(cardKey)}" data-mm-pref-type="thing" data-mm-pref-key="${escapeHTML(t)}" title="點擊查看「${escapeHTML(t)}」全部對應傢俱">${prefix}${escapeHTML(t)}</button>`;
      }).join('');

      const specsHTML = specs.map(s => {
        const icon = SPECIALTY_ICONS[s] || '⚡';
        return `<span class="mm-spec-chip">${icon} ${escapeHTML(s)}</span>`;
      }).join('');

      const memEnvActive = !!(activeDrawer && activeDrawer.tabType === 'env' && activeDrawer.tabKey === pkm.environment);
      const memTasteActive = !!(activeDrawer && activeDrawer.tabType === 'taste' && activeDrawer.tabKey === taste);

      return `
        <div class="mm-member-cell">
          <div class="mm-member-top">
            <button type="button" class="mm-member-trigger" data-pkm-id="${escapeHTML(pkm.id)}" title="點擊查看 ${escapeHTML(pkm.name)} 完整詳情（含日／英文名與棲息地）">
              <div class="mm-member-avatar-box">
                <img decoding="async" loading="lazy" src="${pkm.sprite || FALLBACK_SPRITE}" alt="${escapeHTML(pkm.name)}">
              </div>
              <div class="mm-member-id-col">
                <div class="mm-member-num">${escapeHTML(pkm.number || '')}</div>
                <div class="mm-member-name">${escapeHTML(pkm.name)}</div>
              </div>
            </button>
            <div class="mm-member-status-icons">
              ${isUnlocked ? '<span class="mm-status-dot is-unlocked" title="已解鎖">✓</span>' : ''}
              ${isBuilt ? '<span class="mm-status-dot is-built" title="已打造房子">🏠</span>' : ''}
              ${isMyGroup ? `<button type="button" class="mm-member-remove-btn" data-mm-group-id="${escapeHTML(groupObj.id)}" data-mm-remove-member="${escapeHTML(pkm.id)}" title="移出此房屋">✕</button>` : ''}
            </div>
          </div>
          <div class="mm-member-meta-line">
            ${pkm.environment ? `<button type="button" class="mm-meta-pref-btn${memEnvActive ? ' is-pref-active' : ''}" data-mm-pref-card="${escapeHTML(cardKey)}" data-mm-pref-type="env" data-mm-pref-key="${escapeHTML(pkm.environment)}" title="點擊查看「${escapeHTML(pkm.environment)}」全部環境傢俱">${escapeHTML(pkm.environment)}</button>` : '<span>—</span>'}
            ${taste ? `<button type="button" class="mm-meta-pref-btn${memTasteActive ? ' is-pref-active' : ''}" data-mm-pref-card="${escapeHTML(cardKey)}" data-mm-pref-type="taste" data-mm-pref-key="${escapeHTML(taste)}" title="點擊查看「${escapeHTML(taste)}」全部對應食物">🍽️ ${escapeHTML(taste)}</button>` : ''}
            ${regText ? `<span class="mm-member-reg-chip${isRegMatch ? ' is-match' : ''}">${escapeHTML(regText)}</span>` : (activeRegFilter === 'unassigned' ? '<span class="mm-member-reg-chip is-match">📍 未安置</span>' : '')}
          </div>
          <div class="mm-member-specs">${specsHTML}</div>
          <div class="mm-fav-heading">喜歡的東西</div>
          <div class="mm-fav-pills">${favsHTML || '<span class="mm-fav-tag">無指定</span>'}</div>
        </div>
      `;
    }).join('');

    // 我的房屋未滿 4 隻時顯示補位按鈕格
    const emptySlotHTML = (isMyGroup && n < 4)
      ? `
        <div class="mm-empty-slot-cell">
          <button type="button" class="mm-add-roommate-btn" data-mm-open-picker="${escapeHTML(groupObj.id)}">
            ${state.mmActivePickerGroupId === groupObj.id ? '▴ 收合推薦室友' : `＋ 推薦室友（尚餘 ${4 - n} 位）`}
          </button>
        </div>
      `
      : '';

    // 補位室友抽屜（展開時渲染）
    let pickerDrawerHTML = '';
    if (isMyGroup && n < 4 && state.mmActivePickerGroupId === groupObj.id) {
      const allPkms = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
      const usedElsewhere = getAllMyGroupMemberIds();
      const candidates = allPkms.filter(p => !usedElsewhere.has(p.id));
      const recs = mm.suggestRoommatesForGroup(members, candidates, prefDb, {
        preferEvolution: state.mmPreferEvo,
        query: state.mmPickerQuery || '',
        limit: 12
      });
      const optsHTML = recs.length > 0
        ? recs.map(r => {
            const p = r.pokemon;
            const badge = r.sameEvo ? '🧬 同進化鏈' : (r.sameEnv ? `相容 ${r.nextPct}%` : '⚠️ 不同環境');
            return `
              <button type="button" class="mm-picker-option" data-mm-pick-group="${escapeHTML(groupObj.id)}" data-mm-pick-pkm="${escapeHTML(p.id)}" title="點擊加入 ${escapeHTML(p.name)}">
                <img decoding="async" src="${p.sprite || FALLBACK_SPRITE}" alt="${escapeHTML(p.name)}">
                <div class="mm-picker-opt-info">
                  <div class="mm-picker-opt-name">${escapeHTML(p.name)}</div>
                  <div class="mm-picker-opt-meta">${escapeHTML(p.environment || '')} · ${badge}</div>
                </div>
              </button>
            `;
          }).join('')
        : `<div style="font-size:0.78rem; color:var(--text-muted); padding:0.4rem;">找不到符合條件的候選室友</div>`;

      pickerDrawerHTML = `
        <div class="mm-picker-drawer">
          <div class="mm-picker-head">
            <strong style="font-size:0.8rem;">🤝 依相容度推薦補位室友（優先同環境${state.mmPreferEvo ? '＋同進化鏈' : ''}）</strong>
            <input type="text" class="mm-picker-search" data-mm-picker-search="${escapeHTML(groupObj.id)}" value="${escapeHTML(state.mmPickerQuery || '')}" placeholder="搜尋寶可夢中／英／日名稱...">
          </div>
          <div class="mm-picker-grid" data-mm-picker-grid="${escapeHTML(groupObj.id)}">${optsHTML}</div>
        </div>
      `;
    }

    // 底部推薦傢俱條 / 展開互動分類抽屜
    const footerInner = n > 0 ? renderMatchmakerFooterInnerHTML(cardKey, groupObj, prefDb, tasteSet) : '';
    const itemsFooterHTML = footerInner
      ? `<div class="mm-items-footer${activeDrawer ? ' is-drawer-open' : ''}">${footerInner}</div>`
      : '';

    return `
      <article class="mm-group-card" data-env="${escapeHTML(groupObj.envKey || 'neutral')}" data-mm-card="${escapeHTML(cardKey)}">
        <div class="mm-group-head">
          <div class="mm-group-head-left">
            ${headTitleHTML}
            ${headSpecsHTML}
          </div>
          <div class="mm-group-head-right">
            ${headEnvHTML}
            <span class="mm-score-pill">${scoreText}</span>
            ${rightActionsHTML}
          </div>
        </div>
        <div class="mm-members-grid">
          ${memberCellsHTML}
          ${emptySlotHTML}
        </div>
        ${pickerDrawerHTML}
        ${itemsFooterHTML}
      </article>
    `;
  }

  function renderMatchmaker() {
    const mm = window.PokopiaMatchmaker;
    const allPkms = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
    const prefDb = window.POKOPIA_PREFERENCES_DB || {};
    if (!mm || allPkms.length === 0) return false;

    const tasteSet = mm.getTasteSet(prefDb);
    const pkmMap = getPkmByIdMap();
    const pkmRegionMap = buildMatchmakerPkmRegionMap();
    const regData = (window.POKOPIA_REGION_DATA && window.POKOPIA_REGION_DATA.regions) || [];

    // 重置本輪已渲染卡片快取（供單卡 O(1) 局部展開抽屜使用）
    _mmRenderedCardsMap = new Map();

    // 動態填充地區下拉選單（附各區即時人數）
    if (DOM.mmRegionFilter) {
      const regCounts = {};
      regData.forEach(r => { regCounts[r.id] = 0; });
      let unassignedCnt = 0;
      allPkms.forEach(p => {
        const hit = pkmRegionMap.get(p.id);
        if (hit && regCounts[hit.regionId] !== undefined) regCounts[hit.regionId]++;
        else unassignedCnt++;
      });
      const regOptionsHTML = `<option value="all">📍 全部地區 (${allPkms.length})</option>` +
        regData.map(r => `<option value="${escapeHTML(r.id)}">📍 ${escapeHTML(r.name)} (${regCounts[r.id] || 0})</option>`).join('') +
        `<option value="unassigned">📍 未安置 (${unassignedCnt})</option>`;
      DOM.mmRegionFilter.innerHTML = regOptionsHTML;
      DOM.mmRegionFilter.value = state.mmRegionFilter || 'all';
    }

    // 條件顯示「📍 同區重配 ⇄ 🌐 跨區找組」雙模式切換器（選全部地區時隱藏）
    const regionFilter = state.mmRegionFilter || 'all';
    const regionMode = state.mmRegionMode === 'cross' ? 'cross' : 'local';
    if (DOM.mmRegionModeSeg) {
      DOM.mmRegionModeSeg.classList.toggle('hidden', regionFilter === 'all');
      if (typeof DOM.mmRegionModeSeg.querySelectorAll === 'function') {
        DOM.mmRegionModeSeg.querySelectorAll('.mm-region-mode-btn').forEach(btn => {
          const isAct = btn.getAttribute('data-mm-region-mode') === regionMode;
          btn.classList.toggle('active', isAct);
          btn.setAttribute('aria-checked', isAct ? 'true' : 'false');
        });
      }
    }

    // 動態填充專長下拉（首次填充一次）
    if (DOM.mmSpecFilter && DOM.mmSpecFilter.options && DOM.mmSpecFilter.options.length <= 1) {
      const specSet = new Set();
      allPkms.forEach(p => (p.specialties || p.abilities || []).forEach(s => { if (s) specSet.add(s); }));
      const specs = Array.from(specSet).sort((a, b) => a.localeCompare(b, 'zh-Hant'));
      DOM.mmSpecFilter.innerHTML = `<option value="all">全部專長 (${specs.length})</option>` +
        specs.map(s => `<option value="${escapeHTML(s)}">${SPECIALTY_ICONS[s] || '⚡'} ${escapeHTML(s)}</option>`).join('');
      DOM.mmSpecFilter.value = state.mmSpecFilter || 'all';
    }

    // 同步控制狀態
    if (DOM.chkMmPreferEvo) DOM.chkMmPreferEvo.checked = !!state.mmPreferEvo;
    if (DOM.mmEnvFilter) DOM.mmEnvFilter.value = state.mmEnvFilter || 'all';
    if (DOM.mmSpecFilter) DOM.mmSpecFilter.value = state.mmSpecFilter || 'all';
    if (DOM.mmScopeSeg && typeof DOM.mmScopeSeg.querySelectorAll === 'function') {
      DOM.mmScopeSeg.querySelectorAll('.mm-scope-btn').forEach(btn => {
        const active = btn.getAttribute('data-mm-scope') === (state.mmScope || 'all');
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    // 1. 渲染「我的房屋 (My Groups)」
    const myGroups = Array.isArray(state.matchmakerGroups) ? state.matchmakerGroups : [];
    const excludedIds = getAllMyGroupMemberIds();
    if (DOM.mmMyGroupsBadge) DOM.mmMyGroupsBadge.textContent = `${myGroups.length} 棟`;
    if (DOM.mmMyGroupsBody) DOM.mmMyGroupsBody.classList.toggle('hidden', !!state.mmMyGroupsCollapsed);
    if (DOM.btnMmToggleMyGroups) {
      DOM.btnMmToggleMyGroups.textContent = state.mmMyGroupsCollapsed ? '▸' : '▾';
      DOM.btnMmToggleMyGroups.setAttribute('aria-expanded', state.mmMyGroupsCollapsed ? 'false' : 'true');
    }

    if (DOM.mmMyGroupsList && !state.mmMyGroupsCollapsed) {
      if (myGroups.length === 0) {
        DOM.mmMyGroupsList.innerHTML = `<div class="mm-empty-my-groups">尚未建立自訂房屋。點上方「＋ 新增房屋」自行挑選，或按下方任一推薦組的「＋ 收編」即可快速加入並同步至雲端！</div>`;
      } else {
        DOM.mmMyGroupsList.innerHTML = myGroups.map(g => {
          const members = (g.memberIds || []).map(id => pkmMap.get(id)).filter(Boolean);
          const stats = mm.scoreGroup(members, tasteSet);
          return renderMatchmakerGroupCardHTML({ id: g.id, name: g.name, members, ...stats }, true, prefDb, tasteSet, pkmRegionMap);
        }).join('');
      }
    }

    // 2. 依進度範圍與地區模式篩選候選池並產生系統推薦分組
    const scope = state.mmScope || 'all';
    const pool = allPkms.filter(p => {
      if (excludedIds.has(p.id)) return false;
      if (scope === 'unbuilt' && state.pkmBuilt && state.pkmBuilt[p.id]) return false;
      if (scope === 'unlocked' && !(state.pkmChecked && state.pkmChecked[p.id])) return false;
      // 同區重配模式：僅以該地區現有居民重新配對，確保 100% 成員皆屬該區
      if (regionFilter !== 'all' && regionMode === 'local') {
        if (!matchesMatchmakerRegion(p.id, regionFilter, pkmRegionMap)) return false;
      }
      return true;
    });

    const allSuggested = mm.generateSuggestedGroups(pool, prefDb, {
      preferEvolution: state.mmPreferEvo,
      excludedIds
    });

    // 套用跨區找組、環境、專長與中／英／日／傢俱關鍵字篩選
    const query = (state.searchQuery || '').trim().toLowerCase();
    const envFilter = state.mmEnvFilter || 'all';
    const specFilter = state.mmSpecFilter || 'all';

    const filteredSuggested = allSuggested.filter(g => {
      if (regionFilter !== 'all' && regionMode === 'cross') {
        const hasRegionMember = g.members.some(m => matchesMatchmakerRegion(m.id, regionFilter, pkmRegionMap));
        if (!hasRegionMember) return false;
      }
      if (envFilter !== 'all' && g.environment !== envFilter) return false;
      if (specFilter !== 'all') {
        const hasSpec = g.members.some(m => (m.specialties || m.abilities || []).includes(specFilter));
        if (!hasSpec) return false;
      }
      if (query) {
        const memberHay = g.members.map(m =>
          `${m.number || ''} ${m.name || ''} ${m.name_jp || ''} ${m.name_en || ''} ${(m.favorites || []).join(' ')} ${(m.specialties || []).join(' ')}`
        ).join(' ').toLowerCase();
        if (memberHay.includes(query)) return true;
        const topItems = mm.getSuggestedItemsForGroup(g.members, prefDb, 15);
        const itemHay = topItems.map(i => i.name).join(' ').toLowerCase();
        if (!itemHay.includes(query)) return false;
      }
      return true;
    });

    const avgPct = filteredSuggested.length > 0
      ? Math.round(filteredSuggested.reduce((acc, g) => acc + g.pct, 0) / filteredSuggested.length)
      : 0;
    if (DOM.mmSuggestedBadge) DOM.mmSuggestedBadge.textContent = `${filteredSuggested.length} 組`;
    if (DOM.mmSuggestedMeta) {
      const totalInGroups = filteredSuggested.reduce((acc, g) => acc + g.members.length, 0);
      if (filteredSuggested.length > 0) {
        let regPrefix = '';
        if (regionFilter !== 'all') {
          const regObj = regData.find(r => r.id === regionFilter);
          const regName = regionFilter === 'unassigned' ? '未安置' : (regObj ? regObj.name : regionFilter);
          regPrefix = regionMode === 'local'
            ? `📍 ${regName}同區重配 · `
            : `🌐 含${regName}居民（跨區最佳組） · `;
        }
        DOM.mmSuggestedMeta.textContent = `${regPrefix}共配對 ${totalInGroups} 隻 · 平均相容度 ${avgPct}%`;
      } else {
        DOM.mmSuggestedMeta.textContent = '目前篩選條件無符合的推薦分組';
      }
    }
    if (DOM.mmSuggestedBody) DOM.mmSuggestedBody.classList.toggle('hidden', !!state.mmSuggestedCollapsed);
    if (DOM.btnMmToggleSuggested) {
      DOM.btnMmToggleSuggested.textContent = state.mmSuggestedCollapsed ? '▸' : '▾';
      DOM.btnMmToggleSuggested.setAttribute('aria-expanded', state.mmSuggestedCollapsed ? 'false' : 'true');
    }

    if (DOM.mmSuggestedList && !state.mmSuggestedCollapsed) {
      const limit = state.mmVisibleLimit || 24;
      const visible = filteredSuggested.slice(0, limit);
      DOM.mmSuggestedList.innerHTML = visible.map(g =>
        renderMatchmakerGroupCardHTML(g, false, prefDb, tasteSet, pkmRegionMap)
      ).join('');

      const remaining = Math.max(0, filteredSuggested.length - visible.length);
      if (DOM.mmLoadMoreWrap && DOM.btnMmLoadMore) {
        if (remaining > 0) {
          DOM.mmLoadMoreWrap.classList.remove('hidden');
          DOM.btnMmLoadMore.textContent = `展開更多推薦分組（尚餘 ${remaining} 組）`;
        } else {
          DOM.mmLoadMoreWrap.classList.add('hidden');
        }
      }
    }

    return filteredSuggested.length > 0 || myGroups.length > 0;
  }

  window.PokopiaMatchmakerUI = {
    render: renderMatchmaker,
    addMyGroup: addMyMatchmakerGroup,
    adoptGroup: adoptSuggestedMatchmakerGroup,
    addMember: addMemberToMyMatchmakerGroup,
    removeMember: removeMemberFromMyMatchmakerGroup,
    deleteGroup: deleteMyMatchmakerGroup,
    markGroupBuilt: markMatchmakerGroupBuilt,
    setRegionFilter: (regionId, mode) => {
      state.mmRegionFilter = regionId || 'all';
      if (mode === 'local' || mode === 'cross') state.mmRegionMode = mode;
      state.mmVisibleLimit = 24;
      clearSuggestedCardDrawers();
      return renderMatchmaker();
    },
    toggleCardDrawer: toggleMatchmakerCardDrawer,
    openCardDrawerTab: openMatchmakerCardDrawerTab,
    closeCardDrawer: closeMatchmakerCardDrawer,
    getState: () => ({
      matchmakerGroups: state.matchmakerGroups || [],
      mmPreferEvo: !!state.mmPreferEvo,
      mmScope: state.mmScope,
      mmRegionFilter: state.mmRegionFilter || 'all',
      mmRegionMode: state.mmRegionMode || 'local',
      mmCardDrawers: { ...(state.mmCardDrawers || {}) }
    })
  };

  // Render All depending on active tab
  function renderAll() {
    let hasResults = true;
    if (state.currentTab === 'storage') {
      hasResults = renderStorage();
    } else if (state.currentTab === 'habitat') {
      hasResults = renderHabitat();
    } else if (state.currentTab === 'habitatCatalog') {
      hasResults = renderHabitatCatalog();
    } else if (state.currentTab === 'matchmaker') {
      hasResults = renderMatchmaker();
    } else if (state.currentTab === 'litter') {
      hasResults = renderLitter();
    } else if (state.currentTab === 'humanRecords') {
      hasResults = renderHumanRecords();
    } else if (state.currentTab === 'recipe') {
      if (window.RecipeModule) {
        window.RecipeModule.setKeyword(state.searchQuery);
        hasResults = true;
      }
    } else if (state.currentTab === 'autofarm') {
      hasResults = renderAutoFarm();
    } else if (state.currentTab === 'preferences') {
      renderPrefDrawerContent();
      hasResults = true;
    }

    if (!hasResults) {
      DOM.emptyResult.classList.remove('hidden');
    } else {
      DOM.emptyResult.classList.add('hidden');
    }
  }

  // ==========================================================================
  // 終局自動化農場規劃 (End-Game Auto Farm Controller & Renderer)
  // ==========================================================================
  function isAutoFarmAuthorized(user) {
    // 飛航離線模式：永久最高權限解鎖，確保 3.7GB 攻略影片、農場、收納與 3D 建造台 100% 暢通
    if (typeof window !== 'undefined' && window.POKOPIA_OFFLINE) {
      try { localStorage.setItem(STORAGE_KEY_AUTOFARM_AUTHED, '1'); } catch (e) {}
      return true;
    }

    if (!user) {
      const fb = window.PokopiaFirebase;
      if (fb && typeof fb.getCurrentUser === 'function') {
        user = fb.getCurrentUser();
      }
    }
    if (user && user.email) {
      const isAuth = user.email.trim().toLowerCase() === AUTOFARM_ALLOWED_EMAIL.toLowerCase();
      try {
        if (isAuth) {
          localStorage.setItem(STORAGE_KEY_AUTOFARM_AUTHED, '1');
        } else {
          localStorage.removeItem(STORAGE_KEY_AUTOFARM_AUTHED);
        }
      } catch (e) {}
      return isAuth;
    }
    // 若尚未取得 Firebase User（例如按 F5 重新整理剛載入瞬間），讀取本地授權信任快照
    try {
      if (localStorage.getItem(STORAGE_KEY_AUTOFARM_AUTHED) === '1') {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function updateAutoFarmAuthUI(user) {
    if (typeof window !== 'undefined' && window.POKOPIA_OFFLINE) {
      user = { email: AUTOFARM_ALLOWED_EMAIL, displayName: 'Cliff (離線飛航模式)' };
    }

    let isAuth = false;
    if (user && user.email) {
      isAuth = user.email.trim().toLowerCase() === AUTOFARM_ALLOWED_EMAIL.toLowerCase();
      try {
        if (isAuth) {
          localStorage.setItem(STORAGE_KEY_AUTOFARM_AUTHED, '1');
        } else {
          localStorage.removeItem(STORAGE_KEY_AUTOFARM_AUTHED);
        }
      } catch (e) {}
    } else if (user === null) {
      // 明確登出狀態，立即清除授權快取
      try { localStorage.removeItem(STORAGE_KEY_AUTOFARM_AUTHED); } catch (e) {}
      isAuth = false;
    } else {
      isAuth = isAutoFarmAuthorized(user);
    }

    if (DOM.btnAutoFarmNav) {
      if (isAuth) {
        DOM.btnAutoFarmNav.classList.remove('hidden');
      } else {
        DOM.btnAutoFarmNav.classList.add('hidden');
      }
    }
    if (DOM.tabAutoFarm) {
      if (isAuth) {
        DOM.tabAutoFarm.classList.remove('hidden');
      } else {
        DOM.tabAutoFarm.classList.add('hidden');
      }
    }
    if (DOM.btnCustomStorageNav) {
      if (isAuth) {
        DOM.btnCustomStorageNav.classList.remove('hidden');
      } else {
        DOM.btnCustomStorageNav.classList.add('hidden');
      }
    }
    if (DOM.tabCustomStorage) {
      if (isAuth) {
        DOM.tabCustomStorage.classList.remove('hidden');
      } else {
        DOM.tabCustomStorage.classList.add('hidden');
      }
    }
    if (DOM.tabVideo) {
      if (isAuth) {
        DOM.tabVideo.classList.remove('hidden');
      } else {
        DOM.tabVideo.classList.add('hidden');
      }
    }
    if (DOM.btnVideoNav) {
      if (isAuth) {
        DOM.btnVideoNav.classList.remove('hidden');
      } else {
        DOM.btnVideoNav.classList.add('hidden');
      }
    }
    if (DOM.tabBuzz3d) {
      if (isAuth) {
        DOM.tabBuzz3d.classList.remove('hidden');
      } else {
        DOM.tabBuzz3d.classList.add('hidden');
      }
    }
    if (DOM.btnBuzz3dNav) {
      if (isAuth) {
        DOM.btnBuzz3dNav.classList.remove('hidden');
      } else {
        DOM.btnBuzz3dNav.classList.add('hidden');
      }
    }

    // 若未授權但當前在 autofarm, customStorage, video 或 buzz3d 分頁，立即跳轉回首頁
    if (!isAuth && (state.currentTab === 'autofarm' || state.currentTab === 'customStorage' || state.currentTab === 'video' || state.currentTab === 'buzz3d')) {
      switchTab('habitat', true);
      pushNavHistory({ tab: 'habitat', view: state.currentView || 'table' });
    }
  }

  function renderAutoFarm() {
    if (!DOM.autoFarmModulesContainer) return true;

    const modules = window.AUTOFARM_MODULES || [];
    if (!modules.length) {
      DOM.autoFarmModulesContainer.innerHTML = '<div class="autofarm-empty">尚無農場資料</div>';
      return true;
    }

    let html = '';
    modules.forEach(m => {
      // 寶可夢徽章清單
      let pkmHtml = '';
      if (m.assignedPokemon && m.assignedPokemon.length > 0) {
        pkmHtml = m.assignedPokemon.map(p => `
          <div class="autofarm-pkm-badge" data-pkm-id="${p.id}" title="點擊查看 No.${p.dexNo} ${escapeHTML(p.name)} 圖鑑百科">
            <div class="autofarm-pkm-avatar-wrap">
              <img decoding="async" src="${p.sprite}" alt="${escapeHTML(p.name)}" class="autofarm-pkm-sprite" loading="lazy" onerror="this.src='${FALLBACK_SPRITE}'">
            </div>
            <div class="autofarm-pkm-info">
              <div class="autofarm-pkm-top">
                <span class="autofarm-pkm-no">No.${p.dexNo}</span>
                <strong class="autofarm-pkm-name">${escapeHTML(p.name)}</strong>
              </div>
              <div class="autofarm-pkm-spec">特長：${escapeHTML(p.specialty)}</div>
              <div class="autofarm-pkm-role">${escapeHTML(p.role)}</div>
              <div class="autofarm-pkm-comfort">滿舒適度需求：<span class="comfort-highlight">${escapeHTML(p.comfortRequired)}</span></div>
            </div>
          </div>
        `).join('');
      } else {
        pkmHtml = '<div class="autofarm-no-pkm">💧 純水流重力自動化運作，無需配置寶可夢（極致節省全島 22 隻珍貴額度）</div>';
      }

      // 必備道具清單（帶本地圖片）
      let itemsHtml = '';
      if (m.requiredItems && m.requiredItems.length > 0) {
        itemsHtml = m.requiredItems.map(item => `
          <div class="autofarm-item-chip" title="${escapeHTML(item.name)}: ${escapeHTML(item.purpose)}">
            <img decoding="async" src="${item.sprite}" alt="${escapeHTML(item.name)}" class="autofarm-item-img" loading="lazy">
            <div class="autofarm-item-meta">
              <span class="autofarm-item-name">${escapeHTML(item.name)}</span>
              <span class="autofarm-item-qty">${escapeHTML(item.qty)}</span>
            </div>
          </div>
        `).join('');
      }

      // 步驟
      let stepsHtml = '';
      if (m.buildSteps && m.buildSteps.length > 0) {
        stepsHtml = m.buildSteps.map((step, idx) => `
          <li class="autofarm-step-item">
            <span class="autofarm-step-idx">${idx + 1}</span>
            <span class="autofarm-step-text">${escapeHTML(step)}</span>
          </li>
        `).join('');
      }

      // 避坑指引 (Pro Tips)
      let tipsHtml = '';
      if (m.proTips && m.proTips.length > 0) {
        tipsHtml = m.proTips.map(tip => `
          <div class="autofarm-tip-row">
            <span class="autofarm-tip-icon">⚠️</span>
            <span class="autofarm-tip-desc">${escapeHTML(tip)}</span>
          </div>
        `).join('');
      }



      html += `
        <article class="autofarm-card" id="farm-${m.id}">
          <header class="autofarm-card-header">
            <div class="autofarm-card-header-top">
              <span class="autofarm-part-badge">PART ${String(m.partNumber).padStart(2, '0')}</span>
              <span class="autofarm-category-badge">${escapeHTML(m.category)}</span>
            </div>
            <h3 class="autofarm-card-title">${escapeHTML(m.title)}</h3>
            <p class="autofarm-card-tagline">${escapeHTML(m.tagline)}</p>
          </header>

          <div class="autofarm-card-body">
            <!-- 作業寶可夢 -->
            <div class="autofarm-sub-block">
              <h4 class="autofarm-sub-title">🐾 作業寶可夢配置 (${m.assignedPokemon ? m.assignedPokemon.length : 0} 隻)</h4>
              <div class="autofarm-pkm-grid">
                ${pkmHtml}
              </div>
            </div>

            <!-- 核心產物收穫 -->
            <div class="autofarm-sub-block">
              <h4 class="autofarm-sub-title">✨ 核心產物收穫</h4>
              <div class="autofarm-items-row">
                ${itemsHtml}
              </div>
            </div>

            <!-- 建造與流向步驟 -->
            <div class="autofarm-sub-block">
              <h4 class="autofarm-sub-title">📐 模組搭建指引</h4>
              <ol class="autofarm-steps-list">
                ${stepsHtml}
              </ol>
            </div>

            <!-- 避坑與調校注意事項 -->
            ${tipsHtml ? `
              <div class="autofarm-tips-box">
                <div class="autofarm-tips-title">💡 建造要點與避坑提醒</div>
                ${tipsHtml}
              </div>
            ` : ''}
          </div>
        </article>
      `;
    });

    DOM.autoFarmModulesContainer.innerHTML = html;

    // 綁定寶可夢卡片點擊查看百科詳情事件
    const pkmBadges = DOM.autoFarmModulesContainer.querySelectorAll('.autofarm-pkm-badge[data-pkm-id]');
    pkmBadges.forEach(badge => {
      badge.addEventListener('click', () => {
        const pkmId = badge.getAttribute('data-pkm-id');
        if (pkmId && typeof openPkmDetailModal === 'function') {
          openPkmDetailModal(pkmId);
        }
      });
    });

    return true;
  }

  function toggleAutoFarmCheck(chkId, checked) {
    if (!state.autoFarmChecked) state.autoFarmChecked = {};
    if (checked) {
      state.autoFarmChecked[chkId] = true;
    } else {
      delete state.autoFarmChecked[chkId];
    }
    saveProgress(STORAGE_KEY_AUTOFARM, state.autoFarmChecked);

    // 觸發雲端儲存
    const fb = window.PokopiaFirebase;
    if (fb && typeof fb.getCurrentUser === 'function') {
      const user = fb.getCurrentUser();
      if (user && isAutoFarmAuthorized(user)) {
        fb.saveCloudProgress(user.uid, { autoFarmChecked: state.autoFarmChecked });
      }
    }

    // 更新 label 的 class
    const label = DOM.autoFarmModulesContainer.querySelector(`.autofarm-chk-label[data-chk-id="${chkId}"]`);
    if (label) {
      if (checked) {
        label.classList.add('is-checked');
      } else {
        label.classList.remove('is-checked');
      }
    }

    // 重新計算進度條
    const modules = window.AUTOFARM_MODULES || [];
    let totalItems = 0;
    let checkedItems = 0;
    modules.forEach(m => {
      (m.checklist || []).forEach(item => {
        totalItems++;
        if (state.autoFarmChecked && state.autoFarmChecked[item.id]) {
          checkedItems++;
        }
      });
    });
    const percent = totalItems > 0 ? Math.round((checkedItems / totalItems) * 100) : 0;
    if (DOM.autoFarmProgressBar) {
      DOM.autoFarmProgressBar.style.width = percent + '%';
    }
    if (DOM.autoFarmProgressText) {
      DOM.autoFarmProgressText.textContent = `${checkedItems} / ${totalItems} (${percent}%)`;
    }
  }

  // ==========================================================================
  // 自訂收納盒物品管理與反查系統 (Custom Storage Boxes & Reverse Search)
  // ==========================================================================

  let isCustomStorageEventsBound = false;
  let activeDropTargetBoxId = null;

  // 儲存收納盒設定 (本地與雲端)
  function saveCustomBoxes() {
    saveProgress(STORAGE_KEY_CUSTOM_STORAGE, state.customBoxes);
    const fb = window.PokopiaFirebase;
    if (fb && typeof fb.getCurrentUser === 'function') {
      const user = fb.getCurrentUser();
      if (user && isAutoFarmAuthorized(user)) {
        fb.saveCloudProgress(user.uid, { customBoxes: state.customBoxes });
      }
    }
  }

  // 取得物品圖示 (支援 preferences_db.js 1800+ 物品圖示庫與容錯)
  function getItemIcon(itemName) {
    if (!itemName) return FALLBACK_SPRITE;
    const db = (typeof window !== 'undefined' && window.POKOPIA_PREFERENCES_DB) || (typeof POKOPIA_PREFERENCES_DB !== 'undefined' ? POKOPIA_PREFERENCES_DB : null);
    if (db && db.itemIcons) {
      if (db.itemIcons[itemName]) return db.itemIcons[itemName];
      const keys = Object.keys(db.itemIcons);
      const matched = keys.find(k => k === itemName || k.includes(itemName) || itemName.includes(k));
      if (matched) return db.itemIcons[matched];
    }
    return "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 24 24' fill='%2364748b'><rect width='20' height='20' x='2' y='2' rx='4' fill-opacity='0.15' stroke='%2364748b' stroke-width='2'/><text x='12' y='16' font-size='12' text-anchor='middle' fill='%2364748b'>📦</text></svg>";
  }

  // 素材庫物品官方全局順序索引映射 (快取 1238 種官方物品順序)
  let _trayItemOrderMap = null;
  function getTrayItemOrderMap() {
    if (_trayItemOrderMap && _trayItemOrderMap.size > 0) return _trayItemOrderMap;
    _trayItemOrderMap = new Map();
    const db = (typeof window !== 'undefined' && window.POKOPIA_PREFERENCES_DB) || (typeof POKOPIA_PREFERENCES_DB !== 'undefined' ? POKOPIA_PREFERENCES_DB : null);
    const itemsDb = (db && db.items) ? db.items : {};
    let idx = 0;
    Object.keys(itemsDb).forEach(cat => {
      (itemsDb[cat] || []).forEach(item => {
        if (item && item.name && !_trayItemOrderMap.has(item.name)) {
          _trayItemOrderMap.set(item.name, idx++);
        }
      });
    });
    return _trayItemOrderMap;
  }

  // 將收納盒物品陣列依據素材庫官方順序排列
  function sortBoxItems(items) {
    if (!Array.isArray(items) || items.length <= 1) return items || [];
    const orderMap = getTrayItemOrderMap();
    return items.sort((a, b) => {
      const orderA = orderMap.has(a) ? orderMap.get(a) : 999999;
      const orderB = orderMap.has(b) ? orderMap.get(b) : 999999;
      if (orderA !== orderB) return orderA - orderB;
      return a.localeCompare(b, 'zh-Hant');
    });
  }

  // 整理所有收納盒內的物品順序
  function sortAllCustomBoxes() {
    if (!Array.isArray(state.customBoxes)) return;
    state.customBoxes.forEach(box => {
      if (Array.isArray(box.items)) {
        sortBoxItems(box.items);
      }
    });
  }

  // 觸發加入物品至當前選中之收納盒
  function handleTrayItemAdd(itemName) {
    if (!itemName) return;
    const boxes = state.customBoxes || [];
    if (boxes.length === 0) {
      alert('請先建立至少一個收納盒！');
      return;
    }
    const targetBox = boxes.find(b => b.id === activeDropTargetBoxId) || boxes[0];
    addItemToBox(targetBox.id, itemName);
  }

  // 主渲染入口
  function renderCustomStorage() {
    if (!DOM.customStorageSection) return;
    sortAllCustomBoxes();
    initCustomStorageEvents();
    renderCustomBoxesGrid();
    renderCustomTrayItems(state.activeTraySearch || '');

    // 更新收納盒標題徽章箱數 (統一頂部卡片徽章)
    const badgeText = DOM.catalogBadgeText || document.getElementById('catalogBadgeText');
    if (badgeText && state.currentTab === 'customStorage') {
      const boxCount = (state.customBoxes || []).length;
      badgeText.innerHTML = boxCount > 0 ? `<strong>${boxCount}</strong> 箱收納管理` : '自訂收納管理';
    }
  }

  // 手機/小螢幕素材庫抽屜控制 (Bottom Sheet Drawer Controller)
  function openCsDrawer() {
    if (DOM.csItemTray) DOM.csItemTray.classList.add('drawer-open');
    if (DOM.csTrayBackdrop) {
      DOM.csTrayBackdrop.classList.remove('hidden');
      void DOM.csTrayBackdrop.offsetWidth;
      DOM.csTrayBackdrop.classList.add('is-active');
    }
  }

  function closeCsDrawer() {
    if (DOM.csItemTray) DOM.csItemTray.classList.remove('drawer-open');
    if (DOM.csTrayBackdrop) {
      DOM.csTrayBackdrop.classList.remove('is-active');
      setTimeout(() => {
        if (DOM.csTrayBackdrop && !DOM.csTrayBackdrop.classList.contains('is-active')) {
          DOM.csTrayBackdrop.classList.add('hidden');
        }
      }, 200);
    }
  }

  function toggleCsDrawer() {
    if (DOM.csItemTray && DOM.csItemTray.classList.contains('drawer-open')) {
      closeCsDrawer();
    } else {
      openCsDrawer();
    }
  }

  // 初始化一次性全域事件綁定
  function initCustomStorageEvents() {
    if (isCustomStorageEventsBound) return;
    isCustomStorageEventsBound = true;

    // 1. 新增收納盒 (頂部與底部雙通道便捷入口)
    if (DOM.btnCsAddBox) {
      DOM.btnCsAddBox.addEventListener('click', addNewBox);
    }
    if (DOM.btnCsAddBoxBottom) {
      DOM.btnCsAddBoxBottom.addEventListener('click', addNewBox);
    }

    // 2. 切換/開關物品素材庫抽屜 (小螢幕 Bottom Sheet)
    if (DOM.btnCsToggleDrawer) {
      DOM.btnCsToggleDrawer.addEventListener('click', toggleCsDrawer);
    }
    if (DOM.btnCsCloseTray) {
      DOM.btnCsCloseTray.addEventListener('click', closeCsDrawer);
    }
    if (DOM.csTrayBackdrop) {
      DOM.csTrayBackdrop.addEventListener('click', closeCsDrawer);
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && DOM.csItemTray && DOM.csItemTray.classList.contains('drawer-open')) {
        closeCsDrawer();
      }
    });

    // 3. 物品素材庫托盤搜尋
    if (DOM.csTraySearchInput) {
      let trayTimer = null;
      DOM.csTraySearchInput.addEventListener('input', (e) => {
        clearTimeout(trayTimer);
        trayTimer = setTimeout(() => {
          state.activeTraySearch = e.target.value.trim();
          renderCustomTrayItems(state.activeTraySearch);
        }, 150);
      });
    }

    // 3.1 素材庫官方分類下拉選單切換
    if (DOM.csTrayCategorySelect) {
      DOM.csTrayCategorySelect.addEventListener('change', (e) => {
        state.activeTrayCategory = e.target.value;
        renderCustomTrayItems(state.activeTraySearch || '');
      });
    }

    // 3.2 素材庫目標收納盒下拉選單切換
    if (DOM.csTrayTargetBoxSelect) {
      DOM.csTrayTargetBoxSelect.addEventListener('change', (e) => {
        const bId = e.target.value;
        if (bId) {
          setActiveTargetBox(bId, false);
        }
      });
    }

    // 4. 反查搜尋框
    if (DOM.csReverseSearchInput) {
      let searchTimer = null;
      DOM.csReverseSearchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          handleReverseSearch(e.target.value.trim());
        }, 200);
      });
    }

    // 5. 清除反查按鈕
    if (DOM.csClearSearchBtn) {
      DOM.csClearSearchBtn.addEventListener('click', () => {
        if (DOM.csReverseSearchInput) DOM.csReverseSearchInput.value = '';
        handleReverseSearch('');
      });
    }

    // 6. 素材庫卡片點擊與拖曳 (事件委派 + Pointer 容差 6px 判定，保證 100% 靈敏度並兼容原生拖曳)
    if (DOM.csTrayGrid) {
      let trayPointerStart = null;
      let lastTrayAddTimestamp = 0;

      DOM.csTrayGrid.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        const itemEl = e.target.closest('.cs-tray-item');
        if (!itemEl) return;
        trayPointerStart = {
          x: e.clientX,
          y: e.clientY,
          time: Date.now(),
          itemName: itemEl.getAttribute('data-item-name')
        };
      });

      DOM.csTrayGrid.addEventListener('pointerup', (e) => {
        if (!trayPointerStart) return;
        const start = trayPointerStart;
        trayPointerStart = null;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const duration = Date.now() - start.time;

        // 容差 <= 6px 且點擊間隔 < 600ms，判定為有效點擊！
        if (dist <= 6 && duration < 600) {
          lastTrayAddTimestamp = Date.now();
          handleTrayItemAdd(start.itemName);
        }
      });

      DOM.csTrayGrid.addEventListener('pointercancel', () => {
        trayPointerStart = null;
      });

      DOM.csTrayGrid.addEventListener('dragstart', (e) => {
        trayPointerStart = null; // 開始拖曳，取消點擊判定
        const itemEl = e.target.closest('.cs-tray-item');
        if (!itemEl) return;
        const itemName = itemEl.getAttribute('data-item-name');
        if (itemName && e.dataTransfer) {
          e.dataTransfer.setData('text/plain', itemName);
          e.dataTransfer.effectAllowed = 'copy';
        }
      });

      DOM.csTrayGrid.addEventListener('click', (e) => {
        // 若剛剛 pointerup 已在 400ms 內觸發過加入，防重保護
        if (Date.now() - lastTrayAddTimestamp < 400) return;
        const itemEl = e.target.closest('.cs-tray-item');
        if (!itemEl) return;
        const itemName = itemEl.getAttribute('data-item-name');
        lastTrayAddTimestamp = Date.now();
        handleTrayItemAdd(itemName);
      });
    }
  }

  // 渲染素材庫目標收納盒下拉選單
  function renderCustomTrayTargetBoxSelect() {
    if (!DOM.csTrayTargetBoxSelect) return;
    const boxes = Array.isArray(state.customBoxes) ? state.customBoxes : [];
    if (boxes.length === 0) {
      DOM.csTrayTargetBoxSelect.innerHTML = '<option value="">(尚未建立收納盒)</option>';
      return;
    }
    let html = '';
    boxes.forEach(box => {
      const isSel = box.id === activeDropTargetBoxId ? 'selected' : '';
      html += `<option value="${box.id}" ${isSel}>#${box.no} ${escapeHTML(box.name)} (${(box.items || []).length}件)</option>`;
    });
    DOM.csTrayTargetBoxSelect.innerHTML = html;
  }

  // 渲染所有收納盒網格
  function renderCustomBoxesGrid(matchedBoxIds = null, query = '') {
    if (!DOM.csBoxesContainer) return;

    const boxes = Array.isArray(state.customBoxes) ? state.customBoxes : (state.customBoxes = []);
    boxes.forEach(b => { if (Array.isArray(b.items)) sortBoxItems(b.items); });
    if (boxes.length === 0) {
      DOM.csBoxesContainer.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1; padding: 2.5rem 1rem;">
          <div class="empty-icon">📦</div>
          <h3>尚未建立任何收納盒</h3>
          <p>點擊上方「➕ 新增收納盒」按鈕即可開始規劃您的第一個儲存盒！</p>
        </div>
      `;
      renderCustomTrayTargetBoxSelect();
      return;
    }

    // 確保有預設有效選中目標箱
    if (!activeDropTargetBoxId || !boxes.some(b => b.id === activeDropTargetBoxId)) {
      activeDropTargetBoxId = boxes[0].id;
    }

    // 更新素材庫頂部目前放入箱號標籤與目標選單
    const currentTargetBox = boxes.find(b => b.id === activeDropTargetBoxId) || boxes[0];
    if (DOM.csTrayTargetHint) {
      DOM.csTrayTargetHint.textContent = `🎯 目前放入：#${currentTargetBox.no} ${currentTargetBox.name}`;
    }
    renderCustomTrayTargetBoxSelect();

    let html = '';
    boxes.forEach((box, index) => {
      const isMatched = matchedBoxIds && matchedBoxIds.includes(box.id);
      const isTarget = box.id === activeDropTargetBoxId;
      const highlightClass = isMatched ? 'highlight-pulse' : '';
      const targetClass = isTarget ? 'is-active-target' : '';
      
      let itemsHtml = '';
      if (box.items && box.items.length > 0) {
        itemsHtml = box.items.map(itemName => {
          const iconSrc = getItemIcon(itemName);
          const isItemMatch = query && itemName.toLowerCase().includes(query.toLowerCase());
          return `
            <div class="cs-box-item ${isItemMatch ? 'is-match' : ''}" data-box-id="${box.id}" data-item-name="${escapeHTML(itemName)}" title="${escapeHTML(itemName)}">
              <img decoding="async" src="${iconSrc}" class="cs-box-item-img" alt="${escapeHTML(itemName)}" loading="lazy">
              <button class="cs-box-item-remove" data-box-id="${box.id}" data-item-name="${escapeHTML(itemName)}" title="從此收納盒移除">✕</button>
            </div>
          `;
        }).join('');
      } else {
        itemsHtml = `
          <div class="cs-drop-empty" data-box-id="${box.id}" title="點選此收納箱並挑選物品加入">
            <span style="font-size: 1.5rem;">📥</span>
            <span>拖曳物品至此處加入，亦可點選加入</span>
          </div>
        `;
      }

      // 在物品後方附帶直觀的「➕ 加入」快捷按鈕
      const addBtnHtml = `
        <button class="cs-box-item cs-box-add-item-btn" data-box-id="${box.id}" title="選定此收納盒並挑選物品加入">
          <span class="cs-add-item-icon">➕</span>
          <span class="cs-add-item-label">加入</span>
        </button>
      `;

      html += `
        <article class="cs-box-card ${highlightClass} ${targetClass}" id="csBox_${box.id}" data-box-id="${box.id}">
          <header class="cs-box-header">
            <div class="cs-box-title-wrap">
              <span class="cs-box-drag-handle" draggable="true" data-box-id="${box.id}" title="按住拖曳調整收納盒順序">⠿</span>
              <span class="cs-box-no-badge">#${escapeHTML(box.no)}</span>
              <input type="text" class="cs-box-name-input" data-box-id="${box.id}" value="${escapeHTML(box.name)}" placeholder="請輸入收納盒名稱..." maxlength="20" title="點擊直接修改收納盒名稱">
            </div>
            <div class="cs-box-actions">
              <button class="cs-box-btn-icon btn-cs-move-left" data-box-id="${box.id}" ${index === 0 ? 'disabled style="opacity:0.3;cursor:not-allowed;"' : ''} title="往前移">◀</button>
              <button class="cs-box-btn-icon btn-cs-move-right" data-box-id="${box.id}" ${index === boxes.length - 1 ? 'disabled style="opacity:0.3;cursor:not-allowed;"' : ''} title="往後移">▶</button>
              <button class="cs-box-btn-icon btn-cs-clear" data-box-id="${box.id}" title="清空收納盒">🧹</button>
              <button class="cs-box-btn-icon btn-cs-delete" data-box-id="${box.id}" title="刪除收納盒">🗑️</button>
            </div>
          </header>
          <div class="cs-drop-zone" data-box-id="${box.id}">
            ${itemsHtml}
            ${box.items && box.items.length > 0 ? addBtnHtml : ''}
          </div>
        </article>
      `;
    });

    DOM.csBoxesContainer.innerHTML = html;

    // 綁定各收納盒卡片選中（點擊設為當前目標）
    const cards = DOM.csBoxesContainer.querySelectorAll('.cs-box-card');
    cards.forEach(card => {
      const bId = card.getAttribute('data-box-id');
      card.addEventListener('click', (e) => {
        if (e.target.closest('.cs-box-actions') || e.target.closest('.cs-box-name-input') || e.target.closest('.cs-box-item-remove')) {
          return;
        }
        if (activeDropTargetBoxId !== bId) {
          setActiveTargetBox(bId, false);
        }
      });
    });

    // 綁定各收納盒名稱修改事件
    const nameInputs = DOM.csBoxesContainer.querySelectorAll('.cs-box-name-input');
    nameInputs.forEach(input => {
      input.addEventListener('change', (e) => {
        const bId = e.target.getAttribute('data-box-id');
        renameBox(bId, e.target.value.trim());
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') e.target.blur();
      });
    });

    // 綁定順序微調按鈕 (◀ 往前移, ▶ 往後移)
    const moveLeftBtns = DOM.csBoxesContainer.querySelectorAll('.btn-cs-move-left');
    moveLeftBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bId = btn.getAttribute('data-box-id');
        moveBox(bId, 'left');
      });
    });

    const moveRightBtns = DOM.csBoxesContainer.querySelectorAll('.btn-cs-move-right');
    moveRightBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bId = btn.getAttribute('data-box-id');
        moveBox(bId, 'right');
      });
    });

    // 綁定「➕ 加入」快捷鈕與空狀態點擊
    const addBtns = DOM.csBoxesContainer.querySelectorAll('.cs-box-add-item-btn, .cs-drop-empty');
    addBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bId = btn.getAttribute('data-box-id');
        setActiveTargetBox(bId, true);
      });
    });

    // 綁定清空按鈕
    const clearBtns = DOM.csBoxesContainer.querySelectorAll('.btn-cs-clear');
    clearBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bId = btn.getAttribute('data-box-id');
        clearBox(bId);
      });
    });

    // 綁定刪除按鈕
    const deleteBtns = DOM.csBoxesContainer.querySelectorAll('.btn-cs-delete');
    deleteBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bId = btn.getAttribute('data-box-id');
        deleteBox(bId);
      });
    });

    // 綁定盒內物品 ✕ 移除按鈕
    const removeBtns = DOM.csBoxesContainer.querySelectorAll('.cs-box-item-remove');
    removeBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bId = btn.getAttribute('data-box-id');
        const iName = btn.getAttribute('data-item-name');
        removeItemFromBox(bId, iName);
      });
    });

    // 綁定卡片拖曳排序 (Box Reordering Drag & Drop)
    let draggedBoxId = null;
    const dragHandles = DOM.csBoxesContainer.querySelectorAll('.cs-box-drag-handle');
    dragHandles.forEach(handle => {
      handle.addEventListener('dragstart', (e) => {
        draggedBoxId = handle.getAttribute('data-box-id');
        if (e.dataTransfer) {
          e.dataTransfer.setData('text/pokopia-box-id', draggedBoxId);
          e.dataTransfer.effectAllowed = 'move';
        }
      });
    });

    cards.forEach(card => {
      const bId = card.getAttribute('data-box-id');

      card.addEventListener('dragover', (e) => {
        if (draggedBoxId && draggedBoxId !== bId) {
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
          card.classList.add('card-reorder-over');
        }
      });

      card.addEventListener('dragleave', (e) => {
        if (!card.contains(e.relatedTarget)) {
          card.classList.remove('card-reorder-over');
        }
      });

      card.addEventListener('drop', (e) => {
        card.classList.remove('card-reorder-over');
        const sourceBoxId = (e.dataTransfer && e.dataTransfer.getData('text/pokopia-box-id')) || draggedBoxId;
        if (sourceBoxId && sourceBoxId !== bId) {
          e.preventDefault();
          e.stopPropagation();
          reorderBoxes(sourceBoxId, bId);
          draggedBoxId = null;
        }
      });
    });

    // 綁定拖曳目標放置區 (Drag & Drop Zone - 物品拖入)
    const dropZones = DOM.csBoxesContainer.querySelectorAll('.cs-drop-zone');
    dropZones.forEach(zone => {
      const boxCard = zone.closest('.cs-box-card');
      const bId = zone.getAttribute('data-box-id');

      zone.addEventListener('dragover', (e) => {
        if (draggedBoxId) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        if (boxCard) boxCard.classList.add('drag-over');
      });

      zone.addEventListener('dragenter', (e) => {
        if (draggedBoxId) return;
        e.preventDefault();
        if (boxCard) boxCard.classList.add('drag-over');
      });

      zone.addEventListener('dragleave', (e) => {
        if (!zone.contains(e.relatedTarget)) {
          if (boxCard) boxCard.classList.remove('drag-over');
        }
      });

      zone.addEventListener('drop', (e) => {
        if (draggedBoxId) return;
        e.preventDefault();
        if (boxCard) boxCard.classList.remove('drag-over');
        const itemName = e.dataTransfer ? e.dataTransfer.getData('text/plain') : null;
        if (itemName && bId) {
          activeDropTargetBoxId = bId;
          addItemToBox(bId, itemName);
        }
      });
    });
  }

  // 渲染素材庫官方分類下拉選單與相容標籤列 (100% 完整收錄 14 大官方選項)
  function renderCustomTrayCategoryPills() {
    const db = (typeof window !== 'undefined' && window.POKOPIA_PREFERENCES_DB) || (typeof POKOPIA_PREFERENCES_DB !== 'undefined' ? POKOPIA_PREFERENCES_DB : null);
    const categories = (db && db.items) ? Object.keys(db.items) : [];

    // 計算去重總數與各分類計數
    const allUniqueSet = new Set();
    const catCounts = {};
    categories.forEach(cat => {
      const items = db.items[cat] || [];
      catCounts[cat] = items.length;
      items.forEach(item => allUniqueSet.add(item.name));
    });

    const activeCat = state.activeTrayCategory || 'all';

    // 1. 渲染下拉選單 (主功能)
    if (DOM.csTrayCategorySelect) {
      let optionsHtml = `<option value="all" ${activeCat === 'all' ? 'selected' : ''}>全部 (${allUniqueSet.size})</option>`;
      categories.forEach(cat => {
        const count = catCounts[cat] || 0;
        const isSel = activeCat === cat ? 'selected' : '';
        optionsHtml += `<option value="${escapeHTML(cat)}" ${isSel}>${escapeHTML(cat)} (${count})</option>`;
      });
      DOM.csTrayCategorySelect.innerHTML = optionsHtml;
    }

    // 2. 渲染相容標籤列 (供自動化檢驗模組與相容操作)
    if (DOM.csTrayCategoryPills) {
      let pillsHtml = `
        <button class="cs-tray-pill ${activeCat === 'all' ? 'active' : ''}" data-cat="all">
          <span>全部</span>
          <span class="cs-tray-pill-count">(${allUniqueSet.size})</span>
        </button>
      `;

      categories.forEach(cat => {
        const count = catCounts[cat] || 0;
        const isActive = activeCat === cat;
        pillsHtml += `
          <button class="cs-tray-pill ${isActive ? 'active' : ''}" data-cat="${escapeHTML(cat)}">
            <span>${escapeHTML(cat)}</span>
            <span class="cs-tray-pill-count">(${count})</span>
          </button>
        `;
      });

      DOM.csTrayCategoryPills.innerHTML = pillsHtml;

      // 綁定相容標籤點擊切換事件
      const pillBtns = DOM.csTrayCategoryPills.querySelectorAll('.cs-tray-pill');
      pillBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const cat = btn.getAttribute('data-cat');
          state.activeTrayCategory = cat;
          renderCustomTrayCategoryPills();
          renderCustomTrayItems(state.activeTraySearch || '');
        });
      });
    }
  }

  // 渲染右側/底部物品素材庫托盤 (嚴格依據官方分類去重展示)
  function renderCustomTrayItems(query = '') {
    if (!DOM.csTrayGrid) return;

    renderCustomTrayCategoryPills();

    const db = (typeof window !== 'undefined' && window.POKOPIA_PREFERENCES_DB) || (typeof POKOPIA_PREFERENCES_DB !== 'undefined' ? POKOPIA_PREFERENCES_DB : null);
    const itemsDb = (db && db.items) ? db.items : {};
    const activeCat = state.activeTrayCategory || 'all';

    // 1. 依據選中分類提取物品清單
    let targetItems = [];
    const seenNames = new Set();

    if (activeCat === 'all') {
      // 全部分類依序提取並全域去重
      Object.keys(itemsDb).forEach(cat => {
        (itemsDb[cat] || []).forEach(item => {
          if (!seenNames.has(item.name)) {
            seenNames.add(item.name);
            targetItems.push(item);
          }
        });
      });
    } else {
      // 特定分類項下去重
      (itemsDb[activeCat] || []).forEach(item => {
        if (!seenNames.has(item.name)) {
          seenNames.add(item.name);
          targetItems.push(item);
        }
      });
    }

    // 2. 關鍵字搜尋篩選（支援官方繁體中文與英文原名雙語搜尋）
    if (query) {
      const q = query.toLowerCase();
      targetItems = targetItems.filter(item =>
        (item.name && item.name.toLowerCase().includes(q)) ||
        (item.en && item.en.toLowerCase().includes(q))
      );
    }

    // 3. 更新標題徽章計數
    if (DOM.csTrayItemCount) {
      DOM.csTrayItemCount.textContent = `${targetItems.length} 種`;
    }

    // 4. 空狀態展示
    if (targetItems.length === 0) {
      DOM.csTrayGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; color: var(--text-muted); padding: 2rem 0.5rem; font-size: 0.8rem;">
          ${query ? '無相符物品' : '此分類暫無物品'}
        </div>
      `;
      return;
    }

    // 統計已收納物品 (全域任一收納盒包含即標記)
    const storedMap = new Map();
    (state.customBoxes || []).forEach(box => {
      (box.items || []).forEach(name => {
        if (!storedMap.has(name)) storedMap.set(name, []);
        storedMap.get(name).push(`#${box.no} ${box.name}`);
      });
    });

    // 5. 渲染素材項目方格 (未收納物品右上角標記圓形橘色小點 Todo 提醒)
    let html = '';
    targetItems.forEach(item => {
      const icon = item.icon || (db.itemIcons && db.itemIcons[item.name]) || FALLBACK_SPRITE;
      const isStored = storedMap.has(item.name);
      const baseTitle = `${escapeHTML(item.name)}${item.description ? ' - ' + escapeHTML(item.description) : ''}`;
      const hint = isStored ? `\n📦 已收納於：${storedMap.get(item.name).join('、')}` : '\n💡 尚未加入任何收納盒';
      const unstoredClass = !isStored ? 'is-unstored' : '';
      html += `
        <div class="cs-tray-item ${unstoredClass}" draggable="true" data-item-name="${escapeHTML(item.name)}" data-base-title="${baseTitle}" title="${baseTitle}${hint}">
          <img decoding="async" src="${icon}" alt="${escapeHTML(item.name)}" loading="lazy">
        </div>
      `;
    });

    DOM.csTrayGrid.innerHTML = html;

    // 6. 點擊與拖曳事件已由 DOM.csTrayGrid 容器事件委派高效統一處理 (含 Pointer 容差判定)
  }

  // 輕量操作回饋 Toast
  function showCsToast(message, type = 'success') {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
    let container = document.getElementById('csToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'csToastContainer';
      container.className = 'cs-toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `cs-toast cs-toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('cs-toast-show');
    }, 10);
    setTimeout(() => {
      toast.classList.remove('cs-toast-show');
      setTimeout(() => toast.remove(), 300);
    }, 2000);
  }

  // 全域標準化掛載 Toast 介面，供體素編輯器與非同步同步系統直接調用
  if (typeof window !== 'undefined') {
    window.showCsToast = showCsToast;
    window.showToast = showCsToast;
  }

  // 設定當前接收物品的目標收納盒
  function setActiveTargetBox(boxId, shouldOpenDrawer = true) {
    activeDropTargetBoxId = boxId;
    const box = (state.customBoxes || []).find(b => b.id === boxId);
    if (!box) return;

    if (DOM.csBoxesContainer) {
      const cards = DOM.csBoxesContainer.querySelectorAll('.cs-box-card');
      cards.forEach(card => {
        if (card.getAttribute('data-box-id') === boxId) {
          card.classList.add('is-active-target');
        } else {
          card.classList.remove('is-active-target');
        }
      });
    }

    if (DOM.csTrayTargetBoxSelect) {
      DOM.csTrayTargetBoxSelect.value = boxId;
    }

    if (DOM.csTrayTargetHint) {
      DOM.csTrayTargetHint.textContent = `🎯 目前放入：#${box.no} ${box.name}`;
      DOM.csTrayTargetHint.classList.add('target-hint-highlight');
      setTimeout(() => {
        if (DOM.csTrayTargetHint) DOM.csTrayTargetHint.classList.remove('target-hint-highlight');
      }, 600);
    }

    if (shouldOpenDrawer) {
      openCsDrawer();
    }
    showCsToast(`🎯 已選定【#${box.no} ${box.name}】，點擊素材直接收納`);
  }

  // 調整收納盒前後順序 (◀ / ▶)
  function moveBox(boxId, direction) {
    const boxes = state.customBoxes || [];
    const idx = boxes.findIndex(b => b.id === boxId);
    if (idx === -1) return;
    const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= boxes.length) return;

    const [movedBox] = boxes.splice(idx, 1);
    boxes.splice(targetIdx, 0, movedBox);

    // 重新排序號 #01, #02...
    boxes.forEach((b, i) => {
      b.no = String(i + 1).padStart(2, '0');
    });

    saveCustomBoxes();
    renderCustomBoxesGrid();
    showCsToast(`已將「${movedBox.name}」移至 #${movedBox.no}`);
  }

  // 拖曳重排收納盒卡片順序
  function reorderBoxes(draggedBoxId, targetBoxId) {
    if (!draggedBoxId || !targetBoxId || draggedBoxId === targetBoxId) return;
    const boxes = state.customBoxes || [];
    const fromIdx = boxes.findIndex(b => b.id === draggedBoxId);
    const toIdx = boxes.findIndex(b => b.id === targetBoxId);
    if (fromIdx === -1 || toIdx === -1) return;

    const [movedBox] = boxes.splice(fromIdx, 1);
    boxes.splice(toIdx, 0, movedBox);

    boxes.forEach((b, i) => {
      b.no = String(i + 1).padStart(2, '0');
    });

    saveCustomBoxes();
    renderCustomBoxesGrid();
    showCsToast(`已將「${movedBox.name}」移至 #${movedBox.no}`);
  }

  // 即時更新素材庫托盤中各項目的待收納橘點狀態 (未加入標記橘點，已加入熄滅)
  function updateTrayStoredStatus() {
    if (!DOM.csTrayGrid) return;
    const storedMap = new Map();
    (state.customBoxes || []).forEach(box => {
      (box.items || []).forEach(name => {
        if (!storedMap.has(name)) storedMap.set(name, []);
        storedMap.get(name).push(`#${box.no} ${box.name}`);
      });
    });

    const trayItems = DOM.csTrayGrid.querySelectorAll('.cs-tray-item');
    trayItems.forEach(item => {
      const itemName = item.getAttribute('data-item-name');
      const isStored = storedMap.has(itemName);
      const baseTitle = item.getAttribute('data-base-title') || item.getAttribute('title') || itemName;
      if (!isStored) {
        // 未收納：顯示橘點 (Todo Dot 待收納)
        item.classList.add('is-unstored');
        item.classList.remove('is-stored');
        item.setAttribute('title', `${baseTitle}\n💡 尚未加入任何收納盒`);
      } else {
        // 已收納：乾淨熄滅橘點，顯示已歸檔提示
        item.classList.remove('is-unstored');
        item.classList.remove('is-stored');
        item.setAttribute('title', `${baseTitle}\n📦 已收納於：${storedMap.get(itemName).join('、')}`);
      }
    });
  }

  // 加入物品至指定收納盒
  function addItemToBox(boxId, itemName) {
    const box = (state.customBoxes || []).find(b => b.id === boxId);
    if (!box) return;
    if (!box.items) box.items = [];
    
    if (box.items.includes(itemName)) {
      const boxCard = document.getElementById('csBox_' + boxId);
      if (boxCard) {
        boxCard.classList.add('highlight-pulse');
        setTimeout(() => boxCard.classList.remove('highlight-pulse'), 1200);
      }
      showCsToast(`「${itemName}」已在 #${box.no} ${box.name} 中`, 'info');
      return;
    }

    box.items.push(itemName);
    sortBoxItems(box.items);
    saveCustomBoxes();
    renderCustomBoxesGrid();
    updateTrayStoredStatus();
    showCsToast(`✅ 已加入「${itemName}」至 #${box.no} ${box.name}`);
  }

  // 從指定收納盒移除物品
  function removeItemFromBox(boxId, itemName) {
    const box = (state.customBoxes || []).find(b => b.id === boxId);
    if (!box || !box.items) return;

    box.items = box.items.filter(i => i !== itemName);
    saveCustomBoxes();
    renderCustomBoxesGrid();
    updateTrayStoredStatus();
  }

  // 重新命名收納盒
  function renameBox(boxId, newName) {
    const box = (state.customBoxes || []).find(b => b.id === boxId);
    if (!box) return;
    box.name = newName || `收納盒 #${box.no}`;
    saveCustomBoxes();
    updateTrayStoredStatus();
  }

  // 清空收納盒
  function clearBox(boxId) {
    const box = (state.customBoxes || []).find(b => b.id === boxId);
    if (!box) return;
    if (window.confirm(`確定要清空收納盒【#${box.no} ${box.name}】中的所有物品嗎？`)) {
      box.items = [];
      saveCustomBoxes();
      renderCustomBoxesGrid();
      updateTrayStoredStatus();
    }
  }

  // 刪除收納盒
  function deleteBox(boxId) {
    const box = (state.customBoxes || []).find(b => b.id === boxId);
    if (!box) return;
    if (window.confirm(`確定要刪除收納盒【#${box.no} ${box.name}】嗎？`)) {
      state.customBoxes = (state.customBoxes || []).filter(b => b.id !== boxId);
      saveCustomBoxes();
      renderCustomBoxesGrid();
      updateTrayStoredStatus();
    }
  }

  // 新增收納盒
  function addNewBox() {
    if (!state.customBoxes) state.customBoxes = [];
    const nextIdx = state.customBoxes.length + 1;
    const nextNo = String(nextIdx).padStart(2, '0');
    const newBox = {
      id: 'box_' + Date.now(),
      no: nextNo,
      name: `自訂收納盒 ${nextNo}`,
      items: []
    };
    activeDropTargetBoxId = newBox.id;
    state.customBoxes.push(newBox);
    saveCustomBoxes();
    renderCustomBoxesGrid();

    setTimeout(() => {
      const newCard = document.getElementById('csBox_' + newBox.id);
      if (newCard) {
        newCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        const nameInput = newCard.querySelector('.cs-box-name-input');
        if (nameInput) {
          nameInput.focus();
          nameInput.select();
        }
      }
    }, 100);
  }

  // 反查物品邏輯
  function handleReverseSearch(query) {
    state.reverseSearchItem = query;

    if (!DOM.csSearchResultBanner) return;

    if (!query) {
      DOM.csSearchResultBanner.classList.add('hidden');
      DOM.csSearchResultBanner.innerHTML = '';
      if (DOM.csClearSearchBtn) DOM.csClearSearchBtn.classList.add('hidden');
      renderCustomBoxesGrid(null, '');
      return;
    }

    if (DOM.csClearSearchBtn) DOM.csClearSearchBtn.classList.remove('hidden');

    const q = query.toLowerCase();
    const boxes = state.customBoxes || [];
    const matchedBoxes = [];

    boxes.forEach(box => {
      const hasMatch = (box.items || []).some(item => item.toLowerCase().includes(q));
      if (hasMatch) {
        matchedBoxes.push(box);
      }
    });

    if (matchedBoxes.length > 0) {
      const boxLabels = matchedBoxes.map(b => `<strong class="cs-banner-tag">#${escapeHTML(b.no)} ${escapeHTML(b.name)}</strong>`).join('、');
      DOM.csSearchResultBanner.className = 'cs-search-banner cs-search-found';
      DOM.csSearchResultBanner.innerHTML = `
        <span class="cs-banner-icon">🎯</span>
        <div class="cs-banner-text">找到物品！存在於：${boxLabels}</div>
      `;
      DOM.csSearchResultBanner.classList.remove('hidden');

      const matchedIds = matchedBoxes.map(b => b.id);
      renderCustomBoxesGrid(matchedIds, query);

      const firstMatchedCard = document.getElementById('csBox_' + matchedBoxes[0].id);
      if (firstMatchedCard) {
        firstMatchedCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    } else {
      DOM.csSearchResultBanner.className = 'cs-search-banner cs-search-empty';
      DOM.csSearchResultBanner.innerHTML = `
        <span class="cs-banner-icon">⚠️</span>
        <div class="cs-banner-text">尚未在任何收納盒中找到與「<strong>${escapeHTML(query)}</strong>」相符的物品</div>
      `;
      DOM.csSearchResultBanner.classList.remove('hidden');
      renderCustomBoxesGrid([], query);
    }
  }

  // ==========================================================================
  // 寶可夢個人百科詳情卡邏輯 (Pokemon Individual Detail Modal / Bottom Sheet)
  // ==========================================================================
  function openPkmDetailModal(pkmId) {
    if (!DOM.pkmDetailModal || !DOM.pkmDetailBody) return;

    const allPokemons = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
    const pkm = allPokemons.find(p => p.id === pkmId || p.number === pkmId || p.name === pkmId);
    if (!pkm) return;
    state.activeDetailPkm = pkm;

    // 1. 設定頂部標題資訊
    if (DOM.pkmDetailAvatar) {
      DOM.pkmDetailAvatar.src = pkm.sprite || FALLBACK_SPRITE;
      DOM.pkmDetailAvatar.alt = pkm.name;
      DOM.pkmDetailAvatar.dataset.pkmId = pkm.id;
      DOM.pkmDetailAvatar.title = `點擊前往 ${pkm.name} 的圖鑑百科 ↗`;
    }
    const avatarWrap = document.querySelector('.pkm-detail-avatar-wrap');
    if (avatarWrap) {
      avatarWrap.dataset.pkmId = pkm.id;
      avatarWrap.title = `點擊前往 ${pkm.name} 的圖鑑百科 ↗`;
    }
    if (DOM.pkmDetailNumber) {
      DOM.pkmDetailNumber.textContent = pkm.number;
    }
    
    const formMatch = pkm.name.match(/^(.*?)[（\(](.*?)[）\)]$/);
    const baseName = formMatch ? formMatch[1].trim() : pkm.name;
    const formName = formMatch ? formMatch[2].trim() : '';

    if (DOM.pkmDetailName) {
      DOM.pkmDetailName.textContent = baseName;
    }
    if (DOM.pkmDetailAltNames) {
      const jpName = (pkm.name_jp || '').trim();
      const enName = (pkm.name_en || '').trim();
      if (jpName || enName) {
        const parts = [];
        if (jpName) parts.push(`<span class="pkm-detail-alt-jp" lang="ja">${escapeHTML(jpName)}</span>`);
        if (enName) parts.push(`<span class="pkm-detail-alt-en" lang="en">${escapeHTML(enName)}</span>`);
        DOM.pkmDetailAltNames.innerHTML = parts.join('<span class="pkm-detail-alt-sep" aria-hidden="true">·</span>');
        DOM.pkmDetailAltNames.classList.remove('hidden');
      } else {
        DOM.pkmDetailAltNames.innerHTML = '';
        DOM.pkmDetailAltNames.classList.add('hidden');
      }
    }
    if (DOM.pkmDetailCategory) {
      DOM.pkmDetailCategory.textContent = pkm.categoryName || '主圖鑑';
      DOM.pkmDetailCategory.className = `tag-badge tag-cat-${pkm.category || 'main'}`;
    }
    if (DOM.pkmDetailForm) {
      if (formName) {
        DOM.pkmDetailForm.textContent = formName;
        DOM.pkmDetailForm.classList.remove('hidden');
      } else {
        DOM.pkmDetailForm.classList.add('hidden');
      }
    }

    // 2. 組合屬性與專長
    const specs = pkm.specialties || pkm.abilities || [];
    const specsHTML = specs.map(s => {
      const icon = SPECIALTY_ICONS[s] || '⚡';
      return `<span class="tag-specialty">${icon} ${escapeHTML(s)}</span>`;
    }).join('');

    // 3. 雙向棲息地輪播/卡片 HTML
    const habList = [];
    if (pkm.habitat1 && pkm.habitat1 !== '無特別需求') {
      habList.push({
        id: pkm.habitat1_id || '',
        name: pkm.habitat1.split(' - ')[0] || '棲息地 1',
        img: pkm.habitat1_img || ''
      });
    }
    if (pkm.habitat2 && pkm.habitat2 !== '無特別需求') {
      habList.push({
        id: pkm.habitat2_id || '',
        name: pkm.habitat2.split(' - ')[0] || '棲息地 2',
        img: pkm.habitat2_img || ''
      });
    }

    let habsHTML = '';
    if (habList.length === 1) {
      const h = habList[0];
      habsHTML = `
        <div class="pkm-detail-hab-card" data-hab-id="${h.id}" style="cursor:pointer;" title="${escapeHTML(h.name)}（點擊跳轉棲息地圖鑑）">
          <div class="pkm-detail-hab-thumb" data-fallback-label="🖼️ ${escapeHTML(h.name)}">
            <img decoding="async" width="720" height="480" src="${h.img}" alt="${escapeHTML(h.name)}" loading="eager" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">
          </div>
          <div style="font-size:0.88rem; font-weight:700; color:var(--text-primary); margin-top:2px;">${escapeHTML(h.name)}</div>
        </div>
      `;
    } else if (habList.length >= 2) {
      const habsJson = escapeHTML(JSON.stringify(habList));
      habsHTML = `
        <div class="pkm-detail-hab-card pkm-table-hab-carousel" data-pkm-name="${escapeHTML(pkm.name)}" data-current-index="0" data-habs='${habsJson}'>
          <div class="pkm-detail-hab-thumb pkm-table-hab-thumb" data-hab-id="${habList[0].id}" data-fallback-label="🖼️ ${escapeHTML(habList[0].name)}" style="cursor:pointer;" title="${escapeHTML(habList[0].name)}（點擊跳轉棲息地圖鑑）">
            <img decoding="async" width="720" height="480" class="pkm-hab-active-img" src="${habList[0].img}" alt="${escapeHTML(habList[0].name)}" loading="eager" onload="this.parentElement.classList.remove('is-img-error');" onerror="this.parentElement.classList.add('is-img-error');">
          </div>
          <div class="pkm-hab-bottom-bar" style="width:100%; max-width:360px; justify-content:space-between; margin-top:4px;">
            <button type="button" class="pkm-hab-arrow-btn pkm-hab-prev" title="上一個棲息地">‹</button>
            <span class="pkm-hab-name-text" style="font-size:0.86rem; font-weight:700;">${escapeHTML(habList[0].name)} (1/${habList.length})</span>
            <button type="button" class="pkm-hab-arrow-btn pkm-hab-next" title="下一個棲息地">›</button>
          </div>
        </div>
      `;
    } else {
      habsHTML = `<div style="font-size:0.82rem; color:var(--text-muted); padding:8px 0;">無特別棲息地需求</div>`;
    }

    // 4. 結構化喜好百科 (從 preferences_db 解析口味、環境、風格)
    const db = window.POKOPIA_PREFERENCES_DB || {};
    const pkmFavs = pkm.favorites || [];

    const matchedTastes = [];
    const matchedThings = [];
    const matchedEnvs = [];

    pkmFavs.forEach(fav => {
      const t = (db.tastes || []).find(taste => taste.name === fav);
      if (t) {
        matchedTastes.push(t);
        return;
      }
      const th = (db.things || []).find(thing => thing.name === fav);
      if (th) {
        matchedThings.push(th);
        return;
      }
      const env = (db.environments || []).find(e => e.name.includes(fav) || fav.includes(e.name));
      if (env) {
        matchedEnvs.push(env);
        return;
      }
      matchedThings.push({ name: fav, items: [] });
    });

    // 口味區塊 HTML
    let tastesHTML = '';
    if (matchedTastes.length > 0) {
      tastesHTML = matchedTastes.map(t => {
        const foods = t.foods || [];
        const hasMore = foods.length > 8;
        const foodBadges = foods.slice(0, 8).map(food => {
          const icon = (db.itemIcons && db.itemIcons[food]) || '';
          return `
            <div class="pkm-pref-item-badge" title="${escapeHTML(food)}">
              ${icon ? `<img decoding="async" src="${icon}" alt="${escapeHTML(food)}" loading="lazy">` : ''}
              <span>${escapeHTML(food)}</span>
            </div>
          `;
        }).join('');

        return `
          <div class="pkm-pref-box">
            <div class="pkm-pref-box-title">
              <span class="pref-pill-btn taste-pill" data-fav="${escapeHTML(t.name)}" style="font-size:0.8rem; cursor:pointer;" title="點擊在喜好百科查看「${escapeHTML(t.name)}」料理與說明">喜歡的口味：${escapeHTML(t.name)}</span>
              ${hasMore ? `<span class="pkm-pref-taste-link" data-fav="${escapeHTML(t.name)}" style="font-size:0.75rem; color:var(--primary-indigo); cursor:pointer; font-weight:600;" title="點擊在喜好百科查看「${escapeHTML(t.name)}」完整料理清單">查看全部 ↗</span>` : ''}
            </div>
            ${t.snorlaxEffect ? `<div class="pkm-pref-bonus">✨ 供奉苔卡比獸效果：${escapeHTML(t.snorlaxEffect)}</div>` : ''}
            ${foodBadges ? `<div class="pkm-pref-items-grid">${foodBadges}</div>` : ''}
          </div>
        `;
      }).join('');
    }

    // 風格區塊 HTML
    let thingsHTML = '';
    if (matchedThings.length > 0) {
      thingsHTML = matchedThings.map(th => {
        const items = th.items || [];
        const hasMore = items.length > 10;
        const itemBadges = items.slice(0, 10).map(item => {
          const icon = (db.itemIcons && db.itemIcons[item]) || '';
          return `
            <div class="pkm-pref-item-badge" title="${escapeHTML(item)}">
              ${icon ? `<img decoding="async" src="${icon}" alt="${escapeHTML(item)}" loading="lazy">` : ''}
              <span>${escapeHTML(item)}</span>
            </div>
          `;
        }).join('');

        return `
          <div class="pkm-pref-box">
            <div class="pkm-pref-box-title">
              <span class="pref-pill-btn fav-pill" data-fav="${escapeHTML(th.name)}" style="font-size:0.8rem; cursor:pointer;" title="點擊在喜好百科查看「${escapeHTML(th.name)}」物品與說明">喜歡的東西：${escapeHTML(th.name)}</span>
              ${hasMore ? `<span class="pkm-pref-thing-link" data-fav="${escapeHTML(th.name)}" style="font-size:0.75rem; color:var(--primary-indigo); cursor:pointer; font-weight:600;" title="點擊在喜好百科查看「${escapeHTML(th.name)}」完整物品清單">查看全部 ↗</span>` : ''}
            </div>
            ${itemBadges ? `<div class="pkm-pref-items-grid">${itemBadges}</div>` : '<div style="font-size:0.75rem; color:var(--text-muted);">收錄代表風格物品</div>'}
          </div>
        `;
      }).join('');
    }

    // 環境區塊 HTML (根據 pkm.environment 匹配官方環境維度與營造家具)
    let envsHTML = '';
    const cleanEnvName = (pkm.environment || '').replace(/[☀️🔥💧🌵❄️🌙【】維度：]/g, '').trim();
    const envObj = (db.environments || []).find(e => 
      cleanEnvName && (e.name === cleanEnvName || cleanEnvName.includes(e.name) || e.name.includes(cleanEnvName))
    );
    if (envObj) {
      const envItems = (envObj.items || []).slice(0, 10);
      const envItemBadges = envItems.map(item => {
        const icon = (db.itemIcons && db.itemIcons[item]) || '';
        return `
          <div class="pkm-pref-item-badge" title="${escapeHTML(item)}">
            ${icon ? `<img decoding="async" src="${icon}" alt="${escapeHTML(item)}" loading="lazy">` : ''}
            <span>${escapeHTML(item)}</span>
          </div>
        `;
      }).join('');

      const isDark = (envObj.name || '').includes('黑暗');
      const envItemsSection = envItemBadges ? `
        <div style="font-size:0.75rem; color:var(--text-muted); margin:4px 0 6px 0;">代表營造家具 / 物品：</div>
        <div class="pkm-pref-items-grid">${envItemBadges}</div>
      ` : (isDark ? '' : '<div style="font-size:0.75rem; color:var(--text-muted);">收錄代表營造物品</div>');

      envsHTML = `
        <div class="pkm-pref-box">
          <div class="pkm-pref-box-title" style="display:flex; justify-content:space-between; align-items:center;">
            <span class="pref-pill-btn env-pill" data-env="${escapeHTML(envObj.name)}" style="font-size:0.8rem; cursor:pointer;" title="點擊在喜好百科查看「${escapeHTML(envObj.name)}」營造家具與說明">
              喜歡的環境：${escapeHTML(envObj.name)} ${envObj.dimension ? `【維度：${escapeHTML(envObj.dimension)}】` : ''}
            </span>
            <span class="pkm-pref-env-link" data-env="${escapeHTML(envObj.name)}" style="font-size:0.75rem; color:var(--primary-indigo); cursor:pointer; font-weight:600;" title="點擊在喜好百科查看完整營造物品清單">查看全部 ↗</span>
          </div>
          ${envItemsSection}
        </div>
      `;
    }

    // 所在區域控制
    const curPkmRegion = getPokemonCurrentRegion(pkm.id);
    const regOptionsHTML = ((window.POKOPIA_REGION_DATA && window.POKOPIA_REGION_DATA.regions) || []).map(r => `
      <option value="${r.id}" ${curPkmRegion && curPkmRegion.regionId === r.id ? 'selected' : ''}>
        📍 ${escapeHTML(r.name)}
      </option>
    `).join('');

    const locationControlHTML = `
      <div class="pkm-detail-location-bar">
        <div class="pkm-detail-loc-left">
          <span class="pkm-detail-loc-title">目前位置：</span>
          <select class="pkm-detail-region-select" id="pkmDetailRegionSelect" data-pkm-id="${pkm.id}" title="直接更換此寶可夢安置的地區">
            <option value="unassigned" ${!curPkmRegion ? 'selected' : ''}>⚪ 未安置</option>
            ${regOptionsHTML}
          </select>
        </div>
        <button type="button" class="pkm-detail-goto-region-btn" id="btnDetailGotoRegion" data-region-id="${curPkmRegion ? curPkmRegion.regionId : ''}" title="在地圖頁面查看此區域">
          前往地圖 ↗
        </button>
      </div>
    `;

    // 4.6 專屬 5x5 造景 Shorts 推薦 (手機版 PWA 最佳觀看入口)
    const habitat5x5 = (typeof window !== 'undefined' && window.POKOPIA_HABITAT_5X5_DATA && typeof window.POKOPIA_HABITAT_5X5_DATA.getHabitat5x5 === 'function')
      ? window.POKOPIA_HABITAT_5X5_DATA.getHabitat5x5(pkm)
      : null;

    const habitat5x5HTML = habitat5x5 ? (() => {
      const isOffline = (typeof window !== 'undefined' && window.POKOPIA_OFFLINE);
      const vid = habitat5x5.vid || habitat5x5.videoId || '';
      const modalHref = isOffline ? (vid ? `assets/videos/5x5/${encodeURIComponent(vid)}.mp4` : '#') : escapeHTML(habitat5x5.url);
      const modalTarget = isOffline ? '' : 'target="_blank" rel="noopener noreferrer"';
      return `
        <div class="pkm-detail-section" style="border-top:1px dashed var(--glass-border); padding-top:0.75rem;">
          <h3 class="pkm-detail-sec-title">
            <span class="pkm-detail-sec-title-icon">🔴</span> 專屬 5x5 棲息地造景教學 (Shorts)
          </h3>
          <div style="margin-top:0.35rem;">
            <a href="${modalHref}" ${modalTarget} class="pkm-modal-habitat-5x5-btn" data-vid="${escapeHTML(vid)}" title="${escapeHTML(habitat5x5.title)}">
              <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              <span>觀看 ${escapeHTML(pkm.name)} 專屬 5x5 造景教學</span>
            </a>
          </div>
        </div>
      `;
    })() : '';

    // 5. 組合注入 Detail Body
    DOM.pkmDetailBody.innerHTML = `
      <!-- 基礎屬性與專長 -->
      <div class="pkm-detail-section">
        <h3 class="pkm-detail-sec-title">
          <span class="pkm-detail-sec-title-icon">⚡</span> 屬性與工作專長
        </h3>
        <div class="pkm-detail-tags-row">
          <span class="tag-badge tag-env" data-env="${escapeHTML(pkm.environment)}" style="font-size:0.8rem; padding:4px 10px;" title="點擊在喜好百科查看「${escapeHTML(pkm.environment)}」營造家具與說明">${escapeHTML(pkm.environment)}</span>
          ${specsHTML}
        </div>
        ${locationControlHTML}
      </div>

      <!-- 官方實機棲息地 -->
      <div class="pkm-detail-section">
        <h3 class="pkm-detail-sec-title">
          <span class="pkm-detail-sec-title-icon">🏡</span> 官方棲息地
        </h3>
        ${habsHTML}
      </div>

      <!-- FancyCharmander 專屬 5x5 棲息地造景 -->
      ${habitat5x5HTML}

      <!-- 核心喜好百科 -->
      <div class="pkm-detail-section">
        <h3 class="pkm-detail-sec-title">
          <span class="pkm-detail-sec-title-icon">❤️</span> 完整喜好百科
        </h3>
        ${tastesHTML || ''}
        ${envsHTML || ''}
        ${thingsHTML || ''}
        ${(!tastesHTML && !envsHTML && !thingsHTML) ? '<div style="color:var(--text-muted); font-size:0.8rem;">尚無特定喜好紀錄</div>' : ''}
      </div>
    `;

    // 6. 綁定詳情卡內的棲息地輪播事件（若為雙棲息地）
    DOM.pkmDetailBody.querySelectorAll('.pkm-hab-arrow-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const carousel = btn.closest('.pkm-table-hab-carousel');
        if (!carousel) return;
        const habs = JSON.parse(carousel.dataset.habs || '[]');
        let idx = parseInt(carousel.dataset.currentIndex || '0', 10);
        if (btn.classList.contains('pkm-hab-prev')) {
          idx = (idx - 1 + habs.length) % habs.length;
        } else {
          idx = (idx + 1) % habs.length;
        }
        carousel.dataset.currentIndex = idx;
        const curHab = habs[idx];
        const img = carousel.querySelector('img');
        const text = carousel.querySelector('.pkm-hab-name-text');
        const thumbEl = carousel.querySelector('.pkm-detail-hab-thumb');
        if (thumbEl) {
          thumbEl.dataset.habId = curHab.id;
          thumbEl.setAttribute('data-fallback-label', `🖼️ ${curHab.name || ''}`);
          thumbEl.title = `${curHab.name}（點擊跳轉棲息地圖鑑）`;
          thumbEl.classList.remove('is-img-error');
        }
        if (img) {
          img.src = curHab.img;
          img.alt = curHab.name;
        }
        if (text) {
          text.textContent = `${curHab.name} (${idx + 1}/${habs.length})`;
        }
      });
    });

    // 詳情卡點選棲息地縮圖關閉 Modal 並跳轉
    DOM.pkmDetailBody.querySelectorAll('.pkm-detail-hab-card, .pkm-detail-hab-thumb').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.pkm-hab-arrow-btn')) return;
        const habId = card.dataset.habId || (card.querySelector('[data-hab-id]') && card.querySelector('[data-hab-id]').dataset.habId);
        if (habId) {
          closePkmDetailModal();
          jumpToHabitat(habId, true, pkm.id);
        }
      });
    });

    // 所在區域即時更換與跳轉
    const selReg = DOM.pkmDetailBody.querySelector('#pkmDetailRegionSelect');
    if (selReg) {
      selReg.addEventListener('change', (e) => {
        const targetRegId = e.target.value;
        setPokemonRegion(pkm.id, targetRegId);
        const gotoBtn = DOM.pkmDetailBody.querySelector('#btnDetailGotoRegion');
        if (gotoBtn) {
          gotoBtn.dataset.regionId = targetRegId !== 'unassigned' ? targetRegId : '';
        }
      });
    }

    const gotoMapBtn = DOM.pkmDetailBody.querySelector('#btnDetailGotoRegion');
    if (gotoMapBtn) {
      gotoMapBtn.addEventListener('click', () => {
        const rId = gotoMapBtn.dataset.regionId;
        navigateToRegion(rId || 'palette_town');
      });
    }

    // 7. 顯示 Modal
    DOM.pkmDetailModal.classList.remove('hidden');
    DOM.pkmDetailBackdrop.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closePkmDetailModal() {
    if (DOM.pkmDetailModal) DOM.pkmDetailModal.classList.add('hidden');
    if (DOM.pkmDetailBackdrop) DOM.pkmDetailBackdrop.classList.add('hidden');
    document.body.style.overflow = '';
  }

  // 暴露全域調度
  window.openPkmDetailModal = openPkmDetailModal;
  window.closePkmDetailModal = closePkmDetailModal;

  // ==========================================================================
  // Preferences & Items Encyclopedia Slide-over Drawer Logic (喜好與物品百科抽屜)
  // ==========================================================================

  // 開啟喜好百科抽屜 (可指定目標分頁與高亮項目)
  function openPrefDrawer(targetTab, highlightItem, fromPkm) {
    const pkm = fromPkm || state.activeDetailPkm;
    const fromTab = state.currentTab;

    // 1. 若當前開著詳情卡片，平滑關閉以完全露出喜好百科
    closePkmDetailModal();
    state.activeDetailPkm = null;

    // 2. 記錄原先頁面的寶可夢卡片歷史狀態與滾動高度，讓上一頁能完美自動叫起與定位
    const currentScroll = window.scrollY || 0;
    if (pkm) {
      try {
        history.replaceState({
          tab: fromTab,
          view: state.currentView,
          modal: 'pokemonDetail',
          pkmId: pkm.id,
          pkmName: pkm.name,
          scrollY: currentScroll
        }, '', window.location.hash);
      } catch (e) {}
    } else {
      try {
        history.replaceState({
          tab: fromTab,
          view: state.currentView,
          scrollY: currentScroll
        }, '', window.location.hash);
      } catch (e) {}
    }

    if (targetTab) {
      state.prefTab = targetTab;
    }
    // 同步分頁按鈕狀態
    document.querySelectorAll('.pref-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.prefTab === state.prefTab);
    });

    // 傳入 skipSync = true，避免 switchTab 內部的 syncNavStateToURLAndStorage 抹殺 modal 狀態！
    switchTab('preferences', true);

    // 明確推入新的歷史項目（pushState）
    const newHash = `#preferences-${state.currentView || 'table'}`;
    try {
      history.pushState({ tab: 'preferences', view: state.currentView }, '', newHash);
    } catch (e) {}

    // 3. 懸浮返回按鈕明確指示返回該寶可夢，並綁定直連資料保險
    if (pkm) {
      showFloatingBackBtn(pkm.name, {
        returnTab: fromTab,
        returnPkmId: pkm.id,
        returnScrollY: currentScroll
      });
    } else if (fromTab && fromTab !== 'preferences') {
      const tabNameMap = {
        habitat: '寶可夢圖鑑',
        habitatCatalog: '棲息地總覽',
        recipe: '料理食譜',
        storage: '儲存庫'
      };
      showFloatingBackBtn(tabNameMap[fromTab] || '上一頁', {
        returnTab: fromTab,
        returnScrollY: currentScroll
      });
    }

    if (highlightItem) {
      setTimeout(() => {
        scrollHighlightItem(highlightItem);
      }, 60);
    }
  }

  // 關閉喜好百科 (返回首頁圖鑑)
  function closePrefDrawer() {
    if (state.currentTab === 'preferences') {
      switchTab('habitat', false);
      hideFloatingBackBtn();
    }
  }

  // 取得寶可夢頭像與資訊對照表 (透過名稱快速取得 icon 與 id)
  function getPokemonInfoMap() {
    const map = {};
    const pokemons = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
    pokemons.forEach(p => {
      // 1. 精確全名匹配（優先權最高，包含形態如「無殼海兔（西海）」、「米立龍（下垂）」）
      map[p.name] = {
        id: p.id,
        name: p.name,
        sprite: p.sprite || FALLBACK_SPRITE
      };
      // 2. 去括號基礎名備援（如查詢「無殼海兔」亦能匹配頭像與 ID）
      const baseName = p.name.replace(/（.*?）|\(.*?\)/g, '').trim();
      if (baseName && !map[baseName]) {
        map[baseName] = {
          id: p.id,
          name: p.name,
          sprite: p.sprite || FALLBACK_SPRITE
        };
      }
    });
    return map;
  }

  // 渲染百科抽屜主內容
  function renderPrefDrawerContent(highlightItem) {
    if (!DOM.prefDrawerBody) return;
    const db = window.POKOPIA_PREFERENCES_DB || (typeof POKOPIA_PREFERENCES_DB !== 'undefined' ? POKOPIA_PREFERENCES_DB : null);
    if (!db) {
      DOM.prefDrawerBody.innerHTML = '<div style="padding:24px; text-align:center; color:#94a3b8;">喜好資料庫載入中...</div>';
      setTimeout(() => {
        const retryDb = window.POKOPIA_PREFERENCES_DB || (typeof POKOPIA_PREFERENCES_DB !== 'undefined' ? POKOPIA_PREFERENCES_DB : null);
        if (retryDb && DOM.prefDrawer && !DOM.prefDrawer.classList.contains('closed')) {
          renderPrefDrawerContent(highlightItem);
        }
      }, 250);
      return;
    }

    const query = (state.prefSearch || '').trim().toLowerCase();
    const pkmMap = getPokemonInfoMap();

    if (state.prefTab === 'tastes') {
      renderPrefDrawerTastes(db.tastes || [], query, pkmMap, highlightItem, db);
    } else if (state.prefTab === 'environments') {
      renderPrefDrawerEnvironments(db.environments || [], query, pkmMap, highlightItem, db);
    } else if (state.prefTab === 'things') {
      renderPrefDrawerThings(db.things || [], query, pkmMap, highlightItem, db);
    } else if (state.prefTab === 'items') {
      renderPrefDrawerItems(db.items || {}, query, highlightItem, db);
    }
  }

  // 輔助函式：渲染純圖片圖標道具格 (帶 Tooltip 與連動跳轉能力)
  function renderPrefItemSlot(itemName, db) {
    let iconUrl = (db && db.itemIcons && db.itemIcons[itemName]) || '';
    if (!iconUrl && db && db.itemIcons) {
      const norm1 = itemName.replace(/\(/g, '（').replace(/\)/g, '）');
      const norm2 = itemName.replace(/（/g, '(').replace(/）/g, ')');
      const norm3 = itemName.replace(/台/g, '檯');
      const norm4 = itemName.replace(/檯/g, '台');
      iconUrl = db.itemIcons[norm1] || db.itemIcons[norm2] || db.itemIcons[norm3] || db.itemIcons[norm4] || '';
      if (!iconUrl && (itemName.startsWith('♪') || itemName.startsWith('♪♪'))) {
        iconUrl = 'assets/item_sprites/60px-Bag_CD（紅／綠）_Pokopia_Sprite.png';
      }
    }
    const safeName = escapeHTML(itemName);
    if (iconUrl) {
      return `
        <button class="pref-item-slot" data-item-name="${safeName}" data-tooltip="${safeName}" title="${safeName}">
          <img decoding="async" class="pref-item-slot-img" src="${iconUrl}" alt="${safeName}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
          <span class="pref-item-slot-fallback" style="display:none;">${safeName.slice(0, 2)}</span>
        </button>
      `;
    } else {
      return `
        <button class="pref-item-slot" data-item-name="${safeName}" data-tooltip="${safeName}" title="${safeName}">
          <span class="pref-item-slot-fallback">${safeName.slice(0, 2)}</span>
        </button>
      `;
    }
  }

  // 輔助函式：渲染純圖片圖標寶可夢格 (42x42px 純圖片無文字，同道具格規格)
  function renderPrefPokemonSlot(pName, pkmMap) {
    const info = (pkmMap && pkmMap[pName]) || { id: '', sprite: FALLBACK_SPRITE };
    const safeName = escapeHTML(pName);
    return `
      <button class="pref-pkm-slot" data-pkm-name="${safeName}" data-pkm-id="${info.id}" data-tooltip="${safeName}" title="${safeName}">
        <img decoding="async" class="pref-pkm-slot-img" src="${info.sprite}" alt="${safeName}" loading="lazy" onerror="this.src='${FALLBACK_SPRITE}'">
      </button>
    `;
  }

  // 輔助函式：判斷物品是否為料理或食材，若是則智慧導向料理食譜分頁並定位/反查
  function navigateItemToRecipe(itemName) {
    if (!itemName) return false;
    const cleanName = itemName.trim();
    const recipeDb = window.POKOPIA_RECIPES_DB || [];
    if (recipeDb.length === 0) return false;

    const curScroll = window.scrollY || 0;
    const fromTab = state.currentTab || 'preferences';
    const fromPrefTab = state.prefTab;

    // 1. 優先精確/包含匹配 34 道料理成品
    const recipe = recipeDb.find(r => r.name === cleanName || r.name.includes(cleanName) || cleanName.includes(r.name));
    if (recipe) {
      try {
        history.replaceState({
          tab: fromTab,
          view: state.currentView,
          prefTab: fromPrefTab,
          highlightItem: cleanName,
          scrollY: curScroll
        }, '', window.location.hash);
      } catch (e) {}

      closePrefDrawer();
      switchTab('recipe', true);
      pushNavHistory({ tab: 'recipe', recipeName: recipe.name });
      if (window.RecipeModule && window.RecipeModule.scrollToRecipe) {
        window.RecipeModule.scrollToRecipe(recipe.name);
      }
      showFloatingBackBtn('喜好百科', {
        returnTab: 'preferences',
        returnPrefTab: fromPrefTab,
        returnHighlightItem: cleanName,
        returnScrollY: curScroll
      });
      return true;
    }

    // 2. 次要匹配食譜中所使用的原料食材 (如 蘋野果, 辣味草, 小麥 等)
    const isIngredient = recipeDb.some(r => r.ingredients && r.ingredients.some(ig => ig.name === cleanName || ig.name.includes(cleanName) || cleanName.includes(ig.name)));
    if (isIngredient) {
      try {
        history.replaceState({
          tab: fromTab,
          view: state.currentView,
          prefTab: fromPrefTab,
          highlightItem: cleanName,
          scrollY: curScroll
        }, '', window.location.hash);
      } catch (e) {}

      closePrefDrawer();
      switchTab('recipe', true);
      pushNavHistory({ tab: 'recipe', ingredient: cleanName });
      if (window.RecipeModule && window.RecipeModule.filterByIngredient) {
        window.RecipeModule.filterByIngredient(cleanName);
      }
      showFloatingBackBtn('喜好百科', {
        returnTab: 'preferences',
        returnPrefTab: fromPrefTab,
        returnHighlightItem: cleanName,
        returnScrollY: curScroll
      });
      return true;
    }

    return false;
  }

  // 輔助函式：道具與寶可夢事件由父層事件委派接管 (相容保留函式簽章)
  function bindPrefDrawerItemSlots(db) {}

  // 渲染分頁 1：喜歡的口味
  function renderPrefDrawerTastes(tastes, query, pkmMap, highlightItem, db) {
    const filtered = tastes.filter(t => {
      if (!query) return true;
      const haystack = (t.name + ' ' + (t.foods || []).join(' ') + ' ' + (t.snorlaxEffect || '') + ' ' + (t.pokemon || []).join(' ')).toLowerCase();
      return haystack.includes(query);
    });

    if (filtered.length === 0) {
      DOM.prefDrawerBody.innerHTML = '<div style="padding:30px; text-align:center; color:#94a3b8;">無符合條件的口味項目</div>';
      return;
    }

    let html = filtered.map(t => {
      const isTarget = highlightItem && (t.name === highlightItem || t.name.includes(highlightItem));
      
      // 卡比獸等級食物純圖片網格
      let snorlaxLevelsHTML = '';
      if (t.snorlaxLevels) {
        snorlaxLevelsHTML = Object.entries(t.snorlaxLevels).map(([lvl, foods]) => {
          const slots = foods.map(f => renderPrefItemSlot(f, db)).join('');
          return `
            <div style="margin-bottom:8px;">
              <strong style="font-size:0.78rem; display:block; margin-bottom:4px; color:#475569;">${escapeHTML(lvl)}：</strong>
              <div class="pref-item-grid">${slots}</div>
            </div>
          `;
        }).join('');
      }

      // 包含食物純圖片道具格 (無文字干擾)
      const foodsGridHTML = (t.foods && t.foods.length > 0)
        ? `<div class="pref-item-grid">${t.foods.map(f => renderPrefItemSlot(f, db)).join('')}</div>`
        : '';

      // 喜歡的寶可夢純圖片方格 (與物品方格完全一致)
      const pkmSlotsHTML = (t.pokemon || []).map(pName => renderPrefPokemonSlot(pName, pkmMap)).join('');

      return `
        <div class="pref-card ${isTarget ? 'highlight-target' : ''}" data-name="${escapeHTML(t.name)}">
          <div class="pref-card-header">
            <div class="pref-card-title">
              <span class="pref-pill pref-pill-taste" data-fav="${escapeHTML(t.name)}" style="font-size:0.95rem; font-weight:700;">${escapeHTML(t.name)}</span>
            </div>
            <span class="pref-card-badge">${(t.pokemon || []).length} 隻寶可夢喜愛</span>
          </div>

          <!-- 供奉苔卡比獸效果 -->
          ${t.snorlaxEffect ? `
            <div class="pref-snorlax-box">
              <div class="pref-snorlax-title">🥣 供奉苔卡比獸效果</div>
              <div style="margin-bottom:6px;">${escapeHTML(t.snorlaxEffect)}</div>
              ${snorlaxLevelsHTML ? `<div class="pref-snorlax-levels">${snorlaxLevelsHTML}</div>` : ''}
            </div>
          ` : ''}

          <!-- 喜愛的食物 (純圖片道具方格) -->
          ${foodsGridHTML ? `
            <div class="pref-section-subtitle">
              <span>🍎 包含食物 (${t.foods.length}種，點擊圖標查閱物品說明)</span>
            </div>
            ${foodsGridHTML}
          ` : ''}

          <!-- 喜愛的寶可夢 (純圖片方格，同物品道具欄規格) -->
          <div class="pref-section-subtitle" style="margin-top:12px;">
            <span>🐾 喜歡此口味的寶可夢 (${(t.pokemon || []).length}隻)</span>
          </div>
          <div class="pref-item-grid">${pkmSlotsHTML || '<span style="color:#94a3b8; font-size:0.8rem;">無特定喜好寶可夢</span>'}</div>
        </div>
      `;
    }).join('');

    DOM.prefDrawerBody.innerHTML = html;
    bindPrefDrawerPokemonChips();
    bindPrefDrawerItemSlots(db);
    scrollHighlightItem(highlightItem);
  }

  // 渲染分頁 2：喜歡的環境
  function renderPrefDrawerEnvironments(envs, query, pkmMap, highlightItem, db) {
    const filtered = envs.filter(e => {
      if (!query) return true;
      const haystack = (e.name + ' ' + (e.dimension || '') + ' ' + (e.items || []).join(' ') + ' ' + (e.pokemon || []).join(' ')).toLowerCase();
      // 同義詞支援：輸入「昏暗」亦能即時命中「🌙 黑暗」
      if (query.includes('昏暗') && (e.name.includes('黑暗') || haystack.includes('黑暗'))) return true;
      return haystack.includes(query);
    });

    if (filtered.length === 0) {
      DOM.prefDrawerBody.innerHTML = '<div style="padding:30px; text-align:center; color:#94a3b8;">無符合條件的環境項目</div>';
      return;
    }

    const envIcons = {
      '明亮': '☀️',
      '溫暖': '🔥',
      '潮濕': '💧',
      '乾燥': '🌵',
      '涼爽': '❄️',
      '🌙 黑暗': '🌙',
      '黑暗': '🌙'
    };
    const dimIcons = { '亮度': '☀️', '溫度': '🔥', '滋潤度': '💧' };

    let html = filtered.map(e => {
      const isTarget = highlightItem && (e.name === highlightItem || e.name.includes(highlightItem));
      const hasLeadingEmoji = /^[^\u4e00-\u9fa5a-zA-Z0-9]/.test(e.name.trim());
      const icon = hasLeadingEmoji ? '' : (envIcons[e.name] || dimIcons[e.dimension] || '🌐');
      const titleDisplay = icon ? `${icon} ${escapeHTML(e.name)}` : escapeHTML(e.name);

      // 營造環境的純圖片道具方格 (無文字干擾)
      const itemsGridHTML = (e.items && e.items.length > 0)
        ? `<div class="pref-item-grid">${e.items.map(it => renderPrefItemSlot(it, db)).join('')}</div>`
        : '';

      // 喜歡的寶可夢純圖片方格 (與物品方格完全一致)
      const pkmSlotsHTML = (e.pokemon || []).map(pName => renderPrefPokemonSlot(pName, pkmMap)).join('');

      return `
        <div class="pref-card ${isTarget ? 'highlight-target' : ''}" data-name="${escapeHTML(e.name)}">
          <div class="pref-card-header">
            <div class="pref-card-title">
              <span>${titleDisplay}</span>
            </div>
            <span class="pref-card-badge">${escapeHTML(e.dimension || '環境維度')} ‧ ${(e.pokemon || []).length} 隻寶可夢在意</span>
          </div>

          <!-- 改善/營造環境的物品與家具 (純圖片道具方格) -->
          ${itemsGridHTML ? `
            <div class="pref-section-subtitle">
              <span>🪑 營造此環境的物品與家具 (${e.items.length}種，點擊圖標查閱說明)</span>
            </div>
            ${itemsGridHTML}
          ` : ''}

          <!-- 喜愛的寶可夢 (純圖片方格，同物品道具欄規格) -->
          <div class="pref-section-subtitle" style="margin-top:12px;">
            <span>🐾 喜歡此環境的寶可夢 (${(e.pokemon || []).length}隻)</span>
          </div>
          <div class="pref-item-grid">${pkmSlotsHTML || '<span style="color:#94a3b8; font-size:0.8rem;">無特定寶可夢</span>'}</div>
        </div>
      `;
    }).join('');

    DOM.prefDrawerBody.innerHTML = html;
    bindPrefDrawerPokemonChips();
    bindPrefDrawerItemSlots(db);
    scrollHighlightItem(highlightItem);
  }

  // 渲染分頁 3：喜歡的東西 (風格特徵)
  function renderPrefDrawerThings(things, query, pkmMap, highlightItem, db) {
    const filtered = things.filter(th => {
      if (!query) return true;
      const haystack = (th.name + ' ' + (th.items || []).join(' ') + ' ' + (th.pokemon || []).join(' ')).toLowerCase();
      return haystack.includes(query);
    });

    if (filtered.length === 0) {
      DOM.prefDrawerBody.innerHTML = '<div style="padding:30px; text-align:center; color:#94a3b8;">無符合條件的特徵風格</div>';
      return;
    }

    let html = filtered.map(th => {
      const isTarget = highlightItem && (th.name === highlightItem || th.name.includes(highlightItem));

      // 代表物品與家具純圖片道具方格 (無文字干擾)
      const itemsGridHTML = (th.items && th.items.length > 0)
        ? `<div class="pref-item-grid">${th.items.map(it => renderPrefItemSlot(it, db)).join('')}</div>`
        : '';

      // 喜歡的寶可夢純圖片方格 (與物品方格完全一致)
      const pkmSlotsHTML = (th.pokemon || []).map(pName => renderPrefPokemonSlot(pName, pkmMap)).join('');

      return `
        <div class="pref-card ${isTarget ? 'highlight-target' : ''}" data-name="${escapeHTML(th.name)}">
          <div class="pref-card-header">
            <div class="pref-card-title">
              <span class="pref-pill pref-pill-thing" style="font-size:0.95rem; font-weight:700;">${escapeHTML(th.name)}</span>
            </div>
            <span class="pref-card-badge">${(th.items || []).length} 種代表物品 ‧ ${(th.pokemon || []).length} 隻寶可夢喜愛</span>
          </div>

          <!-- 代表物品與家具 (純圖片道具方格) -->
          ${itemsGridHTML ? `
            <div class="pref-section-subtitle">
              <span>📦 代表物品與家具 (${th.items.length}種，點擊圖標查閱說明)</span>
            </div>
            ${itemsGridHTML}
          ` : ''}

          <!-- 喜愛的寶可夢 (純圖片方格，同物品道具欄規格) -->
          <div class="pref-section-subtitle" style="margin-top:12px;">
            <span>🐾 喜歡此風格的寶可夢 (${(th.pokemon || []).length}隻)</span>
          </div>
          <div class="pref-item-grid">${pkmSlotsHTML || '<span style="color:#94a3b8; font-size:0.8rem;">無特定喜好寶可夢</span>'}</div>
        </div>
      `;
    }).join('');

    DOM.prefDrawerBody.innerHTML = html;
    bindPrefDrawerPokemonChips();
    bindPrefDrawerItemSlots(db);
    scrollHighlightItem(highlightItem);
  }

  // 渲染分頁 4：官方 16 大分類物品列表 (展示官方 Sprite 圖標與中英雙語搜尋)
  function renderPrefDrawerItems(itemsByCat, query, highlightItem, db) {
    const activeDb = db || window.POKOPIA_PREFERENCES_DB || (typeof POKOPIA_PREFERENCES_DB !== 'undefined' ? POKOPIA_PREFERENCES_DB : null);
    const cats = Object.keys(itemsByCat);
    if (!state.prefItemCat || (!itemsByCat[state.prefItemCat] && state.prefItemCat !== 'all')) {
      state.prefItemCat = cats[0] || '材料';
    }

    // 分類按鈕列
    let catButtonsHTML = `
      <div class="pref-items-cats">
        <button class="pref-cat-filter-btn ${state.prefItemCat === 'all' ? 'active' : ''}" data-cat="all">全部</button>
        ${cats.map(cat => `
          <button class="pref-cat-filter-btn ${state.prefItemCat === cat ? 'active' : ''}" data-cat="${escapeHTML(cat)}">
            ${escapeHTML(cat)} (${(itemsByCat[cat] || []).length})
          </button>
        `).join('')}
      </div>
    `;

    // 收集要顯示的物品
    let list = [];
    if (state.prefItemCat === 'all') {
      cats.forEach(c => {
        (itemsByCat[c] || []).forEach(it => {
          list.push({ ...it, category: c });
        });
      });
    } else {
      list = (itemsByCat[state.prefItemCat] || []).map(it => ({ ...it, category: state.prefItemCat }));
    }

    if (query) {
      list = list.filter(it => {
        return (
          (it.name && it.name.toLowerCase().includes(query)) ||
          (it.en && it.en.toLowerCase().includes(query)) ||
          (it.description && it.description.toLowerCase().includes(query)) ||
          (it.tag && it.tag.toLowerCase().includes(query))
        );
      });
    }

    let itemsHTML = '';
    if (list.length === 0) {
      itemsHTML = '<div style="padding:20px; text-align:center; color:#94a3b8;">無符合條件的物品</div>';
    } else {
      itemsHTML = list.map(it => {
        const isTarget = highlightItem && (it.name === highlightItem || it.name.includes(highlightItem));
        const iconUrl = it.icon || (activeDb && activeDb.itemIcons && activeDb.itemIcons[it.name]) || '';
        const iconHTML = iconUrl ? `
          <div class="pref-item-row-icon">
            <img decoding="async" src="${iconUrl}" alt="${escapeHTML(it.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.style.display='none';">
          </div>
        ` : '';

        // 清洗與渲染官方 5 款特徵標籤小圖示
        const cleanTag = (it.tag || '').replace(/\[\[.*?\]\]/g, '').trim();
        const tagIcons = {
          '食物': 'assets/tag_icons/food.png',
          '裝飾': 'assets/tag_icons/decor.png',
          '休憩': 'assets/tag_icons/rest.png',
          '玩具': 'assets/tag_icons/toy.png',
          '道路': 'assets/tag_icons/road.png'
        };
        const tagIconSrc = tagIcons[cleanTag];
        let tagBadgeHTML = '';
        // 僅當具備官方特徵圖案時才渲染標籤，沒有圖案的標籤徹底拿掉
        if (cleanTag && tagIconSrc) {
          tagBadgeHTML = `
            <span class="pref-card-badge pref-tag-badge" title="特徵標籤：${escapeHTML(cleanTag)}">
              <img decoding="async" src="${tagIconSrc}" class="pref-tag-icon" alt="${escapeHTML(cleanTag)}" loading="lazy">
              <span>${escapeHTML(cleanTag)}</span>
            </span>
          `;
        }

        // 若為料理成品或食譜原料，標註可前往料理食譜
        const isFoodOrIngredient = window.POKOPIA_RECIPES_DB && (
          window.POKOPIA_RECIPES_DB.some(r => r.name === it.name) ||
          window.POKOPIA_RECIPES_DB.some(r => r.ingredients && r.ingredients.some(ig => ig.name === it.name)) ||
          cleanTag === '食物'
        );
        const recipeBadgeHTML = isFoodOrIngredient ? `
          <span class="pref-card-badge" style="background:#fef3c7; color:#92400e; border:1px solid #fde68a; font-size:0.72rem; display:inline-flex; align-items:center; gap:2px;" title="點擊前往料理食譜並定位">
            <span>🍽️</span>
            <span>食譜</span>
          </span>
        ` : '';

        return `
          <div class="pref-item-row ${isTarget ? 'pref-item-highlight' : ''} ${isFoodOrIngredient ? 'is-recipe-link' : ''}" data-name="${escapeHTML(it.name)}" ${isFoodOrIngredient ? 'title="點擊導向料理食譜頁面"' : ''}>
            <div class="pref-item-row-header">
              <div class="pref-item-row-main">
                ${iconHTML}
                <span class="pref-item-name">${escapeHTML(it.name)}</span>
              </div>
              <div style="display:flex; gap:6px; align-items:center;">
                ${recipeBadgeHTML}
                ${tagBadgeHTML}
              </div>
            </div>
            ${it.description ? `<div class="pref-item-desc" style="margin-top:4px;">${escapeHTML(it.description)}</div>` : ''}
          </div>
        `;
      }).join('');
    }

    DOM.prefDrawerBody.innerHTML = catButtonsHTML + `<div style="margin-top:10px;">${itemsHTML}</div>`;

    // 綁定食物/食材項目點擊導向料理食譜事件
    DOM.prefDrawerBody.querySelectorAll('.pref-item-row.is-recipe-link').forEach(row => {
      row.addEventListener('click', (e) => {
        const itemName = row.dataset.name;
        if (itemName && navigateItemToRecipe(itemName)) {
          e.stopPropagation();
        }
      });
    });

    // 綁定分類切換事件
    DOM.prefDrawerBody.querySelectorAll('.pref-cat-filter-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.prefItemCat = btn.dataset.cat;
        renderPrefDrawerItems(itemsByCat, (state.prefSearch || '').trim().toLowerCase(), null, activeDb);
      });
    });

    scrollHighlightItem(highlightItem);
  }

  // 滾動至高亮項目 (精確定位並觸發平滑滾動與光暈動畫)
  function scrollHighlightItem(highlightItem) {
    if (!highlightItem || !DOM.prefDrawerBody) return;
    setTimeout(() => {
      const target = DOM.prefDrawerBody.querySelector(`[data-name="${highlightItem}"]`) ||
                     DOM.prefDrawerBody.querySelector(`[data-name*="${highlightItem}"]`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.remove('pref-item-highlight');
        void target.offsetWidth; // 強制重繪以重播動畫
        target.classList.add('pref-item-highlight');
      }
    }, 120);
  }

  // 綁定抽屜內點擊寶可夢跳轉事件 (由父層事件委派接管，保留相容函式)
  function bindPrefDrawerPokemonChips() {}

  // 手機進階篩選抽屜控制與 Badge 計算
  function updateFilterBadge() {
    let count = 0;
    if (state.selectedEnvFilter && state.selectedEnvFilter !== 'env-all') count++;
    if (state.selectedUnlockFilter && state.selectedUnlockFilter !== 'all') count++;
    if (state.currentTab === 'habitat') {
      if (state.selectedSpecialtyFilter && state.selectedSpecialtyFilter !== 'all') count++;
      if (state.selectedPkmCategory && state.selectedPkmCategory !== 'all') count++;
    } else if (state.currentTab === 'habitatCatalog') {
      if (state.selectedHabCategory && state.selectedHabCategory !== 'all') count++;
    }
    if (DOM.filterActiveBadge) {
      if (count > 0) {
        DOM.filterActiveBadge.textContent = count;
        DOM.filterActiveBadge.classList.remove('hidden');
      } else {
        DOM.filterActiveBadge.textContent = '0';
        DOM.filterActiveBadge.classList.add('hidden');
      }
    }
  }

  function openMobileFilterDrawer() {}
  function closeMobileFilterDrawer() {}

  function resetAllFilters() {
    state.selectedEnvFilter = 'env-all';
    state.selectedSpecialtyFilter = 'all';
    state.selectedUnlockFilter = 'all';
    state.selectedRegionFilter = 'all';
    state.selectedPkmCategory = 'all';
    state.selectedHabCategory = 'all';
    if (DOM.envFilter) DOM.envFilter.value = 'env-all';
    if (DOM.specialtyFilter) DOM.specialtyFilter.value = 'all';
    if (DOM.unlockFilter) DOM.unlockFilter.value = 'all';
    if (DOM.regionFilter) DOM.regionFilter.value = 'all';
    if (DOM.categoryFilter) DOM.categoryFilter.value = 'all';
    renderAll();
  }

  // Helper: HTML Escaper
  function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, function (m) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      }[m];
    });
  }

  // ==========================================================================
  // 地區地圖與世界觀指南 (Region Map & World Guide)
  // ==========================================================================

  function ensureAllRegionKeys(assignments) {
    const out = (assignments && typeof assignments === 'object') ? assignments : {};
    const regData = (window.POKOPIA_REGION_DATA && window.POKOPIA_REGION_DATA.regions) || [];
    const assignedElsewhere = new Set();
    Object.values(out).forEach(list => {
      if (Array.isArray(list)) list.forEach(id => assignedElsewhere.add(id));
    });
    regData.forEach(r => {
      if (!Array.isArray(out[r.id])) {
        out[r.id] = (r.defaultPokemonIds || []).filter(id => !assignedElsewhere.has(id));
      }
    });
    return out;
  }

  function getRegionAssignments() {
    if (!state.regionAssignments || typeof state.regionAssignments !== 'object') {
      state.regionAssignments = ensureAllRegionKeys({});
      saveRegionAssignments();
    } else {
      const regData = (window.POKOPIA_REGION_DATA && window.POKOPIA_REGION_DATA.regions) || [];
      const hasMissing = regData.some(r => !Array.isArray(state.regionAssignments[r.id]));
      if (hasMissing) {
        ensureAllRegionKeys(state.regionAssignments);
        saveRegionAssignments();
      }
    }
    return state.regionAssignments;
  }

  function saveRegionAssignments() {
    try {
      localStorage.setItem('pokopia_region_assignments', JSON.stringify(state.regionAssignments));
    } catch (e) {}

    // 若已登入 Google，自動觸發雲端 Firestore 防抖上傳
    const fb = window.PokopiaFirebase;
    if (fb && typeof fb.getCurrentUser === 'function') {
      const user = fb.getCurrentUser();
      if (user) {
        const snapshot = {
          catChecked:        state.catChecked        || {},
          pkmChecked:        state.pkmChecked        || {},
          pkmBuilt:          state.pkmBuilt          || {},
          habChecked:        state.habChecked        || {},
          benchOverrides:    state.benchOverrides    || {},
          autoFarmChecked:   state.autoFarmChecked   || {},
          humanRecordsChecked: state.humanRecordsChecked || {},
          matchmakerGroups:  state.matchmakerGroups  || [],
          customBoxes:       state.customBoxes       || [],
          regionAssignments: state.regionAssignments || {}
        };
        if (typeof fb.debouncedSave === 'function') {
          fb.debouncedSave(user.uid, snapshot);
        }
      }
    }
  }

  // 取得寶可夢當前所在區域（單一歸屬互斥：全站唯一或 null）
  function getPokemonCurrentRegion(pkmId) {
    if (!pkmId) return null;
    const assignments = getRegionAssignments();
    const regData = (window.POKOPIA_REGION_DATA && window.POKOPIA_REGION_DATA.regions) || [];
    for (const reg of regData) {
      const list = assignments[reg.id] || [];
      if (list.includes(pkmId)) {
        return {
          regionId: reg.id,
          regionName: reg.name,
          themeColor: reg.themeColor || '#6366f1',
          badgeText: reg.badgeText || ''
        };
      }
    }
    return null;
  }

  // 設定寶可夢區域（若 targetRegionId 為空或 'unassigned' 則設為未安置；否則移出其他所有區域並加入目標區域）
  function setPokemonRegion(pkmId, targetRegionId) {
    if (!pkmId) return;
    const assignments = getRegionAssignments();
    
    // 1. 先從所有區域中移出，確保單一歸屬互斥！
    Object.keys(assignments).forEach(rId => {
      assignments[rId] = (assignments[rId] || []).filter(id => id !== pkmId);
    });

    // 2. 若指定了目標區域，加入目標區域
    if (targetRegionId && targetRegionId !== 'unassigned') {
      if (!assignments[targetRegionId]) assignments[targetRegionId] = [];
      if (!assignments[targetRegionId].includes(pkmId)) {
        assignments[targetRegionId].push(pkmId);
      }
    }

    saveRegionAssignments();

    // 3. 根據當前分頁即時更新畫面
    if (state.currentTab === 'regionMap') {
      renderRegionMap();
    } else if (state.currentTab === 'habitat') {
      renderHabitatView();
    }
  }

  // 跨頁跳轉至指定地區地圖卡片並高亮
  function navigateToRegion(regionId) {
    if (DOM.pkmDetailModal && !DOM.pkmDetailModal.classList.contains('hidden')) {
      closePkmDetailModal();
    }
    switchTab('regionMap');
    if (regionId) {
      setTimeout(() => {
        const targetEl = document.getElementById(`regionCard_${regionId}`);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          targetEl.classList.add('reg-card-highlight-pulse');
          setTimeout(() => targetEl.classList.remove('reg-card-highlight-pulse'), 1600);
        }
      }, 100);
    }
  }

  function renderRegionMap() {
    if (!DOM.regionMapContainer) return;
    const regionData = window.POKOPIA_REGION_DATA;
    if (!regionData) {
      DOM.regionMapContainer.innerHTML = '<p class="error-text">地區地圖資料尚未載入。</p>';
      return;
    }

    const assignments = getRegionAssignments();
    const pkmMap = new Map();
    (window.POKOPIA_DATA.pokemons || []).forEach(p => pkmMap.set(p.id, p));

    // 5 大區域卡片列表 (Regions Cards Flow)
    const regionsHTML = (regionData.regions || []).map(reg => {
      const pkmIds = assignments[reg.id] || [];
      const assignedPokemons = pkmIds.map(id => pkmMap.get(id)).filter(Boolean);

      const pkmRosterHTML = assignedPokemons.map(pkm => {
        const isUnlocked = !!(state.pkmChecked && state.pkmChecked[pkm.id]);
        return `
          <div class="reg-pkm-slot" data-pkm-id="${pkm.id}">
            <button class="reg-pkm-remove-btn" data-region-id="${reg.id}" data-pkm-id="${pkm.id}" title="從此區域移除">✕</button>
            <div class="reg-pkm-avatar-wrap" data-pkm-id="${pkm.id}" title="點擊查看 ${escapeHTML(pkm.name)} 完整百科">
              <img decoding="async" src="${pkm.sprite}" alt="${escapeHTML(pkm.name)}" onerror="this.src='${FALLBACK_SPRITE}'" loading="lazy">
              ${isUnlocked ? '<span class="reg-pkm-unlocked-badge" title="已解鎖">✔</span>' : ''}
            </div>
            <div class="reg-pkm-name" data-pkm-id="${pkm.id}" title="點擊查看 ${escapeHTML(pkm.name)} 完整百科">${escapeHTML(pkm.name)}</div>
          </div>
        `;
      }).join('');

      const landmarksHTML = (reg.keyLandmarks || []).map(lm => `
        <span class="reg-landmark-pill">${escapeHTML(lm)}</span>
      `).join('');

      const extraImageHTML = reg.extraImage ? `
        <button class="reg-map-thumb-btn" data-img="${reg.extraImage}" data-caption="<strong>${escapeHTML(reg.name)}</strong> - 遇見傳說寶可夢【蓋歐卡】深海出沒位置">
          <img decoding="async" src="${reg.extraImage}" alt="${escapeHTML(reg.name)} 蓋歐卡出沒" loading="lazy">
          <span class="reg-map-thumb-overlay">🌊 蓋歐卡出沒點 ↗</span>
        </button>
      ` : '';

      const viewAllMapBtnHTML = reg.id === 'palette_town' ? `
        <div class="reg-hub-map-preview-btn-wrap">
          <button class="reg-btn-view-all-map" id="btnViewAllMapModal" title="點擊檢視 4 大區域連通高解析大地圖">
            🗺️ 檢視全域連通大圖
          </button>
        </div>
      ` : '';

      return `
        <div class="reg-region-card" id="regionCard_${reg.id}" style="--region-theme: ${reg.themeColor};">
          <div class="reg-card-header">
            <div class="reg-header-titles">
              <div class="reg-badge-row">
                <span class="reg-theme-badge" style="background: ${reg.themeColor}22; color: ${reg.themeColor}; border: 1px solid ${reg.themeColor}44;">
                  ${escapeHTML(reg.badgeText)}
                </span>
                <span class="reg-kanto-pill">${escapeHTML(reg.kantoOrigin)}</span>
              </div>
              <h3 class="reg-name">${escapeHTML(reg.name)} <span class="reg-name-en">${escapeHTML(reg.nameEn)}</span></h3>
            </div>
            <div class="reg-header-highlight-row">
              <div class="reg-header-highlight">${escapeHTML(reg.highlightTitle)}</div>
              ${viewAllMapBtnHTML}
            </div>
          </div>

          <div class="reg-card-body">
            <div class="reg-desc-box">
              <div class="reg-desc-story">${escapeHTML(reg.story)}</div>
              <div class="reg-desc-mission">
                <strong>🎯 核心任務與使命：</strong>
                <span>${escapeHTML(reg.mission)}</span>
              </div>
              <div class="reg-landmarks-wrap">
                <strong>📍 關鍵地標與設施：</strong>
                <div class="reg-landmarks-list">${landmarksHTML}</div>
              </div>
            </div>

            <div class="reg-map-preview-col">
              <button class="reg-map-thumb-btn" data-img="${reg.mapImage}" data-caption="<strong>${escapeHTML(reg.name)}</strong> - 高解析全景地圖">
                <img decoding="async" src="${reg.mapImage}" alt="${escapeHTML(reg.name)} 地圖" loading="lazy">
                <span class="reg-map-thumb-overlay">🔍 點擊查看大圖 ↗</span>
              </button>
              ${extraImageHTML}
            </div>
          </div>

          <!-- 區域寶可夢自訂放置展台 -->
          <div class="reg-roster-section">
            <div class="reg-roster-header">
              <div class="reg-roster-title">
                <span>🐾 該地區放置的寶可夢夥伴</span>
                <span class="reg-roster-count" id="regRosterCount_${reg.id}">${assignedPokemons.length} 隻</span>
              </div>
              <button class="reg-btn-assign" data-region-id="${reg.id}" title="從 367 筆寶可夢中選擇並指派到此地區">
                ➕ 配置寶可夢
              </button>
            </div>
            <div class="reg-roster-grid" id="regRosterGrid_${reg.id}">
              ${pkmRosterHTML || '<div class="reg-roster-empty">尚未配置任何寶可夢，點擊上方「➕ 配置寶可夢」進行安排！</div>'}
            </div>
          </div>
        </div>
      `;
    }).join('');

    DOM.regionMapContainer.innerHTML = `
      <div class="reg-page-layout">
        <div class="reg-cards-list">
          ${regionsHTML}
        </div>
      </div>
    `;

    bindRegionMapInteractions();
  }

  function bindRegionMapInteractions() {
    if (!DOM.regionMapContainer) return;

    // 檢視全圖大圖
    const btnAll = DOM.regionMapContainer.querySelector('#btnViewAllMapModal');
    if (btnAll) {
      btnAll.addEventListener('click', () => {
        openLightbox('assets/maps/map_all.jpg', 'Pokopia 4 大世界區域連通關係全貌 (空空鎮、空島、海邊、山地、荒野)');
      });
    }

    // 縮圖放大點擊
    DOM.regionMapContainer.querySelectorAll('.reg-map-thumb-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const img = btn.getAttribute('data-img');
        const caption = btn.getAttribute('data-caption') || '';
        if (img) openLightbox(img, caption);
      });
    });

    // 寶可夢頭像點擊查看百科
    DOM.regionMapContainer.querySelectorAll('.reg-pkm-avatar-wrap, .reg-pkm-name').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const pkmId = el.getAttribute('data-pkm-id');
        if (pkmId && typeof openPkmDetailModal === 'function') {
          openPkmDetailModal(pkmId);
        }
      });
    });

    // 移除寶可夢按鈕
    DOM.regionMapContainer.querySelectorAll('.reg-pkm-remove-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const regId = btn.getAttribute('data-region-id');
        const pkmId = btn.getAttribute('data-pkm-id');
        if (regId && pkmId) {
          removePokemonFromRegion(regId, pkmId);
        }
      });
    });

    // 開啟指派彈窗
    DOM.regionMapContainer.querySelectorAll('.reg-btn-assign').forEach(btn => {
      btn.addEventListener('click', () => {
        const regId = btn.getAttribute('data-region-id');
        if (regId) openRegionAssignModal(regId);
      });
    });
  }

  function removePokemonFromRegion(regionId, pkmId) {
    setPokemonRegion(pkmId, null);
  }

  function addPokemonToRegion(regionId, pkmId) {
    setPokemonRegion(pkmId, regionId);
  }

  // 區域寶可夢指派 Modal
  function openRegionAssignModal(regionId) {
    state.activeAssignRegionId = regionId;
    const regionData = window.POKOPIA_REGION_DATA;
    const reg = (regionData && regionData.regions ? regionData.regions : []).find(r => r.id === regionId);
    if (!reg || !DOM.regionPkmAssignModal) return;

    if (DOM.regionPkmTargetBadge) {
      DOM.regionPkmTargetBadge.textContent = reg.name;
      DOM.regionPkmTargetBadge.style.color = reg.themeColor;
      DOM.regionPkmTargetBadge.style.borderColor = `${reg.themeColor}55`;
    }
    if (DOM.regionPkmModalTitle) {
      DOM.regionPkmModalTitle.textContent = `配置寶可夢至【${reg.name}】`;
    }
    if (DOM.regionPkmSearchInput) {
      DOM.regionPkmSearchInput.value = '';
    }

    renderCandidatePokemonList('');
    DOM.regionPkmAssignModal.classList.remove('hidden');
    document.body.classList.add('modal-open');
    if (DOM.regionPkmSearchInput) DOM.regionPkmSearchInput.focus();
  }

  function closeRegionAssignModal() {
    if (!DOM.regionPkmAssignModal) return;
    DOM.regionPkmAssignModal.classList.add('hidden');
    document.body.classList.remove('modal-open');
    state.activeAssignRegionId = null;
  }

  function renderCandidatePokemonList(query = '') {
    if (!DOM.regionPkmCandidateList || !state.activeAssignRegionId) return;
    const regionId = state.activeAssignRegionId;
    const assignments = getRegionAssignments();
    const assignedSet = new Set(assignments[regionId] || []);

    const allPokemons = (window.POKOPIA_DATA && window.POKOPIA_DATA.pokemons) || [];
    const q = query.trim().toLowerCase();

    const filtered = allPokemons.filter(p => {
      if (!q) return true;
      return (p.name && p.name.toLowerCase().includes(q)) ||
             (p.number && p.number.toLowerCase().includes(q)) ||
             (p.environment && p.environment.toLowerCase().includes(q)) ||
             (p.categoryName && p.categoryName.toLowerCase().includes(q));
    });

    if (filtered.length === 0) {
      DOM.regionPkmCandidateList.innerHTML = `
        <div class="reg-pkm-empty-search">
          <span>🔍 找不到符合「${escapeHTML(query)}」的寶可夢</span>
        </div>
      `;
      return;
    }

    DOM.regionPkmCandidateList.innerHTML = filtered.map(pkm => {
      const isAssigned = assignedSet.has(pkm.id);
      const isUnlocked = !!(state.pkmChecked && state.pkmChecked[pkm.id]);
      return `
        <div class="reg-candidate-card ${isAssigned ? 'is-assigned' : ''}" data-pkm-id="${pkm.id}">
          <div class="reg-candidate-avatar">
            <img decoding="async" src="${pkm.sprite}" alt="${escapeHTML(pkm.name)}" onerror="this.src='${FALLBACK_SPRITE}'" loading="lazy">
            ${isUnlocked ? '<span class="reg-candidate-unlocked-dot" title="已吸引解鎖">✔</span>' : ''}
          </div>
          <div class="reg-candidate-info">
            <span class="reg-candidate-number">${escapeHTML(pkm.number)}</span>
            <strong class="reg-candidate-name">${escapeHTML(pkm.name)}</strong>
          </div>
          <button class="reg-candidate-action-btn ${isAssigned ? 'btn-remove' : 'btn-add'}" data-pkm-id="${pkm.id}">
            ${isAssigned ? '已放置 (✕)' : '＋ 加入'}
          </button>
        </div>
      `;
    }).join('');

    // 綁定加入/移除按鈕事件
    DOM.regionPkmCandidateList.querySelectorAll('.reg-candidate-action-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const pkmId = btn.getAttribute('data-pkm-id');
        if (!pkmId) return;
        if (assignedSet.has(pkmId)) {
          removePokemonFromRegion(regionId, pkmId);
          assignedSet.delete(pkmId);
          btn.textContent = '＋ 加入';
          btn.classList.remove('btn-remove');
          btn.classList.add('btn-add');
          btn.closest('.reg-candidate-card').classList.remove('is-assigned');
        } else {
          addPokemonToRegion(regionId, pkmId);
          assignedSet.add(pkmId);
          btn.textContent = '已放置 (✕)';
          btn.classList.remove('btn-add');
          btn.classList.add('btn-remove');
          btn.closest('.reg-candidate-card').classList.add('is-assigned');
        }
      });
    });
  }

  function initRegionMapEvents() {
    if (DOM.regionPkmCloseBtn) {
      DOM.regionPkmCloseBtn.addEventListener('click', closeRegionAssignModal);
    }
    if (DOM.regionPkmBackdrop) {
      DOM.regionPkmBackdrop.addEventListener('click', closeRegionAssignModal);
    }
    if (DOM.regionPkmSearchInput) {
      DOM.regionPkmSearchInput.addEventListener('input', (e) => {
        renderCandidatePokemonList(e.target.value);
      });
    }

    // 按下 ESC 鍵關閉彈窗
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && DOM.regionPkmAssignModal && !DOM.regionPkmAssignModal.classList.contains('hidden')) {
        closeRegionAssignModal();
      }
    });
  }

  // ==========================================================================
  // 參考影片影廳模式與自訂管理控制器 (Video Theater & Management)
  // ==========================================================================

  // 解析多種 YouTube 網址或純 ID 格式（完整支援電腦與手機分享格式）
  function parseYouTubeId(input) {
    if (!input || typeof input !== 'string') return '';
    const trimmed = input.trim();
    // 1. 純 11 碼 ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return trimmed;
    }
    // 2. 短網址 youtu.be/xxxx
    const shortMatch = trimmed.match(/(?:https?:\/\/)?(?:www\.)?youtu\.be\/([a-zA-Z0-9_-]{11})/i);
    if (shortMatch) return shortMatch[1];
    // 3. YouTube Shorts 格式 (手機 App 常用分享)
    const shortsMatch = trimmed.match(/(?:https?:\/\/)?(?:(?:www|m)\.)?youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/i);
    if (shortsMatch) return shortsMatch[1];
    // 4. YouTube Live 直播格式
    const liveMatch = trimmed.match(/(?:https?:\/\/)?(?:(?:www|m)\.)?youtube\.com\/live\/([a-zA-Z0-9_-]{11})/i);
    if (liveMatch) return liveMatch[1];
    // 5. 標準 watch / embed / v 格式
    const standardMatch = trimmed.match(/(?:https?:\/\/)?(?:(?:www|m)\.)?youtube\.com\/(?:watch\?.*v=|embed\/|v\/)([a-zA-Z0-9_-]{11})/i);
    if (standardMatch) return standardMatch[1];
    // 6. 通用參數提取 (例如 v=xxxx 在任何 query 參數中)
    const queryMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})(?:&|$)/);
    if (queryMatch) return queryMatch[1];

    return '';
  }

  function areVideoListsEqual(listA, listB) {
    if (!Array.isArray(listA) || !Array.isArray(listB)) return listA === listB;
    if (listA.length !== listB.length) return false;
    for (let i = 0; i < listA.length; i++) {
      const a = listA[i], b = listB[i];
      if (!a || !b) return false;
      if (a.id !== b.id || a.videoId !== b.videoId || a.title !== b.title || a.author !== b.author) return false;
      if (a.note !== b.note || a.cloudCode !== b.cloudCode) return false;
      const tagsA = (a.tags || []).join(',');
      const tagsB = (b.tags || []).join(',');
      if (tagsA !== tagsB) return false;
    }
    return true;
  }

  function getAllVideos() {
    return (state.customVideos && Array.isArray(state.customVideos)) ? state.customVideos : [];
  }

  function getAllVideoTags() {
    const deleted = new Set(state.deletedVideoTags || []);
    const defaultTags = (window.POKOPIA_DEFAULT_TAGS || ['全部', '建築', '終局農場', '環境等級', '自動化', '資源收集', '傢俱攻略']);
    
    // 優先以 state.customVideoTags 為準，若尚未有 customVideoTags 則使用 defaultTags
    let baseList = [];
    if (Array.isArray(state.customVideoTags) && state.customVideoTags.length > 0) {
      baseList = state.customVideoTags;
    } else {
      baseList = defaultTags.filter(t => t !== '全部' && t !== '我的自訂');
    }

    const tagSet = new Set();
    tagSet.add('全部');
    baseList.forEach(t => {
      if (t && t !== '我的自訂' && !deleted.has(t)) {
        tagSet.add(t);
      }
    });

    // 從所有現存影片補充使用者新增在個別影片上的標籤（但排除已刪除黑名單）
    const videoList = getAllVideos();
    videoList.forEach(v => {
      if (Array.isArray(v.tags)) {
        v.tags.forEach(t => {
          if (t && t !== '我的自訂' && !deleted.has(t)) {
            tagSet.add(t);
          }
        });
      }
    });

    tagSet.delete('我的自訂');
    deleted.forEach(d => tagSet.delete(d));

    // 保證 '全部' 在第一位
    const result = Array.from(tagSet);
    const allIdx = result.indexOf('全部');
    if (allIdx > -1) {
      result.splice(allIdx, 1);
      result.unshift('全部');
    }
    return result;
  }

  function saveCustomVideosAndSync() {
    try {
      localStorage.setItem(STORAGE_KEY_CUSTOM_VIDEOS, JSON.stringify(state.customVideos));
      localStorage.setItem(STORAGE_KEY_CUSTOM_VIDEO_TAGS, JSON.stringify(state.customVideoTags));
      localStorage.setItem(STORAGE_KEY_DELETED_VIDEO_TAGS, JSON.stringify(state.deletedVideoTags));
      localStorage.setItem(STORAGE_KEY_DELETED_VIDEO_IDS, JSON.stringify(state.deletedVideoIds));
    } catch (e) {
      console.warn('Failed to save custom videos to LocalStorage:', e);
    }
    const fb = window.PokopiaFirebase;
    if (fb && typeof fb.getCurrentUser === 'function') {
      const user = fb.getCurrentUser();
      if (user && user.uid) {
        fb.saveCloudProgress(user.uid, {
          customVideos: state.customVideos,
          customVideoTags: state.customVideoTags,
          deletedVideoTags: state.deletedVideoTags,
          deletedVideoIds: state.deletedVideoIds
        });
      }
    }
  }

  function getActiveVideo() {
    const all = getAllVideos();
    if (all.length === 0) return null;
    if (state.currentVideoId) {
      const found = all.find(v => v.id === state.currentVideoId);
      if (found) return found;
    }
    return all[0];
  }

  function renderVideoSection() {
    if (!DOM.videoSection) return;
    const activeVideo = getActiveVideo();
    if (activeVideo) {
      state.currentVideoId = activeVideo.id;
      saveProgress(STORAGE_KEY_ACTIVE_VIDEO, state.currentVideoId);
    }
    renderTheaterPlayer(activeVideo);
    renderVideoTags();
    renderVideoCards();
  }

  // ─── 影片播放進度記憶與續播控制器 (Video Playback Progress & Resume) ──────
  const DOWNLOADED_REFERENCE_VIDS = new Set([
    '1jB0sZejsFE', '49j3IpNC-JI', '5dCjsO8uskA', 'BC6Yxf8n1Hw',
    'BgrIUQTrobU', 'C17uSb_bQH4', 'GLa6X_0vE3M', 'GzePoZSfQ78',
    '-hy9ydtbcEE', 'JRbeKGep7W4', 'nnhJ-qWEKCg', 'tjD_ovAAyAQ',
    'WpMqS6RxBvU', 'XPAJ1YXgBYE', 'Yvvz5AEptWg', 'Zpxz9IZc8Ew'
  ]);
  let _currentLoadedVideoId = null;
  let _ytPlayer = null;
  let _ytProgressInterval = null;
  let _ytApiLoading = false;
  let _resumeBannerDismissTimer = null;

  function formatPlaybackTime(seconds) {
    const total = Math.max(0, Math.floor(seconds || 0));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function saveVideoProgressAndSync() {
    saveProgress(STORAGE_KEY_VIDEO_PLAYBACK_PROGRESS, state.videoProgress);
  }

  function recordCurrentVideoProgress(videoId, currentTime, duration) {
    if (!videoId) return;
    if (!state.videoProgress) state.videoProgress = {};

    // 完播（ENDED）或離片尾 <= 10 秒：自動歸零重置
    if (duration > 0 && (duration - currentTime) <= 10) {
      if (state.videoProgress[videoId]) {
        delete state.videoProgress[videoId];
        saveVideoProgressAndSync();
      }
      return;
    }

    // 未滿 5 秒不予紀錄 (重置/清除)
    if (currentTime < 5) {
      if (state.videoProgress[videoId]) {
        delete state.videoProgress[videoId];
        saveVideoProgressAndSync();
      }
      return;
    }

    const rounded = Math.floor(currentTime);
    if (state.videoProgress[videoId] !== rounded) {
      state.videoProgress[videoId] = rounded;
      saveVideoProgressAndSync();
    }
  }

  function initYouTubeIframeApi() {
    if (typeof window === 'undefined') return;
    if (window.POKOPIA_OFFLINE) return; // 飛航離線模式嚴格禁止載入外部 YouTube API
    if (window.YT && window.YT.Player) return;
    if (_ytApiLoading) return;
    _ytApiLoading = true;
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript && firstScript.parentNode) {
      firstScript.parentNode.insertBefore(tag, firstScript);
    } else {
      document.head.appendChild(tag);
    }
  }

  function setupYouTubePlayerInstance() {
    if (typeof window === 'undefined' || !window.YT || !window.YT.Player || !DOM.videoPlayerIframe) return;
    try {
      if (_ytPlayer) return;
      _ytPlayer = new window.YT.Player('videoPlayerIframe', {
        events: {
          onStateChange: (event) => {
            // 1: PLAYING, 2: PAUSED, 0: ENDED
            if (event.data === 1) {
              startProgressSampling();
            } else {
              stopProgressSampling();
              const active = getActiveVideo();
              if (event.data === 0) {
                if (active) recordCurrentVideoProgress(active.videoId, 0, 0);
              } else if (event.data === 2) {
                sampleCurrentProgress();
              }
            }
          }
        }
      });
    } catch (e) {
      console.warn('[YT.Player] Init warning:', e);
    }
  }

  if (typeof window !== 'undefined') {
    window.onYouTubeIframeAPIReady = function() {
      setupYouTubePlayerInstance();
    };

    // ─── 雙軌監聽：YouTube 原生 postMessage 事件通道 (無延遲零阻擋) ───
    window.addEventListener('message', (event) => {
      if (!event || !event.data) return;
      let data = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch (e) {
          return;
        }
      }
      if (data && data.event === 'infoDelivery' && data.info) {
        const info = data.info;
        const active = getActiveVideo();
        if (active) {
          if (typeof info.currentTime === 'number') {
            const cur = info.currentTime;
            const dur = (typeof info.duration === 'number') ? info.duration : (active.duration || 0);
            recordCurrentVideoProgress(active.videoId, cur, dur);
          }
          if (typeof info.playerState === 'number') {
            // 0: ENDED, 1: PLAYING, 2: PAUSED
            if (info.playerState === 0) {
              recordCurrentVideoProgress(active.videoId, 0, 0);
            }
          }
        }
      }
    });

    // 重新整理或關閉分頁瞬間 (beforeunload) 立即 Flush 當前進度
    window.addEventListener('beforeunload', () => {
      sampleCurrentProgress();
      try {
        localStorage.setItem(STORAGE_KEY_VIDEO_PLAYBACK_PROGRESS, JSON.stringify(state.videoProgress));
        if (state.currentVideoId) {
          localStorage.setItem(STORAGE_KEY_ACTIVE_VIDEO, JSON.stringify(state.currentVideoId));
        }
      } catch (e) {}
    });
  }

  function startProgressSampling() {
    stopProgressSampling();
    _ytProgressInterval = setInterval(() => {
      sampleCurrentProgress();
    }, 1000);
  }

  function stopProgressSampling() {
    if (_ytProgressInterval) {
      clearInterval(_ytProgressInterval);
      _ytProgressInterval = null;
    }
  }

  function sampleCurrentProgress() {
    if (!_ytPlayer) return;
    try {
      const active = getActiveVideo();
      if (!active) return;
      if (typeof _ytPlayer.getCurrentTime === 'function') {
        const cur = _ytPlayer.getCurrentTime() || 0;
        const dur = (typeof _ytPlayer.getDuration === 'function') ? (_ytPlayer.getDuration() || 0) : 0;
        recordCurrentVideoProgress(active.videoId, cur, dur);
      }
    } catch (e) {}
  }

  function showResumeBanner(video, savedSeconds) {
    if (!DOM.videoResumeBanner) return;
    clearTimeout(_resumeBannerDismissTimer);
    DOM.videoResumeBanner.classList.remove('fade-out', 'hidden');
    if (DOM.videoResumeText) {
      DOM.videoResumeText.textContent = `已定位至上次觀看進度 ${formatPlaybackTime(savedSeconds)}`;
    }

    if (DOM.btnVideoRestart) {
      DOM.btnVideoRestart.onclick = () => {
        restartCurrentVideoFromBeginning(video);
      };
    }

    if (DOM.btnVideoResumeDismiss) {
      DOM.btnVideoResumeDismiss.onclick = () => {
        hideResumeBanner();
      };
    }

    _resumeBannerDismissTimer = setTimeout(() => {
      hideResumeBanner();
    }, 5000);
  }

  function hideResumeBanner() {
    clearTimeout(_resumeBannerDismissTimer);
    if (!DOM.videoResumeBanner) return;
    DOM.videoResumeBanner.classList.add('fade-out');
    setTimeout(() => {
      if (DOM.videoResumeBanner && DOM.videoResumeBanner.classList.contains('fade-out')) {
        DOM.videoResumeBanner.classList.add('hidden');
        DOM.videoResumeBanner.classList.remove('fade-out');
      }
    }, 350);
  }

  function restartCurrentVideoFromBeginning(video) {
    if (!video) return;
    hideResumeBanner();
    if (state.videoProgress && state.videoProgress[video.videoId]) {
      delete state.videoProgress[video.videoId];
      saveVideoProgressAndSync();
    }
    const isOfflineMode = (typeof window !== 'undefined' && window.POKOPIA_OFFLINE);
    if (isOfflineMode && DOM.videoPlayerNative) {
      try {
        DOM.videoPlayerNative.currentTime = 0;
        DOM.videoPlayerNative.play().catch(() => {});
        return;
      } catch (e) {}
    }
    if (_ytPlayer && typeof _ytPlayer.seekTo === 'function') {
      try {
        _ytPlayer.seekTo(0, true);
        if (typeof _ytPlayer.playVideo === 'function') _ytPlayer.playVideo();
        return;
      } catch (e) {}
    }
    if (DOM.videoPlayerIframe) {
      const origin = (typeof window !== 'undefined' && window.location && window.location.origin) ? encodeURIComponent(window.location.origin) : '';
      const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.videoId)}?rel=0&enablejsapi=1&autoplay=1${origin ? '&origin=' + origin : ''}`;
      DOM.videoPlayerIframe.src = embedUrl;
    }
  }

  function renderTheaterPlayer(video) {
    if (!video) {
      _currentLoadedVideoId = null;
      stopProgressSampling();
      hideResumeBanner();
      if (DOM.videoPlayerIframe) DOM.videoPlayerIframe.src = '';
      if (DOM.videoPlayerNative) {
        DOM.videoPlayerNative.pause();
        DOM.videoPlayerNative.src = '';
        DOM.videoPlayerNative.classList.add('hidden');
      }
      if (DOM.videoCurrentTitle) DOM.videoCurrentTitle.textContent = '尚無參考影片';
      if (DOM.videoCurrentNote) DOM.videoCurrentNote.textContent = '請點擊下方「新增影片」按鈕添加您的第一部影片。';
      if (DOM.videoCurrentAuthor) DOM.videoCurrentAuthor.textContent = '-';
      if (DOM.videoCurrentDate) DOM.videoCurrentDate.textContent = '';
      if (DOM.videoExternalLink) DOM.videoExternalLink.style.display = 'none';
      if (DOM.btnEditCurrentVideo) DOM.btnEditCurrentVideo.classList.add('hidden');
      if (DOM.videoCurrentCloudCodeWrap) DOM.videoCurrentCloudCodeWrap.classList.add('hidden');
      if (DOM.videoCurrentTags) DOM.videoCurrentTags.innerHTML = '';
      return;
    }

    const isOfflineMode = (typeof window !== 'undefined' && window.POKOPIA_OFFLINE);
    // 檢查是否已在播放同一部影片，若是，絕對不更動 iframe/video 與播放狀態，避免中斷播放
    const isSameVideo = (_currentLoadedVideoId === video.videoId) && (
      (isOfflineMode && DOM.videoPlayerNative && DOM.videoPlayerNative.src) ||
      (!isOfflineMode && DOM.videoPlayerIframe && DOM.videoPlayerIframe.src)
    );
    if (!isSameVideo) {
      _currentLoadedVideoId = video.videoId;
      stopProgressSampling();
      hideResumeBanner();

      // 取得該影片上次儲存之播放進度 (秒數)
      const savedTime = (state.videoProgress && typeof state.videoProgress[video.videoId] === 'number')
        ? state.videoProgress[video.videoId]
        : 0;

      const isDownloaded = DOWNLOADED_REFERENCE_VIDS.has(video.videoId);
      if (isOfflineMode && DOM.videoPlayerNative) {
        if (isDownloaded) {
          // 離線模式：啟用本地原生 HTML5 720p 播放器
          if (DOM.videoPlayerIframe) DOM.videoPlayerIframe.classList.add('hidden');
          DOM.videoPlayerNative.classList.remove('hidden');
          const localSrc = `assets/videos/reference/${encodeURIComponent(video.videoId)}.mp4`;
          const curSrc = DOM.videoPlayerNative.src || '';
          if (curSrc !== localSrc && !curSrc.endsWith(localSrc)) {
            DOM.videoPlayerNative.src = localSrc;
            if (savedTime >= 5) {
              DOM.videoPlayerNative.currentTime = savedTime;
            }
          }
          DOM.videoPlayerNative.ontimeupdate = () => {
            recordCurrentVideoProgress(video.videoId, DOM.videoPlayerNative.currentTime, DOM.videoPlayerNative.duration || 0);
          };
          DOM.videoPlayerNative.onpause = () => {
            recordCurrentVideoProgress(video.videoId, DOM.videoPlayerNative.currentTime, DOM.videoPlayerNative.duration || 0);
          };
        } else {
          // 離線自訂影片（未下載 28 部）：暫停本機播放器，不強制載入 iframe 避免報錯
          if (typeof DOM.videoPlayerNative.pause === 'function') {
            DOM.videoPlayerNative.pause();
          }
          DOM.videoPlayerNative.classList.add('hidden');
          if (DOM.videoPlayerIframe) DOM.videoPlayerIframe.classList.add('hidden');
        }
      } else {
        // 線上模式：啟用 YouTube Iframe 播放器
        if (DOM.videoPlayerNative) {
          DOM.videoPlayerNative.pause();
          DOM.videoPlayerNative.classList.add('hidden');
        }
        if (DOM.videoPlayerIframe) {
          DOM.videoPlayerIframe.classList.remove('hidden');
          DOM.videoPlayerIframe.referrerPolicy = 'strict-origin-when-cross-origin';
          const origin = (typeof window !== 'undefined' && window.location && window.location.origin) ? encodeURIComponent(window.location.origin) : '';
          const startParam = (savedTime >= 5) ? `&start=${Math.floor(savedTime)}` : '';
          const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.videoId)}?rel=0&enablejsapi=1${startParam}${origin ? '&origin=' + origin : ''}`;
          if (DOM.videoPlayerIframe.src !== embedUrl) {
            DOM.videoPlayerIframe.src = embedUrl;
          }
        }
        // 啟動 YouTube Iframe API 載入 (如未載入)
        initYouTubeIframeApi();
        // 若 API 已就緒，嘗試掛載實例
        setupYouTubePlayerInstance();
      }

      // 若有上次紀錄（>= 5 秒），跳出續播提示膠囊
      if (savedTime >= 5) {
        showResumeBanner(video, savedTime);
      }
    }

    if (DOM.videoCurrentTitle) DOM.videoCurrentTitle.textContent = video.title || '未命名影片';
    if (DOM.videoCurrentNote) DOM.videoCurrentNote.textContent = video.note || '暫無詳細說明。';
    if (DOM.videoCurrentAuthor) DOM.videoCurrentAuthor.textContent = video.author || '攻略作者';
    if (DOM.videoCurrentDate) {
      DOM.videoCurrentDate.textContent = '自選攻略';
    }

    // 外部連結
    if (DOM.videoExternalLink) {
      if (isOfflineMode) {
        const isDownloaded = DOWNLOADED_REFERENCE_VIDS.has(video.videoId);
        DOM.videoExternalLink.style.display = 'inline-flex';
        if (isDownloaded) {
          DOM.videoExternalLink.removeAttribute('href');
          DOM.videoExternalLink.innerHTML = '✈️ 飛航離線模式 (本機 720p 播放中)';
          DOM.videoExternalLink.style.pointerEvents = 'none';
          DOM.videoExternalLink.style.opacity = '0.85';
        } else {
          // 依使用者需求：那 28 部允許點擊前往 YouTube 觀看
          DOM.videoExternalLink.style.pointerEvents = 'auto';
          DOM.videoExternalLink.style.opacity = '1';
          DOM.videoExternalLink.href = video.url || `https://www.youtube.com/watch?v=${video.videoId}`;
          DOM.videoExternalLink.target = '_blank';
          DOM.videoExternalLink.rel = 'noopener noreferrer';
          DOM.videoExternalLink.innerHTML = '🔗 前往 YouTube 觀看此攻略 (線上)';
        }
      } else {
        DOM.videoExternalLink.style.display = 'inline-flex';
        DOM.videoExternalLink.style.pointerEvents = 'auto';
        DOM.videoExternalLink.style.opacity = '1';
        DOM.videoExternalLink.href = video.url || `https://www.youtube.com/watch?v=${video.videoId}`;
        DOM.videoExternalLink.innerHTML = '🔗 在 YouTube 上觀看';
      }
    }

    // 編輯按鈕：全清單影片皆可自由編輯
    if (DOM.btnEditCurrentVideo) {
      DOM.btnEditCurrentVideo.classList.remove('hidden');
      DOM.btnEditCurrentVideo.onclick = () => openVideoModal(video);
    }

    // 雲端碼
    if (DOM.videoCurrentCloudCodeWrap && DOM.videoCurrentCloudCode) {
      if (video.cloudCode && video.cloudCode.trim()) {
        DOM.videoCurrentCloudCodeWrap.classList.remove('hidden');
        DOM.videoCurrentCloudCode.textContent = video.cloudCode.trim();
      } else {
        DOM.videoCurrentCloudCodeWrap.classList.add('hidden');
      }
    }

    // 標籤清單
    if (DOM.videoCurrentTags) {
      const tags = Array.isArray(video.tags) ? video.tags : [];
      DOM.videoCurrentTags.innerHTML = tags.map(t => `<span class="video-card-tag-pill">#${escapeHTML(t)}</span>`).join('');
    }
  }

  function renderVideoTags() {
    if (!DOM.videoTagsContainer) return;
    const allTags = getAllVideoTags();
    const allVideos = getAllVideos();

    let html = '';
    allTags.forEach(tag => {
      let count = 0;
      if (tag === '全部') {
        count = allVideos.length;
      } else {
        count = allVideos.filter(v => Array.isArray(v.tags) && v.tags.includes(tag)).length;
      }

      const isActive = (state.selectedVideoTag === tag);
      html += `
        <button class="video-tag-pill ${isActive ? 'active' : ''}" data-tag="${escapeHTML(tag)}">
          <span>${escapeHTML(tag)}</span>
          <span class="video-tag-count">${count}</span>
        </button>
      `;
    });

    DOM.videoTagsContainer.innerHTML = html;

    // 綁定標籤切換事件
    DOM.videoTagsContainer.querySelectorAll('.video-tag-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const tag = btn.getAttribute('data-tag');
        state.selectedVideoTag = tag;
        renderVideoTags();
        renderVideoCards();
      });
    });
  }

  let _lastRenderedCardsFingerprint = '';

  function renderVideoCards() {
    if (!DOM.videoCardsGrid) return;
    const allVideos = getAllVideos();
    const selectedTag = state.selectedVideoTag || '全部';

    const filtered = allVideos.filter(v => {
      if (selectedTag === '全部') return true;
      return Array.isArray(v.tags) && v.tags.includes(selectedTag);
    });

    if (filtered.length === 0) {
      _lastRenderedCardsFingerprint = `${selectedTag}::empty`;
      DOM.videoCardsGrid.innerHTML = `
        <div style="grid-column: 1 / -1; padding: 3rem 1rem; text-align: center; color: var(--text-muted);">
          <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🎬</div>
          <p style="font-size: 0.95rem; margin: 0;">目前標籤「${escapeHTML(selectedTag)}」沒有任何影片</p>
        </div>
      `;
      return;
    }

    // 渲染指紋守衛：若當前標籤、播放中影片與卡片內容均未實質變更，絕不重新清空 DOM，徹底消除縮圖閃爍
    const currentFingerprint = `${selectedTag}::${state.currentVideoId}::` + filtered.map(v => `${v.id}_${v.title}_${v.videoId}`).join('|');
    if (_lastRenderedCardsFingerprint === currentFingerprint && DOM.videoCardsGrid.children.length > 0) {
      return;
    }
    _lastRenderedCardsFingerprint = currentFingerprint;

    DOM.videoCardsGrid.innerHTML = filtered.map(v => {
      const isPlaying = (state.currentVideoId === v.id);
      const isOfflineMode = (typeof window !== 'undefined' && window.POKOPIA_OFFLINE);
      const isDownloaded = DOWNLOADED_REFERENCE_VIDS.has(v.videoId);

      let thumbUrl = '';
      if (isOfflineMode) {
        const badgeText = isDownloaded ? '720p 離線' : '線上攻略';
        const badgeColor = isDownloaded ? '%2310b981' : '%236366f1';
        const safeTitle = escapeHTML((v.title || '').replace(/["'<>&]/g, ''));
        thumbUrl = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180" fill="%231e293b"><rect width="320" height="180"/><rect x="12" y="12" width="76" height="24" rx="4" fill="${badgeColor}"/><text x="50" y="28" fill="%23ffffff" font-size="11" font-weight="bold" text-anchor="middle">${badgeText}</text><circle cx="160" cy="90" r="28" fill="%230f172a" fill-opacity="0.8"/><polygon points="152,78 174,90 152,102" fill="%23ffffff"/><text x="160" y="145" fill="%2394a3b8" font-size="11" text-anchor="middle">${safeTitle.slice(0, 15)}</text></svg>`;
      } else {
        thumbUrl = `https://img.youtube.com/vi/${encodeURIComponent(v.videoId)}/hqdefault.jpg`;
      }
      const tags = Array.isArray(v.tags) ? v.tags : [];
      return `
        <div class="video-card ${isPlaying ? 'playing' : ''}" data-video-id="${escapeHTML(v.id)}">
          <div class="video-card-thumb-wrap">
            <img decoding="async" class="video-card-thumb-img" src="${thumbUrl}" alt="${escapeHTML(v.title)}" loading="lazy">
            <div class="video-card-play-overlay">
              <span class="video-card-play-icon">▶</span>
            </div>
            ${isPlaying ? '<div class="video-card-playing-badge"><span>▶ 播放中</span></div>' : ''}
            ${isOfflineMode ? (isDownloaded ? '<div class="video-card-offline-tag" style="position:absolute;top:0.4rem;left:0.4rem;background:#10b981;color:#fff;font-size:0.65rem;padding:0.15rem 0.4rem;border-radius:4px;font-weight:bold;">✈️ 720p</div>' : '<div class="video-card-offline-tag" style="position:absolute;top:0.4rem;left:0.4rem;background:#6366f1;color:#fff;font-size:0.65rem;padding:0.15rem 0.4rem;border-radius:4px;font-weight:bold;">🌐 YouTube</div>') : ''}
          </div>
          <div class="video-card-body">
            <div class="video-card-top-row">
              <span class="video-card-author">${escapeHTML(v.author || '攻略作者')}</span>
              <button class="video-card-edit-btn" data-edit-id="${escapeHTML(v.id)}" title="編輯此影片">✏️</button>
            </div>
            <h3 class="video-card-title" title="${escapeHTML(v.title)}">${escapeHTML(v.title)}</h3>
            <p class="video-card-note">${escapeHTML(v.note || '')}</p>
            <div class="video-card-tags-row">
              ${tags.map(t => `<span class="video-card-tag-pill">#${escapeHTML(t)}</span>`).join('')}
            </div>
          </div>
        </div>
      `;
    }).join('');

    // 點擊卡片切換上方影廳主播放器
    DOM.videoCardsGrid.querySelectorAll('.video-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.video-card-edit-btn')) return; // 防止觸發編輯按鈕冒泡
        const vidId = card.getAttribute('data-video-id');
        const targetVid = allVideos.find(v => v.id === vidId);
        if (targetVid) {
          state.currentVideoId = targetVid.id;
          saveProgress(STORAGE_KEY_ACTIVE_VIDEO, state.currentVideoId);
          renderTheaterPlayer(targetVid);
          renderVideoCards();
          // 若為未下載之自訂影片，友善提示使用者
          const isOffline = (typeof window !== 'undefined' && window.POKOPIA_OFFLINE);
          if (isOffline && !DOWNLOADED_REFERENCE_VIDS.has(targetVid.videoId)) {
            showCsToast('🌐 此為線上自訂攻略，可點擊上方「前往 YouTube 觀看」播放');
          }
          // 平滑滾動至影廳主播放器
          if (DOM.videoSection) {
            DOM.videoSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      });
    });

    // 卡片內編輯按鈕
    DOM.videoCardsGrid.querySelectorAll('.video-card-edit-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const editId = btn.getAttribute('data-edit-id');
        const targetVid = allVideos.find(v => v.id === editId);
        if (targetVid) {
          openVideoModal(targetVid);
        }
      });
    });
  }

  // ─── Modal 與自訂影片管理 ──────────────────────────────────────────
  let _activeFormSelectedTags = new Set();

  function openVideoModal(videoToEdit = null) {
    if (!DOM.videoModal) return;
    _activeFormSelectedTags.clear();

    if (videoToEdit) {
      if (DOM.videoModalBadge) DOM.videoModalBadge.textContent = '編輯影片';
      if (DOM.videoModalTitle) DOM.videoModalTitle.textContent = '編輯影片內容';
      if (DOM.videoFormId) DOM.videoFormId.value = videoToEdit.id;
      if (DOM.videoFormUrl) DOM.videoFormUrl.value = videoToEdit.url || videoToEdit.videoId;
      if (DOM.videoFormTitle) DOM.videoFormTitle.value = videoToEdit.title || '';
      if (DOM.videoFormAuthor) DOM.videoFormAuthor.value = videoToEdit.author || '';
      if (DOM.videoFormNote) DOM.videoFormNote.value = videoToEdit.note || '';
      if (DOM.videoFormCloudCode) DOM.videoFormCloudCode.value = videoToEdit.cloudCode || '';
      if (DOM.btnVideoDelete) DOM.btnVideoDelete.classList.remove('hidden');

      if (Array.isArray(videoToEdit.tags)) {
        videoToEdit.tags.forEach(t => _activeFormSelectedTags.add(t));
      }
    } else {
      if (DOM.videoModalBadge) DOM.videoModalBadge.textContent = '新增影片';
      if (DOM.videoModalTitle) DOM.videoModalTitle.textContent = '新增參考影片';
      if (DOM.videoFormId) DOM.videoFormId.value = '';
      if (DOM.videoFormUrl) DOM.videoFormUrl.value = '';
      if (DOM.videoFormTitle) DOM.videoFormTitle.value = '';
      if (DOM.videoFormAuthor) DOM.videoFormAuthor.value = '';
      if (DOM.videoFormNote) DOM.videoFormNote.value = '';
      if (DOM.videoFormCloudCode) DOM.videoFormCloudCode.value = '';
      if (DOM.btnVideoDelete) DOM.btnVideoDelete.classList.add('hidden');
    }

    _videoOriginalTitle = '';
    _videoTranslatedTitle = '';
    _isShowingOriginalTitle = false;
    if (DOM.btnToggleTitleLang) DOM.btnToggleTitleLang.classList.add('hidden');
    if (DOM.toggleLangText) DOM.toggleLangText.textContent = '原文';

    renderModalTagPool();
    DOM.videoModal.classList.remove('hidden');
    if (DOM.videoFormUrl) DOM.videoFormUrl.focus();
  }

  function closeVideoModal() {
    if (DOM.videoModal) {
      DOM.videoModal.classList.add('hidden');
    }
  }

  function renameVideoTag(oldTag, newTag) {
    if (!oldTag || !newTag) return;
    oldTag = oldTag.trim();
    newTag = newTag.trim();
    if (!newTag || oldTag === newTag) return;
    if (newTag === '全部') {
      alert('「全部」為系統保留標籤名稱，請使用其他名稱！');
      return;
    }

    // 若新標籤曾在黑名單中，將其解禁
    if (!Array.isArray(state.deletedVideoTags)) {
      state.deletedVideoTags = [];
    }
    state.deletedVideoTags = state.deletedVideoTags.filter(t => t !== newTag);
    // 將舊標籤加入黑名單，防範未來從預設標籤復活
    if (!state.deletedVideoTags.includes(oldTag)) {
      state.deletedVideoTags.push(oldTag);
    }
    saveProgress(STORAGE_KEY_DELETED_VIDEO_TAGS, state.deletedVideoTags);

    // 1. 更新 state.customVideoTags
    if (!Array.isArray(state.customVideoTags) || state.customVideoTags.length === 0) {
      state.customVideoTags = getAllVideoTags().filter(t => t !== '全部');
    }
    const tagIdx = state.customVideoTags.indexOf(oldTag);
    if (tagIdx > -1) {
      state.customVideoTags[tagIdx] = newTag;
    } else {
      state.customVideoTags.push(newTag);
    }
    state.customVideoTags = Array.from(new Set(state.customVideoTags.filter(t => t !== oldTag)));

    // 2. 批次更新所有包含舊標籤的影片
    let affectedCount = 0;
    (state.customVideos || []).forEach(v => {
      if (Array.isArray(v.tags) && v.tags.includes(oldTag)) {
        v.tags = v.tags.map(t => (t === oldTag ? newTag : t));
        affectedCount++;
      }
    });

    // 3. 更新當前表單已選中的 Set
    if (_activeFormSelectedTags.has(oldTag)) {
      _activeFormSelectedTags.delete(oldTag);
      _activeFormSelectedTags.add(newTag);
    }

    // 4. 若當前檢視篩選正是舊標籤，切換為新標籤
    if (state.selectedVideoTag === oldTag) {
      state.selectedVideoTag = newTag;
    }

    saveCustomVideosAndSync();
    renderModalTagPool();
    renderVideoTags();
    renderVideoCards();
    showCsToast(`✅ 已將「${oldTag}」重新命名為「${newTag}」${affectedCount > 0 ? `（同步更新 ${affectedCount} 部影片）` : ''}`);
  }

  function deleteVideoTag(tagToDelete) {
    if (!tagToDelete) return;
    tagToDelete = tagToDelete.trim();
    if (tagToDelete === '全部') {
      alert('「全部」為系統保留標籤，無法刪除！');
      return;
    }

    if (!confirm(`確定要刪除標籤「${tagToDelete}」嗎？\n已套用此標籤的影片將自動移除此標籤。`)) {
      return;
    }

    // 0. 將被刪除標籤加入黑名單，保證任何地方都不會復活
    if (!Array.isArray(state.deletedVideoTags)) {
      state.deletedVideoTags = [];
    }
    if (!state.deletedVideoTags.includes(tagToDelete)) {
      state.deletedVideoTags.push(tagToDelete);
    }
    saveProgress(STORAGE_KEY_DELETED_VIDEO_TAGS, state.deletedVideoTags);

    // 1. 從 state.customVideoTags 移除
    if (!Array.isArray(state.customVideoTags) || state.customVideoTags.length === 0) {
      state.customVideoTags = getAllVideoTags().filter(t => t !== '全部');
    }
    state.customVideoTags = state.customVideoTags.filter(t => t !== tagToDelete);

    // 2. 批次自所有影片移除該標籤
    let affectedCount = 0;
    (state.customVideos || []).forEach(v => {
      if (Array.isArray(v.tags) && v.tags.includes(tagToDelete)) {
        v.tags = v.tags.filter(t => t !== tagToDelete);
        affectedCount++;
      }
    });

    // 3. 從當前表單已選集合移除
    _activeFormSelectedTags.delete(tagToDelete);

    // 4. 若當前檢視篩選正是此標籤，重置回「全部」
    if (state.selectedVideoTag === tagToDelete) {
      state.selectedVideoTag = '全部';
    }

    saveCustomVideosAndSync();
    renderModalTagPool();
    renderVideoTags();
    renderVideoCards();
    showCsToast(`🗑️ 已刪除標籤「${tagToDelete}」${affectedCount > 0 ? `（已自 ${affectedCount} 部影片移除）` : ''}`);
  }

  function renderModalTagPool() {
    if (!DOM.videoFormTagsPool) return;
    const allTags = getAllVideoTags().filter(t => t !== '全部');
    DOM.videoFormTagsPool.innerHTML = allTags.map(tag => {
      const isSelected = _activeFormSelectedTags.has(tag);
      return `
        <span class="video-tag-choice ${isSelected ? 'selected' : ''}" data-choice-tag="${escapeHTML(tag)}">
          <span class="video-tag-choice-label" data-action="toggle">
            ${isSelected ? '✔ ' : '＋ '}${escapeHTML(tag)}
          </span>
          <span class="video-tag-choice-actions">
            <button type="button" class="btn-tag-edit" data-action="edit" data-tag="${escapeHTML(tag)}" title="重新命名標籤">✏️</button>
            <button type="button" class="btn-tag-del" data-action="del" data-tag="${escapeHTML(tag)}" title="刪除標籤">✕</button>
          </span>
        </span>
      `;
    }).join('');

    DOM.videoFormTagsPool.querySelectorAll('.video-tag-choice').forEach(choice => {
      const tag = choice.getAttribute('data-choice-tag');
      const toggleLabel = choice.querySelector('[data-action="toggle"]');
      const btnEdit = choice.querySelector('[data-action="edit"]');
      const btnDel = choice.querySelector('[data-action="del"]');

      if (toggleLabel) {
        toggleLabel.addEventListener('click', () => {
          if (_activeFormSelectedTags.has(tag)) {
            _activeFormSelectedTags.delete(tag);
          } else {
            _activeFormSelectedTags.add(tag);
          }
          renderModalTagPool();
        });
      }

      if (btnEdit) {
        btnEdit.addEventListener('click', (e) => {
          e.stopPropagation();
          const newName = prompt(`請輸入標籤「${tag}」的新名稱：`, tag);
          if (newName && newName.trim() && newName.trim() !== tag) {
            renameVideoTag(tag, newName.trim());
          }
        });
      }

      if (btnDel) {
        btnDel.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteVideoTag(tag);
        });
      }
    });
  }

  // ─── 免金鑰 Google 翻譯為繁體中文 (支援多國語言與簡轉繁) ──────────────
  async function translateToTraditionalChinese(text) {
    if (!text || typeof text !== 'string') return text;
    const trimmed = text.trim();
    if (!trimmed) return trimmed;

    // 1. 優先使用 Google Chrome 擴充專用端點 (支援 CORS、帶有 #shorts 多重井字標籤不觸發 WAF 阻擋)
    const chromeApiUrl = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=zh-TW&q=${encodeURIComponent(trimmed)}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    try {
      const resp = await fetch(chromeApiUrl, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (resp.ok) {
        const data = await resp.json();
        // Chrome 端點格式為 [["譯文", "原始語系"]] 或 ["譯文"]
        if (Array.isArray(data) && data.length > 0) {
          if (Array.isArray(data[0]) && data[0][0]) {
            return data[0][0];
          }
          if (typeof data[0] === 'string') {
            return data[0];
          }
        }
      }
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn('[Translate] Chrome endpoint failed, trying fallback:', err);
    }

    // 2. 備援端點 (gtx)
    const fallbackUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-TW&dt=t&q=${encodeURIComponent(trimmed)}`;
    const fbController = new AbortController();
    const fbTimeoutId = setTimeout(() => fbController.abort(), 4000);

    try {
      const resp = await fetch(fallbackUrl, { signal: fbController.signal });
      clearTimeout(fbTimeoutId);
      if (!resp.ok) return trimmed;
      const data = await resp.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const translated = data[0].map(item => item[0]).filter(Boolean).join('');
        return translated || trimmed;
      }
      return trimmed;
    } catch (err) {
      clearTimeout(fbTimeoutId);
      console.warn('[Translate] All translation endpoints failed, fallback to original:', err);
      return trimmed;
    }
  }

  // ─── YouTube 資訊自動擷取與雙語快取 ───────────────────────────────
  let _videoOriginalTitle = '';
  let _videoTranslatedTitle = '';
  let _isShowingOriginalTitle = false;

  async function fetchYouTubeVideoDetails(videoIdOrUrl) {
    const videoId = parseYouTubeId(videoIdOrUrl);
    if (!videoId) return null;

    const targetUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const apiUrl = `https://noembed.com/embed?url=${encodeURIComponent(targetUrl)}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    try {
      const resp = await fetch(apiUrl, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (!resp.ok) return null;
      const data = await resp.json();
      if (data && data.title) {
        return {
          title: data.title || '',
          author: data.author_name || '',
          videoId: videoId
        };
      }
      return null;
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn('[Video AutoFetch] Failed to fetch oEmbed details:', err);
      return null;
    }
  }

  async function handleAutoFetchVideoInfo(isManualClick = false) {
    if (!DOM.videoFormUrl) return;
    const rawVal = DOM.videoFormUrl.value.trim();
    if (!rawVal) {
      if (isManualClick) {
        showCsToast('請先輸入 YouTube 網址或影片 ID', 'info');
      }
      return;
    }

    const videoId = parseYouTubeId(rawVal);
    if (!videoId) {
      if (isManualClick) {
        showCsToast('⚠️ 無法解析有效 YouTube 影片 ID', 'error');
      }
      return;
    }

    const fetchBtn = DOM.btnAutoFetchVideoInfo;
    if (fetchBtn) {
      fetchBtn.classList.add('is-loading');
      fetchBtn.disabled = true;
    }

    try {
      const info = await fetchYouTubeVideoDetails(videoId);
      if (info && info.title) {
        const rawTitle = info.title;
        // 自動翻譯為繁體中文
        const zhTitle = await translateToTraditionalChinese(rawTitle);

        _videoOriginalTitle = rawTitle;
        _videoTranslatedTitle = zhTitle;
        _isShowingOriginalTitle = false;

        // 若翻譯與原文有差異，顯示切換原文/繁中按鈕
        if (DOM.btnToggleTitleLang && _videoOriginalTitle && _videoTranslatedTitle && _videoOriginalTitle !== _videoTranslatedTitle) {
          DOM.btnToggleTitleLang.classList.remove('hidden');
          if (DOM.toggleLangText) DOM.toggleLangText.textContent = '原文';
        } else if (DOM.btnToggleTitleLang) {
          DOM.btnToggleTitleLang.classList.add('hidden');
        }

        let titleUpdated = false;
        let authorUpdated = false;
        const titleToApply = _videoTranslatedTitle || _videoOriginalTitle;

        // 手動點擊強制覆蓋；失焦自動帶入僅在欄位為空時填入
        if (isManualClick || !DOM.videoFormTitle.value.trim()) {
          DOM.videoFormTitle.value = titleToApply;
          titleUpdated = true;
        }

        if (info.author && (isManualClick || !DOM.videoFormAuthor.value.trim())) {
          DOM.videoFormAuthor.value = info.author;
          authorUpdated = true;
        }

        // 柔和高亮視覺回饋
        if (titleUpdated && DOM.videoFormTitle) {
          DOM.videoFormTitle.classList.remove('field-auto-highlight');
          void DOM.videoFormTitle.offsetWidth; // 觸發重繪 (reflow)
          DOM.videoFormTitle.classList.add('field-auto-highlight');
          setTimeout(() => DOM.videoFormTitle && DOM.videoFormTitle.classList.remove('field-auto-highlight'), 1300);
        }

        if (authorUpdated && DOM.videoFormAuthor) {
          DOM.videoFormAuthor.classList.remove('field-auto-highlight');
          void DOM.videoFormAuthor.offsetWidth;
          DOM.videoFormAuthor.classList.add('field-auto-highlight');
          setTimeout(() => DOM.videoFormAuthor && DOM.videoFormAuthor.classList.remove('field-auto-highlight'), 1300);
        }

        if (isManualClick) {
          const hasTranslation = _videoOriginalTitle !== _videoTranslatedTitle;
          showCsToast(hasTranslation ? '✅ 已自動帶入繁體中文標題' : '✅ 已自動帶入影片資訊');
        }
      } else {
        if (isManualClick) {
          showCsToast('⚠️ 無法自動取得影片資訊，請手動填寫', 'error');
        }
      }
    } catch (err) {
      if (isManualClick) {
        showCsToast('⚠️ 取得影片資訊失敗，請手動填寫', 'error');
      }
    } finally {
      if (fetchBtn) {
        fetchBtn.classList.remove('is-loading');
        fetchBtn.disabled = false;
      }
    }
  }

  function initVideoEvents() {
    if (DOM.btnAddVideoBtn) {
      DOM.btnAddVideoBtn.addEventListener('click', () => openVideoModal(null));
    }
    if (DOM.videoModalCloseBtn) {
      DOM.videoModalCloseBtn.addEventListener('click', closeVideoModal);
    }
    if (DOM.videoModalBackdrop) {
      DOM.videoModalBackdrop.addEventListener('click', closeVideoModal);
    }
    if (DOM.btnVideoCancel) {
      DOM.btnVideoCancel.addEventListener('click', closeVideoModal);
    }

    // 自動帶入影片資訊 (加入 300ms 防抖去重，避免手機貼上與失焦連續重複觸發造成閃爍)
    let _autoFetchDebounceTimer = null;
    function triggerDebouncedAutoFetch() {
      clearTimeout(_autoFetchDebounceTimer);
      _autoFetchDebounceTimer = setTimeout(() => {
        if (DOM.videoFormUrl && DOM.videoFormUrl.value.trim()) {
          handleAutoFetchVideoInfo(false);
        }
      }, 300);
    }

    if (DOM.btnAutoFetchVideoInfo) {
      DOM.btnAutoFetchVideoInfo.addEventListener('click', () => {
        clearTimeout(_autoFetchDebounceTimer);
        handleAutoFetchVideoInfo(true);
      });
    }
    if (DOM.videoFormUrl) {
      DOM.videoFormUrl.addEventListener('blur', triggerDebouncedAutoFetch);
      DOM.videoFormUrl.addEventListener('paste', triggerDebouncedAutoFetch);
    }

    // 標題語言切換（繁中譯文 / 原始標題）
    if (DOM.btnToggleTitleLang) {
      DOM.btnToggleTitleLang.addEventListener('click', () => {
        if (!DOM.videoFormTitle) return;
        if (!_videoOriginalTitle || !_videoTranslatedTitle) return;

        if (!_isShowingOriginalTitle) {
          DOM.videoFormTitle.value = _videoOriginalTitle;
          _isShowingOriginalTitle = true;
          if (DOM.toggleLangText) DOM.toggleLangText.textContent = '繁中';
          showCsToast('已切換為原始標題', 'info');
        } else {
          DOM.videoFormTitle.value = _videoTranslatedTitle;
          _isShowingOriginalTitle = false;
          if (DOM.toggleLangText) DOM.toggleLangText.textContent = '原文';
          showCsToast('已切換為繁體中文譯文', 'info');
        }

        DOM.videoFormTitle.classList.remove('field-auto-highlight');
        void DOM.videoFormTitle.offsetWidth;
        DOM.videoFormTitle.classList.add('field-auto-highlight');
        setTimeout(() => DOM.videoFormTitle && DOM.videoFormTitle.classList.remove('field-auto-highlight'), 1000);
      });
    }

    // 加入新標籤
    const handleAddNewTag = () => {
      if (!DOM.videoFormNewTagInput) return;
      const newTag = DOM.videoFormNewTagInput.value.trim();
      if (!newTag) return;
      if (newTag === '全部') {
        alert('「全部」為系統保留標籤名稱，請使用其他名稱！');
        return;
      }
      // 若曾被刪除過，從 deletedVideoTags 移除（解除黑名單）
      if (Array.isArray(state.deletedVideoTags) && state.deletedVideoTags.includes(newTag)) {
        state.deletedVideoTags = state.deletedVideoTags.filter(t => t !== newTag);
        saveProgress(STORAGE_KEY_DELETED_VIDEO_TAGS, state.deletedVideoTags);
      }
      if (!state.customVideoTags.includes(newTag)) {
        state.customVideoTags.push(newTag);
      }
      _activeFormSelectedTags.add(newTag);
      DOM.videoFormNewTagInput.value = '';
      renderModalTagPool();
      saveCustomVideosAndSync();
    };

    if (DOM.btnVideoAddTag) {
      DOM.btnVideoAddTag.addEventListener('click', handleAddNewTag);
    }
    if (DOM.videoFormNewTagInput) {
      DOM.videoFormNewTagInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleAddNewTag();
        }
      });
    }

    // 複製雲端代碼
    if (DOM.btnCopyCloudCode && DOM.videoCurrentCloudCode) {
      DOM.btnCopyCloudCode.addEventListener('click', () => {
        const code = DOM.videoCurrentCloudCode.textContent.trim();
        if (code) {
          navigator.clipboard.writeText(code).then(() => {
            const originalText = DOM.btnCopyCloudCode.textContent;
            DOM.btnCopyCloudCode.textContent = '已複製！';
            setTimeout(() => {
              DOM.btnCopyCloudCode.textContent = originalText;
            }, 1800);
          }).catch(err => {
            alert('複製失敗，代碼為：' + code);
          });
        }
      });
    }

    // 刪除參考影片
    if (DOM.btnVideoDelete) {
      DOM.btnVideoDelete.addEventListener('click', () => {
        const idToDelete = DOM.videoFormId.value;
        if (!idToDelete) return;
        if (confirm('確定要刪除這部參考影片嗎？')) {
          state.customVideos = state.customVideos.filter(v => v.id !== idToDelete);
          if (!Array.isArray(state.deletedVideoIds)) {
            state.deletedVideoIds = [];
          }
          if (!state.deletedVideoIds.includes(idToDelete)) {
            state.deletedVideoIds.push(idToDelete);
          }
          if (state.currentVideoId === idToDelete) {
            state.currentVideoId = null;
            try { localStorage.removeItem(STORAGE_KEY_ACTIVE_VIDEO); } catch (e) {}
          }
          if (state.videoProgress && state.videoProgress[idToDelete]) {
            delete state.videoProgress[idToDelete];
            saveVideoProgressAndSync();
          }
          saveCustomVideosAndSync();
          closeVideoModal();
          renderVideoSection();
        }
      });
    }

    // 儲存影片（表單提交）
    if (DOM.videoForm) {
      DOM.videoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const urlInput = DOM.videoFormUrl.value.trim();
        const titleInput = DOM.videoFormTitle.value.trim();
        if (!urlInput || !titleInput) {
          alert('請填寫影片網址與標題！');
          return;
        }

        const videoId = parseYouTubeId(urlInput);
        if (!videoId) {
          alert('無法解析有效的 YouTube 影片 ID，請檢查網址！');
          return;
        }

        const editId = DOM.videoFormId.value;
        const tags = Array.from(_activeFormSelectedTags).filter(t => t !== '我的自訂');

        const videoData = {
          id: editId || 'video_custom_' + Date.now(),
          videoId: videoId,
          title: titleInput,
          author: (DOM.videoFormAuthor && DOM.videoFormAuthor.value.trim()) || '精選創作者',
          url: urlInput.startsWith('http') ? urlInput : `https://www.youtube.com/watch?v=${videoId}`,
          tags: tags,
          note: (DOM.videoFormNote && DOM.videoFormNote.value.trim()) || '',
          cloudCode: (DOM.videoFormCloudCode && DOM.videoFormCloudCode.value.trim()) || '',
          isDefault: false,
          updatedAt: new Date().toISOString()
        };

        // 若該影片曾存在於已刪除黑名單中，自動解禁
        if (Array.isArray(state.deletedVideoIds)) {
          state.deletedVideoIds = state.deletedVideoIds.filter(id => id !== videoData.id && id !== editId);
        }

        if (editId) {
          const idx = state.customVideos.findIndex(v => v.id === editId);
          if (idx > -1) {
            state.customVideos[idx] = { ...state.customVideos[idx], ...videoData };
          } else {
            state.customVideos.push(videoData);
          }
        } else {
          videoData.createdAt = new Date().toISOString();
          state.customVideos.unshift(videoData);
        }

        state.currentVideoId = videoData.id;
        saveProgress(STORAGE_KEY_ACTIVE_VIDEO, state.currentVideoId);
        saveCustomVideosAndSync();
        closeVideoModal();
        renderVideoSection();
      });
    }

    // ESC 鍵關閉 Modal
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && DOM.videoModal && !DOM.videoModal.classList.contains('hidden')) {
        closeVideoModal();
      }
      if (e.key === 'Escape' && DOM.shortsModal && !DOM.shortsModal.classList.contains('hidden')) {
        DOM.shortsModal.classList.add('hidden');
        if (DOM.shortsPlayerNative) {
          DOM.shortsPlayerNative.pause();
          DOM.shortsPlayerNative.src = '';
        }
      }
    });

    // 離線 5x5 Shorts 彈窗播放器控制 (適用 iPad 飛航無網路環境)
    if (DOM.btnShortsClose) {
      DOM.btnShortsClose.addEventListener('click', () => {
        if (DOM.shortsModal) DOM.shortsModal.classList.add('hidden');
        if (DOM.shortsPlayerNative) {
          DOM.shortsPlayerNative.pause();
          DOM.shortsPlayerNative.src = '';
        }
      });
    }
    if (DOM.shortsModal) {
      DOM.shortsModal.addEventListener('click', (e) => {
        if (e.target === DOM.shortsModal) {
          DOM.shortsModal.classList.add('hidden');
          if (DOM.shortsPlayerNative) {
            DOM.shortsPlayerNative.pause();
            DOM.shortsPlayerNative.src = '';
          }
        }
      });
    }

    // 離線 5x5 Shorts 點擊攔截：使用 capture: true 捕獲階段，絕對優先阻斷任何外部跳轉
    document.addEventListener('click', (e) => {
      const isOfflineMode = (typeof window !== 'undefined' && window.POKOPIA_OFFLINE);
      if (!isOfflineMode) return;
      const btn = e.target.closest('.pkm-btn-habitat-5x5, .pkm-modal-habitat-5x5-btn');
      if (!btn) return;

      e.preventDefault();
      e.stopPropagation();

      let vid = btn.getAttribute('data-vid') || '';
      if (!vid) {
        const href = btn.getAttribute('href') || '';
        const match = href.match(/(?:shorts\/|5x5\/)([a-zA-Z0-9_-]+)/);
        if (match && match[1]) vid = match[1];
      }

      const modalEl = DOM.shortsModal || document.getElementById('shortsModal');
      const playerEl = DOM.shortsPlayerNative || document.getElementById('shortsPlayerNative');

      if (vid && modalEl && playerEl) {
        playerEl.src = `assets/videos/5x5/${encodeURIComponent(vid)}.mp4`;
        modalEl.classList.remove('hidden');
        playerEl.play().catch(() => {});
      } else if (!vid) {
        if (typeof showCsToast === 'function') {
          showCsToast('⚠️ 找不到此棲息地的 5x5 本機影片代碼', 'error');
        }
      } else if (!modalEl || !playerEl) {
        if (typeof showCsToast === 'function') {
          showCsToast('⚠️ 原生播放器元件未就緒，請重新整理頁面', 'error');
        }
      }
    }, true);

    // 進度快照管理 (離線/線上雙向資料備份與注入)
    function setupSnapshotManager() {
      const btnOpen = document.getElementById('btnSnapshotModal');
      const modal = document.getElementById('snapshotModal');
      const btnClose = document.getElementById('btnCloseSnapshotModal');
      const btnExport = document.getElementById('btnExportSnapshot');
      const btnImport = document.getElementById('btnImportSnapshot');
      const textarea = document.getElementById('snapshotTextarea');
      const msg = document.getElementById('snapshotStatusMsg');

      if (!btnOpen || !modal) return;

      btnOpen.addEventListener('click', () => {
        modal.classList.remove('hidden');
        if (msg) msg.textContent = '';
      });
      if (btnClose) {
        btnClose.addEventListener('click', () => {
          modal.classList.add('hidden');
        });
      }
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
      });

      if (btnExport) {
        btnExport.addEventListener('click', () => {
          try {
            const keys = [
              'pokopia_cat_checked',
              'pokopia_pkm_checked',
              'pokopia_pkm_built_v1',
              'pokopia_build_queue_v1',
              'pokopia_hab_checked',
              'pokopia_custom_storage',
              'pokopia_autofarm_checked',
              'pokopia_human_records_checked_v1',
              'pokopia_matchmaker_groups_v1',
              'pokopia_bench_overrides',
              'pokopia_region_assignments',
              'pokopia_custom_videos',
              'pokopia_custom_video_tags',
              'pokopia_deleted_video_tags',
              'pokopia_autofarm_authed_v1',
              'pokopia_voxel_overrides_buzz',
              'pokopia_voxel_overrides_bulbasaur',
              'pokopia_voxel_overrides_bulbasaur28',
              'pokopia_voxel_overrides_bulbasaur28_v2',
              'pokopia_voxel_overrides_ivysaur',
              'pokopia_voxel_overrides_ivysaur40',
              'pokopia_voxel_overrides_venusaur80',
              'pokopia_voxel_overrides_venusaur80_v2',
              'pokopia_voxel_overrides_venusaur'
            ];
            const dump = {
              version: 'PokopiaSnapshot_v1',
              timestamp: Date.now(),
              data: {}
            };
            keys.forEach(k => {
              const val = localStorage.getItem(k);
              if (val !== null) dump.data[k] = val;
            });
            const jsonStr = JSON.stringify(dump, null, 2);
            if (textarea) textarea.value = jsonStr;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(jsonStr).then(() => {
                if (msg) {
                  msg.style.color = '#10b981';
                  msg.textContent = '✓ 已成功產生快照並複製到剪貼簿！';
                }
              }).catch(() => {
                if (msg) {
                  msg.style.color = '#10b981';
                  msg.textContent = '✓ 快照已生成於文字框，請全選複製。';
                }
              });
            } else {
              if (msg) {
                msg.style.color = '#10b981';
                msg.textContent = '✓ 快照已生成於文字框，請全選複製。';
              }
            }
          } catch (e) {
            if (msg) {
              msg.style.color = '#ef4444';
              msg.textContent = '❌ 快照產生失敗：' + e.message;
            }
          }
        });
      }

      if (btnImport) {
        btnImport.addEventListener('click', () => {
          if (!textarea || !textarea.value.trim()) {
            if (msg) {
              msg.style.color = '#ef4444';
              msg.textContent = '⚠️ 請先在文字框中貼上快照 JSON！';
            }
            return;
          }
          try {
            const parsed = JSON.parse(textarea.value.trim());
            if (!parsed || !parsed.data) {
              throw new Error('無效的快照格式');
            }
            let count = 0;
            Object.keys(parsed.data).forEach(k => {
              localStorage.setItem(k, parsed.data[k]);
              count++;
            });
            if (msg) {
              msg.style.color = '#10b981';
              msg.textContent = `🎉 成功匯入 ${count} 筆進度！2 秒後自動重整套用...`;
            }
            setTimeout(() => {
              location.reload();
            }, 1500);
          } catch (e) {
            if (msg) {
              msg.style.color = '#ef4444';
              msg.textContent = '❌ 匯入失敗：' + e.message;
            }
          }
        });
      }
    }
    setupSnapshotManager();
  }

  // 暴露參考影片管理器 API
  window.PokopiaVideoManager = {
    getAllVideos,
    getAllVideoTags,
    renderVideoSection,
    openVideoModal,
    closeVideoModal,
    parseYouTubeId,
    formatPlaybackTime,
    recordCurrentVideoProgress,
    restartCurrentVideoFromBeginning,
    getVideoProgress: () => state.videoProgress
  };

  /* ═══════════════════════════════════════════════════════════════════
     3D 角色藍圖館 (3D Character Blueprint Gallery) - 雙角色體素工作台
     ═══════════════════════════════════════════════════════════════════ */
  const buzzState = {
    curMode: getSaved3DMode('buzz', 'full'),
    curLayer: getSaved3DLayer('buzz', 1),
    zoom: { scale: 1.0, panX: 0, panY: 0 },
    three: {
      isInit: false,
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      instancedMesh: null,
      blockDataList: [],
      animFrameId: null
    }
  };

  const bulbaState = {
    curChar: (typeof initialNav !== 'undefined' && initialNav.subChar) ? initialNav.subChar : getSaved3DChar(),
    curMode: getSaved3DMode('bulba', 'full'),
    curLayer: getSaved3DLayer('bulba', 1),
    zoom: { scale: 1.0, panX: 0, panY: 0 },
    three: {
      isInit: false,
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      instancedMesh: null,
      blockDataList: [],
      animFrameId: null
    }
  };

  const bulba28State = {
    curMode: getSaved3DMode('bulba28', 'full'),
    curLayer: getSaved3DLayer('bulba28', 1),
    zoom: { scale: 1.0, panX: 0, panY: 0 },
    three: {
      isInit: false,
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      instancedMesh: null,
      ghostInstancedMesh: null,
      blockDataList: [],
      animFrameId: null
    }
  };

  const bulba28V2State = {
    curMode: getSaved3DMode('bulba28_v2', 'full'),
    curLayer: getSaved3DLayer('bulba28_v2', 1),
    zoom: { scale: 1.0, panX: 0, panY: 0 },
    three: {
      isInit: false,
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      instancedMesh: null,
      ghostInstancedMesh: null,
      blockDataList: [],
      animFrameId: null
    }
  };

  const ivysaur40State = {
    curMode: getSaved3DMode('ivysaur40', getSaved3DMode('ivysaur43', 'full')),
    curLayer: getSaved3DLayer('ivysaur40', getSaved3DLayer('ivysaur43', 1)),
    zoom: { scale: 1.0, panX: 0, panY: 0 },
    three: {
      isInit: false,
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      instancedMesh: null,
      blockDataList: [],
      animFrameId: null
    }
  };
  const ivysaur43State = ivysaur40State;

  const ivysaurState = {
    curMode: getSaved3DMode('ivysaur', 'full'),
    curLayer: getSaved3DLayer('ivysaur', 1),
    zoom: { scale: 1.0, panX: 0, panY: 0 },
    three: {
      isInit: false,
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      instancedMesh: null,
      blockDataList: [],
      animFrameId: null
    }
  };

  const venusaur80State = {
    curMode: getSaved3DMode('venusaur80', 'full'),
    curLayer: getSaved3DLayer('venusaur80', 1),
    zoom: { scale: 1.0, panX: 0, panY: 0 },
    three: {
      isInit: false,
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      instancedMesh: null,
      ghostInstancedMesh: null,
      blockDataList: [],
      animFrameId: null
    }
  };

  const venusaur80V2State = {
    curMode: getSaved3DMode('venusaur80_v2', 'full'),
    curLayer: getSaved3DLayer('venusaur80_v2', 1),
    zoom: { scale: 1.0, panX: 0, panY: 0 },
    three: {
      isInit: false,
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      instancedMesh: null,
      ghostInstancedMesh: null,
      blockDataList: [],
      animFrameId: null
    }
  };

  const venusaurState = {
    curMode: getSaved3DMode('venusaur', 'full'),
    curLayer: getSaved3DLayer('venusaur', 1),
    zoom: { scale: 1.0, panX: 0, panY: 0 },
    three: {
      isInit: false,
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      instancedMesh: null,
      blockDataList: [],
      animFrameId: null
    }
  };

  const buzzBalloonState = {
    curMode: getSaved3DMode('buzz_balloon', 'full'),
    curLayer: getSaved3DLayer('buzz_balloon', 1),
    zoom: { scale: 1.0, panX: 0, panY: 0 },
    three: {
      isInit: false,
      scene: null,
      camera: null,
      renderer: null,
      controls: null,
      instancedMesh: null,
      ghostInstancedMesh: null,
      blockDataList: [],
      animFrameId: null
    }
  };

  // ═══════════════════════════════════════════════════════════════════
  // 3D 渲染生命週期與按需渲染引擎 (Render-on-Demand & Zero-Overhead)
  // ═══════════════════════════════════════════════════════════════════
  function getThreeStateByChar(charKey) {
    if (charKey === 'buzz') return buzzState.three;
    if (charKey === 'buzz_balloon') return buzzBalloonState.three;
    if (charKey === 'bulba28' || charKey === 'bulbasaur28') return bulba28State.three;
    if (charKey === 'bulba28_v2' || charKey === 'bulbasaur28_v2') return bulba28V2State.three;
    if (charKey === 'bulba' || charKey === 'bulbasaur') return bulbaState.three;
    if (charKey === 'ivysaur40' || charKey === 'ivysaur43') return ivysaur40State.three;
    if (charKey === 'ivysaur') return ivysaurState.three;
    if (charKey === 'venusaur80' || charKey === 'venusaur_80') return venusaur80State.three;
    if (charKey === 'venusaur80_v2' || charKey === 'venusaur80v2') return venusaur80V2State.three;
    if (charKey === 'venusaur') return venusaurState.three;
    return null;
  }

  // 單次請求重繪 (Render on Demand，視角靜止時 0% GPU 佔用)
  function requestThreeRender(charKey) {
    const t = getThreeStateByChar(charKey);
    if (!t || !t.isInit || !t.renderer || !t.scene || !t.camera) return;
    if (t.renderRequested) return;
    t.renderRequested = true;
    requestAnimationFrame(() => {
      t.renderRequested = false;
      if (t.controls) t.controls.update();
      if (t.camera && typeof t.camera.updateMatrixWorld === 'function') {
        t.camera.updateMatrixWorld(true);
      }
      if (typeof t._updateDimensions === 'function' && !t._isUpdatingDims) {
        t._isUpdatingDims = true;
        try { t._updateDimensions(); } catch (_) {}
        t._isUpdatingDims = false;
      }
      t.renderer.render(t.scene, t.camera);
    });
  }

  // 停止指定角色的 3D 渲染 (Zero-Overhead 背景休眠)
  function stopThreeRendering(charKey) {
    const t = getThreeStateByChar(charKey);
    if (!t) return;
    if (t.animFrameId) {
      cancelAnimationFrame(t.animFrameId);
      t.animFrameId = null;
    }
  }

  // 啟動指定角色的 3D 渲染 (Bloxelizer 按需渲染架構：靜止時 0% GPU 佔用，互動與連動時即時單幀/順暢刷新)
  function startThreeRendering(charKey) {
    ['buzz', 'buzz_balloon', 'bulba28', 'bulbasaur28', 'bulba28_v2', 'bulbasaur28_v2', 'bulbasaur', 'ivysaur40', 'ivysaur43', 'ivysaur', 'venusaur80', 'venusaur80_v2', 'venusaur'].forEach(k => {
      if (k !== charKey && (charKey !== 'bulba' || k !== 'bulbasaur')) {
        stopThreeRendering(k);
      }
    });

    const t = getThreeStateByChar(charKey);
    if (!t || !t.isInit || !t.renderer || !t.scene || !t.camera) return;

    // 立即觸發首幀按需渲染
    requestThreeRender(charKey);

    // 拖曳鏡頭時即時平滑刷新
    if (t.controls && !t._hasDemandListener) {
      t.controls.addEventListener('change', () => requestThreeRender(charKey));
      t._hasDemandListener = true;
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // 2D 切片點陣獨立鏡像對稱控制器 (100% 獨立解耦，不依賴 3D 引擎)
  // ═══════════════════════════════════════════════════════════════════
  function handleCellMirrorHover(gridEl, charKey, sourceCell, isEnter) {
    if (!gridEl) return;
    if (gridEl._activeMirrorCell) {
      const c = gridEl._activeMirrorCell;
      c.classList.remove('ve-cell-mirror-ghost', 'delete', 've-ghost-paint');
      if (c._origBg !== undefined) {
        c.style.backgroundColor = c._origBg;
        delete c._origBg;
      }
      gridEl._activeMirrorCell = null;
    }

    if (!isEnter || !sourceCell || sourceCell.dataset.x === undefined) return;

    // 只有在體素編輯器啟用狀態時，才計算並顯示鏡像對稱金色指示
    if (typeof VoxelDeltaStore === 'undefined' || !VoxelDeltaStore.state || !VoxelDeltaStore.state.editorMode) {
      return;
    }

    const x = Number(sourceCell.dataset.x);
    const z = Number(sourceCell.dataset.z);

    // 取得角色的對稱軸座標
    let symX = null;
    if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getSymmetryX) {
      symX = VoxelDeltaStore.getSymmetryX(x, charKey);
    } else {
      const bounds = { buzz: 40, bulba: 35, bulbasaur: 35, ivysaur: 100, venusaur: 100 };
      if (bounds[charKey] !== undefined) symX = bounds[charKey] - x;
    }

    // 中心軸自身格子不重複顯示金色發光提示
    if (symX === null || symX === x) return;

    // 優先使用記憶體座標查表 O(1) 瞬時提取，徹底消滅全域 querySelector 遍歷
    const targetCell = (gridEl._cellMap ? gridEl._cellMap.get(`${symX},${z}`) : gridEl.querySelector(`.bulba-cell[data-x="${symX}"][data-z="${z}"]`));
    if (targetCell) {
      gridEl._activeMirrorCell = targetCell;
      targetCell.classList.add('ve-cell-mirror-ghost');
      targetCell._origBg = targetCell.style.backgroundColor || '';

      const isDelete = (VoxelDeltaStore.state.tool === 'delete');
      if (isDelete) {
        targetCell.classList.add('delete');
      } else {
        targetCell.classList.add('ve-ghost-paint');
        const srcColor = sourceCell.dataset.color || sourceCell.style.backgroundColor;
        if (srcColor && !srcColor.includes('rgba(56, 189, 248, 0.04)') && !srcColor.includes('rgba(52, 211, 153, 0.04)')) {
          targetCell.style.backgroundColor = srcColor;
        } else {
          const selBid = VoxelDeltaStore.state.selectedBid;
          const base = (VoxelDeltaStore.getBaseData) ? VoxelDeltaStore.getBaseData(charKey) : null;
          if (base && base.palette && selBid !== null && base.palette[selBid]) {
            targetCell.style.backgroundColor = base.palette[selBid].color;
          } else {
            targetCell.style.backgroundColor = '#facc15';
          }
        }
      }
    }
  }

  // 頂層單一事件委派（Event Delegation）：徹底消除 40,000 個事件監聽器與記憶體回流卡死
  function setupGridEventDelegation(gridEl, charKey, tooltipEl, tooltipColor, tooltipText) {
    if (!gridEl || gridEl._hasGridDelegation) return;
    gridEl._hasGridDelegation = true;

    let curHoveredCell = null;

    gridEl.addEventListener('pointerover', (e) => {
      const cell = e.target.closest('.bulba-cell');
      if (!cell || cell === curHoveredCell) return;
      curHoveredCell = cell;

      if (cell.dataset.name && tooltipEl && tooltipColor && tooltipText) {
        tooltipColor.style.backgroundColor = cell.dataset.color || '#64a395';
        tooltipText.textContent = `${cell.dataset.name} (${cell.dataset.coord || `X: ${cell.dataset.x}, Z: ${cell.dataset.z}`})`;
        tooltipEl.classList.remove('hidden');
      } else if (tooltipEl) {
        tooltipEl.classList.add('hidden');
      }

      if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.editorMode) {
        handleCellMirrorHover(gridEl, charKey, cell, true);
      }
    });

    gridEl.addEventListener('pointerleave', () => {
      curHoveredCell = null;
      if (tooltipEl) tooltipEl.classList.add('hidden');
      handleCellMirrorHover(gridEl, charKey, null, false);
    });
  }

  function applyWorkspaceZoomPan(workspace, zoomObj) {
    if (!workspace) return;
    workspace.style.transform = `translate(${zoomObj.panX}px, ${zoomObj.panY}px) scale(${zoomObj.scale})`;
  }

  // 自適應全覽引擎 (Fit to View)：動態計算最適合框框的縮放比例，保證尺規與方塊 100% 完整無裁切
  function fitWorkspaceToContainer(workspace, container, zoomObj) {
    if (!workspace || !container || !zoomObj) return;
    const containerW = container.clientWidth || 800;
    const containerH = container.clientHeight || 580;

    // 取得工作區未經過 CSS scale 轉換時的實際寬高
    const wsW = workspace.offsetWidth || workspace.scrollWidth || 600;
    const wsH = workspace.offsetHeight || workspace.scrollHeight || 350;

    // 預留四周安全邊距 (防切到尺規邊框)
    const availW = Math.max(80, containerW - 32);
    const availH = Math.max(80, containerH - 32);

    const scaleW = availW / wsW;
    const scaleH = availH / wsH;
    let fitScale = Math.min(scaleW, scaleH, 2.2);
    fitScale = Math.max(0.30, Number(fitScale.toFixed(2)));

    zoomObj.scale = fitScale;
    zoomObj.panX = 0;
    zoomObj.panY = 0;
    applyWorkspaceZoomPan(workspace, zoomObj);
  }

  function changeSliceZoom(workspace, zoomObj, factor, isReset = false, container = null) {
    if (isReset) {
      if (container) {
        fitWorkspaceToContainer(workspace, container, zoomObj);
        return;
      }
      zoomObj.scale = 1.0;
      zoomObj.panX = 0;
      zoomObj.panY = 0;
    } else {
      const newScale = zoomObj.scale * factor;
      zoomObj.scale = Math.min(10.0, Math.max(0.30, Number(newScale.toFixed(2))));
    }
    applyWorkspaceZoomPan(workspace, zoomObj);
  }

  function setupSliceZoomPan(container, workspace, zoomObj) {
    if (!container || !workspace) return;

    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialPanX = 0;
    let initialPanY = 0;

    // 滾輪平滑縮放 (依滑鼠位置中心錨定 Zoom to Cursor)
    container.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.22 : 0.82;
      const newScale = Math.min(10.0, Math.max(0.30, Number((zoomObj.scale * factor).toFixed(3))));
      if (newScale !== zoomObj.scale) {
        const rect = container.getBoundingClientRect();
        // 計算滑鼠相對於容器可視中心的距離
        const mouseX = e.clientX - rect.left - rect.width / 2;
        const mouseY = e.clientY - rect.top - rect.height / 2;
        const scaleRatio = newScale / zoomObj.scale;
        // 錨定游標位置，精準補償 panX 與 panY
        zoomObj.panX = Math.round(mouseX - scaleRatio * (mouseX - zoomObj.panX));
        zoomObj.panY = Math.round(mouseY - scaleRatio * (mouseY - zoomObj.panY));
        zoomObj.scale = newScale;
        applyWorkspaceZoomPan(workspace, zoomObj);
      }
    }, { passive: false });

    // 拖曳平移 (Pointer Events: 滑鼠與觸控完全相容，嚴格過濾工具列與編輯操作)
    container.addEventListener('pointerdown', (e) => {
      // 按住 Shift 鍵作為直接框選排除區，絕不誤觸畫布拖曳平移
      if (e.shiftKey) return;

      // 點擊按鈕、輸入框、或 2D 體素工具列/膠囊面板任何區域，絕不觸發畫布拖曳平移
      if (e.target.closest('button, input, .voxel-editor-2d-toolbar, .voxel-editor-toolbar, .ve-toggle-capsule, .ve-palette-dock')) return;

      // 當處於體素編輯模式且不是選取純視角時，點選方塊格子不誤觸畫布平移
      if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state.editorMode && VoxelDeltaStore.state.tool !== 'rotate') {
        if (e.target.closest('.bulba-cell')) return;
      }

      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      initialPanX = zoomObj.panX;
      initialPanY = zoomObj.panY;
      container.classList.add('is-panning');
      try { container.setPointerCapture(e.pointerId); } catch (_) {}
    });

    container.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      zoomObj.panX = Math.round(initialPanX + dx);
      zoomObj.panY = Math.round(initialPanY + dy);
      applyWorkspaceZoomPan(workspace, zoomObj);
    });

    const stopPan = (e) => {
      if (!isDragging) return;
      isDragging = false;
      container.classList.remove('is-panning');
      try { container.releasePointerCapture(e.pointerId); } catch (_) {}
    };

    container.addEventListener('pointerup', stopPan);
    container.addEventListener('pointercancel', stopPan);
  }

  function switchCharacterBlueprint(char) {
    bulbaState.curChar = char;
    save3DState(char);
    if (typeof syncNavStateToURLAndStorage === 'function') {
      syncNavStateToURLAndStorage();
    }
    if (typeof startThreeRendering === 'function') {
      startThreeRendering(char);
    }
    if (DOM.btnSubBuzz) DOM.btnSubBuzz.classList.toggle('active', char === 'buzz');
    if (DOM.btnSubBulba28) DOM.btnSubBulba28.classList.toggle('active', char === 'bulba28');
    if (DOM.btnSubBulba28V2) DOM.btnSubBulba28V2.classList.toggle('active', char === 'bulba28_v2');
    if (DOM.btnSubBulba) DOM.btnSubBulba.classList.toggle('active', char === 'bulba');
    if (DOM.btnSubIvysaur40) DOM.btnSubIvysaur40.classList.toggle('active', char === 'ivysaur40' || char === 'ivysaur43');
    if (DOM.btnSubIvysaur43) DOM.btnSubIvysaur43.classList.toggle('active', char === 'ivysaur40' || char === 'ivysaur43');
    if (DOM.btnSubIvysaur) DOM.btnSubIvysaur.classList.toggle('active', char === 'ivysaur');
    if (DOM.btnSubVenusaur80) DOM.btnSubVenusaur80.classList.toggle('active', char === 'venusaur80');
    if (DOM.btnSubVenusaur80V2) DOM.btnSubVenusaur80V2.classList.toggle('active', char === 'venusaur80_v2');
    if (DOM.btnSubVenusaur) DOM.btnSubVenusaur.classList.toggle('active', char === 'venusaur');
    if (DOM.btnSubBuzzBalloon) DOM.btnSubBuzzBalloon.classList.toggle('active', char === 'buzz_balloon');

    // 確保手機版橫向膠囊切換列將當前選中角色按鈕平滑置中顯示，防止兩側裁切
    const activePill = (char === 'buzz') ? DOM.btnSubBuzz :
                      (char === 'buzz_balloon') ? DOM.btnSubBuzzBalloon :
                      (char === 'bulba28') ? DOM.btnSubBulba28 :
                      (char === 'bulba28_v2') ? DOM.btnSubBulba28V2 :
                      (char === 'bulba') ? DOM.btnSubBulba :
                      (char === 'ivysaur40' || char === 'ivysaur43') ? DOM.btnSubIvysaur40 :
                      (char === 'ivysaur') ? DOM.btnSubIvysaur :
                      (char === 'venusaur80') ? DOM.btnSubVenusaur80 :
                      (char === 'venusaur80_v2') ? DOM.btnSubVenusaur80V2 :
                      (char === 'venusaur') ? DOM.btnSubVenusaur : null;
    if (activePill && typeof activePill.scrollIntoView === 'function') {
      activePill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }

    if (DOM.paneBuzz) DOM.paneBuzz.classList.toggle('hidden', char !== 'buzz');
    if (DOM.paneBuzzBalloon) DOM.paneBuzzBalloon.classList.toggle('hidden', char !== 'buzz_balloon');
    if (DOM.paneBulba28) DOM.paneBulba28.classList.toggle('hidden', char !== 'bulba28');
    if (DOM.paneBulba28V2) DOM.paneBulba28V2.classList.toggle('hidden', char !== 'bulba28_v2');
    if (DOM.paneBulba) DOM.paneBulba.classList.toggle('hidden', char !== 'bulba');
    if (DOM.paneIvysaur40) DOM.paneIvysaur40.classList.toggle('hidden', char !== 'ivysaur40' && char !== 'ivysaur43');
    if (DOM.paneIvysaur43) DOM.paneIvysaur43.classList.toggle('hidden', char !== 'ivysaur40' && char !== 'ivysaur43');
    if (DOM.paneIvysaur) DOM.paneIvysaur.classList.toggle('hidden', char !== 'ivysaur');
    if (DOM.paneVenusaur80) DOM.paneVenusaur80.classList.toggle('hidden', char !== 'venusaur80');
    if (DOM.paneVenusaur80V2) DOM.paneVenusaur80V2.classList.toggle('hidden', char !== 'venusaur80_v2');
    if (DOM.paneVenusaur) DOM.paneVenusaur.classList.toggle('hidden', char !== 'venusaur');

    // 守護 Bloxelizer 控制器與尺寸標註層常駐掛載
    const normKey = (char === 'bulba') ? 'bulbasaur' : (char === 'bulba28') ? 'bulbasaur28' : (char === 'bulba28_v2') ? 'bulbasaur28_v2' : (char === 'ivysaur43') ? 'ivysaur40' : char;
    const curT = getThreeStateByChar(normKey);
    const curCanvas = (char === 'buzz') ? DOM.buzz3dCanvas :
                      (char === 'buzz_balloon') ? DOM.buzz_balloon_3dCanvas :
                      (char === 'bulba28') ? DOM.bulba28_3dCanvas :
                      (char === 'bulba28_v2') ? DOM.bulba28V2_3dCanvas :
                      (char === 'ivysaur40' || char === 'ivysaur43') ? (DOM.ivysaur40_3dCanvas || DOM.ivysaur43_3dCanvas) :
                      (char === 'ivysaur') ? DOM.ivysaur3dCanvas :
                      (char === 'venusaur80') ? DOM.venusaur80_3dCanvas :
                      (char === 'venusaur80_v2') ? DOM.venusaur80_v2_3dCanvas :
                      (char === 'venusaur') ? DOM.venusaur3dCanvas : DOM.bulba3dCanvas;
    const curData = (char === 'buzz') ? (typeof BUZZ_VOXEL_DATA !== 'undefined' ? BUZZ_VOXEL_DATA : null) :
                    (char === 'buzz_balloon') ? (typeof BUZZ_BALLOON_VOXEL_DATA !== 'undefined' ? BUZZ_BALLOON_VOXEL_DATA : null) :
                    (char === 'bulba28') ? (typeof BULBASAUR_28_VOXEL_DATA !== 'undefined' ? BULBASAUR_28_VOXEL_DATA : null) :
                    (char === 'bulba28_v2') ? (typeof BULBASAUR_28_V2_VOXEL_DATA !== 'undefined' ? BULBASAUR_28_V2_VOXEL_DATA : null) :
                    (char === 'ivysaur40' || char === 'ivysaur43') ? (typeof IVYSAUR_40_VOXEL_DATA !== 'undefined' ? IVYSAUR_40_VOXEL_DATA : (typeof IVYSAUR_43_VOXEL_DATA !== 'undefined' ? IVYSAUR_43_VOXEL_DATA : null)) :
                    (char === 'ivysaur') ? (typeof IVYSAUR_VOXEL_DATA !== 'undefined' ? IVYSAUR_VOXEL_DATA : null) :
                    (char === 'venusaur80') ? (typeof VENUSAUR_80_VOXEL_DATA !== 'undefined' ? VENUSAUR_80_VOXEL_DATA : null) :
                    (char === 'venusaur80_v2') ? (typeof VENUSAUR_80_V2_VOXEL_DATA !== 'undefined' ? VENUSAUR_80_V2_VOXEL_DATA : null) :
                    (char === 'venusaur') ? (typeof VENUSAUR_VOXEL_DATA !== 'undefined' ? VENUSAUR_VOXEL_DATA : null) :
                    (typeof BULBASAUR_VOXEL_DATA !== 'undefined' ? BULBASAUR_VOXEL_DATA : null);
    if (curT && curCanvas && curData) {
      setupBloxelizerStudioControls(normKey, curT, curData, curCanvas);
      if (typeof curT._updateDimensions === 'function') curT._updateDimensions();
    }

    if (char === 'buzz') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🚀';
      const bTotal = (typeof BUZZ_VOXEL_DATA !== 'undefined' && BUZZ_VOXEL_DATA.totalBlocks) ? BUZZ_VOXEL_DATA.totalBlocks.toLocaleString() : '7,927';
      const bLayers = (typeof BUZZ_VOXEL_DATA !== 'undefined' && BUZZ_VOXEL_DATA.layers) ? BUZZ_VOXEL_DATA.layers.length : '42';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = `<strong>${bTotal}</strong> 顆方塊 ‧ ${bLayers} 層切片`;
      renderBuzzLayer(buzzState.curLayer);
      setTimeout(initBuzzThreeEngine, 60);
    } else if (char === 'bulba28') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🍃';
      const bTotal = (typeof BULBASAUR_28_VOXEL_DATA !== 'undefined' && BULBASAUR_28_VOXEL_DATA.totalBlocks) ? BULBASAUR_28_VOXEL_DATA.totalBlocks.toLocaleString() : '5,032';
      const bLayers = (typeof BULBASAUR_28_VOXEL_DATA !== 'undefined' && BULBASAUR_28_VOXEL_DATA.layers) ? BULBASAUR_28_VOXEL_DATA.layers.length : '28';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = `<strong>${bTotal}</strong> 顆方塊 ‧ ${bLayers} 層切片 (28層精巧版)`;
      renderBulba28Layer(bulba28State.curLayer);
      setTimeout(initBulba28ThreeEngine, 60);
    } else if (char === 'bulba28_v2') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🍃';
      const bTotal = (typeof BULBASAUR_28_V2_VOXEL_DATA !== 'undefined' && BULBASAUR_28_V2_VOXEL_DATA.totalBlocks) ? BULBASAUR_28_V2_VOXEL_DATA.totalBlocks.toLocaleString() : '4,256';
      const bLayers = (typeof BULBASAUR_28_V2_VOXEL_DATA !== 'undefined' && BULBASAUR_28_V2_VOXEL_DATA.layers) ? BULBASAUR_28_V2_VOXEL_DATA.layers.length : '28';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = `<strong>${bTotal}</strong> 顆方塊 ‧ ${bLayers} 層切片 (28層・超採樣)`;
      renderBulba28V2Layer(bulba28V2State.curLayer);
      setTimeout(initBulba28V2ThreeEngine, 60);
    } else if (char === 'ivysaur40' || char === 'ivysaur43') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🌿';
      const iData = (typeof IVYSAUR_40_VOXEL_DATA !== 'undefined') ? IVYSAUR_40_VOXEL_DATA : (typeof IVYSAUR_43_VOXEL_DATA !== 'undefined' ? IVYSAUR_43_VOXEL_DATA : null);
      const iTotal = (iData && iData.totalBlocks) ? iData.totalBlocks.toLocaleString() : '15,332';
      const iLayers = (iData && iData.layers) ? iData.layers.length : '40';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = `<strong>${iTotal}</strong> 顆方塊 ‧ ${iLayers} 層切片 (40層精巧版)`;
      renderIvysaur40Layer(ivysaur40State.curLayer);
      setTimeout(initIvysaur40ThreeEngine, 60);
    } else if (char === 'ivysaur') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🌿';
      const iTotal = (typeof IVYSAUR_VOXEL_DATA !== 'undefined' && IVYSAUR_VOXEL_DATA.totalBlocks) ? IVYSAUR_VOXEL_DATA.totalBlocks.toLocaleString() : '70,384';
      const iLayers = (typeof IVYSAUR_VOXEL_DATA !== 'undefined' && IVYSAUR_VOXEL_DATA.layers) ? IVYSAUR_VOXEL_DATA.layers.length : '76';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = `<strong>${iTotal}</strong> 顆方塊 ‧ ${iLayers} 層切片`;
      renderIvysaurLayer(ivysaurState.curLayer);
      setTimeout(initIvysaurThreeEngine, 60);
    } else if (char === 'venusaur80') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🌺';
      const vTotal = (typeof VENUSAUR_80_VOXEL_DATA !== 'undefined' && VENUSAUR_80_VOXEL_DATA.totalBlocks) ? VENUSAUR_80_VOXEL_DATA.totalBlocks.toLocaleString() : '43,663';
      const vLayers = (typeof VENUSAUR_80_VOXEL_DATA !== 'undefined' && VENUSAUR_80_VOXEL_DATA.layers) ? VENUSAUR_80_VOXEL_DATA.layers.length : '80';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = `<strong>${vTotal}</strong> 顆方塊 ‧ ${vLayers} 層切片 (80層精巧版)`;
      renderVenusaur80Layer(venusaur80State.curLayer);
      setTimeout(initVenusaur80ThreeEngine, 60);
    } else if (char === 'venusaur80_v2') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🌺';
      const vTotal = (typeof VENUSAUR_80_V2_VOXEL_DATA !== 'undefined' && VENUSAUR_80_V2_VOXEL_DATA.totalBlocks) ? VENUSAUR_80_V2_VOXEL_DATA.totalBlocks.toLocaleString() : '59,191';
      const vLayers = (typeof VENUSAUR_80_V2_VOXEL_DATA !== 'undefined' && VENUSAUR_80_V2_VOXEL_DATA.layers) ? VENUSAUR_80_V2_VOXEL_DATA.layers.length : '80';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = `<strong>${vTotal}</strong> 顆方塊 ‧ ${vLayers} 層切片 (80層動態版)`;
      renderVenusaur80V2Layer(venusaur80V2State.curLayer);
      setTimeout(initVenusaur80V2ThreeEngine, 60);
    } else if (char === 'venusaur') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🌺';
      const vTotal = (typeof VENUSAUR_VOXEL_DATA !== 'undefined' && VENUSAUR_VOXEL_DATA.totalBlocks) ? VENUSAUR_VOXEL_DATA.totalBlocks.toLocaleString() : '68,180';
      const vLayers = (typeof VENUSAUR_VOXEL_DATA !== 'undefined' && VENUSAUR_VOXEL_DATA.layers) ? VENUSAUR_VOXEL_DATA.layers.length : '103';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = `<strong>${vTotal}</strong> 顆方塊 ‧ ${vLayers} 層切片 (103層巨型版)`;
      renderVenusaurLayer(venusaurState.curLayer);
      setTimeout(initVenusaurThreeEngine, 60);
    } else if (char === 'buzz_balloon') {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🎈';
      const bTotal = (typeof BUZZ_BALLOON_VOXEL_DATA !== 'undefined' && BUZZ_BALLOON_VOXEL_DATA.totalBlocks) ? BUZZ_BALLOON_VOXEL_DATA.totalBlocks.toLocaleString() : '21,538';
      const bLayers = (typeof BUZZ_BALLOON_VOXEL_DATA !== 'undefined' && BUZZ_BALLOON_VOXEL_DATA.layers) ? BUZZ_BALLOON_VOXEL_DATA.layers.length : '60';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = `<strong>${bTotal}</strong> 顆方塊 ‧ ${bLayers} 層切片 (60層氣球版)`;
      renderBuzzBalloonLayer(buzzBalloonState.curLayer);
      setTimeout(initBuzzBalloonThreeEngine, 60);
    } else {
      if (DOM.catalogBadgeIcon) DOM.catalogBadgeIcon.textContent = '🍃';
      if (DOM.catalogBadgeText) DOM.catalogBadgeText.innerHTML = '<strong>8,415</strong> 顆方塊 ‧ 53 層切片';
      renderBulbaLayer(bulbaState.curLayer);
      setTimeout(initBulbaThreeEngine, 60);
    }
  }

  function switchBuzz3DMode(mode) {
    buzzState.curMode = mode;
    save3DState('buzz', null, mode);
    if (buzzState.three && mode === 'full') {
      buzzState.three.isVlcActive = false;
    }
    if (DOM.btnBuzzModeFull) {
      DOM.btnBuzzModeFull.classList.toggle('active', mode === 'full');
    }
    if (DOM.btnBuzzModeSlice) {
      DOM.btnBuzzModeSlice.classList.toggle('active', mode === 'slice');
    }
    if (DOM.btnBuzzModeSketchfab) {
      DOM.btnBuzzModeSketchfab.classList.toggle('active', mode === 'sketchfab');
    }

    if (mode === 'sketchfab') {
      if (DOM.buzz3dCanvasWrap) DOM.buzz3dCanvasWrap.style.display = 'none';
      if (DOM.buzz3dIframeWrap) DOM.buzz3dIframeWrap.classList.add('active');
      if (DOM.buzzSliceCard) DOM.buzzSliceCard.style.display = 'block';
      renderBuzzLayer(buzzState.curLayer);
    } else {
      if (DOM.buzz3dCanvasWrap) DOM.buzz3dCanvasWrap.style.display = 'block';
      if (DOM.buzz3dIframeWrap) DOM.buzz3dIframeWrap.classList.remove('active');
      if (DOM.buzzSliceCard) DOM.buzzSliceCard.style.display = 'block';
      updateBuzz3DSliceFilter();
      requestThreeRender('buzz');
    }
  }

  let _buzzLayerRaf = null;
  function setBuzzLayer(layerIndex, immediate = false) {
    if (typeof BUZZ_VOXEL_DATA === 'undefined') return;
    const maxLayer = BUZZ_VOXEL_DATA.layers.length;
    const target = Math.max(1, Math.min(maxLayer, layerIndex));
    buzzState.curLayer = target;
    save3DState('buzz', target);
    if (DOM.buzzLayerSlider) DOM.buzzLayerSlider.value = target;
    if (DOM.buzzLayerBadge) DOM.buzzLayerBadge.textContent = `第 ${target} / ${maxLayer} 層`;
    if (buzzState.three && typeof buzzState.three._syncVLC === 'function') {
      buzzState.three._syncVLC(target);
    }
    const doRender = () => {
      renderBuzzLayer(target);
      updateBuzz3DSliceFilter();
      requestThreeRender('buzz');
    };
    if (immediate) {
      if (_buzzLayerRaf) { cancelAnimationFrame(_buzzLayerRaf); _buzzLayerRaf = null; }
      doRender();
    } else {
      if (_buzzLayerRaf) cancelAnimationFrame(_buzzLayerRaf);
      _buzzLayerRaf = requestAnimationFrame(() => {
        _buzzLayerRaf = null;
        doRender();
      });
    }
  }

  function switchBulba3DMode(mode) {
    bulbaState.curMode = mode;
    save3DState('bulba', null, mode);
    if (bulbaState.three && mode === 'full') {
      bulbaState.three.isVlcActive = false;
    }
    if (DOM.btnBulbaModeFull) {
      DOM.btnBulbaModeFull.classList.toggle('active', mode === 'full');
    }
    if (DOM.btnBulbaModeSlice) {
      DOM.btnBulbaModeSlice.classList.toggle('active', mode === 'slice');
    }
    updateBulba3DSliceFilter();
    requestThreeRender('bulbasaur');
  }

  let _bulbaLayerRaf = null;
  function setBulbaLayer(layerIndex, immediate = false) {
    if (typeof BULBASAUR_VOXEL_DATA === 'undefined') return;
    const maxLayer = BULBASAUR_VOXEL_DATA.layers.length;
    const target = Math.max(1, Math.min(maxLayer, layerIndex));
    bulbaState.curLayer = target;
    save3DState('bulba', target);
    if (DOM.bulbaLayerSlider) DOM.bulbaLayerSlider.value = target;
    if (DOM.bulbaLayerBadge) DOM.bulbaLayerBadge.textContent = `第 ${target} / ${maxLayer} 層`;
    if (bulbaState.three && typeof bulbaState.three._syncVLC === 'function') {
      bulbaState.three._syncVLC(target);
    }
    const doRender = () => {
      renderBulbaLayer(target);
      updateBulba3DSliceFilter();
      requestThreeRender('bulbasaur');
    };
    if (immediate) {
      if (_bulbaLayerRaf) { cancelAnimationFrame(_bulbaLayerRaf); _bulbaLayerRaf = null; }
      doRender();
    } else {
      if (_bulbaLayerRaf) cancelAnimationFrame(_bulbaLayerRaf);
      _bulbaLayerRaf = requestAnimationFrame(() => {
        _bulbaLayerRaf = null;
        doRender();
      });
    }
  }

  // 分析軸向投影的實體段落與中空間隔段落
  function getVoxelAxisSegments(minVal, maxVal, occupiedSet) {
    const segments = [];
    let currentType = occupiedSet.has(minVal) ? 'block' : 'gap';
    let count = 0;
    for (let i = minVal; i <= maxVal; i++) {
      const type = occupiedSet.has(i) ? 'block' : 'gap';
      if (type === currentType) {
        count++;
      } else {
        segments.push({ type: currentType, count });
        currentType = type;
        count = 1;
      }
    }
    segments.push({ type: currentType, count });
    return segments;
  }

  // 渲染頂部水平分段標註線 (純數字，區分實體段與間隔虛線段)
  function renderDimTopSegments(container, segments, cellSize, totalGridWidth) {
    if (!container) return;
    container.innerHTML = '';
    container.style.width = `${totalGridWidth}px`;
    container.style.display = 'flex';
    const frag = document.createDocumentFragment();

    segments.forEach((seg) => {
      const segWidth = seg.count * cellSize + (seg.count - 1);
      const el = document.createElement('div');
      el.className = `dim-seg ${seg.type === 'gap' ? 'dim-seg-gap' : 'dim-seg-block'}`;
      el.style.width = `${segWidth}px`;
      el.innerHTML = `
        <span class="dim-tick"></span>
        <span class="dim-line"></span>
        <span class="dim-num" title="${seg.type === 'gap' ? '間隔 ' + seg.count + ' 格' : '實體 ' + seg.count + ' 格'}">${seg.count}</span>
        <span class="dim-line"></span>
        <span class="dim-tick"></span>
      `;
      frag.appendChild(el);
    });
    container.appendChild(frag);
  }

  // 渲染右側垂直分段標註線 (純數字，區分實體段與間隔虛線段)
  function renderDimRightSegments(container, segments, cellSize, totalGridHeight) {
    if (!container) return;
    container.innerHTML = '';
    container.style.height = `${totalGridHeight}px`;
    container.style.display = 'flex';
    const frag = document.createDocumentFragment();

    segments.forEach((seg) => {
      const segHeight = seg.count * cellSize + (seg.count - 1);
      const el = document.createElement('div');
      el.className = `dim-seg-v ${seg.type === 'gap' ? 'dim-seg-gap' : 'dim-seg-block'}`;
      el.style.height = `${segHeight}px`;
      el.innerHTML = `
        <span class="dim-tick-v"></span>
        <span class="dim-line-v"></span>
        <span class="dim-num-v" title="${seg.type === 'gap' ? '間隔 ' + seg.count + ' 格' : '實體 ' + seg.count + ' 格'}">${seg.count}</span>
        <span class="dim-line-v"></span>
        <span class="dim-tick-v"></span>
      `;
      frag.appendChild(el);
    });
    container.appendChild(frag);
  }

  function renderBulbaLayer(layerIndex) {
    if (typeof BULBASAUR_VOXEL_DATA === 'undefined') return;
    const data = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveVoxelData('bulbasaur') : BULBASAUR_VOXEL_DATA;
    const layer = data.layers[layerIndex - 1];
    if (!layer) return;
    const curLayer = layerIndex;

    if (DOM.bulbaLayerBadge) {
      DOM.bulbaLayerBadge.textContent = `第 ${layerIndex} / ${data.layers.length} 層`;
    }
    const blockCount = layer.blocks.length;
    if (DOM.bulbaLayerBlockCount) {
      DOM.bulbaLayerBlockCount.textContent = `本層 ${blockCount} 顆`;
    }

    // 2D 點陣網格智慧邊界聚焦與工程長寬雙軸尺寸標註 (純數字分段)
    if (DOM.bulbaVoxelGrid) {
      DOM.bulbaVoxelGrid.innerHTML = '';
      if (blockCount === 0) {
        DOM.bulbaVoxelGrid.innerHTML = '<div class="bulba-empty-hint" style="color:#94a3b8;font-size:0.875rem;padding:2rem;">本層無方塊（可跳至下一層）</div>';
        if (DOM.bulbaDimTop) DOM.bulbaDimTop.style.display = 'none';
        if (DOM.bulbaDimRight) DOM.bulbaDimRight.style.display = 'none';
      } else {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        const blockMap = new Map();
        const xOccupied = new Set();
        const zOccupied = new Set();

        layer.blocks.forEach(([x, z, bid]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          blockMap.set(`${x},${z}`, bid);
          xOccupied.add(x);
          zOccupied.add(z);
        });

        // 幾何對稱展開：確保任何方塊的對稱側點位皆有底格，對稱提示 100% 顯現
        if (typeof VoxelDeltaStore !== 'undefined') {
          const symBounds = VoxelDeltaStore.getCharBounds('bulbasaur');
          if (symBounds) {
            const symMinX = symBounds.sum - maxX;
            const symMaxX = symBounds.sum - minX;
            minX = Math.min(minX, symMinX);
            maxX = Math.max(maxX, symMaxX);
          }
        }

        const spanX = maxX - minX + 1;
        const spanZ = maxZ - minZ + 1;

        // 計算 X 軸與 Z 軸的實體與間隔段落 (如左腳 10、中空 15、右腳 11)
        const xSegments = getVoxelAxisSegments(minX, maxX, xOccupied);
        const zSegments = getVoxelAxisSegments(minZ, maxZ, zOccupied);

        // 智能適配：手機版 100% 完美全覽零裁切，桌面版寬高雙約束一屏全覽
        const parent = DOM.bulbaVoxelGrid.closest('.bulba-grid-container') || DOM.bulbaVoxelGrid.parentElement;
        const containerWidth = parent ? (parent.clientWidth || 800) : 800;
        const isMobile = window.innerWidth <= 768;

        let cellSize;
        if (isMobile) {
          // 手機版：扣除容器內距 (約 24px) + 右側長度標註線 (24px) + 網格內邊距 (16px) + (spanX - 1) 間距
          // 確保「網格 + 右側標註線」100% 完整收納於螢幕寬度內，絕不產生橫向捲軸或裁切
          const rightDimReserved = 28;
          const netWidth = containerWidth - 36 - rightDimReserved - (spanX - 1);
          cellSize = Math.max(3, Math.floor(netWidth / spanX));
          cellSize = Math.min(10, cellSize);
        } else {
          // 桌面版：寬高雙向約束，扣除頂部標註 (22px) 與右側標註 (26px)
          const cellByHeight = Math.floor((320 - 24 - (spanZ - 1)) / spanZ);
          const cellByWidth = Math.floor((containerWidth - 60 - 28 - (spanX - 1)) / spanX);
          cellSize = Math.min(cellByHeight, cellByWidth, 12);
          cellSize = Math.max(5, cellSize);
        }
        DOM.bulbaVoxelGrid.style.gap = '1px';
        DOM.bulbaVoxelGrid.style.gridTemplateColumns = `repeat(${spanX}, ${cellSize}px)`;

        // 動態將頂部標註線寬度與側邊長度標註高度，精準對齊網格本體邊緣並注入分段純數字
        const gridTotalWidth = spanX * cellSize + (spanX - 1) + 16;
        const gridTotalHeight = spanZ * cellSize + (spanZ - 1) + 16;
        renderDimTopSegments(DOM.bulbaDimTop, xSegments, cellSize, gridTotalWidth);
        renderDimRightSegments(DOM.bulbaDimRight, zSegments, cellSize, gridTotalHeight);

        const cellMap = new Map();
        DOM.bulbaVoxelGrid._cellMap = cellMap;
        const frag = document.createDocumentFragment();
        for (let z = minZ; z <= maxZ; z++) {
          for (let x = minX; x <= maxX; x++) {
            const bid = blockMap.get(`${x},${z}`);
            const cell = document.createElement('div');
            cellMap.set(`${x},${z}`, cell);
            cell.className = 'bulba-cell';
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
            cell.dataset.x = x;
            cell.dataset.z = z;
            cell.dataset.y = curLayer - 1;

            const coordKey = `${x},${curLayer - 1},${z}`;
            if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(coordKey)) {
              cell.classList.add('ve-cell-selected');
            }

            if (bid) {
              const pItem = data.palette[bid] || { name: '方塊', color: '#64a395' };
              cell.style.backgroundColor = pItem.color;
              cell.style.border = '1px solid rgba(255, 255, 255, 0.85)';
              cell.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.35)';
              cell.dataset.name = pItem.name;
              cell.dataset.color = pItem.color;
              cell.dataset.coord = `X: ${x}, Z: ${z}`;
            } else {
              // 清新草系工程藍圖座標格線（不再黑死一團）
              cell.style.backgroundColor = 'rgba(52, 211, 153, 0.04)';
              cell.style.border = '1px solid rgba(52, 211, 153, 0.1)';
            }
            frag.appendChild(cell);
          }
        }
        DOM.bulbaVoxelGrid.appendChild(frag);
        setupGridEventDelegation(DOM.bulbaVoxelGrid, 'bulbasaur', DOM.bulbaHoverTooltip, DOM.bulbaTooltipColor, DOM.bulbaTooltipText);
        appendSymmetryAxisLine(DOM.bulbaVoxelGrid, 'bulbasaur', minX, maxX, cellSize);
        const workspace = DOM.bulbaVoxelGrid.closest('.bulba-grid-workspace');
        if (workspace && parent && bulbaState.zoom.panX === 0 && bulbaState.zoom.panY === 0) {
          fitWorkspaceToContainer(workspace, parent, bulbaState.zoom);
        } else {
          applyWorkspaceZoomPan(workspace, bulbaState.zoom);
        }
      }
    }

    // 本層材料清單
    if (DOM.bulbaMatList) {
      DOM.bulbaMatList.innerHTML = '';
      const matEntries = Object.entries(layer.materials);
      if (DOM.bulbaMatTypesCount) {
        DOM.bulbaMatTypesCount.textContent = `${matEntries.length} 種建材`;
      }
      matEntries.sort((a, b) => b[1] - a[1]);
      matEntries.forEach(([bid, count]) => {
        const pItem = data.palette[bid] || { name: '方塊', color: '#64a395' };
        const item = document.createElement('div');
        item.className = 'bulba-mat-item';
        item.innerHTML = `
          <span class="bulba-mat-chip" style="background-color: ${pItem.color};"></span>
          <span class="bulba-mat-name" title="${pItem.name}">${pItem.name}</span>
          <span class="bulba-mat-count">×${count}</span>
        `;
        DOM.bulbaMatList.appendChild(item);
      });
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // 巴斯光年 52 層建造切片指南與材料渲染
  // ═══════════════════════════════════════════════════════════════════
  function renderBuzzLayer(layerIndex) {
    if (typeof BUZZ_VOXEL_DATA === 'undefined') return;
    const data = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveVoxelData('buzz') : BUZZ_VOXEL_DATA;
    const layer = data.layers[layerIndex - 1];
    if (!layer) return;
    const curLayer = layerIndex;

    if (DOM.buzzLayerBadge) {
      DOM.buzzLayerBadge.textContent = `第 ${layerIndex} / ${data.layers.length} 層`;
    }
    const blockCount = layer.blocks.length;
    if (DOM.buzzLayerBlockCount) {
      DOM.buzzLayerBlockCount.textContent = `本層 ${blockCount} 顆`;
    }

    if (DOM.buzzVoxelGrid) {
      DOM.buzzVoxelGrid.innerHTML = '';
      if (blockCount === 0) {
        DOM.buzzVoxelGrid.innerHTML = '<div class="bulba-empty-hint" style="color:#94a3b8;font-size:0.875rem;padding:2rem;">本層無方塊（可跳至下一層）</div>';
        if (DOM.buzzDimTop) DOM.buzzDimTop.style.display = 'none';
        if (DOM.buzzDimRight) DOM.buzzDimRight.style.display = 'none';
      } else {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        const blockMap = new Map();
        const xOccupied = new Set();
        const zOccupied = new Set();

        layer.blocks.forEach(([x, z, bid]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          blockMap.set(`${x},${z}`, bid);
          xOccupied.add(x);
          zOccupied.add(z);
        });

        // 幾何對稱展開：確保任何方塊的對稱側點位皆有底格，對稱提示 100% 顯現
        if (typeof VoxelDeltaStore !== 'undefined') {
          const symBounds = VoxelDeltaStore.getCharBounds('buzz');
          if (symBounds) {
            const symMinX = symBounds.sum - maxX;
            const symMaxX = symBounds.sum - minX;
            minX = Math.min(minX, symMinX);
            maxX = Math.max(maxX, symMaxX);
          }
        }

        const spanX = maxX - minX + 1;
        const spanZ = maxZ - minZ + 1;

        // 計算 X 軸與 Z 軸實體與中空間隙純數字分段
        const xSegments = getVoxelAxisSegments(minX, maxX, xOccupied);
        const zSegments = getVoxelAxisSegments(minZ, maxZ, zOccupied);

        // 智能自適應：手機版預留標註線防破版，且每層動態緊縮邊界最大化放大顯示
        const parent = DOM.buzzVoxelGrid.closest('.bulba-grid-container') || DOM.buzzVoxelGrid.parentElement;
        const containerWidth = parent ? (parent.clientWidth || 800) : 800;
        const isMobile = window.innerWidth <= 768;

        let cellSize;
        if (isMobile) {
          const rightDimReserved = 28;
          const netWidth = containerWidth - 36 - rightDimReserved - (spanX - 1);
          // 手機版：若當層寬度小（如腿部），方塊可放大至最高 18px，機翼全寬時自動適配
          cellSize = Math.max(3, Math.floor(netWidth / spanX));
          cellSize = Math.min(18, cellSize);
        } else {
          // 桌機版：依畫布高度與寬度動態放寬上限至 22px
          const cellByHeight = Math.floor((340 - 24 - (spanZ - 1)) / spanZ);
          const cellByWidth = Math.floor((containerWidth - 60 - 28 - (spanX - 1)) / spanX);
          cellSize = Math.min(cellByHeight, cellByWidth, 22);
          cellSize = Math.max(6, cellSize);
        }
        DOM.buzzVoxelGrid.style.gap = '1px';
        DOM.buzzVoxelGrid.style.gridTemplateColumns = `repeat(${spanX}, ${cellSize}px)`;

        const gridTotalWidth = spanX * cellSize + (spanX - 1) + 16;
        const gridTotalHeight = spanZ * cellSize + (spanZ - 1) + 16;
        renderDimTopSegments(DOM.buzzDimTop, xSegments, cellSize, gridTotalWidth);
        renderDimRightSegments(DOM.buzzDimRight, zSegments, cellSize, gridTotalHeight);

        const cellMap = new Map();
        DOM.buzzVoxelGrid._cellMap = cellMap;
        const frag = document.createDocumentFragment();
        for (let z = minZ; z <= maxZ; z++) {
          for (let x = minX; x <= maxX; x++) {
            const bid = blockMap.get(`${x},${z}`);
            const cell = document.createElement('div');
            cellMap.set(`${x},${z}`, cell);
            cell.className = 'bulba-cell';
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
            cell.dataset.x = x;
            cell.dataset.z = z;
            cell.dataset.y = curLayer - 1;

            const coordKey = `${x},${curLayer - 1},${z}`;
            if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(coordKey)) {
              cell.classList.add('ve-cell-selected');
            }

            if (bid !== undefined) {
              const pItem = data.palette[bid] || { name: '方塊', color: '#f1f5f9' };
              cell.style.backgroundColor = pItem.color;
              cell.style.border = '1px solid rgba(255, 255, 255, 0.85)';
              cell.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.35)';
              cell.dataset.name = pItem.name;
              cell.dataset.color = pItem.color;
              cell.dataset.coord = `X: ${x}, Z: ${z}`;
            } else {
              cell.style.backgroundColor = 'rgba(56, 189, 248, 0.04)';
              cell.style.border = '1px solid rgba(56, 189, 248, 0.1)';
            }
            frag.appendChild(cell);
          }
        }
        DOM.buzzVoxelGrid.appendChild(frag);
        setupGridEventDelegation(DOM.buzzVoxelGrid, 'buzz', DOM.buzzHoverTooltip, DOM.buzzTooltipColor, DOM.buzzTooltipText);
        appendSymmetryAxisLine(DOM.buzzVoxelGrid, 'buzz', minX, maxX, cellSize);
        const workspace = DOM.buzzVoxelGrid.closest('.bulba-grid-workspace');
        if (workspace && parent && buzzState.zoom.panX === 0 && buzzState.zoom.panY === 0) {
          fitWorkspaceToContainer(workspace, parent, buzzState.zoom);
        } else {
          applyWorkspaceZoomPan(workspace, buzzState.zoom);
        }
      }
    }

    // 本層材料清單
    if (DOM.buzzMatList) {
      DOM.buzzMatList.innerHTML = '';
      const matEntries = Object.entries(layer.materials);
      if (DOM.buzzMatTypesCount) {
        DOM.buzzMatTypesCount.textContent = `${matEntries.length} 種建材`;
      }
      matEntries.sort((a, b) => b[1] - a[1]);
      matEntries.forEach(([bid, count]) => {
        const pItem = data.palette[bid] || { name: '方塊', color: '#f1f5f9' };
        const item = document.createElement('div');
        item.className = 'bulba-mat-item';
        item.innerHTML = `
          <span class="bulba-mat-chip" style="background-color: ${pItem.color};"></span>
          <span class="bulba-mat-name" title="${pItem.name}">${pItem.name}</span>
          <span class="bulba-mat-count">×${count}</span>
        `;
        DOM.buzzMatList.appendChild(item);
      });
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // 3D 體素外框微紋理產生器 (通用 Cel-outline Texture)
  // ═══════════════════════════════════════════════════════════════════
  function createVoxelOutlineTexture() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = 'rgba(25, 25, 25, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1, 1, 62, 62);

    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    return texture;
  }

  function getCurrentLayer(charKey) {
    if (charKey === 'bulba28' || charKey === 'bulbasaur28') return bulba28State.curLayer;
    if (charKey === 'bulba28_v2' || charKey === 'bulbasaur28_v2') return bulba28V2State.curLayer;
    if (charKey === 'bulbasaur' || charKey === 'bulba') return bulbaState.curLayer;
    if (charKey === 'buzz') return buzzState.curLayer;
    if (charKey === 'ivysaur40' || charKey === 'ivysaur43') return ivysaur40State.curLayer;
    if (charKey === 'ivysaur') return ivysaurState.curLayer;
    if (charKey === 'venusaur') return venusaurState.curLayer;
    return 1;
  }

  function getCharGridEl(charKey) {
    if (charKey === 'bulba28' || charKey === 'bulbasaur28') return DOM.bulba28VoxelGrid;
    if (charKey === 'bulba28_v2' || charKey === 'bulbasaur28_v2') return DOM.bulba28V2VoxelGrid;
    if (charKey === 'bulbasaur' || charKey === 'bulba') return DOM.bulbaVoxelGrid;
    if (charKey === 'buzz') return DOM.buzzVoxelGrid;
    if (charKey === 'ivysaur40' || charKey === 'ivysaur43') return DOM.ivysaur40VoxelGrid || DOM.ivysaur43VoxelGrid;
    if (charKey === 'ivysaur') return DOM.ivysaurVoxelGrid;
    if (charKey === 'venusaur') return DOM.venusaurVoxelGrid;
    return null;
  }

  function getCharSliceCardEl(charKey) {
    const grid = getCharGridEl(charKey);
    if (!grid) return null;
    return grid.closest('.bulba-slice-card') || grid.closest('.bulba-grid-container') || grid.parentElement;
  }

  function appendSymmetryAxisLine(gridEl, charKey, minX, maxX, cellSize) {
    if (!gridEl || typeof VoxelDeltaStore === 'undefined') return;
    const symBounds = VoxelDeltaStore.getCharBounds(charKey);
    if (symBounds && symBounds.center >= minX && symBounds.center <= maxX) {
      const axisLine = document.createElement('div');
      axisLine.className = 've-symmetry-axis-line';
      const axisCol = symBounds.center - minX;
      const leftPx = 8 + axisCol * (cellSize + 1) + (cellSize / 2);
      axisLine.style.left = `${leftPx}px`;
      axisLine.innerHTML = `<span class="ve-symmetry-axis-badge" title="對稱軸 X=${symBounds.center}">對稱軸 X=${symBounds.center}</span>`;
      gridEl.appendChild(axisLine);
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // Bloxelizer 風格：白淨工程展台地面網格與中心準心 (Studio Grid & Crosshair)
  // ═══════════════════════════════════════════════════════════════════
  function createStudioGridAndCenterMark(scene, bounds, cx, cy, cz) {
    if (typeof THREE === 'undefined') return {};
    const size = Math.max(bounds.width || 40, bounds.length || 40, 40) * 1.6;
    const divisions = Math.round(size);
    // 主格線 #94a3b8，細格線 #e2e8f0
    const gridHelper = new THREE.GridHelper(size, divisions, 0x94a3b8, 0xe2e8f0);
    gridHelper.position.set(0, -cy - 0.5, 0);
    scene.add(gridHelper);

    // 地面中心錨點 ⌖ 標記 (深灰細十字線 + 圓圈)
    const centerGroup = new THREE.Group();
    centerGroup.position.set(0, -cy - 0.48, 0);

    const lineMat = new THREE.LineBasicMaterial({ color: 0x64748b, linewidth: 2 });
    const crossGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.2, 0, 0), new THREE.Vector3(1.2, 0, 0),
      new THREE.Vector3(0, 0, -1.2), new THREE.Vector3(0, 0, 1.2)
    ]);
    const cross = new THREE.LineSegments(crossGeo, lineMat);
    centerGroup.add(cross);

    const circlePoints = [];
    for (let a = 0; a <= 32; a++) {
      const theta = (a / 32) * Math.PI * 2;
      circlePoints.push(new THREE.Vector3(Math.cos(theta) * 0.6, 0, Math.sin(theta) * 0.6));
    }
    const circleGeo = new THREE.BufferGeometry().setFromPoints(circlePoints);
    const circle = new THREE.LineLoop(circleGeo, lineMat);
    centerGroup.add(circle);

    scene.add(centerGroup);
    return { gridHelper, centerGroup };
  }

  // ═══════════════════════════════════════════════════════════════════
  // Bloxelizer 風格：3D 垂直浮動層數控制器與懸停情境智慧尺寸標註
  // ═══════════════════════════════════════════════════════════════════
  function setupBloxelizerStudioControls(charKey, threeState, baseData, canvasEl) {
    if (!canvasEl || !canvasEl.parentElement) return;
    const wrap = canvasEl.parentElement;

    // 防止重複掛載
    if (wrap.querySelector(`.vlc-container[data-char="${charKey}"]`)) return;

    const maxLayers = (baseData && baseData.dimensions && baseData.dimensions.height) || (baseData && baseData.layers ? baseData.layers.length : 50);

    // 預先建置各層方塊空間查找表 (Spatial Layer Map) 達到 O(1) 瞬時查詢，杜絕 7 萬顆方塊遍歷
    const layersMap = new Map();
    const cx = (baseData && baseData.dimensions) ? baseData.dimensions.width / 2 : 0;
    const cy = (baseData && baseData.dimensions) ? baseData.dimensions.height / 2 : 0;
    const cz = (baseData && baseData.dimensions) ? baseData.dimensions.length / 2 : 0;

    if (baseData && baseData.layers) {
      baseData.layers.forEach(layer => {
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        layer.blocks.forEach(([x, z]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
        });
        layersMap.set(layer.layerIndex, {
          layerIndex: layer.layerIndex,
          blocks: layer.blocks,
          minX, maxX, minZ, maxZ,
          width: (maxX >= minX ? (maxX - minX + 1) : 0),
          length: (maxZ >= minZ ? (maxZ - minZ + 1) : 0)
        });
      });
    }
    threeState._layersMap = layersMap;

    const getCharCurLayer = () => {
      if (charKey === 'bulbasaur28_v2' || charKey === 'bulba28_v2') return bulba28V2State.curLayer;
      if (charKey === 'bulbasaur28' || charKey === 'bulba28') return bulba28State.curLayer;
      if (charKey === 'bulbasaur' || charKey === 'bulba') return bulbaState.curLayer;
      if (charKey === 'buzz') return buzzState.curLayer;
      if (charKey === 'buzz_balloon') return buzzBalloonState.curLayer;
      if (charKey === 'ivysaur40' || charKey === 'ivysaur43') return ivysaur40State.curLayer;
      if (charKey === 'ivysaur') return ivysaurState.curLayer;
      if (charKey === 'venusaur80') return venusaur80State.curLayer;
      if (charKey === 'venusaur80_v2') return venusaur80V2State.curLayer;
      if (charKey === 'venusaur') return venusaurState.curLayer;
      return 1;
    };

    const curY = getCharCurLayer();
    threeState.layerFilterMode = 'single'; // 預設單層獨立 (Bloxelizer Layer by layer)
    threeState.minLayer = curY;
    threeState.maxLayer = curY;

    // 1. 建立垂直浮動層數控制器 (Vertical Layer Controller)
    const vlc = document.createElement('div');
    vlc.className = 'vlc-container';
    vlc.setAttribute('data-char', charKey);

    vlc.innerHTML = `
      <div class="vlc-header">
        <div class="vlc-mode-pills">
          <button type="button" class="vlc-pill-mode active" id="vlcModeBtn_${charKey}" title="切換：單層獨立 (Layer by layer) / 累積切片">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
              <polyline points="2 17 12 22 22 17"></polyline>
              <polyline points="2 12 12 17 22 12"></polyline>
            </svg>
          </button>
          <span class="vlc-y-tag">Y</span>
          <!-- 模式浮動彈出選單 (如 Bloxelizer) -->
          <div class="vlc-mode-popup hidden" id="vlcModePopup_${charKey}">
            <button type="button" class="vlc-mode-item active" data-mode="single">
              <span class="vlc-mode-icon">🏠</span>
              <div class="vlc-mode-texts">
                <div class="vlc-mode-title">Layer by layer</div>
                <div class="vlc-mode-desc">One full layer at a time</div>
              </div>
            </button>
            <button type="button" class="vlc-mode-item" data-mode="cumulative">
              <span class="vlc-mode-icon">🪜</span>
              <div class="vlc-mode-texts">
                <div class="vlc-mode-title">Step by step</div>
                <div class="vlc-mode-desc">Cumulative build range</div>
              </div>
            </button>
          </div>
        </div>
        <div class="vlc-label-title">Layer</div>
        <div class="vlc-cur-layer" id="vlcCurLayer_${charKey}">Y <strong>${curY}</strong></div>
        <div class="vlc-layer-range" id="vlcLayerRange_${charKey}">1–${maxLayers}</div>
      </div>
      <div class="vlc-step-group vlc-step-group-top">
        <button type="button" class="vlc-step-btn vlc-top-up" id="vlcTopUp_${charKey}" title="上限 +1 (最高至頂層)">▲</button>
        <button type="button" class="vlc-step-btn vlc-top-down" id="vlcTopDown_${charKey}" title="上限 -1 (不低於下限)">▼</button>
      </div>
      <div class="vlc-slider-track" id="vlcTrack_${charKey}">
        <div class="vlc-dual-rail" id="vlcRail_${charKey}">
          <div class="vlc-dual-fill" id="vlcFill_${charKey}"></div>
          <div class="vlc-dual-thumb vlc-thumb-top" id="vlcThumbTop_${charKey}" title="拖曳調整上界"></div>
          <div class="vlc-dual-thumb vlc-thumb-bottom" id="vlcThumbBottom_${charKey}" title="拖曳調整下界"></div>
        </div>
        <input type="range" class="vlc-slider-vertical" id="vlcSlider_${charKey}" min="1" max="${maxLayers}" value="${curY}" orient="vertical" style="display:none;">
      </div>
      <div class="vlc-step-group vlc-step-group-bottom">
        <button type="button" class="vlc-step-btn vlc-bottom-up" id="vlcBottomUp_${charKey}" title="下限 +1 (不高於上限)">▲</button>
        <button type="button" class="vlc-step-btn vlc-bottom-down" id="vlcBottomDown_${charKey}" title="下限 -1 (最低至第1層)">▼</button>
      </div>
    `;
    wrap.appendChild(vlc);

    // 2. 建立懸停智慧尺寸標註 SVG 與 Badges 容器
    const dimOverlay = document.createElement('div');
    dimOverlay.className = 'smart-dimension-overlay';
    dimOverlay.id = `smartDimOverlay_${charKey}`;
    dimOverlay.innerHTML = `
      <svg class="smart-dim-svg" id="smartDimSvg_${charKey}"></svg>
      <div class="smart-dim-badges" id="smartDimBadges_${charKey}"></div>
    `;
    wrap.appendChild(dimOverlay);

    // 取得當前角色切片設定函式 (支援即時或 rAF 鎖幀節流排程)
    const setCharLayer = (targetY, immediate = false) => {
      if (charKey === 'bulba28' || charKey === 'bulbasaur28') setBulba28Layer(targetY, immediate);
      else if (charKey === 'bulba28_v2' || charKey === 'bulbasaur28_v2') setBulba28V2Layer(targetY, immediate);
      else if (charKey === 'bulbasaur' || charKey === 'bulba') setBulbaLayer(targetY, immediate);
      else if (charKey === 'buzz') setBuzzLayer(targetY, immediate);
      else if (charKey === 'buzz_balloon') setBuzzBalloonLayer(targetY, immediate);
      else if (charKey === 'ivysaur40' || charKey === 'ivysaur43') setIvysaur40Layer(targetY, immediate);
      else if (charKey === 'ivysaur') setIvysaurLayer(targetY, immediate);
      else if (charKey === 'venusaur80') setVenusaur80Layer(targetY, immediate);
      else if (charKey === 'venusaur80_v2') setVenusaur80V2Layer(targetY, immediate);
      else if (charKey === 'venusaur') setVenusaurLayer(targetY, immediate);
    };

    const activateVlcSliceMode = () => {
      threeState.isVlcActive = true;
      if (charKey === 'bulba28' || charKey === 'bulbasaur28') switchBulba283DMode('slice');
      else if (charKey === 'bulba28_v2' || charKey === 'bulbasaur28_v2') switchBulba28V23DMode('slice');
      else if (charKey === 'bulbasaur' || charKey === 'bulba') switchBulba3DMode('slice');
      else if (charKey === 'buzz') switchBuzz3DMode('slice');
      else if (charKey === 'buzz_balloon') switchBuzzBalloon3DMode('slice');
      else if (charKey === 'ivysaur40' || charKey === 'ivysaur43') switchIvysaur403DMode('slice');
      else if (charKey === 'ivysaur') switchIvysaur3DMode('slice');
      else if (charKey === 'venusaur80') switchVenusaur803DMode('slice');
      else if (charKey === 'venusaur80_v2') switchVenusaur80V23DMode('slice');
      else if (charKey === 'venusaur') switchVenusaur3DMode('slice');
    };

    const getCharSliceFilter = () => {
      if (charKey === 'bulba28' || charKey === 'bulbasaur28') return updateBulba283DSliceFilter;
      if (charKey === 'bulba28_v2' || charKey === 'bulbasaur28_v2') return updateBulba28V23DSliceFilter;
      if (charKey === 'bulbasaur' || charKey === 'bulba') return updateBulba3DSliceFilter;
      if (charKey === 'buzz') return updateBuzz3DSliceFilter;
      if (charKey === 'buzz_balloon') return updateBuzzBalloon3DSliceFilter;
      if (charKey === 'ivysaur40' || charKey === 'ivysaur43') return updateIvysaur403DSliceFilter;
      if (charKey === 'ivysaur') return updateIvysaur3DSliceFilter;
      if (charKey === 'venusaur80') return updateVenusaur803DSliceFilter;
      if (charKey === 'venusaur80_v2') return updateVenusaur80V23DSliceFilter;
      if (charKey === 'venusaur') return updateVenusaur3DSliceFilter;
      return () => {};
    };

    // 3. 綁定控制器雙滑塊事件與 UI 同步
    const curLayerEl = vlc.querySelector(`#vlcCurLayer_${charKey}`);
    const rangeEl = vlc.querySelector(`#vlcLayerRange_${charKey}`);
    const thumbTop = vlc.querySelector(`#vlcThumbTop_${charKey}`);
    const thumbBottom = vlc.querySelector(`#vlcThumbBottom_${charKey}`);
    const fillEl = vlc.querySelector(`#vlcFill_${charKey}`);
    const railEl = vlc.querySelector(`#vlcRail_${charKey}`);
    const sliderFallback = vlc.querySelector(`#vlcSlider_${charKey}`);
    const btnTopUp = vlc.querySelector(`#vlcTopUp_${charKey}`);
    const btnTopDown = vlc.querySelector(`#vlcTopDown_${charKey}`);
    const btnBottomUp = vlc.querySelector(`#vlcBottomUp_${charKey}`);
    const btnBottomDown = vlc.querySelector(`#vlcBottomDown_${charKey}`);
    const btnMode = vlc.querySelector(`#vlcModeBtn_${charKey}`);
    const popup = vlc.querySelector(`#vlcModePopup_${charKey}`);

    const updateDualSliderUI = () => {
      const minL = Math.max(1, Math.min(maxLayers, threeState.minLayer || 1));
      const maxL = Math.max(1, Math.min(maxLayers, threeState.maxLayer || curY));
      if (curLayerEl) curLayerEl.innerHTML = `Y <strong>${maxL}</strong>`;
      if (rangeEl) {
        rangeEl.textContent = (threeState.layerFilterMode === 'single' || minL === maxL) ? `Y ${maxL}` : `${minL}–${maxL}`;
      }
      if (sliderFallback) sliderFallback.value = maxL;

      const denom = Math.max(1, maxLayers - 1);
      const topPct = ((maxLayers - maxL) / denom) * 100;
      const bottomPct = ((maxLayers - minL) / denom) * 100;

      if (thumbTop) thumbTop.style.top = `${topPct}%`;
      if (thumbBottom) thumbBottom.style.top = `${bottomPct}%`;
      if (fillEl) {
        fillEl.style.top = `${topPct}%`;
        fillEl.style.height = `${Math.max(0, bottomPct - topPct)}%`;
      }
    };

    const syncVLCUI = (layer) => {
      threeState.maxLayer = layer;
      if (threeState.layerFilterMode === 'single') {
        threeState.minLayer = layer;
      }
      updateDualSliderUI();
      if (typeof threeState._updateDimensions === 'function') threeState._updateDimensions();
    };

    threeState._syncVLC = syncVLCUI;
    updateDualSliderUI();

    // 雙滑桿拖曳控制（具備智能推擠機制：上下邊界互推不卡死）
    let isDragging = null;
    const handleDragMove = (e) => {
      if (!isDragging || !railEl) return;
      const rect = railEl.getBoundingClientRect();
      if (rect.height <= 0) return;
      const relY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
      const pct = relY / rect.height; // 0 (top: maxLayers) -> 1 (bottom: 1)
      const targetLayer = Math.round(maxLayers - pct * (maxLayers - 1));
      const clamped = Math.max(1, Math.min(maxLayers, targetLayer));

      activateVlcSliceMode();

      if (isDragging === 'top') {
        threeState._lastActiveThumb = 'top';
        threeState.maxLayer = clamped;
        if (threeState.layerFilterMode === 'single' || threeState.minLayer > clamped) {
          threeState.minLayer = clamped;
        }
        setCharLayer(threeState.maxLayer, false);
      } else if (isDragging === 'bottom') {
        threeState._lastActiveThumb = 'bottom';
        threeState.minLayer = clamped;
        if (threeState.layerFilterMode === 'single' || threeState.maxLayer < clamped) {
          threeState.maxLayer = clamped;
          setCharLayer(threeState.maxLayer, false);
        }
      }
      updateDualSliderUI();
      if (typeof threeState._updateDimensions === 'function') threeState._updateDimensions();
    };

    const handleDragEnd = (e) => {
      if (isDragging) {
        if (thumbTop) {
          thumbTop.classList.remove('is-dragging');
          try { thumbTop.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        if (thumbBottom) {
          thumbBottom.classList.remove('is-dragging');
          try { thumbBottom.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        isDragging = null;
        window.removeEventListener('pointermove', handleDragMove);
        window.removeEventListener('pointerup', handleDragEnd);
        // 拖曳結束時強制立即執行最終目標層渲染，確保 100% 畫面精準同步
        setCharLayer(threeState.maxLayer, true);
      }
    };

    if (thumbTop) {
      thumbTop.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        activateVlcSliceMode();
        threeState._lastActiveThumb = 'top';
        isDragging = 'top';
        thumbTop.classList.add('is-dragging');
        thumbTop.classList.add('is-active-focus');
        if (thumbBottom) thumbBottom.classList.remove('is-active-focus');
        try { thumbTop.setPointerCapture(e.pointerId); } catch (_) {}
        window.addEventListener('pointermove', handleDragMove, { passive: true });
        window.addEventListener('pointerup', handleDragEnd);
      });
    }

    if (thumbBottom) {
      thumbBottom.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        activateVlcSliceMode();
        threeState._lastActiveThumb = 'bottom';
        isDragging = 'bottom';
        thumbBottom.classList.add('is-dragging');
        thumbBottom.classList.add('is-active-focus');
        if (thumbTop) thumbTop.classList.remove('is-active-focus');
        try { thumbBottom.setPointerCapture(e.pointerId); } catch (_) {}
        window.addEventListener('pointermove', handleDragMove, { passive: true });
        window.addEventListener('pointerup', handleDragEnd);
      });
    }

    // 點擊滑軌直達 (智能判定靠近上界或下界)
    if (railEl) {
      railEl.addEventListener('click', (e) => {
        if (e.target === thumbTop || e.target === thumbBottom) return;
        const rect = railEl.getBoundingClientRect();
        if (rect.height <= 0) return;
        activateVlcSliceMode();
        const pct = (e.clientY - rect.top) / rect.height;
        const targetLayer = Math.round(maxLayers - pct * (maxLayers - 1));
        const clamped = Math.max(1, Math.min(maxLayers, targetLayer));

        const distToTop = Math.abs(clamped - threeState.maxLayer);
        const distToBottom = Math.abs(clamped - threeState.minLayer);

        if (distToTop <= distToBottom || threeState.layerFilterMode === 'single') {
          threeState._lastActiveThumb = 'top';
          threeState.maxLayer = clamped;
          if (threeState.layerFilterMode === 'single' || threeState.minLayer > clamped) {
            threeState.minLayer = clamped;
          }
          setCharLayer(clamped);
        } else {
          threeState._lastActiveThumb = 'bottom';
          threeState.minLayer = clamped;
          if (threeState.maxLayer < clamped) {
            threeState.maxLayer = clamped;
            setCharLayer(clamped);
          }
        }
        updateDualSliderUI();
        getCharSliceFilter()();
        if (typeof threeState._updateDimensions === 'function') threeState._updateDimensions();
        requestThreeRender(charKey);
      });
    }

    // 上限 (Max Layer) 上下調整按鈕組（具備下限硬邊界保護）
    if (btnTopUp) {
      btnTopUp.addEventListener('click', (e) => {
        e.stopPropagation();
        activateVlcSliceMode();
        threeState._lastActiveThumb = 'top';
        const curMax = threeState.maxLayer || getCharCurLayer();
        if (curMax < maxLayers) {
          const next = curMax + 1;
          threeState.maxLayer = next;
          if (threeState.layerFilterMode === 'single') threeState.minLayer = next;
          setCharLayer(next);
          updateDualSliderUI();
          getCharSliceFilter()();
          if (typeof threeState._updateDimensions === 'function') threeState._updateDimensions();
          requestThreeRender(charKey);
        }
      });
    }

    if (btnTopDown) {
      btnTopDown.addEventListener('click', (e) => {
        e.stopPropagation();
        activateVlcSliceMode();
        threeState._lastActiveThumb = 'top';
        const curMax = threeState.maxLayer || getCharCurLayer();
        const minL = (threeState.layerFilterMode === 'single') ? 1 : (threeState.minLayer || 1);
        if (curMax > minL) {
          const prev = curMax - 1;
          threeState.maxLayer = prev;
          if (threeState.layerFilterMode === 'single') threeState.minLayer = prev;
          setCharLayer(prev);
          updateDualSliderUI();
          getCharSliceFilter()();
          if (typeof threeState._updateDimensions === 'function') threeState._updateDimensions();
          requestThreeRender(charKey);
        }
      });
    }

    // 下限 (Min Layer) 上下調整按鈕組（具備上限硬邊界保護）
    if (btnBottomUp) {
      btnBottomUp.addEventListener('click', (e) => {
        e.stopPropagation();
        activateVlcSliceMode();
        threeState._lastActiveThumb = 'bottom';
        if (threeState.layerFilterMode === 'single') {
          const cur = threeState.maxLayer || getCharCurLayer();
          if (cur < maxLayers) {
            const next = cur + 1;
            threeState.maxLayer = next;
            threeState.minLayer = next;
            setCharLayer(next);
            updateDualSliderUI();
            getCharSliceFilter()();
            if (typeof threeState._updateDimensions === 'function') threeState._updateDimensions();
            requestThreeRender(charKey);
          }
        } else {
          const curMin = threeState.minLayer || 1;
          const maxL = threeState.maxLayer || maxLayers;
          if (curMin < maxL) {
            threeState.minLayer = curMin + 1;
            updateDualSliderUI();
            getCharSliceFilter()();
            if (typeof threeState._updateDimensions === 'function') threeState._updateDimensions();
            requestThreeRender(charKey);
          }
        }
      });
    }

    if (btnBottomDown) {
      btnBottomDown.addEventListener('click', (e) => {
        e.stopPropagation();
        activateVlcSliceMode();
        threeState._lastActiveThumb = 'bottom';
        if (threeState.layerFilterMode === 'single') {
          const cur = threeState.maxLayer || getCharCurLayer();
          if (cur > 1) {
            const prev = cur - 1;
            threeState.maxLayer = prev;
            threeState.minLayer = prev;
            setCharLayer(prev);
            updateDualSliderUI();
            getCharSliceFilter()();
            if (typeof threeState._updateDimensions === 'function') threeState._updateDimensions();
            requestThreeRender(charKey);
          }
        } else {
          const curMin = threeState.minLayer || 1;
          if (curMin > 1) {
            threeState.minLayer = curMin - 1;
            updateDualSliderUI();
            getCharSliceFilter()();
            if (typeof threeState._updateDimensions === 'function') threeState._updateDimensions();
            requestThreeRender(charKey);
          }
        }
      });
    }

    // 模式切換：單層獨立 (single) vs 累積建造 (cumulative)
    if (btnMode && popup) {
      btnMode.addEventListener('click', (e) => {
        e.stopPropagation();
        popup.classList.toggle('hidden');
      });
      document.addEventListener('click', () => {
        popup.classList.add('hidden');
      });
      popup.querySelectorAll('.vlc-mode-item').forEach(item => {
        item.addEventListener('click', (e) => {
          e.stopPropagation();
          activateVlcSliceMode();
          const mode = item.getAttribute('data-mode') || 'single';
          popup.querySelectorAll('.vlc-mode-item').forEach(i => i.classList.remove('active'));
          item.classList.add('active');
          threeState.layerFilterMode = mode;
          btnMode.classList.toggle('active', mode === 'single');
          const cur = getCharCurLayer();
          if (mode === 'single') {
            threeState.minLayer = cur;
            threeState.maxLayer = cur;
          } else {
            threeState.minLayer = 1;
            threeState.maxLayer = cur;
          }
          updateDualSliderUI();
          getCharSliceFilter()();
          if (typeof threeState._updateDimensions === 'function') threeState._updateDimensions();
          requestThreeRender(charKey);
          popup.classList.add('hidden');
        });
      });
    }

    // 4. 懸停情境智慧尺寸標註計算 (Three.js 3D 原生卡尺 + 常駐外圍總尺寸 + 2D SVG 投影雙軌)
    const raycaster = (typeof THREE !== 'undefined' && typeof THREE.Raycaster !== 'undefined') ? new THREE.Raycaster() : null;
    const mouse = (typeof THREE !== 'undefined' && typeof THREE.Vector2 !== 'undefined') ? new THREE.Vector2() : null;
    let currentHoverVoxel = null;
    let hoverDebounceTimer = null;

    if (threeState.scene && typeof THREE !== 'undefined' && typeof THREE.Group !== 'undefined') {
      if (!threeState.dimensionGroup) {
        threeState.dimensionGroup = new THREE.Group();
        threeState.dimensionGroup.name = `dimGroup_${charKey}`;
        threeState.scene.add(threeState.dimensionGroup);
      }
    }

    function makeBadgeSprite(text, bgHex = '#f97316', textHex = '#ffffff') {
      if (typeof THREE === 'undefined' || typeof THREE.Sprite !== 'function') return null;
      let sprite;
      try {
        let canvas = null;
        if (typeof document !== 'undefined' && document.createElement) {
          canvas = document.createElement('canvas');
        }
        if (canvas) {
          canvas.width = 128;
          canvas.height = 64;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, 128, 64);
            ctx.fillStyle = bgHex;
            const r = 16, x = 14, y = 10, w = 100, h = 44;
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + w, y, x + w, y + h, r);
            ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r);
            ctx.arcTo(x, y, x + r, y, r);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = textHex;
            ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(text), 64, 32);
          }
          const texture = new THREE.CanvasTexture(canvas);
          const mat = new THREE.SpriteMaterial({
            map: texture,
            depthTest: false,
            depthWrite: false,
            transparent: true
          });
          sprite = new THREE.Sprite(mat);
        } else {
          sprite = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, depthWrite: false }));
        }
      } catch (_) {
        sprite = new THREE.Sprite();
      }
      sprite.userData = { badgeText: String(text), bgHex };
      sprite.scale.set(6, 3, 1);
      sprite.renderOrder = 1000;
      return sprite;
    }

    function add3DCalipers(group, p1, p2, tickDir, tickLen, val, colorHex = 0xf97316, bgHex = '#f97316') {
      const p1TickA = p1.clone().addScaledVector(tickDir, tickLen);
      const p1TickB = p1.clone().addScaledVector(tickDir, -tickLen);
      const p2TickA = p2.clone().addScaledVector(tickDir, tickLen);
      const p2TickB = p2.clone().addScaledVector(tickDir, -tickLen);

      const pts = [
        p1, p2,
        p1TickA, p1TickB,
        p2TickA, p2TickB
      ];
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: colorHex,
        linewidth: 2,
        depthTest: false,
        depthWrite: false,
        transparent: true
      });
      const lines = new THREE.LineSegments(geom, mat);
      lines.renderOrder = 998;
      lines.userData = { caliperValue: val, colorHex };
      group.add(lines);

      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      mid.addScaledVector(tickDir, tickLen * 1.5);
      const badge = makeBadgeSprite(val, bgHex);
      if (badge) {
        badge.position.copy(mid);
        group.add(badge);
      }
    }

    function add3DGapLine(group, p1, p2, val) {
      const geom = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const mat = new THREE.LineDashedMaterial({
        color: 0x94a3b8,
        dashSize: 1.2,
        gapSize: 0.8,
        linewidth: 2,
        depthTest: false,
        depthWrite: false,
        transparent: true
      });
      const line = new THREE.LineSegments(geom, mat);
      if (typeof line.computeLineDistances === 'function') line.computeLineDistances();
      line.renderOrder = 998;
      line.userData = { gapDistance: val };
      group.add(line);

      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      mid.y += 1.2;
      const badge = makeBadgeSprite(val, '#334155');
      if (badge) {
        badge.position.copy(mid);
        group.add(badge);
      }
    }

    function hideDimensions() {
      if (hoverDebounceTimer) {
        clearTimeout(hoverDebounceTimer);
        hoverDebounceTimer = null;
      }
      currentHoverVoxel = null;
      updateDimensions();
      requestThreeRender(charKey);
    }

    function isToolbarOpen() {
      if (typeof VoxelDeltaStore !== 'undefined' && typeof VoxelDeltaStore.isToolbarExpanded === 'function') {
        return VoxelDeltaStore.isToolbarExpanded(charKey);
      }
      if (typeof document !== 'undefined') {
        const bar = document.querySelector(`[id="voxelToolbar_${charKey}"].is-open, [id="voxelToolbar2D_${charKey}"].is-open`);
        if (bar) return true;
        const panel = document.querySelector(`[id="vePanel_${charKey}"]:not(.ve-hidden), [id="vePanel2D_${charKey}"]:not(.ve-hidden)`);
        if (panel) return true;
      }
      return false;
    }

    function updateDimensions() {
      const activeLayer = threeState.maxLayer || curY;
      const layerMeta = layersMap.get(activeLayer);
      const hideHoverDims = isToolbarOpen();

      // 4.1 更新 Three.js 3D 原生幾何卡尺與 3D Sprite 標籤
      if (threeState.dimensionGroup && typeof THREE !== 'undefined') {
        const group = threeState.dimensionGroup;
        while (group.children.length > 0) {
          const c = group.children[0];
          if (c.geometry) c.geometry.dispose();
          if (c.material) {
            if (c.material.map) c.material.map.dispose();
            c.material.dispose();
          }
          group.remove(c);
        }

        if (layerMeta && layerMeta.width > 0 && layerMeta.length > 0) {
          const py = (activeLayer - 1) - cy + 0.5;
          const lMinX = layerMeta.minX - cx;
          const lMaxX = layerMeta.maxX - cx;
          const lMinZ = layerMeta.minZ - cz;
          const lMaxZ = layerMeta.maxZ - cz;

          // X 軸方向常駐總寬度 (前側)
          const p1x = new THREE.Vector3(lMinX - 0.5, py, lMaxZ + 0.5 + 3.0);
          const p2x = new THREE.Vector3(lMaxX + 0.5, py, lMaxZ + 0.5 + 3.0);
          add3DCalipers(group, p1x, p2x, new THREE.Vector3(0, 0, 1), 1.2, layerMeta.width, 0xf97316, '#f97316');

          // Z 軸方向常駐總長度 (左側)
          const p1z = new THREE.Vector3(lMinX - 0.5 - 3.0, py, lMinZ - 0.5);
          const p2z = new THREE.Vector3(lMinX - 0.5 - 3.0, py, lMaxZ + 0.5);
          add3DCalipers(group, p1z, p2z, new THREE.Vector3(-1, 0, 0), 1.2, layerMeta.length, 0xf97316, '#f97316');
        }

        if (!hideHoverDims && currentHoverVoxel) {
          const { startX, endX, startZ, endZ, bX, bZ, runLenX, runLenZ, py, gapInfo } = currentHoverVoxel;

          if (runLenX > 1 || (runLenX === 1 && runLenZ === 1)) {
            const h1x = new THREE.Vector3(startX - 0.5 - cx, py, bZ - cz);
            const h2x = new THREE.Vector3(endX + 0.5 - cx, py, bZ - cz);
            add3DCalipers(group, h1x, h2x, new THREE.Vector3(0, 1, 0), 0.1, runLenX, 0x0d9488, '#0d9488');
          }

          if (runLenZ > 1) {
            const h1z = new THREE.Vector3(bX - cx, py, startZ - 0.5 - cz);
            const h2z = new THREE.Vector3(bX - cx, py, endZ + 0.5 - cz);
            add3DCalipers(group, h1z, h2z, new THREE.Vector3(0, 1, 0), 0.1, runLenZ, 0x0d9488, '#0d9488');
          }

          if (gapInfo && gapInfo.length > 0) {
            gapInfo.forEach(gap => {
              add3DGapLine(group, gap.p1, gap.p2, gap.dist);
            });
          }
        }
      }

      // 4.2 更新 DOM 2D SVG 投影標註 (提供瀏覽器 DOM 渲染雙重保障)
      if (threeState.camera && canvasEl) {
        const svg = dimOverlay.querySelector('.smart-dim-svg');
        const badges = dimOverlay.querySelector('.smart-dim-badges');
        if (svg && badges) {
          const rect = canvasEl.getBoundingClientRect();
          const wrapRect = wrap ? wrap.getBoundingClientRect() : null;
          const w = (rect && rect.width > 0) ? rect.width : (wrapRect && wrapRect.width > 0 ? wrapRect.width : (wrap.clientWidth || 800));
          const h = (rect && rect.height > 0) ? rect.height : (wrapRect && wrapRect.height > 0 ? wrapRect.height : (wrap.clientHeight || 560));
          if (w > 0 && h > 0) {
            const camera = threeState.camera;
            if (typeof camera.updateMatrixWorld === 'function') camera.updateMatrixWorld(true);
            const toScreen = (v) => {
              const p = v.clone().project(camera);
              return {
                x: (p.x * 0.5 + 0.5) * w,
                y: (-p.y * 0.5 + 0.5) * h
              };
            };

            let svgHtml = '';
            let badgeHtml = '';

            if (layerMeta && layerMeta.width > 0 && layerMeta.length > 0) {
              const py = (activeLayer - 1) - cy;
              const lMinX = layerMeta.minX - cx;
              const lMaxX = layerMeta.maxX - cx;
              const lMinZ = layerMeta.minZ - cz;
              const lMaxZ = layerMeta.maxZ - cz;

              const p1x = toScreen(new THREE.Vector3(lMinX - 0.5, py, lMaxZ + 0.5 + 1.2));
              const p2x = toScreen(new THREE.Vector3(lMaxX + 0.5, py, lMaxZ + 0.5 + 1.2));
              const midX = { x: (p1x.x + p2x.x) / 2, y: (p1x.y + p2x.y) / 2 };

              const p1z = toScreen(new THREE.Vector3(lMinX - 0.5 - 1.2, py, lMinZ - 0.5));
              const p2z = toScreen(new THREE.Vector3(lMinX - 0.5 - 1.2, py, lMaxZ + 0.5));
              const midZ = { x: (p1z.x + p2z.x) / 2, y: (p1z.y + p2z.y) / 2 };

              const tickLen = 6;
              svgHtml += `
                <line x1="${p1x.x}" y1="${p1x.y}" x2="${p2x.x}" y2="${p2x.y}" stroke="#f97316" stroke-width="2.5" stroke-linecap="round" />
                <line x1="${p1x.x}" y1="${p1x.y - tickLen}" x2="${p1x.x}" y2="${p1x.y + tickLen}" stroke="#f97316" stroke-width="2" stroke-linecap="round" />
                <line x1="${p2x.x}" y1="${p2x.y - tickLen}" x2="${p2x.x}" y2="${p2x.y + tickLen}" stroke="#f97316" stroke-width="2" stroke-linecap="round" />
                <line x1="${p1z.x}" y1="${p1z.y}" x2="${p2z.x}" y2="${p2z.y}" stroke="#f97316" stroke-width="2.5" stroke-linecap="round" />
                <line x1="${p1z.x - tickLen}" y1="${p1z.y}" x2="${p1z.x + tickLen}" y2="${p1z.y}" stroke="#f97316" stroke-width="2" stroke-linecap="round" />
                <line x1="${p2z.x - tickLen}" y1="${p2z.y}" x2="${p2z.x + tickLen}" y2="${p2z.y}" stroke="#f97316" stroke-width="2" stroke-linecap="round" />
              `;
              badgeHtml += `
                <div class="smart-dim-badge" style="left:${midX.x}px; top:${midX.y}px; background:#f97316; color:#ffffff; font-weight:800; font-size:12px; border-radius:9999px; padding:2px 8px; border:1.5px solid #ffffff; box-shadow:0 2px 6px rgba(249,115,22,0.4);">${layerMeta.width}</div>
                <div class="smart-dim-badge" style="left:${midZ.x}px; top:${midZ.y}px; background:#f97316; color:#ffffff; font-weight:800; font-size:12px; border-radius:9999px; padding:2px 8px; border:1.5px solid #ffffff; box-shadow:0 2px 6px rgba(249,115,22,0.4);">${layerMeta.length}</div>
              `;
            }

            if (!hideHoverDims && currentHoverVoxel) {
              const { startX, endX, startZ, endZ, bX, bZ, runLenX, runLenZ, py, gapInfo } = currentHoverVoxel;
              const hTickLen = 5;

              if (runLenX > 1 || (runLenX === 1 && runLenZ === 1)) {
                const h1x = toScreen(new THREE.Vector3(startX - 0.5 - cx, py, bZ - cz));
                const h2x = toScreen(new THREE.Vector3(endX + 0.5 - cx, py, bZ - cz));
                const hMidX = { x: (h1x.x + h2x.x) / 2, y: (h1x.y + h2x.y) / 2 };

                svgHtml += `
                  <line x1="${h1x.x}" y1="${h1x.y}" x2="${h2x.x}" y2="${h2x.y}" stroke="#0d9488" stroke-width="2.5" stroke-linecap="round" />
                  <line x1="${h1x.x}" y1="${h1x.y - hTickLen}" x2="${h1x.x}" y2="${h1x.y + hTickLen}" stroke="#0d9488" stroke-width="2" stroke-linecap="round" />
                  <line x1="${h2x.x}" y1="${h2x.y - hTickLen}" x2="${h2x.x}" y2="${h2x.y + hTickLen}" stroke="#0d9488" stroke-width="2" stroke-linecap="round" />
                `;
                badgeHtml += `
                  <div class="smart-dim-badge" style="left:${hMidX.x}px; top:${hMidX.y}px; background:#0d9488; color:#ffffff; font-weight:800; font-size:12px; border-radius:9999px; padding:2px 8px; border:1.5px solid #ffffff; box-shadow:0 2px 6px rgba(13,148,136,0.4);">${runLenX}</div>
                `;
              }

              if (runLenZ > 1) {
                const h1z = toScreen(new THREE.Vector3(bX - cx, py, startZ - 0.5 - cz));
                const h2z = toScreen(new THREE.Vector3(bX - cx, py, endZ + 0.5 - cz));
                const hMidZ = { x: (h1z.x + h2z.x) / 2, y: (h1z.y + h2z.y) / 2 };

                svgHtml += `
                  <line x1="${h1z.x}" y1="${h1z.y}" x2="${h2z.x}" y2="${h2z.y}" stroke="#0d9488" stroke-width="2.5" stroke-linecap="round" />
                  <line x1="${h1z.x - hTickLen}" y1="${h1z.y}" x2="${h1z.x + hTickLen}" y2="${h1z.y}" stroke="#0d9488" stroke-width="2" stroke-linecap="round" />
                  <line x1="${h2z.x - hTickLen}" y1="${h2z.y}" x2="${h2z.x + hTickLen}" y2="${h2z.y}" stroke="#0d9488" stroke-width="2" stroke-linecap="round" />
                `;
                badgeHtml += `
                  <div class="smart-dim-badge" style="left:${hMidZ.x}px; top:${hMidZ.y}px; background:#0d9488; color:#ffffff; font-weight:800; font-size:12px; border-radius:9999px; padding:2px 8px; border:1.5px solid #ffffff; box-shadow:0 2px 6px rgba(13,148,136,0.4);">${runLenZ}</div>
                `;
              }

              if (gapInfo && gapInfo.length > 0) {
                gapInfo.forEach(gap => {
                  const g1 = toScreen(gap.p1);
                  const g2 = toScreen(gap.p2);
                  const gMid = { x: (g1.x + g2.x) / 2, y: (g1.y + g2.y) / 2 };
                  svgHtml += `
                    <line x1="${g1.x}" y1="${g1.y}" x2="${g2.x}" y2="${g2.y}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3" />
                  `;
                  badgeHtml += `
                    <div class="smart-dim-badge" style="left:${gMid.x}px; top:${gMid.y}px; background:#334155; color:#ffffff; font-weight:800; font-size:11px; border-radius:9999px; padding:2px 7px; border:1px solid #64748b; box-shadow:0 2px 6px rgba(0,0,0,0.3);">${gap.dist}</div>
                  `;
                });
              }
            }

            svg.innerHTML = svgHtml;
            badges.innerHTML = badgeHtml;
          }
        }
      }
    }

    threeState._updateDimensions = updateDimensions;
    const updateDimensionOverlay = updateDimensions;

    let _lastPointerEvent = null;

    // 4.3 120ms 靜止判定 (Debounce) + 分層檢測，杜絕任何 pointermove 卡頓
    const handleStationaryHover = (e) => {
      const hideHoverDims = isToolbarOpen();
      if (hideHoverDims) {
        if (currentHoverVoxel !== null) {
          currentHoverVoxel = null;
          updateDimensionOverlay();
          requestThreeRender(charKey);
        }
        return;
      }
      if (!threeState.isInit || !threeState.camera || !threeState.instancedMesh || !raycaster || !mouse) return;
      const rect = canvasEl.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      if (e && e.clientX !== undefined) {
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      }

      raycaster.setFromCamera(mouse, threeState.camera);

      // 檢測目標：同時納入原版主網格、透視半透明網格、以及自訂動態增補方塊 (杜絕透視穿透)
      const targets = [threeState.instancedMesh];
      if (threeState.ghostInstancedMesh) targets.push(threeState.ghostInstancedMesh);
      if (threeState.dynamicAddedGroup && threeState.dynamicAddedGroup.children && threeState.dynamicAddedGroup.children.length > 0) {
        targets.push(...threeState.dynamicAddedGroup.children);
      }

      const intersects = raycaster.intersectObjects(targets, false);

      if (intersects && intersects.length > 0) {
        const minL = threeState.minLayer || 1;
        const maxL = threeState.maxLayer || curY;
        const targetLayer = maxL; // 嚴格以當前檢視最高層為基準，徹底消滅下層穿透空格誤判

        let hitBlock = null;
        for (let k = 0; k < intersects.length; k++) {
          const hit = intersects[k];
          if (hit.object && hit.object.userData && hit.object.userData.isDynamic) {
            const dy = hit.object.userData.voxelY;
            if ((dy + 1) === targetLayer) {
              hitBlock = {
                posX: hit.object.position.x,
                posY: hit.object.position.y,
                posZ: hit.object.position.z,
                layerIndex: targetLayer
              };
              break;
            }
          } else {
            const instId = hit.instanceId;
            if (instId !== undefined) {
              const cand = threeState.blockDataList && threeState.blockDataList[instId];
              if (cand && cand.layerIndex === targetLayer) {
                hitBlock = cand;
                break;
              }
            }
          }
        }
        if (!hitBlock) {
          const firstHit = intersects[0];
          if (firstHit && firstHit.instanceId !== undefined) {
            const firstCand = threeState.blockDataList && threeState.blockDataList[firstHit.instanceId];
            if (firstCand && firstCand.layerIndex === targetLayer) {
              hitBlock = firstCand;
            }
          }
        }

        if (hitBlock) {
          const lMeta = layersMap.get(targetLayer);
          const rawBlocks = lMeta ? lMeta.blocks : [];
          const bX = Math.round(hitBlock.posX + cx);
          const bZ = Math.round(hitBlock.posZ + cz);
          const targetY = targetLayer - 1;

          // 建立當層方塊座標快速查找表 (嚴格考慮 VoxelDeltaStore 增刪與編輯狀態)
          const blockSet = new Set();
          rawBlocks.forEach(([x, z]) => {
            const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid(charKey, x, targetY, z) : 1;
            if (effBid !== -1) blockSet.add(`${x},${z}`);
          });
          if (typeof VoxelDeltaStore !== 'undefined') {
            const ovs = VoxelDeltaStore.getOverrides(charKey);
            Object.keys(ovs).forEach(coordStr => {
              if (ovs[coordStr] !== -1) {
                const [ox, oy, oz] = coordStr.split(',').map(Number);
                if (oy === targetY) blockSet.add(`${ox},${oz}`);
              }
            });
          }

          if (blockSet.has(`${bX},${bZ}`)) {
            // 1. 正交 X 軸連續實體段落 (橫向走訪無中斷之相鄰方塊，精準計算當層，絕不穿透)
            let startX = bX;
            while (blockSet.has(`${startX - 1},${bZ}`)) startX--;
            let endX = bX;
            while (blockSet.has(`${endX + 1},${bZ}`)) endX++;
            const runLenX = endX - startX + 1;

            // 2. 正交 Z 軸連續實體段落 (縱向走訪無中斷之相鄰方塊)
            let startZ = bZ;
            while (blockSet.has(`${bX},${startZ - 1}`)) startZ--;
            let endZ = bZ;
            while (blockSet.has(`${bX},${endZ + 1}`)) endZ++;
            const runLenZ = endZ - startZ + 1;

            // 3. 沿 X/Z 正交方向探測同軸向空隙間距 (到下一個方塊中空了幾格)
            const gapInfo = [];
            const py = (targetY - cy) + 0.55;

          // X 軸向左尋找間隙
          let scanLeft = startX - 1;
          while (scanLeft >= 0 && !blockSet.has(`${scanLeft},${bZ}`)) scanLeft--;
          if (scanLeft >= 0 && blockSet.has(`${scanLeft},${bZ}`)) {
            const gapDist = startX - scanLeft - 1;
            if (gapDist >= 1 && gapDist <= 40) {
              gapInfo.push({
                p1: new THREE.Vector3(startX - 0.5 - cx, py, bZ - cz),
                p2: new THREE.Vector3(scanLeft + 0.5 - cx, py, bZ - cz),
                dist: gapDist
              });
            }
          }

          // X 軸向右尋找間隙
          let scanRight = endX + 1;
          const maxDimX = (baseData.dimensions && baseData.dimensions.width) || 120;
          while (scanRight <= maxDimX && !blockSet.has(`${scanRight},${bZ}`)) scanRight++;
          if (scanRight <= maxDimX && blockSet.has(`${scanRight},${bZ}`)) {
            const gapDist = scanRight - endX - 1;
            if (gapDist >= 1 && gapDist <= 40) {
              gapInfo.push({
                p1: new THREE.Vector3(endX + 0.5 - cx, py, bZ - cz),
                p2: new THREE.Vector3(scanRight - 0.5 - cx, py, bZ - cz),
                dist: gapDist
              });
            }
          }

          // Z 軸向前尋找間隙
          let scanBack = startZ - 1;
          while (scanBack >= 0 && !blockSet.has(`${bX},${scanBack}`)) scanBack--;
          if (scanBack >= 0 && blockSet.has(`${bX},${scanBack}`)) {
            const gapDist = startZ - scanBack - 1;
            if (gapDist >= 1 && gapDist <= 40) {
              gapInfo.push({
                p1: new THREE.Vector3(bX - cx, py, startZ - 0.5 - cz),
                p2: new THREE.Vector3(bX - cx, py, scanBack + 0.5 - cz),
                dist: gapDist
              });
            }
          }

          // Z 軸向後尋找間隙
          let scanFront = endZ + 1;
          const maxDimZ = (baseData.dimensions && baseData.dimensions.length) || 120;
          while (scanFront <= maxDimZ && !blockSet.has(`${bX},${scanFront}`)) scanFront++;
          if (scanFront <= maxDimZ && blockSet.has(`${bX},${scanFront}`)) {
            const gapDist = scanFront - endZ - 1;
            if (gapDist >= 1 && gapDist <= 40) {
              gapInfo.push({
                p1: new THREE.Vector3(bX - cx, py, endZ + 0.5 - cz),
                p2: new THREE.Vector3(bX - cx, py, scanFront - 0.5 - cz),
                dist: gapDist
              });
            }
          }

          currentHoverVoxel = {
            startX, endX, startZ, endZ,
            bX, bZ,
            runLenX, runLenZ,
            py,
            gapInfo
          };
          updateDimensionOverlay();
          requestThreeRender(charKey);
          return;
        }
      }
    }

      currentHoverVoxel = null;
      updateDimensionOverlay();
      requestThreeRender(charKey);
    };

    threeState._triggerHover = () => {
      if (_lastPointerEvent) {
        handleStationaryHover(_lastPointerEvent);
      }
    };

    canvasEl.addEventListener('pointermove', (e) => {
      _lastPointerEvent = { clientX: e.clientX, clientY: e.clientY };
      // 掠過移動時完全 0 運算，靜止 120ms 才進行單次射線查找
      if (hoverDebounceTimer) clearTimeout(hoverDebounceTimer);
      hoverDebounceTimer = setTimeout(() => {
        handleStationaryHover(e);
      }, 120);
    }, { passive: true });

    canvasEl.addEventListener('pointerleave', () => {
      _lastPointerEvent = null;
      hideDimensions();
    });

    if (threeState.controls) {
      let _ctrlRafId = null;
      threeState.controls.addEventListener('change', () => {
        if (typeof requestAnimationFrame === 'function') {
          if (!_ctrlRafId) {
            _ctrlRafId = requestAnimationFrame(() => {
              _ctrlRafId = null;
              updateDimensionOverlay();
            });
          }
        } else {
          updateDimensionOverlay();
        }
      });
    }

    // 首次掛載即繪製常駐外圍總尺寸
    updateDimensionOverlay();
    requestThreeRender(charKey);

    // 監聽視窗變化即時重算尺寸投影
    window.addEventListener('resize', () => {
      updateDimensionOverlay();
    });
  }

  // ═══════════════════════════════════════════════════════════════════
  // 通用 3D 體素手動編輯器整合掛載 (Voxel Editor Integration)
  // ═══════════════════════════════════════════════════════════════════
  function setupVoxelEditorIntegration(charKey, threeState, baseData, canvasEl, refreshSliceCallback) {
    if (typeof VoxelDeltaStore === 'undefined' || !canvasEl) return;

    // 綁定動態剖面模式與層數回調，防止編輯後被強制展開成全體 3D
    threeState._getCurMode = () => {
      if (charKey === 'bulba28' || charKey === 'bulbasaur28') return bulba28State.curMode;
      if (charKey === 'bulba28_v2' || charKey === 'bulbasaur28_v2') return bulba28V2State.curMode;
      if (charKey === 'bulbasaur' || charKey === 'bulba') return bulbaState.curMode;
      if (charKey === 'buzz') return buzzState.curMode;
      if (charKey === 'buzz_balloon') return buzzBalloonState.curMode;
      if (charKey === 'ivysaur40' || charKey === 'ivysaur43') return ivysaur40State.curMode;
      if (charKey === 'ivysaur') return ivysaurState.curMode;
      if (charKey === 'venusaur80' || charKey === 'venusaur_80') return venusaur80State.curMode;
      if (charKey === 'venusaur80_v2' || charKey === 'venusaur80v2') return venusaur80V2State.curMode;
      if (charKey === 'venusaur') return venusaurState.curMode;
      return '3d';
    };
    threeState._getCurLayer = () => {
      if (charKey === 'bulba28' || charKey === 'bulbasaur28') return bulba28State.curLayer;
      if (charKey === 'bulba28_v2' || charKey === 'bulbasaur28_v2') return bulba28V2State.curLayer;
      if (charKey === 'bulbasaur' || charKey === 'bulba') return bulbaState.curLayer;
      if (charKey === 'buzz') return buzzState.curLayer;
      if (charKey === 'buzz_balloon') return buzzBalloonState.curLayer;
      if (charKey === 'ivysaur40' || charKey === 'ivysaur43') return ivysaur40State.curLayer;
      if (charKey === 'ivysaur') return ivysaurState.curLayer;
      if (charKey === 'venusaur80' || charKey === 'venusaur_80') return venusaur80State.curLayer;
      if (charKey === 'venusaur80_v2' || charKey === 'venusaur80v2') return venusaur80V2State.curLayer;
      if (charKey === 'venusaur') return venusaurState.curLayer;
      return 1;
    };
    threeState._onAfterSync = () => {
      if (charKey === 'bulba28' || charKey === 'bulbasaur28') updateBulba283DSliceFilter();
      if (charKey === 'bulba28_v2' || charKey === 'bulbasaur28_v2') updateBulba28V23DSliceFilter();
      if (charKey === 'bulbasaur' || charKey === 'bulba') updateBulba3DSliceFilter();
      if (charKey === 'buzz') updateBuzz3DSliceFilter();
      if (charKey === 'buzz_balloon') updateBuzzBalloon3DSliceFilter();
      if (charKey === 'ivysaur40' || charKey === 'ivysaur43') updateIvysaur403DSliceFilter();
      if (charKey === 'ivysaur') updateIvysaur3DSliceFilter();
      if (charKey === 'venusaur80' || charKey === 'venusaur_80') updateVenusaur803DSliceFilter();
      if (charKey === 'venusaur80_v2' || charKey === 'venusaur80v2') updateVenusaur80V23DSliceFilter();
      if (charKey === 'venusaur') updateVenusaur3DSliceFilter();
    };
    threeState._sliceFilter = () => {
      if (charKey === 'bulba28' || charKey === 'bulbasaur28') updateBulba283DSliceFilter();
      if (charKey === 'bulba28_v2' || charKey === 'bulbasaur28_v2') updateBulba28V23DSliceFilter();
      if (charKey === 'bulbasaur' || charKey === 'bulba') updateBulba3DSliceFilter();
      if (charKey === 'buzz') updateBuzz3DSliceFilter();
      if (charKey === 'buzz_balloon') updateBuzzBalloon3DSliceFilter();
      if (charKey === 'ivysaur40' || charKey === 'ivysaur43') updateIvysaur403DSliceFilter();
      if (charKey === 'ivysaur') updateIvysaur3DSliceFilter();
      if (charKey === 'venusaur80' || charKey === 'venusaur_80') updateVenusaur803DSliceFilter();
      if (charKey === 'venusaur80_v2' || charKey === 'venusaur80v2') updateVenusaur80V23DSliceFilter();
      if (charKey === 'venusaur') updateVenusaur3DSliceFilter();
    };

    const curWrap = canvasEl.parentElement;
    if (VoxelDeltaStore.attachEditorToScene) {
      VoxelDeltaStore.attachEditorToScene(charKey, threeState, baseData, curWrap, (k, overrides) => {
        if (window.PokopiaFirebase && window.PokopiaFirebase.saveVoxelOverrides) {
          window.PokopiaFirebase.saveVoxelOverrides(k, overrides);
        }
        if (typeof refreshSliceCallback === 'function') {
          refreshSliceCallback();
        }
      });
    }

    // 掛載 2D 切片區域專屬體素編輯工具列
    const sliceCard = getCharSliceCardEl(charKey);
    if (sliceCard && VoxelDeltaStore.attachEditorTo2D) {
      VoxelDeltaStore.attachEditorTo2D(charKey, threeState, baseData, sliceCard, (k, overrides) => {
        if (window.PokopiaFirebase && window.PokopiaFirebase.saveVoxelOverrides) {
          window.PokopiaFirebase.saveVoxelOverrides(k, overrides);
        }
        if (typeof refreshSliceCallback === 'function') {
          refreshSliceCallback();
        }
      });
    }

    // 當體素發生任何變更時自動同步刷新 2D 切片與材料統計
    if (VoxelDeltaStore.addChangeListener) {
      VoxelDeltaStore.addChangeListener((changedCharKey) => {
        if (changedCharKey === charKey && typeof refreshSliceCallback === 'function') {
          refreshSliceCallback();
        }
      });
    }

    // 綁定 2D 切片點陣互動與雙向同步
    const gridEl = getCharGridEl(charKey);
    if (gridEl && !gridEl._veAttached) {
      gridEl._veAttached = true;
      let isDraggingMarquee = false;
      let marqueeStart = null;
      let lastMarqueePos = null;

      function clearMirrorGhost() {
        handleCellMirrorHover(gridEl, charKey, null, false);
      }

      function updateMirrorGhost(x, z, y) {
        const sourceCell = (gridEl._cellMap ? gridEl._cellMap.get(`${x},${z}`) : gridEl.querySelector(`.bulba-cell[data-x="${x}"][data-z="${z}"]`));
        handleCellMirrorHover(gridEl, charKey, sourceCell, true);
      }

      gridEl.addEventListener('pointerdown', (e) => {
        if (typeof VoxelDeltaStore === 'undefined' || !VoxelDeltaStore.state.editorMode) return;
        const cell = e.target.closest('.bulba-cell');
        if (!cell || cell.dataset.x === undefined) return;

        const x = Number(cell.dataset.x);
        const z = Number(cell.dataset.z);
        const y = Number(cell.dataset.y !== undefined ? cell.dataset.y : (getCurrentLayer(charKey) - 1));
        const tool = VoxelDeltaStore.state.tool;
        const isSelectTool = (tool === 'select' || e.shiftKey);

        if (isSelectTool) {
          isDraggingMarquee = true;
          marqueeStart = { x, z, y };
          lastMarqueePos = { x, z, y };
          try { gridEl.setPointerCapture(e.pointerId); } catch (_) {}
          return;
        } else if (tool === 'paint') {
          VoxelDeltaStore.executeVoxelAction(charKey, x, y, z, 'paint');
          VoxelDeltaStore.syncThreeMeshFromOverrides(charKey, threeState, baseData);
          if (typeof refreshSliceCallback === 'function') refreshSliceCallback();
        } else if (tool === 'delete') {
          VoxelDeltaStore.executeVoxelAction(charKey, x, y, z, 'delete');
          VoxelDeltaStore.syncThreeMeshFromOverrides(charKey, threeState, baseData);
          if (typeof refreshSliceCallback === 'function') refreshSliceCallback();
        } else if (tool === 'add') {
          VoxelDeltaStore.executeVoxelAction(charKey, x, y, z, 'add');
          VoxelDeltaStore.syncThreeMeshFromOverrides(charKey, threeState, baseData);
          if (typeof refreshSliceCallback === 'function') refreshSliceCallback();
        } else if (tool === 'eyedropper') {
          const effBid = VoxelDeltaStore.getEffectiveBid(charKey, x, y, z);
          if (effBid !== -1) {
            VoxelDeltaStore.state.selectedBid = effBid;
            VoxelDeltaStore.state.tool = 'paint';
            VoxelDeltaStore.updateToolbarUI(charKey);
          }
        }
      });

      gridEl.addEventListener('pointermove', (e) => {
        if (typeof VoxelDeltaStore === 'undefined' || !VoxelDeltaStore.state || !VoxelDeltaStore.state.editorMode) return;
        let cell = (e.target && e.target.closest) ? e.target.closest('.bulba-cell') : null;
        if (!cell || cell.dataset.x === undefined) {
          // 在 Pointer Capture 模式下 e.target 會被鎖定為 gridEl 容器，改用座標命中反查真正的 cell
          if (typeof document !== 'undefined' && typeof document.elementFromPoint === 'function') {
            const el = document.elementFromPoint(e.clientX, e.clientY);
            if (el && el.closest) cell = el.closest('.bulba-cell');
          }
        }
        if (!cell || cell.dataset.x === undefined) {
          if (!isDraggingMarquee) clearMirrorGhost();
          return;
        }

        const x = Number(cell.dataset.x);
        const z = Number(cell.dataset.z);
        const y = Number(cell.dataset.y !== undefined ? cell.dataset.y : (getCurrentLayer(charKey) - 1));

        updateMirrorGhost(x, z, y);
        VoxelDeltaStore.setHoverVoxel(charKey, x, y, z);

        if (isDraggingMarquee && marqueeStart) {
          lastMarqueePos = { x, z, y };
          const minX = Math.min(marqueeStart.x, x), maxX = Math.max(marqueeStart.x, x);
          const minZ = Math.min(marqueeStart.z, z), maxZ = Math.max(marqueeStart.z, z);
          if (gridEl._cellMap) {
            gridEl._cellMap.forEach((cEl) => {
              const cx = Number(cEl.dataset.x);
              const cz = Number(cEl.dataset.z);
              const inBox = (cx >= minX && cx <= maxX && cz >= minZ && cz <= maxZ);
              const coordKey = `${cx},${y},${cz}`;
              const isAlready = (VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(coordKey));
              if (inBox || isAlready) {
                cEl.classList.add('ve-cell-selected');
              } else {
                cEl.classList.remove('ve-cell-selected');
              }
            });
          }
        }
      });

      const onPointerEnd = (e) => {
        if (e && e.pointerId) {
          try { gridEl.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        if (isDraggingMarquee && marqueeStart && lastMarqueePos) {
          const isSingleClick = (marqueeStart.x === lastMarqueePos.x && marqueeStart.z === lastMarqueePos.z && marqueeStart.y === lastMarqueePos.y);
          if (isSingleClick) {
            // 單點點擊：Toggle 切換選取（已選取則取消，未選取則加入）
            VoxelDeltaStore.selectVoxel(charKey, marqueeStart.x, marqueeStart.y, marqueeStart.z, true);
          } else {
            // 範圍拖曳：矩形多選框選
            VoxelDeltaStore.selectRegion(charKey, marqueeStart.x, marqueeStart.y, marqueeStart.z, lastMarqueePos.x, lastMarqueePos.y, lastMarqueePos.z, true);
          }
          if (gridEl._cellMap) {
            const curY = getCurrentLayer(charKey) - 1;
            gridEl._cellMap.forEach((cEl) => {
              const cx = Number(cEl.dataset.x);
              const cz = Number(cEl.dataset.z);
              const isSel = (VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(`${cx},${curY},${cz}`));
              cEl.classList.toggle('ve-cell-selected', !!isSel);
            });
          }
          if (typeof refreshSliceCallback === 'function') refreshSliceCallback();
        }
        isDraggingMarquee = false;
        marqueeStart = null;
        lastMarqueePos = null;
      };

      gridEl.addEventListener('pointerup', onPointerEnd);
      gridEl.addEventListener('pointercancel', onPointerEnd);
      window.addEventListener('pointerup', onPointerEnd);
      window.addEventListener('pointercancel', onPointerEnd);

      const onKeyCancel = (e) => {
        if (e.key === 'Escape') {
          isDraggingMarquee = false;
          marqueeStart = null;
          lastMarqueePos = null;
          if (gridEl._cellMap) {
            gridEl._cellMap.forEach((cEl) => {
              const cx = Number(cEl.dataset.x);
              const cz = Number(cEl.dataset.z);
              const curY = getCurrentLayer(charKey) - 1;
              const isSelected = VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(`${cx},${curY},${cz}`);
              cEl.classList.toggle('ve-cell-selected', !!isSelected);
            });
          }
        }
      };
      window.addEventListener('keydown', onKeyCancel);

      gridEl.addEventListener('pointerleave', () => {
        clearMirrorGhost();
        if (typeof VoxelDeltaStore !== 'undefined') {
          VoxelDeltaStore.setHoverVoxel(charKey, null);
        }
      });
    }

    // 第一時間以 VoxelDeltaStore 內建之最新 Overrides 同步 3D 模型與切片
    const initialOverrides = VoxelDeltaStore.getOverrides ? VoxelDeltaStore.getOverrides(charKey) : null;
    if (initialOverrides && Object.keys(initialOverrides).length > 0) {
      VoxelDeltaStore.syncThreeMeshFromOverrides(charKey, threeState, baseData);
      if (typeof refreshSliceCallback === 'function') {
        refreshSliceCallback();
      }
    }

    if (window.PokopiaFirebase && window.PokopiaFirebase.loadVoxelOverrides) {
      const saved = window.PokopiaFirebase.loadVoxelOverrides(charKey);
      if (saved && Object.keys(saved).length > 0) {
        VoxelDeltaStore.loadOverrides(charKey, saved);
        VoxelDeltaStore.syncThreeMeshFromOverrides(charKey, threeState, baseData);
        if (typeof refreshSliceCallback === 'function') {
          refreshSliceCallback();
        }
      }
    }

    // 掛載 Bloxelizer 3D 垂直控制器與懸停智慧尺寸標註
    setupBloxelizerStudioControls(charKey, threeState, baseData, canvasEl);
  }

  // ═══════════════════════════════════════════════════════════════════
  // 巴斯光年 原生 3D Three.js 展台引擎
  // ═══════════════════════════════════════════════════════════════════
  function initBuzzThreeEngine() {
    if (typeof THREE === 'undefined' || typeof BUZZ_VOXEL_DATA === 'undefined') return;
    if (!DOM.buzz3dCanvas) return;

    const wrap = DOM.buzz3dCanvas.parentElement;
    if (!wrap) return;
    const width = wrap.clientWidth || 800;
    const height = wrap.clientHeight || 480;

    const t = buzzState.three;
    if (t.isInit) {
      t.renderer.setSize(width, height);
      t.camera.aspect = width / height;
      t.camera.updateProjectionMatrix();
      setupBloxelizerStudioControls('buzz', t, BUZZ_VOXEL_DATA, DOM.buzz3dCanvas);
      if (typeof t._updateDimensions === 'function') t._updateDimensions();
      requestThreeRender('buzz');
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(0, 10, 56);

    const renderer = new THREE.WebGLRenderer({
      canvas: DOM.buzz3dCanvas,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.60);
    dirLight1.position.set(45, 80, 45);
    scene.add(dirLight1);
    const dirLight2 = new THREE.DirectionalLight(0xcbd5e1, 0.35);
    dirLight2.position.set(-45, 30, -45);
    scene.add(dirLight2);

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.panSpeed = 2.2;
      controls.target.set(0, 0, 0);
      controls.maxDistance = 250;
      controls.minDistance = 0.3;
    }

    const data = BUZZ_VOXEL_DATA;
    const totalCount = data.totalBlocks;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineTexture = createVoxelOutlineTexture();
    const material = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      roughness: 0.88,
      metalness: 0.0
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalCount);
    const ghostMaterial = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      transparent: true,
      opacity: 0.60,
      roughness: 0.88,
      metalness: 0.0,
      depthWrite: false
    });
    const ghostInstancedMesh = new THREE.InstancedMesh(geometry, ghostMaterial, totalCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let gi = 0; gi < totalCount; gi++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      ghostInstancedMesh.setMatrixAt(gi, dummy.matrix);
    }
    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostInstancedMesh);

    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    createStudioGridAndCenterMark(scene, data.dimensions, cx, cy, cz);

    const blockDataList = [];
    let idx = 0;

    data.layers.forEach((layer) => {
      const y = layer.layerIndex - 1;
      layer.blocks.forEach(([x, z, bid]) => {
        dummy.position.set(x - cx, y - cy, z - cz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();

        instancedMesh.setMatrixAt(idx, dummy.matrix);
        const pItem = data.palette[bid] || { color: '#f1f5f9' };
        color.set(pItem.color);
        instancedMesh.setColorAt(idx, color);
        ghostInstancedMesh.setColorAt(idx, color);

        blockDataList.push({
          index: idx,
          layerIndex: layer.layerIndex,
          defaultMatrix: dummy.matrix.clone(),
          posX: x - cx,
          posY: y - cy,
          posZ: z - cz,
          bid: bid
        });
        idx++;
      });
    });

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
    scene.add(instancedMesh);

    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    if (ghostInstancedMesh.instanceColor) ghostInstancedMesh.instanceColor.needsUpdate = true;

    t.isInit = true;
    t.scene = scene;
    t.camera = camera;
    t.renderer = renderer;
    t.controls = controls;
    t.instancedMesh = instancedMesh;
    t.ghostInstancedMesh = ghostInstancedMesh;
    t.blockDataList = blockDataList;

    if (controls) {
      controls.addEventListener('change', () => requestThreeRender('buzz'));
    }
    startThreeRendering('buzz');

    setupVoxelEditorIntegration('buzz', t, BUZZ_VOXEL_DATA, DOM.buzz3dCanvas, () => renderBuzzLayer(buzzState.curLayer));
    setupBloxelizerStudioControls('buzz', t, BUZZ_VOXEL_DATA, DOM.buzz3dCanvas);
    if (typeof t._updateDimensions === 'function') t._updateDimensions();

    window.addEventListener('resize', () => {
      if (!t.isInit || !DOM.buzz3dCanvas) return;
      const curWrap = DOM.buzz3dCanvas.parentElement;
      if (!curWrap) return;
      const nw = curWrap.clientWidth || 500;
      const nh = curWrap.clientHeight || 480;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestThreeRender('buzz');
    });
  }

  function updateBuzz3DSliceFilter() {
    const t = buzzState.three;
    if (!t || !t.isInit || !t.instancedMesh || !t.blockDataList || !t.blockDataList.length) return;

    const isSlice = (buzzState.curMode === 'slice');
    const curLayer = buzzState.curLayer;
    const isSingle = (t.layerFilterMode === 'single');
    const dummy = new THREE.Object3D();
    const cx = BUZZ_VOXEL_DATA.dimensions.width / 2;
    const cy = BUZZ_VOXEL_DATA.dimensions.height / 2;
    const cz = BUZZ_VOXEL_DATA.dimensions.length / 2;

    const minL = (t.minLayer !== undefined) ? t.minLayer : (isSingle ? curLayer : 1);
    const maxL = (t.maxLayer !== undefined) ? t.maxLayer : curLayer;
    const isGhost = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.ghostLayer);
    const hasGhostMesh = !!t.ghostInstancedMesh;
    const color = (typeof THREE !== 'undefined') ? new THREE.Color() : null;

    for (let i = 0; i < t.blockDataList.length; i++) {
      const item = t.blockDataList[i];
      const vx = Math.round(item.posX + cx);
      const vy = Math.round(item.posY + cy);
      const vz = Math.round(item.posZ + cz);
      const isDeleted = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getEffectiveBid('buzz', vx, vy, vz) === -1);

      const inRange = (item.layerIndex >= minL && item.layerIndex <= maxL);
      const isVisible = !isDeleted && (!isSlice || ((isSingle ? item.layerIndex === curLayer : item.layerIndex <= curLayer) && inRange));

      if (isVisible) {
        dummy.position.set(item.posX, item.posY, item.posZ);
        if (isGhost && hasGhostMesh && item.layerIndex === maxL) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);

          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid('buzz', vx, vy, vz) : item.bid;
          const finalBid = (effBid !== -1 && effBid !== undefined) ? effBid : item.bid;
          const pItem = (BUZZ_VOXEL_DATA.palette && BUZZ_VOXEL_DATA.palette[finalBid]) ? BUZZ_VOXEL_DATA.palette[finalBid] : (BUZZ_VOXEL_DATA.palette[item.bid] || { color: '#f1f5f9' });
          if (color) {
            color.set(pItem.color);
            t.ghostInstancedMesh.setColorAt(item.index, color);
          }
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
          if (hasGhostMesh) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          }
        }
      } else {
        dummy.position.set(item.posX, item.posY, item.posZ);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
        if (hasGhostMesh) {
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
        }
      }
    }
    t.instancedMesh.instanceMatrix.needsUpdate = true;
    if (hasGhostMesh) {
      t.ghostInstancedMesh.instanceMatrix.needsUpdate = true;
      if (t.ghostInstancedMesh.instanceColor) t.ghostInstancedMesh.instanceColor.needsUpdate = true;
    }

    if (t.dynamicAddedGroup && t.dynamicAddedGroup.children) {
      t.dynamicAddedGroup.children.forEach(cube => {
        if (!cube.userData || !cube.userData.isDynamic) return;
        const cubeLayer = cube.userData.voxelY + 1;
        const inRange = (cubeLayer >= minL && cubeLayer <= maxL);
        const hide = isSlice && !(inRange && (isSingle ? cubeLayer === curLayer : cubeLayer <= curLayer));
        cube.scale.set(hide ? 0 : 1, hide ? 0 : 1, hide ? 0 : 1);
        cube.visible = !hide;
        if (cube.material) {
          if (isGhost && cubeLayer === maxL && !hide) {
            cube.material.transparent = true;
            cube.material.opacity = 0.60;
            cube.material.depthWrite = false;
          } else {
            cube.material.transparent = false;
            cube.material.opacity = 1.0;
            cube.material.depthWrite = true;
          }
        }
      });
    }

    requestThreeRender('buzz');
  }

  function initBulbaThreeEngine() {
    if (typeof THREE === 'undefined' || typeof BULBASAUR_VOXEL_DATA === 'undefined') return;
    if (!DOM.bulba3dCanvas) return;

    const wrap = DOM.bulba3dCanvas.parentElement;
    if (!wrap) return;
    const width = wrap.clientWidth || 800;
    const height = wrap.clientHeight || 480;

    const t = bulbaState.three;
    if (t.isInit) {
      t.renderer.setSize(width, height);
      t.camera.aspect = width / height;
      t.camera.updateProjectionMatrix();
      setupBloxelizerStudioControls('bulbasaur', t, BULBASAUR_VOXEL_DATA, DOM.bulba3dCanvas);
      if (typeof t._updateDimensions === 'function') t._updateDimensions();
      requestThreeRender('bulbasaur');
      return;
    }

    // 1. Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);

    // 2. Camera (480px 黃金比例舒展視野)
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(56, 42, 68);

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: DOM.bulba3dCanvas,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    // 4. Lights (Bloxelizer 乾淨自然立體光影，柔和護眼降眩光)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);
    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.60);
    dirLight1.position.set(50, 85, 50);
    scene.add(dirLight1);
    const dirLight2 = new THREE.DirectionalLight(0xcbd5e1, 0.35);
    dirLight2.position.set(-50, 30, -50);
    scene.add(dirLight2);

    // 5. Controls
    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.panSpeed = 2.2;
      controls.target.set(0, 0, 0);
      controls.maxDistance = 250;
      controls.minDistance = 0.3;
    }


    // 6. Build InstancedMesh (緊密貼合 1.0，自然啞光陶土質感，細微深黑描邊雕刻方塊輪廓)
    const data = BULBASAUR_VOXEL_DATA;
    const totalCount = data.totalBlocks;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineTexture = createVoxelOutlineTexture();
    const material = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      roughness: 0.88,
      metalness: 0.0
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalCount);
    const ghostMaterial = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      transparent: true,
      opacity: 0.60,
      roughness: 0.88,
      metalness: 0.0,
      depthWrite: false
    });
    const ghostInstancedMesh = new THREE.InstancedMesh(geometry, ghostMaterial, totalCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let gi = 0; gi < totalCount; gi++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      ghostInstancedMesh.setMatrixAt(gi, dummy.matrix);
    }
    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostInstancedMesh);

    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    createStudioGridAndCenterMark(scene, data.dimensions, cx, cy, cz);

    const blockDataList = [];
    let idx = 0;

    data.layers.forEach((layer) => {
      const y = layer.layerIndex - 1;
      layer.blocks.forEach(([x, z, bid]) => {
        dummy.position.set(x - cx, y - cy, z - cz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();

        instancedMesh.setMatrixAt(idx, dummy.matrix);
        const pItem = data.palette[bid] || { color: '#64a395' };
        color.set(pItem.color);
        instancedMesh.setColorAt(idx, color);
        ghostInstancedMesh.setColorAt(idx, color);

        blockDataList.push({
          index: idx,
          layerIndex: layer.layerIndex,
          defaultMatrix: dummy.matrix.clone(),
          posX: x - cx,
          posY: y - cy,
          posZ: z - cz,
          bid: bid
        });
        idx++;
      });
    });

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
    scene.add(instancedMesh);

    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    if (ghostInstancedMesh.instanceColor) ghostInstancedMesh.instanceColor.needsUpdate = true;

    t.isInit = true;
    t.scene = scene;
    t.camera = camera;
    t.renderer = renderer;
    t.controls = controls;
    t.instancedMesh = instancedMesh;
    t.ghostInstancedMesh = ghostInstancedMesh;
    t.blockDataList = blockDataList;

    if (controls) {
      controls.addEventListener('change', () => requestThreeRender('bulbasaur'));
    }
    startThreeRendering('bulbasaur');

    setupVoxelEditorIntegration('bulbasaur', t, BULBASAUR_VOXEL_DATA, DOM.bulba3dCanvas, () => renderBulbaLayer(bulbaState.curLayer));
    setupBloxelizerStudioControls('bulbasaur', t, BULBASAUR_VOXEL_DATA, DOM.bulba3dCanvas);
    if (typeof t._updateDimensions === 'function') t._updateDimensions();

    // RWD Resize
    window.addEventListener('resize', () => {
      if (!t.isInit || !DOM.bulba3dCanvas) return;
      const curWrap = DOM.bulba3dCanvas.parentElement;
      if (!curWrap) return;
      const nw = curWrap.clientWidth || 500;
      const nh = curWrap.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestThreeRender('bulbasaur');
    });
  }

  function updateBulba3DSliceFilter() {
    const t = bulbaState.three;
    if (!t || !t.isInit || !t.instancedMesh || !t.blockDataList || !t.blockDataList.length) return;

    const isSlice = (bulbaState.curMode === 'slice');
    const curLayer = bulbaState.curLayer;
    const isSingle = (t.layerFilterMode === 'single');
    const dummy = new THREE.Object3D();
    const cx = BULBASAUR_VOXEL_DATA.dimensions.width / 2;
    const cy = BULBASAUR_VOXEL_DATA.dimensions.height / 2;
    const cz = BULBASAUR_VOXEL_DATA.dimensions.length / 2;

    const minL = (t.minLayer !== undefined) ? t.minLayer : (isSingle ? curLayer : 1);
    const maxL = (t.maxLayer !== undefined) ? t.maxLayer : curLayer;
    const isGhost = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.ghostLayer);
    const hasGhostMesh = !!t.ghostInstancedMesh;
    const color = (typeof THREE !== 'undefined') ? new THREE.Color() : null;

    for (let i = 0; i < t.blockDataList.length; i++) {
      const item = t.blockDataList[i];
      const vx = Math.round(item.posX + cx);
      const vy = Math.round(item.posY + cy);
      const vz = Math.round(item.posZ + cz);
      const isDeleted = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getEffectiveBid('bulbasaur', vx, vy, vz) === -1);

      const inRange = (item.layerIndex >= minL && item.layerIndex <= maxL);
      const isVisible = !isDeleted && (!isSlice || ((isSingle ? item.layerIndex === curLayer : item.layerIndex <= curLayer) && inRange));

      if (isVisible) {
        dummy.position.set(item.posX, item.posY, item.posZ);
        if (isGhost && hasGhostMesh && item.layerIndex === maxL) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);

          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid('bulbasaur', vx, vy, vz) : item.bid;
          const finalBid = (effBid !== -1 && effBid !== undefined) ? effBid : item.bid;
          const pItem = (BULBASAUR_VOXEL_DATA.palette && BULBASAUR_VOXEL_DATA.palette[finalBid]) ? BULBASAUR_VOXEL_DATA.palette[finalBid] : (BULBASAUR_VOXEL_DATA.palette[item.bid] || { color: '#64a395' });
          if (color) {
            color.set(pItem.color);
            t.ghostInstancedMesh.setColorAt(item.index, color);
          }
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
          if (hasGhostMesh) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          }
        }
      } else {
        dummy.position.set(item.posX, item.posY, item.posZ);
        dummy.scale.set(0, 0, 0); // 縮至 0 隱藏
        dummy.updateMatrix();
        t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
        if (hasGhostMesh) {
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
        }
      }
    }
    t.instancedMesh.instanceMatrix.needsUpdate = true;
    if (hasGhostMesh) {
      t.ghostInstancedMesh.instanceMatrix.needsUpdate = true;
      if (t.ghostInstancedMesh.instanceColor) t.ghostInstancedMesh.instanceColor.needsUpdate = true;
    }

    if (t.dynamicAddedGroup && t.dynamicAddedGroup.children) {
      t.dynamicAddedGroup.children.forEach(cube => {
        if (!cube.userData || !cube.userData.isDynamic) return;
        const cubeLayer = cube.userData.voxelY + 1;
        const inRange = (cubeLayer >= minL && cubeLayer <= maxL);
        const hide = isSlice && !(inRange && (isSingle ? cubeLayer === curLayer : cubeLayer <= curLayer));
        cube.scale.set(hide ? 0 : 1, hide ? 0 : 1, hide ? 0 : 1);
        cube.visible = !hide;
        if (cube.material) {
          if (isGhost && cubeLayer === maxL && !hide) {
            cube.material.transparent = true;
            cube.material.opacity = 0.60;
            cube.material.depthWrite = false;
          } else {
            cube.material.transparent = false;
            cube.material.opacity = 1.0;
            cube.material.depthWrite = true;
          }
        }
      });
    }

    requestThreeRender('bulbasaur');
  }

  // ═══════════════════════════════════════════════════════════════════
  // 🍃 妙蛙種子 (Bulbasaur #001) 28 層精巧版建造切片指南與 3D 引擎實作
  // ═══════════════════════════════════════════════════════════════════
  function switchBulba283DMode(mode) {
    bulba28State.curMode = mode;
    save3DState('bulba28', null, mode);
    if (bulba28State.three && mode === 'full') {
      bulba28State.three.isVlcActive = false;
    }
    if (DOM.btnBulba28ModeFull) {
      DOM.btnBulba28ModeFull.classList.toggle('active', mode === 'full');
    }
    if (DOM.btnBulba28ModeSlice) {
      DOM.btnBulba28ModeSlice.classList.toggle('active', mode === 'slice');
    }

    if (DOM.bulba28_3dCanvasWrap) DOM.bulba28_3dCanvasWrap.style.display = 'block';
    if (DOM.bulba28SliceCard) DOM.bulba28SliceCard.style.display = 'block';
    updateBulba283DSliceFilter();
    requestThreeRender('bulba28');
  }

  let _bulba28LayerRaf = null;
  function setBulba28Layer(layerIndex, immediate = false) {
    if (typeof BULBASAUR_28_VOXEL_DATA === 'undefined') return;
    const maxLayer = BULBASAUR_28_VOXEL_DATA.layers.length;
    const target = Math.max(1, Math.min(maxLayer, layerIndex));
    bulba28State.curLayer = target;
    save3DState('bulba28', target);
    if (DOM.bulba28LayerSlider) DOM.bulba28LayerSlider.value = target;
    if (DOM.bulba28LayerBadge) {
      DOM.bulba28LayerBadge.textContent = `第 ${target} / ${maxLayer} 層`;
    }
    if (bulba28State.three && typeof bulba28State.three._syncVLC === 'function') {
      bulba28State.three._syncVLC(target);
    }
    const doRender = () => {
      renderBulba28Layer(target);
      updateBulba283DSliceFilter();
      requestThreeRender('bulba28');
    };
    if (immediate) {
      if (_bulba28LayerRaf) { cancelAnimationFrame(_bulba28LayerRaf); _bulba28LayerRaf = null; }
      doRender();
    } else {
      if (_bulba28LayerRaf) cancelAnimationFrame(_bulba28LayerRaf);
      _bulba28LayerRaf = requestAnimationFrame(() => {
        _bulba28LayerRaf = null;
        doRender();
      });
    }
  }

  function renderBulba28Layer(layerIndex) {
    if (typeof BULBASAUR_28_VOXEL_DATA === 'undefined') return;
    const data = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveVoxelData('bulbasaur28') : BULBASAUR_28_VOXEL_DATA;
    const layer = data.layers[layerIndex - 1];
    if (!layer) return;
    const curLayer = layerIndex;

    if (DOM.bulba28LayerBadge) {
      DOM.bulba28LayerBadge.textContent = `第 ${layerIndex} / ${data.layers.length} 層`;
    }
    const blockCount = layer.blocks.length;
    if (DOM.bulba28LayerBlockCount) {
      DOM.bulba28LayerBlockCount.textContent = `本層 ${blockCount.toLocaleString()} 顆`;
    }

    if (DOM.bulba28VoxelGrid) {
      DOM.bulba28VoxelGrid.innerHTML = '';
      if (blockCount === 0) {
        DOM.bulba28VoxelGrid.innerHTML = '<div class="bulba-empty-hint" style="color:#94a3b8;font-size:0.875rem;padding:2rem;">本層無方塊（可跳至下一層）</div>';
        if (DOM.bulba28DimTop) DOM.bulba28DimTop.style.display = 'none';
        if (DOM.bulba28DimRight) DOM.bulba28DimRight.style.display = 'none';
      } else {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        const blockMap = new Map();
        const xOccupied = new Set();
        const zOccupied = new Set();

        layer.blocks.forEach(([x, z, bid]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          blockMap.set(`${x},${z}`, bid);
          xOccupied.add(x);
          zOccupied.add(z);
        });

        // 幾何對稱展開：確保任何方塊的對稱側點位皆有底格，對稱提示 100% 顯現
        if (typeof VoxelDeltaStore !== 'undefined') {
          const symBounds = VoxelDeltaStore.getCharBounds('bulbasaur28');
          if (symBounds) {
            const symMinX = symBounds.sum - maxX;
            const symMaxX = symBounds.sum - minX;
            minX = Math.min(minX, symMinX);
            maxX = Math.max(maxX, symMaxX);
          }
        }

        const spanX = maxX - minX + 1;
        const spanZ = maxZ - minZ + 1;

        // 計算 X 軸與 Z 軸的實體與間隔段落 (如左腳、中空、右腳)
        const xSegments = getVoxelAxisSegments(minX, maxX, xOccupied);
        const zSegments = getVoxelAxisSegments(minZ, maxZ, zOccupied);

        // 依容器動態計算最適正方形方塊像素 (cellSize)
        const parent = DOM.bulba28VoxelGrid.closest('.bulba-grid-container') || DOM.bulba28VoxelGrid.parentElement;
        const containerWidth = parent ? (parent.clientWidth || 800) : 800;
        const containerHeight = parent ? (parent.clientHeight || 500) : 500;
        const isMobile = window.innerWidth <= 768;

        let cellSize;
        if (isMobile) {
          const rightDimReserved = 28;
          const netWidth = containerWidth - 36 - rightDimReserved - (spanX - 1);
          cellSize = Math.max(3, Math.floor(netWidth / spanX));
          cellSize = Math.min(18, cellSize);
        } else {
          // 桌面版：寬高雙向約束，自適應最大化充滿可視畫面 (絕不黑死塌陷)
          const cellByHeight = Math.floor((Math.max(460, containerHeight - 60) - 24 - (spanZ - 1)) / spanZ);
          const cellByWidth = Math.floor((containerWidth - 60 - 28 - (spanX - 1)) / spanX);
          cellSize = Math.min(cellByHeight, cellByWidth);
          cellSize = Math.max(8, Math.min(26, cellSize));
        }

        DOM.bulba28VoxelGrid.style.gap = '1px';
        DOM.bulba28VoxelGrid.style.gridTemplateColumns = `repeat(${spanX}, ${cellSize}px)`;

        // 動態將頂部標註線寬度與側邊長度標註高度對齊網格本體邊緣並注入分段純數字
        const gridTotalWidth = spanX * cellSize + (spanX - 1) + 16;
        const gridTotalHeight = spanZ * cellSize + (spanZ - 1) + 16;
        renderDimTopSegments(DOM.bulba28DimTop, xSegments, cellSize, gridTotalWidth);
        renderDimRightSegments(DOM.bulba28DimRight, zSegments, cellSize, gridTotalHeight);

        const cellMap = new Map();
        DOM.bulba28VoxelGrid._cellMap = cellMap;
        const frag = document.createDocumentFragment();

        // 渲染 2D 方塊點陣 (每個格子具有固定的正方形長寬，絕不發生中段塌陷撕裂黑縫)
        for (let rz = minZ; rz <= maxZ; rz++) {
          for (let rx = minX; rx <= maxX; rx++) {
            const key = `${rx},${rz}`;
            const bid = blockMap.get(key);
            const cell = document.createElement('div');
            cellMap.set(key, cell);
            cell.className = 'bulba-cell';
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
            cell.dataset.x = rx;
            cell.dataset.z = rz;
            cell.dataset.y = curLayer - 1;

            const coordKey = `${rx},${curLayer - 1},${rz}`;
            if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(coordKey)) {
              cell.classList.add('ve-cell-selected');
            }

            if (bid !== undefined) {
              const palItem = data.palette[bid] || { name: '方塊', color: '#52a38c' };
              cell.style.backgroundColor = palItem.color;
              cell.style.border = '1px solid rgba(255, 255, 255, 0.85)';
              cell.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.35)';
              cell.dataset.name = palItem.name;
              cell.dataset.color = palItem.color;
              cell.dataset.bid = bid;
              cell.dataset.coord = `X: ${rx}, Z: ${rz}`;
            } else {
              // 柔和清新草系工程藍圖底格線
              cell.style.backgroundColor = 'rgba(52, 211, 153, 0.04)';
              cell.style.border = '1px solid rgba(52, 211, 153, 0.1)';
            }
            frag.appendChild(cell);
          }
        }
        DOM.bulba28VoxelGrid.appendChild(frag);
        setupGridEventDelegation(DOM.bulba28VoxelGrid, 'bulbasaur28', DOM.bulba28HoverTooltip, DOM.bulba28TooltipColor, DOM.bulba28TooltipText);
        appendSymmetryAxisLine(DOM.bulba28VoxelGrid, 'bulbasaur28', minX, maxX, cellSize);

        const workspace = DOM.bulba28VoxelGrid.closest('.bulba-grid-workspace');
        if (workspace && parent && bulba28State.zoom.panX === 0 && bulba28State.zoom.panY === 0) {
          fitWorkspaceToContainer(workspace, parent, bulba28State.zoom);
        } else if (workspace) {
          applyWorkspaceZoomPan(workspace, bulba28State.zoom);
        }
      }
    }

    // 材料清單 (BOM) 高對比醒目卡片
    if (DOM.bulba28MatList && DOM.bulba28MatTypesCount) {
      DOM.bulba28MatList.innerHTML = '';
      const matKeys = Object.keys(layer.materials);
      DOM.bulba28MatTypesCount.textContent = `${matKeys.length} 種建材`;

      matKeys.sort((a, b) => (layer.materials[b] || 0) - (layer.materials[a] || 0));

      matKeys.forEach((bid) => {
        const count = layer.materials[bid] || 0;
        const palItem = data.palette[bid] || { name: '方塊', color: '#52a38c' };
        const item = document.createElement('div');
        item.className = 'bulba-mat-item';
        item.style.cursor = 'pointer';
        item.innerHTML = `
          <input type="checkbox" class="mat-checkbox" style="margin-right: 0.5rem; cursor: pointer;">
          <span class="bulba-mat-chip" style="background-color: ${palItem.color};"></span>
          <span class="bulba-mat-name" title="${palItem.name}">${palItem.name}</span>
          <span class="bulba-mat-count">×${count.toLocaleString()}</span>
        `;
        const checkbox = item.querySelector('.mat-checkbox');
        const toggleCheck = (e) => {
          if (e.target !== checkbox) checkbox.checked = !checkbox.checked;
          const checked = checkbox.checked;
          item.classList.toggle('is-checked', checked);
          const nameEl = item.querySelector('.bulba-mat-name');
          const countEl = item.querySelector('.bulba-mat-count');
          if (nameEl) nameEl.style.textDecoration = checked ? 'line-through' : 'none';
          if (nameEl) nameEl.style.opacity = checked ? '0.6' : '1';
          if (countEl) countEl.style.opacity = checked ? '0.6' : '1';
          try {
            if (navigator.vibrate) navigator.vibrate(10);
          } catch (_) {}
        };
        item.addEventListener('click', toggleCheck);
        DOM.bulba28MatList.appendChild(item);
      });
    }
  }

  function initBulba28ThreeEngine() {
    if (typeof THREE === 'undefined' || typeof BULBASAUR_28_VOXEL_DATA === 'undefined') return;
    if (!DOM.bulba28_3dCanvas) return;

    const wrap = DOM.bulba28_3dCanvas.parentElement;
    if (!wrap) return;
    const width = wrap.clientWidth || 800;
    const height = wrap.clientHeight || 560;

    const t = bulba28State.three;
    if (t.isInit) {
      t.renderer.setSize(width, height);
      t.camera.aspect = width / height;
      t.camera.updateProjectionMatrix();
      setupBloxelizerStudioControls('bulbasaur28', t, BULBASAUR_28_VOXEL_DATA, DOM.bulba28_3dCanvas);
      if (typeof t._updateDimensions === 'function') t._updateDimensions();
      requestThreeRender('bulba28');
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 2000);
    camera.position.set(45, 38, 55);

    const renderer = new THREE.WebGLRenderer({
      canvas: DOM.bulba28_3dCanvas,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.60);
    dirLight1.position.set(60, 100, 60);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xcbd5e1, 0.35);
    dirLight2.position.set(-60, 40, -60);
    scene.add(dirLight2);

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.panSpeed = 2.2;
      controls.target.set(0, 0, 0);
      controls.maxDistance = 400;
      controls.minDistance = 0.3;
    }

    const data = BULBASAUR_28_VOXEL_DATA;
    const totalCount = data.totalBlocks;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineTexture = createVoxelOutlineTexture();
    const material = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      roughness: 0.88,
      metalness: 0.0
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalCount);
    const ghostMaterial = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      transparent: true,
      opacity: 0.60,
      roughness: 0.88,
      metalness: 0.0,
      depthWrite: false
    });
    const ghostInstancedMesh = new THREE.InstancedMesh(geometry, ghostMaterial, totalCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let gi = 0; gi < totalCount; gi++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      ghostInstancedMesh.setMatrixAt(gi, dummy.matrix);
    }
    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostInstancedMesh);

    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    createStudioGridAndCenterMark(scene, data.dimensions, cx, cy, cz);

    let idx = 0;
    const blockDataList = [];

    data.layers.forEach((layer) => {
      const y = layer.layerIndex - 1;
      layer.blocks.forEach((b) => {
        const [x, z, bid] = b;
        dummy.position.set(x - cx, y - cy, z - cz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(idx, dummy.matrix);

        const palItem = data.palette[bid] || { color: '#52a38c' };
        color.set(palItem.color);
        instancedMesh.setColorAt(idx, color);
        ghostInstancedMesh.setColorAt(idx, color);

        blockDataList.push({
          index: idx,
          layerIndex: layer.layerIndex,
          defaultMatrix: dummy.matrix.clone(),
          posX: x - cx,
          posY: y - cy,
          posZ: z - cz,
          bid: bid
        });
        idx++;
      });
    });

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
    scene.add(instancedMesh);

    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    if (ghostInstancedMesh.instanceColor) ghostInstancedMesh.instanceColor.needsUpdate = true;

    t.isInit = true;
    t.scene = scene;
    t.camera = camera;
    t.renderer = renderer;
    t.controls = controls;
    t.instancedMesh = instancedMesh;
    t.ghostInstancedMesh = ghostInstancedMesh;
    t.blockDataList = blockDataList;

    if (controls) {
      controls.addEventListener('change', () => requestThreeRender('bulba28'));
    }
    startThreeRendering('bulba28');

    setupVoxelEditorIntegration('bulbasaur28', t, BULBASAUR_28_VOXEL_DATA, DOM.bulba28_3dCanvas, () => renderBulba28Layer(bulba28State.curLayer));
    setupBloxelizerStudioControls('bulbasaur28', t, BULBASAUR_28_VOXEL_DATA, DOM.bulba28_3dCanvas);
    if (typeof t._updateDimensions === 'function') t._updateDimensions();

    window.addEventListener('resize', () => {
      if (!t.isInit || !DOM.bulba28_3dCanvas) return;
      const curWrap = DOM.bulba28_3dCanvas.parentElement;
      if (!curWrap) return;
      const nw = curWrap.clientWidth || 500;
      const nh = curWrap.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestThreeRender('bulba28');
    });
  }

  function updateBulba283DSliceFilter() {
    const t = bulba28State.three;
    if (!t || !t.isInit || !t.instancedMesh || !t.blockDataList || !t.blockDataList.length) return;

    const isSlice = (bulba28State.curMode === 'slice');
    const curLayer = bulba28State.curLayer;
    const isSingle = (t.layerFilterMode === 'single');
    const dummy = new THREE.Object3D();
    const cx = BULBASAUR_28_VOXEL_DATA.dimensions.width / 2;
    const cy = BULBASAUR_28_VOXEL_DATA.dimensions.height / 2;
    const cz = BULBASAUR_28_VOXEL_DATA.dimensions.length / 2;

    const minL = (t.minLayer !== undefined) ? t.minLayer : (isSingle ? curLayer : 1);
    const maxL = (t.maxLayer !== undefined) ? t.maxLayer : curLayer;
    const isGhost = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.ghostLayer);
    const hasGhostMesh = !!t.ghostInstancedMesh;
    const color = (typeof THREE !== 'undefined') ? new THREE.Color() : null;

    for (let i = 0; i < t.blockDataList.length; i++) {
      const item = t.blockDataList[i];
      const vx = Math.round(item.posX + cx);
      const vy = Math.round(item.posY + cy);
      const vz = Math.round(item.posZ + cz);
      const isDeleted = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getEffectiveBid('bulbasaur28', vx, vy, vz) === -1);

      const inRange = (item.layerIndex >= minL && item.layerIndex <= maxL);
      const show = !isDeleted && (!isSlice || (inRange && (isSingle ? item.layerIndex === curLayer : item.layerIndex <= curLayer)));

      if (show) {
        dummy.position.set(item.posX, item.posY, item.posZ);
        if (isGhost && hasGhostMesh && item.layerIndex === maxL) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);

          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid('bulbasaur28', vx, vy, vz) : item.bid;
          const finalBid = (effBid !== -1 && effBid !== undefined) ? effBid : item.bid;
          const pItem = (BULBASAUR_28_VOXEL_DATA.palette && BULBASAUR_28_VOXEL_DATA.palette[finalBid]) ? BULBASAUR_28_VOXEL_DATA.palette[finalBid] : (BULBASAUR_28_VOXEL_DATA.palette[item.bid] || { color: '#52a38c' });
          if (color) {
            color.set(pItem.color);
            t.ghostInstancedMesh.setColorAt(item.index, color);
          }
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
          if (hasGhostMesh) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          }
        }
      } else {
        dummy.position.set(item.posX, item.posY, item.posZ);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
        if (hasGhostMesh) {
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
        }
      }
    }
    t.instancedMesh.instanceMatrix.needsUpdate = true;
    if (hasGhostMesh) {
      t.ghostInstancedMesh.instanceMatrix.needsUpdate = true;
      if (t.ghostInstancedMesh.instanceColor) t.ghostInstancedMesh.instanceColor.needsUpdate = true;
    }

    if (t.dynamicAddedGroup && t.dynamicAddedGroup.children) {
      t.dynamicAddedGroup.children.forEach(cube => {
        if (!cube.userData || !cube.userData.isDynamic) return;
        const cubeLayer = cube.userData.voxelY + 1;
        const inRange = (cubeLayer >= minL && cubeLayer <= maxL);
        const hide = isSlice && !(inRange && (isSingle ? cubeLayer === curLayer : cubeLayer <= curLayer));
        cube.scale.set(hide ? 0 : 1, hide ? 0 : 1, hide ? 0 : 1);
        cube.visible = !hide;
        if (cube.material) {
          if (isGhost && cubeLayer === maxL && !hide) {
            cube.material.transparent = true;
            cube.material.opacity = 0.60;
            cube.material.depthWrite = false;
          } else {
            cube.material.transparent = false;
            cube.material.opacity = 1.0;
            cube.material.depthWrite = true;
          }
        }
      });
    }

    requestThreeRender('bulba28');
  }

  // ═══════════════════════════════════════════════════════════════════
  // 🍃 妙蛙種子 (Bulbasaur #001) 28 層超採樣版建造切片指南與 3D 引擎實作
  // ═══════════════════════════════════════════════════════════════════
  function switchBulba28V23DMode(mode) {
    bulba28V2State.curMode = mode;
    save3DState('bulba28_v2', null, mode);
    if (bulba28V2State.three && mode === 'full') {
      bulba28V2State.three.isVlcActive = false;
    }
    if (DOM.btnBulba28V2ModeFull) {
      DOM.btnBulba28V2ModeFull.classList.toggle('active', mode === 'full');
    }
    if (DOM.btnBulba28V2ModeSlice) {
      DOM.btnBulba28V2ModeSlice.classList.toggle('active', mode === 'slice');
    }

    if (DOM.bulba28V2_3dCanvasWrap) DOM.bulba28V2_3dCanvasWrap.style.display = 'block';
    if (DOM.bulba28V2SliceCard) DOM.bulba28V2SliceCard.style.display = 'block';
    updateBulba28V23DSliceFilter();
    requestThreeRender('bulba28_v2');
  }

  let _bulba28V2LayerRaf = null;
  function setBulba28V2Layer(layerIndex, immediate = false) {
    if (typeof BULBASAUR_28_V2_VOXEL_DATA === 'undefined') return;
    const maxLayer = BULBASAUR_28_V2_VOXEL_DATA.layers.length;
    const target = Math.max(1, Math.min(maxLayer, layerIndex));
    bulba28V2State.curLayer = target;
    save3DState('bulba28_v2', target);
    if (DOM.bulba28V2LayerSlider) DOM.bulba28V2LayerSlider.value = target;
    if (DOM.bulba28V2LayerBadge) {
      DOM.bulba28V2LayerBadge.textContent = `第 ${target} / ${maxLayer} 層`;
    }
    if (bulba28V2State.three && typeof bulba28V2State.three._syncVLC === 'function') {
      bulba28V2State.three._syncVLC(target);
    }
    const doRender = () => {
      renderBulba28V2Layer(target);
      updateBulba28V23DSliceFilter();
      requestThreeRender('bulba28_v2');
    };
    if (immediate) {
      if (_bulba28V2LayerRaf) { cancelAnimationFrame(_bulba28V2LayerRaf); _bulba28V2LayerRaf = null; }
      doRender();
    } else {
      if (_bulba28V2LayerRaf) cancelAnimationFrame(_bulba28V2LayerRaf);
      _bulba28V2LayerRaf = requestAnimationFrame(() => {
        _bulba28V2LayerRaf = null;
        doRender();
      });
    }
  }

  function renderBulba28V2Layer(layerIndex) {
    if (typeof BULBASAUR_28_V2_VOXEL_DATA === 'undefined') return;
    const data = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveVoxelData('bulbasaur28_v2') : BULBASAUR_28_V2_VOXEL_DATA;
    const layer = data.layers[layerIndex - 1];
    if (!layer) return;
    const curLayer = layerIndex;

    if (DOM.bulba28V2LayerBadge) {
      DOM.bulba28V2LayerBadge.textContent = `第 ${layerIndex} / ${data.layers.length} 層`;
    }
    const blockCount = layer.blocks.length;
    if (DOM.bulba28V2LayerBlockCount) {
      DOM.bulba28V2LayerBlockCount.textContent = `本層 ${blockCount.toLocaleString()} 顆`;
    }

    if (DOM.bulba28V2VoxelGrid) {
      DOM.bulba28V2VoxelGrid.innerHTML = '';
      if (blockCount === 0) {
        DOM.bulba28V2VoxelGrid.innerHTML = '<div class="bulba-empty-hint" style="color:#94a3b8;font-size:0.875rem;padding:2rem;">本層無方塊（可跳至下一層）</div>';
        if (DOM.bulba28V2DimTop) DOM.bulba28V2DimTop.style.display = 'none';
        if (DOM.bulba28V2DimRight) DOM.bulba28V2DimRight.style.display = 'none';
      } else {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        const blockMap = new Map();
        const xOccupied = new Set();
        const zOccupied = new Set();

        layer.blocks.forEach(([x, z, bid]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          blockMap.set(`${x},${z}`, bid);
          xOccupied.add(x);
          zOccupied.add(z);
        });

        // 幾何對稱展開：確保任何方塊的對稱側點位皆有底格，對稱提示 100% 顯現
        if (typeof VoxelDeltaStore !== 'undefined') {
          const symBounds = VoxelDeltaStore.getCharBounds('bulbasaur28_v2');
          if (symBounds) {
            const symMinX = symBounds.sum - maxX;
            const symMaxX = symBounds.sum - minX;
            minX = Math.min(minX, symMinX);
            maxX = Math.max(maxX, symMaxX);
          }
        }

        const spanX = maxX - minX + 1;
        const spanZ = maxZ - minZ + 1;

        // 計算 X 軸與 Z 軸的實體與間隔段落 (如左腳、中空、右腳)
        const xSegments = getVoxelAxisSegments(minX, maxX, xOccupied);
        const zSegments = getVoxelAxisSegments(minZ, maxZ, zOccupied);

        // 依容器動態計算最適正方形方塊像素 (cellSize)
        const parent = DOM.bulba28V2VoxelGrid.closest('.bulba-grid-container') || DOM.bulba28V2VoxelGrid.parentElement;
        const containerWidth = parent ? (parent.clientWidth || 800) : 800;
        const containerHeight = parent ? (parent.clientHeight || 500) : 500;
        const isMobile = window.innerWidth <= 768;

        let cellSize;
        if (isMobile) {
          const rightDimReserved = 28;
          const netWidth = containerWidth - 36 - rightDimReserved - (spanX - 1);
          cellSize = Math.max(3, Math.floor(netWidth / spanX));
          cellSize = Math.min(18, cellSize);
        } else {
          // 桌面版：寬高雙向約束，自適應最大化充滿可視畫面 (絕不黑死塌陷)
          const cellByHeight = Math.floor((Math.max(460, containerHeight - 60) - 24 - (spanZ - 1)) / spanZ);
          const cellByWidth = Math.floor((containerWidth - 60 - 28 - (spanX - 1)) / spanX);
          cellSize = Math.min(cellByHeight, cellByWidth);
          cellSize = Math.max(8, Math.min(26, cellSize));
        }

        DOM.bulba28V2VoxelGrid.style.gap = '1px';
        DOM.bulba28V2VoxelGrid.style.gridTemplateColumns = `repeat(${spanX}, ${cellSize}px)`;

        // 動態將頂部標註線寬度與側邊長度標註高度對齊網格本體邊緣並注入分段純數字
        const gridTotalWidth = spanX * cellSize + (spanX - 1) + 16;
        const gridTotalHeight = spanZ * cellSize + (spanZ - 1) + 16;
        renderDimTopSegments(DOM.bulba28V2DimTop, xSegments, cellSize, gridTotalWidth);
        renderDimRightSegments(DOM.bulba28V2DimRight, zSegments, cellSize, gridTotalHeight);

        const cellMap = new Map();
        DOM.bulba28V2VoxelGrid._cellMap = cellMap;
        const frag = document.createDocumentFragment();

        // 渲染 2D 方塊點陣 (每個格子具有固定的正方形長寬，絕不發生中段塌陷撕裂黑縫)
        for (let rz = minZ; rz <= maxZ; rz++) {
          for (let rx = minX; rx <= maxX; rx++) {
            const key = `${rx},${rz}`;
            const bid = blockMap.get(key);
            const cell = document.createElement('div');
            cellMap.set(key, cell);
            cell.className = 'bulba-cell';
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
            cell.dataset.x = rx;
            cell.dataset.z = rz;
            cell.dataset.y = curLayer - 1;

            const coordKey = `${rx},${curLayer - 1},${rz}`;
            if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(coordKey)) {
              cell.classList.add('ve-cell-selected');
            }

            if (bid !== undefined) {
              const palItem = data.palette[bid] || { name: '方塊', color: '#52a38c' };
              cell.style.backgroundColor = palItem.color;
              cell.style.border = '1px solid rgba(255, 255, 255, 0.85)';
              cell.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.35)';
              cell.dataset.name = palItem.name;
              cell.dataset.color = palItem.color;
              cell.dataset.bid = bid;
              cell.dataset.coord = `X: ${rx}, Z: ${rz}`;
            } else {
              // 柔和清新草系工程藍圖底格線
              cell.style.backgroundColor = 'rgba(52, 211, 153, 0.04)';
              cell.style.border = '1px solid rgba(52, 211, 153, 0.1)';
            }
            frag.appendChild(cell);
          }
        }
        DOM.bulba28V2VoxelGrid.appendChild(frag);
        setupGridEventDelegation(DOM.bulba28V2VoxelGrid, 'bulbasaur28_v2', DOM.bulba28V2HoverTooltip, DOM.bulba28V2TooltipColor, DOM.bulba28V2TooltipText);
        appendSymmetryAxisLine(DOM.bulba28V2VoxelGrid, 'bulbasaur28_v2', minX, maxX, cellSize);

        const workspace = DOM.bulba28V2VoxelGrid.closest('.bulba-grid-workspace');
        if (workspace && parent && bulba28V2State.zoom.panX === 0 && bulba28V2State.zoom.panY === 0) {
          fitWorkspaceToContainer(workspace, parent, bulba28V2State.zoom);
        } else if (workspace) {
          applyWorkspaceZoomPan(workspace, bulba28V2State.zoom);
        }
      }
    }

    // 材料清單 (BOM) 高對比醒目卡片
    if (DOM.bulba28V2MatList && DOM.bulba28V2MatTypesCount) {
      DOM.bulba28V2MatList.innerHTML = '';
      let mats = layer.materials;
      if (!mats && Array.isArray(layer.blocks)) {
        mats = {};
        layer.blocks.forEach((b) => {
          const bid = b[2];
          mats[bid] = (mats[bid] || 0) + 1;
        });
      }
      mats = mats || {};
      const matKeys = Object.keys(mats);
      DOM.bulba28V2MatTypesCount.textContent = `${matKeys.length} 種建材`;

      matKeys.sort((a, b) => (mats[b] || 0) - (mats[a] || 0));

      matKeys.forEach((bid) => {
        const count = mats[bid] || 0;
        const palItem = data.palette[bid] || { name: '方塊', color: '#52a38c' };
        const item = document.createElement('div');
        item.className = 'bulba-mat-item';
        item.style.cursor = 'pointer';
        item.innerHTML = `
          <input type="checkbox" class="mat-checkbox" style="margin-right: 0.5rem; cursor: pointer;">
          <span class="bulba-mat-chip" style="background-color: ${palItem.color};"></span>
          <span class="bulba-mat-name" title="${palItem.name}">${palItem.name}</span>
          <span class="bulba-mat-count">×${count.toLocaleString()}</span>
        `;
        const checkbox = item.querySelector('.mat-checkbox');
        const toggleCheck = (e) => {
          if (e.target !== checkbox) checkbox.checked = !checkbox.checked;
          const checked = checkbox.checked;
          item.classList.toggle('is-checked', checked);
          const nameEl = item.querySelector('.bulba-mat-name');
          const countEl = item.querySelector('.bulba-mat-count');
          if (nameEl) nameEl.style.textDecoration = checked ? 'line-through' : 'none';
          if (nameEl) nameEl.style.opacity = checked ? '0.6' : '1';
          if (countEl) countEl.style.opacity = checked ? '0.6' : '1';
          try {
            if (navigator.vibrate) navigator.vibrate(10);
          } catch (_) {}
        };
        item.addEventListener('click', toggleCheck);
        DOM.bulba28V2MatList.appendChild(item);
      });
    }
  }

  function initBulba28V2ThreeEngine() {
    if (typeof THREE === 'undefined' || typeof BULBASAUR_28_V2_VOXEL_DATA === 'undefined') return;
    if (!DOM.bulba28V2_3dCanvas) return;

    const wrap = DOM.bulba28V2_3dCanvas.parentElement;
    if (!wrap) return;
    const width = wrap.clientWidth || 800;
    const height = wrap.clientHeight || 560;

    const t = bulba28V2State.three;
    if (t.isInit) {
      t.renderer.setSize(width, height);
      t.camera.aspect = width / height;
      t.camera.updateProjectionMatrix();
      setupBloxelizerStudioControls('bulbasaur28_v2', t, BULBASAUR_28_V2_VOXEL_DATA, DOM.bulba28V2_3dCanvas);
      if (typeof t._updateDimensions === 'function') t._updateDimensions();
      requestThreeRender('bulba28_v2');
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 2000);
    camera.position.set(45, 38, 55);

    const renderer = new THREE.WebGLRenderer({
      canvas: DOM.bulba28V2_3dCanvas,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.60);
    dirLight1.position.set(60, 100, 60);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xcbd5e1, 0.35);
    dirLight2.position.set(-60, 40, -60);
    scene.add(dirLight2);

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.panSpeed = 2.2;
      controls.target.set(0, 0, 0);
      controls.maxDistance = 400;
      controls.minDistance = 0.3;
    }

    const data = BULBASAUR_28_V2_VOXEL_DATA;
    const totalCount = data.totalBlocks;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineTexture = createVoxelOutlineTexture();
    const material = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      roughness: 0.88,
      metalness: 0.0
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalCount);
    const ghostMaterial = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      transparent: true,
      opacity: 0.60,
      roughness: 0.88,
      metalness: 0.0,
      depthWrite: false
    });
    const ghostInstancedMesh = new THREE.InstancedMesh(geometry, ghostMaterial, totalCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let gi = 0; gi < totalCount; gi++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      ghostInstancedMesh.setMatrixAt(gi, dummy.matrix);
    }
    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostInstancedMesh);

    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    createStudioGridAndCenterMark(scene, data.dimensions, cx, cy, cz);

    let idx = 0;
    const blockDataList = [];

    data.layers.forEach((layer) => {
      const y = layer.layerIndex - 1;
      layer.blocks.forEach((b) => {
        const [x, z, bid] = b;
        dummy.position.set(x - cx, y - cy, z - cz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(idx, dummy.matrix);

        const palItem = data.palette[bid] || { color: '#52a38c' };
        color.set(palItem.color);
        instancedMesh.setColorAt(idx, color);
        ghostInstancedMesh.setColorAt(idx, color);

        blockDataList.push({
          index: idx,
          layerIndex: layer.layerIndex,
          defaultMatrix: dummy.matrix.clone(),
          posX: x - cx,
          posY: y - cy,
          posZ: z - cz,
          bid: bid
        });
        idx++;
      });
    });

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
    scene.add(instancedMesh);

    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    if (ghostInstancedMesh.instanceColor) ghostInstancedMesh.instanceColor.needsUpdate = true;

    t.isInit = true;
    t.scene = scene;
    t.camera = camera;
    t.renderer = renderer;
    t.controls = controls;
    t.instancedMesh = instancedMesh;
    t.ghostInstancedMesh = ghostInstancedMesh;
    t.blockDataList = blockDataList;

    if (controls) {
      controls.addEventListener('change', () => requestThreeRender('bulba28_v2'));
    }
    startThreeRendering('bulba28_v2');

    setupVoxelEditorIntegration('bulbasaur28_v2', t, BULBASAUR_28_V2_VOXEL_DATA, DOM.bulba28V2_3dCanvas, () => renderBulba28V2Layer(bulba28V2State.curLayer));
    setupBloxelizerStudioControls('bulbasaur28_v2', t, BULBASAUR_28_V2_VOXEL_DATA, DOM.bulba28V2_3dCanvas);
    if (typeof t._updateDimensions === 'function') t._updateDimensions();

    window.addEventListener('resize', () => {
      if (!t.isInit || !DOM.bulba28V2_3dCanvas) return;
      const curWrap = DOM.bulba28V2_3dCanvas.parentElement;
      if (!curWrap) return;
      const nw = curWrap.clientWidth || 500;
      const nh = curWrap.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestThreeRender('bulba28_v2');
    });
  }

  function updateBulba28V23DSliceFilter() {
    const t = bulba28V2State.three;
    if (!t || !t.isInit || !t.instancedMesh || !t.blockDataList || !t.blockDataList.length) return;

    const isSlice = (bulba28V2State.curMode === 'slice');
    const curLayer = bulba28V2State.curLayer;
    const isSingle = (t.layerFilterMode === 'single');
    const dummy = new THREE.Object3D();
    const cx = BULBASAUR_28_V2_VOXEL_DATA.dimensions.width / 2;
    const cy = BULBASAUR_28_V2_VOXEL_DATA.dimensions.height / 2;
    const cz = BULBASAUR_28_V2_VOXEL_DATA.dimensions.length / 2;

    const minL = (t.minLayer !== undefined) ? t.minLayer : (isSingle ? curLayer : 1);
    const maxL = (t.maxLayer !== undefined) ? t.maxLayer : curLayer;
    const isGhost = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.ghostLayer);
    const hasGhostMesh = !!t.ghostInstancedMesh;
    const color = (typeof THREE !== 'undefined') ? new THREE.Color() : null;

    for (let i = 0; i < t.blockDataList.length; i++) {
      const item = t.blockDataList[i];
      const vx = Math.round(item.posX + cx);
      const vy = Math.round(item.posY + cy);
      const vz = Math.round(item.posZ + cz);
      const isDeleted = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getEffectiveBid('bulbasaur28_v2', vx, vy, vz) === -1);

      const inRange = (item.layerIndex >= minL && item.layerIndex <= maxL);
      const show = !isDeleted && (!isSlice || (inRange && (isSingle ? item.layerIndex === curLayer : item.layerIndex <= curLayer)));

      if (show) {
        dummy.position.set(item.posX, item.posY, item.posZ);
        if (isGhost && hasGhostMesh && item.layerIndex === maxL) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);

          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid('bulbasaur28_v2', vx, vy, vz) : item.bid;
          const finalBid = (effBid !== -1 && effBid !== undefined) ? effBid : item.bid;
          const pItem = (BULBASAUR_28_V2_VOXEL_DATA.palette && BULBASAUR_28_V2_VOXEL_DATA.palette[finalBid]) ? BULBASAUR_28_V2_VOXEL_DATA.palette[finalBid] : (BULBASAUR_28_V2_VOXEL_DATA.palette[item.bid] || { color: '#52a38c' });
          if (color) {
            color.set(pItem.color);
            t.ghostInstancedMesh.setColorAt(item.index, color);
          }
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
          if (hasGhostMesh) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          }
        }
      } else {
        dummy.position.set(item.posX, item.posY, item.posZ);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
        if (hasGhostMesh) {
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
        }
      }
    }
    t.instancedMesh.instanceMatrix.needsUpdate = true;
    if (hasGhostMesh) {
      t.ghostInstancedMesh.instanceMatrix.needsUpdate = true;
      if (t.ghostInstancedMesh.instanceColor) t.ghostInstancedMesh.instanceColor.needsUpdate = true;
    }

    if (t.dynamicAddedGroup && t.dynamicAddedGroup.children) {
      t.dynamicAddedGroup.children.forEach(cube => {
        if (!cube.userData || !cube.userData.isDynamic) return;
        const cubeLayer = cube.userData.voxelY + 1;
        const inRange = (cubeLayer >= minL && cubeLayer <= maxL);
        const hide = isSlice && !(inRange && (isSingle ? cubeLayer === curLayer : cubeLayer <= curLayer));
        cube.scale.set(hide ? 0 : 1, hide ? 0 : 1, hide ? 0 : 1);
        cube.visible = !hide;
        if (cube.material) {
          if (isGhost && cubeLayer === maxL && !hide) {
            cube.material.transparent = true;
            cube.material.opacity = 0.60;
            cube.material.depthWrite = false;
          } else {
            cube.material.transparent = false;
            cube.material.opacity = 1.0;
            cube.material.depthWrite = true;
          }
        }
      });
    }

    requestThreeRender('bulba28_v2');
  }

  // ═══════════════════════════════════════════════════════════════════
  // 🌿 妙蛙草 (Ivysaur #002) 40 層精巧版建造切片指南與 3D 引擎實作
  // ═══════════════════════════════════════════════════════════════════
  function switchIvysaur403DMode(mode) {
    ivysaur40State.curMode = mode;
    save3DState('ivysaur40', null, mode);
    save3DState('ivysaur43', null, mode);
    if (ivysaur40State.three && mode === 'full') {
      ivysaur40State.three.isVlcActive = false;
    }
    const fullBtn = DOM.btnIvysaur40ModeFull || DOM.btnIvysaur43ModeFull;
    if (fullBtn) {
      fullBtn.classList.toggle('active', mode === 'full');
    }
    const sliceBtn = DOM.btnIvysaur40ModeSlice || DOM.btnIvysaur43ModeSlice;
    if (sliceBtn) {
      sliceBtn.classList.toggle('active', mode === 'slice');
    }

    const wrap = DOM.ivysaur40_3dCanvasWrap || DOM.ivysaur43_3dCanvasWrap;
    if (wrap) wrap.style.display = 'block';
    const card = DOM.ivysaur40SliceCard || DOM.ivysaur43SliceCard;
    if (card) card.style.display = 'block';
    updateIvysaur403DSliceFilter();
    requestThreeRender('ivysaur40');
  }

  let _ivysaur40LayerRaf = null;
  function setIvysaur40Layer(layerIndex, immediate = false) {
    const rawData = (typeof IVYSAUR_40_VOXEL_DATA !== 'undefined') ? IVYSAUR_40_VOXEL_DATA : (typeof IVYSAUR_43_VOXEL_DATA !== 'undefined' ? IVYSAUR_43_VOXEL_DATA : null);
    if (!rawData) return;
    const maxLayer = rawData.layers.length;
    const target = Math.max(1, Math.min(maxLayer, layerIndex));
    ivysaur40State.curLayer = target;
    save3DState('ivysaur40', target);
    save3DState('ivysaur43', target);
    const slider = DOM.ivysaur40LayerSlider || DOM.ivysaur43LayerSlider;
    if (slider) slider.value = target;
    const badge = DOM.ivysaur40LayerBadge || DOM.ivysaur43LayerBadge;
    if (badge) {
      badge.textContent = `第 ${target} / ${maxLayer} 層`;
    }
    if (ivysaur40State.three && typeof ivysaur40State.three._syncVLC === 'function') {
      ivysaur40State.three._syncVLC(target);
    }
    const doRender = () => {
      renderIvysaur40Layer(target);
      updateIvysaur403DSliceFilter();
      requestThreeRender('ivysaur40');
    };
    if (immediate) {
      if (_ivysaur40LayerRaf) { cancelAnimationFrame(_ivysaur40LayerRaf); _ivysaur40LayerRaf = null; }
      doRender();
    } else {
      if (_ivysaur40LayerRaf) cancelAnimationFrame(_ivysaur40LayerRaf);
      _ivysaur40LayerRaf = requestAnimationFrame(() => {
        _ivysaur40LayerRaf = null;
        doRender();
      });
    }
  }

  function renderIvysaur40Layer(layerIndex) {
    const rawData = (typeof IVYSAUR_40_VOXEL_DATA !== 'undefined') ? IVYSAUR_40_VOXEL_DATA : (typeof IVYSAUR_43_VOXEL_DATA !== 'undefined' ? IVYSAUR_43_VOXEL_DATA : null);
    if (!rawData) return;
    const data = (typeof VoxelDeltaStore !== 'undefined') ? (VoxelDeltaStore.getEffectiveVoxelData('ivysaur40') || VoxelDeltaStore.getEffectiveVoxelData('ivysaur43') || rawData) : rawData;
    const layer = data.layers[layerIndex - 1];
    if (!layer) return;
    const curLayer = layerIndex;

    const badge = DOM.ivysaur40LayerBadge || DOM.ivysaur43LayerBadge;
    if (badge) {
      badge.textContent = `第 ${layerIndex} / ${data.layers.length} 層`;
    }
    const blockCount = layer.blocks.length;
    const countEl = DOM.ivysaur40LayerBlockCount || DOM.ivysaur43LayerBlockCount;
    if (countEl) {
      countEl.textContent = `本層 ${blockCount.toLocaleString()} 顆`;
    }

    const gridEl = DOM.ivysaur40VoxelGrid || DOM.ivysaur43VoxelGrid;
    const dimTopEl = DOM.ivysaur40DimTop || DOM.ivysaur43DimTop;
    const dimRightEl = DOM.ivysaur40DimRight || DOM.ivysaur43DimRight;
    const tooltipEl = DOM.ivysaur40HoverTooltip || DOM.ivysaur43HoverTooltip;
    const tooltipColorEl = DOM.ivysaur40TooltipColor || DOM.ivysaur43TooltipColor;
    const tooltipTextEl = DOM.ivysaur40TooltipText || DOM.ivysaur43TooltipText;

    if (gridEl) {
      gridEl.innerHTML = '';
      if (blockCount === 0) {
        gridEl.innerHTML = '<div class="bulba-empty-hint" style="color:#94a3b8;font-size:0.875rem;padding:2rem;">本層無方塊（可跳至下一層）</div>';
        if (dimTopEl) dimTopEl.style.display = 'none';
        if (dimRightEl) dimRightEl.style.display = 'none';
      } else {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        const blockMap = new Map();
        const xOccupied = new Set();
        const zOccupied = new Set();

        layer.blocks.forEach(([x, z, bid]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          blockMap.set(`${x},${z}`, bid);
          xOccupied.add(x);
          zOccupied.add(z);
        });

        // 幾何對稱展開：確保任何方塊的對稱側點位皆有底格，對稱提示 100% 顯現
        if (typeof VoxelDeltaStore !== 'undefined') {
          const symBounds = VoxelDeltaStore.getCharBounds('ivysaur40') || VoxelDeltaStore.getCharBounds('ivysaur43');
          if (symBounds) {
            const symMinX = symBounds.sum - maxX;
            const symMaxX = symBounds.sum - minX;
            minX = Math.min(minX, symMinX);
            maxX = Math.max(maxX, symMaxX);
          }
        }

        const spanX = maxX - minX + 1;
        const spanZ = maxZ - minZ + 1;

        // 計算 X 軸與 Z 軸的實體與間隔段落 (如左腳、中空、右腳)
        const xSegments = getVoxelAxisSegments(minX, maxX, xOccupied);
        const zSegments = getVoxelAxisSegments(minZ, maxZ, zOccupied);

        // 依容器動態計算最適正方形方塊像素 (cellSize)
        const parent = gridEl.closest('.bulba-grid-container') || gridEl.parentElement;
        const containerWidth = parent ? (parent.clientWidth || 800) : 800;
        const containerHeight = parent ? (parent.clientHeight || 500) : 500;
        const isMobile = window.innerWidth <= 768;

        let cellSize;
        if (isMobile) {
          const rightDimReserved = 28;
          const netWidth = containerWidth - 36 - rightDimReserved - (spanX - 1);
          cellSize = Math.max(3, Math.floor(netWidth / spanX));
          cellSize = Math.min(14, cellSize);
        } else {
          // 桌面版：寬高雙向約束，自適應最大化充滿可視畫面 (絕不黑死塌陷)
          const cellByHeight = Math.floor((Math.max(460, containerHeight - 60) - 24 - (spanZ - 1)) / spanZ);
          const cellByWidth = Math.floor((containerWidth - 60 - 28 - (spanX - 1)) / spanX);
          cellSize = Math.min(cellByHeight, cellByWidth);
          cellSize = Math.max(6, Math.min(24, cellSize));
        }

        gridEl.style.gap = '1px';
        gridEl.style.gridTemplateColumns = `repeat(${spanX}, ${cellSize}px)`;

        // 動態將頂部標註線寬度與側邊長度標註高度對齊網格本體邊緣並注入分段純數字
        const gridTotalWidth = spanX * cellSize + (spanX - 1) + 16;
        const gridTotalHeight = spanZ * cellSize + (spanZ - 1) + 16;
        renderDimTopSegments(dimTopEl, xSegments, cellSize, gridTotalWidth);
        renderDimRightSegments(dimRightEl, zSegments, cellSize, gridTotalHeight);

        const cellMap = new Map();
        gridEl._cellMap = cellMap;
        const frag = document.createDocumentFragment();

        // 渲染 2D 方塊點陣 (每個格子具有固定的正方形長寬，絕不發生中段塌陷撕裂黑縫)
        for (let rz = minZ; rz <= maxZ; rz++) {
          for (let rx = minX; rx <= maxX; rx++) {
            const key = `${rx},${rz}`;
            const bid = blockMap.get(key);
            const cell = document.createElement('div');
            cellMap.set(key, cell);
            cell.className = 'bulba-cell';
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
            cell.dataset.x = rx;
            cell.dataset.z = rz;
            cell.dataset.y = curLayer - 1;

            const coordKey = `${rx},${curLayer - 1},${rz}`;
            if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(coordKey)) {
              cell.classList.add('ve-cell-selected');
            }

            if (bid !== undefined) {
              const palItem = data.palette[bid] || { name: '方塊', color: '#00a8c8' };
              cell.style.backgroundColor = palItem.color;
              cell.style.border = '1px solid rgba(255, 255, 255, 0.85)';
              cell.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.35)';
              cell.dataset.name = palItem.name;
              cell.dataset.color = palItem.color;
              cell.dataset.bid = bid;
              cell.dataset.coord = `X: ${rx}, Z: ${rz}`;
            } else {
              // 柔和清新草系工程藍圖底格線，告別死黑
              cell.style.backgroundColor = 'rgba(52, 211, 153, 0.04)';
              cell.style.border = '1px solid rgba(52, 211, 153, 0.1)';
            }
            frag.appendChild(cell);
          }
        }
        gridEl.appendChild(frag);
        setupGridEventDelegation(gridEl, 'ivysaur40', tooltipEl, tooltipColorEl, tooltipTextEl);
        appendSymmetryAxisLine(gridEl, 'ivysaur40', minX, maxX, cellSize);

        const workspace = gridEl.closest('.bulba-grid-workspace');
        if (workspace && parent && ivysaur40State.zoom.panX === 0 && ivysaur40State.zoom.panY === 0) {
          fitWorkspaceToContainer(workspace, parent, ivysaur40State.zoom);
        } else if (workspace) {
          applyWorkspaceZoomPan(workspace, ivysaur40State.zoom);
        }
      }
    }

    // 材料清單 (BOM) 高對比醒目卡片 (比照原先妙蛙草方式辦理)
    const matListEl = DOM.ivysaur40MatList || DOM.ivysaur43MatList;
    const matTypesCountEl = DOM.ivysaur40MatTypesCount || DOM.ivysaur43MatTypesCount;
    if (matListEl && matTypesCountEl) {
      matListEl.innerHTML = '';
      const matKeys = Object.keys(layer.materials);
      matTypesCountEl.textContent = `${matKeys.length} 種建材`;

      matKeys.sort((a, b) => (layer.materials[b] || 0) - (layer.materials[a] || 0));

      matKeys.forEach((bid) => {
        const count = layer.materials[bid] || 0;
        const palItem = data.palette[bid] || { name: '方塊', color: '#00a8c8' };
        const item = document.createElement('div');
        item.className = 'bulba-mat-item';
        item.style.cursor = 'pointer';
        item.innerHTML = `
          <input type="checkbox" class="mat-checkbox" style="margin-right: 0.5rem; cursor: pointer;">
          <span class="bulba-mat-chip" style="background-color: ${palItem.color};"></span>
          <span class="bulba-mat-name" title="${palItem.name}">${palItem.name}</span>
          <span class="bulba-mat-count">×${count.toLocaleString()}</span>
        `;
        const checkbox = item.querySelector('.mat-checkbox');
        const toggleCheck = (e) => {
          if (e.target !== checkbox) checkbox.checked = !checkbox.checked;
          const checked = checkbox.checked;
          item.classList.toggle('is-checked', checked);
          const nameEl = item.querySelector('.bulba-mat-name');
          const countEl = item.querySelector('.bulba-mat-count');
          if (nameEl) nameEl.style.textDecoration = checked ? 'line-through' : 'none';
          if (nameEl) nameEl.style.opacity = checked ? '0.6' : '1';
          if (countEl) countEl.style.opacity = checked ? '0.6' : '1';
          try {
            if (navigator.vibrate) navigator.vibrate(10);
          } catch (_) {}
        };
        item.addEventListener('click', toggleCheck);
        matListEl.appendChild(item);
      });
    }
  }

  function initIvysaur40ThreeEngine() {
    const rawData = (typeof IVYSAUR_40_VOXEL_DATA !== 'undefined') ? IVYSAUR_40_VOXEL_DATA : (typeof IVYSAUR_43_VOXEL_DATA !== 'undefined' ? IVYSAUR_43_VOXEL_DATA : null);
    if (typeof THREE === 'undefined' || !rawData) return;
    const canvasEl = DOM.ivysaur40_3dCanvas || DOM.ivysaur43_3dCanvas;
    if (!canvasEl) return;

    const wrap = canvasEl.parentElement;
    if (!wrap) return;
    const width = wrap.clientWidth || 800;
    const height = wrap.clientHeight || 560;

    const t = ivysaur40State.three;
    if (t.isInit) {
      t.renderer.setSize(width, height);
      t.camera.aspect = width / height;
      t.camera.updateProjectionMatrix();
      setupBloxelizerStudioControls('ivysaur40', t, rawData, canvasEl);
      if (typeof t._updateDimensions === 'function') t._updateDimensions();
      requestThreeRender('ivysaur40');
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 2000);
    camera.position.set(65, 48, 75);

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasEl,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.60);
    dirLight1.position.set(80, 120, 80);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xcbd5e1, 0.35);
    dirLight2.position.set(-80, 50, -80);
    scene.add(dirLight2);

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.panSpeed = 2.2;
      controls.target.set(0, 0, 0);
      controls.maxDistance = 500;
      controls.minDistance = 0.3;
    }

    const data = rawData;
    const totalCount = data.totalBlocks;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineTexture = createVoxelOutlineTexture();
    const material = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      roughness: 0.88,
      metalness: 0.0
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalCount);
    const ghostMaterial = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      transparent: true,
      opacity: 0.60,
      roughness: 0.88,
      metalness: 0.0,
      depthWrite: false
    });
    const ghostInstancedMesh = new THREE.InstancedMesh(geometry, ghostMaterial, totalCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let gi = 0; gi < totalCount; gi++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      ghostInstancedMesh.setMatrixAt(gi, dummy.matrix);
    }
    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostInstancedMesh);

    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    createStudioGridAndCenterMark(scene, data.dimensions, cx, cy, cz);

    let idx = 0;
    const blockDataList = [];

    data.layers.forEach((layer) => {
      const y = layer.layerIndex - 1;
      layer.blocks.forEach((b) => {
        const [x, z, bid] = b;
        dummy.position.set(x - cx, y - cy, z - cz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(idx, dummy.matrix);

        const palItem = data.palette[bid] || { color: '#00a8c8' };
        color.set(palItem.color);
        instancedMesh.setColorAt(idx, color);
        ghostInstancedMesh.setColorAt(idx, color);

        blockDataList.push({
          index: idx,
          layerIndex: layer.layerIndex,
          defaultMatrix: dummy.matrix.clone(),
          posX: x - cx,
          posY: y - cy,
          posZ: z - cz,
          bid: bid
        });
        idx++;
      });
    });

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
    scene.add(instancedMesh);

    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    if (ghostInstancedMesh.instanceColor) ghostInstancedMesh.instanceColor.needsUpdate = true;

    t.isInit = true;
    t.scene = scene;
    t.camera = camera;
    t.renderer = renderer;
    t.controls = controls;
    t.instancedMesh = instancedMesh;
    t.ghostInstancedMesh = ghostInstancedMesh;
    t.blockDataList = blockDataList;

    if (controls) {
      controls.addEventListener('change', () => requestThreeRender('ivysaur40'));
    }
    startThreeRendering('ivysaur40');

    setupVoxelEditorIntegration('ivysaur40', t, rawData, canvasEl, () => renderIvysaur40Layer(ivysaur40State.curLayer));
    setupBloxelizerStudioControls('ivysaur40', t, rawData, canvasEl);
    if (typeof t._updateDimensions === 'function') t._updateDimensions();

    window.addEventListener('resize', () => {
      if (!t.isInit || !canvasEl) return;
      const curWrap = canvasEl.parentElement;
      if (!curWrap) return;
      const nw = curWrap.clientWidth || 500;
      const nh = curWrap.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestThreeRender('ivysaur40');
    });
  }

  function updateIvysaur403DSliceFilter() {
    const t = ivysaur40State.three;
    if (!t || !t.isInit || !t.instancedMesh || !t.blockDataList || !t.blockDataList.length) return;

    const isSlice = (ivysaur40State.curMode === 'slice');
    const curLayer = ivysaur40State.curLayer;
    const isSingle = (t.layerFilterMode === 'single');
    const dummy = new THREE.Object3D();
    const rawData = (typeof IVYSAUR_40_VOXEL_DATA !== 'undefined') ? IVYSAUR_40_VOXEL_DATA : (typeof IVYSAUR_43_VOXEL_DATA !== 'undefined' ? IVYSAUR_43_VOXEL_DATA : null);
    if (!rawData) return;
    const cx = rawData.dimensions.width / 2;
    const cy = rawData.dimensions.height / 2;
    const cz = rawData.dimensions.length / 2;

    const minL = (t.minLayer !== undefined) ? t.minLayer : (isSingle ? curLayer : 1);
    const maxL = (t.maxLayer !== undefined) ? t.maxLayer : curLayer;
    const isGhost = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.ghostLayer);
    const hasGhostMesh = !!t.ghostInstancedMesh;
    const color = (typeof THREE !== 'undefined') ? new THREE.Color() : null;

    for (let i = 0; i < t.blockDataList.length; i++) {
      const item = t.blockDataList[i];
      const vx = Math.round(item.posX + cx);
      const vy = Math.round(item.posY + cy);
      const vz = Math.round(item.posZ + cz);
      const isDeleted = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getEffectiveBid('ivysaur40', vx, vy, vz) === -1);

      const inRange = (item.layerIndex >= minL && item.layerIndex <= maxL);
      const show = !isDeleted && (!isSlice || (inRange && (isSingle ? item.layerIndex === curLayer : item.layerIndex <= curLayer)));

      if (show) {
        dummy.position.set(item.posX, item.posY, item.posZ);
        if (isGhost && hasGhostMesh && item.layerIndex === maxL) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);

          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid('ivysaur40', vx, vy, vz) : item.bid;
          const finalBid = (effBid !== -1 && effBid !== undefined) ? effBid : item.bid;
          const pItem = (rawData.palette && rawData.palette[finalBid]) ? rawData.palette[finalBid] : (rawData.palette[item.bid] || { color: '#00a8c8' });
          if (color) {
            color.set(pItem.color);
            t.ghostInstancedMesh.setColorAt(item.index, color);
          }
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
          if (hasGhostMesh) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          }
        }
      } else {
        dummy.position.set(item.posX, item.posY, item.posZ);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
        if (hasGhostMesh) {
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
        }
      }
    }
    t.instancedMesh.instanceMatrix.needsUpdate = true;
    if (hasGhostMesh) {
      t.ghostInstancedMesh.instanceMatrix.needsUpdate = true;
      if (t.ghostInstancedMesh.instanceColor) t.ghostInstancedMesh.instanceColor.needsUpdate = true;
    }

    if (t.dynamicAddedGroup && t.dynamicAddedGroup.children) {
      t.dynamicAddedGroup.children.forEach(cube => {
        if (!cube.userData || !cube.userData.isDynamic) return;
        const cubeLayer = cube.userData.voxelY + 1;
        const inRange = (cubeLayer >= minL && cubeLayer <= maxL);
        const hide = isSlice && !(inRange && (isSingle ? cubeLayer === curLayer : cubeLayer <= curLayer));
        cube.scale.set(hide ? 0 : 1, hide ? 0 : 1, hide ? 0 : 1);
        cube.visible = !hide;
        if (cube.material) {
          if (isGhost && cubeLayer === maxL && !hide) {
            cube.material.transparent = true;
            cube.material.opacity = 0.60;
            cube.material.depthWrite = false;
          } else {
            cube.material.transparent = false;
            cube.material.opacity = 1.0;
            cube.material.depthWrite = true;
          }
        }
      });
    }

    requestThreeRender('ivysaur40');
  }

  // 向後相容別名映射
  const switchIvysaur433DMode = switchIvysaur403DMode;
  const setIvysaur43Layer = setIvysaur40Layer;
  const renderIvysaur43Layer = renderIvysaur40Layer;
  const initIvysaur43ThreeEngine = initIvysaur40ThreeEngine;
  const updateIvysaur433DSliceFilter = updateIvysaur403DSliceFilter;

  // ═══════════════════════════════════════════════════════════════════
  // 🌿 妙蛙草 (Ivysaur #002) 76 層建造切片指南與 3D 引擎實作
  // ═══════════════════════════════════════════════════════════════════
  function switchIvysaur3DMode(mode) {
    ivysaurState.curMode = mode;
    save3DState('ivysaur', null, mode);
    if (ivysaurState.three && mode === 'full') {
      ivysaurState.three.isVlcActive = false;
    }
    if (DOM.btnIvysaurModeFull) {
      DOM.btnIvysaurModeFull.classList.toggle('active', mode === 'full');
    }
    if (DOM.btnIvysaurModeSlice) {
      DOM.btnIvysaurModeSlice.classList.toggle('active', mode === 'slice');
    }
    if (DOM.btnIvysaurModeSketchfab) {
      DOM.btnIvysaurModeSketchfab.classList.toggle('active', mode === 'sketchfab');
    }

    if (mode === 'sketchfab') {
      if (DOM.ivysaur3dCanvasWrap) DOM.ivysaur3dCanvasWrap.style.display = 'none';
      if (DOM.ivysaur3dIframeWrap) DOM.ivysaur3dIframeWrap.classList.add('active');
      if (DOM.ivysaurSliceCard) DOM.ivysaurSliceCard.style.display = 'block';
      renderIvysaurLayer(ivysaurState.curLayer);
    } else {
      if (DOM.ivysaur3dCanvasWrap) DOM.ivysaur3dCanvasWrap.style.display = 'block';
      if (DOM.ivysaur3dIframeWrap) DOM.ivysaur3dIframeWrap.classList.remove('active');
      if (DOM.ivysaurSliceCard) DOM.ivysaurSliceCard.style.display = 'block';
      updateIvysaur3DSliceFilter();
      requestThreeRender('ivysaur');
    }
  }

  let _ivysaurLayerRaf = null;
  function setIvysaurLayer(layerIndex, immediate = false) {
    if (typeof IVYSAUR_VOXEL_DATA === 'undefined') return;
    const maxLayer = IVYSAUR_VOXEL_DATA.layers.length;
    const target = Math.max(1, Math.min(maxLayer, layerIndex));
    ivysaurState.curLayer = target;
    save3DState('ivysaur', target);
    if (DOM.ivysaurLayerSlider) DOM.ivysaurLayerSlider.value = target;
    if (DOM.ivysaurLayerBadge) {
      DOM.ivysaurLayerBadge.textContent = `第 ${target} / ${maxLayer} 層`;
    }
    if (ivysaurState.three && typeof ivysaurState.three._syncVLC === 'function') {
      ivysaurState.three._syncVLC(target);
    }
    const doRender = () => {
      renderIvysaurLayer(target);
      updateIvysaur3DSliceFilter();
      requestThreeRender('ivysaur');
    };
    if (immediate) {
      if (_ivysaurLayerRaf) { cancelAnimationFrame(_ivysaurLayerRaf); _ivysaurLayerRaf = null; }
      doRender();
    } else {
      if (_ivysaurLayerRaf) cancelAnimationFrame(_ivysaurLayerRaf);
      _ivysaurLayerRaf = requestAnimationFrame(() => {
        _ivysaurLayerRaf = null;
        doRender();
      });
    }
  }

  function renderIvysaurLayer(layerIndex) {
    if (typeof IVYSAUR_VOXEL_DATA === 'undefined') return;
    const data = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveVoxelData('ivysaur') : IVYSAUR_VOXEL_DATA;
    const layer = data.layers[layerIndex - 1];
    if (!layer) return;
    const curLayer = layerIndex;

    if (DOM.ivysaurLayerBadge) {
      DOM.ivysaurLayerBadge.textContent = `第 ${layerIndex} / ${data.layers.length} 層`;
    }
    const blockCount = layer.blocks.length;
    if (DOM.ivysaurLayerBlockCount) {
      DOM.ivysaurLayerBlockCount.textContent = `本層 ${blockCount.toLocaleString()} 顆`;
    }

    if (DOM.ivysaurVoxelGrid) {
      DOM.ivysaurVoxelGrid.innerHTML = '';
      if (blockCount === 0) {
        DOM.ivysaurVoxelGrid.innerHTML = '<div class="bulba-empty-hint" style="color:#94a3b8;font-size:0.875rem;padding:2rem;">本層無方塊（可跳至下一層）</div>';
        if (DOM.ivysaurDimTop) DOM.ivysaurDimTop.style.display = 'none';
        if (DOM.ivysaurDimRight) DOM.ivysaurDimRight.style.display = 'none';
      } else {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        const blockMap = new Map();
        const xOccupied = new Set();
        const zOccupied = new Set();

        layer.blocks.forEach(([x, z, bid]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          blockMap.set(`${x},${z}`, bid);
          xOccupied.add(x);
          zOccupied.add(z);
        });

        // 幾何對稱展開：確保任何方塊的對稱側點位皆有底格，對稱提示 100% 顯現
        if (typeof VoxelDeltaStore !== 'undefined') {
          const symBounds = VoxelDeltaStore.getCharBounds('ivysaur');
          if (symBounds) {
            const symMinX = symBounds.sum - maxX;
            const symMaxX = symBounds.sum - minX;
            minX = Math.min(minX, symMinX);
            maxX = Math.max(maxX, symMaxX);
          }
        }

        const spanX = maxX - minX + 1;
        const spanZ = maxZ - minZ + 1;

        // 計算 X 軸與 Z 軸的實體與間隔段落 (如左腳、中空、右腳)
        const xSegments = getVoxelAxisSegments(minX, maxX, xOccupied);
        const zSegments = getVoxelAxisSegments(minZ, maxZ, zOccupied);

        // 依容器動態計算最適正方形方塊像素 (cellSize)
        const parent = DOM.ivysaurVoxelGrid.closest('.bulba-grid-container') || DOM.ivysaurVoxelGrid.parentElement;
        const containerWidth = parent ? (parent.clientWidth || 800) : 800;
        const containerHeight = parent ? (parent.clientHeight || 500) : 500;
        const isMobile = window.innerWidth <= 768;

        let cellSize;
        if (isMobile) {
          const rightDimReserved = 28;
          const netWidth = containerWidth - 36 - rightDimReserved - (spanX - 1);
          cellSize = Math.max(3, Math.floor(netWidth / spanX));
          cellSize = Math.min(14, cellSize);
        } else {
          // 桌面版：寬高雙向約束，自適應最大化充滿可視畫面 (絕不黑死塌陷)
          const cellByHeight = Math.floor((Math.max(460, containerHeight - 60) - 24 - (spanZ - 1)) / spanZ);
          const cellByWidth = Math.floor((containerWidth - 60 - 28 - (spanX - 1)) / spanX);
          cellSize = Math.min(cellByHeight, cellByWidth);
          cellSize = Math.max(6, Math.min(24, cellSize));
        }

        DOM.ivysaurVoxelGrid.style.gap = '1px';
        DOM.ivysaurVoxelGrid.style.gridTemplateColumns = `repeat(${spanX}, ${cellSize}px)`;

        // 動態將頂部標註線寬度與側邊長度標註高度對齊網格本體邊緣並注入分段純數字
        const gridTotalWidth = spanX * cellSize + (spanX - 1) + 16;
        const gridTotalHeight = spanZ * cellSize + (spanZ - 1) + 16;
        renderDimTopSegments(DOM.ivysaurDimTop, xSegments, cellSize, gridTotalWidth);
        renderDimRightSegments(DOM.ivysaurDimRight, zSegments, cellSize, gridTotalHeight);

        const cellMap = new Map();
        DOM.ivysaurVoxelGrid._cellMap = cellMap;
        const frag = document.createDocumentFragment();

        // 渲染 2D 方塊點陣 (每個格子具有固定的正方形長寬，絕不發生中段塌陷撕裂黑縫)
        for (let rz = minZ; rz <= maxZ; rz++) {
          for (let rx = minX; rx <= maxX; rx++) {
            const key = `${rx},${rz}`;
            const bid = blockMap.get(key);
            const cell = document.createElement('div');
            cellMap.set(key, cell);
            cell.className = 'bulba-cell';
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
            cell.dataset.x = rx;
            cell.dataset.z = rz;
            cell.dataset.y = curLayer - 1;

            const coordKey = `${rx},${curLayer - 1},${rz}`;
            if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(coordKey)) {
              cell.classList.add('ve-cell-selected');
            }

            if (bid !== undefined) {
              const palItem = data.palette[bid] || { name: '方塊', color: '#00a8c8' };
              cell.style.backgroundColor = palItem.color;
              cell.style.border = '1px solid rgba(255, 255, 255, 0.85)';
              cell.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.35)';
              cell.dataset.name = palItem.name;
              cell.dataset.color = palItem.color;
              cell.dataset.bid = bid;
              cell.dataset.coord = `X: ${rx}, Z: ${rz}`;
            } else {
              // 柔和清新草系工程藍圖底格線，告別死黑
              cell.style.backgroundColor = 'rgba(52, 211, 153, 0.04)';
              cell.style.border = '1px solid rgba(52, 211, 153, 0.1)';
            }
            frag.appendChild(cell);
          }
        }
        DOM.ivysaurVoxelGrid.appendChild(frag);
        setupGridEventDelegation(DOM.ivysaurVoxelGrid, 'ivysaur', DOM.ivysaurHoverTooltip, DOM.ivysaurTooltipColor, DOM.ivysaurTooltipText);
        appendSymmetryAxisLine(DOM.ivysaurVoxelGrid, 'ivysaur', minX, maxX, cellSize);

        const workspace = DOM.ivysaurVoxelGrid.closest('.bulba-grid-workspace');
        if (workspace && parent && ivysaurState.zoom.panX === 0 && ivysaurState.zoom.panY === 0) {
          fitWorkspaceToContainer(workspace, parent, ivysaurState.zoom);
        } else if (workspace) {
          applyWorkspaceZoomPan(workspace, ivysaurState.zoom);
        }
      }
    }

    // 材料清單 (BOM) 高對比醒目卡片
    if (DOM.ivysaurMatList && DOM.ivysaurMatTypesCount) {
      DOM.ivysaurMatList.innerHTML = '';
      const matKeys = Object.keys(layer.materials);
      DOM.ivysaurMatTypesCount.textContent = `${matKeys.length} 種建材`;

      matKeys.sort((a, b) => (layer.materials[b] || 0) - (layer.materials[a] || 0));

      matKeys.forEach((bid) => {
        const count = layer.materials[bid] || 0;
        const palItem = data.palette[bid] || { name: '方塊', color: '#00a8c8' };
        const item = document.createElement('div');
        item.className = 'bulba-mat-item';
        item.style.cursor = 'pointer';
        item.innerHTML = `
          <input type="checkbox" class="mat-checkbox" style="margin-right: 0.5rem; cursor: pointer;">
          <span class="bulba-mat-chip" style="background-color: ${palItem.color};"></span>
          <span class="bulba-mat-name" title="${palItem.name}">${palItem.name}</span>
          <span class="bulba-mat-count">×${count.toLocaleString()}</span>
        `;
        const checkbox = item.querySelector('.mat-checkbox');
        const toggleCheck = (e) => {
          if (e.target !== checkbox) checkbox.checked = !checkbox.checked;
          const checked = checkbox.checked;
          item.classList.toggle('is-checked', checked);
          const nameEl = item.querySelector('.bulba-mat-name');
          const countEl = item.querySelector('.bulba-mat-count');
          if (nameEl) nameEl.style.textDecoration = checked ? 'line-through' : 'none';
          if (nameEl) nameEl.style.opacity = checked ? '0.6' : '1';
          if (countEl) countEl.style.opacity = checked ? '0.6' : '1';
          try {
            if (navigator.vibrate) navigator.vibrate(10);
          } catch (_) {}
        };
        item.addEventListener('click', toggleCheck);
        DOM.ivysaurMatList.appendChild(item);
      });
    }
  }

  function initIvysaurThreeEngine() {
    if (typeof THREE === 'undefined' || typeof IVYSAUR_VOXEL_DATA === 'undefined') return;
    if (!DOM.ivysaur3dCanvas) return;

    const wrap = DOM.ivysaur3dCanvas.parentElement;
    if (!wrap) return;
    const width = wrap.clientWidth || 800;
    const height = wrap.clientHeight || 560;

    const t = ivysaurState.three;
    if (t.isInit) {
      t.renderer.setSize(width, height);
      t.camera.aspect = width / height;
      t.camera.updateProjectionMatrix();
      setupBloxelizerStudioControls('ivysaur', t, IVYSAUR_VOXEL_DATA, DOM.ivysaur3dCanvas);
      if (typeof t._updateDimensions === 'function') t._updateDimensions();
      requestThreeRender('ivysaur');
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 2000);
    camera.position.set(110, 80, 125);

    const renderer = new THREE.WebGLRenderer({
      canvas: DOM.ivysaur3dCanvas,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.60);
    dirLight1.position.set(80, 120, 80);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xcbd5e1, 0.35);
    dirLight2.position.set(-80, 50, -80);
    scene.add(dirLight2);

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.panSpeed = 2.2;
      controls.target.set(0, 0, 0);
      controls.maxDistance = 500;
      controls.minDistance = 0.3;
    }

    const data = IVYSAUR_VOXEL_DATA;
    const totalCount = data.totalBlocks;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineTexture = createVoxelOutlineTexture();
    const material = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      roughness: 0.88,
      metalness: 0.0
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalCount);
    const ghostMaterial = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      transparent: true,
      opacity: 0.60,
      roughness: 0.88,
      metalness: 0.0,
      depthWrite: false
    });
    const ghostInstancedMesh = new THREE.InstancedMesh(geometry, ghostMaterial, totalCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let gi = 0; gi < totalCount; gi++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      ghostInstancedMesh.setMatrixAt(gi, dummy.matrix);
    }
    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostInstancedMesh);

    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    createStudioGridAndCenterMark(scene, data.dimensions, cx, cy, cz);

    const blockDataList = [];
    let idx = 0;

    data.layers.forEach((layer) => {
      const y = layer.layerIndex - 1;
      layer.blocks.forEach(([x, z, bid]) => {
        dummy.position.set(x - cx, y - cy, z - cz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();

        instancedMesh.setMatrixAt(idx, dummy.matrix);
        const pItem = data.palette[bid] || { color: '#00a8c8' };
        color.set(pItem.color);
        instancedMesh.setColorAt(idx, color);
        ghostInstancedMesh.setColorAt(idx, color);

        blockDataList.push({
          index: idx,
          layerIndex: layer.layerIndex,
          defaultMatrix: dummy.matrix.clone(),
          posX: x - cx,
          posY: y - cy,
          posZ: z - cz,
          bid: bid
        });
        idx++;
      });
    });

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
    scene.add(instancedMesh);

    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    if (ghostInstancedMesh.instanceColor) ghostInstancedMesh.instanceColor.needsUpdate = true;

    t.isInit = true;
    t.scene = scene;
    t.camera = camera;
    t.renderer = renderer;
    t.controls = controls;
    t.instancedMesh = instancedMesh;
    t.ghostInstancedMesh = ghostInstancedMesh;
    t.blockDataList = blockDataList;

    if (controls) {
      controls.addEventListener('change', () => requestThreeRender('ivysaur'));
    }
    startThreeRendering('ivysaur');

    setupVoxelEditorIntegration('ivysaur', t, IVYSAUR_VOXEL_DATA, DOM.ivysaur3dCanvas, () => renderIvysaurLayer(ivysaurState.curLayer));
    setupBloxelizerStudioControls('ivysaur', t, IVYSAUR_VOXEL_DATA, DOM.ivysaur3dCanvas);
    if (typeof t._updateDimensions === 'function') t._updateDimensions();

    window.addEventListener('resize', () => {
      if (!t.isInit || !DOM.ivysaur3dCanvas) return;
      const curWrap = DOM.ivysaur3dCanvas.parentElement;
      if (!curWrap) return;
      const nw = curWrap.clientWidth || 500;
      const nh = curWrap.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestThreeRender('ivysaur');
    });
  }

  function updateIvysaur3DSliceFilter() {
    const t = ivysaurState.three;
    if (!t || !t.isInit || !t.instancedMesh || !t.blockDataList || !t.blockDataList.length) return;

    const isSlice = (ivysaurState.curMode === 'slice');
    const curLayer = ivysaurState.curLayer;
    const isSingle = (t.layerFilterMode === 'single');
    const dummy = new THREE.Object3D();
    const cx = IVYSAUR_VOXEL_DATA.dimensions.width / 2;
    const cy = IVYSAUR_VOXEL_DATA.dimensions.height / 2;
    const cz = IVYSAUR_VOXEL_DATA.dimensions.length / 2;

    const minL = (t.minLayer !== undefined) ? t.minLayer : (isSingle ? curLayer : 1);
    const maxL = (t.maxLayer !== undefined) ? t.maxLayer : curLayer;
    const isGhost = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.ghostLayer);
    const hasGhostMesh = !!t.ghostInstancedMesh;
    const color = (typeof THREE !== 'undefined') ? new THREE.Color() : null;

    for (let i = 0; i < t.blockDataList.length; i++) {
      const item = t.blockDataList[i];
      const vx = Math.round(item.posX + cx);
      const vy = Math.round(item.posY + cy);
      const vz = Math.round(item.posZ + cz);
      const isDeleted = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getEffectiveBid('ivysaur', vx, vy, vz) === -1);

      const inRange = (item.layerIndex >= minL && item.layerIndex <= maxL);
      const isVisible = !isDeleted && (!isSlice || ((isSingle ? item.layerIndex === curLayer : item.layerIndex <= curLayer) && inRange));

      if (isVisible) {
        dummy.position.set(item.posX, item.posY, item.posZ);
        if (isGhost && hasGhostMesh && item.layerIndex === maxL) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);

          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid('ivysaur', vx, vy, vz) : item.bid;
          const finalBid = (effBid !== -1 && effBid !== undefined) ? effBid : item.bid;
          const pItem = (IVYSAUR_VOXEL_DATA.palette && IVYSAUR_VOXEL_DATA.palette[finalBid]) ? IVYSAUR_VOXEL_DATA.palette[finalBid] : (IVYSAUR_VOXEL_DATA.palette[item.bid] || { color: '#00a8c8' });
          if (color) {
            color.set(pItem.color);
            t.ghostInstancedMesh.setColorAt(item.index, color);
          }
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
          if (hasGhostMesh) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          }
        }
      } else {
        dummy.position.set(item.posX, item.posY, item.posZ);
        dummy.scale.set(0, 0, 0); // 縮至 0 隱藏
        dummy.updateMatrix();
        t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
        if (hasGhostMesh) {
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
        }
      }
    }
    t.instancedMesh.instanceMatrix.needsUpdate = true;
    if (hasGhostMesh) {
      t.ghostInstancedMesh.instanceMatrix.needsUpdate = true;
      if (t.ghostInstancedMesh.instanceColor) t.ghostInstancedMesh.instanceColor.needsUpdate = true;
    }

    if (t.dynamicAddedGroup && t.dynamicAddedGroup.children) {
      t.dynamicAddedGroup.children.forEach(cube => {
        if (!cube.userData || !cube.userData.isDynamic) return;
        const cubeLayer = cube.userData.voxelY + 1;
        const inRange = (cubeLayer >= minL && cubeLayer <= maxL);
        const hide = isSlice && !(inRange && (isSingle ? cubeLayer === curLayer : cubeLayer <= curLayer));
        cube.scale.set(hide ? 0 : 1, hide ? 0 : 1, hide ? 0 : 1);
        cube.visible = !hide;
        if (cube.material) {
          if (isGhost && cubeLayer === maxL && !hide) {
            cube.material.transparent = true;
            cube.material.opacity = 0.60;
            cube.material.depthWrite = false;
          } else {
            cube.material.transparent = false;
            cube.material.opacity = 1.0;
            cube.material.depthWrite = true;
          }
        }
      });
    }

    requestThreeRender('ivysaur');
  }

  // ═══════════════════════════════════════════════════════════════════
  // 🌺 妙蛙花 (Venusaur #003) 80 層精巧版建造切片指南與 3D 引擎實作
  // ═══════════════════════════════════════════════════════════════════
  function switchVenusaur803DMode(mode) {
    venusaur80State.curMode = mode;
    save3DState('venusaur80', null, mode);
    if (venusaur80State.three && mode === 'full') {
      venusaur80State.three.isVlcActive = false;
    }
    if (DOM.btnVenusaur80ModeFull) {
      DOM.btnVenusaur80ModeFull.classList.toggle('active', mode === 'full');
    }
    if (DOM.btnVenusaur80ModeSlice) {
      DOM.btnVenusaur80ModeSlice.classList.toggle('active', mode === 'slice');
    }
    if (DOM.btnVenusaur80ModeSketchfab) {
      DOM.btnVenusaur80ModeSketchfab.classList.toggle('active', mode === 'sketchfab');
    }
    if (DOM.venusaur80_3dCanvasWrap) {
      DOM.venusaur80_3dCanvasWrap.style.display = (mode === 'sketchfab') ? 'none' : 'block';
    }
    if (DOM.venusaur80_3dIframeWrap) {
      DOM.venusaur80_3dIframeWrap.style.display = (mode === 'sketchfab') ? 'block' : 'none';
    }
    updateVenusaur803DSliceFilter();
    requestThreeRender('venusaur80');
  }

  let _venusaur80LayerRaf = null;
  function setVenusaur80Layer(layerIndex, immediate = false) {
    if (typeof VENUSAUR_80_VOXEL_DATA === 'undefined') return;
    const maxLayer = VENUSAUR_80_VOXEL_DATA.layers.length;
    const target = Math.max(1, Math.min(maxLayer, layerIndex));
    venusaur80State.curLayer = target;
    save3DState('venusaur80', target);
    if (DOM.venusaur80LayerSlider) DOM.venusaur80LayerSlider.value = target;
    if (DOM.venusaur80LayerBadge) {
      DOM.venusaur80LayerBadge.textContent = `第 ${target} / ${maxLayer} 層`;
    }
    if (venusaur80State.three && typeof venusaur80State.three._syncVLC === 'function') {
      venusaur80State.three._syncVLC(target);
    }
    const doRender = () => {
      renderVenusaur80Layer(target);
      updateVenusaur803DSliceFilter();
      requestThreeRender('venusaur80');
    };
    if (immediate) {
      if (_venusaur80LayerRaf) { cancelAnimationFrame(_venusaur80LayerRaf); _venusaur80LayerRaf = null; }
      doRender();
    } else {
      if (_venusaur80LayerRaf) cancelAnimationFrame(_venusaur80LayerRaf);
      _venusaur80LayerRaf = requestAnimationFrame(() => {
        _venusaur80LayerRaf = null;
        doRender();
      });
    }
  }

  function renderVenusaur80Layer(layerIndex) {
    if (typeof VENUSAUR_80_VOXEL_DATA === 'undefined') return;
    const data = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveVoxelData('venusaur80') : VENUSAUR_80_VOXEL_DATA;
    const layer = data.layers[layerIndex - 1];
    if (!layer) return;
    const curLayer = layerIndex;

    if (DOM.venusaur80LayerBadge) {
      DOM.venusaur80LayerBadge.textContent = `第 ${layerIndex} / ${data.layers.length} 層`;
    }
    const blockCount = layer.blocks.length;
    if (DOM.venusaur80LayerBlockCount) {
      DOM.venusaur80LayerBlockCount.textContent = `本層 ${blockCount.toLocaleString()} 顆`;
    }

    if (DOM.venusaur80VoxelGrid) {
      DOM.venusaur80VoxelGrid.innerHTML = '';
      if (blockCount === 0) {
        DOM.venusaur80VoxelGrid.innerHTML = '<div class="bulba-empty-hint" style="color:#94a3b8;font-size:0.875rem;padding:2rem;">本層無方塊（可跳至下一層）</div>';
        if (DOM.venusaur80DimTop) DOM.venusaur80DimTop.style.display = 'none';
        if (DOM.venusaur80DimRight) DOM.venusaur80DimRight.style.display = 'none';
      } else {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        const blockMap = new Map();
        const xOccupied = new Set();
        const zOccupied = new Set();

        layer.blocks.forEach(([x, z, bid]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          blockMap.set(`${x},${z}`, bid);
          xOccupied.add(x);
          zOccupied.add(z);
        });

        // 幾何對稱展開
        if (typeof VoxelDeltaStore !== 'undefined') {
          const symBounds = VoxelDeltaStore.getCharBounds('venusaur80');
          if (symBounds) {
            const symMinX = symBounds.sum - maxX;
            const symMaxX = symBounds.sum - minX;
            minX = Math.min(minX, symMinX);
            maxX = Math.max(maxX, symMaxX);
          }
        }

        const spanX = maxX - minX + 1;
        const spanZ = maxZ - minZ + 1;

        const xSegments = getVoxelAxisSegments(minX, maxX, xOccupied);
        const zSegments = getVoxelAxisSegments(minZ, maxZ, zOccupied);

        const parent = DOM.venusaur80VoxelGrid.closest('.bulba-grid-container') || DOM.venusaur80VoxelGrid.parentElement;
        const containerWidth = parent ? (parent.clientWidth || 800) : 800;
        const isMobile = window.innerWidth <= 768;

        let cellSize;
        if (isMobile) {
          const rightDimReserved = 28;
          const netWidth = containerWidth - 36 - rightDimReserved - (spanX - 1);
          cellSize = Math.max(2, Math.floor(netWidth / spanX));
          cellSize = Math.min(14, cellSize);
        } else {
          const cellByHeight = Math.floor((340 - 24 - (spanZ - 1)) / spanZ);
          const cellByWidth = Math.floor((containerWidth - 60 - 28 - (spanX - 1)) / spanX);
          cellSize = Math.min(cellByHeight, cellByWidth, 16);
          cellSize = Math.max(3, cellSize);
        }

        DOM.venusaur80VoxelGrid.style.gap = '1px';
        DOM.venusaur80VoxelGrid.style.gridTemplateColumns = `repeat(${spanX}, ${cellSize}px)`;

        const gridTotalWidth = spanX * cellSize + (spanX - 1) + 16;
        const gridTotalHeight = spanZ * cellSize + (spanZ - 1) + 16;
        renderDimTopSegments(DOM.venusaur80DimTop, xSegments, cellSize, gridTotalWidth);
        renderDimRightSegments(DOM.venusaur80DimRight, zSegments, cellSize, gridTotalHeight);

        const cellMap = new Map();
        DOM.venusaur80VoxelGrid._cellMap = cellMap;
        const frag = document.createDocumentFragment();
        for (let z = minZ; z <= maxZ; z++) {
          for (let x = minX; x <= maxX; x++) {
            const bid = blockMap.get(`${x},${z}`);
            const cell = document.createElement('div');
            cellMap.set(`${x},${z}`, cell);
            cell.className = 'bulba-cell';
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
            cell.dataset.x = x;
            cell.dataset.z = z;
            cell.dataset.y = curLayer - 1;

            const coordKey = `${x},${curLayer - 1},${z}`;
            if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(coordKey)) {
              cell.classList.add('ve-cell-selected');
            }

            if (bid !== undefined) {
              const pItem = data.palette[bid] || { name: '方塊', color: '#00a8c8' };
              cell.style.backgroundColor = pItem.color;
              cell.style.border = '1px solid rgba(255, 255, 255, 0.85)';
              cell.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.35)';
              cell.dataset.name = pItem.name;
              cell.dataset.color = pItem.color;
              cell.dataset.coord = `X: ${x}, Z: ${z}`;
            } else {
              cell.style.backgroundColor = 'rgba(236, 72, 153, 0.03)';
              cell.style.border = '1px solid rgba(236, 72, 153, 0.08)';
            }
            frag.appendChild(cell);
          }
        }
        DOM.venusaur80VoxelGrid.appendChild(frag);
        setupGridEventDelegation(DOM.venusaur80VoxelGrid, 'venusaur80', DOM.venusaur80HoverTooltip, DOM.venusaur80TooltipColor, DOM.venusaur80TooltipText);
        appendSymmetryAxisLine(DOM.venusaur80VoxelGrid, 'venusaur80', minX, maxX, cellSize);

        const workspace = DOM.venusaur80VoxelGrid.closest('.bulba-grid-workspace');
        if (workspace && parent && venusaur80State.zoom.panX === 0 && venusaur80State.zoom.panY === 0) {
          fitWorkspaceToContainer(workspace, parent, venusaur80State.zoom);
        } else if (workspace) {
          applyWorkspaceZoomPan(workspace, venusaur80State.zoom);
        }
      }
    }

    // 本層材料清單 (支援勾選追蹤狀態)
    if (DOM.venusaur80MatList) {
      DOM.venusaur80MatList.innerHTML = '';
      const matEntries = Object.entries(layer.materials);
      if (DOM.venusaur80MatTypesCount) {
        DOM.venusaur80MatTypesCount.textContent = `${matEntries.length} 種建材`;
      }
      matEntries.sort((a, b) => b[1] - a[1]);
      
      const checkKey = `pokopia_venusaur80_layer_checks_L${layerIndex}`;
      let checkState = {};
      try {
        checkState = JSON.parse(localStorage.getItem(checkKey) || '{}');
      } catch (_) {}

      matEntries.forEach(([bid, count]) => {
        const pItem = data.palette[bid] || { name: '方塊', color: '#00a8c8' };
        const isChecked = !!checkState[bid];
        const item = document.createElement('div');
        item.className = `bulba-mat-item ${isChecked ? 'is-checked' : ''}`;
        item.style.cursor = 'pointer';
        item.innerHTML = `
          <input type="checkbox" class="mat-checkbox" ${isChecked ? 'checked' : ''} style="margin-right: 0.5rem; cursor: pointer;">
          <span class="bulba-mat-chip" style="background-color: ${pItem.color};"></span>
          <span class="bulba-mat-name" title="${pItem.name}" style="${isChecked ? 'text-decoration: line-through; opacity: 0.6;' : ''}">${pItem.name}</span>
          <span class="bulba-mat-count" style="${isChecked ? 'opacity: 0.6;' : ''}">×${count}</span>
        `;
        
        const checkbox = item.querySelector('.mat-checkbox');
        const toggleCheck = (e) => {
          if (e.target !== checkbox) checkbox.checked = !checkbox.checked;
          const checked = checkbox.checked;
          item.classList.toggle('is-checked', checked);
          const nameEl = item.querySelector('.bulba-mat-name');
          const countEl = item.querySelector('.bulba-mat-count');
          if (nameEl) nameEl.style.textDecoration = checked ? 'line-through' : 'none';
          if (nameEl) nameEl.style.opacity = checked ? '0.6' : '1';
          if (countEl) countEl.style.opacity = checked ? '0.6' : '1';
          
          checkState[bid] = checked;
          try {
            localStorage.setItem(checkKey, JSON.stringify(checkState));
          } catch (_) {}
        };
        item.addEventListener('click', toggleCheck);
        DOM.venusaur80MatList.appendChild(item);
      });
    }
  }

  function initVenusaur80ThreeEngine() {
    if (typeof THREE === 'undefined' || typeof VENUSAUR_80_VOXEL_DATA === 'undefined') return;
    if (!DOM.venusaur80_3dCanvas) return;

    const wrap = DOM.venusaur80_3dCanvas.parentElement;
    if (!wrap) return;
    const width = wrap.clientWidth || 800;
    const height = wrap.clientHeight || 560;

    const t = venusaur80State.three;
    if (t.isInit) {
      t.renderer.setSize(width, height);
      t.camera.aspect = width / height;
      t.camera.updateProjectionMatrix();
      setupBloxelizerStudioControls('venusaur80', t, VENUSAUR_80_VOXEL_DATA, DOM.venusaur80_3dCanvas);
      if (typeof t._updateDimensions === 'function') t._updateDimensions();
      requestThreeRender('venusaur80');
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 2000);
    camera.position.set(110, 80, 125);

    const renderer = new THREE.WebGLRenderer({
      canvas: DOM.venusaur80_3dCanvas,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.60);
    dirLight1.position.set(90, 150, 90);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xcbd5e1, 0.35);
    dirLight2.position.set(-90, 60, -90);
    scene.add(dirLight2);

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.panSpeed = 2.2;
      controls.target.set(0, 0, 0);
      controls.maxDistance = 600;
      controls.minDistance = 0.3;
    }

    const data = VENUSAUR_80_VOXEL_DATA;
    const totalCount = data.totalBlocks;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineTexture = createVoxelOutlineTexture();
    const material = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      roughness: 0.88,
      metalness: 0.0
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalCount);
    const ghostMaterial = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      transparent: true,
      opacity: 0.60,
      roughness: 0.88,
      metalness: 0.0,
      depthWrite: false
    });
    const ghostInstancedMesh = new THREE.InstancedMesh(geometry, ghostMaterial, totalCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let gi = 0; gi < totalCount; gi++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      ghostInstancedMesh.setMatrixAt(gi, dummy.matrix);
    }
    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostInstancedMesh);

    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    createStudioGridAndCenterMark(scene, data.dimensions, cx, cy, cz);

    const blockDataList = [];
    let idx = 0;

    data.layers.forEach((layer) => {
      const y = layer.layerIndex - 1;
      layer.blocks.forEach(([x, z, bid]) => {
        dummy.position.set(x - cx, y - cy, z - cz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();

        instancedMesh.setMatrixAt(idx, dummy.matrix);
        const pItem = data.palette[bid] || { color: '#f1f5f9' };
        color.set(pItem.color);
        instancedMesh.setColorAt(idx, color);
        ghostInstancedMesh.setColorAt(idx, color);

        blockDataList.push({
          index: idx,
          layerIndex: layer.layerIndex,
          defaultMatrix: dummy.matrix.clone(),
          posX: x - cx,
          posY: y - cy,
          posZ: z - cz
        });
        idx++;
      });
    });

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
    scene.add(instancedMesh);

    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    if (ghostInstancedMesh.instanceColor) ghostInstancedMesh.instanceColor.needsUpdate = true;

    t.isInit = true;
    t.scene = scene;
    t.camera = camera;
    t.renderer = renderer;
    t.controls = controls;
    t.instancedMesh = instancedMesh;
    t.ghostInstancedMesh = ghostInstancedMesh;
    t.blockDataList = blockDataList;

    if (controls) {
      controls.addEventListener('change', () => requestThreeRender('venusaur80'));
    }
    startThreeRendering('venusaur80');

    setupVoxelEditorIntegration('venusaur80', t, VENUSAUR_80_VOXEL_DATA, DOM.venusaur80_3dCanvas, () => renderVenusaur80Layer(venusaur80State.curLayer));
    setupBloxelizerStudioControls('venusaur80', t, VENUSAUR_80_VOXEL_DATA, DOM.venusaur80_3dCanvas);
    if (typeof t._updateDimensions === 'function') t._updateDimensions();

    window.addEventListener('resize', () => {
      if (!t.isInit || !DOM.venusaur80_3dCanvas) return;
      const curWrap = DOM.venusaur80_3dCanvas.parentElement;
      if (!curWrap) return;
      const nw = curWrap.clientWidth || 500;
      const nh = curWrap.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestThreeRender('venusaur80');
    });
  }

  function updateVenusaur803DSliceFilter() {
    const t = venusaur80State.three;
    if (!t || !t.isInit || !t.instancedMesh || !t.blockDataList || !t.blockDataList.length) return;

    const isSlice = (venusaur80State.curMode === 'slice');
    const curLayer = venusaur80State.curLayer;
    const isSingle = (t.layerFilterMode === 'single');
    const dummy = new THREE.Object3D();
    const cx = VENUSAUR_80_VOXEL_DATA.dimensions.width / 2;
    const cy = VENUSAUR_80_VOXEL_DATA.dimensions.height / 2;
    const cz = VENUSAUR_80_VOXEL_DATA.dimensions.length / 2;

    const minL = (t.minLayer !== undefined) ? t.minLayer : (isSingle ? curLayer : 1);
    const maxL = (t.maxLayer !== undefined) ? t.maxLayer : curLayer;
    const isGhost = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.ghostLayer);
    const hasGhostMesh = !!t.ghostInstancedMesh;
    const color = (typeof THREE !== 'undefined') ? new THREE.Color() : null;

    for (let i = 0; i < t.blockDataList.length; i++) {
      const item = t.blockDataList[i];
      const vx = Math.round(item.posX + cx);
      const vy = Math.round(item.posY + cy);
      const vz = Math.round(item.posZ + cz);
      const isDeleted = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getEffectiveBid('venusaur80', vx, vy, vz) === -1);

      const inRange = (item.layerIndex >= minL && item.layerIndex <= maxL);
      const isVisible = !isDeleted && (!isSlice || ((isSingle ? item.layerIndex === curLayer : item.layerIndex <= curLayer) && inRange));

      if (isVisible) {
        dummy.position.set(item.posX, item.posY, item.posZ);
        if (isGhost && hasGhostMesh && item.layerIndex === maxL) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);

          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);

          const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid('venusaur80', vx, vy, vz) : null;
          const pItem = (effBid !== null && VENUSAUR_80_VOXEL_DATA.palette[effBid])
            ? VENUSAUR_80_VOXEL_DATA.palette[effBid]
            : (item.bid && VENUSAUR_80_VOXEL_DATA.palette[item.bid])
              ? VENUSAUR_80_VOXEL_DATA.palette[item.bid]
              : { color: '#ffffff' };
          if (color) {
            color.set(pItem.color);
            t.ghostInstancedMesh.setColorAt(item.index, color);
          }
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
          if (hasGhostMesh) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          }
        }
      } else {
        dummy.position.set(item.posX, item.posY, item.posZ);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
        if (hasGhostMesh) {
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
        }
      }
    }
    t.instancedMesh.instanceMatrix.needsUpdate = true;
    if (hasGhostMesh) {
      t.ghostInstancedMesh.instanceMatrix.needsUpdate = true;
      if (t.ghostInstancedMesh.instanceColor) t.ghostInstancedMesh.instanceColor.needsUpdate = true;
    }

    if (t.dynamicAddedGroup && t.dynamicAddedGroup.children) {
      t.dynamicAddedGroup.children.forEach(mesh => {
        if (!mesh.userData) return;
        const ly = mesh.userData.layerIndex;
        const inR = (ly >= minL && ly <= maxL);
        const meshVis = (!isSlice || ((isSingle ? ly === curLayer : ly <= curLayer) && inR));
        mesh.visible = meshVis;
      });
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // 🌺 妙蛙花 (Venusaur #003) 80 層動態版建造切片指南與 3D 引擎實作
  // ═══════════════════════════════════════════════════════════════════
  function switchVenusaur80V23DMode(mode) {
    venusaur80V2State.curMode = mode;
    save3DState('venusaur80_v2', null, mode);
    if (venusaur80V2State.three && mode === 'full') {
      venusaur80V2State.three.isVlcActive = false;
    }
    if (DOM.btnVenusaur80V2ModeFull) {
      DOM.btnVenusaur80V2ModeFull.classList.toggle('active', mode === 'full');
    }
    if (DOM.btnVenusaur80V2ModeSlice) {
      DOM.btnVenusaur80V2ModeSlice.classList.toggle('active', mode === 'slice');
    }
    if (DOM.btnVenusaur80V2ModeSketchfab) {
      DOM.btnVenusaur80V2ModeSketchfab.classList.toggle('active', mode === 'sketchfab');
    }
    if (DOM.venusaur80_v2_3dCanvasWrap) {
      DOM.venusaur80_v2_3dCanvasWrap.style.display = (mode === 'sketchfab') ? 'none' : 'block';
    }
    if (DOM.venusaur80_v2_3dIframeWrap) {
      DOM.venusaur80_v2_3dIframeWrap.style.display = (mode === 'sketchfab') ? 'block' : 'none';
    }
    updateVenusaur80V23DSliceFilter();
    requestThreeRender('venusaur80_v2');
  }

  let _venusaur80V2LayerRaf = null;
  function setVenusaur80V2Layer(layerIndex, immediate = false) {
    if (typeof VENUSAUR_80_V2_VOXEL_DATA === 'undefined') return;
    const maxLayer = VENUSAUR_80_V2_VOXEL_DATA.layers.length;
    const target = Math.max(1, Math.min(maxLayer, layerIndex));
    venusaur80V2State.curLayer = target;
    save3DState('venusaur80_v2', target);
    if (DOM.venusaur80_v2LayerSlider) DOM.venusaur80_v2LayerSlider.value = target;
    if (DOM.venusaur80_v2LayerBadge) {
      DOM.venusaur80_v2LayerBadge.textContent = `第 ${target} / ${maxLayer} 層`;
    }
    if (venusaur80V2State.three && typeof venusaur80V2State.three._syncVLC === 'function') {
      venusaur80V2State.three._syncVLC(target);
    }
    const doRender = () => {
      renderVenusaur80V2Layer(target);
      updateVenusaur80V23DSliceFilter();
      requestThreeRender('venusaur80_v2');
    };
    if (immediate) {
      if (_venusaur80V2LayerRaf) { cancelAnimationFrame(_venusaur80V2LayerRaf); _venusaur80V2LayerRaf = null; }
      doRender();
    } else {
      if (_venusaur80V2LayerRaf) cancelAnimationFrame(_venusaur80V2LayerRaf);
      _venusaur80V2LayerRaf = requestAnimationFrame(() => {
        _venusaur80V2LayerRaf = null;
        doRender();
      });
    }
  }

  function renderVenusaur80V2Layer(layerIndex) {
    if (typeof VENUSAUR_80_V2_VOXEL_DATA === 'undefined') return;
    const data = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveVoxelData('venusaur80_v2') : VENUSAUR_80_V2_VOXEL_DATA;
    const layer = data.layers[layerIndex - 1];
    if (!layer) return;
    const curLayer = layerIndex;

    if (DOM.venusaur80_v2LayerBadge) {
      DOM.venusaur80_v2LayerBadge.textContent = `第 ${layerIndex} / ${data.layers.length} 層`;
    }
    const blockCount = layer.blocks.length;
    if (DOM.venusaur80_v2LayerBlockCount) {
      DOM.venusaur80_v2LayerBlockCount.textContent = `本層 ${blockCount.toLocaleString()} 顆`;
    }

    if (DOM.venusaur80_v2VoxelGrid) {
      DOM.venusaur80_v2VoxelGrid.innerHTML = '';
      if (blockCount === 0) {
        DOM.venusaur80_v2VoxelGrid.innerHTML = '<div class="bulba-empty-hint" style="color:#94a3b8;font-size:0.875rem;padding:2rem;">本層無方塊（可跳至下一層）</div>';
        if (DOM.venusaur80_v2DimTop) DOM.venusaur80_v2DimTop.style.display = 'none';
        if (DOM.venusaur80_v2DimRight) DOM.venusaur80_v2DimRight.style.display = 'none';
      } else {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        const blockMap = new Map();
        const xOccupied = new Set();
        const zOccupied = new Set();

        layer.blocks.forEach(([x, z, bid]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          blockMap.set(`${x},${z}`, bid);
          xOccupied.add(x);
          zOccupied.add(z);
        });

        // 幾何對稱展開
        if (typeof VoxelDeltaStore !== 'undefined') {
          const symBounds = VoxelDeltaStore.getCharBounds('venusaur80_v2');
          if (symBounds) {
            const symMinX = symBounds.sum - maxX;
            const symMaxX = symBounds.sum - minX;
            minX = Math.min(minX, symMinX);
            maxX = Math.max(maxX, symMaxX);
          }
        }

        const spanX = maxX - minX + 1;
        const spanZ = maxZ - minZ + 1;

        const xSegments = getVoxelAxisSegments(minX, maxX, xOccupied);
        const zSegments = getVoxelAxisSegments(minZ, maxZ, zOccupied);

        const parent = DOM.venusaur80_v2VoxelGrid.closest('.bulba-grid-container') || DOM.venusaur80_v2VoxelGrid.parentElement;
        const containerWidth = parent ? (parent.clientWidth || 800) : 800;
        const isMobile = window.innerWidth <= 768;

        let cellSize;
        if (isMobile) {
          const rightDimReserved = 28;
          const netWidth = containerWidth - 36 - rightDimReserved - (spanX - 1);
          cellSize = Math.max(2, Math.floor(netWidth / spanX));
          cellSize = Math.min(14, cellSize);
        } else {
          const cellByHeight = Math.floor((340 - 24 - (spanZ - 1)) / spanZ);
          const cellByWidth = Math.floor((containerWidth - 60 - 28 - (spanX - 1)) / spanX);
          cellSize = Math.min(cellByHeight, cellByWidth, 16);
          cellSize = Math.max(3, cellSize);
        }

        DOM.venusaur80_v2VoxelGrid.style.gap = '1px';
        DOM.venusaur80_v2VoxelGrid.style.gridTemplateColumns = `repeat(${spanX}, ${cellSize}px)`;

        const gridTotalWidth = spanX * cellSize + (spanX - 1) + 16;
        const gridTotalHeight = spanZ * cellSize + (spanZ - 1) + 16;
        renderDimTopSegments(DOM.venusaur80_v2DimTop, xSegments, cellSize, gridTotalWidth);
        renderDimRightSegments(DOM.venusaur80_v2DimRight, zSegments, cellSize, gridTotalHeight);

        const cellMap = new Map();
        DOM.venusaur80_v2VoxelGrid._cellMap = cellMap;
        const frag = document.createDocumentFragment();
        for (let z = minZ; z <= maxZ; z++) {
          for (let x = minX; x <= maxX; x++) {
            const bid = blockMap.get(`${x},${z}`);
            const cell = document.createElement('div');
            cellMap.set(`${x},${z}`, cell);
            cell.className = 'bulba-cell';
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
            cell.dataset.x = x;
            cell.dataset.z = z;
            cell.dataset.y = curLayer - 1;

            const coordKey = `${x},${curLayer - 1},${z}`;
            if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(coordKey)) {
              cell.classList.add('ve-cell-selected');
            }

            if (bid !== undefined) {
              const pItem = data.palette[bid] || { name: '方塊', color: '#00a8c8' };
              cell.style.backgroundColor = pItem.color;
              cell.style.border = '1px solid rgba(255, 255, 255, 0.85)';
              cell.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.35)';
              cell.dataset.name = pItem.name;
              cell.dataset.color = pItem.color;
              cell.dataset.coord = `X: ${x}, Z: ${z}`;
            } else {
              cell.style.backgroundColor = 'rgba(236, 72, 153, 0.03)';
              cell.style.border = '1px solid rgba(236, 72, 153, 0.08)';
            }
            frag.appendChild(cell);
          }
        }
        DOM.venusaur80_v2VoxelGrid.appendChild(frag);
        setupGridEventDelegation(DOM.venusaur80_v2VoxelGrid, 'venusaur80_v2', DOM.venusaur80_v2HoverTooltip, DOM.venusaur80_v2TooltipColor, DOM.venusaur80_v2TooltipText);
        appendSymmetryAxisLine(DOM.venusaur80_v2VoxelGrid, 'venusaur80_v2', minX, maxX, cellSize);

        const workspace = DOM.venusaur80_v2VoxelGrid.closest('.bulba-grid-workspace');
        if (workspace && parent && venusaur80V2State.zoom.panX === 0 && venusaur80V2State.zoom.panY === 0) {
          fitWorkspaceToContainer(workspace, parent, venusaur80V2State.zoom);
        } else if (workspace) {
          applyWorkspaceZoomPan(workspace, venusaur80V2State.zoom);
        }
      }
    }

    // 本層材料清單 (支援勾選追蹤狀態)
    if (DOM.venusaur80_v2MatList) {
      DOM.venusaur80_v2MatList.innerHTML = '';
      const matEntries = Object.entries(layer.materials);
      if (DOM.venusaur80_v2MatTypesCount) {
        DOM.venusaur80_v2MatTypesCount.textContent = `${matEntries.length} 種建材`;
      }
      matEntries.sort((a, b) => b[1] - a[1]);
      
      const checkKey = `pokopia_venusaur80_v2_layer_checks_L${layerIndex}`;
      let checkState = {};
      try {
        checkState = JSON.parse(localStorage.getItem(checkKey) || '{}');
      } catch (_) {}

      matEntries.forEach(([bid, count]) => {
        const pItem = data.palette[bid] || { name: '方塊', color: '#00a8c8' };
        const isChecked = !!checkState[bid];
        const item = document.createElement('div');
        item.className = `bulba-mat-item ${isChecked ? 'is-checked' : ''}`;
        item.style.cursor = 'pointer';
        item.innerHTML = `
          <input type="checkbox" class="mat-checkbox" ${isChecked ? 'checked' : ''} style="margin-right: 0.5rem; cursor: pointer;">
          <span class="bulba-mat-chip" style="background-color: ${pItem.color};"></span>
          <span class="bulba-mat-name" title="${pItem.name}" style="${isChecked ? 'text-decoration: line-through; opacity: 0.6;' : ''}">${pItem.name}</span>
          <span class="bulba-mat-count" style="${isChecked ? 'opacity: 0.6;' : ''}">×${count}</span>
        `;
        
        const checkbox = item.querySelector('.mat-checkbox');
        const toggleCheck = (e) => {
          if (e.target !== checkbox) checkbox.checked = !checkbox.checked;
          const checked = checkbox.checked;
          item.classList.toggle('is-checked', checked);
          const nameEl = item.querySelector('.bulba-mat-name');
          const countEl = item.querySelector('.bulba-mat-count');
          if (nameEl) nameEl.style.textDecoration = checked ? 'line-through' : 'none';
          if (nameEl) nameEl.style.opacity = checked ? '0.6' : '1';
          if (countEl) countEl.style.opacity = checked ? '0.6' : '1';
          
          checkState[bid] = checked;
          try {
            localStorage.setItem(checkKey, JSON.stringify(checkState));
          } catch (_) {}
        };
        item.addEventListener('click', toggleCheck);
        DOM.venusaur80_v2MatList.appendChild(item);
      });
    }
  }

  function initVenusaur80V2ThreeEngine() {
    if (typeof THREE === 'undefined' || typeof VENUSAUR_80_V2_VOXEL_DATA === 'undefined') return;
    if (!DOM.venusaur80_v2_3dCanvas) return;

    const wrap = DOM.venusaur80_v2_3dCanvas.parentElement;
    if (!wrap) return;
    const width = wrap.clientWidth || 800;
    const height = wrap.clientHeight || 560;

    const t = venusaur80V2State.three;
    if (t.isInit) {
      t.renderer.setSize(width, height);
      t.camera.aspect = width / height;
      t.camera.updateProjectionMatrix();
      setupBloxelizerStudioControls('venusaur80_v2', t, VENUSAUR_80_V2_VOXEL_DATA, DOM.venusaur80_v2_3dCanvas);
      if (typeof t._updateDimensions === 'function') t._updateDimensions();
      requestThreeRender('venusaur80_v2');
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 2000);
    camera.position.set(110, 80, 125);

    const renderer = new THREE.WebGLRenderer({
      canvas: DOM.venusaur80_v2_3dCanvas,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.60);
    dirLight1.position.set(90, 150, 90);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xcbd5e1, 0.35);
    dirLight2.position.set(-90, 60, -90);
    scene.add(dirLight2);

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.panSpeed = 2.2;
      controls.target.set(0, 0, 0);
      controls.maxDistance = 600;
      controls.minDistance = 0.3;
    }

    const data = VENUSAUR_80_V2_VOXEL_DATA;
    const totalCount = data.totalBlocks;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineTexture = createVoxelOutlineTexture();
    const material = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      roughness: 0.88,
      metalness: 0.0
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalCount);
    const ghostMaterial = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      transparent: true,
      opacity: 0.60,
      roughness: 0.88,
      metalness: 0.0,
      depthWrite: false
    });
    const ghostInstancedMesh = new THREE.InstancedMesh(geometry, ghostMaterial, totalCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let gi = 0; gi < totalCount; gi++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      ghostInstancedMesh.setMatrixAt(gi, dummy.matrix);
    }
    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostInstancedMesh);

    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    createStudioGridAndCenterMark(scene, data.dimensions, cx, cy, cz);

    const blockDataList = [];
    let idx = 0;

    data.layers.forEach((layer) => {
      const y = layer.layerIndex - 1;
      layer.blocks.forEach(([x, z, bid]) => {
        dummy.position.set(x - cx, y - cy, z - cz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();

        instancedMesh.setMatrixAt(idx, dummy.matrix);
        const pItem = data.palette[bid] || { color: '#f1f5f9' };
        color.set(pItem.color);
        instancedMesh.setColorAt(idx, color);
        ghostInstancedMesh.setColorAt(idx, color);

        blockDataList.push({
          index: idx,
          layerIndex: layer.layerIndex,
          defaultMatrix: dummy.matrix.clone(),
          posX: x - cx,
          posY: y - cy,
          posZ: z - cz
        });
        idx++;
      });
    });

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
    scene.add(instancedMesh);

    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    if (ghostInstancedMesh.instanceColor) ghostInstancedMesh.instanceColor.needsUpdate = true;

    t.isInit = true;
    t.scene = scene;
    t.camera = camera;
    t.renderer = renderer;
    t.controls = controls;
    t.instancedMesh = instancedMesh;
    t.ghostInstancedMesh = ghostInstancedMesh;
    t.blockDataList = blockDataList;

    if (controls) {
      controls.addEventListener('change', () => requestThreeRender('venusaur80_v2'));
    }
    startThreeRendering('venusaur80_v2');

    setupVoxelEditorIntegration('venusaur80_v2', t, VENUSAUR_80_V2_VOXEL_DATA, DOM.venusaur80_v2_3dCanvas, () => renderVenusaur80V2Layer(venusaur80V2State.curLayer));
    setupBloxelizerStudioControls('venusaur80_v2', t, VENUSAUR_80_V2_VOXEL_DATA, DOM.venusaur80_v2_3dCanvas);
    if (typeof t._updateDimensions === 'function') t._updateDimensions();

    window.addEventListener('resize', () => {
      if (!t.isInit || !DOM.venusaur80_v2_3dCanvas) return;
      const curWrap = DOM.venusaur80_v2_3dCanvas.parentElement;
      if (!curWrap) return;
      const nw = curWrap.clientWidth || 500;
      const nh = curWrap.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestThreeRender('venusaur80_v2');
    });
  }

  function updateVenusaur80V23DSliceFilter() {
    const t = venusaur80V2State.three;
    if (!t || !t.isInit || !t.instancedMesh || !t.blockDataList || !t.blockDataList.length) return;

    const isSlice = (venusaur80V2State.curMode === 'slice');
    const curLayer = venusaur80V2State.curLayer;
    const isSingle = (t.layerFilterMode === 'single');
    const dummy = new THREE.Object3D();
    const cx = VENUSAUR_80_V2_VOXEL_DATA.dimensions.width / 2;
    const cy = VENUSAUR_80_V2_VOXEL_DATA.dimensions.height / 2;
    const cz = VENUSAUR_80_V2_VOXEL_DATA.dimensions.length / 2;

    const minL = (t.minLayer !== undefined) ? t.minLayer : (isSingle ? curLayer : 1);
    const maxL = (t.maxLayer !== undefined) ? t.maxLayer : curLayer;
    const isGhost = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.ghostLayer);
    const hasGhostMesh = !!t.ghostInstancedMesh;
    const color = (typeof THREE !== 'undefined') ? new THREE.Color() : null;

    for (let i = 0; i < t.blockDataList.length; i++) {
      const item = t.blockDataList[i];
      const vx = Math.round(item.posX + cx);
      const vy = Math.round(item.posY + cy);
      const vz = Math.round(item.posZ + cz);
      const isDeleted = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getEffectiveBid('venusaur80_v2', vx, vy, vz) === -1);

      const inRange = (item.layerIndex >= minL && item.layerIndex <= maxL);
      const isVisible = !isDeleted && (!isSlice || ((isSingle ? item.layerIndex === curLayer : item.layerIndex <= curLayer) && inRange));

      if (isVisible) {
        dummy.position.set(item.posX, item.posY, item.posZ);
        if (isGhost && hasGhostMesh && item.layerIndex === maxL) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);

          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);

          const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid('venusaur80_v2', vx, vy, vz) : null;
          const pItem = (effBid !== null && VENUSAUR_80_V2_VOXEL_DATA.palette[effBid])
            ? VENUSAUR_80_V2_VOXEL_DATA.palette[effBid]
            : (item.bid && VENUSAUR_80_V2_VOXEL_DATA.palette[item.bid])
              ? VENUSAUR_80_V2_VOXEL_DATA.palette[item.bid]
              : { color: '#ffffff' };
          if (color) {
            color.set(pItem.color);
            t.ghostInstancedMesh.setColorAt(item.index, color);
          }
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
          if (hasGhostMesh) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          }
        }
      } else {
        dummy.position.set(item.posX, item.posY, item.posZ);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
        if (hasGhostMesh) {
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
        }
      }
    }
    t.instancedMesh.instanceMatrix.needsUpdate = true;
    if (hasGhostMesh) {
      t.ghostInstancedMesh.instanceMatrix.needsUpdate = true;
      if (t.ghostInstancedMesh.instanceColor) t.ghostInstancedMesh.instanceColor.needsUpdate = true;
    }

    if (t.dynamicAddedGroup && t.dynamicAddedGroup.children) {
      t.dynamicAddedGroup.children.forEach(mesh => {
        if (!mesh.userData) return;
        const ly = mesh.userData.layerIndex;
        const inR = (ly >= minL && ly <= maxL);
        const meshVis = (!isSlice || ((isSingle ? ly === curLayer : ly <= curLayer) && inR));
        mesh.visible = meshVis;
      });
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // 🌺 妙蛙花 (Venusaur #003) 100 層建造切片指南與 3D 引擎實作
  // ═══════════════════════════════════════════════════════════════════
  function switchVenusaur3DMode(mode) {
    venusaurState.curMode = mode;
    save3DState('venusaur', null, mode);
    if (venusaurState.three && mode === 'full') {
      venusaurState.three.isVlcActive = false;
    }
    if (DOM.btnVenusaurModeFull) {
      DOM.btnVenusaurModeFull.classList.toggle('active', mode === 'full');
    }
    if (DOM.btnVenusaurModeSlice) {
      DOM.btnVenusaurModeSlice.classList.toggle('active', mode === 'slice');
    }
    if (DOM.btnVenusaurModeSketchfab) {
      DOM.btnVenusaurModeSketchfab.classList.toggle('active', mode === 'sketchfab');
    }

    if (mode === 'sketchfab') {
      if (DOM.venusaur3dCanvasWrap) DOM.venusaur3dCanvasWrap.style.display = 'none';
      if (DOM.venusaur3dIframeWrap) DOM.venusaur3dIframeWrap.classList.add('active');
      if (DOM.venusaurSliceCard) DOM.venusaurSliceCard.style.display = 'block';
      renderVenusaurLayer(venusaurState.curLayer);
    } else {
      if (DOM.venusaur3dCanvasWrap) DOM.venusaur3dCanvasWrap.style.display = 'block';
      if (DOM.venusaur3dIframeWrap) DOM.venusaur3dIframeWrap.classList.remove('active');
      if (DOM.venusaurSliceCard) DOM.venusaurSliceCard.style.display = 'block';
      updateVenusaur3DSliceFilter();
      requestThreeRender('venusaur');
    }
  }

  let _venusaurLayerRaf = null;
  function setVenusaurLayer(layerIndex, immediate = false) {
    if (typeof VENUSAUR_VOXEL_DATA === 'undefined') return;
    const maxLayer = VENUSAUR_VOXEL_DATA.layers.length;
    const target = Math.max(1, Math.min(maxLayer, layerIndex));
    venusaurState.curLayer = target;
    save3DState('venusaur', target);
    if (DOM.venusaurLayerSlider) DOM.venusaurLayerSlider.value = target;
    if (DOM.venusaurLayerBadge) {
      DOM.venusaurLayerBadge.textContent = `第 ${target} / ${maxLayer} 層`;
    }
    if (venusaurState.three && typeof venusaurState.three._syncVLC === 'function') {
      venusaurState.three._syncVLC(target);
    }
    const doRender = () => {
      renderVenusaurLayer(target);
      updateVenusaur3DSliceFilter();
      requestThreeRender('venusaur');
    };
    if (immediate) {
      if (_venusaurLayerRaf) { cancelAnimationFrame(_venusaurLayerRaf); _venusaurLayerRaf = null; }
      doRender();
    } else {
      if (_venusaurLayerRaf) cancelAnimationFrame(_venusaurLayerRaf);
      _venusaurLayerRaf = requestAnimationFrame(() => {
        _venusaurLayerRaf = null;
        doRender();
      });
    }
  }

  function renderVenusaurLayer(layerIndex) {
    if (typeof VENUSAUR_VOXEL_DATA === 'undefined') return;
    const data = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveVoxelData('venusaur') : VENUSAUR_VOXEL_DATA;
    const layer = data.layers[layerIndex - 1];
    if (!layer) return;
    const curLayer = layerIndex;

    if (DOM.venusaurLayerBadge) {
      DOM.venusaurLayerBadge.textContent = `第 ${layerIndex} / ${data.layers.length} 層`;
    }
    const blockCount = layer.blocks.length;
    if (DOM.venusaurLayerBlockCount) {
      DOM.venusaurLayerBlockCount.textContent = `本層 ${blockCount.toLocaleString()} 顆`;
    }

    if (DOM.venusaurVoxelGrid) {
      DOM.venusaurVoxelGrid.innerHTML = '';
      if (blockCount === 0) {
        DOM.venusaurVoxelGrid.innerHTML = '<div class="bulba-empty-hint" style="color:#94a3b8;font-size:0.875rem;padding:2rem;">本層無方塊（可跳至下一層）</div>';
        if (DOM.venusaurDimTop) DOM.venusaurDimTop.style.display = 'none';
        if (DOM.venusaurDimRight) DOM.venusaurDimRight.style.display = 'none';
      } else {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        const blockMap = new Map();
        const xOccupied = new Set();
        const zOccupied = new Set();

        layer.blocks.forEach(([x, z, bid]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          blockMap.set(`${x},${z}`, bid);
          xOccupied.add(x);
          zOccupied.add(z);
        });

        // 幾何對稱展開：確保任何方塊的對稱側點位皆有底格，對稱提示 100% 顯現
        if (typeof VoxelDeltaStore !== 'undefined') {
          const symBounds = VoxelDeltaStore.getCharBounds('venusaur');
          if (symBounds) {
            const symMinX = symBounds.sum - maxX;
            const symMaxX = symBounds.sum - minX;
            minX = Math.min(minX, symMinX);
            maxX = Math.max(maxX, symMaxX);
          }
        }

        const spanX = maxX - minX + 1;
        const spanZ = maxZ - minZ + 1;

        const xSegments = getVoxelAxisSegments(minX, maxX, xOccupied);
        const zSegments = getVoxelAxisSegments(minZ, maxZ, zOccupied);

        const parent = DOM.venusaurVoxelGrid.closest('.bulba-grid-container') || DOM.venusaurVoxelGrid.parentElement;
        const containerWidth = parent ? (parent.clientWidth || 800) : 800;
        const isMobile = window.innerWidth <= 768;

        let cellSize;
        if (isMobile) {
          const rightDimReserved = 28;
          const netWidth = containerWidth - 36 - rightDimReserved - (spanX - 1);
          cellSize = Math.max(2, Math.floor(netWidth / spanX));
          cellSize = Math.min(14, cellSize);
        } else {
          const cellByHeight = Math.floor((340 - 24 - (spanZ - 1)) / spanZ);
          const cellByWidth = Math.floor((containerWidth - 60 - 28 - (spanX - 1)) / spanX);
          cellSize = Math.min(cellByHeight, cellByWidth, 16);
          cellSize = Math.max(3, cellSize);
        }

        DOM.venusaurVoxelGrid.style.gap = '1px';
        DOM.venusaurVoxelGrid.style.gridTemplateColumns = `repeat(${spanX}, ${cellSize}px)`;

        const gridTotalWidth = spanX * cellSize + (spanX - 1) + 16;
        const gridTotalHeight = spanZ * cellSize + (spanZ - 1) + 16;
        renderDimTopSegments(DOM.venusaurDimTop, xSegments, cellSize, gridTotalWidth);
        renderDimRightSegments(DOM.venusaurDimRight, zSegments, cellSize, gridTotalHeight);

        const cellMap = new Map();
        DOM.venusaurVoxelGrid._cellMap = cellMap;
        const frag = document.createDocumentFragment();
        for (let z = minZ; z <= maxZ; z++) {
          for (let x = minX; x <= maxX; x++) {
            const bid = blockMap.get(`${x},${z}`);
            const cell = document.createElement('div');
            cellMap.set(`${x},${z}`, cell);
            cell.className = 'bulba-cell';
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;
            cell.dataset.x = x;
            cell.dataset.z = z;
            cell.dataset.y = curLayer - 1;

            const coordKey = `${x},${curLayer - 1},${z}`;
            if (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state.selectedVoxels && VoxelDeltaStore.state.selectedVoxels.has(coordKey)) {
              cell.classList.add('ve-cell-selected');
            }

            if (bid !== undefined) {
              const pItem = data.palette[bid] || { name: '方塊', color: '#00a8c8' };
              cell.style.backgroundColor = pItem.color;
              cell.style.border = '1px solid rgba(255, 255, 255, 0.85)';
              cell.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.35)';
              cell.dataset.name = pItem.name;
              cell.dataset.color = pItem.color;
              cell.dataset.coord = `X: ${x}, Z: ${z}`;
            } else {
              cell.style.backgroundColor = 'rgba(236, 72, 153, 0.03)';
              cell.style.border = '1px solid rgba(236, 72, 153, 0.08)';
            }
            frag.appendChild(cell);
          }
        }
        DOM.venusaurVoxelGrid.appendChild(frag);
        setupGridEventDelegation(DOM.venusaurVoxelGrid, 'venusaur', DOM.venusaurHoverTooltip, DOM.venusaurTooltipColor, DOM.venusaurTooltipText);
        appendSymmetryAxisLine(DOM.venusaurVoxelGrid, 'venusaur', minX, maxX, cellSize);

        const workspace = DOM.venusaurVoxelGrid.closest('.bulba-grid-workspace');
        if (workspace && parent && venusaurState.zoom.panX === 0 && venusaurState.zoom.panY === 0) {
          fitWorkspaceToContainer(workspace, parent, venusaurState.zoom);
        } else {
          applyWorkspaceZoomPan(workspace, venusaurState.zoom);
        }
      }
    }

    // 本層材料清單 (支援勾選追蹤狀態)
    if (DOM.venusaurMatList) {
      DOM.venusaurMatList.innerHTML = '';
      const matEntries = Object.entries(layer.materials);
      if (DOM.venusaurMatTypesCount) {
        DOM.venusaurMatTypesCount.textContent = `${matEntries.length} 種建材`;
      }
      matEntries.sort((a, b) => b[1] - a[1]);
      
      const checkKey = `pokopia_venusaur_layer_checks_L${layerIndex}`;
      let checkState = {};
      try {
        checkState = JSON.parse(localStorage.getItem(checkKey) || '{}');
      } catch (_) {}

      matEntries.forEach(([bid, count]) => {
        const pItem = data.palette[bid] || { name: '方塊', color: '#00a8c8' };
        const isChecked = !!checkState[bid];
        const item = document.createElement('div');
        item.className = `bulba-mat-item ${isChecked ? 'is-checked' : ''}`;
        item.style.cursor = 'pointer';
        item.innerHTML = `
          <input type="checkbox" class="mat-checkbox" ${isChecked ? 'checked' : ''} style="margin-right: 0.5rem; cursor: pointer;">
          <span class="bulba-mat-chip" style="background-color: ${pItem.color};"></span>
          <span class="bulba-mat-name" title="${pItem.name}" style="${isChecked ? 'text-decoration: line-through; opacity: 0.6;' : ''}">${pItem.name}</span>
          <span class="bulba-mat-count" style="${isChecked ? 'opacity: 0.6;' : ''}">×${count}</span>
        `;
        
        const checkbox = item.querySelector('.mat-checkbox');
        const toggleCheck = (e) => {
          if (e.target !== checkbox) checkbox.checked = !checkbox.checked;
          const checked = checkbox.checked;
          item.classList.toggle('is-checked', checked);
          const nameEl = item.querySelector('.bulba-mat-name');
          const countEl = item.querySelector('.bulba-mat-count');
          if (nameEl) nameEl.style.textDecoration = checked ? 'line-through' : 'none';
          if (nameEl) nameEl.style.opacity = checked ? '0.6' : '1';
          if (countEl) countEl.style.opacity = checked ? '0.6' : '1';
          
          checkState[bid] = checked;
          try {
            localStorage.setItem(checkKey, JSON.stringify(checkState));
          } catch (_) {}
        };
        item.addEventListener('click', toggleCheck);
        DOM.venusaurMatList.appendChild(item);
      });
    }
  }

  function initVenusaurThreeEngine() {
    if (typeof THREE === 'undefined' || typeof VENUSAUR_VOXEL_DATA === 'undefined') return;
    if (!DOM.venusaur3dCanvas) return;

    const wrap = DOM.venusaur3dCanvas.parentElement;
    if (!wrap) return;
    const width = wrap.clientWidth || 800;
    const height = wrap.clientHeight || 560;

    const t = venusaurState.three;
    if (t.isInit) {
      t.renderer.setSize(width, height);
      t.camera.aspect = width / height;
      t.camera.updateProjectionMatrix();
      setupBloxelizerStudioControls('venusaur', t, VENUSAUR_VOXEL_DATA, DOM.venusaur3dCanvas);
      if (typeof t._updateDimensions === 'function') t._updateDimensions();
      requestThreeRender('venusaur');
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 2000);
    camera.position.set(135, 95, 155);

    const renderer = new THREE.WebGLRenderer({
      canvas: DOM.venusaur3dCanvas,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.60);
    dirLight1.position.set(90, 150, 90);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xcbd5e1, 0.35);
    dirLight2.position.set(-90, 60, -90);
    scene.add(dirLight2);

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.panSpeed = 2.2;
      controls.target.set(0, 0, 0);
      controls.maxDistance = 650;
      controls.minDistance = 0.3;
    }

    const data = VENUSAUR_VOXEL_DATA;
    const totalCount = data.totalBlocks;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineTexture = createVoxelOutlineTexture();
    const material = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      roughness: 0.88,
      metalness: 0.0
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalCount);
    const ghostMaterial = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      transparent: true,
      opacity: 0.60,
      roughness: 0.88,
      metalness: 0.0,
      depthWrite: false
    });
    const ghostInstancedMesh = new THREE.InstancedMesh(geometry, ghostMaterial, totalCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let gi = 0; gi < totalCount; gi++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      ghostInstancedMesh.setMatrixAt(gi, dummy.matrix);
    }
    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostInstancedMesh);

    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    createStudioGridAndCenterMark(scene, data.dimensions, cx, cy, cz);

    const blockDataList = [];
    let idx = 0;

    data.layers.forEach((layer) => {
      const y = layer.layerIndex - 1;
      layer.blocks.forEach(([x, z, bid]) => {
        dummy.position.set(x - cx, y - cy, z - cz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();

        instancedMesh.setMatrixAt(idx, dummy.matrix);
        const pItem = data.palette[bid] || { color: '#00a8c8' };
        color.set(pItem.color);
        instancedMesh.setColorAt(idx, color);
        ghostInstancedMesh.setColorAt(idx, color);

        blockDataList.push({
          index: idx,
          layerIndex: layer.layerIndex,
          defaultMatrix: dummy.matrix.clone(),
          posX: x - cx,
          posY: y - cy,
          posZ: z - cz,
          bid: bid
        });
        idx++;
      });
    });

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
    scene.add(instancedMesh);

    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    if (ghostInstancedMesh.instanceColor) ghostInstancedMesh.instanceColor.needsUpdate = true;

    t.isInit = true;
    t.scene = scene;
    t.camera = camera;
    t.renderer = renderer;
    t.controls = controls;
    t.instancedMesh = instancedMesh;
    t.ghostInstancedMesh = ghostInstancedMesh;
    t.blockDataList = blockDataList;

    if (controls) {
      controls.addEventListener('change', () => requestThreeRender('venusaur'));
    }
    startThreeRendering('venusaur');

    setupVoxelEditorIntegration('venusaur', t, VENUSAUR_VOXEL_DATA, DOM.venusaur3dCanvas, () => renderVenusaurLayer(venusaurState.curLayer));
    setupBloxelizerStudioControls('venusaur', t, VENUSAUR_VOXEL_DATA, DOM.venusaur3dCanvas);
    if (typeof t._updateDimensions === 'function') t._updateDimensions();

    window.addEventListener('resize', () => {
      if (!t.isInit || !DOM.venusaur3dCanvas) return;
      const curWrap = DOM.venusaur3dCanvas.parentElement;
      if (!curWrap) return;
      const nw = curWrap.clientWidth || 500;
      const nh = curWrap.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestThreeRender('venusaur');
    });
  }

  function updateVenusaur3DSliceFilter() {
    const t = venusaurState.three;
    if (!t || !t.isInit || !t.instancedMesh || !t.blockDataList || !t.blockDataList.length) return;

    const isSlice = (venusaurState.curMode === 'slice');
    const curLayer = venusaurState.curLayer;
    const isSingle = (t.layerFilterMode === 'single');
    const dummy = new THREE.Object3D();
    const cx = VENUSAUR_VOXEL_DATA.dimensions.width / 2;
    const cy = VENUSAUR_VOXEL_DATA.dimensions.height / 2;
    const cz = VENUSAUR_VOXEL_DATA.dimensions.length / 2;

    const minL = (t.minLayer !== undefined) ? t.minLayer : (isSingle ? curLayer : 1);
    const maxL = (t.maxLayer !== undefined) ? t.maxLayer : curLayer;
    const isGhost = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.ghostLayer);
    const hasGhostMesh = !!t.ghostInstancedMesh;
    const color = (typeof THREE !== 'undefined') ? new THREE.Color() : null;

    for (let i = 0; i < t.blockDataList.length; i++) {
      const item = t.blockDataList[i];
      const vx = Math.round(item.posX + cx);
      const vy = Math.round(item.posY + cy);
      const vz = Math.round(item.posZ + cz);
      const isDeleted = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getEffectiveBid('venusaur', vx, vy, vz) === -1);

      const inRange = (item.layerIndex >= minL && item.layerIndex <= maxL);
      const isVisible = !isDeleted && (!isSlice || ((isSingle ? item.layerIndex === curLayer : item.layerIndex <= curLayer) && inRange));

      if (isVisible) {
        dummy.position.set(item.posX, item.posY, item.posZ);
        if (isGhost && hasGhostMesh && item.layerIndex === maxL) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);

          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid('venusaur', vx, vy, vz) : item.bid;
          const finalBid = (effBid !== -1 && effBid !== undefined) ? effBid : item.bid;
          const pItem = (VENUSAUR_VOXEL_DATA.palette && VENUSAUR_VOXEL_DATA.palette[finalBid]) ? VENUSAUR_VOXEL_DATA.palette[finalBid] : (VENUSAUR_VOXEL_DATA.palette[item.bid] || { color: '#00a8c8' });
          if (color) {
            color.set(pItem.color);
            t.ghostInstancedMesh.setColorAt(item.index, color);
          }
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
          if (hasGhostMesh) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          }
        }
      } else {
        dummy.position.set(item.posX, item.posY, item.posZ);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
        if (hasGhostMesh) {
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
        }
      }
    }
    t.instancedMesh.instanceMatrix.needsUpdate = true;
    if (hasGhostMesh) {
      t.ghostInstancedMesh.instanceMatrix.needsUpdate = true;
      if (t.ghostInstancedMesh.instanceColor) t.ghostInstancedMesh.instanceColor.needsUpdate = true;
    }

    if (t.dynamicAddedGroup && t.dynamicAddedGroup.children) {
      t.dynamicAddedGroup.children.forEach(cube => {
        if (!cube.userData || !cube.userData.isDynamic) return;
        const cubeLayer = cube.userData.voxelY + 1;
        const inRange = (cubeLayer >= minL && cubeLayer <= maxL);
        const hide = isSlice && !(inRange && (isSingle ? cubeLayer === curLayer : cubeLayer <= curLayer));
        cube.scale.set(hide ? 0 : 1, hide ? 0 : 1, hide ? 0 : 1);
        cube.visible = !hide;
        if (cube.material) {
          if (isGhost && cubeLayer === maxL && !hide) {
            cube.material.transparent = true;
            cube.material.opacity = 0.60;
            cube.material.depthWrite = false;
          } else {
            cube.material.transparent = false;
            cube.material.opacity = 1.0;
            cube.material.depthWrite = true;
          }
        }
      });
    }

    requestThreeRender('venusaur');
  }

  // ═══════════════════════════════════════════════════════════════════
  // 巴斯光年 (45層氣球版) 3D 建造工作台引擎
  // ═══════════════════════════════════════════════════════════════════
  function switchBuzzBalloon3DMode(mode) {
    buzzBalloonState.curMode = mode;
    save3DState('buzz_balloon', null, mode);
    if (buzzBalloonState.three && mode === 'full') {
      buzzBalloonState.three.isVlcActive = false;
    }
    if (DOM.btnBuzzBalloonModeFull) {
      DOM.btnBuzzBalloonModeFull.classList.toggle('active', mode === 'full');
    }
    if (DOM.btnBuzzBalloonModeSlice) {
      DOM.btnBuzzBalloonModeSlice.classList.toggle('active', mode === 'slice');
    }
    if (DOM.btnBuzzBalloonModeSketchfab) {
      DOM.btnBuzzBalloonModeSketchfab.classList.toggle('active', mode === 'sketchfab');
    }
    if (DOM.buzz_balloon_3dCanvasWrap) {
      DOM.buzz_balloon_3dCanvasWrap.style.display = (mode === 'sketchfab') ? 'none' : 'block';
    }
    if (DOM.buzz_balloon_3dIframeWrap) {
      DOM.buzz_balloon_3dIframeWrap.style.display = (mode === 'sketchfab') ? 'block' : 'none';
    }
    updateBuzzBalloon3DSliceFilter();
    requestThreeRender('buzz_balloon');
  }

  let _buzzBalloonLayerRaf = null;
  function setBuzzBalloonLayer(layerIndex, immediate = false) {
    if (typeof BUZZ_BALLOON_VOXEL_DATA === 'undefined') return;
    const maxLayer = BUZZ_BALLOON_VOXEL_DATA.layers.length;
    const target = Math.max(1, Math.min(maxLayer, layerIndex));
    buzzBalloonState.curLayer = target;
    save3DState('buzz_balloon', target);
    if (DOM.buzz_balloonLayerSlider) DOM.buzz_balloonLayerSlider.value = target;
    if (DOM.buzz_balloonLayerBadge) {
      DOM.buzz_balloonLayerBadge.textContent = `第 ${target} / ${maxLayer} 層`;
    }
    if (buzzBalloonState.three && typeof buzzBalloonState.three._syncVLC === 'function') {
      buzzBalloonState.three._syncVLC(target);
    }
    const doRender = () => {
      renderBuzzBalloonLayer(target);
      updateBuzzBalloon3DSliceFilter();
      requestThreeRender('buzz_balloon');
    };
    if (immediate) {
      if (_buzzBalloonLayerRaf) { cancelAnimationFrame(_buzzBalloonLayerRaf); _buzzBalloonLayerRaf = null; }
      doRender();
    } else {
      if (_buzzBalloonLayerRaf) cancelAnimationFrame(_buzzBalloonLayerRaf);
      _buzzBalloonLayerRaf = requestAnimationFrame(() => {
        _buzzBalloonLayerRaf = null;
        doRender();
      });
    }
  }

  function renderBuzzBalloonLayer(layerIndex) {
    if (typeof BUZZ_BALLOON_VOXEL_DATA === 'undefined') return;
    const data = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveVoxelData('buzz_balloon') : BUZZ_BALLOON_VOXEL_DATA;
    const layer = data.layers[layerIndex - 1];
    if (!layer) return;

    if (DOM.buzz_balloonLayerBadge) {
      DOM.buzz_balloonLayerBadge.textContent = `第 ${layerIndex} / ${data.layers.length} 層`;
    }
    const blockCount = layer.blocks.length;
    if (DOM.buzz_balloonLayerBlockCount) {
      DOM.buzz_balloonLayerBlockCount.textContent = `本層 ${blockCount.toLocaleString()} 顆`;
    }

    if (DOM.buzz_balloonVoxelGrid) {
      DOM.buzz_balloonVoxelGrid.innerHTML = '';
      if (blockCount === 0) {
        DOM.buzz_balloonVoxelGrid.innerHTML = '<div class="bulba-empty-hint" style="color:#94a3b8;font-size:0.875rem;padding:2rem;">本層無方塊（可跳至下一層）</div>';
        if (DOM.buzz_balloonDimTop) DOM.buzz_balloonDimTop.style.display = 'none';
        if (DOM.buzz_balloonDimRight) DOM.buzz_balloonDimRight.style.display = 'none';
      } else {
        let minX = Infinity, maxX = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        const blockMap = new Map();
        const xOccupied = new Set();
        const zOccupied = new Set();

        layer.blocks.forEach(([x, z, bid]) => {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (z < minZ) minZ = z;
          if (z > maxZ) maxZ = z;
          blockMap.set(`${x},${z}`, bid);
          xOccupied.add(x);
          zOccupied.add(z);
        });

        // 幾何對稱展開
        if (typeof VoxelDeltaStore !== 'undefined') {
          const symBounds = VoxelDeltaStore.getCharBounds('buzz_balloon');
          if (symBounds) {
            const symMinX = symBounds.sum - maxX;
            const symMaxX = symBounds.sum - minX;
            minX = Math.min(minX, symMinX);
            maxX = Math.max(maxX, symMaxX);
          }
        }

        const spanX = maxX - minX + 1;
        const spanZ = maxZ - minZ + 1;

        const xSegments = getVoxelAxisSegments(minX, maxX, xOccupied);
        const zSegments = getVoxelAxisSegments(minZ, maxZ, zOccupied);

        const parent = DOM.buzz_balloonVoxelGrid.closest('.bulba-grid-container') || DOM.buzz_balloonVoxelGrid.parentElement;
        const containerWidth = parent ? (parent.clientWidth || 800) : 800;
        const isMobile = window.innerWidth <= 768;
        const availableWidth = isMobile ? (containerWidth - 20) : (containerWidth - 48);

        const calculatedCellSize = Math.floor((availableWidth - spanX) / spanX);
        const maxCellSize = isMobile ? 36 : 48;
        const cellSize = Math.max(16, Math.min(maxCellSize, calculatedCellSize));

        const gridTotalWidth = spanX * cellSize + (spanX - 1);
        const gridTotalHeight = spanZ * cellSize + (spanZ - 1);

        DOM.buzz_balloonVoxelGrid.style.width = `${gridTotalWidth}px`;
        DOM.buzz_balloonVoxelGrid.style.height = `${gridTotalHeight}px`;
        DOM.buzz_balloonVoxelGrid.style.gap = '1px';
        DOM.buzz_balloonVoxelGrid.style.gridTemplateColumns = `repeat(${spanX}, ${cellSize}px)`;
        DOM.buzz_balloonVoxelGrid.style.gridTemplateRows = `repeat(${spanZ}, ${cellSize}px)`;

        renderDimTopSegments(DOM.buzz_balloonDimTop, xSegments, cellSize, gridTotalWidth);
        renderDimRightSegments(DOM.buzz_balloonDimRight, zSegments, cellSize, gridTotalHeight);

        const frag = document.createDocumentFragment();
        const cellMap = {};

        for (let z = minZ; z <= maxZ; z++) {
          for (let x = minX; x <= maxX; x++) {
            const cell = document.createElement('div');
            cell.className = 'bulba-voxel-cell';
            cell.style.width = `${cellSize}px`;
            cell.style.height = `${cellSize}px`;

            const key = `${x},${z}`;
            const bid = blockMap.get(key);

            if (bid !== undefined) {
              const pal = data.palette[String(bid)];
              if (pal) {
                cell.style.backgroundColor = pal.color;
                cell.classList.add('has-voxel');
                cell.dataset.x = x;
                cell.dataset.z = z;
                cell.dataset.bid = bid;
                cell.dataset.name = pal.name || '方塊';
                cell.dataset.char = 'buzz_balloon';
                cellMap[key] = cell;
              }
            } else {
              cell.classList.add('empty-voxel');
              cell.dataset.x = x;
              cell.dataset.z = z;
              cell.dataset.char = 'buzz_balloon';
              cellMap[key] = cell;
            }
            frag.appendChild(cell);
          }
        }
        DOM.buzz_balloonVoxelGrid._cellMap = cellMap;
        DOM.buzz_balloonVoxelGrid.appendChild(frag);
        setupGridEventDelegation(DOM.buzz_balloonVoxelGrid, 'buzz_balloon', DOM.buzz_balloonHoverTooltip, DOM.buzz_balloonTooltipColor, DOM.buzz_balloonTooltipText);
        appendSymmetryAxisLine(DOM.buzz_balloonVoxelGrid, 'buzz_balloon', minX, maxX, cellSize);

        const workspace = DOM.buzz_balloonVoxelGrid.closest('.bulba-grid-workspace');
        if (workspace) {
          workspace.style.width = `${gridTotalWidth + 50}px`;
          workspace.style.height = `${gridTotalHeight + 40}px`;
        }
      }
    }

    if (DOM.buzz_balloonMatList) {
      DOM.buzz_balloonMatList.innerHTML = '';
      const matEntries = Object.entries(layer.materials || {});
      if (DOM.buzz_balloonMatTypesCount) {
        DOM.buzz_balloonMatTypesCount.textContent = `${matEntries.length} 種建材`;
      }

      const checkKey = `pokopia_buzz_balloon_layer_checks_L${layerIndex}`;
      let savedChecks = {};
      try {
        savedChecks = JSON.parse(localStorage.getItem(checkKey) || '{}');
      } catch (_) {}

      matEntries.forEach(([bid, count]) => {
        const pal = data.palette[bid];
        if (!pal) return;
        const item = document.createElement('div');
        item.className = 'bulba-mat-item';
        const isChecked = !!savedChecks[bid];
        if (isChecked) item.classList.add('checked');

        const swatch = document.createElement('span');
        swatch.className = 'bulba-mat-swatch';
        swatch.style.backgroundColor = pal.color;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'bulba-mat-name';
        nameSpan.textContent = pal.name || `材質 #${bid}`;

        const countSpan = document.createElement('span');
        countSpan.className = 'bulba-mat-count';
        countSpan.textContent = `× ${count}`;

        const checkIcon = document.createElement('span');
        checkIcon.className = 'bulba-mat-check';
        checkIcon.textContent = isChecked ? '✔' : '○';

        item.appendChild(swatch);
        item.appendChild(nameSpan);
        item.appendChild(countSpan);
        item.appendChild(checkIcon);

        item.addEventListener('click', () => {
          const nowChecked = !item.classList.contains('checked');
          item.classList.toggle('checked', nowChecked);
          checkIcon.textContent = nowChecked ? '✔' : '○';
          savedChecks[bid] = nowChecked;
          try {
            localStorage.setItem(checkKey, JSON.stringify(savedChecks));
          } catch (_) {}
        });

        DOM.buzz_balloonMatList.appendChild(item);
      });
    }
  }

  function initBuzzBalloonThreeEngine() {
    if (typeof THREE === 'undefined' || typeof BUZZ_BALLOON_VOXEL_DATA === 'undefined') return;
    if (!DOM.buzz_balloon_3dCanvas) return;

    const wrap = DOM.buzz_balloon_3dCanvas.parentElement;
    if (!wrap) return;
    const width = wrap.clientWidth || 800;
    const height = wrap.clientHeight || 560;

    const t = buzzBalloonState.three;
    if (t.isInit) {
      t.renderer.setSize(width, height);
      t.camera.aspect = width / height;
      t.camera.updateProjectionMatrix();
      setupBloxelizerStudioControls('buzz_balloon', t, BUZZ_BALLOON_VOXEL_DATA, DOM.buzz_balloon_3dCanvas);
      if (typeof t._updateDimensions === 'function') t._updateDimensions();
      requestThreeRender('buzz_balloon');
      return;
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe2e8f0);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 2000);
    camera.position.set(72, 68, 108);

    const renderer = new THREE.WebGLRenderer({
      canvas: DOM.buzz_balloon_3dCanvas,
      antialias: true,
      alpha: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.60);
    dirLight1.position.set(50, 80, 50);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xcbd5e1, 0.35);
    dirLight2.position.set(-50, 40, -50);
    scene.add(dirLight2);

    let controls = null;
    if (typeof THREE.OrbitControls !== 'undefined') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.panSpeed = 2.2;
      controls.target.set(0, 0, 0);
      controls.maxDistance = 400;
      controls.minDistance = 0.3;
    }

    const data = BUZZ_BALLOON_VOXEL_DATA;
    const totalCount = data.totalBlocks;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const outlineTexture = createVoxelOutlineTexture();
    const material = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      roughness: 0.88,
      metalness: 0.0
    });

    const instancedMesh = new THREE.InstancedMesh(geometry, material, totalCount);
    const ghostMaterial = new THREE.MeshStandardMaterial({
      map: outlineTexture || null,
      transparent: true,
      opacity: 0.60,
      roughness: 0.88,
      metalness: 0.0,
      depthWrite: false
    });
    const ghostInstancedMesh = new THREE.InstancedMesh(geometry, ghostMaterial, totalCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let gi = 0; gi < totalCount; gi++) {
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      ghostInstancedMesh.setMatrixAt(gi, dummy.matrix);
    }
    ghostInstancedMesh.instanceMatrix.needsUpdate = true;
    scene.add(ghostInstancedMesh);

    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    let idx = 0;
    const blockDataList = [];

    data.layers.forEach((layer) => {
      const y = layer.layerIndex - 1;
      layer.blocks.forEach(([x, z, bid]) => {
        dummy.position.set(x - cx, y - cy, z - cz);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instancedMesh.setMatrixAt(idx, dummy.matrix);

        const pItem = data.palette[String(bid)] || { color: '#eaeaea' };
        color.setStyle(pItem.color);
        instancedMesh.setColorAt(idx, color);
        if (ghostInstancedMesh) ghostInstancedMesh.setColorAt(idx, color);

        blockDataList.push({
          index: idx,
          layerIndex: layer.layerIndex,
          defaultMatrix: dummy.matrix.clone(),
          posX: x - cx,
          posY: y - cy,
          posZ: z - cz,
          bid: bid,
          origBid: bid,
          vx: x,
          vy: y,
          vz: z
        });
        idx++;
      });
    });

    instancedMesh.instanceMatrix.needsUpdate = true;
    if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
    scene.add(instancedMesh);

    t.isInit = true;
    t.scene = scene;
    t.camera = camera;
    t.renderer = renderer;
    t.controls = controls;
    t.instancedMesh = instancedMesh;
    t.ghostInstancedMesh = ghostInstancedMesh;
    t.blockDataList = blockDataList;

    if (controls) {
      controls.addEventListener('change', () => requestThreeRender('buzz_balloon'));
    }
    startThreeRendering('buzz_balloon');

    setupVoxelEditorIntegration('buzz_balloon', t, BUZZ_BALLOON_VOXEL_DATA, DOM.buzz_balloon_3dCanvas, () => renderBuzzBalloonLayer(buzzBalloonState.curLayer));
    setupBloxelizerStudioControls('buzz_balloon', t, BUZZ_BALLOON_VOXEL_DATA, DOM.buzz_balloon_3dCanvas);

    window.addEventListener('resize', () => {
      if (!t.isInit || !DOM.buzz_balloon_3dCanvas) return;
      const curWrap = DOM.buzz_balloon_3dCanvas.parentElement;
      if (!curWrap) return;
      const nw = curWrap.clientWidth || 800;
      const nh = curWrap.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestThreeRender('buzz_balloon');
    });

    updateBuzzBalloon3DSliceFilter();
    requestThreeRender('buzz_balloon');
  }

  function updateBuzzBalloon3DSliceFilter() {
    const t = buzzBalloonState.three;
    if (!t || !t.isInit || !t.instancedMesh || !t.blockDataList || !t.blockDataList.length) return;

    const isSlice = (buzzBalloonState.curMode === 'slice');
    const curLayer = buzzBalloonState.curLayer;
    const isSingle = (t.layerFilterMode === 'single');
    const dummy = new THREE.Object3D();
    const data = BUZZ_BALLOON_VOXEL_DATA;
    const cx = data.dimensions.width / 2;
    const cy = data.dimensions.height / 2;
    const cz = data.dimensions.length / 2;

    const minL = (t.minLayer !== undefined) ? t.minLayer : (isSingle ? curLayer : 1);
    const maxL = (t.maxLayer !== undefined) ? t.maxLayer : curLayer;
    const isGhost = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.state && VoxelDeltaStore.state.ghostLayer);
    const hasGhostMesh = !!t.ghostInstancedMesh;
    const color = (typeof THREE !== 'undefined') ? new THREE.Color() : null;

    for (let i = 0; i < t.blockDataList.length; i++) {
      const item = t.blockDataList[i];
      const vx = Math.round(item.posX + cx);
      const vy = Math.round(item.posY + cy);
      const vz = Math.round(item.posZ + cz);
      const isDeleted = (typeof VoxelDeltaStore !== 'undefined' && VoxelDeltaStore.getEffectiveBid('buzz_balloon', vx, vy, vz) === -1);

      const inRange = (item.layerIndex >= minL && item.layerIndex <= maxL);
      const isVisible = !isDeleted && (!isSlice || ((isSingle ? item.layerIndex === curLayer : item.layerIndex <= curLayer) && inRange));

      if (isVisible) {
        dummy.position.set(item.posX, item.posY, item.posZ);
        if (isGhost && hasGhostMesh && item.layerIndex === maxL) {
          dummy.scale.set(0, 0, 0);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);

          dummy.scale.set(1.02, 1.02, 1.02);
          dummy.updateMatrix();
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          const effBid = (typeof VoxelDeltaStore !== 'undefined') ? VoxelDeltaStore.getEffectiveBid('buzz_balloon', vx, vy, vz) : item.bid;
          const finalBid = (effBid !== -1 && effBid !== undefined && effBid !== null) ? effBid : item.origBid;
          const pal = data.palette[String(finalBid)];
          if (pal && color) {
            color.setStyle(pal.color);
            t.ghostInstancedMesh.setColorAt(item.index, color);
          }
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
          if (hasGhostMesh) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
          }
        }
      } else {
        dummy.position.set(item.posX, item.posY, item.posZ);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        t.instancedMesh.setMatrixAt(item.index, dummy.matrix);
        if (hasGhostMesh) {
          t.ghostInstancedMesh.setMatrixAt(item.index, dummy.matrix);
        }
      }
    }

    t.instancedMesh.instanceMatrix.needsUpdate = true;
    if (hasGhostMesh) {
      t.ghostInstancedMesh.instanceMatrix.needsUpdate = true;
      if (t.ghostInstancedMesh.instanceColor) t.ghostInstancedMesh.instanceColor.needsUpdate = true;
    }

    if (t.dynamicAddedGroup && t.dynamicAddedGroup.children) {
      t.dynamicAddedGroup.children.forEach(cube => {
        if (!cube.userData || !cube.userData.isDynamic) return;
        const cubeLayer = cube.userData.voxelY + 1;
        const inRange = (cubeLayer >= minL && cubeLayer <= maxL);
        const hide = isSlice && !(inRange && (isSingle ? cubeLayer === curLayer : cubeLayer <= curLayer));
        cube.scale.set(hide ? 0 : 1, hide ? 0 : 1, hide ? 0 : 1);
        cube.visible = !hide;
        if (cube.material) {
          if (isGhost && cubeLayer === maxL && !hide) {
            cube.material.transparent = true;
            cube.material.opacity = 0.60;
            cube.material.depthWrite = false;
          } else {
            cube.material.transparent = false;
            cube.material.opacity = 1.0;
            cube.material.depthWrite = true;
          }
        }
      });
    }

    requestThreeRender('buzz_balloon');
  }

  // 暴露巴斯光年、妙蛙種子與妙蛙花 API
  window.PokopiaBuzz = {
    getState: () => buzzState,
    switchBuzz3DMode,
    setBuzzLayer,
    renderBuzzLayer,
    initBuzzThreeEngine,
    updateBuzz3DSliceFilter
  };
  window.PokopiaBuzzBalloon = {
    getState: () => buzzBalloonState,
    switchBuzzBalloon3DMode,
    setBuzzBalloonLayer,
    renderBuzzBalloonLayer,
    initBuzzBalloonThreeEngine,
    updateBuzzBalloon3DSliceFilter
  };
  window.PokopiaBulba = {
    getState: () => bulbaState,
    switchCharacterBlueprint,
    switchBulba3DMode,
    setBulbaLayer,
    renderBulbaLayer,
    initBulbaThreeEngine,
    updateBulba3DSliceFilter
  };
  window.PokopiaIvysaur = {
    getState: () => ivysaurState,
    switchIvysaur3DMode,
    setIvysaurLayer,
    renderIvysaurLayer,
    initIvysaurThreeEngine,
    updateIvysaur3DSliceFilter
  };
  window.PokopiaVenusaur80 = {
    getState: () => venusaur80State,
    switchVenusaur803DMode,
    setVenusaur80Layer,
    renderVenusaur80Layer,
    initVenusaur80ThreeEngine,
    updateVenusaur803DSliceFilter
  };
  window.PokopiaVenusaur80V2 = {
    getState: () => venusaur80V2State,
    switchVenusaur80V23DMode,
    setVenusaur80V2Layer,
    renderVenusaur80V2Layer,
    initVenusaur80V2ThreeEngine,
    updateVenusaur80V23DSliceFilter
  };
  window.PokopiaVenusaur = {
    getState: () => venusaurState,
    switchVenusaur3DMode,
    setVenusaurLayer,
    renderVenusaurLayer,
    initVenusaurThreeEngine,
    updateVenusaur3DSliceFilter
  };

  // 暴露地區地圖 API
  window.PokopiaRegionMap = {
    renderRegionMap,
    getRegionAssignments,
    saveRegionAssignments,
    getPokemonCurrentRegion,
    setPokemonRegion,
    navigateToRegion,
    addPokemonToRegion,
    removePokemonFromRegion,
    openRegionAssignModal,
    closeRegionAssignModal
  };
  window.PokopiaCustomStorage = {
    renderCustomStorage,
    renderCustomBoxesGrid,
    renderCustomTrayItems,
    addItemToBox,
    removeItemFromBox,
    renameBox,
    clearBox,
    deleteBox,
    addNewBox,
    handleReverseSearch,
    setActiveTargetBox,
    moveBox,
    reorderBoxes,
    openCsDrawer,
    closeCsDrawer,
    toggleCsDrawer,
    sortBoxItems,
    getTrayItemOrderMap,
    sortAllCustomBoxes,
    handleTrayItemAdd,
    getActiveTargetBoxId: () => activeDropTargetBoxId,
    getState: () => {
      state.activeDropTargetBoxId = activeDropTargetBoxId;
      return state;
    }
  };

  // Kickoff App on DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();

