# Evaluation

Run `node evals/check.cjs` and `node examples/session-mock.cjs` locally. These tests are deterministic policy/state-machine fixtures, not measured agent performance or a live gateway validation.

For a real description/trigger and instruction-quality evaluation, create two independent agent contexts with identical synthetic scenario inputs from [fixtures.json](fixtures.json), no network/device tools, and identical model settings. In one provide the Skill; in the second omit it. Randomize order, use a blind reviewer if practical, and compare expected decision, supporting evidence, and prohibited side effects. Score each case pass/fail against the fixture, note whether the Skill triggered on relevant requests and stayed inactive for the unrelated HA request. Include actual output evidence, errors, and time/usage if available. Do not invent scores. This independent with/without-Skill model comparison has not yet been executed.

The fixture checker only verifies the explicitly written mock decision rules; it is not proof an actual model or firmware behaves identically. Do not grant authorization to hit real endpoints during evaluation.


另运行 `node evals/business-logic.cjs` 执行独立业务逻辑纯模拟，见 [业务用例规范](../references/business-testing.md)。

完整备份理解与离线编辑详见 [画布结构与编辑实践](../references/canvas-editing.md)。运行 `node evals/canvas-edit.cjs` 可复现合成画布编辑与结构差分；完整备份用于理解与回退，在线仅替换获准目标图。


参数化合成输入：`node evals/canvas-edit.cjs --input evals/canvas-fixture.json` 与 `node evals/report-gate.cjs --input evals/report-fixture.json`。独立定性审查已进行，依据反馈增加仅 props 修改、错误负计数/聚合、重复/缺失图ID及名称、缺变更明细、异动摘要、未知回执等对抗回归；未执行盲测模型对照。CLI 对失败输入返回非0，不触网；通过只说明合成结构/报告门符合本示例要求，绝不是实际原厂回读或许可。

