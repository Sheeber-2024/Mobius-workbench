# Mobius 工作台

用于体验 Mobius-1 Flash 决策接口的中文工作台，支持多种题型、组合请求、附件及局域网访问。

## 启动

需要 Python 3。macOS 用户可双击 `启动工作台.command`；也可在项目目录运行：

```sh
python3 server.py --lan --open
```

浏览器打开 http://127.0.0.1:18753/。`--lan` 会在检测到的私有网络接口上启用同子网免密码访问；启动窗口会显示地址。局域网访客共用服务器密钥和额度，请仅在可信网络启用。

## 配置密钥

从 [官方页面](https://app.vllm-sr.ai/keys) 获取密钥，在网页中临时输入，或通过环境变量 `VLLM_SR_API_KEY` 配置。也可以将密钥单独保存到 `~/.config/mobius-1-flash/api_key`，并设置为仅当前用户可读（`chmod 600`）。不要将密钥提交到仓库。

官方服务条款及数据处理方式请以[官方说明](https://app.vllm-sr.ai/docs/data)为准，不要提交敏感信息。局域网访问使用 HTTP，网络上的其他设备可能监听传输内容。

## 示例素材

`elephants.jpg`、`elk.mp4`、`lost-cat.pdf` 来自 [Mobius 官方文档示例](https://app.vllm-sr.ai/docs/media)；其他 `mobius_` 图片和视频为合成示例。测试脚本需要 Python Playwright 和 Chromium；部分测试会调用官方 API 并消耗额度。
