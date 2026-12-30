# 开发与验证

## 目录与运行

`src/main.ts` 管理加载、漫游、地图和回忆的切换。离线漫游只需要同源静态资产，运行时读取 public 下的资源，发布路径以 Vite 的相对基址为准。开发服务器只监听本机。账号与宿舍音响使用独立的[校友服务](ONLINE.md)。用 `npm run dev` 启动游戏，打开 `/atelier.html?quality=game` 可单独检查原创学生模型。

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
| npm run test:dev-online | 在独立的本机环境中验证前端只连本次 API、后端版本、两名校友互见与管理员登录。需要 Chrome 和空闲的 5195 端口 |
| node tests/pages-offline.mjs | 暂停联机期间，构建后在本机模拟正式 Pages 地址，检查内测提示、单机漫游和零外部请求。可追加其他构建目录一起测试 |
| node tests/editions.mjs | 真实浏览器对接临时服务，检查首屏、错码重试、切换版本、令牌失效及单机版无 API 请求 |
| node tests/waterfowl.mjs | 构建后在状元桥检查两只水鸟的游走、连续投喂与谷粒消失，覆盖键盘和触屏模拟 |
| node tests/online.mjs | 用内存数据库、虚构账号和合成波形检查宿舍碰撞、投稿、审核、跨浏览器收听和手机模拟 |
| node tests/multiplayer.mjs | 用独立的桌面和触屏模拟窗口检查同场互见、动作、重连、人数、切换回忆与离场 |
| node tests/memory-presence.mjs | 两个独立游客会话从相册进入五段回忆，广场再加入第三名游客，检查入口避让、角色与小地图位置、转向、蹲下、复位、离场和游客校服预览 |
| node tests/interaction.mjs | 构建后验证游客校服保存、宿舍物件开关、门扇碰撞、用水、拾球和投篮。分别使用桌面和触控模拟 |
| npm run test:routes | 先启动开发服务器，在另一个终端实走双门与广场路线 |
| node tests/campus-landmarks.mjs | 在本机开发页从地图走通书香园、两组教学楼庭院、图书馆与庆龄堂，检查北区湖畔、水榭步道与座椅 |
| node tests/campus-third-dining.mjs | 在本机开发页从高三理科楼中庭西侧走到第三餐厅，检查地图落点、东西向台阶、转角门廊左侧入口、就座与视角切换，再原路返回 |
| node tools/visits.mjs scholars gym-interior library | 用游戏视角生成指定室内直达缩略图。无参数时重建全部室内直达缩略图 |
| node tests/player-view.mjs | 本机开发页测试坐姿与视角的两种切换顺序、坐下环顾、起身、水榭临湖座位及庆龄堂看台下楼，使用桌面和触屏模拟 |
| node tests/player-identity.mjs | 本机开发页测试名牌、头像裁剪与本机保存、损坏文件、重选和重置，检查横竖屏和回忆布局 |
| node tests/campus-dorm.mjs | 从地图入口走到三楼，测试折返梯、开关门、阳台洗漱区、两个隔间、返回外廊及室内直达。使用本机开发页，验证单机音响提示且不访问共享曲库 |
| npm run previews:memories | 在开发服务运行时从 WebGL 游戏画面提取五张缩略图。可加 `-- --square --dorm` 只更新广场和寝室，检查后再构建 |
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

宿舍楼体与折返梯见 `blender/scripts/dormitory.py`，第三层室内由 `src/memories/dorm.ts` 和 `dormBalcony.ts` 在靠近楼体时加载。修改楼高后需同步核对 `data/dorm.json` 与室内落点。高三门厅、上层走廊和折返梯见 `blender/scripts/senior.py`、`academy.py`。本次三栋可依次运行 `npm run generate -- dorm`、`npm run generate -- senior3`、`npm run generate -- humanities`。

第三餐厅由 `blender/scripts/third_dining.py` 建模，运行 `npm run generate -- canteen3` 可单独更新。`entrance.x` 为台阶中线，`entrance.doorX` 为转角门廊的入口中线，均为建筑局部坐标。

小球馆西侧的攀岩墙由 `data/props.json` 和 `src/world/climbingWall.ts` 定位及生成。理科楼的中庭长联和高考屏见 `src/world/seniorHall.ts`，`tests/exam-display.test.mjs` 验证北京日期切换、跨年和闰年。构建后用 `npm run test:browser` 检查中庭全景和电子屏近景。

玩家碰撞仍按踏步和坡面计算，`src/player/camera.ts` 仅对镜头跟随的地面高度做平滑处理。`tests/player-camera.test.mjs` 覆盖 30、60、120 Hz 下的台阶、起跳、传送及低门楣。

## 教师建模工作室

开发与生产共用 `teacher.html` 和 `src/teacher/`。打开 `/teacher.html` 可查看原版，`/teacher.html?quality=auto` 可直接比较游戏模型。首次请求游戏版才会读取 `assets/actors/teacher-library.glb`。它包含三套造型和各自的四档精度，校园首页不会下载此文件。班会继续独立加载棒球衫角色。

## 功能与资料边界

- 14 班与广场和校园共用同一个场景。保留玩家的镜头控制。班会加载 `public/assets/actors/meeting.glb`，`src/teacher/game.ts` 按距离切换四档精度。`meetingTeacher.ts` 用音频响度驱动蔡老师的口型。领唱和普通学生分别建模，校服胸章由 `src/memories/crest.ts` 绘制。仅「教室学唱歌」载入已登记的 class14-song.m4a，按响度驱动口型。切换场景时停止播放，手动选择的音频只在浏览器中处理。
- 维护者的协作规则见 [AGENTS.md](../AGENTS.md)。只有在 Checks 中看到当前提交的 campus-verify 成功时，才可以把托管 CI 记为通过。没有托管检查时，在隔离环境运行基础检查。PR 只做检查。合并到 main 且通过检查后[自动发布](DEPLOYMENT.md)到正式游戏。
