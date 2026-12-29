# 和同学一起开发纪中之夏

第一次贡献可以从真机测试、修复一个交互问题、核实一处公开建筑资料或画一张原创贴图开始。没有开发环境也能通过 Issue 帮忙。

请先读 [非商业协作许可](LICENSE) 和 [素材台账](ASSET_LICENSES.md)。允许 GitHub 站内 Fork、本地学习与测试、向本项目提 PR。禁止商用、另行分发或自行上线。提交贡献时请确保有权让维护者将其合入本项目，并随源码和正式游戏非商业发布。

## 给 Codex 或其他智能体

在自己的开发分支上，换成你认领的编号即可。

> 按 AGENTS.md 完成 Issue #12 并测试，告诉我还有哪些地方需要我亲自验证。

如果智能体读不到 Issue，把自己写的需求直接贴给它。提交前自己检查差异，并在游戏里试一遍。

## 你写文字，智能体可以帮你提交

标题和正文都由你亲自写，草稿也一样。禁止 AI 代写、改写或润色。标题用短语，正文一两句即可。

- **Issue** 讲遇到了什么问题或想改什么，希望效果怎样。
- **PR** 讲改了什么、自己试下来怎么样。没验证的地方直说。

不熟悉 GitHub 也可以直接在对话里操作。需要提 Issue 或 PR 时，智能体会提醒你写标题和正文，帮你核对要发到哪里。你可以在给出原文的同时说「请按以上原文帮我提交这条 Issue」或「请按以上原文帮我提交这个 PR」。智能体收到本次明确授权后才会原样代交，并把链接发给你。

截图可选，只用不含隐私的游戏画面。要附图请明确指定，关联编号由你写进正文。测试细节看 CI，无需粘贴长日志或 AI 对话。

提交 PR 只会触发检查。维护者合并到 main 后，检查通过就会自动发布到正式站，合并前请完成验收。不要把发布凭据、内部素材或临时文件带入仓库。

## 先认领

在 Issues 里找 `good first issue`，或亲自提出需求。留言认领，确认没人重复开发再开始。一个分支处理一件事。新增素材的出处与许可写入 ASSET_LICENSES.md。

## 自己操作 GitHub 时的步骤

1. 登录自己的 GitHub 账号，在项目页面选 Fork。只需要自己的 Fork 写权限。
2. 安装 Git、Node.js 22.13 或更新的 22.x 版本和 Chrome。准备好后在终端运行下列命令。将 YOUR_USERNAME 换成你的 GitHub 用户名。以下用第 12 号 Issue 的手机地图问题举例。

```sh
git clone https://github.com/YOUR_USERNAME/Anime-Campus-Dev.git
cd Anime-Campus-Dev
git remote add upstream https://github.com/thinkmaton/Anime-Campus-Dev.git
git remote -v
git fetch upstream
git switch -c fix/12-map-touch upstream/main
npm ci
npm run dev
```

3. 在浏览器打开终端显示的本地地址。一般玩法和 UI 开发无需 Blender、私人资料或发布账号。若不希望公开个人邮箱，在首次提交前把项目内 Git 邮箱设置成自己 GitHub 邮箱设置页显示的 noreply 地址。
4. 完成改动后执行基础检查。更新依赖或锁文件须在 PR 中单独说明。

```sh
npm run validate
npm test
npm run build
git status --short
git diff
```

5. 按下面的表补测。只暂存本次任务的文件。下例假设只改了地图文件和样式，按实际情况替换。

```sh
git add -- src/ui/map.ts src/ui/style.css
git diff --cached --check
git diff --cached
git commit -m "修复手机横屏时地图按钮点击区域"
git push -u origin fix/12-map-touch
```

6. 在 GitHub 选择 **Compare & pull request**，目标为 `thinkmaton/Anime-Campus-Dev` 的 `main`。使用自己写的标题和正文，关联任务时可加 `Closes #12`。需要修改时，在原分支继续提交并推送，PR 自动更新。
7. 下一个任务重新从最新的上游开始。从干净的工作区执行 `git fetch upstream`，再执行 `git switch -c feat/23-bench upstream/main`。多人改了同一模型时先协调源配置，合并后重新生成。

## 开发时的自测参考

| 改动 | 按改动选择自测，无需逐项贴进 PR |
| --- | --- |
| UI、移动、画面 | 构建后运行 npm run test:browser。实看同一机位前后变化，可选附图 |
| 手机方向或声音 | npm run test:mobile。安装 Playwright 对应 WebKit 后可运行 npm run test:mobile -- --webkit。区分真机和模拟，确认声源、静音和恢复 |
| 楼体、道路与碰撞 | 按 README 安装 Blender，按建筑 ID 增量生成。检查门、楼梯、栏杆和碰撞。核对 GLB、碰撞数据与统计的变化 |
| 教师工作室 | 构建后运行 npm run test:studio，检查三套造型和原版、游戏版切换 |
| 回忆活动 | 更新缩略图后构建并运行 npm run test:memories。保留本机开发服务，再运行 npm run test:routes。测试使用公开配置与授权素材 |
| 角色和性能 | 按学生文档选择 bench:students、bench:motion、bench:views。在本地记录机位、设备、画质和测量时长，对照固定视角 |
| 文档、资料 | 验证链接和命令。标明来源、年份和推测部分。未跑的测试在 PR 中说明 |
