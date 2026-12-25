/* 自由鋼彈的招式。數值（威力、射程、裝填、倍率）在 data.js，來自遊戲的武器表。
   kind：melee 格鬥、beam 光束、shell 實彈、volley 分段射擊的必殺
   act 是動作名稱的開頭，引擎會自己找出站立、奔跑、跳躍、衝刺的版本
   cam 是必殺的鏡頭，數字照遊戲腳本：[站哪裡, 靠近的速度, 看哪裡, 轉到幾度, 轉的速度] */
{
  const RAIL = ['bazooka_01', 'bazooka_02'], WING = ['cannon_01', 'cannon_02']; // 腰部磁軌砲、翅膀裡的電漿光束砲

  UNIT('15019', {
    // 身上會照亮周圍的特效：位置、顏色、強度、範圍
    glow: {
      '0228': { at: [0, 6, 0], c: [.95, .3, .8], k: .5, r: 5 }
    },
    dim: { '0195': .35 }, // 必殺時翅膀和盾牌上的光，太亮會蓋住機身
    forms: {
      A: {
        label: '一般形態', shield: '1126', never: ['r03_bs2'], // 兩把接起來的光束軍刀，第三、四刀才拿出來
        weapons: [
          {
            name: '蜥蜴座光束軍刀（二刀流）', short: '二刀流', type: '格鬥', kind: 'melee', act: 'atk01', step: '_stay',
            combo: '四連斬', trail: 1
          },
          { name: '飛狼座光束步槍', short: '光束步槍', type: '射擊', kind: 'beam', act: 'atk02' },
          { name: '旗魚磁軌砲', short: '磁軌砲', type: '射擊', kind: 'shell', act: 'atk03', from: RAIL },
          {
            name: '自由鋼彈 特殊', short: '自由特殊', type: '必殺', kind: 'volley', from: ['bazooka_02'],
            roam: [[-27, 2], [-3, 4], 20], v: {
              stay: [
                '施放',
                [
                  P('atk0_stay0', { launch: 1 }),
                  P('atk0_stay0', { from: 50, hold: .5, fade: 0, cam: [[0, 200, -300], 1, [0, 40, 40], -35, .01] }),
                  P('atk0_stay01', { fade: 0, grip: 1, back: [['0106', .7]],
                      fire: [{ from: ['beam rifle'], beam: '0164' }] }),
                  P('atk0_stay02', { fade: 0, grip: 1, back: [['0522', 1]], // 腳本看 60 高，飛起來會切到頭，所以抬高
                      cam: [[0, 220, -300], 1, [0, 110, 40], 180, 1] }),
                  P('atk0_stay03', { fade: 0, grip: 1, dim: .09, back: [['0520', 2.2, [0, 0, 0], 1]], // 駕駛艙的多重鎖定畫面
                      cam: [[0, 20, -300], 1, [0, 80, 40], 180, 1] }),
                  P('atk0_stay04_re', { fade: 0, grip: 1, dim: .16, fire: [], // 光柱是動作裡的特效，這裡也看高一點
                      cam: [[0, 220, -250], .03, [0, 130, 40], 200, .03] }),
                  P('atk0_stay04', { fade: 0, grip: 1, hold: .25, dim: .2, cam: [[0, 250, -350], 1, [0, 40, 40], -45, 1], fire: [
                    { from: WING, beam: '0538', hit: '0292', size: .5 },
                    { from: RAIL, beam: '0047', hit: '0248', size: .5 },
                    { from: ['beam rifle'], beam: '0164', hit: '0202', size: .5 }
                  ] })
                ]
              ]
            }
          }
        ]
      }
    }
  });
}
