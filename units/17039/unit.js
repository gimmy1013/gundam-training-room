/* 飛翼鋼彈零式（EW）的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、gun 機關槍、volley 分段射擊的必殺、ray 持續照射
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本
   cam 是必殺的鏡頭，數字照遊戲腳本：[站哪裡, 靠近的速度, 看哪裡, 轉到幾度, 轉的速度] */
{
  // 槍口在步槍的零件往前 10 格的地方。第二形態兩把併在一起，左邊那把從右邊那把往旁邊算
  const GUNS = [['beamrifle02', 0, 10, 0], ['beamrifle01', 0, 10, 0]];
  const PAIR = [['beamrifle02', 0, 13, 0], ['beamrifle02', -1.54, 13, 0]];
  const RIFLE = [{ from: GUNS, turn: 1, shell: '2096' }]; // 左右輪流
  const TWIN = beam => [{ from: ['beamrifle03'], beam, hit: '0248', size: 3 }]; // 兩把合在一起

  UNIT('17039', {
    // 身上會照亮周圍的特效：位置、顏色、強度、範圍
    glow: {
      '0145': { at: [0, 7, 0], c: [.3, .95, .4], k: .8, r: 5 }
    },
    dim: { '0323': .22 }, // 必殺時翅膀上的光，太亮會蓋住機身
    forms: {
      A: {
        label: '一般形態',
        weapons: [
          { name: '光束軍刀', short: '光束軍刀', type: '格鬥', kind: 'melee', act: 'atk01', combo: '三連斬', trail: 1 },
          {
            name: '二連爆發光束步槍連射', short: '爆發步槍', type: '射擊', kind: 'beam', act: 'atk02', turn: 1, from: GUNS
          },
          { name: '機關加農砲', short: '機關加農砲', type: '射擊', kind: 'gun', act: 'atk03' },
          {
            name: '飛翼鋼彈零式改 特殊', short: '零式特殊', type: '必殺', kind: 'volley', roam: [[-51, 0], [0, 0], 30], v: {
              stay: [
                '施放',
                [
                  P('atk0_stay0', { launch: 1 }),
                  P('atk0_stay0', { from: 49, hold: .5, fade: 0, cam: [[50, 120, 290], 1, [-100, 80, 100], 145, .05] }),
                  P('atk0_stay01', { fade: 0, grip: 1, back: [['0106', .9]], fire: RIFLE }),
                  P('atk0_stay02', { fade: 0, grip: 1, dim: .4, cam: [[0, 80, 150], 1, [0, 80, 0], 5, 1] }),
                  P('atk0_stay03', { fade: 0, grip: 1, dim: .45, shot: 0, fire: TWIN('0649'),
                      cam: [[0, 10, 230], .01, [0, 70, 40], 10, .03] }),
                  P('atk0_stay04', { fade: 0, grip: 1, dim: .6, fire: TWIN('0649'),
                      cam: [[0, 160, 300], .8, [0, 140, 0], 25, .8] }),
                  P('atk0_stay05', { fade: 0, grip: 1, fire: TWIN('2125'),
                      cam: [[0, 120, 800], .06, [100, 80, 40], 200, .01] }),
                  P('atk0_stay06', { fade: 0, grip: 1, hold: .25, cam: [[0, 220, 300], .08, [0, 80, 40], 10, 1] })
                ]
              ]
            }
          }
        ]
      },
      B: {
        label: 'TBR能源全開模式',
        weapons: [
          {
            name: '二連爆發光束步槍 全能射擊', short: '全能射擊', type: '射擊', kind: 'beam', act: 'atk03', from: PAIR, wide: .15,
            more: { aim: ['瞄準', [P('atk03_sniper01', {}), P('atk03_sniper02', {})]] }
          },
          { name: '二連裝毀滅步槍', short: '毀滅步槍', type: '射擊', kind: 'beam', act: 'atk02', from: PAIR, wide: .12 },
          null,
          {
            name: '飛翼鋼彈零式改（TBR能源全開模式）特殊', short: 'TBR特殊', type: '必殺', kind: 'ray', light: [1, .95, .5], v: {
              stay: ['施放', [P('atk0_stay01', { dim: .35 }), P('atk0_stay02', { fade: .05 })]]
            }
          }
        ]
      }
    },
    // 變形：rig 是變形動作所在的形態
    change: {
      A: { to: 'B', rig: 'B', label: 'TBR能源全開', seq: [P('change_ma', { fade: .05 })] },
      B: { to: 'A', rig: 'B', label: '回到一般形態', seq: [P('change_ms', {})] }
    }
  });
}
