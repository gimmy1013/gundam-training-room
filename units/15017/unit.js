/* 正義鋼彈的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、toss 丟出去會飛回來的迴旋鏢、gun 機關槍、rush 衝過去連斬、ram 往前衝撞
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本
   cam 是必殺的鏡頭，數字照遊戲腳本：[站哪裡, 靠近的速度, 看哪裡, 轉到幾度, 轉的速度] */
{
  const dash = 86 * BOOST, SLASH = '0165', BURST = ['0446', .8, .2];

  UNIT('15017', {
    // 身上會照亮周圍的特效：位置、顏色、強度、範圍
    glow: {
      '0020': { at: [0, 7, 0], c: [.95, .22, .7], k: .8, r: 5 },
      '0127': { at: [0, 7, 0], c: [.95, .22, .7], k: .8, r: 5 },
      '0597': { at: [0, 0, 0], c: [.95, .3, .6], k: .5, r: 5 }
    },
    forms: {
      A: {
        label: '一般形態',
        weapons: [
          { name: '蜥蜴座光束軍刀（二刀流）', short: '二刀流', type: '格鬥', kind: 'melee', act: 'atk01', combo: '四連斬', trail: 1 },
          {
            name: '光束迴旋鏢', short: '光束迴旋鏢', type: '射擊', kind: 'toss', act: 'atk02', toss: {
              model: '2226', parts: ['rqm_hand'], pivot: [-4.9, .1, 4.9], tip: [-11.4, .2, .9], trail: '3159'
            }
          },
          null,
          {
            name: '正義鋼彈 特殊', short: '正義特殊', type: '必殺', kind: 'rush', grab: 12,
            roam: [[-64, 49], [-6, 8], 60], v: {
              stay: [
                '施放',
                [
                  P('atk0_dash01', { v: [0, dash], trail: 1 }), P('atk0_dash02', { n: 2, v: [0, dash], trail: 1 }),
                  P('atk0_dash03', { v: [0, 10], trail: 1 }),
                  P('atk0_dash03', { from: 20, hold: .5, fade: 0, back: [['0106', 1]],
                      cam: [[0, 50, -300], 1, [0, 50, 40], 220, 1] }),
                  P('atk0_stay4', { fade: 0, grip: 0 }),
                  P('atk0_stay_1', { fade: 0, grip: 0, hit: [SLASH, 1.2], back: [['0521', .8, [0, 115, -250]]],
                      cam: [[0, 50, -70], 1, [0, 50, 40], 180, 1] }),
                  P('atk0_stay_1_1', { fade: 0, grip: 0, hit: [SLASH, 1], trail: 1,
                      cam: [[0, 50, -300], 1, [0, 50, 40], 220, 1] }),
                  P('atk0_stay_2', { fade: 0, grip: 0, hit: [SLASH, .8], cam: [[0, 50, -280], 1, [90, 50, 40], 220, 1] }),
                  P('atk0_stay4', { fade: 0, grip: 0, hit: BURST, cam: [[0, 40, -700], 1, [0, 40, 40], 160, 1] }),
                  P('atk0_stay_3', { to: 61, fade: 0, grip: 0, hit: BURST,
                      cam: [[0, 40, -280], .04, [0, 40, 40], -140, .04] }),
                  P('atk0_stay_3', { from: 62, fade: 0, hold: .25,
                      cam: [[-150, 60, -178], .06, [0, 45, -250], -140, .04] })
                ]
              ]
            }
          }
        ]
      },
      B: {
        label: '搭乘幻影00',
        weapons: [
          { name: '蜥蜴座光束軍刀（二刀流）', short: '二刀流', type: '格鬥', kind: 'melee', act: 'atk01', combo: '四連斬', trail: 1 },
          { name: '飛狼座光束步槍', short: '光束步槍', type: '射擊', kind: 'beam', act: 'atk02' },
          { name: '旋回砲塔機關砲', short: '機關砲', type: '射擊', kind: 'gun', act: 'atk03' },
          {
            name: '正義鋼彈 特殊', short: '正義特殊', type: '必殺', kind: 'ram', near: 500, light: [.6, .75, 1], v: {
              stay: ['施放', [P('atk00_stay01', {}), P('atk00_stay02', { fade: .05 })]]
            }
          }
        ]
      }
    },
    // 變形：rig 是變形動作所在的形態
    change: {
      A: { to: 'B', rig: 'B', label: '搭乘幻影00', seq: [P('change_ma', { r: 1.3, fade: .05 })] },
      B: { to: 'A', rig: 'B', label: '離開幻影00', seq: [P('change_ms', { r: 1.3 })] }
    }
  });
}
