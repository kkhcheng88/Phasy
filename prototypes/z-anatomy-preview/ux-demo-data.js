// Multi-muscle UX demo data (4 full playable muscles for 肩頂痠緊 + Ear/Temple pain!)
// Grounded strictly in Travell & Simons + Trail Guide physiotherapy principles (zero TCM).

export const PAIN_AREAS = [
  {
    id: 'shoulder',
    label: '肩頂痠緊',
    skinName: 'Posterior region of neck',
    shortDesc: '肩頂與頸肩交界緊繃沉重',
    candidates: [
      {
        muscleId: 'm-trap-upper',
        relation: 'local',
        badge: '#1 最常見（表層）',
        reason: '覆蓋整個肩頂最表層，久坐聳肩最易打結；多數肩頂痠緊都在這裡找到硬結。',
        playable: true,
      },
      {
        muscleId: 'm-levator-scapulae',
        relation: 'local',
        badge: '#2 轉頭卡痛（深層）',
        reason: '藏在斜方肌下方，連到肩胛骨頂角；轉頭卡緊或落枕感常是這條引起。',
        playable: true,
      },
      {
        muscleId: 'm-supraspinatus',
        relation: 'local',
        badge: '#3 抬手肩頂痛（深層）',
        reason: '藏在肩胛骨最上方凹槽內；舉手梳頭或穿衣時肩頂外側痠痛最常見。',
        playable: true,
      },
      {
        muscleId: 'm-splenius-capitis',
        relation: 'local',
        badge: '#4 後頸痠硬（中層）',
        reason: '位於後頸側後方（耳後往後頸斜下），低頭玩手機久了非常容易痠緊，並牽涉到後腦與頭頂。',
        playable: true,
      },
    ],
  },
  {
    id: 'mastoid',
    label: '耳後／頸側痛',
    skinName: 'Mastoid region',
    shortDesc: '耳後乳突與頸側僵硬抽痛',
    candidates: [
      {
        muscleId: 'm-trap-upper',
        relation: 'distant',
        badge: '#1 遠端牽涉元兇',
        reason: '肩頸最厚那條筋的激痛點會沿頸側向上牽涉到耳後。',
        playable: true,
      },
      {
        muscleId: 'm-levator-scapulae',
        relation: 'local',
        badge: '#2 頸後深層卡痛',
        reason: '沿頸後外側延伸到肩胛骨頂角，轉頭看側邊特別緊。',
        playable: true,
      },
      {
        muscleId: 'm-splenius-capitis',
        relation: 'local',
        badge: '#3 後頸與耳後痠緊',
        reason: '位於後頸側後方，低頭看手機或轉頭卡痛時常在這裡找到明顯硬結。',
        playable: true,
      },
    ],
  },
  {
    id: 'temple',
    label: '太陽穴痛',
    skinName: 'Temporal region',
    shortDesc: '太陽穴一帶單側抽痛／緊繃頭痛',
    candidates: [
      {
        muscleId: 'm-trap-upper',
        relation: 'distant',
        badge: '#1 經典遠端牽涉',
        reason: '太陽穴抽痛最常見的遠端來源其實在肩頸！按壓肩頂常會引出太陽穴痛。',
        playable: true,
      },
      {
        muscleId: 'm-levator-scapulae',
        relation: 'distant',
        badge: '#2 後頸連帶僵硬',
        reason: '若同時覺得後頸與肩胛頂角很緊，建議一併檢查這條深層肌肉。',
        playable: true,
      },
    ],
  },
];

export const MUSCLES_DATA = {
  'm-trap-upper': {
    muscleId: 'm-trap-upper',
    nameZh: '斜方肌上部',
    nameEn: 'Upper Trapezius',
    layerLabel: '表層肌肉',
    referralEssential: ['Posterior region of neck', 'Lateral region of neck', 'Mastoid region', 'Temporal region'],
    referralSpillover: ['Parotideomasseteric region', 'Zygomatic region', 'Orbital region', 'Occipital region'],
    localSkinParts: ['Posterior region of neck', 'Lateral region of neck'],
    avoidSummary: '避開頸側黃線（副神經）與藍線（頸外靜脈），只在肩頂厚實肌腹操作。',
    trps: [
      {
        id: 'trp1', num: '1', nameZh: '點 1 · 肩頸中點前緣', type: 'central',
        technique: 'pinch', techniqueLabel: '雙指輕捏檢查', landmarkId: 'acromion',
        landmarkHint: '先摸到「肩膀最外側骨頭」，向頸側滑入一半，用拇指與食指輕輕捏起最厚那條筋。',
        pressCueByPain: {
          shoulder: '輕捏硬結維持 5 秒，問對方：「這是不是平時肩頂那種痠緊？」',
          mastoid: '輕捏肩頂維持 5 秒，問對方：「有沒有向上扯到耳後那種痛？」',
          temple: '輕捏肩頂維持 5 秒，問對方：「有沒有引出太陽穴那種抽痛？」',
        },
        rightAmount: '微痠脹（約 5–6/10）即可，不用用力猛捏。',
        snap: { rx: 0.62, ry: 0.24, prefer: 'topFront' },
        distantTargetByPain: { temple: 'Temporal region', mastoid: 'Mastoid region' },
        defaultDistantSkin: 'Temporal region',
      },
      {
        id: 'trp2', num: '2', nameZh: '點 2 · 肩頸後上方', type: 'central',
        technique: 'flat', techniqueLabel: '拇指垂直平按', landmarkId: 'c7',
        landmarkHint: '摸到低頭時「頸後最凸骨頭」，向痛側斜上方滑開約 3 隻手指寬。',
        pressCueByPain: {
          shoulder: '用拇指平穩向內下方按 5 秒，看看是不是平時肩頂偏後的深層痠痛。',
          mastoid: '平按 5 秒，看看有沒有連向後頸與耳後的僵硬感。',
          temple: '平按 5 秒確認後頸偏後有沒有明顯硬結。',
        },
        rightAmount: '穩定深層痠脹感，避開脊椎正中骨頭。',
        snap: { rx: 0.38, ry: 0.34, prefer: 'back' },
        distantTargetByPain: { mastoid: 'Mastoid region' },
        defaultDistantSkin: 'Mastoid region',
      },
      {
        id: 'trp3', num: '3', nameZh: '點 3 · 後腦下緣附著點', type: 'attachment',
        technique: 'gentle', techniqueLabel: '指腹輕觸確認', landmarkId: 'occipital',
        landmarkHint: '沿後頸摸到「後腦骨下緣」，向痛側橫移約 1.5 隻手指寬。',
        pressCueByPain: {
          shoulder: '此處是接骨端，只用指腹輕按確認即可，切忌大力猛按。',
          mastoid: '指腹輕觸 3–5 秒確認耳後根部有否拉緊。',
          temple: '此處屬接骨點，先鬆開點 1 通常就會一併舒緩。',
        },
        rightAmount: '注意：附著點容易發炎，切勿大力猛按或拔罐。',
        snap: { rx: 0.22, ry: 0.84, prefer: 'back' },
        distantTargetByPain: {},
        defaultDistantSkin: 'Occipital region',
      },
    ],
    cupSnap: { rx: 0.50, ry: 0.30, prefer: 'back' },
    pathRange: { rx0: 0.24, rx1: 0.80, ry0: 0.44, ry1: 0.20 },
    massage: {
      hold: { title: '定點按壓', seconds: 60, cue: '輕捏或壓穩痛點，保持舒服的微痠感維持 60 秒，待硬結慢慢鬆軟再放手。', rightAmount: '舒服微痠、能自然深呼吸即可；若手麻或刺痛請即減力。' },
      glide: { title: '順著推開', seconds: 60, cue: '塗少量按摩油或隔薄衣，由頸根外側順著肌肉慢慢推向肩膀，重複 8–10 次。', rightAmount: '動作放慢、力度平穩，推到骨頭前即收手。' },
    },
    cupping: {
      static: { title: '定罐（2 罐並排）', seconds: 180, cue: '沿肩頂厚實肌腹並排放置 2 個中號軟罐（約 4 cm，罐與罐之間留約 1–2 指間距），抽氣至皮膚微隆起，同時留罐 3–5 分鐘，一次鬆開整條緊繃肌束。', rightAmount: '輕微拉提感、皮膚微粉紅即可，絕不追求深紫瘀印；避開骨頭與頸側血管。' },
      sliding: { title: '塗油走罐', seconds: 120, cue: '塗足按摩油，用輕吸力沿肩頂金色軌道來回慢滑 6–8 趟（約 2 分鐘）。', rightAmount: '吸力比定罐更輕，滑動順暢不拉扯皮膚。' },
    },
    stretch: { title: '坐姿側傾伸展', seconds: 30, cue: '坐直、痛側手扶椅邊固定肩膀，頭輕傾向對側並深呼吸 30 秒。', rightAmount: '肩頸溫和拉長即可，不應有尖銳痛。', cardKey: 'stretchTrap' },
  },

  'm-levator-scapulae': {
    muscleId: 'm-levator-scapulae',
    nameZh: '提肩胛肌',
    nameEn: 'Levator Scapulae',
    layerLabel: '深層肌肉（已自動透視外層）',
    referralEssential: ['Posterior region of neck', 'Interscapular region'],
    referralSpillover: ['Lateral region of neck', 'Scapular region'],
    localSkinParts: ['Posterior region of neck', 'Interscapular region'],
    avoidSummary: '避開外上側黃線（副神經），貼近肩胛骨頂角與頸後肌束操作。',
    trps: [
      {
        id: 'lev1', num: '1', nameZh: '點 1 · 肩胛骨頂角', type: 'central',
        technique: 'flat', techniqueLabel: '拇指斜向深壓', landmarkId: 'scapulaTop',
        landmarkHint: '摸到背部「肩胛骨頂角」，就在骨角正上方約半隻手指處，常有一粒很痠的硬結。',
        pressCueByPain: {
          shoulder: '用拇指向前下方穩壓 5 秒，問對方：「是不是肩胛頂角深處卡住、轉頭拉扯那種痛？」',
          mastoid: '穩壓 5 秒，問對方：「有沒有向上扯到頸側僵硬感？」',
          temple: '穩壓 5 秒確認肩胛頂角是否連帶緊繃。',
        },
        rightAmount: '慢慢沉入即可，痠脹感約 5–6/10，切勿急戳骨角。',
        snap: { rx: 0.78, ry: 0.14, prefer: 'back' },
        distantTargetByPain: { mastoid: 'Lateral region of neck' },
        defaultDistantSkin: 'Interscapular region',
      },
      {
        id: 'lev2', num: '2', nameZh: '點 2 · 頸後中段肌腹', type: 'central',
        technique: 'flat', techniqueLabel: '指腹向內平按', landmarkId: 'c7',
        landmarkHint: '由「頸後最凸骨頭」向痛側移 2 指、略上 1 指，隔著外層慢慢向內按。',
        pressCueByPain: {
          shoulder: '指腹穩壓 5 秒，確認是否重現肩頸深處拉緊感。',
          mastoid: '指腹穩壓 5 秒，看看有沒有扯向頸側與耳後下方。',
          temple: '按壓 5 秒確認頸後深處有無硬結。',
        },
        rightAmount: '溫和深沉痠脹感；若覺得麻請略往脊柱方向微調。',
        snap: { rx: 0.48, ry: 0.56, prefer: 'back' },
        distantTargetByPain: { mastoid: 'Lateral region of neck' },
        defaultDistantSkin: 'Posterior region of neck',
      },
    ],
    cupSnap: { rx: 0.70, ry: 0.24, prefer: 'back' },
    pathRange: { rx0: 0.36, rx1: 0.80, ry0: 0.70, ry1: 0.14 },
    massage: {
      hold: { title: '深層定點按壓', seconds: 60, cue: '用拇指慢慢沉入肩胛頂角硬結維持 60 秒，配合對方慢呼氣鬆開張力。', rightAmount: '慢沉慢放，約 5–6/10 舒服痠脹感即可。' },
      glide: { title: '順肌纖維慢推', seconds: 60, cue: '由頸後外側慢慢斜向下推往肩胛骨頂角，重複 6–8 次。', rightAmount: '速度放慢，推至骨角前放輕力度。' },
    },
    cupping: {
      static: { title: '定罐', seconds: 180, cue: '用中小號軟罐放於肩胛骨頂角略上方軟組織處，輕吸力留罐 3 分鐘。', rightAmount: '避開硬骨稜線與脊椎中線，皮膚微粉紅即可。' },
      sliding: { title: '短距走罐', seconds: 120, cue: '塗油後以輕吸力沿肩頸轉角金色軌道短距來回滑動 6 趟。', rightAmount: '吸力輕柔，避開硬骨與黃線神經。' },
    },
    stretch: { title: '低頭望腋下伸展', seconds: 30, cue: '坐直、痛側手扶椅邊，頭轉向對側 45 度再微微低頭望對側腋下，保持 30 秒。', rightAmount: '感覺肩胛頂角到後頸溫和拉長即可。', cardKey: 'stretchTrap' },
  },

  'm-supraspinatus': {
    muscleId: 'm-supraspinatus',
    nameZh: '棘上肌',
    nameEn: 'Supraspinatus',
    layerLabel: '深層肌肉（藏於肩胛骨上方凹槽）',
    referralEssential: ['Deltoid region', 'Scapular region'],
    referralSpillover: ['Posterior region of neck'],
    localSkinParts: ['Scapular region', 'Deltoid region'],
    avoidSummary: '凹槽深處有黃線（肩胛上神經），力度溫和均勻，避免用力壓在肩胛骨硬稜上。',
    trps: [
      {
        id: 'sup1', num: '1', nameZh: '點 1 · 肩胛骨上方凹槽中段', type: 'central',
        technique: 'flat', techniqueLabel: '拇指向下沉按', landmarkId: 'scapulaTop',
        landmarkHint: '摸到背部橫向凸起的肩胛骨稜線，手指往這條骨稜正上方滑進凹槽中段。',
        pressCueByPain: {
          shoulder: '用拇指順著凹槽向內下方穩壓 5 秒，問對方：「是不是抬手或穿衣時肩頂外側那股深處痠痛？」',
          mastoid: '穩壓凹槽 5 秒，確認肩頂深處是否同時打結。',
          temple: '穩壓凹槽 5 秒確認是否為肩頂連帶緊繃。',
        },
        rightAmount: '隔著外層肌肉穩穩沉入凹槽即可，切勿硬壓下方硬骨稜。',
        snap: { rx: 0.45, ry: 0.55, prefer: 'back' },
        distantTargetByPain: {},
        defaultDistantSkin: 'Deltoid region',
      },
      {
        id: 'sup2', num: '2', nameZh: '點 2 · 凹槽偏內側', type: 'central',
        technique: 'flat', techniqueLabel: '拇指平穩按壓', landmarkId: 'scapulaTop',
        landmarkHint: '從凹槽中段往脊椎方向移約 2 隻手指寬，靠內側軟肉處。',
        pressCueByPain: {
          shoulder: '平穩按壓 5 秒，問對方這點是不是同樣痠痛。',
          mastoid: '按壓 5 秒確認有無深層痠脹。',
          temple: '按壓 5 秒確認有無深層痠脹。',
        },
        rightAmount: '微痠脹感 5–6/10 即可。',
        snap: { rx: 0.22, ry: 0.60, prefer: 'back' },
        distantTargetByPain: {},
        defaultDistantSkin: 'Deltoid region',
      },
    ],
    cupSnap: { rx: 0.42, ry: 0.55, prefer: 'back' },
    pathRange: { rx0: 0.18, rx1: 0.78, ry0: 0.55, ry1: 0.50 },
    massage: {
      hold: { title: '凹槽定點按壓', seconds: 60, cue: '用拇指穩穩沉入肩胛骨上方凹槽的硬結，維持 60 秒讓深層肌肉放鬆。', rightAmount: '力度均勻溫和，不要壓在硬骨稜線上。' },
      glide: { title: '沿凹槽橫向慢推', seconds: 60, cue: '由凹槽內側順著骨槽慢慢橫推向外側肩峰方向，重複 8 次。', rightAmount: '貼著軟肉溝槽滑動，遇骨頭即收手。' },
    },
    cupping: {
      static: { title: '小罐定罐', seconds: 180, cue: '選用小號軟罐（約 3.5 cm）貼合凹槽軟組織，輕吸力留罐 3 分鐘。', rightAmount: '因近骨面，吸力必須比肩頂更輕。' },
      sliding: { title: '短距橫向走罐', seconds: 120, cue: '塗油後以極輕吸力沿凹槽短距滑動 6 趟。', rightAmount: '滑動順暢不扯皮，切勿跨過肩胛骨硬稜。' },
    },
    stretch: { title: '輕緩肩頸伸展', seconds: 30, cue: '痛側手臂自然垂低或輕置身後，頭部輕傾向對側深呼吸 30 秒。', rightAmount: '溫和放鬆即可，避免過度拉扯肩關節。', cardKey: 'stretchTrap' },
  },

  'm-splenius-capitis': {
    muscleId: 'm-splenius-capitis',
    nameZh: '頭夾肌',
    nameEn: 'Splenius Capitis',
    layerLabel: '後頸中層肌肉',
    referralEssential: ['Posterior region of neck', 'Occipital region'],
    referralSpillover: ['Mastoid region', 'Parietal region'],
    localSkinParts: ['Posterior region of neck', 'Occipital region'],
    avoidSummary: '後頸深處有椎動脈經過；只在後頸兩側軟肉處穩壓，避開脊椎正中骨頭與頸側前方血管，後頸不建議拔罐。',
    trps: [
      {
        id: 'spl1', num: '1', nameZh: '點 1 · 後頸中上段肌腹', type: 'central',
        technique: 'flat', techniqueLabel: '指腹斜向平按', landmarkId: 'occipital',
        landmarkHint: '從後腦骨下緣向下滑約 2 隻手指寬，偏離頸椎中線向外約 1.5 指寬的後頸軟肉處。',
        pressCueByPain: {
          shoulder: '用拇指或兩指指腹向內前方溫和穩壓 5 秒，問對方：「這點是不是平時後頸連向肩頂那種僵硬痠痛？」',
          mastoid: '溫和穩壓 5 秒，問對方：「有沒有引出後頸與耳後那股緊繃痛？」',
          temple: '溫和穩壓 5 秒，確認是否會向上引出後腦或頭頂悶痛。',
        },
        rightAmount: '後頸力度要比肩膀更溫和（約 4–5/10），切勿大力向喉嚨方向猛壓。',
        snap: { rx: 0.48, ry: 0.62, prefer: 'back' },
        distantTargetByPain: { mastoid: 'Mastoid region' },
        defaultDistantSkin: 'Occipital region',
      },
    ],
    cupSnap: { rx: 0.48, ry: 0.55, prefer: 'back' },
    pathRange: { rx0: 0.30, rx1: 0.68, ry0: 0.20, ry1: 0.80 },
    massage: {
      hold: { title: '後頸溫和定點按壓', seconds: 45, cue: '用拇指指腹穩穩輕壓後頸肌腹痛點 45 秒，保持呼吸平順，讓後頸僵硬慢慢化開。', rightAmount: '溫和痠脹（4–5/10）即可；如感頭暈或手麻請即鬆手。' },
      glide: { title: '後頸順肌纖維輕推', seconds: 45, cue: '由後腦下緣沿後頸外側慢慢往下推至頸根，重複 6–8 次。', rightAmount: '力度放輕，避開脊椎正中骨突。' },
    },
    cupping: {
      static: { title: '⚠️ 後頸不建議家用拔罐', seconds: 60, cue: '後頸空間窄且深層靠近椎動脈與髮際線，難以安全密合；建議改用「按摩」與「伸展」放鬆頭夾肌。', rightAmount: '後頸以溫和指壓與伸展最安全有效。' },
      sliding: { title: '⚠️ 後頸不建議走罐', seconds: 60, cue: '後頸區域較窄且近髮際，請改用「按摩」溫和指腹推按。', rightAmount: '保護後頸血管與脊椎安全為先。' },
    },
    stretch: { title: '後頸低頭微轉伸展', seconds: 30, cue: '坐直放鬆雙肩，輕輕低頭並將下巴微轉向對側鎖骨，感受後頸拉長保持 30 秒。', rightAmount: '溫和拉長感即可，不要用力硬扳後腦。', cardKey: 'stretchTrap' },
  },

  'm-scalenes': {
    muscleId: 'm-scalenes',
    nameZh: '斜角肌群',
    nameEn: 'Scalenes',
    layerLabel: '深層肌肉（頸側神經血管密集區，動作要極輕柔）',
    referralEssential: ['Lateral region of neck', 'Interscapular region'],
    referralSpillover: ['Deltoid region', 'Posterior region of neck'],
    localSkinParts: ['Lateral region of neck', 'Posterior region of neck'],
    avoidSummary: '極重要避開區：頸側有紅（鎖骨下／頸動脈）、藍（靜脈）、黃（臂神經叢），只能用指腹極輕柔按壓，嚴禁拔罐！',
    trps: [
      {
        id: 'sca1', num: '1', nameZh: '點 1 · 頸側鎖骨上方', type: 'central',
        technique: 'gentle', techniqueLabel: '指腹極輕柔按壓', landmarkId: 'acromion',
        landmarkHint: '在鎖骨中段上方約 2 隻手指處，側頸大斜筋後方一點的軟凹處（先確認沒有明顯脈搏跳動）。',
        pressCueByPain: {
          shoulder: '用指腹極輕柔向內按 5 秒，問對方：「有沒有引出肩頂、上背內側或手臂的痠脹感？」',
          mastoid: '指腹極輕柔按 5 秒，確認側頸深處有否明顯痠緊。',
          temple: '指腹極輕柔按 5 秒確認側頸深處是否緊繃。',
        },
        rightAmount: '注意：感到脈搏跳動、手臂發麻或電擊感，請立即鬆手移開！',
        snap: { rx: 0.55, ry: 0.42, prefer: 'topFront' },
        distantTargetByPain: {},
        defaultDistantSkin: 'Interscapular region',
      },
    ],
    cupSnap: { rx: 0.55, ry: 0.42, prefer: 'back' },
    pathRange: { rx0: 0.30, rx1: 0.72, ry0: 0.72, ry1: 0.20 },
    massage: {
      hold: { title: '極輕柔定點放鬆', seconds: 45, cue: '避開動脈跳動處，用兩隻手指指腹像按熟桃般極輕柔穩壓 45 秒，配合慢呼吸。', rightAmount: '力度只用 3–4/10！出現手麻或脈搏感即停。' },
      glide: { title: '輕柔向下撫順', seconds: 45, cue: '用指腹由耳下方側頸極輕柔向下撫順至鎖骨上方，重複 6–8 次。', rightAmount: '極輕力度，切勿深挖鎖骨凹槽。' },
    },
    cupping: {
      static: { title: '⚠️ 此區嚴禁拔罐', seconds: 60, cue: '斜角肌周圍佈滿頸動脈、靜脈與臂神經叢，屬於拔罐禁區！請改用「按摩」或「伸展」安全放鬆。', rightAmount: '切勿在頸前及頸側鎖骨凹槽拔罐。' },
      sliding: { title: '⚠️ 此區嚴禁走罐', seconds: 60, cue: '頸側血管神經淺層密集，請勿在此處走罐，建議切回「按摩」溫和指腹放鬆。', rightAmount: '保護頸側神經血管為第一原則。' },
    },
    stretch: { title: '頸側斜角肌伸展', seconds: 30, cue: '坐直、痛側手扶椅邊固定肩膀，頭輕傾向對側並微抬下巴望天花板 30 秒。', rightAmount: '感到頸側溫和拉開即可，不要頭暈或過度後仰。', cardKey: 'stretchTrap' },
  },
};

export const ILLUSTRATION_CARDS = {
  posture: {
    title: '受助者姿勢',
    img: './img/posture-seated.jpg',
    desc: '受助者坐於椅上、雙肩自然放鬆下沉；幫手站於身後雙手操作最省力。',
  },
  stretchTrap: {
    title: '坐姿伸展示範（30秒）',
    img: './img/stretch-upper-trap.jpg',
    desc: '痛側手輕扶椅邊固定肩膀，頭往對側輕傾，保持深呼吸 30 秒。',
  },
};
