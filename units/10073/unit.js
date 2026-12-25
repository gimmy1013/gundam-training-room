/* 獨角獸鋼彈（NT-D）的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、gun 機關槍、shell 實彈、rush 衝過去連斬、volley 分段射擊的必殺
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本
   cam 是必殺的鏡頭，數字照遊戲腳本：[站哪裡, 靠近的速度, 看哪裡, 轉到幾度, 轉的速度, 看的地方要不要一起轉] */
{
  const dash = 86 * BOOST, HIT = ['0119', 1, .13]; // 大特效隔 .13 秒才放一次
  const BZ = [{ from: ['bazooka'], shell: '2096' }], BR = [{ from: ['beamrifle'], beam: '1768', hit: '1433' }];

  UNIT('10073', {
    // 身上會照亮周圍的特效：位置、顏色、強度、範圍
    glow: {
      '0228': { at: [0, 6, 0], c: [.95, .3, .8], k: .3, r: 5 }
    },
    dim: { '0122': .45 }, // 必殺時身上的光，太亮會蓋住機身
    forms: {
      A: {
        label: '獨角獸模式',
        weapons: [
          { name: '光束軍刀', short: '光束軍刀', type: '格鬥', kind: 'melee', act: 'atk01', combo: '三連斬' },
          { name: '光束麥格農', short: '麥格農', type: '射擊', kind: 'beam', act: 'atk02' },
          { name: '火神砲', short: '火神砲', type: '射擊', kind: 'gun', act: 'atk06', from: ['head_01', 'head_02'] },
          {
            name: '獨角獸鋼彈 特殊', short: '獨角獸特殊', type: '必殺', kind: 'rush', grab: 't_node_01',
            roam: [[0, 89], [-7, 21], 58], v: {
              stay: [
                '施放',
                [
                  P('atk0_dash01', { v: [0, dash] }), P('atk0_dash02', { n: 2, v: [0, dash] }),
                  P('atk0_dash03', { v: [0, 10] }),
                  P('atk0_dash03', { from: 20, hold: .5, fade: 0, cam: [[0, 200, -300], .07, [0, 120, 40], 130, .07] }),
                  P('atk0_stay01', { fade: .08, dim: .5, back: [['0106', .85]] }),
                  P('atk0_stay02', { fade: 0, hit: HIT, cam: [[0, 60, -200], .04, [0, 160, 40], 30, .04] }),
                  P('atk0_stay03', { fade: 0, hit: HIT, cam: [[0, 80, -50], .09, [0, 100, 40], 30, .09] }),
                  P('atk0_stay04-01', { fade: 0, cam: [[-200, 250, -150], 1, [200, 220, 0], 90, 1, 1] }),
                  P('atk0_stay04', { fade: 0, hit: HIT, cam: [[-700, 250, -250], .02, [700, 220, 0], 90, .02, 1] }),
                  P('atk0_stay05-01', { fade: 0, cam: [[200, 250, -150], 1, [-200, 220, 0], -90, 1, 1] }),
                  P('atk0_stay05', { fade: 0, hit: HIT, cam: [[700, 250, -250], .02, [-700, 220, 0], -90, .02, 1] }),
                  P('atk0_stay06-01', { fade: 0, cam: [[-400, 250, -150], 1, [400, 240, 0], 180, 1, 1] }),
                  P('atk0_stay06', { fade: 0, hit: HIT, cam: [[-400, 250, -250], .07, [400, 240, 0], 60, .07, 1] }),
                  P('atk0_stay07-01', { fade: 0, cam: [[0, 250, -150], 1, [0, 240, 0], 0, 1, 1] }),
                  P('atk0_stay07', { fade: 0, hit: HIT, cam: [[200, 250, -400], .07, [-200, 240, 100], -120, .07, 1] }),
                  P('atk0_stay08', { fade: 0, cam: [[0, 200, -300], 1, [0, 260, 0], 150, 1] }),
                  P('atk0_stay09', { fade: 0, hit: HIT, hold: .25, cam: [[0, -20, -250], .05, [0, 140, 40], 70, .05] })
                ]
              ]
            }
          }
        ]
      },
      B: {
        label: '毀滅模式',
        weapons: [
          { name: '光束軍刀', short: '光束軍刀', type: '格鬥', kind: 'melee', act: 'atk01', combo: '四連斬' },
          { name: '光束麥格農', short: '麥格農', type: '射擊', kind: 'beam', act: 'atk02' },
          { name: '超級火箭砲', short: '火箭砲', type: '射擊', kind: 'shell', act: 'atk03' },
          {
            name: '獨角獸鋼彈NT-D 特殊', short: 'NT-D特殊', type: '必殺', kind: 'volley', roam: [[-3, 2], [0, 0], 45], v: {
              stay: [
                '施放',
                [
                  P('atk0_stay0', { launch: 1 }),
                  P('atk0_stay0', { from: 49, hold: .5, fade: 0, cam: [[0, 200, -300], .07, [0, 40, 40], -157, .07] }),
                  P('atk0_stay01', { fade: 0, grip: 2, back: [['0106', 1.2]], fire: BZ }),
                  P('atk0_stay02', { fade: 0, grip: 2, cam: [[0, 200, -200], .03, [0, 120, 40], 180, .03] }),
                  P('atk0_stay03', { fade: 0, grip: 2, cam: [[0, 200, -200], 1, [0, 120, 40], 180, 1] }),
                  P('atk0_stay04', { fade: 0, grip: 1, fire: BR, cam: [[0, 350, -250], .08, [0, 100, 40], 40, .08] }),
                  P('atk0_stay05', { fade: 0, grip: 2, fire: BZ, hold: .5, cam: [[0, 250, -300], .07, [0, 150, 40], -50, .07] })
                ]
              ]
            }
          }
        ]
      }
    },
    // 變形：rig 是變形動作所在的形態
    change: {
      A: { to: 'B', rig: 'B', label: '發動 NT-D', seq: [P('change_ma', { fade: .05 })] },
      B: { to: 'A', rig: 'B', label: '解除 NT-D', seq: [P('change_ms', {})] }
    }
  });
}
