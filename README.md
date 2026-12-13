# Mikuo 游戏屋

一个统一的 Node.js + Vite 游戏工程，面向 4 岁半小朋友，支持 Xbox 手柄。根目录只有一套 npm 依赖，所有游戏共用开发服务、构建流程和浏览器测试。

目前包含：

- `稳稳盖高楼`：移动随机大小的房子，保持重心平衡。
- `星光小狐狸`：在带行星、陨石、星云和小地图的大世界中吃星成长、吞噬 11 个 AI 光灵和巨无霸；支持手柄菜单、双 Xbox 手柄分屏合作、双人独立积分与技能、独立重生、可调视角、全屏模式和震动反馈。
- `苔藓小迷宫`：可选择收星追逐或纯走迷宫，穿过方格、岔路和环形回廊寻找开花小门。

## 运行

需要 Node.js 20.19+：

```powershell
cd D:\code\self\mikuo_game
npm install
npm run dev
```

打开终端显示的地址，默认是 `http://127.0.0.1:4173`。浏览器通常要先按一下 Xbox 手柄按钮，页面才能识别手柄。

生产构建与本地预览：

```powershell
npm run build
npm run preview
```

运行浏览器测试：

```powershell
npm test
```

测试会启动 Vite，用模拟 Xbox 手柄依次验证首页、盖楼、星光小狐狸和苔藓小迷宫，并将截图写入 `test-results/`。

## 语音包与背景音乐

游戏运行默认播放本地预生成语音，不使用浏览器的在线语音合成，因此没有引擎启动和网络等待。当前普通话声线为 Microsoft `zh-CN-XiaoxiaoNeural`。

重新生成全部语音片段：

```powershell
npm run generate:voice
```

修改语音台词时编辑 `src/games/tower/voice-lines.js` 后再执行上述命令。生成使用 [@andresaya/edge-tts](https://github.com/andresayac/edge-tts)，仅在生成时需要联网；运行时读取 `public/audio/voice/` 下的本地 MP3。

背景音乐是项目内原创的 35 秒循环，生成与管理脚本位于 `tools/generate-music.mjs`，资源位于 `public/audio/music/building-garden-loop.wav`。重新生成：

```powershell
npm run generate:music
```

语音与音乐均受右上角声音按钮控制，暂停游戏时背景音乐停止。

## 工程结构

```text
mikuo_game/
  package.json              唯一 npm 依赖与脚本入口
  vite.config.js            自动收集 games/*/index.html
  index.html                游戏站首页
  games/
    tower/index.html        盖楼页面结构
    foxlight/index.html     小狐狸页面结构
    pulse-maze/index.html   苔藓小迷宫页面结构
  src/
    home/
      main.js               首页游戏卡片与手柄状态
      style.css             首页界面
    games/
      registry.js           游戏元数据：标题、入口、标签、说明
      tower/
        main.js             盖楼游戏逻辑
        style.css           盖楼界面
      foxlight/
        main.js             小狐狸游戏逻辑
        style.css           小狐狸界面
      pulse-maze/
        main.js             苔藓小迷宫逻辑
        style.css           苔藓小迷宫界面
    shared/
      gamepad-status.js     共用手柄连接状态
      game-page.css         各游戏页面共用的返回导航
  docs/games/               各游戏玩法与视觉设计文档
  tests/games.test.mjs       统一浏览器测试
```

## 增加下一个游戏

1. 创建 `games/<game-id>/index.html`，页面脚本和样式放在 `src/games/<game-id>/`。
2. 在 `src/games/registry.js` 增加一条游戏元数据，首页会自动生成新卡片。
3. 如果新游戏需要首页缩略图，在 `src/home/main.js` 增加一种图形模板并在首页 CSS 中定义对应样式。
4. 运行 `npm test`。只要存在 `games/<game-id>/index.html`，Vite 构建会自动把新游戏纳入生产包，不需要另建 npm 工程或修改构建列表。

所有游戏按独立页面运行，避免游戏循环、Canvas 和状态互相耦合；手柄状态、页面导航、开发依赖与测试流程则统一复用。

## GitHub Pages

线上项目站点地址为 `https://stupid1t.github.io/game/`。GitHub Pages 项目站点必须从 `/game/` 子路径加载资源，因此发布构建使用：

```powershell
npm run build:pages
```

该命令生成到 `dist/`，其中脚本、样式、游戏入口和音频都指向 `/game/`。不要直接把 Vite 源码目录作为 GitHub Pages 根目录。

`source` 分支保存可维护源码，`main` 分支保存 `dist/` 的静态发布结果；远端旧历史会保留在独立备份分支。

后续发布流程：

```powershell
git add .
git commit -m "feat: describe the change"
git push
npm run deploy:pages
```

`npm run deploy:pages` 会拒绝脏工作区或未推送的源码，运行测试和 `/game/` 构建，以 `--force-with-lease` 更新静态 `main`，最后检查线上首页是否已更新。
