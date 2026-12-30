# 纪中之夏 · 素材与许可

本页单独说明游戏资产的使用范围。代码许可不自动覆盖模型、美术、音频、场景数据、商标或第三方内容。项目自制资产供本项目的运行、测试和协作开发使用。若要单独提取、转售或用于其他项目，请先获得相应权利人的许可。下列第三方作品保留各自的许可。

## 项目美术与角色声音

- **场景与角色**　Anime Campus 项目使用 Blender、Three.js 和程序绘图制作校园模型、场景道具、人物、动作、UI 和纸飞机图案。班会沿用正式游戏的蔡老师角色与棒球衫造型，领唱保留独立动漫造型。游戏内缩略图取自三维场景。校名用于说明创作原型，作品与校方无隶属关系。
- **校园补充建模**　西区教学楼、书香园、图书馆阅览区、庆龄堂内景、北区宿舍湖岸、题石及水榭由项目用 Blender 和 Three.js 程序建模。参照图文仅供核对建筑特征，未作为贴图、缩略图或数据文件分发。游客肖像实时渲染自项目学生模型，地图与室内直达预览来自游戏数据和画面。[建模依据与估算范围](docs/CAMPUS_ANALYSIS.md)
- **攀岩墙与理科楼中庭**　[攀岩墙](src/world/climbingWall.ts)的岩板、抓点、墙绘与防护垫由项目用 Three.js 和 Canvas 绘制。[理科楼长联](src/world/seniorHall.ts)沿用原有联文，[电子屏](src/world/examDisplay.ts)按游戏日历绘制。资料年份与来源见[校园考据](docs/CAMPUS_ANALYSIS.md)，未将照片、人物或原始图案作为游戏贴图。
- **第三餐厅与玩家头像**　[第三餐厅](blender/scripts/third_dining.py)由项目用 Blender 和 Three.js 建模，入口参考校方示意图及[资料索引](references/sources.json)中的 `dining-third`，原图未随游戏提供。楼层开放范围与估算见[校园考据](docs/CAMPUS_ANALYSIS.md)。问号头像为项目绘制的 SVG，用户选取的头像仅在浏览器处理和保存，不作为游戏素材分发。
- **版本入口与状元桥水鸟**　入口的指南针和双人图标为项目绘制的 SVG。根据状元桥景物特征制作的[黑白水鸟](src/world/waterfowlModel.ts)使用自制网格、羽色和骨骼动画，投喂谷粒与玩家步态由程序计算。未加入参考照片。
- **角色模型与校服**　[班会模型](public/assets/actors/meeting.glb)使用项目自制网格及绘制贴图，含四档精度。模型中不含真人照片或原始视频。校服[胸章](src/memories/crest.ts)由程序参考[学校公开图案](https://zsjz.zsedu.cn/uploads/1/image/public/202402/20240201163405_walsgn45sx.jpg)简化重绘，未附原图。相关标志、姓名和肖像权利属于各自权利人。本项目许可不授予这些独立权利，也不代表校方或个人背书。涉及使用范围或下架请见 [SECURITY.md](SECURITY.md)。
- **环境与提示声**　项目通过 OpenAI 图像生成工具制作天空，经缩放和 WebP 编码后存为 `public/assets/environments/summer.webp`。开场的两音提示由 Web Audio 振荡器生成。
- **班会台词**　项目发起人提供文本并授权使用 OpenAI Sound 原创虚构音色制作普通话配音。两段成品经剪辑、高通、淡入淡出、响度调整及限幅，编码为 32 kHz 单声道 MP3。它们只供本项目运行和协作，未提供独立音色或真人录音。生成服务见 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/)。可通过下表中的文件链接取得项目版本。

| 项目文件 | 台词 | 字节数 |
| --- | --- | ---: |
| [encourage.mp3](public/assets/audio/encourage.mp3) | 阳光自信，全力以赴 | 32,264 |
| [choices.mp3](public/assets/audio/choices.mp3) | 每一科都有容易和难的题，你们要学会放弃 | 62,756 |

## 教师工作室与班级合唱

- **教师建模工作室**　[入口](teacher.html)、[角色源码](src/teacher/)、[生成工具](tools/teacher-game.mjs)和[共享模型库](public/assets/actors/teacher-library.glb)由本项目制作。项目发起人明确允许在本项目公开仓库及正式站点提供工作室。模型使用程序曲面和绘制贴图，不含合照或录像。三套造型共用的四档 GLB 为 2,946,336 字节。开源依赖和独立权利按本页对应说明处理。
- **14 班合唱原声**　项目发起人提供并明确授权本项目上传和播放[指定音频](public/assets/audio/class14-song.m4a)。从活动视频中无转码提取 AAC 音轨，时长约 31.28 秒，195,172 字节。未附原视频、合照或其他班级录音。该授权仅说明本项目的使用范围，不代替歌曲、演唱者或其他权利人的授权，也不授予第三方另行使用、分发或商业利用的权利。权利问题和撤下请求见 [SECURITY.md](SECURITY.md)。
- 合唱文件 SHA-256 为 `a456a58544fb74108d7e983cb5a61abc3753900ee82950145e4c3def306d5e8d`。校验器和发布流程均按指定路径及摘要核对，其他 M4A 文件不予发布。

## 宿舍听歌

- [宿舍和音响](src/memories/dorm.ts)由本项目用 Three.js 程序建模。[缩略图](public/assets/views/class14-dorm.webp)来自游戏画面，按项目非商业协作许可使用。校方[宿舍文化海报](https://mp.weixin.qq.com/s/nkELUcLuQHI150SsauagZA)和[入学指南](https://mp.weixin.qq.com/s/j92nlXAP0k3rfjNJ2lEfmw)仅供考据，不随游戏提供。
- 两类曲库初始为空。宿舍投稿另存于服务端，静态包、仓库和学唱歌选取流程不含投稿。投稿人须确认有权公开作品并同意公开署名，管理员核实作品、录音当事人授权和署名后方可通过。审核不产生版权许可。撤下请求见 [SECURITY.md](SECURITY.md)。

## 第三方素材

下列音效和人物底模于 2026 年 12 月 26 日按作品页面逐项核对为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。允许修改与再分发，无强制署名。该许可限于列出的原作品。

| 作品与作者 | 原始来源与下载 | 项目内的处理 |
| --- | --- | --- |
| Forest Ambience · TinyWorlds | [OpenGameArt](https://opengameart.org/content/forest-ambience) · [MP3](https://opengameart.org/sites/default/files/Forest_Ambience.mp3) | [campus.mp3](public/assets/audio/campus.mp3)，增益 25 dB，32 kHz 立体声 |
| RPG Audio · Kenney Vleugels | [Kenney 下载页](https://kenney.nl/assets/rpg-audio)，压缩包内附 License.txt | Audio/footstep00.ogg 和 footstep01.ogg 分别转为 [step0.mp3](public/assets/audio/step0.mp3) 和 [step1.mp3](public/assets/audio/step1.mp3)，增益 −2 dB，32 kHz 单声道 |
| Anime male body · adrix89 | [OpenGameArt](https://opengameart.org/content/anime-male-body) · [原模型](https://opengameart.org/sites/default/files/animemal1.blend) | 提取头、手、腿部网格，用于早期造型与三种手势 |
| Anime female body (v2) · adrix89 | [OpenGameArt](https://opengameart.org/content/anime-female-body) · [原模型](https://opengameart.org/sites/default/files/animefem_2.blend) | 提取头和腿部截面，调整面部轮廓与服装适配 |

底模版本与 SHA-256 见 [blender/students/sources.json](blender/students/sources.json)。当前普通学生使用项目自制的头部和服装曲面，手势继续使用改编后的网格。

- **字体**　[Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 由 The Ma Shan Zheng Project Authors 制作。项目使用 Google Fonts 提供的标题字形子集 [title.ttf](public/assets/fonts/title.ttf)。再分发时保留 [SIL OFL 1.1 和版权声明](public/assets/fonts/OFL.txt)。
- **运行库**　[Three.js](https://github.com/mrdoob/three.js) 与 [meshoptimizer](https://github.com/zeux/meshoptimizer) 使用 MIT 许可。分发游戏时请保留 [第三方版权与许可全文](public/THIRD_PARTY.txt)。

## 新增素材

请逐项记录作者、出处、下载方式、许可依据、修改、署名要求及使用范围。[校园资料索引](references/README.md) 仅供建模考据。请勿把未授权照片、视频、录音、个人信息或识别性标志加入仓库、发布包或公开讨论。
