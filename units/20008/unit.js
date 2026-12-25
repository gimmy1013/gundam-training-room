/* ν鋼彈的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、shell 實彈、bits 浮游砲、volley 分段射擊的必殺、rush 衝過去連斬
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本
   cam 是必殺的鏡頭，數字照遊戲腳本：[站哪裡, 靠近的速度, 看哪裡, 轉到幾度, 轉的速度] */
{
  const dash = 86 * BOOST, SHIELD = [{ from: ['beamrifle'], beam: '0044', hit: '0027', size: .5 }]; // 盾牌裡的光束砲

  UNIT('20008', {
    // 身上會照亮周圍的特效：位置、顏色、強度、範圍
    glow: {
      '0127': { at: [0, 7, 0], c: [.95, .22, .7], k: .8, r: 5 },
      '0228': { at: [0, 6, 0], c: [.95, .3, .8], k: .5, r: 5 }
    },
    forms: {
      A: {
        label: '一般形態', never: ['frame_dummy'],
        weapons: [
          { name: '光束軍刀', short: '光束軍刀', type: '格鬥', kind: 'melee', act: 'atk01', combo: '三連斬', trail: 1 },
          { name: '光束步槍', short: '光束步槍', type: '射擊', kind: 'beam', act: 'atk02' },
          {
            name: '飛翼浮游砲', short: '浮游砲', type: '射擊', kind: 'bits', act: 'atk03', muzzle: '0044', wide: .3,
            bits: { twin: 'RND_', chain: 1, on: ['0503', .2], off: ['0516', .3] }, v: {
              stay: ['全部放出', [P('atk03_stay', { r: .75, n: 6 }), P('wait_01', { to: 155, n: 2 })]]
            }
          },
          {
            name: 'ν鋼彈 特殊', short: 'ν特殊', type: '必殺', kind: 'volley', shell: '2746', from: ['FUNNEL1'],
            roam: [[-39, 5], [-13, 15], 29], v: {
              stay: [
                '施放',
                [
                  P('atk0_stay0', { launch: 1 }),
                  P('atk0_stay0', { from: 30, hold: .5, fade: 0, cam: [[-10, 40, 400], 1, [-20, 40, -100], 0, 1] }),
                  P('atk0_stay01', { fade: 0, grip: 2, show: ['frame_dummy'], back: [['0106', .7]] }),
                  P('atk0_stay02', { fade: 0, grip: 2, cam: [[50, 60, 250], .05, [-100, 180, -200], 0, 1] }),
                  P('atk0_stay03', { fade: 0, grip: 2, cam: [[50, 190, 350], .1, [-100, 70, -200], 0, 1] }),
                  P('atk0_stay04', { fade: 0, grip: 2, cam: [[-50, 70, 450], .1, [80, 50, -200], 0, 1] }),
                  P('atk0_stay05', { fade: 0, grip: 1, cam: [[-300, 120, -10], .05, [80, 50, 50], 0, 1], fire: SHIELD }),
                  P('atk0_stay06', { fade: 0, grip: 1, hold: .25, cam: [[-50, 120, -250], .05, [0, 50, 0], -80, .01],
                      fire: SHIELD })
                ]
              ]
            }
          }
        ]
      },
      B: {
        label: '力場展開',
        weapons: [
          { name: '光束槍', short: '光束槍', type: '射擊', kind: 'beam', act: 'atk02' },
          { name: '超級火箭砲', short: '火箭砲', type: '射擊', kind: 'shell', act: 'atk03' },
          null,
          {
            name: 'ν鋼彈（力場展開）特殊', short: '力場特殊', type: '必殺', kind: 'rush', grab: 't_node_01',
            roam: [[-1, 106], [-43, 6], 12], v: {
              stay: [
                '施放',
                [
                  P('atk0_dash01', { v: [0, dash] }), P('atk0_dash02', { n: 2, v: [0, dash] }),
                  P('atk0_dash03', { v: [0, 10] }),
                  P('atk0_dash03', { from: 20, hold: .5, fade: 0, cam: [[120, 200, 250], 1, [-20, 20, 50], 0, 1] }),
                  P('atk0_stay01', { fade: .08, hit: ['0119', 1], back: [['0106', .85]] }),
                  P('atk0_stay02', { fade: 0, grip: 1, cam: [[-350, 100, 400], .07, [20, 20, 50], 0, 1] }),
                  P('atk0_stay03', { fade: 0, grip: 1, hit: ['0119', 1], cam: [[-300, 300, 500], .02, [-100, 35, 150], 0, 1] }),
                  P('atk0_stay04', { fade: 0, cam: [[-140, 50, 680], .03, [-30, 50, 0], 0, 1] }),
                  P('atk0_stay05', { fade: 0, cam: [[240, 150, 680], .08, [-100, 50, 400], 0, 1] }),
                  P('atk0_stay06', { fade: 0, hit: ['0119', 1], cam: [[160, 150, 150], .1, [-100, 50, 350], 0, 1] }),
                  P('atk0_stay07', { fade: 0, hit: ['0119', 1], hold: .25, dim: .5,
                      cam: [[100, 200, 450], .1, [-100, 100, 250], -70, .02] })
                ]
              ]
            }
          }
        ]
      }
    },
    // 變形：rig 是變形動作所在的形態
    change: {
      A: { to: 'B', rig: 'B', label: '展開力場', seq: [P('change_ma', { fade: .05 })] },
      B: { to: 'A', rig: 'B', label: '收起力場', seq: [P('change_ms', {})] }
    }
  });
}
