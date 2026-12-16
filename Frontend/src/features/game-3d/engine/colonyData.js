// colonyData.js - Colony Data & Building Definitions
export const rnd = (a, b) => Math.random() * (b - a) + a;
export const irnd = (a, b) => Math.floor(rnd(a, b + 1));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const fmt = (n) => Math.floor(n).toLocaleString('tr-TR');

export const CREW_NAMES = [
  'Dr. Elena Gilbert', 'John Ares', 'Mert Arslan', 'Deniz Kaya', 'Ayşe Yılmaz', 'Can Öztürk',
  'Kaan Şahin', 'Zeynep Aksoy', 'Emre Çelik', 'Nil Yıldız', 'Barış Koç', 'Selin Güneş'
];

export const CREW_ROLES = [
  'Komutan', 'Mühendis', 'Bilim İnsanı', 'Doktor', 'Çiftçi', 'Madenci', 'Teknisyen', 'Güvenlik'
];

export const AVATAR_BG = ['#e2703a', '#9d7bff', '#3ddc97', '#f4c542', '#5bc8ff', '#ff7a7a'];

export const COLOR = {
  yaşam: '#e2703a',
  enerji: '#f4c542',
  bilim: '#5bc8ff',
  endüstri: '#9d7bff',
  mars: 0xe2703a,
  marsDark: 0x933b19,
  sand: 0xd6a378,
  rock: 0x5a4840,
  metal: 0x8aa0b0,
  darkMetal: 0x2e3842,
  glass: 0x88d4f5,
  green: 0x3ddc97,
  gold: 0xf4c542,
  violet: 0x9d7bff,
  blue: 0x5bc8ff,
  red: 0xff5c5c,
};

export const BUILD_DEFS = {
  habitat: { name: 'Habitat Modülü', k: 'yaşam', icon: '⬢', cost: 120, desc: 'Yaşam modülü — personel barınma ve yaşam destek ünitesi.' },
  solar: { name: 'Güneş Paneli Dizisi', k: 'enerji', icon: '☀', cost: 90, desc: 'Fotovoltaik panel dizisi, gün ışığında enerji üretir.' },
  water: { name: 'Yeraltı Su Sondaj İstasyonu', k: 'yaşam', icon: '💧', cost: 110, desc: 'Permafrost tabakasından termal sondajla su çıkarma ünitesi.' },
  farm: { name: 'Hidroponik Tarım Serası', k: 'yaşam', icon: '❋', cost: 130, desc: 'Hidroponik tarım — taze besin ve oksijen üretimi.' },
  mine: { name: 'Regolit Maden Ocağı', k: 'endüstri', icon: '◮', cost: 100, desc: 'Regolit kazısı — parça ve metal cevheri.' },
  lab: { name: 'Araştırma Laboratuvarı', k: 'bilim', icon: '⚛', cost: 150, desc: 'Biyoloji, jeoloji ve teknoloji analiz üssü.' },
  rocket: { name: 'Fırlatma Kulesi', k: 'endüstri', icon: '▲', cost: 200, desc: 'Yörünge istasyonuyla bağlantı ve kargo noktası.' },
};

export const LOG_MSGS = [
  ['ok', 'Solar dizisi B yeniden kalibre edildi.'],
  ['info', 'Rover "Pato-2" 14 km² kaya örneği topladı.'],
  ['warn', 'Habitat-2 havalandırma filtresinde tıkanma tespit edildi.'],
  ['ok', 'Tarım modülü ilk mahsul hasadını tamamladı: +42 kg.'],
  ['info', 'Maden ocağı-1 yeni cevher damarı açtı.'],
  ['bad', 'Toz fırtınası: dış operasyonlar 3 saat askıya alındı.'],
];

export const ALERTS = [
  'Oksijen rezervi kritik seviyeye düştü!',
  'Toz fırtınası yaklaşıyor — dış operasyonlar kısıtlı.',
  'Habitat-2 basınç sızıntısı tespit edildi, onarım gerekli.',
  'Enerji talebi kapasiteyi aştı, yük önceliği uygulanıyor.',
];

const ROLE_MAP = {
  1: 'Komutan',
  2: 'Mühendis',
  3: 'Bilim İnsanı',
  4: 'Doktor',
  5: 'Çiftçi',
  6: 'Madenci',
  7: 'Teknisyen',
  8: 'Güvenlik',
  'Commander': 'Komutan',
  'Engineer': 'Mühendis',
  'Scientist': 'Bilim İnsanı',
  'Medic': 'Doktor',
  'Farmer': 'Çiftçi',
  'Miner': 'Madenci',
  'Operator': 'Teknisyen',
  'Security': 'Güvenlik',
};

export function createColony(
  backendOverview = null,
  backendBuildings = null,
  backendColonists = null,
  backendSceneState = null
) {
  // Default fallback layout positions (widened for proportional monumental building scales)
  const defaultBuilds = [
    { id: 2, t: 'habitat', n: 'Ares Yaşam Modülü', x: 0, z: 0, k: 'yaşam', lvl: 2, hp: 96, isActive: true },
    { id: 22, t: 'habitat', n: 'Habitat-2 Destek Ünitesi', x: 24, z: 14, k: 'yaşam', lvl: 1, hp: 88, isActive: true },
    { id: 1, t: 'solar', n: 'Güneş Paneli Tarlası', x: 36, z: -24, k: 'enerji', lvl: 3, hp: 100, isActive: true },
    { id: 4, t: 'water', n: 'Yeraltı Su Sondaj İstasyonu', x: 52, z: -6, k: 'yaşam', lvl: 2, hp: 90, isActive: true },
    { id: 6, t: 'lab', n: 'Mars Araştırma Laboratuvarı', x: 14, z: -38, k: 'bilim', lvl: 3, hp: 92, isActive: true },
    { id: 5, t: 'mine', n: 'Regolit Maden Ocağı', x: -34, z: 20, k: 'endüstri', lvl: 2, hp: 85, isActive: true },
    { id: 3, t: 'farm', n: 'Hidroponik Tarım Serası', x: 6, z: 42, k: 'yaşam', lvl: 1, hp: 95, isActive: true },
    { id: 7, t: 'rocket', n: 'Fırlatma Kulesi', x: 64, z: 34, k: 'endüstri', lvl: 1, hp: 100, isActive: true },
  ];

  // Multi-slot deterministic coordinates so new buildings of the same type never overlap
  const BUILDING_SLOTS = {
    1: { t: 'habitat', k: 'yaşam', slots: [[0, 0], [24, 14], [-24, -14], [28, 34], [-30, -34]] },
    2: { t: 'solar', k: 'enerji', slots: [[36, -24], [56, -36], [32, -48], [66, -18], [50, -58]] },
    3: { t: 'farm', k: 'yaşam', slots: [[6, 42], [-26, 44], [38, 46], [-44, 28], [8, 70]] },
    4: { t: 'mine', k: 'endüstri', slots: [[-34, 20], [-56, 12], [-50, -18], [-64, 34], [-68, -4]] },
    5: { t: 'water', k: 'yaşam', slots: [[52, -6], [72, 10], [66, -32], [80, -10], [48, 16]] },
    6: { t: 'lab', k: 'bilim', slots: [[14, -38], [-14, -44], [-38, -46], [18, -64], [-16, -68]] },
  };

  let builds = defaultBuilds;

  if (backendSceneState && Array.isArray(backendSceneState.buildings) && backendSceneState.buildings.length > 0) {
    builds = backendSceneState.buildings.map((b) => ({
      id: b.id,
      t: b.modelKey || 'habitat',
      k: b.category || 'yaşam',
      n: b.name,
      lvl: b.level ?? 1,
      hp: b.health ?? 100,
      isActive: b.isActive !== false,
      workers: b.workers ?? 0,
      maxWorkers: b.maxWorkers ?? 4,
      powerProduction: b.powerProduction ?? 0,
      powerConsumption: b.powerConsumption ?? 0,
      x: Number(b.x),
      z: Number(b.z),
    }));

    if (!builds.some(b => b.t === 'rocket')) {
      builds.push({ id: 99, t: 'rocket', n: 'Fırlatma Kulesi', x: 64, z: 34, k: 'endüstri', lvl: 1, hp: 100, isActive: true });
    }
  } else if (backendBuildings && Array.isArray(backendBuildings) && backendBuildings.length > 0) {
    const typeCount = {};
    builds = backendBuildings.map((b) => {
      const idx = typeCount[b.buildingType] || 0;
      typeCount[b.buildingType] = idx + 1;
      const preset = BUILDING_SLOTS[b.buildingType] || { t: 'habitat', k: 'yaşam', slots: [[0, 0]] };
      let coords;
      if (idx < preset.slots.length) {
        coords = preset.slots[idx];
      } else {
        const ang = (Number(b.buildingType) || 1) * 1.1 + idx * 0.65;
        const rad = 74 + (idx - preset.slots.length) * 16;
        coords = [Math.round(Math.cos(ang) * rad), Math.round(Math.sin(ang) * rad)];
      }
      return {
        id: b.id,
        t: preset.t,
        k: preset.k,
        n: b.name,
        lvl: b.level ?? 1,
        hp: b.health ?? 100,
        isActive: b.isActive !== false,
        workers: b.workers ?? 0,
        maxWorkers: b.maxWorkers ?? 4,
        powerProduction: b.powerProduction ?? 0,
        powerConsumption: b.powerConsumption ?? 0,
        x: coords[0],
        z: coords[1],
      };
    });

    if (!builds.some(b => b.t === 'rocket')) {
      builds.push({ id: 99, t: 'rocket', n: 'Fırlatma Kulesi', x: 64, z: 34, k: 'endüstri', lvl: 1, hp: 100, isActive: true });
    }
  }

  let crew = [];
  if (backendColonists && Array.isArray(backendColonists) && backendColonists.length > 0) {
    crew = backendColonists.map((c, i) => {
      const roleStr = ROLE_MAP[c.role] || (typeof c.role === 'string' ? c.role : CREW_ROLES[i % CREW_ROLES.length]);
      return {
        id: c.id,
        name: c.name,
        role: roleStr,
        hp: c.health ?? 100,
        morale: c.morale ?? 100,
        stamina: c.stamina ?? 100,
        buildingId: c.buildingId,
        status: 'ok',
        bg: AVATAR_BG[i % AVATAR_BG.length],
        initials: (c.name || 'K').split(' ').map((w) => w[0]).join('').slice(0, 2),
        wx: rnd(-35, 35),
        wz: rnd(-35, 35),
      };
    });
  } else {
    crew = CREW_NAMES.map((name, i) => ({
      id: i + 1,
      name,
      role: CREW_ROLES[i % CREW_ROLES.length],
      hp: irnd(75, 100),
      status: 'ok',
      bg: AVATAR_BG[i % AVATAR_BG.length],
      initials: name.split(' ').map((w) => w[0]).join('').slice(0, 2),
      wx: rnd(-35, 35),
      wz: rnd(-35, 35),
    }));
  }

  const stats = backendOverview?.stats;

  return {
    sol: stats?.sol ?? 2,
    builds,
    crew,
    res: {
      su: {
        name: 'Su',
        icon: '💧',
        v: stats ? Number(stats.water) : 76,
        cap: stats ? Number(stats.maxWater || 100) : 100,
        acc: '#5bc8ff',
        per: 42,
      },
      oksijen: {
        name: 'Oksijen',
        icon: '🫧',
        v: stats ? Number(stats.oxygen) : 88,
        cap: stats ? Number(stats.maxOxygen || 100) : 100,
        acc: '#3ddc97',
        per: 1.6,
      },
      enerji: {
        name: 'Enerji',
        icon: '⚡',
        v: stats ? Number(stats.power) : 250,
        cap: stats ? Number(stats.maxPower || 250) : 250,
        acc: '#f4c542',
        per: 6,
      },
      besin: {
        name: 'Besin',
        icon: '🌾',
        v: stats ? Number(stats.food) : 296,
        cap: stats ? Number(stats.maxFood || 500) : 500,
        acc: '#9d7bff',
        per: -9,
      },
      parca: {
        name: 'Parça',
        icon: '⚙️',
        v: stats ? Number(stats.minerals) : 1000,
        cap: 5000,
        acc: '#e2703a',
        per: 3.5,
      },
    },
  };
}
