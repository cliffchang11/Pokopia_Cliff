/**
 * Pokopia 亂撒 (Litter) 專長寶可夢掉落材料資料庫 (v4.101.31)
 * 來源: https://www.serebii.net/pokemonpokopia/pokedex/specialty/litter.shtml
 * 收錄全部 44 隻亂撒專長寶可夢與 15 種官方掉落材料
 */
(function (global) {
  'use strict';
  const LITTER_DATA = {
  "source": "https://www.serebii.net/pokemonpokopia/pokedex/specialty/litter.shtml",
  "updatedAt": "2026-12-15",
  "materials": [
    {
      "id": "litter_vine_rope",
      "name": "藤蔓繩",
      "en": "Vine rope",
      "icon": "assets/item_sprites/60px-Bag_藤蔓繩_Pokopia_Sprite.png",
      "description": "將長在高處或洞窟等處的植物蔓藤切斷就會獲得。",
      "pkmIds": [
        "pkm_s1_21",
        "pkm_s1_22",
        "pkm_s1_40",
        "pkm_s1_41",
        "pkm_s1_256",
        "pkm_s1_257",
        "pkm_s1_258"
      ]
    },
    {
      "id": "litter_twine",
      "name": "線團",
      "en": "Twine",
      "icon": "assets/item_sprites/60px-Bag_線團_Pokopia_Sprite.png",
      "description": "破壞布材質的垃圾就能獲得，蟲屬性寶可夢有時也會製作。",
      "pkmIds": [
        "pkm_s1_114",
        "pkm_s1_115",
        "pkm_s1_190",
        "pkm_s1_191",
        "pkm_s3_1",
        "pkm_s3_2"
      ]
    },
    {
      "id": "litter_stone",
      "name": "石頭",
      "en": "Stone",
      "icon": "assets/item_sprites/60px-Bag_石頭_Pokopia_Sprite.png",
      "description": "隨處可見的普通石頭，能成為各種東西的材料。",
      "pkmIds": [
        "pkm_s1_106",
        "pkm_s1_281",
        "pkm_s1_283",
        "pkm_s1_285",
        "pkm_s1_287"
      ]
    },
    {
      "id": "litter_fluff",
      "name": "棉花",
      "en": "Fluff",
      "icon": "assets/item_sprites/60px-Bag_棉花_Pokopia_Sprite.png",
      "description": "軟綿綿的觸感，欲罷不能，有時也有寶可夢會“亂撒”它。",
      "pkmIds": [
        "pkm_s1_116",
        "pkm_s1_117",
        "pkm_s1_248",
        "pkm_s1_249",
        "pkm_s1_311"
      ]
    },
    {
      "id": "litter_nonburnable_garbage",
      "name": "不可燃垃圾",
      "en": "Nonburnable garbage",
      "icon": "assets/item_sprites/60px-Bag_不可燃垃圾_Pokopia_Sprite.png",
      "description": "隨地散落的垃圾，似乎有一些寶可夢很喜歡。",
      "pkmIds": [
        "pkm_s1_95",
        "pkm_s1_96",
        "pkm_s1_138",
        "pkm_s2_44"
      ]
    },
    {
      "id": "litter_squishy_clay",
      "name": "軟塌塌黏土",
      "en": "Squishy clay",
      "icon": "assets/item_sprites/60px-Bag_軟塌塌黏土_Pokopia_Sprite.png",
      "description": "質地柔軟，能當作各種東西的材料，還能將它燒制定型，製成磚塊。",
      "pkmIds": [
        "pkm_s1_122",
        "pkm_s1_123",
        "pkm_s1_245"
      ]
    },
    {
      "id": "litter_leaf",
      "name": "葉子",
      "en": "Leaf",
      "icon": "assets/item_sprites/Bag_葉子_Pokopia_Sprite.png",
      "description": "綠油油、水嫩嫩的葉子，砍樹或割草後就能獲得。",
      "pkmIds": [
        "pkm_s1_3",
        "pkm_s1_15"
      ]
    },
    {
      "id": "litter_honey",
      "name": "甜甜蜜",
      "en": "Honey",
      "icon": "assets/item_sprites/60px-Bag_甜甜蜜_Pokopia_Sprite.png",
      "description": "香甜的蜜。在住處使用後，住在那裡的寶可夢就會回來。",
      "pkmIds": [
        "pkm_s1_58",
        "pkm_s3_3"
      ]
    },
    {
      "id": "litter_iron_ore",
      "name": "鐵",
      "en": "Iron ore",
      "icon": "assets/item_sprites/60px-Bag_鐵_Pokopia_Sprite.png",
      "description": "能從鐵礦石提取的金屬。有時會混在金屬垃圾中。",
      "pkmIds": [
        "pkm_s1_211",
        "pkm_s1_212"
      ]
    },
    {
      "id": "litter_seashell",
      "name": "貝殼",
      "en": "Seashell",
      "icon": "assets/item_sprites/60px-Bag_貝殼_Pokopia_Sprite.png",
      "description": "掉落在沙灘上的普通貝殼，也可以作為蓋房子的材料。",
      "pkmIds": [
        "pkm_s2_1",
        "pkm_s2_2"
      ]
    },
    {
      "id": "litter_black_paint",
      "name": "顏料（黑）",
      "en": "Black paint",
      "icon": "assets/item_sprites/60px-Bag_顏料（黑）_Pokopia_Sprite.png",
      "description": "碾壓樹果製成的顔料。是「彩繪」時的必需品。",
      "pkmIds": [
        "pkm_s2_4",
        "pkm_s2_5"
      ]
    },
    {
      "id": "litter_sturdy_stick",
      "name": "結實的樹枝",
      "en": "Sturdy stick",
      "icon": "assets/item_sprites/60px-Bag_結實的樹枝_Pokopia_Sprite.png",
      "description": "從某處的樹掉落的樹枝，適合製作玩具或日常用品。",
      "pkmIds": [
        "pkm_s1_57"
      ]
    },
    {
      "id": "litter_small_log",
      "name": "小圓木",
      "en": "Small log",
      "icon": "assets/item_sprites/60px-Bag_小圓木_Pokopia_Sprite.png",
      "description": "雖然加工之後會成為木材，但也可以直接當材料使用。",
      "pkmIds": [
        "pkm_s1_76"
      ]
    },
    {
      "id": "litter_stardust",
      "name": "星星沙子",
      "en": "Stardust",
      "icon": "assets/item_sprites/60px-Bag_星星沙子_Pokopia_Sprite.png",
      "description": "加工後會變成星星碎片的沙子。可以在夢島獲得。",
      "pkmIds": [
        "pkm_s1_313"
      ]
    },
    {
      "id": "litter_white_paint",
      "name": "顏料（白）",
      "en": "White paint",
      "icon": "assets/item_sprites/60px-Bag_顏料（白）_Pokopia_Sprite.png",
      "description": "碾壓樹果製成的顔料。是「彩繪」時的必需品。",
      "pkmIds": [
        "pkm_s3_18"
      ]
    }
  ],
  "entries": [
    {
      "pkmId": "pkm_s1_3",
      "altPkmIds": [],
      "number": "No. 003",
      "name": "妙蛙花",
      "name_en": "Venusaur",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0003.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "葉子",
      "dropItemEn": "Leaf",
      "dropIcon": "assets/item_sprites/Bag_葉子_Pokopia_Sprite.png",
      "dropDesc": "綠油油、水嫩嫩的葉子，砍樹或割草後就能獲得。"
    },
    {
      "pkmId": "pkm_s1_15",
      "altPkmIds": [],
      "number": "No. 015",
      "name": "霸王花",
      "name_en": "Vileplume",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0045.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "葉子",
      "dropItemEn": "Leaf",
      "dropIcon": "assets/item_sprites/Bag_葉子_Pokopia_Sprite.png",
      "dropDesc": "綠油油、水嫩嫩的葉子，砍樹或割草後就能獲得。"
    },
    {
      "pkmId": "pkm_s1_21",
      "altPkmIds": [],
      "number": "No. 021",
      "name": "喇叭芽",
      "name_en": "Bellsprout",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0069.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "藤蔓繩",
      "dropItemEn": "Vine rope",
      "dropIcon": "assets/item_sprites/60px-Bag_藤蔓繩_Pokopia_Sprite.png",
      "dropDesc": "將長在高處或洞窟等處的植物蔓藤切斷就會獲得。"
    },
    {
      "pkmId": "pkm_s1_22",
      "altPkmIds": [],
      "number": "No. 022",
      "name": "口呆花",
      "name_en": "Weepinbell",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0070.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "藤蔓繩",
      "dropItemEn": "Vine rope",
      "dropIcon": "assets/item_sprites/60px-Bag_藤蔓繩_Pokopia_Sprite.png",
      "dropDesc": "將長在高處或洞窟等處的植物蔓藤切斷就會獲得。"
    },
    {
      "pkmId": "pkm_s1_40",
      "altPkmIds": [],
      "number": "No. 040",
      "name": "蔓藤怪",
      "name_en": "Tangela",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0114.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "藤蔓繩",
      "dropItemEn": "Vine rope",
      "dropIcon": "assets/item_sprites/60px-Bag_藤蔓繩_Pokopia_Sprite.png",
      "dropDesc": "將長在高處或洞窟等處的植物蔓藤切斷就會獲得。"
    },
    {
      "pkmId": "pkm_s1_41",
      "altPkmIds": [
        "pkm_s1_42"
      ],
      "number": "No. 041",
      "name": "巨蔓藤",
      "name_en": "Tangrowth",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0465.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "藤蔓繩",
      "dropItemEn": "Vine rope",
      "dropIcon": "assets/item_sprites/60px-Bag_藤蔓繩_Pokopia_Sprite.png",
      "dropDesc": "將長在高處或洞窟等處的植物蔓藤切斷就會獲得。"
    },
    {
      "pkmId": "pkm_s1_57",
      "altPkmIds": [],
      "number": "No. 056",
      "name": "夢歌仙人掌",
      "name_en": "Cacturne",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0332.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "結實的樹枝",
      "dropItemEn": "Sturdy stick",
      "dropIcon": "assets/item_sprites/60px-Bag_結實的樹枝_Pokopia_Sprite.png",
      "dropDesc": "從某處的樹掉落的樹枝，適合製作玩具或日常用品。"
    },
    {
      "pkmId": "pkm_s1_58",
      "altPkmIds": [],
      "number": "No. 057",
      "name": "三蜜蜂",
      "name_en": "Combee",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0415F.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "甜甜蜜",
      "dropItemEn": "Honey",
      "dropIcon": "assets/item_sprites/60px-Bag_甜甜蜜_Pokopia_Sprite.png",
      "dropDesc": "香甜的蜜。在住處使用後，住在那裡的寶可夢就會回來。"
    },
    {
      "pkmId": "pkm_s1_76",
      "altPkmIds": [],
      "number": "No. 073",
      "name": "雙斧戰龍",
      "name_en": "Haxorus",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0612.webp",
      "specialties": [
        "伐木",
        "亂撒"
      ],
      "dropItem": "小圓木",
      "dropItemEn": "Small log",
      "dropIcon": "assets/item_sprites/60px-Bag_小圓木_Pokopia_Sprite.png",
      "dropDesc": "雖然加工之後會成為木材，但也可以直接當材料使用。"
    },
    {
      "pkmId": "pkm_s1_95",
      "altPkmIds": [],
      "number": "No. 091",
      "name": "臭泥",
      "name_en": "Grimer",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0088.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "不可燃垃圾",
      "dropItemEn": "Nonburnable garbage",
      "dropIcon": "assets/item_sprites/60px-Bag_不可燃垃圾_Pokopia_Sprite.png",
      "dropDesc": "隨地散落的垃圾，似乎有一些寶可夢很喜歡。"
    },
    {
      "pkmId": "pkm_s1_96",
      "altPkmIds": [],
      "number": "No. 092",
      "name": "臭臭泥",
      "name_en": "Muk",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0089.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "不可燃垃圾",
      "dropItemEn": "Nonburnable garbage",
      "dropIcon": "assets/item_sprites/60px-Bag_不可燃垃圾_Pokopia_Sprite.png",
      "dropDesc": "隨地散落的垃圾，似乎有一些寶可夢很喜歡。"
    },
    {
      "pkmId": "pkm_s1_106",
      "altPkmIds": [],
      "number": "No. 102",
      "name": "幸福蛋",
      "name_en": "Blissey",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0242.webp",
      "specialties": [
        "交易",
        "亂撒"
      ],
      "dropItem": "石頭",
      "dropItemEn": "Stone",
      "dropIcon": "assets/item_sprites/60px-Bag_石頭_Pokopia_Sprite.png",
      "dropDesc": "隨處可見的普通石頭，能成為各種東西的材料。"
    },
    {
      "pkmId": "pkm_s1_114",
      "altPkmIds": [],
      "number": "No. 109",
      "name": "圓絲蛛",
      "name_en": "Spinarak",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0167.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "線團",
      "dropItemEn": "Twine",
      "dropIcon": "assets/item_sprites/60px-Bag_線團_Pokopia_Sprite.png",
      "dropDesc": "破壞布材質的垃圾就能獲得，蟲屬性寶可夢有時也會製作。"
    },
    {
      "pkmId": "pkm_s1_115",
      "altPkmIds": [],
      "number": "No. 110",
      "name": "阿利多斯",
      "name_en": "Ariados",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0168.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "線團",
      "dropItemEn": "Twine",
      "dropIcon": "assets/item_sprites/60px-Bag_線團_Pokopia_Sprite.png",
      "dropDesc": "破壞布材質的垃圾就能獲得，蟲屬性寶可夢有時也會製作。"
    },
    {
      "pkmId": "pkm_s1_116",
      "altPkmIds": [],
      "number": "No. 111",
      "name": "咩利羊",
      "name_en": "Mareep",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0179.webp",
      "specialties": [
        "發電",
        "亂撒"
      ],
      "dropItem": "棉花",
      "dropItemEn": "Fluff",
      "dropIcon": "assets/item_sprites/60px-Bag_棉花_Pokopia_Sprite.png",
      "dropDesc": "軟綿綿的觸感，欲罷不能，有時也有寶可夢會“亂撒”它。"
    },
    {
      "pkmId": "pkm_s1_117",
      "altPkmIds": [],
      "number": "No. 112",
      "name": "茸茸羊",
      "name_en": "Flaaffy",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0180.webp",
      "specialties": [
        "發電",
        "亂撒"
      ],
      "dropItem": "棉花",
      "dropItemEn": "Fluff",
      "dropIcon": "assets/item_sprites/60px-Bag_棉花_Pokopia_Sprite.png",
      "dropDesc": "軟綿綿的觸感，欲罷不能，有時也有寶可夢會“亂撒”它。"
    },
    {
      "pkmId": "pkm_s1_122",
      "altPkmIds": [],
      "number": "No. 117",
      "name": "烏波（帕底亞的樣子）",
      "name_en": "Paldean Wooper",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0194P.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "軟塌塌黏土",
      "dropItemEn": "Squishy clay",
      "dropIcon": "assets/item_sprites/60px-Bag_軟塌塌黏土_Pokopia_Sprite.png",
      "dropDesc": "質地柔軟，能當作各種東西的材料，還能將它燒制定型，製成磚塊。"
    },
    {
      "pkmId": "pkm_s1_123",
      "altPkmIds": [],
      "number": "No. 118",
      "name": "土王",
      "name_en": "Clodsire",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0980.webp",
      "specialties": [
        "亂撒",
        "重踏"
      ],
      "dropItem": "軟塌塌黏土",
      "dropItemEn": "Squishy clay",
      "dropIcon": "assets/item_sprites/60px-Bag_軟塌塌黏土_Pokopia_Sprite.png",
      "dropDesc": "質地柔軟，能當作各種東西的材料，還能將它燒制定型，製成磚塊。"
    },
    {
      "pkmId": "pkm_s1_138",
      "altPkmIds": [],
      "number": "No. 133",
      "name": "灰塵山",
      "name_en": "Garbodor",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0569.webp",
      "specialties": [
        "回收利用",
        "亂撒"
      ],
      "dropItem": "不可燃垃圾",
      "dropItemEn": "Nonburnable garbage",
      "dropIcon": "assets/item_sprites/60px-Bag_不可燃垃圾_Pokopia_Sprite.png",
      "dropDesc": "隨地散落的垃圾，似乎有一些寶可夢很喜歡。"
    },
    {
      "pkmId": "pkm_s1_190",
      "altPkmIds": [],
      "number": "No. 183",
      "name": "燃燒蟲",
      "name_en": "Larvesta",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0636.webp",
      "specialties": [
        "點火",
        "亂撒"
      ],
      "dropItem": "線團",
      "dropItemEn": "Twine",
      "dropIcon": "assets/item_sprites/60px-Bag_線團_Pokopia_Sprite.png",
      "dropDesc": "破壞布材質的垃圾就能獲得，蟲屬性寶可夢有時也會製作。"
    },
    {
      "pkmId": "pkm_s1_191",
      "altPkmIds": [],
      "number": "No. 184",
      "name": "火神蛾",
      "name_en": "Volcarona",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0637.webp",
      "specialties": [
        "點火",
        "亂撒"
      ],
      "dropItem": "線團",
      "dropItemEn": "Twine",
      "dropIcon": "assets/item_sprites/60px-Bag_線團_Pokopia_Sprite.png",
      "dropDesc": "破壞布材質的垃圾就能獲得，蟲屬性寶可夢有時也會製作。"
    },
    {
      "pkmId": "pkm_s1_211",
      "altPkmIds": [],
      "number": "No. 203",
      "name": "晶光芽",
      "name_en": "Glimmet",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0969.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "鐵",
      "dropItemEn": "Iron ore",
      "dropIcon": "assets/item_sprites/60px-Bag_鐵_Pokopia_Sprite.png",
      "dropDesc": "能從鐵礦石提取的金屬。有時會混在金屬垃圾中。"
    },
    {
      "pkmId": "pkm_s1_212",
      "altPkmIds": [],
      "number": "No. 204",
      "name": "晶光花",
      "name_en": "Glimmora",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0970.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "鐵",
      "dropItemEn": "Iron ore",
      "dropIcon": "assets/item_sprites/60px-Bag_鐵_Pokopia_Sprite.png",
      "dropDesc": "能從鐵礦石提取的金屬。有時會混在金屬垃圾中。"
    },
    {
      "pkmId": "pkm_s1_245",
      "altPkmIds": [],
      "number": "No. 237",
      "name": "大顎蟻",
      "name_en": "Trapinch",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0328.webp",
      "specialties": [
        "重踏",
        "亂撒"
      ],
      "dropItem": "軟塌塌黏土",
      "dropItemEn": "Squishy clay",
      "dropIcon": "assets/item_sprites/60px-Bag_軟塌塌黏土_Pokopia_Sprite.png",
      "dropDesc": "質地柔軟，能當作各種東西的材料，還能將它燒制定型，製成磚塊。"
    },
    {
      "pkmId": "pkm_s1_248",
      "altPkmIds": [],
      "number": "No. 240",
      "name": "青綿鳥",
      "name_en": "Swablu",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0333.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "棉花",
      "dropItemEn": "Fluff",
      "dropIcon": "assets/item_sprites/60px-Bag_棉花_Pokopia_Sprite.png",
      "dropDesc": "軟綿綿的觸感，欲罷不能，有時也有寶可夢會“亂撒”它。"
    },
    {
      "pkmId": "pkm_s1_249",
      "altPkmIds": [],
      "number": "No. 241",
      "name": "七夕青鳥",
      "name_en": "Altaria",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0334.webp",
      "specialties": [
        "亂撒",
        "飛翔"
      ],
      "dropItem": "棉花",
      "dropItemEn": "Fluff",
      "dropIcon": "assets/item_sprites/60px-Bag_棉花_Pokopia_Sprite.png",
      "dropDesc": "軟綿綿的觸感，欲罷不能，有時也有寶可夢會“亂撒”它。"
    },
    {
      "pkmId": "pkm_s1_256",
      "altPkmIds": [],
      "number": "No. 248",
      "name": "藤藤蛇",
      "name_en": "Snivy",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0495.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "藤蔓繩",
      "dropItemEn": "Vine rope",
      "dropIcon": "assets/item_sprites/60px-Bag_藤蔓繩_Pokopia_Sprite.png",
      "dropDesc": "將長在高處或洞窟等處的植物蔓藤切斷就會獲得。"
    },
    {
      "pkmId": "pkm_s1_257",
      "altPkmIds": [],
      "number": "No. 249",
      "name": "青藤蛇",
      "name_en": "Servine",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0496.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "藤蔓繩",
      "dropItemEn": "Vine rope",
      "dropIcon": "assets/item_sprites/60px-Bag_藤蔓繩_Pokopia_Sprite.png",
      "dropDesc": "將長在高處或洞窟等處的植物蔓藤切斷就會獲得。"
    },
    {
      "pkmId": "pkm_s1_258",
      "altPkmIds": [],
      "number": "No. 250",
      "name": "君主蛇",
      "name_en": "Serperior",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0497.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "藤蔓繩",
      "dropItemEn": "Vine rope",
      "dropIcon": "assets/item_sprites/60px-Bag_藤蔓繩_Pokopia_Sprite.png",
      "dropDesc": "將長在高處或洞窟等處的植物蔓藤切斷就會獲得。"
    },
    {
      "pkmId": "pkm_s1_281",
      "altPkmIds": [],
      "number": "No. 273",
      "name": "戰槌龍",
      "name_en": "Rampardos",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0409.webp",
      "specialties": [
        "碾壓",
        "亂撒"
      ],
      "dropItem": "石頭",
      "dropItemEn": "Stone",
      "dropIcon": "assets/item_sprites/60px-Bag_石頭_Pokopia_Sprite.png",
      "dropDesc": "隨處可見的普通石頭，能成為各種東西的材料。"
    },
    {
      "pkmId": "pkm_s1_283",
      "altPkmIds": [],
      "number": "No. 275",
      "name": "護城龍",
      "name_en": "Bastiodon",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0411.webp",
      "specialties": [
        "碾壓",
        "亂撒"
      ],
      "dropItem": "石頭",
      "dropItemEn": "Stone",
      "dropIcon": "assets/item_sprites/60px-Bag_石頭_Pokopia_Sprite.png",
      "dropDesc": "隨處可見的普通石頭，能成為各種東西的材料。"
    },
    {
      "pkmId": "pkm_s1_285",
      "altPkmIds": [],
      "number": "No. 277",
      "name": "怪顎龍",
      "name_en": "Tyrantrum",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0697.webp",
      "specialties": [
        "碾壓",
        "亂撒"
      ],
      "dropItem": "石頭",
      "dropItemEn": "Stone",
      "dropIcon": "assets/item_sprites/60px-Bag_石頭_Pokopia_Sprite.png",
      "dropDesc": "隨處可見的普通石頭，能成為各種東西的材料。"
    },
    {
      "pkmId": "pkm_s1_287",
      "altPkmIds": [],
      "number": "No. 279",
      "name": "冰雪巨龍",
      "name_en": "Aurorus",
      "category": "main",
      "categoryName": "主圖鑑",
      "sprite": "assets/pkm_sprites/pkm_icon_0699.webp",
      "specialties": [
        "碾壓",
        "亂撒"
      ],
      "dropItem": "石頭",
      "dropItemEn": "Stone",
      "dropIcon": "assets/item_sprites/60px-Bag_石頭_Pokopia_Sprite.png",
      "dropDesc": "隨處可見的普通石頭，能成為各種東西的材料。"
    },
    {
      "pkmId": "pkm_s1_311",
      "altPkmIds": [],
      "number": "No. 003",
      "name": "毽子棉",
      "name_en": "Jumpluff",
      "category": "event",
      "categoryName": "活動",
      "sprite": "assets/pkm_sprites/pkm_icon_0189.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "棉花",
      "dropItemEn": "Fluff",
      "dropIcon": "assets/item_sprites/60px-Bag_棉花_Pokopia_Sprite.png",
      "dropDesc": "軟綿綿的觸感，欲罷不能，有時也有寶可夢會“亂撒”它。"
    },
    {
      "pkmId": "pkm_s1_313",
      "altPkmIds": [],
      "number": "No. 005",
      "name": "基拉祈",
      "name_en": "Jirachi",
      "category": "event",
      "categoryName": "活動",
      "sprite": "assets/pkm_sprites/pkm_icon_0385.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "星星沙子",
      "dropItemEn": "Stardust",
      "dropIcon": "assets/item_sprites/60px-Bag_星星沙子_Pokopia_Sprite.png",
      "dropDesc": "加工後會變成星星碎片的沙子。可以在夢島獲得。"
    },
    {
      "pkmId": "pkm_s2_1",
      "altPkmIds": [],
      "number": "No. 001",
      "name": "大舌貝",
      "name_en": "Shellder",
      "category": "underwater",
      "categoryName": "海底",
      "sprite": "assets/pkm_sprites/pkm_icon_0090.webp",
      "specialties": [
        "擦亮",
        "亂撒"
      ],
      "dropItem": "貝殼",
      "dropItemEn": "Seashell",
      "dropIcon": "assets/item_sprites/60px-Bag_貝殼_Pokopia_Sprite.png",
      "dropDesc": "掉落在沙灘上的普通貝殼，也可以作為蓋房子的材料。"
    },
    {
      "pkmId": "pkm_s2_2",
      "altPkmIds": [],
      "number": "No. 002",
      "name": "刺甲貝",
      "name_en": "Cloyster",
      "category": "underwater",
      "categoryName": "海底",
      "sprite": "assets/pkm_sprites/pkm_icon_0091.webp",
      "specialties": [
        "擦亮",
        "亂撒"
      ],
      "dropItem": "貝殼",
      "dropItemEn": "Seashell",
      "dropIcon": "assets/item_sprites/60px-Bag_貝殼_Pokopia_Sprite.png",
      "dropDesc": "掉落在沙灘上的普通貝殼，也可以作為蓋房子的材料。"
    },
    {
      "pkmId": "pkm_s2_4",
      "altPkmIds": [],
      "number": "No. 004",
      "name": "海刺龍",
      "name_en": "Seadra",
      "category": "underwater",
      "categoryName": "海底",
      "sprite": "assets/pkm_sprites/pkm_icon_0117.webp",
      "specialties": [
        "滋潤",
        "亂撒"
      ],
      "dropItem": "顏料（黑）",
      "dropItemEn": "Black paint",
      "dropIcon": "assets/item_sprites/60px-Bag_顏料（黑）_Pokopia_Sprite.png",
      "dropDesc": "碾壓樹果製成的顔料。是「彩繪」時的必需品。"
    },
    {
      "pkmId": "pkm_s2_5",
      "altPkmIds": [],
      "number": "No. 005",
      "name": "刺龍王",
      "name_en": "Kingdra",
      "category": "underwater",
      "categoryName": "海底",
      "sprite": "assets/pkm_sprites/pkm_icon_0230.webp",
      "specialties": [
        "滋潤",
        "亂撒"
      ],
      "dropItem": "顏料（黑）",
      "dropItemEn": "Black paint",
      "dropIcon": "assets/item_sprites/60px-Bag_顏料（黑）_Pokopia_Sprite.png",
      "dropDesc": "碾壓樹果製成的顔料。是「彩繪」時的必需品。"
    },
    {
      "pkmId": "pkm_s2_44",
      "altPkmIds": [],
      "number": "No. 042",
      "name": "破破舵輪",
      "name_en": "Dhelmise",
      "category": "underwater",
      "categoryName": "海底",
      "sprite": "assets/pkm_sprites/pkm_icon_0781.webp",
      "specialties": [
        "栽培",
        "亂撒"
      ],
      "dropItem": "不可燃垃圾",
      "dropItemEn": "Nonburnable garbage",
      "dropIcon": "assets/item_sprites/60px-Bag_不可燃垃圾_Pokopia_Sprite.png",
      "dropDesc": "隨地散落的垃圾，似乎有一些寶可夢很喜歡。"
    },
    {
      "pkmId": "pkm_s3_1",
      "altPkmIds": [],
      "number": "No. 001",
      "name": "綠毛蟲",
      "name_en": "Caterpie",
      "category": "dazzling",
      "categoryName": "閃耀",
      "sprite": "assets/pkm_sprites/pkm_icon_0010.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "線團",
      "dropItemEn": "Twine",
      "dropIcon": "assets/item_sprites/60px-Bag_線團_Pokopia_Sprite.png",
      "dropDesc": "破壞布材質的垃圾就能獲得，蟲屬性寶可夢有時也會製作。"
    },
    {
      "pkmId": "pkm_s3_2",
      "altPkmIds": [],
      "number": "No. 002",
      "name": "鐵甲蛹",
      "name_en": "Metapod",
      "category": "dazzling",
      "categoryName": "閃耀",
      "sprite": "assets/pkm_sprites/pkm_icon_0011.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "線團",
      "dropItemEn": "Twine",
      "dropIcon": "assets/item_sprites/60px-Bag_線團_Pokopia_Sprite.png",
      "dropDesc": "破壞布材質的垃圾就能獲得，蟲屬性寶可夢有時也會製作。"
    },
    {
      "pkmId": "pkm_s3_3",
      "altPkmIds": [],
      "number": "No. 003",
      "name": "巴大蝶",
      "name_en": "Butterfree",
      "category": "dazzling",
      "categoryName": "閃耀",
      "sprite": "assets/pkm_sprites/pkm_icon_0012.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "甜甜蜜",
      "dropItemEn": "Honey",
      "dropIcon": "assets/item_sprites/60px-Bag_甜甜蜜_Pokopia_Sprite.png",
      "dropDesc": "香甜的蜜。在住處使用後，住在那裡的寶可夢就會回來。"
    },
    {
      "pkmId": "pkm_s3_18",
      "altPkmIds": [],
      "number": "No. 018",
      "name": "小仙奶",
      "name_en": "Milcery",
      "category": "dazzling",
      "categoryName": "閃耀",
      "sprite": "assets/pkm_sprites/pkm_icon_0868.webp",
      "specialties": [
        "亂撒"
      ],
      "dropItem": "顏料（白）",
      "dropItemEn": "White paint",
      "dropIcon": "assets/item_sprites/60px-Bag_顏料（白）_Pokopia_Sprite.png",
      "dropDesc": "碾壓樹果製成的顔料。是「彩繪」時的必需品。"
    }
  ]
};
  if (typeof global !== 'undefined') global.POKOPIA_LITTER_DATA = LITTER_DATA;
  if (typeof module !== 'undefined' && module.exports) module.exports = LITTER_DATA;
})(typeof window !== 'undefined' ? window : globalThis);
