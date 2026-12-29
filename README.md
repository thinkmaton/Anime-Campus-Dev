# 纪中之夏 · Anime Campus Dev

[在线游玩](https://thinkmaton.github.io/Anime-Campus/) · [参与开发](CONTRIBUTING.md) · [查看任务](https://github.com/thinkmaton/Anime-Campus-Dev/issues) · [智能体规范](AGENTS.md) · [使用许可](LICENSE)

![校园漫游，手机横屏模拟截图](docs/screenshots/campus.jpg)

以广东中山纪念中学为原型的非官方 3D 校园探索游戏。穿过旧校门、登上纪中号，或沿着高二学堂的楼梯到二楼教室。现有 26 栋建筑、23 个地图落点和四项可步行探索的回忆。建筑和道路结合公开资料与游戏估算，不能用于实地导航。

在「14 班-忆往昔」选择「教室学唱歌」，进入后会循环播放约 31 秒的班级合唱原声。右上角可静音或换成本机文件，所选文件不会上传。公开的班级录音只有项目发起人指定的这一段，不含原视频。

**[教师建模工作室](https://thinkmaton.github.io/Anime-Campus/teacher.html)** · [直接看游戏版](https://thinkmaton.github.io/Anime-Campus/teacher.html?quality=auto)

也可以在游戏设置中打开工作室，切换白衫、棒球衫和红卫衣。拖动旋转，滚轮或双指缩放，在同一机位切换原版和游戏版。点击左上角返回校园。

## 在自己电脑运行

安装 Git 和 Node.js 22.13 或更新的 22.x 版本。只想体验开发版可以直接克隆。准备贡献请先 [Fork](https://github.com/thinkmaton/Anime-Campus-Dev/fork)，然后按[贡献指南](CONTRIBUTING.md)克隆自己的副本。

```sh
git clone https://github.com/thinkmaton/Anime-Campus-Dev.git
cd Anime-Campus-Dev
npm ci
npm run dev
```

用支持 WebGL 2 的浏览器打开终端显示的本地网址，通常是 http://127.0.0.1:5173/ 。模型和贴图随仓库提供，运行游戏无需安装 Blender。

| 操作 | 电脑 | 手机 |
| --- | --- | --- |
| 行走、环顾 | WASD、鼠标 | 左摇杆、右侧滑动 |
| 奔跑、跳跃、互动 | Shift、空格、E | 右侧按钮 |
| 视角、地图、暂停 | F、M、Esc | 顶部按钮 |
| 打开回忆 | R 或标题页入口 | 标题页或暂停菜单 |
| 切换方向 | 跟随窗口 | 默认横屏，点手机图标切到竖屏，选择会保存 |

![学唱歌、聚餐、哲生广场、班会](docs/screenshots/album.jpg)

## 一起开发

先在 [Issues](https://github.com/thinkmaton/Anime-Campus-Dev/issues) 认领一个任务，再从自己的 Fork 开分支。给 Codex 或其他智能体一句话即可，换成你认领的编号。

> 按 AGENTS.md 完成 Issue #12 并测试，告诉我还有哪些地方需要我亲自验证。

**Issue 和 PR 的标题、正文必须由本人撰写。** 用一两句讲清需求或改动效果，截图可选。禁止 AI 代写、改写或润色。你可以把亲自写好的原文交给智能体，明确授权它帮你提交这一次。维护者合并到 main 后，GitHub Actions 重新检查、构建并自动更新正式游戏。请在合并前验收实际效果。[发布说明](docs/DEPLOYMENT.md) · [线上版本](https://thinkmaton.github.io/Anime-Campus/version.json)

| 想参与的部分 | 从这里开始 |
| --- | --- |
| 地图、建筑和道路 | [布局](data/campus_layout.json)、[建筑参数](data/buildings.json)、[校园考据](docs/CAMPUS_ANALYSIS.md) |
| 三维场景与美术 | [建模脚本](blender/scripts/)、[场景](src/world/)、[着色器](src/shaders/) |
| 手机和交互 | [输入](src/controls/)、[角色](src/player/)、[界面](src/ui/) |
| 课堂与广场 | [回忆模块](src/memories/)、[班会台词](data/meeting.json) |
| 测试和性能 | [测试](tests/)、[开发说明](docs/DEVELOPMENT.md) |

## 合并前检查

```sh
npm run validate
npm test
npm run build
```

修改画面后运行 `npm run test:browser`。涉及触控时运行 `npm run test:mobile`。更多命令见[开发说明](docs/DEVELOPMENT.md)。请勿提交真实同学或老师的资料，敏感内容请按 [SECURITY.md](SECURITY.md) 私下反馈。

## 许可

本仓库采用[非商业协作许可](LICENSE)。允许 GitHub 站内 Fork、本地学习与测试、向本项目贡献。禁止商用、另行分发和自行上线。第三方组件和素材保留各自许可，详见[素材台账](ASSET_LICENSES.md)。
