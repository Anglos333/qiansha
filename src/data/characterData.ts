/**
 * 角色数据 — 本卡(千纱)的角色定义。
 * 立绘用占位图(复用 phone_data 现有 catbox 头像),后续替换为正式立绘。
 */

export interface CharacterDef {
  name: string
  displayName: string
  // 立绘 URL map: emotion → url (占位期间都指向同一张头像)
  sprites: Record<string, string>
  avatar: string
  color: string // Tailwind bg class for dialog name tag
}

// 占位立绘(复用 phone_data catbox 头像)
const PLACEHOLDER = {
  千纱: 'https://files.catbox.moe/arh2ub.JPG',
  加奈: 'https://files.catbox.moe/7eb3q3.JPG',
  理菜: 'https://files.catbox.moe/o5ana8.JPG',
  雪乃: 'https://files.catbox.moe/0ihdnf.JPG',
  彩花: 'https://files.catbox.moe/8zru9e.JPG',
  柚叶: 'https://files.catbox.moe/n4uy3d.JPG',
}

export const CHARACTERS: Record<string, CharacterDef> = {
  千纱: {
    name: '千纱',
    displayName: '染川千纱',
    sprites: makeSprites(PLACEHOLDER.千纱),
    avatar: PLACEHOLDER.千纱,
    color: 'bg-qiansha-pink',
  },
  染川千纱: {
    name: '千纱',
    displayName: '染川千纱',
    sprites: makeSprites(PLACEHOLDER.千纱),
    avatar: PLACEHOLDER.千纱,
    color: 'bg-qiansha-pink',
  },
  加奈: {
    name: '加奈',
    displayName: '加奈',
    sprites: makeSprites(PLACEHOLDER.加奈),
    avatar: PLACEHOLDER.加奈,
    color: 'bg-pop-orange',
  },
  天海理菜: {
    name: '理菜',
    displayName: '天海理菜',
    sprites: makeSprites(PLACEHOLDER.理菜),
    avatar: PLACEHOLDER.理菜,
    color: 'bg-pop-cyan',
  },
  理菜: {
    name: '理菜',
    displayName: '天海理菜',
    sprites: makeSprites(PLACEHOLDER.理菜),
    avatar: PLACEHOLDER.理菜,
    color: 'bg-pop-cyan',
  },
  四宫雪乃: {
    name: '雪乃',
    displayName: '四宫雪乃',
    sprites: makeSprites(PLACEHOLDER.雪乃),
    avatar: PLACEHOLDER.雪乃,
    color: 'bg-pop-purple',
  },
  雪乃: {
    name: '雪乃',
    displayName: '四宫雪乃',
    sprites: makeSprites(PLACEHOLDER.雪乃),
    avatar: PLACEHOLDER.雪乃,
    color: 'bg-pop-purple',
  },
  安谷彩花: {
    name: '彩花',
    displayName: '安谷彩花',
    sprites: makeSprites(PLACEHOLDER.彩花),
    avatar: PLACEHOLDER.彩花,
    color: 'bg-pop-green',
  },
  彩花: {
    name: '彩花',
    displayName: '安谷彩花',
    sprites: makeSprites(PLACEHOLDER.彩花),
    avatar: PLACEHOLDER.彩花,
    color: 'bg-pop-green',
  },
  柊柚叶: {
    name: '柚叶',
    displayName: '柊柚叶',
    sprites: makeSprites(PLACEHOLDER.柚叶),
    avatar: PLACEHOLDER.柚叶,
    color: 'bg-pop-yellow',
  },
  柚叶: {
    name: '柚叶',
    displayName: '柊柚叶',
    sprites: makeSprites(PLACEHOLDER.柚叶),
    avatar: PLACEHOLDER.柚叶,
    color: 'bg-pop-yellow',
  },
}

/** 占位期:所有情绪指向同一张图 */
function makeSprites(url: string): Record<string, string> {
  return new Proxy({} as Record<string, string>, {
    get: () => url,
    has: () => true,
  })
}

export function getCharacterSprite(name: string, emotion?: string): string | undefined {
  const char = CHARACTERS[name]
  if (!char) return undefined
  return char.sprites[emotion || '默认'] || char.avatar
}

export function getCharacterAvatar(name: string): string | undefined {
  return CHARACTERS[name]?.avatar
}

export function getCharacterColor(name: string): string {
  return CHARACTERS[name]?.color || 'bg-gray-500'
}
