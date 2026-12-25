/* 無限正義鋼彈的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、boom 會飛回來的武器、ray 持續照射、rush 衝過去連斬
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本 */
UNIT('15045', {
  // 身上會照亮周圍的特效：位置、顏色、強度、範圍
  glow: {
    '0127': { at: [0, 7, 0], c: [.95, .22, .7], k: .8, r: 5 },
    '0020': { at: [0, 7, 0], c: [.95, .22, .7], k: .8, r: 5 },
    '0915': { at: [0, 2, 5], c: [.5, 1, .35], k: .5, r: 9, node: 'bipcore' }
  },
  forms: {
    A: {
      label: '背包合體', shield: '1126',
      weapons: [
        { name: '超級蜥蜴座光束軍刀', short: '光束軍刀', type: '格鬥', kind: 'melee', act: 'atk01', combo: '四連斬', trail: 1 },
        { name: '高能光束步槍', short: '光束步槍', type: '射擊', kind: 'beam', act: 'atk03', arm: ['bipr01', 'br'] },
        { name: '超級強力型光束砲', short: '光束砲', type: '射擊', kind: 'beam', act: 'atk02', wide: 1.15 },
        {
          name: '正義特殊', short: '正義特殊', type: '必殺', kind: 'ray', v: {
            stay: ['施放', [P('atk0_stay01', {}), P('atk0_stay02', { fade: .05 })]]
          }
        }
      ]
    },
    B: {
      label: '背包分離', shield: '1126', never: ['rnd', 'bs+bs'],
      weapons: [
        { name: '超級蜥蜴座光束軍刀（二刀流）', short: '二刀流', type: '格鬥', kind: 'melee', act: 'atk01', combo: '四連斬', trail: 1 },
        {
          name: '光束迴旋鏢［閃光刀鋒］', short: '光束迴旋鏢', type: '射擊', kind: 'boom', act: 'atk02', boom: {
            part: 'SE', fx: '0643', size: [.1, .06, .1], at: [.04, -.16, 4.57], pivot: [0, -3, -3], tip: [0, 9, 4.6],
            trail: '3159'
          }
        },
        { name: '獅鷲2型光束刃', short: '光束刃', type: '格鬥', kind: 'melee', act: 'atk03', combo: '三連踢' },
        {
          name: '正義 特殊', short: '正義特殊', type: '必殺', kind: 'rush', v: {
            stay: [
              '施放',
              [
                P('atk0_dash01', { v: [0, 92 * BOOST], trail: 1 }),
                P('atk0_dash02', { n: 2, v: [0, 92 * BOOST], trail: 1 }), P('atk0_dash03', { v: [0, 10], trail: 1 }),
                ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => P('atk0_stay0' + i, { fade: i > 1 ? 0 : .08, trail: 1 }))
              ]
            ]
          }
        }
      ]
    }
  },
  // 變形：rig 是變形動作所在的形態
  change: {
    A: { to: 'B', rig: 'B', label: '背包分離', seq: [P('change_ma', { r: 1.15, show: ['rnd'], fade: .05 })] },
    B: { to: 'A', rig: 'B', label: '背包合體', seq: [P('change_ms', { r: 1.15 })] }
  }
});
