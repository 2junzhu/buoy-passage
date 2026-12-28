# 浮标航道　Buoy Passage

一局 75 秒的离线即时战术游戏。两艘引航艇只有四枚浮标，要把三艘商船送到望潮岛两侧的港口。提前放标可以腾出时间调度下一艘船，但岔口是否封航，要在商船读标的那一刻才算数。

![两艘引航艇在岔口附近调度，第一艘商船驶向北港，第二艘等待南线开放](docs/dispatch.png)

## 直接试玩

1. 下载仓库或固定提交的 ZIP 并完整解压，保留各目录的相对位置。直接用桌面 Edge 或 Chrome 打开 [reference/index.html](reference/index.html)。GitHub 页面只展示 HTML 源码，需从解压目录打开。无需账号、联网、npm 安装或构建。
2. 确认画面有岛屿、灯塔、两艘引航艇和 01:15 的倒计时，页脚显示 **Phaser 3.90.0**。点击「开始调度」，默认选中 A 艇。点击岔口白圈内左上方的水面，艇进圈后点「放北标」。
3. 让 B 艇驶向白圈内左下方。01 号过岔口后投南标，02 号过岔口后再投北标。不要连续覆盖尚未读取的浮标。三船离港即胜。右上角「航行手册」可随时查看规则。
4. 在待命页面切换「涨潮挑战」可练习延迟布标。不要照搬标准潮的提前布标路线。

若浏览器限制本地脚本，可在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，在这台机器的浏览器访问本地 8000 端口，进入 `reference/` 或 `starter/`。交付材料都包含在仓库内。

## 题目与评测

|用途|入口|
|---|---|
|原始开发需求、约束、输入接口和达标条件|[任务书](docs/BRIEF.md)|
|带有输入预览的起始工程|[starter/index.html](starter/index.html) 和 [待完成的规则接口](starter/sim.js)|
|初始地图、船舶状态、潮汐与时刻表|[shared/chart.js](shared/chart.js)|
|自制场景、船舶和操作输入|[绘图代码](shared/art.js) 与 [Phaser 场景](shared/sea.js)|
|可玩参考答案|[游戏入口](reference/index.html)、[规则](reference/sim.js)、[调度界面](reference/deck.js)|
|可执行程序验收|[逻辑测试](tests/verify.cjs)、[预设指令](tests/victory.json)、[可选浏览器测试](tests/browser.py)|
|Agent 无脚本试玩|[操作路线、失败复现与 100 分评分表](docs/PLAYTEST.md)|
|设计修改、AI 辅助开发与反馈|[开发记录](docs/DEVELOPMENT.md) 和 [测试摘要](tests/RESULTS.txt)|
|来源与使用范围|[来源清单](docs/SOURCES.md)、[交付许可](LICENSE.md)、[Phaser MIT 许可](vendor/PHASER-LICENSE.md)|

若用于独立答题，仅给出 `starter/`、`shared/`、`vendor/`、`docs/BRIEF.md` 及许可说明，另存参考答案和评分材料。起始页可以点选艇和目标，未实现商船调度，属有意保留的作答内容。

## 快速核验

在项目根目录，使用 Node.js 22 或更新版本，无需安装 npm 包。实测 Node.js 26.15.0。

```sh
node tests/verify.cjs
```

期望输出 13 组 PASS，退出码 0。首个错误会报告场景、逻辑帧、秒数、船号、预期和实际值。对答题者完成的起始工程运行 `node tests/verify.cjs --starter`。未作答的骨架会按设计返回非零。

浏览器自动试玩为可选测试。已安装 Python 3.13、Playwright 1.60.0 和 Edge 的机器可直接执行以下命令。若未准备该 Python 包，可在独立环境中运行 `python -m pip install playwright==1.60.0`，仅该准备步骤需要访问软件包源。浏览器测试默认使用现有 Edge，亦支持 `--channel chrome`。

```sh
python -X utf8 tests/browser.py
```

测试包含一局原速操作，通常需要约两分钟。在资源较紧张的机器上，建议关闭其他高负载应用。无需程序的人工验收见[试玩表](docs/PLAYTEST.md)。技术栈采用 Phaser 3.90.0、Canvas、JavaScript、HTML 和 CSS。素材为程序生成，游戏无音频和外部数据请求。

## Quick start

Extract the complete repository. Open `reference/index.html` in a recent desktop browser. The interface and task are in Chinese. Press Space to start or pause, 1 / 2 to select a pilot boat, click inside the marked circle to navigate, Q / E to signal north / south, and R to rescue a stranded ship. Each signal serves one vessel. For the standard tide, signal north, south, then north, waiting for each ship to use its signal before changing it. Run `node tests/verify.cjs` for the offline logic suite. The separate `starter/` page intentionally previews input without implementing the solution.
