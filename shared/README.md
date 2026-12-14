# 星际手稿 · 平台构建

[logic.js](../logic.js) 决定航线、脉冲、航速与航行时间，[hull.js](../hull.js) 决定手绘船体参数。修改后执行一次三端构建。原网页入口和服务器路径保持不变。请勿直接修改自动生成的 rules.js 和 wechat/engine.js。

使用 Node.js 22.12+、npm、zip、unzip，在游戏根目录执行。

```sh
npm run setup:ports
npm run build:all
npm run dev:steam
npm run test:wechat
npm run test:steam
npm run verify
```

- 微信开发者工具导入 wechat/，目前用游客 AppID。竖屏单机版支持画闭合轮廓、发射、脉冲推进、本地存档和离线续航。未移植网页版的联网机库、3D 星图与完整天体图鉴。
- web/ 与 steam/ 使用同一份静态资源清单，复用原版界面。本地 Electron 使用隔离的浏览器窗口，F11 切换全屏，无 Steamworks。使用 npm start 可保留原版联网体验。
- 本机网页包为 release/orbit-ink-web.zip，包含本地观测资料。对外发布前核对资料许可和资源大小。构建命令不会部署 Worker 或 itch.io。
