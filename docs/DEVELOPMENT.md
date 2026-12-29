# 开发与验证

## 目录与运行

`src/main.ts` 管理加载、漫游、地图和回忆的切换。浏览器只需要同源静态资产，运行时读取 public 下的资源，发布路径以 Vite 的相对基址为准。开发服务器只监听本机。用 `npm run dev` 启动游戏，打开 `/atelier.html?quality=game` 可单独检查原创学生模型。

校园参数用米表示。Three.js 以 Y 为上轴，+X 东、−Z 北。通过 data 中的 JSON 配置调整楼体和路线。公开资料与游戏估计分开记录，见 [校园分析](CAMPUS_ANALYSIS.md)。原项目的私人参考资料不在这里，开发和测试也不应依赖它们。

## 验证命令

基础检查依次为 `npm run validate`、`npm test`、`npm run build`。验证静态构建时运行 `npm run preview`。浏览器检查使用本机 Chrome，也可用环境变量 CHROME_PATH 指定 Chromium 路径。输出留在 test-results。

| 命令 | 用途 |
| --- | --- |
| npm run test:browser | 构建后测开发版子路径、键鼠与触控、进门、楼梯、导览和交互 |
| npm run test:studio | 在生产子路径上检查三套教师造型、四档精度、转向、景别、背景和返回校园 |
| npm run teacher:game | 从源曲面重新烘焙教师工作室的四档模型库，检查差异后再提交 |
| npm run test:mobile | 构建后测横竖屏、摇杆、音频和班会人声。可先运行 npx playwright-core install webkit，再用 npm run test:mobile -- --webkit |
| npm run test:memories | 构建后测四项回忆、进出、音频、暂停和资源释放。检查合唱原声加载和跨循环播放，另用生成的波形验证本机选取 |
| npm run test:routes | 先启动开发服务器，在另一个终端实走双门与广场路线 |
| npm run previews:memories | 在开发服务运行时从 WebGL 游戏画面提取四张缩略图。检查后再构建 |
| npm run bench:students | 角色批次与细节级别 |
| npm run bench:motion | 角色动作、夹菜和接触点 |
| npm run bench:views | 24 个视角各测两档画质 |

步行路线和缩略图工具默认使用 http://127.0.0.1:5173/ ，可设置 CAMPUS_URL 指向你自己的本机开发服务。离开地图要能回到原来的位置。移动性能需要注明浏览器模拟或真机。默认横屏，切换方向后重点核对手指方向、字幕位置、跳跃和摇杆。

## 建模

普通贡献不需要重新生成全部资产。修改楼体时使用 Blender 4.5 LTS，必要时把 BLENDER_BIN 指向可执行文件。

```sh
npm run generate -- senior2
npm run generate -- senior2
npm run validate
```

重复运行应跳过未改变的资源。大批量生成按顺序执行，勿同时开多个 Blender 进程。GLB、碰撞 JSON、配置和 [模型统计](models.json) 一起审阅。本地 .blend 和中间文件不提交。改动模型要实看相同机位的效果，检查表面闪烁、入口、比例与碰撞。

普通学生共用模板、图集和姿态数据。只有再生成基础部件时需要从 [底模来源](../blender/students/sources.json) 取得相应的 CC0 文件，按登记的文件名放入 references/others/anime-bases，再运行 `npm run generate:students`。调整模板、索引、关节或 UV 后运行 `npm run generate:crowd` 和 `node tools/crowd-lod.mjs --check`。保留 data/students 中更新的部件和索引。

## 教师建模工作室

开发与生产共用 `teacher.html` 和 `src/teacher/`。打开 `/teacher.html` 可查看原版，`/teacher.html?quality=auto` 可直接比较游戏模型。首次请求游戏版才会读取 `assets/actors/teacher-library.glb`。它包含三套造型和各自的四档精度，校园首页不会下载此文件。班会继续独立加载棒球衫角色。

## 功能与资料边界

- 14 班与广场和校园共用同一个场景。保留玩家的镜头控制。班会加载 `public/assets/actors/meeting.glb`，`src/teacher/game.ts` 按距离切换四档精度。`meetingTeacher.ts` 用音频响度驱动蔡老师的口型。领唱和普通学生分别建模，校服胸章由 `src/memories/crest.ts` 绘制。仅「教室学唱歌」载入已登记的 class14-song.m4a，按响度驱动口型。切换场景时停止播放，手动选择的音频只在浏览器中处理。
- 维护者的协作规则见 [AGENTS.md](../AGENTS.md)。只有在 Checks 中看到当前提交的 campus-verify 成功时，才可以把托管 CI 记为通过。没有托管检查时，在隔离环境运行基础检查。PR 只做检查。合并到 main 且通过检查后[自动发布](DEPLOYMENT.md)到正式游戏。
