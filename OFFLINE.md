# WordFlow AI 项目备份

完整解压到较短的 Windows x64 路径，如 D:\study，路径请避开 # 字符（Vite 会解析失败），保留隐藏目录。不要直接在压缩包里运行程序。

- 运行应用请双击 release\WordFlowAI\WordFlow AI.exe。
- 重新构建前请退出应用。在项目根目录运行 .\build-offline.cmd。脚本将包内 Node.js 复制到 .npmtool\bin，调用包内 npm 运行测试、生成前端和编译桌面程序，更新 release\WordFlowAI。不需要下载 npm 依赖。请保留 release 下的 node.exe。
- 环境包括 Node.js 24.22.3、npm 11.6.2、node_modules、锁文件和 WebView2 SDK 1.0.2903.40。已安装的依赖适配 Windows x64。保留 node_modules，重新执行 npm ci 将清空现有依赖并可能需要联网。
- 目标电脑需具备 Windows 10/11 x64、.NET Framework 4.8 和 Microsoft Edge WebView2 Runtime。编译使用 Windows 自带的 .NET Framework 64 位 C# 编译器。浏览器测试还需 Edge。系统组件、语音包、外部模型、Docker 和 PostgreSQL 未随附。
- frontend、backend、desktop 分别为前端、后端、Windows 桌面源码。数据库初始化脚本位于 backend/schema.sql。示例词库在 frontend/src/model.ts。另附测试、文档与可选部署配置。
- 此包不包括个人学习记录、数据库、密钥、应用用户配置和下载缓存。首次启动自动创建本机数据。


