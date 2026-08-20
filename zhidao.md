我的仓库(https://github.com/Anglos333/qiansha),

ssh(SHA256:XiyPnfh4//mNyRC0WtWxBgEmjYkNQJAa8RwEol7E60c)



通过深入分析你提供的《租借男友》角色卡结构与配套脚本，这张卡实现**“完全剥离 SillyTavern 原生界面、实现重型独立 Galgame”**的核心机制可以概括为一套**极其精妙的「三位一体」注入架构**。

下面我将为你深度拆解它的实现原理，并手把手教你如何将我们刚刚做好的 Galgame 前端改造成该形式进行打包与托管。

---

# 一、 《租借男友》的前端实现原理拆解

这张卡并不是简单地贴一段 HTML，而是通过 **Regex 替换 + TavernHelper 脚本劫持 + MVU 状态机** 三层协同驱动的：

```
SillyTavern 接收到 AI 消息 (包含 <content>, [scene:] 等)
   │
   ├─ 1. [TavernHelper: 变量结构 (Zod)] ── 校验解析 MVU 状态并推送到上下文中
   │
   ├─ 2. [TavernHelper: 锁定前端脚本] ── 注入宿主 CSS/JS，杀掉除指定楼层外的所有聊天气泡与滚动条
   │
   └─ 3. [Regex 脚本] ── 将最后一条消息正则替换为 <body><script>动态载入远端打包好的 index.html
```

### 1. 消息内容的劫持与外部加载 (Regex Scripts)
在角色卡的 `regex_scripts` 中有这样一条规则：
```json
{
  "findRegex": "/.+/s",
  "placement": [2],
  "replaceString": "```\n<body>\n<script>\n$('body').load('https://cdn.jsdelivr.net/gh/你的用户名/仓库名@master/dist/index.html')\n</script>\n</body>\n```"
}
```
* **作用**：无论 AI 或首条消息输出什么，ST 在 Markdown 渲染阶段（`placement: 2`）都会把它替换为一个包含 jQuery `.load()` 的容器，直接去 **jsDelivr CDN** 拉取你远程部署的纯单页 HTML 应用。
* **好处**：**前端与角色卡解耦**。你修改前端 UI、修复立绘 Bug 不需要重新导出角色卡，只需要 `git push` 到 GitHub，CDN 就会实时生效。

### 2. 宿主界面的“物理抹杀” (锁定前端脚本)
在 `tavern_helper.scripts` 的“锁定前端”中，它做了几件硬核操作：
* **CSS 强行隐藏**：向宿主 `window.parent.document` 注入 `.mes:not([mesid="X"]) { display: none !important; }`，直接把 SillyTavern 所有的历史消息、输入框容器全部隐藏。
* **DOM 原型链拦截**：重写了宿主 `remove`、`removeChild` 和 `jQuery.fn.remove`，防止 ST 在生成新消息时销毁承载 Galgame 的 iframe。
* **全屏监听**：一旦进入全屏，让当前 Galgame 独占整个屏幕 `100vw/100vh`。

### 3. 数据通信协议
* 前端通过 `window.parent.SillyTavern.getContext()` 或 ST 全局暴露的事件监听器，直接读取 `characters`、`chat` 以及变量中的 `phoneCharacters`。
* 状态栏数据直接订阅 MVU 的 `stat_data` 变量（通过 Zod 强校验），实现经济系统、派单倒计时等动态更新。

---

# 二、 如何把你刚刚做好的界面做成这个形式？

要完整复刻《租借男友》的工程结构并接入你的前端，按以下 **4 个步骤** 操作：

---

## 步骤 1：构建独立的前端工程目录

在本地建立一个前端项目（建议使用 Vite 或原生静态工程）：

```
my-galgame-ui/
├── index.html          <-- 承载入口
├── style.css           <-- 刚刚设计的玻璃拟态 Gal 样式
├── main.js             <-- GalEngine、GalWizard、Parser 与 ST 通信层
├── assets/             <-- 背景 CG、立绘切片、音效、头像
│   ├── bg/
│   ├── characters/
│   └── icons/
```

### `index.html` 接入标准 ST 宿主探测
确保在 `index.html` 的头部或 JS 中引入能与宿主 ST 通信的 Bridge 代码：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>GalGame UI</title>
  <link rel="stylesheet" href="./style.css">
  <!-- 引入 jQuery 方便 DOM 与宿主交互 -->
  <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
</head>
<body>
  <div id="app-viewport">
     <!-- 将上一回答输出的 HTML 结构贴在这里 -->
  </div>
  <script src="./main.js"></script>
</body>
</html>
```

---

## 步骤 2：在 `main.js` 中接入《租借男友》级别的数据监听

你需要让前端能**自动捕获 AI 输出的最新楼层**，解析其中的 `[scene:]`、`[nsfw:]`、`角色名[情绪]:"台词"` 以及 `phoneCharacters`：

```javascript
// main.js - 核心联动与宿主桥接
class GalHostBridge {
  constructor() {
    this.parent = window.parent !== window ? window.parent : window;
    this.initListeners();
    this.loadPhoneCharacters();
  }

  // 1. 获取宿主 TavernHelper 变量
  loadPhoneCharacters() {
    try {
      const context = this.parent.TavernHelper?.getVariables?.() || {};
      if (context.phoneCharacters) {
        console.log('[GalUI] 加载联系人数据成功:', context.phoneCharacters);
        window.ScenarioData.phoneContacts = context.phoneCharacters;
      }
    } catch (e) {
      console.warn('[GalUI] 无法直接读取 ST 变量，使用默认联系人配置', e);
    }
  }

  // 2. 监听 ST 消息更新事件
  initListeners() {
    // 监听酒馆原生事件
    if (this.parent.eventSource) {
      this.parent.eventSource.on(this.parent.event_types.CHARACTER_MESSAGE_RENDERED, (mesId) => {
        this.onNewMessageReceived();
      });
    }

    // 轮询兜底机制：监听最后一条消息内容变化
    let lastContent = '';
    setInterval(() => {
      const lastMesEl = this.parent.document.querySelector('.mes:last-child .mes_text');
      if (lastMesEl && lastMesEl.innerHTML !== lastContent) {
        lastContent = lastMesEl.innerHTML;
        this.onNewMessageReceived(lastMesEl.innerText);
      }
    }, 800);
  }

  // 3. 当收到新消息时驱动 Gal 舞台
  onNewMessageReceived(rawText) {
    if (!rawText) return;
    const parsedData = GalDataParser.parse(rawText);
    
    // 驱动场景切换
    if (parsedData.scene) {
      GalEngine.changeScene(parsedData.scene);
    }
    
    // 驱动立绘与对话
    if (parsedData.dialogue.length > 0) {
      GalEngine.setDialogueQueue(parsedData.dialogue);
    }

    // 驱动状态更新
    if (parsedData.status) {
      GalEngine.updateHUD(parsedData.status);
    }
  }

  // 4. 发送玩家指令至宿主 ST
  sendTextToST(text) {
    const doc = this.parent.document;
    const textarea = doc.querySelector('#send_textarea');
    const sendBtn = doc.querySelector('#send_but');
    if (textarea && sendBtn) {
      textarea.value = text;
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      sendBtn.click();
    }
  }
}

// 实例化
window.galBridge = new GalHostBridge();
```

---

## 步骤 3：托管到 GitHub 并配置 CDN

为了让 SillyTavern 能以极快速度秒开你的 UI，建议使用 **GitHub + jsDelivr** 自动化托管：

1. **新建 GitHub 公开仓库**（如 `username/my-galgame-card`）。
2. 将构建好的 `index.html`、`style.css`、`main.js`、`assets/` 提交到仓库主分支：
   ```bash
   git init
   git add .
   git commit -m "feat: release galgame frontend"
   git branch -M master
   git remote add origin https://github.com/你的用户名/my-galgame-card.git
   git push -u origin master
   ```
3. 你的前端访问直链即为：
   `https://cdn.jsdelivr.net/gh/你的用户名/my-galgame-card@master/index.html`

*(注：jsDelivr 在国内和海外都有高速边缘节点，卡顿极低)*

---

## 步骤 4：在你的角色卡 JSON 中写入 Regex 与 TavernHelper

打开你的角色卡 JSON（如用 SillyTavern 编辑器或直接改文本），在对应字段中加入以下配置：

### 1. `extensions.regex_scripts` 替换脚本
```json
{
  "disabled": false,
  "findRegex": "/.+/s",
  "placement": [2],
  "replaceString": "```\n<body>\n<script>\n$('body').load('https://cdn.jsdelivr.net/gh/你的用户名/my-galgame-card@master/index.html')\n</script>\n</body>\n```",
  "scriptName": "Galgame前端渲染器"
}
```

### 2. 复制《租借男友》的「锁定前端」脚本
将《租借男友.json》中 `tavern_helper.scripts` 下那个名为 **`锁定前端`** 的脚本完整复制到你的角色卡中。这个脚本是通用的，它能在你进入全屏时自动把 ST 原生聊天界面冻结并隐藏，仅保留装载你的 iframe。

### 3. 配置 `first_mes`（开场白）
确保第一条消息以格式化标签包裹，这样你的前端一载入就能立马读取并渲染出画面：
```markdown
<content>
[scene:燕大校区/银杏树下步道]

秋风吹过，金黄色的银杏树叶纷纷扬扬地落下。

浅仓 唯[害羞]:"那个……从今天起，请多指教了哦！"
</content>
<StatusPlaceHolderImpl/>
```

---

# 三、 接下来你应该怎么做？

1. **先在本地测试**：你可以利用 VSCode 的 `Live Server` 插件（地址类似 `http://127.0.0.1:5500/index.html`），配合《租借男友》里的第二条本地测试正则（`租借男友-实时修改`）进行实时热重载调试，改完代码切回 ST 刷新即可看到效果。
2. **替换素材资源**：在你的 `main.js` 中建立一张 `SceneMap`（场景映射表），将 `[scene:地点/子地点]` 映射到你 GitHub assets 中的高清插画 URL。
3. **推流上线**：本地调试满意后，一次性 `git push` 到 GitHub 仓库即可大功告成。