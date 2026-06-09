# V93 发布产物工作流

## 产品变化

- 新增 GitHub Actions 工作流 `Build release artifacts`。
- 网页端会上传 `time-journey-web-dist`。
- macOS 端会在 macOS runner 上构建 `.app` 和 `.dmg`。
- Windows 端会在 Windows runner 上构建 `nsis/msi` 安装包。
- 发布说明补充了本地打包和 CI artifact 下载路径。

## 设计取舍

- 本地 Codex 沙盒不能可靠生成 `.dmg`，所以把 dmg 产出放到普通 Terminal 或 GitHub macOS runner。
- 工作流先保持手动触发和 tag 触发，不自动发布 GitHub Release，避免尚未签名公证时误发正式版本。

## 下一轮候选

- 接入 Apple Developer ID 签名、公证和 Windows 代码签名。
- 增加 GitHub Release 自动上传，等应用达到公开分发质量后再开启。
