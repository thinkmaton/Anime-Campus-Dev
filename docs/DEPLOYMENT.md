# 合并后的自动发布

[正式游戏](https://thinkmaton.github.io/Anime-Campus/) · [线上版本](https://thinkmaton.github.io/Anime-Campus/version.json) · [运行记录](https://github.com/thinkmaton/Anime-Campus-Dev/actions/workflows/campus.yml) · [站点历史](https://github.com/thinkmaton/Anime-Campus/commits/gh-pages/)

## 发布条件

1. 目标为 main 的 PR 运行 `campus-verify`。它只读源码、安装锁定的依赖、校验模型、运行单测、构建并检查网站目录。外部贡献者首次运行和后续运行都需要维护者批准运行工作流。请先看工作流、脚本、依赖和改动范围。
2. 在原仓库合并到 main 时，GitHub Actions 重新检查实际合并后的提交。通过后自动发布，无需第二次批准。合并前请完成相应的浏览器、移动端和美术检查。PR、其他分支和 Fork 不进入正式发布任务。
3. 构建和发布在不同的 GitHub 托管运行器中执行。发布任务复核本次运行的压缩包和 SHA-256 清单，确认提交仍为 main 最新版本，然后把 dist 的内容和空白 .nojekyll 以普通提交推到独立仓库 thinkmaton/Anime-Campus 的 gh-pages。Dev 仓库不启用 Pages。
4. 只有 Pages 上的 version.json、首页和清单中每个文件都匹配时，线上验证才通过。查询 version.json 中的 sourceCommit 即可知道正在访问的源码版本，buildTime 是 UTC 构建时间。缓存可能延迟更新，可在网址后加不同的查询参数复核。

## 维护者须知

- 主分支必须通过 PR 合并。不要在 PR 中开放生产权限。特别审查 .github/workflows、tools/release.mjs、tools/publish-pages.sh 和 tools/check-live.mjs 的改动。
- 发布仓库的专用可写 Deploy Key 仅对应这一个仓库。私钥在 Dev 的 pages-production 环境中，名为 PAGES_DEPLOY_KEY。部署策略须只允许 main 分支，不能允许标签或 PR 引用。没有任何私钥文件需要提供给同学。密钥轮换时先准备替换密钥，验证后撤销旧密钥。
- 网站交付 index.html 和 teacher.html 两个入口，单独核验工作室与指定的合唱音轨。线上构建不用开发者电脑的服务或缓存。新增资源种类要同步更新发布清单规则、许可台账和测试。CI 会拒绝未登记的路径、符号链接、原始工程、源码映射和缺失的入口资源。
- 同时合入多个 PR 时，正在发布的版本先完成。队列可以跳过中间提交。只从最新 main 手动重试，避免旧任务占用发布队列。

## 故障处理

构建或推送前的检查失败时，正式站保留上一版。若推送后线上核验在六分钟内未通过，工作流会尝试用新的 revert 提交恢复上一版，仅在站点分支仍指向这次发布时执行。回退仍需等待 Pages 重新部署，查看站点历史和实际页面确认结果。工作流被取消、运行器中断或网络不可用时，回退也可能无法执行。

先在 Actions 查看日志，区分构建、推送和上线验证。若为短暂故障，从工作流页面选择 Run workflow 并指定 main。代码回归通过新的修复或回退 PR 处理。不要强制覆盖站点历史。紧急情况下由维护者在 Dev 的 Actions 页面暂时禁用本工作流，处理后重新启用。
