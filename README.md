# WordFlow AI · Windows 桌面版

[下载最新 Windows 便携版](https://github.com/1154303603-sketch/WordFlow-AI/releases/latest) · [词库说明](docs/词库说明.md) · [测试报告](docs/TESTS.md)

![WordFlow AI 首页](docs/desktop-curriculum.png)

GitHub 源码不含预编译程序或 node_modules。直接使用请从 Releases 下载 Windows x64 ZIP。开发环境搭建见下方「源码与构建」。更新 main 分支的 VERSION 将触发 Windows 构建、测试和发布，请同步更新 RELEASE.md。

## 启动

在 Windows 10/11 x64 中打开 release/WordFlowAI/WordFlow AI.exe。若收到 ZIP，先完整解压，保留同目录的 node.exe、DLL、ui、backend 和其他文件。只给 WordFlow AI.exe 创建快捷方式即可。无需安装 Node.js、打开浏览器或启动网络服务器。

需要 .NET Framework 4.8 和 Microsoft Edge WebView2 Evergreen Runtime x64。若系统缺失 WebView2，请通过微软官方安装程序补齐，离线教室可提前准备独立安装包。此版本未做代码签名。使用可信来源的软件包，按学校 IT 政策安装。

## 开始一节课

1. 新安装默认课标必修第 01 组。首页可切换「高中课标词汇」和「高考词汇」，点「下一组」换词。进入「早读」按教材、年级、册别、单元选择范围。修改从第几词开始、最多词数、顺序、模式、每词轮数和停顿秒数。自定义模式按空格组合“英文 中文 英文 搭配 例句”。可保存多份命名计划。
2. 希沃白板切换到 Windows 桌面，先确认音量和系统中英语音包。点击开始进入全屏，左上角打开词表与设置，底部触控按钮翻词。空格暂停或从当前词开头继续，方向键翻词，R 重播，F 切换全屏。长句可用 Ctrl 和减号缩小。
3. 英美口音优先读取词条音频，再用可选 TTS 和系统语音。同一语言只有一个语音时可能回退到该口音。课前先断网试听中文、英文和例句。精确英美口音请导入已授权录音。系统未提供所需语音时仍显示文字。
4. 练习沿用当前计划范围。口述抽查和遮挡揭晓后自评，听写忽略首尾空格和大小写，错词本保留历史错词。报告以设备本地时间统计，朗读时长包括播放中的停顿。完成学习当天进入复习，正确提升一级，错误回到当天。跟读录音最多 30 秒，默认不上传，需额外配置声学服务才有评分。
5. 语法包含 15 个主题的入门规则和练习。自由句子分析需配置模型。AI 结果供教师核验，可保存为单词笔记。

## 词库和备份

从词库导出 CSV、Excel .xlsx 或 JSON 作模板。英文 word、中文 cn 必填，book、grade、volume、unit 缺列时沿用当前计划。教材可填人教版、外研版、北师大版、译林版等自定义名称。一个单元内同拼写不能重复。高频分类 category 必填 source 和 scope，记录来源、试卷范围、年份及统计规则。没有预置真实高考频次或整套教材。文件不超过 10 MB，建议按单元导入，遇错整批拒绝。词条字段见 frontend/src/model.ts。

设置中打开音频目录，放入英文、数字、下划线和短横线命名的 mp3、wav 或 ogg。在 audioUK 或 audioUS 填 /audio/example.mp3。使用第三方语音时可预缓存。修改外部语音服务后应检查现有音频缓存。

桌面数据位于 %LOCALAPPDATA%\WordFlow AI，Profile 保存当前词库、计划和事件，private 保存 SQLite 镜像、音频缓存和模型密钥材料，audio 保存自备录音。关闭程序后备份整个目录，勿公开或共享密钥文件。同步备份会随操作更新，无法撤销误删。多班使用请隔离 Windows 账号。当前前端使用 localStorage，受容量限制，超大词库请分批测试并保留原文件。桌面与浏览器各自维护数据，通过导入导出交换词库。

## 模型与语音服务

在设置选择服务或命名配置，填写提供商的 OpenAI 兼容 Base URL（含版本前缀，程序追加 /chat/completions）、Model Name 和 API Key。保存并测试会发出一次生成请求，可能计费。默认模型可切换。Ollama 示例地址 http://127.0.0.1:11434/v1，填写已安装的模型名。云模型用 HTTPS，勿将学生个人信息写入提示词。密钥以 AES-GCM 加密，主密钥独立存放于同一用户数据目录，不能防御具有该目录读权限的人。程序不记录密钥。提供商必须支持系统消息和 JSON 文本输出。模型输出未通过结构检查时拒绝展示。

可在启动进程的环境中设置 TTS_URL 或 SCORE_URL，指向自有适配服务。TTS 接收 POST JSON {text,lang}，返回 audio/*。评分服务仅在用户点击同意后接收 POST JSON {text,audio}，audio 是带 MIME 的 Data URL。返回 {accuracy,completeness,stress,fluency,feedback}，前四项为 0 至 100 数值，最后为中文反馈。外部服务应使用可信 HTTPS，未配置不会生成分数。

## 源码与构建

前端 React、TypeScript、Vite，后端 Node.js 24，数据库通过 backend/schema.sql 自动初始化。桌面宿主为 C# WinForms + WebView2，以标准输入输出连接内置服务，不监听端口。

开发机安装 Node.js 24 和 npm 后在项目根目录运行 npm ci --legacy-peer-deps，然后 npm run build 和 npm test。桌面再用 PowerShell 运行 ./desktop/windows.ps1。脚本使用系统 .NET Framework 64 位 csc.exe。当前工作区已有 SDK。全新环境先将 NuGet Microsoft.Web.WebView2 1.0.2903.40 的 nupkg 解压到 .npmtool，保留 lib/net462、runtimes/win-x64/native、LICENSE.txt 和 NOTICE.txt，并把对应 Node 版本的 LICENSE 放到 .npmtool/node-license.txt。脚本将当前 node.exe 一起打包。测试用 --wordflow-smoke 参数启动临时用户目录。

## 可选的 Ubuntu 和局域网部署

独立 Windows 桌面应用无需此步骤。浏览器模式在 Ubuntu 上使用 Node 24，执行 npm ci --legacy-peer-deps、npm run build、npm start。本机访问 http://127.0.0.1:4173。或安装 Docker Engine 和 Compose 插件，在项目根目录 .env 中设置不可猜测的 ADMIN_TOKEN，然后运行 docker compose up -d --build。用 docker compose logs 查看启动状态，docker compose down 停止，保留 private 卷。data/audio 目录挂载只读。

SQLite 为默认数据库，PostgreSQL 可用 DATABASE_URL=postgresql://用户:密码@服务器:5432/库名 指向预先建立的数据库，账号需有建表权限。更换数据库不会自动迁移。备份数据库及 private/master。事件 ID 去重，设备标识区分客户端，词库按设备以 JSON 快照保存。浏览器首次打开并等待缓存完毕，离线重开可学习，恢复网络自动提交本地记录。局域网需要 HTTPS 反向代理保留原 Host，限制访问来源并配置认证和请求限额，麦克风与离线缓存需要安全上下文。没有内置学校账号、权限或计费隔离，不应直接暴露公网。桌面版独立运行，不自动向局域网发送本地学习记录。

测试范围见 docs/TESTS.md。详细数据来源及清洗规则见 docs/词库说明.md。



## 1.1 使用教材单元

在首页点「教材单元」，选择教材、册别、单元，再开始早读。内置人教版 2019 主题练习，其他教材可在词库导入。首页词汇和词库列表在单词下方展示短语。早读界面显示例句，播放设置决定是否朗读例句。
