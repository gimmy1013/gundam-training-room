/* 新安洲的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、shell 實彈、toss 丟出去會飛回來的光束斧、volley 分段射擊的必殺、rush 衝過去連斬
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本
   cam 是必殺的鏡頭，數字照遊戲腳本：[站哪裡, 靠近的速度, 看哪裡, 轉到幾度, 轉的速度] */
{
  const dash = 88 * BOOST;
  const BR = [{ from: ['lifle01'], beam: '0169', hit: '0248' }], BZ = [{ from: ['Bazooka'], shell: '0435' }];

  UNIT('11063', {
    // 身上會照亮周圍的特效：位置、顏色、強度、範圍
    glow: {
      '0185': { at: [0, 6, 0], c: [1, .75, .3], k: .5, r: 5 },
      '2154': { at: [0, 0, 0], c: [1, .75, .3], k: .5, r: 4 }
    },
    dim: { '0144': .38, '0052': .42, '0122': .45, '0197': .4, '1806': .5 }, // 槍口的火光和必殺時身上的光，太亮會蓋住機身
    forms: {
      A: {
        label: '一般形態', never: ['br01', 'bs'], // 這個形態沒有用到軍刀
        weapons: [
          { name: '光束步槍（高出力）', short: '高出力步槍', type: '射擊', kind: 'beam', act: 'atk01' },
          { name: '光束步槍', short: '光束步槍', type: '射擊', kind: 'beam', act: 'atk02' },
          {
            name: '光束斧（投擲）', short: '光束斧', type: '射擊', kind: 'toss', act: 'atk03', turn: 1, toss: {
              model: '5714', parts: ['bs01', 'bs02'], pivot: [1, 0, 4], tip: [1.5, 0, 10.7], trail: '3158'
            }
          },
          {
            name: '新安洲 特殊', short: '新安洲特殊', type: '必殺', kind: 'volley', shell: '0435',
            roam: [[-8, 1], [-12, 10], 26], v: {
              stay: [
                '施放',
                [
                  P('atk0_stay0', { launch: 1 }),
                  P('atk0_stay0', { from: 49, hold: .5, fade: 0, cam: [[0, 90, 380], .06, [0, 40, 40], 330, .05] }),
                  P('atk0_stay01', { fade: 0, grip: 0, show: ['-br01'], back: [['0106', 1.2]], fire: BR }),
                  P('atk0_stay02', { fade: 0, grip: 0, show: ['-br01'], cam: [[0, 90, 380], .06, [0, 40, 40], 160, .07],
                      fire: BR }),
                  P('atk0_stay03', { fade: 0, dim: .3, cam: [[0, -20, 300], .07, [0, 140, 40], 330, .07] }),
                  P('atk0_stay04', { fade: 0, dim: .35, cam: [[0, -40, 450], .06, [0, 120, 40], 210, .06], fire: BZ }),
                  P('atk0_stay05', { fade: 0, cam: [[0, 40, 260], .04, [0, 80, 40], 20, .04] }),
                  P('atk0_stay06', { fade: 0, grip: 0, cam: [[0, 40, 260], .04, [0, 80, 40], 90, .04] }),
                  P('atk0_stay07', { fade: 0, grip: 0, hold: .25, cam: [[0, 40, 450], .04, [0, 80, 40], 170, .05],
                      fire: BR })
                ]
              ]
            }
          }
        ]
      },
      B: {
        label: '武裝變更', never: ['br', 'rnd_parl', 'rnd_parr', 'rnd_parl01', 'rnd_parr01'],
        weapons: [
          { name: '光束軍刀', short: '光束軍刀', type: '格鬥', kind: 'melee', act: 'atk01', combo: '四連斬', trail: 1 },
          { name: '火箭砲', short: '火箭砲', type: '射擊', kind: 'shell', act: 'atk04' },
          { name: '飛踢', short: '飛踢', type: '格鬥', kind: 'melee', act: 'atk03', combo: '飛踢', shove: 1 },
          {
            name: '新安洲（武裝變更）特殊', short: '變更特殊', type: '必殺', kind: 'rush', grab: 't_node_01',
            roam: [[-70, 13], [-24, 63], 104], v: {
              stay: [
                '施放',
                [
                  P('atk0_dash01', { v: [0, dash], trail: 1 }), P('atk0_dash02', { n: 2, v: [0, dash], trail: 1 }),
                  P('atk0_dash03', { v: [0, 10], trail: 1 }),
                  P('atk0_dash03', { from: 20, hold: .5, fade: 0, cam: [[0, -40, 260], .05, [0, 60, 30], 32, .05] }),
                  P('atk0_stay01', { fade: .08, show: ['-bs'], hit: '', back: [['0106', .85]] }),
                  P('atk0_stay02', { fade: 0, show: ['-bs'], hit: ['0248', 1],
                      cam: [[0, 0, 400], .08, [0, 100, 40], -45, .08] }),
                  P('atk0_stay03', { fade: 0, show: ['-bs'], hit: ['0248', 1],
                      cam: [[0, 350, 700], 1, [0, 100, 40], 180, 1] }),
                  P('atk0_stay04', { fade: 0, show: ['-bs'], cam: [[0, 350, 700], .03, [0, 100, 40], 190, .03] }),
                  P('atk0_stay05', { fade: 0, grip: 2, cam: [[0, 80, 230], 1, [0, 80, 40], 65, 1] }),
                  P('atk0_stay06', { fade: 0, grip: 2, hit: '', cam: [[-200, 80, 500], .03, [0, 40, 40], 90, .03] }),
                  P('atk0_stay07', { fade: 0, grip: 0, dim: .22, trail: 1, hit: '',
                      cam: [[0, 120, 310], .05, [0, 40, 40], -30, .05] }),
                  P('atk0_stay08', { fade: 0, grip: 0, dim: .45, trail: 1, hit: '', hold: .25,
                      cam: [[0, 60, 380], .09, [0, 60, 40], -180, .09] })
                ]
              ]
            }
          }
        ]
      }
    },
    // 變形：rig 是變形動作所在的形態
    change: {
      A: { to: 'B', rig: 'B', label: '武裝變更', seq: [P('change_ma', { fade: .05 })] },
      B: { to: 'A', rig: 'B', label: '回到一般形態', seq: [P('change_ms', {})] }
    }
  });
}
