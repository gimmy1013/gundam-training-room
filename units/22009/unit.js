/* 能天使鋼彈的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、shell 飛出去的實體（這裡是光束短劍）、rush 衝過去連斬
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本
   cam 是必殺的鏡頭，數字照遊戲腳本：[站哪裡, 靠近的速度, 看哪裡, 轉到幾度, 轉的速度] */
{
  const dash = 76 * BOOST;

  UNIT('22009', {
    // 身上會照亮周圍的特效：位置、顏色、強度、範圍
    glow: {
      '0020': { at: [0, 7, 0], c: [.95, .22, .7], k: .8, r: 5 }
    },
    dim: { '0189': .4 }, // 必殺時身上的光，太亮會蓋住機身
    forms: {
      A: {
        label: '一般形態',
        weapons: [
          { name: 'GN劍', short: 'GN劍', type: '格鬥', kind: 'melee', act: 'atk01', combo: '四連斬', trail: 1 },
          { name: 'GN光束步槍', short: '光束步槍', type: '射擊', kind: 'beam', act: 'atk02' },
          { name: 'GN光束短劍', short: '光束短劍', type: '射擊', kind: 'shell', act: 'atk03', turn: 1, from: ['beam02', 'beam01'] },
          {
            name: '能天使鋼彈 特殊', short: '能天使特殊', type: '必殺', kind: 'rush', grab: 't_node_01',
            roam: [[-50, 50], [-17, 33], 15], v: {
              stay: [
                '施放',
                [
                  P('atk0_dash01', { v: [0, dash], trail: 1 }), P('atk0_dash02', { n: 2, v: [0, dash], trail: 1 }),
                  P('atk0_dash03', { v: [0, 10], trail: 1 }),
                  P('atk0_dash03', { from: 20, hold: .5, fade: 0, cam: [[0, 100, 250], 1, [20, 70, 60], 350, .03] }),
                  P('atk0_stay01', { fade: .08, hit: '', trail: 1, back: [['0106', .85]] }),
                  P('atk0_stay02', { fade: 0, grip: 1, cam: [[0, 100, 0], .05, [20, 80, -100], 430, .03] }),
                  P('atk0_stay03', { fade: 0, grip: 1, hit: '', cam: [[0, 80, 0], .02, [-50, 80, -170], 460, .01] }),
                  P('atk0_stay04', { fade: 0, grip: 2, hit: '', cam: [[0, 80, 0], .003, [50, 100, -190], 270, .01] }),
                  P('atk0_stay05', { fade: 0, grip: 0, hit: '', trail: 1, cam: [[0, 80, 200], .05, [0, 60, 50], 230, .05] }),
                  P('atk0_stay06', { fade: 0, grip: 0, hit: '', trail: 1, cam: [[0, 80, 230], .08, [0, 60, 70], 80, .08] }),
                  P('atk0_stay07', { fade: 0, grip: 0, hit: '', trail: 1, cam: [[0, 80, 250], .08, [0, 60, 70], -100, .08] }),
                  P('atk0_stay08', { fade: 0, grip: 0, hold: .25, cam: [[0, 70, 120], .08, [0, 60, 0], -358, .08] })
                ]
              ]
            }
          }
        ]
      }
    }
  });
}
