/* 命運鋼彈的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、toss 丟出去會飛回來的迴旋鏢、ray 持續照射、rush 衝過去連斬
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本
   cam 是必殺的鏡頭，數字照遊戲腳本：[站哪裡, 靠近的速度, 看哪裡, 轉到幾度, 轉的速度] */
{
  const dash = 92 * BOOST, PALM = ['0292', 1]; // 掌之槍打中的爆光

  UNIT('16027', {
    // 身上會照亮周圍的特效：位置、顏色、強度、範圍
    glow: {
      '0349': { at: [0, 12, 0], c: [.95, .25, .6], k: .8, r: 8 },
      '0891': { at: [0, 0, 6], c: [.9, .45, .6], k: .5, r: 12 }
    },
    forms: {
      A: {
        label: '一般形態',
        weapons: [
          {
            name: '光束迴旋鏢［閃光之刃2式］', short: '光束迴旋鏢', type: '射擊', kind: 'toss', act: 'atk01', turn: 1, toss: {
              model: '2226', parts: ['l03_fe', 'r03_fe'], pivot: [-4.9, .1, 4.9], tip: [-11.4, .2, .9], trail: '3090'
            }
          },
          { name: '高能量光束步槍', short: '光束步槍', type: '射擊', kind: 'beam', act: 'atk02' },
          { name: '高能量長距離光束砲', short: '長距離砲', type: '射擊', kind: 'beam', act: 'atk03', wide: .15 },
          {
            name: '命運鋼彈特殊', short: '命運特殊', type: '必殺', kind: 'ray', light: [.6, .75, 1], v: {
              stay: ['施放', [P('atk0_stay01', {}), P('atk0_stay02', { fade: .05 })]]
            }
          }
        ]
      },
      B: {
        label: '光輪推進形態', never: ['l03_fe', 'r03_fe', 'l03_fe01', 'r03_fe01'],
        weapons: [
          { name: '大型光束劍', short: '光束劍', type: '格鬥', kind: 'melee', act: 'atk01', combo: '四連斬', trail: 1 },
          { name: '掌之槍', short: '掌之槍', type: '格鬥', kind: 'melee', act: 'atk02', combo: '三連擊' },
          null,
          {
            name: '命運鋼彈（幻象粒子散播形態）特殊', short: '幻象特殊', type: '必殺', kind: 'rush', grab: 't_node_01',
            roam: [[-69, 59], [-9, 9], 24], v: {
              stay: [
                '施放',
                [
                  P('atk0_dash01', { v: [0, dash], trail: 1 }), P('atk0_dash02', { n: 2, v: [0, dash], trail: 1 }),
                  P('atk0_dash03', { v: [0, 10], trail: 1 }),
                  P('atk0_dash03', { from: 20, hold: .5, fade: 0, cam: [[-100, 150, 250], 1, [20, 50, -150], 0, 1] }),
                  P('atk0_stay01', { fade: .08, hit: ['0119', 1], back: [['0106', .85]] }),
                  P('atk0_stay02', { fade: 0, dim: .15, hit: ['0119', 1],
                      cam: [[150, 200, 150], .08, [-50, 50, -100], 0, 1] }),
                  P('atk0_stay03', { fade: 0, grip: 1, hit: PALM, cam: [[0, 90, 130], .2, [0, 110, -150], 0, 1] }),
                  P('atk0_stay04', { fade: 0, grip: 1, dim: .6, hit: PALM,
                      cam: [[-150, 90, 180], .1, [50, 110, -100], 0, 1] }),
                  P('atk0_stay05', { fade: 0, grip: 1, dim: .5, hit: PALM,
                      cam: [[-250, 90, 180], .03, [50, 70, 0], 0, 1] }),
                  P('atk0_stay06', { fade: 0, grip: 1, dim: .5, hit: PALM,
                      cam: [[-170, 90, 100], .1, [-50, 90, 0], 0, 1] }),
                  P('atk0_stay07', { fade: 0, grip: 0, dim: .5, hit: ['0119', 1], trail: 1, back: [['0901', .6, [0, 125, -250]]],
                      cam: [[-250, 110, -40], .07, [70, 90, -300], 0, 1] }),
                  P('atk0_stay08', { fade: 0, grip: 0, dim: .4, hit: ['0119', 1], trail: 1,
                      cam: [[-200, 110, 130], .06, [50, 90, 130], -50, .06] }),
                  P('atk0_stay09', { fade: 0, grip: 0, dim: .4, hit: ['0119', 1], trail: 1, hold: .25,
                      cam: [[-300, 80, 200], .06, [50, 80, 180], 20, .08] })
                ]
              ]
            }
          }
        ]
      }
    },
    // 變形：rig 是變形動作所在的形態
    change: {
      A: { to: 'B', rig: 'B', label: '展開光輪', seq: [P('change_ma', { fade: .05 })] },
      B: { to: 'A', rig: 'B', label: '收起光輪', seq: [P('change_ms', {})] }
    }
  });
}
