# 原厂 WebSocket 会话与操作入口

本文记录曾实测过的原厂页面模块能力及会话管理模式。它不是稳定开放 API；固件升级、打包版本和属性签名可能变化。旧常驻程序在原部署中已退役，不随仓库提供，也无需启动。通用流程应使用自己的设备、官方页面、自己授权的本地执行环境。

## 从零开始

1. 安装 Git；如使用程序化入口，准备支持 WebSocket 的现代 Node.js（先用版本命令确认运行环境，在离线模式验证）。不需要部署后台服务，也无需任何数据库。仅操作自己有管理权的中枢。
2. 在米家官方入口进入极客版，确认当前主中枢，使用页面提供的正常访问方式。在官方登录页由所有者手动输入本次一次性访问码；不要让智能体猜测、截取、保存或通过其他网站发送验证码。连接失效时由所有者重新正常授权。
3. 优先利用已登录的官方页面执行工作；程序化模式仅在用户明确允许且能验证本地官方模块时使用。通过浏览器开发者工具的 Network/Sources 查看该官方页面自身加载的脚本和公开模块关系。只在本地保留本次页面实际加载、经审核的静态程序文件，记录版本和 SHA256；不导出网络请求的凭据、认证后的流量、Cookie、存储或任何家庭画布。不要下载来历不明的 SDK。
4. 历史页面使用 webpack chunk 注册模块，入口模块在当时导出 `G4`（会话客户端）和 `kd`（极客版操作对象）。用该页面当前原厂加载器，或经独立审阅的本地最小模块加载适配器，加载实际依赖并确认这两个接口的功能与版本。一些历史构建需要浏览器全局环境及官方模块的 crypto 依赖；不能把历史打包编号、文件名或导出混淆名当通用固定编号。若适配器不可核实、哈希漂移或加载时请求不明目标，停止程序化模式，回官方 UI；不要改认证实现、解析私钥或试探隐藏接口。
5. 使用以下经过历史实测的接口契约作为核对清单。适配器需要由本机授权的人针对自己的版本准备，仓库不分发生产加载器或厂商模块。

## 历史实测接口（必须在当前版本重新确认）

| 阶段 | 历史接口 | 含义 |
|---|---|---|
| 会话 | `new vendor.G4({protocols:["passcode"], location: ownerURL})` | 由原厂实现协商安全会话 |
| 登录 | `onRequestPasscode`, `setPasscode(value)` | 仅将用户当次手输码交给原厂客户端一次 |
| 成功 | `onSecureSessionEstablish` | 安全会话成功；随后 `await vendor.kd.init(client)` |
| 失败 | `onClose`, `onSecureSessionError` | 状态失效，禁止继续写；需要重新走正常授权 |
| 清单 | `kd.getRuleConfigList()` | 只读图配置列表 |
| 内容 | `kd.getRuleContent(cfg)` | 只读该图节点 |
| 定义 | `kd.varManager.listScope()`、`listVar(scope)` | 只读取定义；响应可能附含运行值，在内存移除 |
| 校验 | `kd.checkRule(nodes,cfg)` | 原厂 Web 本地结构校验，不代表固件执行结果 |
| 保存 | `kd.saveRule(nodes,cfg)` | **真实写入**，仅明确批准后执行一次 |
| 释放 | `kd.deinit()`、`client.close()`（如版本支持） | 释放会话，不留后台凭据 |

历史真实传输是主中枢同源 WebSocket，路径 `/centrallinkws/`，协议随该官方页面来源决定。只允许用户已确认的官方本地主机及路径，不扫描网段，不允许认证重定向、未知第三方目标或额外套接字。原厂模块内部实现安全握手，不应自行重写、跳过或仿造它。上述名称不是访问凭据；签名与行为不能从本说明直接推定为所有固件支持。

## 虚构伪代码：认证与只读保活

下列代码为结构模板，不能直接运行：`loadReviewedVendor`、`readOwnerCodePrivately`、`deadline`、`serialize`、`checkOwnerEndpoint`、`invalidate` 必须由拥有设备的人在本地以当前官方能力验证实现。没有实现或无法验证时停止。手输码应在可信交互式终端不回显输入，不通过命令参数、环境变量、文件、剪贴板、日志或模型消息传递。

```js
// Owner-confirmed URL, never stored in the public repository.
const ownerURL = checkOwnerEndpoint(ownerProvidedURL);
const vendor = loadReviewedVendor(ownerURL);
let code = await readOwnerCodePrivately(); // one-time, memory only
let established = false;
const client = new vendor.G4({ protocols: ["passcode"], location: ownerURL });
client.onRequestPasscode = () => {
  if (!code) return invalidate("unexpected_request");
  const once = code;
  code = "";
  client.setPasscode(once);
};
client.onSecureSessionError = () => invalidate("auth_failed");
client.onClose = () => invalidate("session_closed");
client.onSecureSessionEstablish = async () => {
  if (established) return invalidate("unexpected_session");
  established = true;
  await deadline(vendor.kd.init(client), initTimeout);
  // Then read only, with single serialized queue.
};
```

实际适配器必须防回调注册竞争、认证超时及重复请求；认证或初始化失败，清空内存变量、关闭并停止。不回显码；JS 字符串清空不能保证物理内存擦除，故专用本地进程结束后不得保留会话。不要保存认证状态、令牌或导出会话供另一个进程复用。

历史管理设计中，单一进程认证一次后在同一 WebSocket 连接内复用读取/审阅/获授权提交，空闲时约每五分钟发一次只读图清单探针（历史底层版 `client.callAPI("getGraphList", {}, 5000)`，优先当前版本的 `kd.getRuleConfigList()`）。它用于测连接健康、不是认证绕过及永久保活承诺；无效响应、空清单、超时、断线均失效。只读探针与业务请求串行，忙时跳过，不压测；首次可立即核验清单。实际历史连接复用通过，五分钟是曾采用的程序节奏而非厂家 SLA。真正断线后不能继承旧进程的已认证会话，重新登录必须由用户提供当次访问码。

## 读图、编辑、发布

1. 授权后的只读清单必须返回数组、每图有合法唯一身份及布尔启用状态，逐图读 `getRuleContent(cfg)`，验证内容完整，再读变量定义。末尾重复清单及定义核对漂移。只存脱除运行值的结构副本；独立官方备份从界面导出验证哈希。
2. 在本地构造候选 `{id, cfg, nodes}`，复制目标图的身份及完整当前配置，不改无关图。用真实结构差分、合成业务回放及原厂 `checkRule` 核对。原厂函数本地校验不是实机运行验证。禁止在准备阶段调用保存或创建变量。
3. 展示目标与差分、冻结摘要、核实当前完整备份、再获取用户明确的本次发布授权。准备与提交应隔离：单次授权只绑定候选摘要、基线摘要、目标、操作和有效时间。授权不得由任意调用者自称；执行器应核实请求来自用户认可的本地信任边界（同账号程序并非天然可信），不开放通用 RPC 或局域网/公网管理端口。
4. 提交前再次校对当前基线和候选，落本地“已尝试写入”记录；执行一次获准的 `kd.saveRule(nodes,cfg)` 或当前官方 UI 保存。若有变量创建，须在已批准范围内逐步核对备份和回读。没有可靠的原子事务证据，不把多步操作称作原子。
5. 保存确认、全量回读、变量定义、无关图和布局核对；确认后推进基线，记录本地前后备份及摘要。返回模糊、部分失败、断线则保留写入意图、阻断新写入，不重放；只读核对后另行批准恢复。完整验收与回滚要求见 [SOP.md](SOP.md)。

## 可复现验证和边界

- 优先用官方 UI，无需构建适配器。程序化能力仅在自己的版本完成加载/会话/只读试读后才可使用；不宣称仓库内有即装即连的通用厂商 SDK。
- 仓库的 `examples/session-mock.cjs` 是自包含离线状态机示例，可验证单一授权、重复提交阻断、无效会话和只读探针，不访问网络或调用真实厂商模块。
- 历史实测支持官方正常登录、一次会话复用、只读列表、原厂结构校验、一次提交与回读；不同环境仍须分别验证。离线模板不验证任何真实设备当前状态。



完整的单次授权与实际回读报告门见 [SOP.md](SOP.md) 第7节。
