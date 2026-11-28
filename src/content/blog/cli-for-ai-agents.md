---
title: "在 10 分钟内构建一个面向 AI 智能体与人类的 CLI"
description: "今年构建的每一个 CLI，都必然会在某个时刻被智能体调用。而其中大多数都还没有为此做好准备。"
pubDate: "Mar 31 2026"
heroImage: "/images/cli-for-ai-agents/cover.webp"
category: "AI Agents"
---

<img src="/images/cli-for-ai-agents/google-cloud-tech.webp" alt="Google Cloud Tech" width="40" height="40"> <strong>Google Cloud Tech</strong> [@GoogleCloudTech](https://x.com/GoogleCloudTech)\
2026 年 3 月 31 日 · [查看原文](https://x.com/GoogleCloudTech/status/2038778093104779537)

今年构建的每一个 CLI，都必然会在某个时刻被智能体调用。而其中大多数都还没有为此做好准备。

交互式提示、彩色输出以及终端 UI——这些已成为 CLI 设计默认前提的东西，一旦自动化智能体试图解析其输出结果，就会全部失效。但如果把这些特性去掉，CLI 对人类用户的体验又会变差。

要解决这个问题，你不需要在两类使用者之间二选一。你完全可以同时为两者设计你的 CLI。

作者：[@ghchinoy](https://x.com/ghchinoy)、[@Saboo_Shubham_](https://x.com/Saboo_Shubham_) 和 Zack Akil

## 为人类与 AI 智能体而设计

<p>核心理念很简单：<strong>把数据与呈现方式解耦</strong>。当智能体或脚本调用你的 CLI 时，它需要原始的、结构化的数据（比如 JSON）；当人类调用它时，他们需要这些数据被渲染成可读的、可交互的形式（比如 TUI）。只要把 CLI 的内部逻辑视为一个"输出数据的引擎"，而把终端 UI 仅仅当作其中一种可能的"客户端"，你就能同时服务好两者。</p>

![数据与呈现解耦示意图](/images/cli-for-ai-agents/data-and-presentation.webp)

同一个 `watch` 命令，应该既能给人类一个实时刷新的 TUI，也能给智能体一串 NDJSON 格式的事件流：

```bash
# 人类获得交互式 TUI
a2acli watch --task abc123

# 智能体获得结构化 NDJSON
a2acli watch --task abc123 --no-tui
```

你不需要维护两套独立的代码库就能实现这种无缝的双重受众体验。相反，采用下面这些经过深思熟虑的设计模式，就能让你的 CLI 对机器而言可预测，对人类而言依然好用：

## 1. 结构化的可发现性

CLI 的入口应当清晰地展现它的能力边界。智能体和人类都是从 `--help` 开始的。

<strong>按功能对命令分组，而不是按字母顺序。</strong>像 `Task Management`（任务管理）、`Information`（信息）、`Configuration`（配置）这样的分类，可以避免根级帮助输出变成一整片文字墙。

<strong>明确标注入口点。</strong>在帮助描述中加入诸如 `(start here)`（从这里开始）或 `(typical first step)`（典型的第一步）之类的提示。智能体会据此判断应该先调用哪个命令。

为每个命令填写三个字段：

- <strong>Short（快速浏览）</strong>：一行摘要，5–10 个词，以动作动词开头。
- <strong>Long（深入理解）</strong>：该命令做什么、为什么要用它、与相似命令有何区别。
- <strong>Example（即刻可用）</strong>：3–5 个可直接复制粘贴的具体示例。

示例比描述更重要。开发者会在阅读之前就先复制粘贴。智能体则会解析示例来推断参数（flag）的写法模式。

```text
Task Management:
  send        Send a message to start or continue a task (start here)
  watch       Subscribe to live updates for a running task
  get         Retrieve the current state of a task

Discovery:
  describe    Inspect an agent's identity, skills, and capabilities
```

### 外置的智能体指令

可发现性不止于 `--help`。不要假定 LLM 天生就知道如何使用你的工具——要显式地教它。

在你的代码仓库根目录放一个 `AGENTS.md` 文件，定义面向 AI 开发者的协作规则、默认工作流与架构标准。对于复杂命令，另外提供一个 `skills/` 目录，其中包含专门的提示词文件，供外部智能体直接摄取。

## 2. 智能体优先的互操作性

要想被智能体使用，CLI 必须是可解析的、可预测的。

![智能体优先互操作示意图](/images/cli-for-ai-agents/agent-first-interoperability.webp)

### 一切皆支持 `--json`

每个会产生数据的命令，都应该支持 `--json` 或 `--no-tui` 参数。其输出应当是合法的 JSON 或 NDJSON。

如果智能体无法解析你的输出，那么在智能体世界里，你的 CLI 就等于不存在。

### 自动识别你的受众

支持 `NO_COLOR` 与 `[APP]_NO_TUI` 环境变量。当这些变量被设置、或标准输出被管道重定向时，完全跳过所有交互元素：没有提示、没有加载动画、没有颜色代码。

### 非交互式回退方案

使用 TUI 的命令（例如 [Bubble Tea](https://github.com/charmbracelet/bubbletea)）应该有一个纯文本模式，向标准输出打印普通文本或 JSON。TUI 是给人类的接口，JSON 输出是给智能体的接口。同一个命令，两种渲染方式。

### 保护上下文窗口

智能体有严格的 token 上限。在默认输出中主动截断超大文本块、对敏感凭据做掩码处理，这样既不会撑爆智能体的上下文窗口，也不会把 API 密钥泄漏到对话日志里。如果智能体确实需要原始、未过滤的完整数据，则要求显式传入 `--full` 或 `--verbose` 这类开关。

### 预先处理并排序数据

智能体不应该为了找出关键信息而编写复杂的数据处理逻辑。自动对你的 CLI 输出进行预排序，让最关键、最可执行的条目（例如严重漏洞、权限过大的密钥、待处理任务）始终出现在返回结果的最顶部。

### 委托式的状态管理

不要把智能体困在 CLI 进程内部的交互式状态循环里。通过使用引用标识符（如 `--task <ID>`）让 CLI 保持完全无状态。把长时运行的 token 上下文与对话历史交给后端服务维护，CLI 只充当一个快速的传输通道。

## 3. 配置与上下文

CLI 应当能自行理解自己所处的环境，而不是在每次调用时都要求传入一大堆参数。

![配置与上下文示意图](/images/cli-for-ai-agents/configuration-and-context.webp)

### 遵循 XDG 规范

配置文件放在 `~/.config/app/config.yaml`。不要在用户主目录里放 dotfile，也不要使用私有格式的隐藏目录。

### 命名环境

通过一个简单的 `--env` 参数支持多套配置（local、staging、prod）：

```yaml
# ~/.config/a2acli/config.yaml
default_env: "local"

envs:
  local:
    service_url: "http://127.0.0.1:9001"
staging:
    service_url: "https://staging-agent.internal.corp"
    token: "my-staging-auth-token"
  prod:
    service_url: "https://agent.example.com"
    token: "my-secure-prod-token"
```

这一点对智能体尤其重要。编排器（orchestrator）只需设置 `--env prod`，无需知道具体的 URL 或 token。

```bash
# 用一个参数即可切换上下文
a2acli send "Generate report" --env staging
```

## 4. 错误引导

不要只是报告错误，还要给出解决路径。

### 上下文相关的提示

当命令因缺少前置条件而失败时，输出一行 `Hint:`（提示）：

```text
Error: database not initialized
Hint: run 'a2acli init' to create the local database
```

智能体会解析这些提示来自我纠正；人类也会很高兴不必去翻文档。

### 快速失败

在执行耗时逻辑之前，先校验配置与连通性。不要让智能体为一个 API 调用等待 30 秒，最后才发现 auth token 缺失。

### 确定性的退出码

- `0`：成功
- `1`：一般错误
- `2`：用法错误 / 参数非法
- `3`：连接 / 认证失败

<p>如果你的 CLI 仅仅因为"命令本身跑起来了"就在操作失败时返回 0，你会搞坏所有调用它的自动化流程。</p>

## 5. 参数与实参的一致性

CLI 的语法应当天生可预测。如果用户（或智能体）学会了如何使用一个命令，那种直觉应该能无缝迁移到应用的其余部分。

- <strong>统一短参数写法：</strong>如果 `-o` 在某个命令里表示 `--out-dir`，那它在其他命令中就绝不能表示 `--output`。不一致会破坏智能体的推理，也会让人类开发者抓狂。
- <strong>位置参数 vs. 可选参数：</strong>核心的、必需的实体使用位置参数（例如 `a2acli get <task-id>`），而 `--flag` 严格只用于可选的修饰项。
- <strong>安全的默认值：</strong>默认行为永远应当是最安全、最常见的那条路径。破坏性操作必须要求显式传入参数。

![参数一致性示意图](/images/cli-for-ai-agents/flag-consistency.webp)

## 6. 终端的视觉设计

颜色应当服务于功能目的，而非美学目的。

### 语义化的颜色标记

使用基于含义的语义标记，而不是原始的颜色名称。这样能保持配色一致，也便于同时支持浅色与深色终端。

- <strong>Accent（地标）</strong>：标题、分组名、区块标签
- <strong>Command（扫读目标）</strong>：命令名、参数名
- <strong>Pass（成功）</strong>：已完成的任务、成功状态
- <strong>Warn（瞬时）</strong>：进行中的任务、警告、待处理状态
- <strong>Fail（错误）</strong>：失败的任务、错误、被拒绝的状态
- <strong>Muted（弱化）</strong>：元数据、类型、默认值、预览内容
- <strong>ID（标识符）</strong>：唯一 ID（任务 ID、技能 ID）

### 经验法则

<ul>
    <li>把颜色留给状态。绿色表示成功，黄色表示警告，红色表示错误，灰色弱化表示元数据。</li>
    <li>不要给描述或帮助文本上色。过度着色会导致"彩虹输出"，最终什么重点都突不出来。</li>
    <li>用留白而非颜色来表达层级。位置和对齐比颜色更能传达结构。</li>
    <li>同时支持浅色与深色终端。使用能自适应的颜色，无论用户主题如何都保持足够对比度。</li>
  </ul>

## 7. 版本管理与生命周期

CLI 工具并不是一个静态产物。它运行在动态的序列之中：版本会发生漂移、操作会被突然中断、安全流程也需要审计轨迹。智能地处理这些生命周期事件，可以避免自动化系统中出现悄无声息的失败。

<ul>
    <li>CLI 应当知道自己的版本（<code>--version</code>），并可选地在上次运行之后向用户提示重要的更新。</li>
    <li>优雅地处理 <code>SIGINT</code>（Ctrl+C）。当某人（或某个智能体）终止一个正在运行的操作时，不应造成数据损坏。</li>
    <li>在写操作中记录"操作者（Actor）"（取自 <code>git config user.name</code> 或 <code>$USER</code>），以便审计追溯。</li>
  </ul>

## 面向人类的 CLI 速查表

![面向人类的 CLI 速查表](/images/cli-for-ai-agents/cli-cheat-sheet.webp)

## 面向智能体的 CLI 速查表

虽然人类可以使用上面那张可视化的速查表，但智能体需要属于它自己的一套结构化规则。我们可以使用 [Agent Skills 格式](https://agentskills.io/)来定义这些交互。

不妨看看 [CLI Agent Skill](https://github.com/GoogleCloudPlatform/vertex-ai-creative-studio/tree/main/experiments/mcp-genmedia/skills/agent-aware-cli)，这是一个完整的示例，展示如何显式地教会编码智能体主动且确定性地驾驭双重受众的 CLI。

## 端到端可运行示例：YouTube CLI

<p>以 <a href="https://github.com/ghchinoy/yt-cli">YouTube CLI</a> 为典型例子。你现在可以与智能体协作，共同管理和审查你的 YouTube 频道。借助一个"智能体感知（agent-aware）"的 CLI 技能，你和你的智能体可以按需构建出所需的 YouTube API 工具集：获取频道统计数据、切换视频可见性，或上传新内容。</p>

在过去，这件事需要你四处寻找某个特定的 MCP 服务器，或者手工翻阅冗长晦涩的 YouTube API 文档。

下面是它工作原理的完整视频演示：

<figure>
  <a href="https://video.twimg.com/amplify_video/2038776362211942400/vid/avc1/1252x1080/PD4LoUBOEeRHSWba.mp4?tag=21" target="_blank" rel="noopener">
    <img src="/images/cli-for-ai-agents/youtube-cli-demo.webp" alt="YouTube CLI 演示视频封面">
  </a>
  <figcaption>视频演示：YouTube CLI 与智能体协作（约 8 分钟，点击播放）</figcaption>
</figure>

<p>但要想让 AI 智能体可靠地执行这样一套工作流，底层的 CLI 必须为此而设计。如果 <code>yt-cli</code> 用一个交互式的"确定要上传吗？(Y/n)"提示挡住智能体，或者返回无法解析的彩色终端文本，整条自动化链路就会失败。</p>

## 参考资料

- 灵感来源：[https://github.com/steveyegge/beads/blob/main/docs/UI_PHILOSOPHY.md](https://github.com/steveyegge/beads/blob/main/docs/UI_PHILOSOPHY.md)
- 致敬这个出色的社区：[https://clig.dev/](https://clig.dev/)

---

2026 年最好的 CLI，并不是那些拥有最漂亮终端界面的 CLI，而是那些无论是人类亲手输入命令、还是智能体以编程方式调用，都能同样出色工作的 CLI。

译自 Google Cloud Tech（@GoogleCloudTech）发布于 X 的长文《Build a CLI for AI agents & humans in less than 10 mins》。文中图片为原文配图。
