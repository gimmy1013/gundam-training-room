/* Hi-ν鋼彈的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、gun 機關槍、shell 實彈、bits 浮游砲、volley 分段射擊的必殺
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本
   cam 是必殺的鏡頭，數字照遊戲腳本：[站哪裡, 靠近的速度, 看哪裡, 轉到幾度, 轉的速度]
   swarm 是必殺途中一具一具放出去的浮游砲：到了標靶旁邊等幾秒開火、每隔幾秒一槍、一共幾槍 */
{
  const RIFLE = { from: ['beamrifle1'], beam: '0877', hit: '0027' }, SWARM = { wait: .1, every: .45, shots: 4 };

  UNIT('20024', {
    // 身上會照亮周圍的特效：位置、顏色、強度、範圍
    glow: {
      '1055': { at: [0, 6, 0], c: [.35, .7, 1], k: .7, r: 5 }
    },
    dim: { '0866': .1 }, // 浮游砲的噴焰，太亮會蓋住浮游砲
    forms: {
      A: {
        label: '一般形態', never: ['frame_dummy'],
        weapons: [
          { name: '光束軍刀', short: '光束軍刀', type: '格鬥', kind: 'melee', act: 'atk01', combo: '三連斬', trail: 1 },
          { name: '光束步槍', short: '光束步槍', type: '射擊', kind: 'beam', act: 'atk05' },
          {
            name: '飛翼浮游砲', short: '浮游砲', type: '射擊', kind: 'bits', act: 'atk03', muzzle: '0044', wide: .3,
            bits: { twin: 'RND_f0#a', on: ['0503', .2], off: ['0516', .3] }, v: {
              stay: ['全部放出', [P('atk03_stay', { r: .75, n: 6 }), P('wait_01', { to: 155, n: 2 })]]
            }
          },
          {
            name: 'Hi-ν鋼彈 特殊', short: 'Hi-ν特殊', type: '必殺', kind: 'volley', from: ['FUNNEL1'],
            roam: [[-24, 1], [-1, 3], 18], v: {
              stay: [
                '施放',
                [
                  P('atk0_stay0', { launch: 1 }),
                  P('atk0_stay0', { from: 30, hold: .5, fade: 0, cam: [[0, 10, 380], .05, [0, 100, 0], 0, 1] }),
                  P('atk0_stay01', { fade: 0, grip: 2, show: ['frame_dummy'], back: [['0106', .7]] }),
                  P('atk0_stay02', { fade: 0, grip: 2, show: ['frame_dummy'], cam: [[0, 10, 330], .03, [0, 60, 50], 10, .004] }),
                  P('atk0_stay03', { fade: 0, grip: 2, show: ['frame_dummy'], cam: [[0, 30, 300], .02, [0, 120, 50], -20, .05] }),
                  P('atk0_stay04', { fade: 0, grip: 1, dim: .6, swarm: SWARM, cam: [[0, 110, 430], .03, [0, 130, 50], 170, .05],
                      fire: [RIFLE] }),
                  P('atk0_stay05', { fade: 0, grip: 1, swarm: SWARM, hold: .25, cam: [[0, 90, 280], .2, [0, 95, 40], -30, .2],
                      fire: [{ ...RIFLE, wide: 1.1, size: 1.4 }] })
                ]
              ]
            }
          }
        ]
      },
      B: {
        label: 'FFB展開形態',
        never: ['rnd_funnel01a', 'rnd_funnel02a', 'rnd_funnel03a', 'rnd_funnel04a', 'rnd_funnel05a', 'funnel6_01'],
        weapons: [
          { name: '腕部機槍', short: '腕部機槍', type: '射擊', kind: 'gun', act: 'atk03' },
          { name: '光束步槍（連射）', short: '步槍連射', type: '射擊', kind: 'beam', act: 'atk05' },
          { name: '超級火箭砲', short: '火箭砲', type: '射擊', kind: 'shell', act: 'atk02' },
          {
            name: 'Hi-ν鋼彈（FFB展開形態）特殊', short: 'FFB特殊', type: '必殺', kind: 'volley',
            from: ['beamrifle01'], roam: [[-12, 1], [-1, 1], 16], v: {
              stay: [
                '施放',
                [
                  P('atk0_stay0', { launch: 1 }),
                  P('atk0_stay0', { from: 49, hold: .5, fade: 0, cam: [[0, 120, -320], .05, [0, 80, 40], 40, .05] }),
                  P('atk0_stay01', { fade: 0, grip: 2, back: [['0106', 1.2]] }),
                  P('atk0_stay02', { fade: 0, grip: 2, cam: [[0, 200, -400], .05, [0, 60, 40], 190, .05] }),
                  P('atk0_stay03', { fade: 0, grip: 0, cam: [[0, 210, -260], .3, [0, 60, 40], 160, .06],
                      fire: [{ from: ['beamrifle02'], gun: 1, hit: '0026' }] }),
                  P('atk0_stay04', { fade: 0, grip: 2, cam: [[0, 120, -300], .3, [0, 70, 40], -30, .05],
                      fire: [{ from: ['beamrifle01'], shell: '2096' }] }),
                  P('atk0_stay05', { fade: 0, grip: 1, dim: .25, cam: [[0, 50, -250], .3, [0, 60, 40], -150, .1] }),
                  P('atk0_stay06', { fade: 0, grip: 1, hold: .25, dim: .28, cam: [[0, 55, -290], .1, [0, 60, 40], -230, .05],
                      fire: [{ from: ['beamrifle1'], beam: '2169' }] })
                ]
              ]
            }
          }
        ]
      }
    },
    // 變形：rig 是變形動作所在的形態
    change: {
      A: { to: 'B', rig: 'B', label: '展開FFB', seq: [P('change_ma', { fade: .05 })] },
      B: { to: 'A', rig: 'B', label: '收起FFB', seq: [P('change_ms', {})] }
    }
  });
}
