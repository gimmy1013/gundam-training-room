/* 強襲自由鋼彈的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、shell 實彈、bits 龍騎兵、volley 分段射擊的必殺、rush 衝過去連斬
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本
   cam 是必殺的鏡頭，數字照遊戲腳本：[站哪裡, 靠近的速度, 看哪裡, 轉到幾度, 轉的速度] */
{
  const EIGHT = [1, 2, 3, 4, 5, 6, 7, 8], FN = EIGHT.map(i => 'fn0' + i), dash = 92 * BOOST;

  UNIT('15043', {
    // 身上會照亮周圍的特效：位置、顏色、強度、範圍
    glow: {
      '0228': { at: [0, 6, 0], c: [.95, .3, .8], k: .8, r: 5 }
    },
    forms: {
      A: {
        label: '龍騎兵', shield: '1126', never: ['br+br', ...FN],
        weapons: [
          { name: '複相光束砲［猛火］', short: '複相砲', type: '射擊', kind: 'beam', act: 'atk06', wide: .13 },
          { name: '高能光束步槍', short: '光束步槍', type: '射擊', kind: 'beam', act: 'atk05', wide: 1.5, still: 1 },
          {
            name: '超級龍騎兵 機動兵裝翼', short: '龍騎兵', type: '射擊', kind: 'bits', act: 'atk03', muzzle: '0039',
            wide: .3, bits: { twin: 'RND_', on: ['0503', .2], off: ['0516', .3] }, v: {
              stay: ['全部放出', [P('atk03_stay', { r: .75, n: 6 }), P('wait_01', { to: 135 })]]
            }
          },
          {
            name: '強襲自由特殊', short: '自由特殊', type: '必殺', kind: 'volley', from: ['FN03'], roam: [[-43, 5], [0, 0], 40], v: {
              stay: [
                '施放',
                [
                  P('atk0_stay0', { launch: 1 }),
                  P('atk0_stay0', { from: 50, hold: .4, fade: 0, show: ['-rnd_funnel1'],
                      cam: [[0, 80, -250], 1, [0, 120, 50], -120, .03] }),
                  P('atk0_stay01', { fade: 0, grip: 1, dim: .35, back: [['0106', .7]],
                      fire: [{ from: ['beamrifle_01', 'beamrifle_02'], beam: '0164', turn: 1 }] }),
                  P('atk0_stay02', { fade: 0, grip: 1, dim: .3, show: FN,
                      cam: [[0, 100, -250], .05, [0, 120, 50], -210, .05],
                      fire: [{ from: ['beamrifle_03'], beam: '0164', wide: 1.5 }] }),
                  P('atk0_stay03', { fade: 0, grip: 0, dim: .24, show: FN,
                      cam: [[0, 120, -200], .05, [0, 120, 50], -170, .05],
                      fire: [{ from: ['mega_01'], beam: '0164', wide: 1.5 }] }),
                  P('atk0_stay04', { fade: 0, grip: 0, show: FN, cam: [[0, 150, -100], .1, [0, 180, 0], -180, .1],
                      back: [['0522', .8, [0, 375, -250]]] }),
                  P('atk0_stay05', { fade: 0, dim: .25, show: FN, cam: [[0, 150, -400], .05, [0, 130, 100], -250, .05] }),
                  P('atk0_stay06', { fade: 0, show: FN, cam: [[0, 180, -450], .03, [100, 130, 100], -350, .03], fire: [
                    { from: EIGHT.map(i => 'FNBR0' + i), beam: '0489', hit: '0202' },
                    { from: ['mega_01'], beam: '0088', hit: '0202', wide: .13 }
                  ] }),
                  P('atk0_stay07', { fade: 0, show: FN, hold: .25,
                      cam: [[0, 180, -500], .03, [0, 180, 50], -365, .03] })
                ]
              ]
            }
          }
        ]
      },
      B: {
        label: '光束軍刀', shield: '1126', never: ['bs+bs', 'bs_r01', 'bs_l01', ...FN],
        weapons: [
          { name: '超級蜥蜴座光束軍刀', short: '光束軍刀', type: '格鬥', kind: 'melee', act: 'atk01', combo: '四連斬', trail: 1 },
          {
            name: '高能光束步槍（二連射）', short: '光束步槍', type: '射擊', kind: 'beam', act: 'atk02', turn: 1,
            from: ['beamrifle01', 'beamrifle02']
          },
          {
            name: '旗魚3式磁軌砲', short: '磁軌砲', type: '射擊', kind: 'shell', act: 'atk03',
            from: ['bazooka_01', 'bazooka_02']
          },
          {
            name: '強襲自由特殊', short: '自由特殊', type: '必殺', kind: 'rush', grab: 't_node_01',
            roam: [[-33, 92], [-11, 15], 22], v: {
              stay: [
                '施放',
                [
                  P('atk0_dash01', { v: [0, dash], trail: 1 }), P('atk0_dash02', { n: 2, v: [0, dash], trail: 1 }),
                  P('atk0_dash03', { v: [0, 10], trail: 1 }),
                  P('atk0_dash03', { from: 20, hold: .3, fade: 0,
                      cam: [[320, 60, 0], 1, [50, 90, 80], -120, .03] }),
                  P('atk0_stay01', { fade: .08, hit: '', back: [['0106', .85]] }),
                  P('atk0_stay02', { fade: 0, hit: '', trail: 1, cam: [[0, 150, 350], .08, [100, 50, 50], -160, .08] }),
                  P('atk0_stay03', { fade: 0, hit: '', trail: 1, cam: [[0, 120, 200], .08, [-100, 50, 200], -280, .08] }),
                  P('atk0_stay04', { fade: 0, hit: '', show: FN, back: [['0522', 1.3, [0, 275, 55]]],
                      cam: [[0, 150, 630], .15, [0, 160, 200], -360, .15] }),
                  P('atk0_stay05', { fade: 0, hit: '', show: FN, cam: [[0, 100, 190], .1, [0, 100, 200], -450, .1] }),
                  P('atk0_stay06', { fade: 0, hit: '', trail: 1,
                      cam: [[0, 230, 250], .002, [50, 100, 50], -370, .015] }),
                  P('atk0_stay07', { fade: 0, hit: '', trail: 1, hold: .25,
                      cam: [[0, -80, 160], .1, [-30, 80, -80], -370, .05] })
                ]
              ]
            }
          }
        ]
      }
    },
    // 變形：rig 是變形動作所在的形態
    change: {
      A: { to: 'B', rig: 'B', label: '換成光束軍刀', seq: [P('change_ma', { fade: .05 })] },
      B: { to: 'A', rig: 'B', label: '換成龍騎兵', seq: [P('change_ms', {})] }
    }
  });
}
