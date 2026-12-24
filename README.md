# 山海小肆 · 国风二合小游戏（网页版）

一款纯 Canvas 2D 实现的国风「二合 / Merge-2」小游戏：**取物 → 合成 → 待客**。
零依赖、零外部资源，直接用浏览器打开 `index.html` 即可玩；也可作为快游戏（RPK）适配层的核心逻辑复用。

**在线试玩**：https://hong0430i.github.io/shanhai-xiaosi/

![开场界面](docs/preview_intro.png)

## 玩法

| 环节 | 说明 |
| --- | --- |
| 取物 | 消耗「灵气」从底部抽取物品，6×6 棋盘放置 |
| 合成 | 两个同阶灵物拖到一起合成更高阶，共 10 阶：灵芽 → 清露 → 灵芝 → … → **山海宴** |
| 待客 | 按订单交付指定灵物，获得金币与章节进度 |
| 连击 | 5 秒内连续合成累计连击，8 连击解锁成就 |
| 经营 | 金币可洗牌（30 金）、补充灵气；进度用 `localStorage` 自动存档 |
| 收集 | 图鉴、6 个成就（初识灵芽 / 一气呵成 / 星砂入怀 / 财源广进 / 宾至如归 / 山海至味） |

![游戏画面](docs/preview_play.png)

## 运行

```bash
# 最简单：直接双击 index.html
# 或任意静态服务器
python -m http.server 8080
# 然后访问 http://localhost:8080/
```

无需 `npm install`、无构建步骤。

## 工程结构

```
index.html   页面容器 / 自适应缩放 / WebAudio 合成音效 / Pointer Events 输入 / 主循环
game.js      纯逻辑核心（UMD 风格）：createGame({ ctx, sfx, storage, vibrate })
docs/        开场与玩法预览图
```

`game.js` 不依赖 DOM：以 420×840 设计分辨率绘制，通过注入的 `ctx / sfx / storage / vibrate`
适配浏览器、快游戏（RPK）或任意宿主；对外暴露
`createGame()`、`DESIGN`、`ITEMS`、`ACHIEVEMENTS`，以及实例的
`tick(dt) / render() / pointer(x,y,type) / getState() / reset()`。
浏览器全局为 `window.ShanhaiGame`，调试可用 `window.__game`。

## 技术要点

- 竖屏 1:2 设计分辨率 + `setTransform` 等比缩放，兼容桌面与移动端
- Pointer Events 统一鼠标/触摸，`touch-action:none` 防止页面滚动干扰
- WebAudio  oscillator 实时合成音效，无音频文件
- 状态与存档解耦，宿主可替换存储实现
- 原生中文宋体 / 宣纸质感 / 朱红点缀的国风视觉

---

本仓库是网页版源码归档，与「原点计划 · 快应用矩阵」为不同项目、不同仓库。
