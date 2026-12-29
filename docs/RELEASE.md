# Time Journey 发布说明

## 为什么重开后可能没变

`npm run desktop:build` 只会更新项目目录里的构建产物，不会自动替换你之前安装到 `/Applications`、从 Spotlight 打开，或从其他目录保留的旧版 `Time Journey.app`。

如果版本号一直是 `0.1.0`，macOS 和用户也很难判断当前打开的是不是新包。V91 起，桌面包开始显示可识别版本；当前新版配置页顶部会显示 `v0.1.96 · V96`，用于确认是否打开了最新版本。

## 网页端

适合给别人一个 URL 使用，数据保存在用户浏览器本地。

```bash
npm install
npm run build
```

构建产物在 `dist/`，可以部署到 Vercel、Netlify、Cloudflare Pages、GitHub Pages 或任意静态服务器。

如果使用 GitHub Actions，运行 `Build release artifacts` 工作流后下载 `time-journey-web-dist` artifact。

本地预览：

```bash
npm run preview
```

注意：

- 网页端没有真正的系统级悬浮窗，只能在浏览器标签页或 PWA 形态里运行。
- 桌面通知需要用户在浏览器里授权。
- 所有配置默认保存在浏览器 localStorage，换浏览器或清缓存会丢失，需要用导出配置备份。

## macOS 端

适合做悬浮窗、菜单栏图标、置顶和桌面通知。

```bash
npm install
npm run desktop:build:mac
```

构建产物：

- `.app`：`src-tauri/target/release/bundle/macos/Time Journey.app`
- `.dmg`：`src-tauri/target/release/bundle/dmg/`

如果在 Codex 沙盒里 `.dmg` 失败，但 `.app` 已生成，通常是 macOS `hdiutil` 挂载磁盘镜像权限受限。发布前在普通 Terminal 里运行同一条 `npm run desktop:build:mac` 即可重新生成 `.dmg`。

如果使用 GitHub Actions，运行 `Build release artifacts` 工作流后下载 `time-journey-macos` artifact。这个 artifact 会包含 `.app` 和 `.dmg`，前提是 macOS runner 的磁盘镜像工具可用。

发布给别人前建议：

- 每次发新版先确认配置页顶部版本号。
- 退出旧版要用菜单栏 `TJ` 图标里的 `退出 Time Journey`，或展开小岛后点 `退出` 再点 `确认退出`。
- 如果朋友看到 macOS 安全提示，说明当前包没有 Apple Developer ID 签名和 notarization。公开分发前需要开发者证书签名并公证，否则只能让用户手动允许打开。

## Windows 端

Windows 安装包建议在 Windows 机器或 GitHub Actions Windows runner 上构建。

```bash
npm install
npm run desktop:build:win
```

构建产物通常在：

- `src-tauri/target/release/bundle/nsis/`
- `src-tauri/target/release/bundle/msi/`

如果使用 GitHub Actions，运行 `Build release artifacts` 工作流后下载 `time-journey-windows` artifact。

注意：

- Windows 需要 Rust、Node.js 和 Microsoft C++ Build Tools。
- 未签名安装包可能触发 SmartScreen。公开分发前建议准备代码签名证书。
- macOS 上不建议直接交叉构建 Windows 安装包，环境和签名都会更麻烦。

## 推荐发布路径

1. 先发网页端，让朋友快速试用核心逻辑。
2. 给 macOS 用户发 `.dmg`，验证悬浮窗、跨桌面、通知和退出入口。
3. 等 UI 和逻辑稳定后，用 Windows runner 构建 `nsis/msi` 安装包。
4. 正式公开前补签名、公证、自动更新和隐私说明。

## GitHub Actions

已提供 `.github/workflows/release-artifacts.yml`。

触发方式：

- 在 GitHub Actions 页面手动运行 `Build release artifacts`。
- 或创建 `v*` 标签后 push，例如 `v0.1.96`。

产物：

- `time-journey-web-dist`
- `time-journey-macos`
- `time-journey-windows`
