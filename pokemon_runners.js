/**
 * Pokopia 視窗底部與左右角落奔跑寶可夢互動引擎 (pokemon_runners.js - 經典動態像素版)
 * - 11 隻指定經典《黑／白》本地離線動態像素寶可夢 (皮卡丘、小火龍、傑尼龜、呆呆獸、妙蛙種子、可達鴨、胖丁、妙蛙草、妙蛙花、卡蒂狗、風速狗)
 * - 預設關閉（零 DOM、零 GIF 載入、零 rAF 負擔），點擊頂部妙蛙花按鈕即動態開啟並記憶至 localStorage
 * - 開啟後桌機 (>= 768px) 11 隻全數同台，手機 (< 768px) 自動精簡為隨機 5 隻
 * - 支援底部邊緣與左右角落來回奔跑、自動轉向、角落探頭攀角、隨機停頓休息與自由拖曳拋擲
 * - 點擊原地開心高跳並冒出經典 RPG 像素對話框與角色專屬台詞 (11 隻 × 6 句 = 66 句)
 * - 分頁背景自動省電暫停，關閉開關即徹底卸載 DOM 釋放資源
 */
(function (global) {
  'use strict';

  const LEGACY_STORAGE_KEY = 'pokopia_pokemon_runners_enabled';
  const STORAGE_KEY = 'pokopia_pokemon_runners_enabled_v2';
  const DESKTOP_BREAKPOINT = 768;
  const MOBILE_COUNT = 5;
  const EDGE_MARGIN = 8;
  const BASE_BOTTOM_Y = 4;
  const MAX_CORNER_CLIMB = 66;
  const TOP_SAFE_MARGIN = 68;
  const DRAG_THRESHOLD_PX = 6;
  const GRAVITY = 1480;
  const MAX_THROW_VX = 620;
  const MAX_THROW_VY = 580;

  // 被玩家抓起來懸空時的可愛即時反應台詞
  const DRAG_QUOTES = [
    '哇啊！飛起來了！✨',
    '咦？要去哪裡呀？👀',
    '好高喔～！☁️',
    '輕輕放我下來喔！💫'
  ];

  // 11 隻指定經典《黑／白》動態像素寶可夢資料與個性化參數 (每隻 6 句專屬台詞，共 66 句)
  const POKEMON_ROSTER = [
    {
      id: 'pikachu',
      dex: 25,
      name: '皮卡丘',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0025.gif',
      size: 50,
      speed: 78,
      strideDur: 0.36,
      pauseChance: 0.25,
      quotes: [
        '皮卡皮卡！⚡',
        '皮～卡丘！✨',
        '十萬伏特準備好囉！⚡',
        '今天也要開心整理！💛',
        '有番茄醬可以吃嗎？🍅',
        '耳朵抖一抖～充飽電囉！🔋'
      ]
    },
    {
      id: 'charmander',
      dex: 4,
      name: '小火龍',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0004.gif',
      size: 46,
      speed: 68,
      strideDur: 0.40,
      pauseChance: 0.28,
      quotes: [
        '嘎嗚～尾巴火好旺！🔥',
        '小火龍加油！✨',
        '暖呼呼的好舒服～🔥',
        '一起冒險吧！🧡',
        '看我的火花絕招！💥',
        '下雨的話要記得撐傘喔！☂️'
      ]
    },
    {
      id: 'squirtle',
      dex: 7,
      name: '傑尼龜',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0007.gif',
      size: 46,
      speed: 64,
      strideDur: 0.42,
      pauseChance: 0.28,
      quotes: [
        '傑尼傑尼！💧',
        '水槍發射預備！🌊',
        '散步真涼快～💙',
        '傑尼龜隊出動！🕶️',
        '縮進龜殼滾一圈！🌀',
        '記得多喝水補充水分喔！🥤'
      ]
    },
    {
      id: 'slowpoke',
      dex: 79,
      name: '呆呆獸',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0079.gif',
      size: 58,
      speed: 32,
      strideDur: 0.72,
      pauseChance: 0.55,
      quotes: [
        '呀～咚……💤',
        '……剛剛有人點我嗎？🤔',
        '慢一點也很棒呀～🩷',
        '發呆時間到囉……☁️',
        '尾巴好像被咬到了……咦？🎣',
        '過了五秒才覺得好癢呀～🌸'
      ]
    },
    {
      id: 'bulbasaur',
      dex: 1,
      name: '妙蛙種子',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0001.gif',
      size: 44,
      speed: 58,
      strideDur: 0.46,
      pauseChance: 0.30,
      quotes: [
        '種子種子！🍃',
        '曬太陽好舒服～☀️',
        '要來蓋 3D 藍圖嗎？🌱',
        '草系夥伴集合！💚',
        '背上的種子好像又長大囉！🌿',
        '光合作用充電中～✨'
      ]
    },
    {
      id: 'psyduck',
      dex: 54,
      name: '可達鴨',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0054.gif',
      size: 48,
      speed: 46,
      strideDur: 0.54,
      pauseChance: 0.42,
      quotes: [
        '呱…頭好痛喔🌀',
        '可達可達？🦆',
        '念力好像快覺醒了！✨',
        '咦？我剛走到哪了？💭',
        '雙手抱頭思考人生中…💫',
        '奇怪，我怎麼一直在轉圈？❓'
      ]
    },
    {
      id: 'jigglypuff',
      dex: 39,
      name: '胖丁',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0039.gif',
      size: 48,
      speed: 52,
      strideDur: 0.44,
      pauseChance: 0.35,
      quotes: [
        '噗哩～要聽我唱歌嗎？🎵',
        '不准睡著喔！🎤',
        '胖丁最可愛了～💖',
        '拉拉拉～🎶',
        '再睡著我就拿出奇異筆囉！🖍️',
        '圓滾滾彈跳最開心～🎈'
      ]
    },
    {
      id: 'ivysaur',
      dex: 2,
      name: '妙蛙草',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0002.gif',
      size: 56,
      speed: 54,
      strideDur: 0.48,
      pauseChance: 0.30,
      quotes: [
        '草草！花苞快開囉🌷',
        '藤鞭待命中！🌿',
        '守護 Pokopia 基地！💚',
        '76 層雕像好帥氣！✨',
        '背上的花苞飄出甜甜香氣～🌸',
        '飛葉快刀準備就緒！🍃'
      ]
    },
    {
      id: 'venusaur',
      dex: 3,
      name: '妙蛙花',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0003.gif',
      size: 68,
      speed: 42,
      strideDur: 0.58,
      pauseChance: 0.38,
      quotes: [
        '花——！！🌺',
        '陽光烈焰充能完畢！☀️',
        '好大的花園真棒～🌿',
        '穩重散步中！💚',
        '雨後的大花朵香氣最迷人！🌧️',
        '安心交給草系老大哥吧！👑'
      ]
    },
    {
      id: 'growlithe',
      dex: 58,
      name: '卡蒂狗',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0058.gif',
      size: 54,
      speed: 82,
      strideDur: 0.36,
      pauseChance: 0.24,
      quotes: [
        '汪汪！好開心！🐾',
        '卡蒂狗巡邏中！🔥',
        '主人摸摸我～🧡',
        '衝呀衝呀！⚡',
        '聞到好東西的味道囉！👃',
        '乖乖守門絕不偷懶！🛡️'
      ]
    },
    {
      id: 'arcanine',
      dex: 59,
      name: '風速狗',
      sprite: 'assets/pkm_pixel_sprites/pkm_pixel_0059.gif',
      size: 66,
      speed: 96,
      strideDur: 0.32,
      pauseChance: 0.22,
      quotes: [
        '汪嗚！乘風破浪！🔥',
        '神速出擊！💨',
        'Pokopia 招牌隊長報到！👑',
        '全速奔跑吧！🌟',
        '一晝夜奔馳一萬公里不在話下！⚡',
        '站上我背上一起兜風吧！🔥'
      ]
    }
  ];

  function randRange(min, max, rng) {
    const r = typeof rng === 'function' ? rng() : Math.random();
    return min + r * (max - min);
  }

  function pickMobileRoster(roster, count, rng) {
    const arr = roster.slice();
    const rFn = typeof rng === 'function' ? rng : Math.random;
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rFn() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr.slice(0, Math.min(count, arr.length));
  }

  function createPokemonRunnersEngine(options) {
    const opts = options || {};
    const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    const storage = opts.storage !== undefined ? opts.storage : (typeof localStorage !== 'undefined' ? localStorage : null);
    const getViewportWidth = typeof opts.getViewportWidth === 'function'
      ? opts.getViewportWidth
      : () => (typeof window !== 'undefined' ? window.innerWidth : 1280);
    const getViewportHeight = typeof opts.getViewportHeight === 'function'
      ? opts.getViewportHeight
      : () => (typeof window !== 'undefined' ? window.innerHeight : 760);
    const nowFn = typeof opts.now === 'function'
      ? opts.now
      : () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());

    const state = {
      enabled: false,
      isMobileMode: false,
      runners: [],
      rafId: null,
      lastTs: 0,
      layerEl: null,
      toggleBtnEl: null,
      initialized: false,
      activeDrag: null
    };

    function loadEnabledPreference() {
      if (!storage) return false;
      try {
        const val = storage.getItem(STORAGE_KEY);
        if (val === '1' || val === 'true') return true;
        if (val === '0' || val === 'false') return false;
      } catch (_) {}
      return false; // 預設關閉，降低啟動與日常瀏覽負擔
    }

    function saveEnabledPreference(isEnabled) {
      if (!storage) return;
      try {
        storage.setItem(STORAGE_KEY, isEnabled ? '1' : '0');
      } catch (_) {}
    }

    function createRunnerState(spec, index, total, vpWidth, isMobile) {
      const size = Math.round(spec.size * (isMobile ? 0.82 : 1.0));
      const maxX = Math.max(EDGE_MARGIN, vpWidth - size - EDGE_MARGIN);
      const span = Math.max(1, maxX - EDGE_MARGIN);
      // 均勻分散初始 X 位置並加一點自然擾動，避免開局全疊在同一點
      const slotX = EDGE_MARGIN + ((index + 0.5) / Math.max(1, total)) * span;
      const jitter = randRange(-span * 0.04, span * 0.04, rng);
      const x = Math.max(EDGE_MARGIN, Math.min(maxX, slotX + jitter));
      const dir = rng() < 0.5 ? 1 : -1;

      return {
        spec: spec,
        id: spec.id,
        name: spec.name,
        size: size,
        x: x,
        y: BASE_BOTTOM_Y,
        dir: dir, // 1 = 向右, -1 = 向左
        speed: spec.speed * (isMobile ? 0.84 : 1.0),
        mode: 'running', // 'running' | 'paused' | 'corner_climb' | 'jumping' | 'dragging' | 'falling'
        prevModeBeforeJump: 'running',
        modeTimer: randRange(2.2, 5.8, rng),
        jumpTimer: 0,
        bubbleTimer: 0,
        bubbleText: '',
        lastQuoteIdx: -1,
        cornerSide: 0, // -1 左角, +1 右角
        cornerPhase: 0, // 1 上爬, -1 下滑
        cornerTargetY: BASE_BOTTOM_Y,
        vx: 0,
        vy: 0,
        bounces: 0,
        suppressClickUntil: 0,
        el: null,
        bubbleEl: null,
        _domCache: null
      };
    }

    function getMaxY(r) {
      const vpHeight = getViewportHeight();
      return Math.max(BASE_BOTTOM_Y + 40, vpHeight - r.size - TOP_SAFE_MARGIN);
    }

    function syncRunnerDOM(r, vpWidth) {
      if (!r.el) return;
      if (!r._domCache) {
        r._domCache = {
          transform: null,
          dir: null,
          mode: null,
          alignLeft: null,
          alignRight: null,
          bubbleVisible: null,
          bubbleText: null
        };
      }
      const cache = r._domCache;

      // 僅於座標實際變動時更新 GPU 加速位移 (避免停頓狀態每幀重複寫入 style)
      const nextTransform = `translate3d(${r.x.toFixed(1)}px, ${(-r.y).toFixed(1)}px, 0)`;
      if (cache.transform !== nextTransform) {
        r.el.style.transform = nextTransform;
        cache.transform = nextTransform;
      }

      // 僅於朝向或狀態實際變更時才寫入 classList，避免每幀無意義 DOM 屬性操作
      if (r.el.classList) {
        const dirSign = r.dir > 0 ? 1 : -1;
        if (cache.dir !== dirSign) {
          r.el.classList.toggle('facing-right', dirSign > 0);
          r.el.classList.toggle('facing-left', dirSign < 0);
          cache.dir = dirSign;
        }
        if (cache.mode !== r.mode) {
          r.el.classList.toggle('is-running', r.mode === 'running' || r.mode === 'corner_climb');
          r.el.classList.toggle('is-paused', r.mode === 'paused');
          r.el.classList.toggle('is-jumping', r.mode === 'jumping');
          r.el.classList.toggle('is-dragging', r.mode === 'dragging');
          r.el.classList.toggle('is-falling', r.mode === 'falling');
          cache.mode = r.mode;
        }
      }

      // 氣泡邊界防裁切對齊與可見狀態（同樣僅於變更時才寫入 DOM）
      if (r.bubbleEl && r.bubbleEl.classList) {
        const bubbleVisible = r.bubbleTimer > 0;
        if (cache.bubbleVisible !== bubbleVisible) {
          r.bubbleEl.classList.toggle('visible', bubbleVisible);
          cache.bubbleVisible = bubbleVisible;
        }
        if (bubbleVisible || cache.alignLeft === null) {
          const nearLeft = r.x < 95;
          const nearRight = r.x > (vpWidth - r.size - 95);
          const nextAlignLeft = nearLeft && !nearRight;
          const nextAlignRight = nearRight && !nearLeft;
          if (cache.alignLeft !== nextAlignLeft) {
            r.bubbleEl.classList.toggle('align-left', nextAlignLeft);
            cache.alignLeft = nextAlignLeft;
          }
          if (cache.alignRight !== nextAlignRight) {
            r.bubbleEl.classList.toggle('align-right', nextAlignRight);
            cache.alignRight = nextAlignRight;
          }
        }
        if (r.bubbleText && cache.bubbleText !== r.bubbleText) {
          r.bubbleEl.textContent = r.bubbleText;
          cache.bubbleText = r.bubbleText;
        }
      }
    }

    function pickDragQuote(runner) {
      if (runner && runner.id === 'slowpoke') {
        return '呀…咚…怎麼飄起來了…☁️';
      }
      const idx = Math.floor(rng() * DRAG_QUOTES.length);
      return DRAG_QUOTES[idx];
    }

    function startDrag(runner, clientX, clientY, pointerId) {
      if (!runner) return;
      state.activeDrag = {
        runner,
        pointerId: pointerId !== undefined ? pointerId : null,
        startClientX: clientX,
        startClientY: clientY,
        startRunnerX: runner.x,
        startRunnerY: runner.y,
        lastMoveTs: nowFn(),
        moved: false
      };
    }

    function moveDrag(clientX, clientY, pointerId) {
      const drag = state.activeDrag;
      if (!drag) return false;
      if (drag.pointerId !== null && pointerId !== undefined && pointerId !== null && pointerId !== drag.pointerId) {
        return false;
      }
      const r = drag.runner;
      const dxTotal = clientX - drag.startClientX;
      const dyTotal = clientY - drag.startClientY;

      if (!drag.moved) {
        if (Math.hypot(dxTotal, dyTotal) < DRAG_THRESHOLD_PX) {
          return false;
        }
        drag.moved = true;
        r.mode = 'dragging';
        r.vx = 0;
        r.vy = 0;
        r.bounces = 0;
        r.bubbleText = pickDragQuote(r);
        r.bubbleTimer = 1.8;
      }

      const vpWidth = getViewportWidth();
      const maxX = Math.max(EDGE_MARGIN, vpWidth - r.size - EDGE_MARGIN);
      const maxY = getMaxY(r);
      const nextX = Math.max(EDGE_MARGIN, Math.min(maxX, drag.startRunnerX + dxTotal));
      const nextY = Math.max(BASE_BOTTOM_Y, Math.min(maxY, drag.startRunnerY - dyTotal));

      const ts = nowFn();
      const dtMove = Math.max(0.008, (ts - drag.lastMoveTs) / 1000);
      if (dtMove < 0.16) {
        const instVx = (nextX - r.x) / dtMove;
        const instVy = (nextY - r.y) / dtMove;
        r.vx = r.vx * 0.45 + instVx * 0.55;
        r.vy = r.vy * 0.45 + instVy * 0.55;
      } else {
        r.vx = 0;
        r.vy = 0;
      }

      if (Math.abs(nextX - r.x) > 1.5) {
        r.dir = nextX > r.x ? 1 : -1;
      }
      r.x = nextX;
      r.y = nextY;
      drag.lastMoveTs = ts;
      syncRunnerDOM(r, vpWidth);
      return true;
    }

    function endDrag(pointerId, isCancel) {
      const drag = state.activeDrag;
      if (!drag) return false;
      if (drag.pointerId !== null && pointerId !== undefined && pointerId !== null && pointerId !== drag.pointerId) {
        return false;
      }
      state.activeDrag = null;
      const r = drag.runner;
      if (!drag.moved) {
        return false;
      }

      const ts = nowFn();
      r.suppressClickUntil = ts + 260;
      if (isCancel || (ts - drag.lastMoveTs) > 120) {
        r.vx = 0;
        r.vy = 0;
      } else {
        r.vx = Math.max(-MAX_THROW_VX, Math.min(MAX_THROW_VX, r.vx));
        r.vy = Math.max(-MAX_THROW_VY, Math.min(MAX_THROW_VY, r.vy));
      }

      if (r.y <= BASE_BOTTOM_Y + 1 && r.vy <= 0 && Math.abs(r.vx) < 40) {
        r.y = BASE_BOTTOM_Y;
        r.vx = 0;
        r.vy = 0;
        r.mode = 'running';
        r.modeTimer = randRange(2.0, 5.0, rng);
      } else {
        r.mode = 'falling';
        r.bounces = 0;
      }
      syncRunnerDOM(r, getViewportWidth());
      return true;
    }

    function cancelDrag() {
      return endDrag(null, true);
    }

    function triggerJumpAndBubble(runner) {
      if (!runner) return;
      const quotes = runner.spec.quotes || ['✨'];
      let qIdx = Math.floor(rng() * quotes.length);
      if (quotes.length > 1 && qIdx === runner.lastQuoteIdx) {
        qIdx = (qIdx + 1) % quotes.length;
      }
      runner.lastQuoteIdx = qIdx;
      runner.bubbleText = quotes[qIdx];
      runner.bubbleTimer = 2.2;

      if (runner.mode !== 'jumping') {
        runner.prevModeBeforeJump = runner.mode === 'corner_climb' ? 'running' : runner.mode;
      }
      runner.mode = 'jumping';
      runner.jumpTimer = 0.72;

      // 強制重播跳躍動畫 (支援連點連續跳躍)
      if (runner.el && runner.el.classList) {
        runner.el.classList.remove('is-jumping');
        if (typeof runner.el.offsetWidth === 'number') {
          void runner.el.offsetWidth;
        }
        runner.el.classList.add('is-jumping');
      }
      syncRunnerDOM(runner, getViewportWidth());
    }

    function stepRunner(r, dt, vpWidth) {
      const clampedDt = Math.max(0, Math.min(dt, 0.05));
      const maxX = Math.max(EDGE_MARGIN, vpWidth - r.size - EDGE_MARGIN);

      // 氣泡倒數
      if (r.bubbleTimer > 0) {
        r.bubbleTimer = Math.max(0, r.bubbleTimer - clampedDt);
      }

      // 0a. 被玩家抓起來拖曳中 (位置由指標即時控制)
      if (r.mode === 'dragging') {
        if (r.x > maxX) r.x = maxX;
        if (r.x < EDGE_MARGIN) r.x = EDGE_MARGIN;
        return;
      }

      // 0b. 放開後重力拋物線自由落體 ＋ 左右/頂部邊界反彈 ＋ 落地小彈跳
      if (r.mode === 'falling') {
        const maxY = getMaxY(r);
        r.vy -= GRAVITY * clampedDt;
        const airDrag = Math.max(0, 1 - 0.85 * clampedDt);
        r.vx *= airDrag;
        r.x += r.vx * clampedDt;
        r.y += r.vy * clampedDt;

        // 左／右邊界可愛反彈並自動轉向
        if (r.x <= EDGE_MARGIN) {
          r.x = EDGE_MARGIN;
          r.vx = Math.abs(r.vx) * 0.62;
          r.dir = 1;
        } else if (r.x >= maxX) {
          r.x = maxX;
          r.vx = -Math.abs(r.vx) * 0.62;
          r.dir = -1;
        }

        // 頂部安全邊界防飛出
        if (r.y >= maxY) {
          r.y = maxY;
          if (r.vy > 0) r.vy = -r.vy * 0.35;
        }

        // 落回視窗底部邊線 -> 彈跳一次後無縫回歸奔跑
        if (r.y <= BASE_BOTTOM_Y) {
          r.y = BASE_BOTTOM_Y;
          if (r.bounces === 0 && Math.abs(r.vy) > 170) {
            r.vy = Math.min(260, Math.abs(r.vy) * 0.34);
            r.vx *= 0.65;
            r.bounces = 1;
          } else {
            r.vy = 0;
            r.vx = 0;
            r.bounces = 0;
            r.mode = 'running';
            r.modeTimer = randRange(2.0, 5.2, rng);
          }
        }
        return;
      }

      // 1. 點擊跳躍中 (原地停住跳完)
      if (r.mode === 'jumping') {
        r.jumpTimer -= clampedDt;
        if (r.jumpTimer <= 0) {
          r.jumpTimer = 0;
          r.mode = r.prevModeBeforeJump || 'running';
          if (r.mode === 'paused') {
            r.modeTimer = Math.max(0.5, r.modeTimer);
          } else {
            r.modeTimer = randRange(2.0, 5.0, rng);
          }
        }
        // 視窗縮窄保護
        if (r.x > maxX) r.x = maxX;
        if (r.x < EDGE_MARGIN) r.x = EDGE_MARGIN;
        return;
      }

      // 2. 隨機停頓休息中
      if (r.mode === 'paused') {
        r.modeTimer -= clampedDt;
        if (r.y > BASE_BOTTOM_Y) {
          r.y = Math.max(BASE_BOTTOM_Y, r.y - 60 * clampedDt);
        }
        if (r.x > maxX) r.x = maxX;
        if (r.x < EDGE_MARGIN) r.x = EDGE_MARGIN;
        if (r.modeTimer <= 0) {
          // 停頓結束，30% 機率回頭張望改方向
          if (rng() < 0.30) {
            r.dir = -r.dir;
          }
          r.mode = 'running';
          r.modeTimer = randRange(2.5, 6.2, rng);
        }
        return;
      }

      // 3. 左右下角趣味探頭攀角模式
      if (r.mode === 'corner_climb') {
        const climbSpeed = Math.max(26, r.speed * 0.58);
        r.x = r.cornerSide < 0 ? EDGE_MARGIN : maxX;
        if (r.cornerPhase > 0) {
          r.y += climbSpeed * clampedDt;
          if (r.y >= r.cornerTargetY) {
            r.y = r.cornerTargetY;
            r.cornerPhase = -1; // 爬到頂點後往下滑回底部
          }
        } else {
          r.y -= climbSpeed * 1.15 * clampedDt;
          if (r.y <= BASE_BOTTOM_Y) {
            r.y = BASE_BOTTOM_Y;
            // 自動轉向朝向反方向奔跑
            r.dir = r.cornerSide < 0 ? 1 : -1;
            r.mode = 'running';
            r.modeTimer = randRange(2.6, 6.0, rng);
          }
        }
        return;
      }

      // 4. 沿視窗底部水平奔跑
      r.y = BASE_BOTTOM_Y;
      r.x += r.dir * r.speed * clampedDt;
      r.modeTimer -= clampedDt;

      // 邊界碰撞偵測 -> 自動轉向或進入左右角落攀角
      if (r.x <= EDGE_MARGIN) {
        r.x = EDGE_MARGIN;
        if (rng() < 0.45) {
          r.mode = 'corner_climb';
          r.cornerSide = -1;
          r.cornerPhase = 1;
          r.cornerTargetY = BASE_BOTTOM_Y + randRange(26, MAX_CORNER_CLIMB, rng);
        } else {
          r.dir = 1;
          r.mode = 'paused';
          r.modeTimer = randRange(0.45, 1.2, rng);
        }
        return;
      }

      if (r.x >= maxX) {
        r.x = maxX;
        if (rng() < 0.45) {
          r.mode = 'corner_climb';
          r.cornerSide = 1;
          r.cornerPhase = 1;
          r.cornerTargetY = BASE_BOTTOM_Y + randRange(26, MAX_CORNER_CLIMB, rng);
        } else {
          r.dir = -1;
          r.mode = 'paused';
          r.modeTimer = randRange(0.45, 1.2, rng);
        }
        return;
      }

      // 隨機停頓休息觸發
      if (r.modeTimer <= 0) {
        if (rng() < (r.spec.pauseChance || 0.3)) {
          r.mode = 'paused';
          r.modeTimer = randRange(1.2, r.spec.id === 'slowpoke' ? 3.8 : 2.6, rng);
        } else {
          r.modeTimer = randRange(2.2, 5.4, rng);
        }
      }
    }

    function stepAll(dt) {
      const vpWidth = getViewportWidth();
      for (let i = 0; i < state.runners.length; i++) {
        stepRunner(state.runners[i], dt, vpWidth);
        syncRunnerDOM(state.runners[i], vpWidth);
      }
    }

    function buildRunnerDOM(r) {
      if (typeof document === 'undefined') return null;
      const el = document.createElement('div');
      el.className = `pkm-runner ${r.dir > 0 ? 'facing-right' : 'facing-left'} is-running`;
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('data-pkm-id', r.id);
      el.setAttribute('title', `點擊跟 ${r.name} 打招呼，或按住抓起來玩！`);
      el.setAttribute('aria-label', `${r.name}，點擊互動或拖曳`);
      el.style.width = `${r.size}px`;
      el.style.height = `${r.size + 6}px`;
      el.style.setProperty('--stride-dur', `${r.spec.strideDur}s`);

      const bubble = document.createElement('div');
      bubble.className = 'pkm-runner-bubble';
      bubble.setAttribute('aria-live', 'polite');

      const body = document.createElement('div');
      body.className = 'pkm-runner-body';
      body.style.width = `${r.size}px`;
      body.style.height = `${r.size}px`;

      const img = document.createElement('img');
      img.className = 'pkm-runner-sprite';
      img.src = r.spec.sprite;
      img.alt = r.name;
      img.draggable = false;
      img.decoding = 'async';

      const shadow = document.createElement('div');
      shadow.className = 'pkm-runner-shadow';

      body.appendChild(img);
      el.appendChild(bubble);
      el.appendChild(body);
      el.appendChild(shadow);

      el.addEventListener('pointerdown', (e) => {
        if (!e || (typeof e.button === 'number' && e.button !== 0)) return;
        if (typeof e.stopPropagation === 'function') e.stopPropagation();
        startDrag(r, e.clientX, e.clientY, e.pointerId);
      });
      el.addEventListener('click', (e) => {
        if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
        if (r.suppressClickUntil && nowFn() < r.suppressClickUntil) {
          r.suppressClickUntil = 0;
          return;
        }
        r.suppressClickUntil = 0;
        triggerJumpAndBubble(r);
      });
      el.addEventListener('keydown', (e) => {
        if (e && (e.key === 'Enter' || e.key === ' ')) {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          triggerJumpAndBubble(r);
        }
      });

      r.el = el;
      r.bubbleEl = bubble;
      return el;
    }

    function rebuildRunners() {
      state.activeDrag = null;
      const vpWidth = getViewportWidth();
      const isMobile = vpWidth < DESKTOP_BREAKPOINT;
      state.isMobileMode = isMobile;

      const selectedSpecs = isMobile
        ? pickMobileRoster(POKEMON_ROSTER, MOBILE_COUNT, rng)
        : POKEMON_ROSTER.slice();

      state.runners = selectedSpecs.map((spec, idx) =>
        createRunnerState(spec, idx, selectedSpecs.length, vpWidth, isMobile)
      );

      if (state.layerEl) {
        state.layerEl.innerHTML = '';
        state.runners.forEach(r => {
          const dom = buildRunnerDOM(r);
          if (dom) state.layerEl.appendChild(dom);
          syncRunnerDOM(r, vpWidth);
        });
      }
    }

    function updateToggleButtonUI() {
      if (!state.toggleBtnEl) return;
      const on = state.enabled;
      const statusLabel = on ? '底部寶可夢：開啟中（點擊隱藏）' : '底部寶可夢：已關閉（點擊開啟）';
      if (state.toggleBtnEl.classList) {
        state.toggleBtnEl.classList.toggle('active', on);
      }
      if (typeof state.toggleBtnEl.setAttribute === 'function') {
        state.toggleBtnEl.setAttribute('aria-pressed', on ? 'true' : 'false');
        state.toggleBtnEl.setAttribute('title', statusLabel);
        state.toggleBtnEl.setAttribute('aria-label', statusLabel);
      }
      const textEl = state.toggleBtnEl.querySelector
        ? state.toggleBtnEl.querySelector('.pkm-runners-toggle-text')
        : null;
      if (textEl) {
        textEl.textContent = on ? '寶可夢：開' : '寶可夢：關';
      }
    }

    function stopLoop() {
      if (state.rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(state.rafId);
      }
      state.rafId = null;
      state.lastTs = 0;
    }

    function startLoop() {
      if (!state.enabled) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      if (state.rafId !== null || typeof requestAnimationFrame !== 'function') return;

      const tick = (ts) => {
        if (!state.enabled || (typeof document !== 'undefined' && document.hidden)) {
          stopLoop();
          return;
        }
        if (state.lastTs === 0) state.lastTs = ts;
        const dt = (ts - state.lastTs) / 1000;
        state.lastTs = ts;
        stepAll(dt);
        state.rafId = requestAnimationFrame(tick);
      };
      state.rafId = requestAnimationFrame(tick);
    }

    function clearRunnersDOM() {
      state.activeDrag = null;
      state.runners = [];
      if (state.layerEl) {
        state.layerEl.innerHTML = '';
      }
    }

    function setEnabled(nextEnabled, skipSave) {
      state.enabled = !!nextEnabled;
      if (!skipSave) saveEnabledPreference(state.enabled);

      if (state.layerEl && state.layerEl.classList) {
        state.layerEl.classList.toggle('pkm-runners-hidden', !state.enabled);
      }
      updateToggleButtonUI();

      if (state.enabled) {
        if (state.runners.length === 0) rebuildRunners();
        startLoop();
      } else {
        cancelDrag();
        stopLoop();
        clearRunnersDOM();
      }
      return state.enabled;
    }

    function toggle() {
      return setEnabled(!state.enabled);
    }

    function handleResize() {
      const vpWidth = getViewportWidth();
      const shouldBeMobile = vpWidth < DESKTOP_BREAKPOINT;
      if (!state.enabled && state.runners.length === 0) {
        state.isMobileMode = shouldBeMobile;
        return;
      }
      if (shouldBeMobile !== state.isMobileMode) {
        rebuildRunners();
      } else {
        state.runners.forEach(r => {
          const maxX = Math.max(EDGE_MARGIN, vpWidth - r.size - EDGE_MARGIN);
          if (r.x > maxX) r.x = maxX;
          if (r.x < EDGE_MARGIN) r.x = EDGE_MARGIN;
          syncRunnerDOM(r, vpWidth);
        });
      }
    }

    function init(domOpts) {
      if (state.initialized) return api;
      state.initialized = true;

      const d = domOpts || {};
      state.layerEl = d.layerEl || (typeof document !== 'undefined' ? document.getElementById('pokemonRunnersLayer') : null);
      state.toggleBtnEl = d.toggleBtnEl || (typeof document !== 'undefined' ? document.getElementById('btnPokemonRunnersToggle') : null);

      state.enabled = loadEnabledPreference();
      state.isMobileMode = getViewportWidth() < DESKTOP_BREAKPOINT;

      if (state.toggleBtnEl && typeof state.toggleBtnEl.addEventListener === 'function') {
        state.toggleBtnEl.addEventListener('click', (e) => {
          if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
          toggle();
        });
      }

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        let resizeTimer = null;
        window.addEventListener('resize', () => {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(handleResize, 150);
        });
        window.addEventListener('pointermove', (e) => {
          if (!state.activeDrag || !e) return;
          const moved = moveDrag(e.clientX, e.clientY, e.pointerId);
          if (moved && typeof e.preventDefault === 'function') {
            e.preventDefault();
          }
        });
        window.addEventListener('pointerup', (e) => {
          if (!state.activeDrag) return;
          endDrag(e ? e.pointerId : null, false);
        });
        window.addEventListener('pointercancel', (e) => {
          if (!state.activeDrag) return;
          endDrag(e ? e.pointerId : null, true);
        });
        window.addEventListener('blur', () => {
          if (state.activeDrag) cancelDrag();
        });
      }

      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) {
            stopLoop();
          } else if (state.enabled) {
            startLoop();
          }
        });
      }

      setEnabled(state.enabled, true);
      return api;
    }

    const api = {
      STORAGE_KEY,
      LEGACY_STORAGE_KEY,
      POKEMON_ROSTER,
      DRAG_THRESHOLD_PX,
      GRAVITY,
      MAX_THROW_VX,
      MAX_THROW_VY,
      state,
      init,
      setEnabled,
      toggle,
      stepRunner,
      stepAll,
      triggerJumpAndBubble,
      startDrag,
      moveDrag,
      endDrag,
      cancelDrag,
      rebuildRunners,
      clearRunnersDOM,
      handleResize,
      startLoop,
      stopLoop
    };

    return api;
  }

  const defaultInstance = createPokemonRunnersEngine();

  // 瀏覽器環境自動啟動
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const boot = () => defaultInstance.init();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
    global.PokopiaPokemonRunners = defaultInstance;
    global.createPokemonRunnersEngine = createPokemonRunnersEngine;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      STORAGE_KEY,
      LEGACY_STORAGE_KEY,
      POKEMON_ROSTER,
      createPokemonRunnersEngine,
      defaultInstance
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

