这是一套专为 SillyTavern (Tavern Helper / ```` ```html ```` iframe 环境) 打造的**重型 Galgame 架构与完整骨架实现**。

按照设计交付要求，分为五个模块呈现：系统架构与组件设计、视觉规范 Token、前端数据解析层、ST 宿主通信桥接层，以及一份**开箱即用、单文件内聚的完整 HTML/CSS/JS 骨架代码**。

---

# 一、 整体页面流程与组件清单

```
                  ┌─────────────────────────────────────┐
                  │          ① 封面 / 标题页             │
                  │  - 标题立绘 / 新游戏 / 读档 / 设置   │
                  └──────────────────┬──────────────────┘
                                     │ 点击 [开始新游戏]
                                     ▼
                  ┌─────────────────────────────────────┐
                  │         ② 玩家建卡 (输入姓名)       │
                  │  - {{user}} 设定 / 性别 / 头像占位  │
                  └──────────────────┬──────────────────┘
                                     │ 确认
                                     ▼
                  ┌─────────────────────────────────────┐
                  │      ③ 选择时间线 (多级菜单 L1)      │
                  │  - [小学篇]  [高中篇]  [大学篇]     │
                  └──────────────────┬──────────────────┘
                                     │ 选择对应篇章
                                     ▼
                  ┌─────────────────────────────────────┐
                  │      ④ 选择开场白 (多级菜单 L2)      │
                  │  - 读取卡内开场分支 (场景卡片预览)   │
                  └──────────────────┬──────────────────┘
                                     │ 选定分支并触发发送
                                     ▼
                  ┌─────────────────────────────────────┐
                  │        ⑤ Galgame 沉浸舞台界面        │
                  ├─────────────────────────────────────┤
                  │ [背景CG层] ─── [立绘Live2D/PNG层]   │
                  │ [顶部 HUD 状态栏]                   │
                  │ [右侧好感/数值抽屉]                  │
                  │ [底部对话框: 姓名牌 + 双语 + NEXT]  │
                  │ [快捷工具条 QuickMenu]              │
                  └─────────┬───────────────────────────┘
                            │ 呼出/挂起
              ┌─────────────┴─────────────┐
              ▼                           ▼
  ┌───────────────────────┐   ┌───────────────────────┐
  │   ⑥ 多级菜单系统 (Modal)│   │   ⑦ 小手机系统 (Phone) │
  │ - 图鉴 / 存档 / 全局设置│   │ - 联系人 / 简讯 / 朋友圈│
  └───────────────────────┘   └───────────────────────┘
```

### 组件清单 (Component Manifest)
1. **`StageEngine`**：负责全屏背景切换、角色立绘平移/淡入淡出、NSFW/滤镜遮罩。
2. **`DialogueBox`**：悬浮姓名牌、打字机动效、日文中双语解析、NEXT 闪烁指示器。
3. **`HUDBar`**：学段、时间、天气、地点、当前目标进度条（解析 `<status>`）。
4. **`AffectionDrawer`**：右侧抽屉，展示当前互动角色的好感度、心境、羁绊值。
5. **`PhoneOS`**：独立小手机模拟器，支持与 `phoneCharacters` 内的角色多线聊天。
6. **`STBridge`**：SillyTavern 通信中间件，负责宿主上下文获取、消息拦截、正则提取、变量读写。

---

# 二、 视觉规范 Design Tokens

```css
:root {
  /* 主色板与背景 */
  --bg-main: #101426;
  --bg-glass: rgba(16, 20, 38, 0.68);
  --bg-glass-heavy: rgba(10, 13, 26, 0.88);
  --bg-glass-card: rgba(25, 32, 58, 0.55);
  
  /* 霓虹点缀色 */
  --primary-pink: #FF758C;
  --primary-purple: #A18CD1;
  --accent-cyan: #4FACFE;
  --accent-gold: #FFE259;
  --accent-green: #43E97B;

  /* 文字颜色 */
  --text-main: #F0F4F8;
  --text-sub: rgba(240, 244, 248, 0.65);
  --text-dim: rgba(240, 244, 248, 0.40);
  --text-jp: #D4C7F9;

  /* 边框与微光阴影 */
  --border-glass: 1px solid rgba(255, 255, 255, 0.12);
  --border-focus: 1px solid rgba(255, 117, 140, 0.6);
  --glow-pink: 0 0 20px rgba(255, 117, 140, 0.35);
  --glow-purple: 0 0 20px rgba(161, 140, 209, 0.35);
  --shadow-glass: 0 8px 32px 0 rgba(0, 0, 0, 0.45);

  /* 物理度量 */
  --radius-sm: 8px;
  --radius-md: 14px;
  --radius-lg: 20px;
  --blur-val: blur(16px);
  --safe-top: env(safe-area-inset-top, 0px);
  --safe-bottom: env(safe-area-inset-bottom, 0px);
  
  /* 字体 */
  --font-family: -apple-system, "PingFang SC", "Microsoft YaHei", "Hiragino Sans", "Meiryo", sans-serif;
}
```

---

# 三、 数据解析层与 ST 桥接逻辑

### 1. 结构化标签正则解析器 (Parser)
AI 输出的内容会包含大量元数据，前端需要在渲染前将其提取并剥离：

```javascript
class GalDataParser {
  static parse(rawText) {
    const result = {
      content: '',
      scene: null,
      nsfw: null,
      status: null,
      achievement: null,
      dialogue: []
    };

    // 1. 提取 <status>
    const statusMatch = rawText.match(/<status>([\s\S]*?)<\/status>/i);
    if (statusMatch) {
      result.status = this.parseStatusBlock(statusMatch[1]);
    }

    // 2. 提取 <achievement>
    const achMatch = rawText.match(/<achievement>([\s\S]*?)<\/achievement>/i);
    if (achMatch) result.achievement = achMatch[1].trim();

    // 3. 提取场景标签 [scene:父地点/子地点]
    const sceneMatch = rawText.match(/\[scene:([^\]]+)\]/i);
    if (sceneMatch) result.scene = sceneMatch[1].trim();

    // 4. 提取亲密标签 [nsfw:角色名:阶段]
    const nsfwMatch = rawText.match(/\[nsfw:([^:]+):([^\]]+)\]/i);
    if (nsfwMatch) {
      result.nsfw = { char: nsfwMatch[1].trim(), stage: nsfwMatch[2].trim() };
    }

    // 5. 剥离掉控制标签，获取纯正文
    let cleanText = rawText
      .replace(/<status>[\s\S]*?<\/status>/gi, '')
      .replace(/<StatusPlaceHolderImpl\/>/gi, '')
      .replace(/<achievement>[\s\S]*?<\/achievement>/gi, '')
      .replace(/\[scene:[^\]]+\]/gi, '')
      .replace(/\[nsfw:[^\]]+\]/gi, '')
      .replace(/<content>/gi, '')
      .replace(/<\/content>/gi, '')
      .trim();

    result.content = cleanText;

    // 6. 解析对话行: 角色名[情绪]:"台词" 或 *心理活动*
    const lines = cleanText.split('\n').filter(l => l.trim().length > 0);
    lines.forEach(line => {
      const diaMatch = line.match(/^([^\[:：]+)(?:\[(.*?)\])?[:：]\s*["“](.*?)["”]/);
      const psyMatch = line.match(/^([^\[:：]+)(?:\[(.*?)\])?[:：]\s*\*(.*?)\*/);
      
      if (diaMatch) {
        result.dialogue.push({
          speaker: diaMatch[1].trim(),
          emotion: diaMatch[2] || 'normal',
          text: diaMatch[3].trim(),
          type: 'say'
        });
      } else if (psyMatch) {
        result.dialogue.push({
          speaker: psyMatch[1].trim(),
          emotion: psyMatch[2] || 'normal',
          text: psyMatch[3].trim(),
          type: 'think'
        });
      } else {
        result.dialogue.push({
          speaker: '',
          emotion: 'normal',
          text: line.trim(),
          type: 'narration'
        });
      }
    });

    return result;
  }

  static parseStatusBlock(statusStr) {
    const data = {};
    const lines = statusStr.split('\n');
    lines.forEach(line => {
      const [k, ...v] = line.split(/[:：]/);
      if (k && v.length) data[k.trim()] = v.join(':').trim();
    });
    return data;
  }
}
```

---

# 四、 完整可运行代码 (HTML/CSS/JS 单文件骨架)

你可以直接将以下完整代码保存在独立 HTML 文件中测试，也可以直接通过 Tavern Helper 注入使用：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
  <title>Galgame Stage UI</title>
  <style>
    /* --- 1. CSS 变量与重置 --- */
    :root {
      --bg-main: #101426;
      --bg-glass: rgba(16, 20, 38, 0.68);
      --bg-glass-heavy: rgba(10, 13, 26, 0.92);
      --bg-glass-card: rgba(25, 32, 58, 0.65);
      --primary-pink: #FF758C;
      --primary-purple: #A18CD1;
      --accent-cyan: #4FACFE;
      --accent-gold: #FFE259;
      --text-main: #F0F4F8;
      --text-sub: rgba(240, 244, 248, 0.65);
      --text-jp: #D4C7F9;
      --border-glass: 1px solid rgba(255, 255, 255, 0.12);
      --border-glow: 1px solid rgba(255, 117, 140, 0.4);
      --shadow-glass: 0 8px 32px 0 rgba(0, 0, 0, 0.5);
      --glow-pink: 0 0 15px rgba(255, 117, 140, 0.4);
      --radius-sm: 8px;
      --radius-md: 14px;
      --radius-lg: 22px;
      --blur-val: blur(16px);
      --font-family: -apple-system, "PingFang SC", "Microsoft YaHei", "Hiragino Sans", sans-serif;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; user-select: none; }
    body, html {
      width: 100%; height: 100%; overflow: hidden;
      background-color: var(--bg-main);
      font-family: var(--font-family);
      color: var(--text-main);
    }

    /* 容器基座 */
    #app-viewport {
      position: relative; width: 100%; height: 100%;
      background: radial-gradient(circle at center, #1b2038 0%, #0a0d18 100%);
      overflow: hidden;
    }

    /* 动效基底 */
    .fade-enter { animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .fade-leave { animation: fadeOut 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
    @keyframes fadeOut { from { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(1.02); } }

    /* 通用玻璃面板 */
    .glass-panel {
      background: var(--bg-glass);
      backdrop-filter: var(--blur-val);
      -webkit-backdrop-filter: var(--blur-val);
      border: var(--border-glass);
      box-shadow: var(--shadow-glass);
      border-radius: var(--radius-md);
    }

    .btn-action {
      background: linear-gradient(135deg, rgba(255,117,140,0.2) 0%, rgba(161,140,209,0.2) 100%);
      border: var(--border-glass);
      color: var(--text-main);
      padding: 10px 20px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: all 0.25s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    .btn-action:hover {
      border-color: var(--primary-pink);
      box-shadow: var(--glow-pink);
      transform: translateY(-2px);
    }

    /* --- 2. 开场向导流程 UI (Wizard) --- */
    .wizard-overlay {
      position: absolute; inset: 0; z-index: 100;
      display: flex; align-items: center; justify-content: center;
      background: rgba(8, 10, 20, 0.85);
      backdrop-filter: blur(20px);
    }
    .wizard-card {
      width: 90%; max-width: 680px; padding: 32px;
      border: var(--border-glow);
      text-align: center;
    }
    .wizard-title {
      font-size: 26px; font-weight: 700; margin-bottom: 8px;
      background: linear-gradient(90deg, var(--primary-pink), var(--primary-purple));
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .wizard-subtitle { font-size: 13px; color: var(--text-sub); margin-bottom: 24px; }
    
    /* 步骤内容 */
    .step-content { display: none; }
    .step-content.active { display: block; }
    
    .input-field {
      width: 80%; max-width: 320px; padding: 12px 16px;
      background: rgba(255,255,255,0.05); border: var(--border-glass);
      border-radius: var(--radius-sm); color: #fff; font-size: 16px;
      outline: none; margin: 20px auto; display: block; text-align: center;
      transition: all 0.3s;
    }
    .input-field:focus { border-color: var(--primary-pink); box-shadow: var(--glow-pink); }
    
    .timeline-grid, .starter-grid {
      display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 16px; margin: 20px 0; max-height: 320px; overflow-y: auto;
    }
    .card-select-item {
      padding: 16px; background: var(--bg-glass-card);
      border: var(--border-glass); border-radius: var(--radius-md);
      cursor: pointer; transition: all 0.25s; text-align: left;
    }
    .card-select-item:hover {
      border-color: var(--primary-purple);
      transform: scale(1.02);
      box-shadow: var(--glow-purple);
    }
    .card-select-item h4 { font-size: 15px; color: var(--primary-pink); margin-bottom: 4px; }
    .card-select-item p { font-size: 12px; color: var(--text-sub); line-height: 1.4; }

    /* --- 3. 游戏主舞台 --- */
    #cg-layer {
      position: absolute; inset: 0; z-index: 1;
      background-size: cover; background-position: center;
      transition: background-image 0.8s cubic-bezier(0.4, 0, 0.2, 1);
    }
    #sprite-layer {
      position: absolute; inset: 0; z-index: 2;
      display: flex; justify-content: center; align-items: flex-end;
      pointer-events: none;
    }
    .sprite-img {
      max-height: 90%; max-width: 80%;
      filter: drop-shadow(0 0 20px rgba(0,0,0,0.6));
      transition: all 0.4s ease;
    }

    /* 顶部 HUD */
    #hud-bar {
      position: absolute; top: 16px; left: 24px; right: 24px; z-index: 10;
      height: 48px; padding: 0 20px;
      display: flex; align-items: center; justify-content: space-between;
    }
    .hud-tags { display: flex; gap: 12px; align-items: center; }
    .hud-tag-item {
      font-size: 12px; padding: 4px 10px; border-radius: 20px;
      background: rgba(255,255,255,0.08); border: var(--border-glass);
      color: var(--text-sub);
    }
    .hud-tag-item b { color: var(--accent-cyan); margin-left: 4px; }

    /* 右侧状态卡 (抽屉) */
    #affection-drawer {
      position: absolute; top: 80px; right: 24px; z-index: 10;
      width: 220px; padding: 16px;
      transform: translateX(0); transition: transform 0.3s ease;
    }
    #affection-drawer.collapsed { transform: translateX(260px); }
    .char-avatar-mini {
      width: 48px; height: 48px; border-radius: 50%;
      border: 2px solid var(--primary-pink);
    }
    .val-bar-bg {
      width: 100%; height: 6px; background: rgba(255,255,255,0.1);
      border-radius: 3px; overflow: hidden; margin-top: 6px;
    }
    .val-bar-fill {
      height: 100%; width: 70%;
      background: linear-gradient(90deg, var(--primary-pink), var(--primary-purple));
    }

    /* 底部对话框 */
    #dialogue-container {
      position: absolute; bottom: 24px; left: 50%; transform: translateX(-50%);
      width: min(94%, 980px); z-index: 20;
    }
    .nameplate {
      position: absolute; top: -18px; left: 32px;
      background: linear-gradient(135deg, var(--primary-pink), var(--primary-purple));
      color: #fff; font-size: 13px; font-weight: 700;
      padding: 4px 18px; border-radius: 20px;
      box-shadow: var(--glow-pink); letter-spacing: 1px;
    }
    .dialogue-main {
      padding: 30px 36px 20px 36px; min-height: 130px;
      display: flex; flex-direction: column; justify-content: space-between;
      cursor: pointer;
    }
    .dialogue-sub-jp { font-size: 13px; color: var(--text-jp); margin-bottom: 4px; min-height: 18px; }
    .dialogue-text-cn { font-size: 16px; line-height: 1.6; color: var(--text-main); font-weight: 400; }
    .dialogue-text-cn.think { font-style: italic; color: #ced6e0; }

    .dialogue-footer {
      display: flex; justify-content: space-between; align-items: center; margin-top: 10px;
    }
    .quick-menu-bar { display: flex; gap: 8px; }
    .quick-btn {
      background: none; border: none; font-size: 11px; color: var(--text-sub);
      cursor: pointer; padding: 2px 6px; border-radius: 4px; transition: 0.2s;
    }
    .quick-btn:hover { color: var(--primary-pink); background: rgba(255,255,255,0.05); }

    .next-indicator {
      width: 10px; height: 10px; border-right: 2px solid var(--primary-pink);
      border-bottom: 2px solid var(--primary-pink);
      transform: rotate(45deg); animation: bounceNext 0.8s infinite alternate;
    }
    @keyframes bounceNext { from { transform: translateY(0) rotate(45deg); } to { transform: translateY(4px) rotate(45deg); } }

    /* --- 4. 小手机系统 (Phone OS Modal) --- */
    #phone-wrapper {
      position: absolute; right: 30px; bottom: 30px; z-index: 50;
      width: 320px; height: 560px;
      background: #000; border-radius: 36px;
      border: 4px solid #2d3436; box-shadow: 0 20px 50px rgba(0,0,0,0.8);
      display: none; flex-direction: column; overflow: hidden;
    }
    #phone-wrapper.active { display: flex; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
    @keyframes slideUp { from { transform: translateY(100px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    
    .phone-notch {
      height: 24px; background: #000; width: 100%; display: flex; justify-content: center; align-items: center;
    }
    .phone-speaker { width: 40px; height: 4px; background: #333; border-radius: 2px; }
    .phone-screen {
      flex: 1; background: #161b2e; display: flex; flex-direction: column; overflow: hidden;
    }
    .phone-header {
      padding: 10px 14px; background: rgba(255,255,255,0.05);
      font-size: 13px; font-weight: 600; display: flex; justify-content: space-between;
    }
    .contact-list { flex: 1; overflow-y: auto; padding: 8px; }
    .contact-card {
      display: flex; gap: 10px; align-items: center; padding: 10px;
      border-radius: var(--radius-sm); cursor: pointer; transition: 0.2s;
    }
    .contact-card:hover { background: rgba(255,255,255,0.05); }
    .contact-avatar { width: 36px; height: 36px; border-radius: 50%; background: #4a5568; }

    /* 移动端适配 */
    @media (max-width: 768px) {
      #dialogue-container { width: 96%; bottom: 12px; }
      .dialogue-main { padding: 24px 18px 14px 18px; }
      #affection-drawer { display: none; } /* 移动端折叠好感板 */
      #phone-wrapper { right: 0; bottom: 0; width: 100%; height: 100%; border-radius: 0; }
    }
  </style>
</head>
<body>

<div id="app-viewport">
  <!-- 背景 CG 层 -->
  <div id="cg-layer" style="background-image: url('https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1200');"></div>
  
  <!-- 立绘层 -->
  <div id="sprite-layer">
    <img id="main-sprite" class="sprite-img" src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='700' viewBox='0 0 400 700'><text x='50%' y='50%' fill='%23A18CD1' font-size='24' text-anchor='middle'>[立绘区域]</text></svg>" alt="立绘" />
  </div>

  <!-- 顶部 HUD -->
  <div id="hud-bar" class="glass-panel">
    <div class="hud-tags">
      <div class="hud-tag-item">学段: <b id="hud-grade">高中二年级</b></div>
      <div class="hud-tag-item">时间: <b id="hud-time">放学后 (夕方)</b></div>
      <div class="hud-tag-item">地点: <b id="hud-location">天台</b></div>
    </div>
    <div class="hud-tags">
      <div class="hud-tag-item">目标: <b id="hud-quest">与同桌交流</b></div>
      <button class="btn-action" style="padding: 4px 12px; font-size: 11px;" onclick="GalEngine.toggleFullscreen()">全屏</button>
    </div>
  </div>

  <!-- 右侧好感状态板 -->
  <div id="affection-drawer" class="glass-panel">
    <div style="display: flex; align-items: center; gap: 10px;">
      <div class="char-avatar-mini" style="background: #e2e8f0;"></div>
      <div>
        <div style="font-size: 13px; font-weight: 600;" id="char-name">浅仓 唯</div>
        <div style="font-size: 10px; color: var(--primary-pink);" id="char-relation">青梅竹马 / 羁绊 Lv.3</div>
      </div>
    </div>
    <div class="val-bar-bg"><div class="val-bar-fill" id="char-favor-bar"></div></div>
  </div>

  <!-- 底部 Gal 聊天对话框 -->
  <div id="dialogue-container">
    <div class="nameplate" id="speaker-name">浅仓 唯</div>
    <div class="glass-panel dialogue-main" onclick="GalEngine.advanceDialogue()">
      <div>
        <div class="dialogue-sub-jp" id="text-jp">「……ずっと、ここで待ってたんだよ？」</div>
        <div class="dialogue-text-cn" id="text-cn">“……真是的，我可是一直在这里等你的哦？”</div>
      </div>
      <div class="dialogue-footer">
        <div class="quick-menu-bar">
          <button class="quick-btn" onclick="event.stopPropagation(); GalEngine.openPhone()">📱 小手机</button>
          <button class="quick-btn" onclick="event.stopPropagation();">AUTO</button>
          <button class="quick-btn" onclick="event.stopPropagation();">LOG</button>
          <button class="quick-btn" onclick="event.stopPropagation();">HIDE</button>
        </div>
        <div class="next-indicator"></div>
      </div>
    </div>
  </div>

  <!-- 小手机系统弹窗 -->
  <div id="phone-wrapper">
    <div class="phone-notch"><div class="phone-speaker"></div></div>
    <div class="phone-screen">
      <div class="phone-header">
        <span>LINER Chat</span>
        <button onclick="GalEngine.closePhone()" style="background:none; border:none; color:#fff; cursor:pointer;">✕</button>
      </div>
      <div class="contact-list" id="phone-contact-list">
        <!-- 动态渲染联系人 -->
      </div>
    </div>
  </div>

  <!-- 开场向导流程层 (Wizard Overlay) -->
  <div id="wizard-flow" class="wizard-overlay">
    <div class="glass-panel wizard-card fade-enter">
      
      <!-- 步骤 1: 标题封面 -->
      <div id="step-title" class="step-content active">
        <div class="wizard-title">青 空 下 的 约 定</div>
        <div class="wizard-subtitle">A Daily Youth & Highschool Visual Novel</div>
        <div style="margin-top: 30px;">
          <button class="btn-action" style="font-size: 16px; padding: 12px 32px;" onclick="GalWizard.goToStep('step-name')">开始游戏</button>
        </div>
      </div>

      <!-- 步骤 2: 输入玩家姓名 -->
      <div id="step-name" class="step-content">
        <div class="wizard-title">玩家身份登记</div>
        <div class="wizard-subtitle">请输入你的角色姓名（后续剧情中将以此称呼你）</div>
        <input type="text" id="player-name-input" class="input-field" placeholder="姓名 (如: 桐生 悠)" value="桐生 悠" />
        <div style="display: flex; justify-content: center; gap: 16px; margin-top: 10px;">
          <button class="btn-action" onclick="GalWizard.goToStep('step-title')">上一步</button>
          <button class="btn-action" onclick="GalWizard.confirmName()">确认进入篇章选择</button>
        </div>
      </div>

      <!-- 步骤 3: 选择时间线 -->
      <div id="step-timeline" class="step-content">
        <div class="wizard-title">选择剧本时间线</div>
        <div class="wizard-subtitle">不同的时期将拥有完全不同的剧情分支与角色状态</div>
        <div class="timeline-grid" id="timeline-selector-container">
          <!-- 动态装载篇章 -->
        </div>
        <button class="btn-action" onclick="GalWizard.goToStep('step-name')">返回修改名字</button>
      </div>

      <!-- 步骤 4: 选择开场白 -->
      <div id="step-starter" class="step-content">
        <div class="wizard-title">选择开场分支</div>
        <div class="wizard-subtitle">选择这一时间线下的具体切入情境</div>
        <div class="starter-grid" id="starter-selector-container">
          <!-- 动态装载具体开场分支 -->
        </div>
        <button class="btn-action" onclick="GalWizard.goToStep('step-timeline')">返回重选时间线</button>
      </div>

    </div>
  </div>
</div>

<script>
/**
 * 宿主通信桥接器 (ST Bridge)
 */
const STBridge = {
  getHost() {
    return window.parent !== window ? window.parent : window;
  },
  sendUserMessage(text) {
    const host = this.getHost();
    // 适配 SillyTavern 输入框发送机制
    const sendTextarea = host.document.querySelector('#send_textarea');
    const sendButton = host.document.querySelector('#send_but');
    if (sendTextarea && sendButton) {
      sendTextarea.value = text;
      sendTextarea.dispatchEvent(new Event('input', { bubbles: true }));
      sendButton.click();
    } else {
      console.log('[STBridge Dev] 本地模拟发送消息:', text);
    }
  }
};

/**
 * 角色卡数据源 (可由 ST 变量 phoneCharacters / WorldBook 覆盖)
 */
const ScenarioData = {
  timelines: [
    {
      id: 'elementary',
      title: '小学篇 · 蝉鸣微风',
      desc: '童年老屋、秘密基地、懵懂无知的青涩约定。',
      starters: [
        { id: 'elem_1', title: '黄昏的捉迷藏', prompt: '【小学篇】在放学后的黄昏，我们在神社后山的秘密基地里捉迷藏。' },
        { id: 'elem_2', title: '暴雨中的共伞', prompt: '【小学篇】突降雷雨，唯忘记带伞，我们在校门口的屋檐下相遇。' }
      ]
    },
    {
      id: 'highschool',
      title: '高中篇 · 樱落长街',
      desc: '新学期、同桌羁绊、校舍天台的午餐与悸动。',
      starters: [
        { id: 'hs_1', title: '天台上的午后轻语', prompt: '【高中篇】放学后的天台，夕阳把云层染成粉红色，唯在护栏前转过身看着我。' },
        { id: 'hs_2', title: '图书室的二人世界', prompt: '【高中篇】期末考前的自习图书室，窗外落雨，两人的手指在翻书时偶然相碰。' }
      ]
    },
    {
      id: 'college',
      title: '大学篇 · 独居物语',
      desc: '车站分别、独居公寓的钥匙、成年的微醺之夜。',
      starters: [
        { id: 'col_1', title: '雨夜的不速之客', prompt: '【大学篇】深夜在我的单身公寓门外，被雨淋透的唯敲响了房门。' }
      ]
    }
  ],
  phoneContacts: [
    { name: '浅仓 唯', avatar: '', status: '在线', hint: '笨蛋，明天别迟到了！' },
    { name: '风间 隼人', avatar: '', status: '离线', hint: '周末去秋叶原吗？' }
  ]
};

/**
 * 开场流程管理器 (Wizard)
 */
const GalWizard = {
  userName: '桐生 悠',
  selectedTimeline: null,

  goToStep(stepId) {
    document.querySelectorAll('.step-content').forEach(el => el.classList.remove('active'));
    document.getElementById(stepId).classList.add('active');
  },

  confirmName() {
    const val = document.getElementById('player-name-input').value.trim();
    if (val) this.userName = val;
    this.renderTimelines();
    this.goToStep('step-timeline');
  },

  renderTimelines() {
    const container = document.getElementById('timeline-selector-container');
    container.innerHTML = '';
    ScenarioData.timelines.forEach(tl => {
      const card = document.createElement('div');
      card.className = 'card-select-item';
      card.innerHTML = `<h4>${tl.title}</h4><p>${tl.desc}</p>`;
      card.onclick = () => this.selectTimeline(tl);
      container.appendChild(card);
    });
  },

  selectTimeline(tl) {
    this.selectedTimeline = tl;
    this.renderStarters(tl);
    this.goToStep('step-starter');
  },

  renderStarters(tl) {
    const container = document.getElementById('starter-selector-container');
    container.innerHTML = '';
    tl.starters.forEach(st => {
      const card = document.createElement('div');
      card.className = 'card-select-item';
      card.innerHTML = `<h4>${st.title}</h4><p>${st.prompt}</p>`;
      card.onclick = () => this.startGameWithStarter(st);
      container.appendChild(card);
    });
  },

  startGameWithStarter(starter) {
    // 隐藏开场向导
    const overlay = document.getElementById('wizard-flow');
    overlay.classList.add('fade-leave');
    setTimeout(() => overlay.style.display = 'none', 300);

    // 格式化初始指令并向 ST 发送
    const initPrompt = `[系统指令: 玩家名为 "${this.userName}"]\n${starter.prompt}`;
    STBridge.sendUserMessage(initPrompt);
  }
};

/**
 * Gal 主舞台运行时引擎
 */
const GalEngine = {
  dialogueQueue: [
    { speaker: '浅仓 唯', jp: '「……ずっと、ここで待ってたんだよ？」', cn: '“……真是的，我可是一直在这里等你的哦？”' },
    { speaker: '桐生 悠', jp: '「ごめん、日直の仕事が長引いちゃって。」', cn: '“抱歉抱歉，值日生的工作稍微耽搁了一会儿。”' }
  ],
  queueIndex: 0,

  advanceDialogue() {
    this.queueIndex++;
    if (this.queueIndex < this.dialogueQueue.length) {
      const item = this.dialogueQueue[this.queueIndex];
      document.getElementById('speaker-name').innerText = item.speaker || '旁白';
      document.getElementById('text-jp').innerText = item.jp || '';
      document.getElementById('text-cn').innerText = item.cn || '';
    } else {
      console.log('当前队列已播放完毕，等待 ST AI 新消息回复...');
    }
  },

  openPhone() {
    this.renderPhoneContacts();
    document.getElementById('phone-wrapper').classList.add('active');
  },

  closePhone() {
    document.getElementById('phone-wrapper').classList.remove('active');
  },

  renderPhoneContacts() {
    const list = document.getElementById('phone-contact-list');
    list.innerHTML = '';
    ScenarioData.phoneContacts.forEach(c => {
      const item = document.createElement('div');
      item.className = 'contact-card';
      item.innerHTML = `
        <div class="contact-avatar"></div>
        <div style="flex:1">
          <div style="font-size:12px; font-weight:600; color:#fff;">${c.name}</div>
          <div style="font-size:10px; color:var(--text-sub);">${c.hint}</div>
        </div>
      `;
      list.appendChild(item);
    });
  },

  toggleFullscreen() {
    const host = STBridge.getHost();
    const elem = host.document.documentElement;
    if (!host.document.fullscreenElement) {
      elem.requestFullscreen().catch(err => alert(err.message));
    } else {
      host.document.exitFullscreen();
    }
  }
};
</script>
</body>
</html>
```

---

# 五、 技术落地与实操要点

1. **状态更新联动 (HUD 与抽屉)**：
   - 当检测到 AI 生成包含 `<status>` 标签的消息时，直接调用 `GalDataParser.parse()`，把提取出的 `时间`、`地点`、`好感度` 刷新到 `#hud-bar` 和 `#affection-drawer`。
2. **场景与立绘切换**：
   - 解析到 `[scene:学院/天台]` 时，通过前端映射表将 `#cg-layer` 的 `background-image` 换成预设图库中的 URL。
   - 解析到 `浅仓 唯[害羞]:"..."` 时，动态更改 `#main-sprite` 的立绘文件为对应的差分表情图。
3. **SillyTavern 滚动条隐藏**：
   - 在进入全屏时，建议注入宿主 CSS 将 ST 原生的 `#chat`、`#sheld` 隐藏，让本 iframe `100vw/100vh` 铺满窗口，达到沉浸式 Galgame 体验。