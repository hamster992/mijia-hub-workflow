# 米家中枢极客版维护 Skill

这个仓库提供可复用的中文 SOP 和 AI 协作 Skill，适用于受控的极客版自动化修改。重点不是公开设备接口实现，而是将真实维护经验整理为一套可审查、可验证、可回退的工作流。

- [SKILL.md](SKILL.md)：主要入口和授权边界。
- [references/SOP.md](references/SOP.md)：从只读回收到正式发布与回滚的完整步骤。
- [references/examples.md](references/examples.md)：完全合成的验收和差分示例。

把本目录作为同名 Skill 使用，或从 SOP 直接开始人工操作。先确认环境具备官方极客版入口及合理授权。本仓库不提供登录自动化、私有通信脚本、网关地址、真实备份、设备清单或可直接执行生产变更的程序。

**WebSocket 是程序化维护的核心通信通道。** 建立原厂安全会话后，复用同一连接读取画布、保活、校验及获准发布。持续维护可使用本地常驻会话管理器，避免每次读图都重新登录；断线后按正常登录流程恢复。不同固件、客户端、节点能力应在实际环境重新验证。

所有示例均为虚构的业务名称与数值，不对应任何真实家庭。使用者需要在本地维护自己的正式基线、备份与发布记录，不要把这些文件加入本仓库。


## 使用步骤

1. 将仓库克隆或下载到自己电脑的普通工作目录。如需 Git，只从官方渠道安装，用 `git --version` 检查；本仓库未打包任何运行环境。
2. 人类用户：先阅读 [references/protocol.md](references/protocol.md)，在自己的米家官方入口完成正常登录；然后执行 [references/SOP.md](references/SOP.md)。人工操作可通过官方界面；Agent 程序化维护需要使用当前版本的原厂 WebSocket 客户端。按协议章节建立本地会话管理器，完成安全登录、初次只读试读及定时保活；本仓库提供流程、接口契约和离线模拟，不分发厂商模块或即装即连的生产客户端。
3. Agent/Codex：把完整的 `mijia-hub-workflow` 目录复制到所用客户端支持的 Skill 目录中，或直接指定该目录的 `SKILL.md`；调用 `$mijia-hub-workflow`（在支持该语法的客户端中），说明本次目标。不得将安装 Skill 视为发布授权。Agent 根据入口加载协议、SOP 和示例。
4. 离线自检：准备 Node.js，运行 `node examples/session-mock.cjs`，仅模拟会话、授权和重复提交阻断，不接入设备。正式操作前再检查自己的官方页面、只读回读和备份。

协议详见 [references/protocol.md](references/protocol.md)。


## 开发规范和评估

结构与渐进披露参考 [OpenAI Skills](https://github.com/openai/skills/) 和 [Codex Skill Creator](https://github.com/openai/codex/blob/main/codex-rs/skills/src/assets/samples/skill-creator/SKILL.md)，对照 [Agent Skills 规范](https://agentskills.io/specification)。评估方法借鉴 [Anthropic Skills](https://github.com/anthropics/skills) 的合成场景、触发精度和有无 Skill 对照，不复制第三方代码。运行 `node evals/check.cjs`；评估设计与范围见 [evals/README.md](evals/README.md)。离线 mock 已验证；独立 Agent 对照尚未执行。


每次新增或修改自动化必须进行 [业务用例测试](references/business-testing.md)，运行 `node evals/business-logic.cjs` 可学习两个完全虚构的表驱动用例；独立于会话策略测试。测试不授权实际设备控制。

完整备份理解与离线编辑详见 [画布结构与编辑实践](references/canvas-editing.md)。运行 `node evals/canvas-edit.cjs` 可复现合成画布编辑与结构差分；完整备份用于理解与回退，在线仅替换获准目标图。


## 可复制执行的离线输入示例

在仓库根目录运行：

```sh
node evals/canvas-edit.cjs --input evals/canvas-fixture.json
node evals/report-gate.cjs --input evals/report-fixture.json
node evals/business-logic.cjs
node evals/check.cjs
node examples/session-mock.cjs
```

前两项可替换成符合相同结构的合成 JSON 文件。画布差分输出新增、删除、修改卡片及每个修改字段的前后值、边明细；报告门校验稳定图身份、两侧计数及聚合、明细、授权、回执和非目标/共享依赖不变。解析或验证失败返回非零退出码；报告未知或缺项为 await_review，禁止重放。它们仅是离线算法和报告结构验证，不识别真实授权，不执行原厂校验或提交，不把提供的摘要/回读字段当成真实性证明。不要将真实家庭备份放进公开仓库。

独立定性审查已进行，并据反馈补充参数化输入和对抗回归；没有进行盲测形式的有无 Skill 模型对照，也没有验证其他固件实机效果。所有测试均为离线模拟。

## 许可证

本项目采用 [MIT 许可证](LICENSE)。欢迎使用、修改和分享，须保留版权及许可证声明。该许可证不代表米家官方背书，也不授权访问他人的设备或数据。
