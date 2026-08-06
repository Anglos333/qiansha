// 本地开发 / 无 MVU 环境下的兜底 mock 数据。
// 结构与 MVU schema 一致(见 .opencode/plans/前端改造方案.md 第 4 节)。
export const MOCK_STATE = {
  meta: {
    stage: 'PX小学',
    grade: '二年级',
    date: '2017-04-09',
    weekday: '周日',
    time: '13:22',
    location: '藤泽市 片濑 染川千纱家',
    note: '',
  },
  scene: {
    hTarget: [],
    futureEvent: '入学式',
    goal: '在黄金周前和千纱一起完成自由研究（4月底）',
    goalProgress: ['和千纱约好周末去神社采集素材'],
  },
  characters: {
    千纱: {
      displayName: '染川千纱',
      portrait: 'https://files.catbox.moe/arh2ub.JPG',
      emotion: '微笑',
      present: true,
      affection: 72,
      lust: 8,
      relationship: '青梅竹马兼炮友',
      note: '像家人一样，无话不谈',
    },
    加奈: {
      displayName: '加奈',
      portrait: 'https://files.catbox.moe/7eb3q3.JPG',
      emotion: '平静',
      present: false,
      affection: 55,
      lust: 0,
      relationship: '妹妹',
      note: '偷吃零食的时候很讨厌',
    },
  },
  phone: null, // 运行时由 phone_data 注入
}
