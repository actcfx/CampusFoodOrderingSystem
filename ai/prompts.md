# Orchestrator 指令

在 Codex 主執行緒依序輸入。把 `<...>` 換成實際值。

## S1 建立工作計畫

```
Read METHOD.md and AGENTS.md.
Create ai/plans/bolt-<NN>-plan.md from ai/plans/TEMPLATE.md for specs/<NNN-feature>/.
Fill in the scope from intent.md. Use the current commit hash for intent.md.
Stop at gate G1.
```

## S2 澄清問題

```
Spawn elicitor for specs/<NNN-feature>/. Input: intent.md at <hash>.
Wait for it to finish. Update task T2 in the plan.
Give one table for all questions: Q-nn, the question in one line, the ASSUMPTION.
Do not ask me questions one by one.
Stop at gate G2.
```

PO 在 `questions.md` 每題的「PO answer」寫回答。同意假設的題目寫「接受假設」，不同意的寫「拒絕假設：」加上正確答案。每題都要寫，不可以留空。

## S3 起草與審查需求

T4 到 T7 之間沒有關卡（METHOD.md 第 5 節），所以用一個指令跑完，只停在 G3。

```
Spawn spec_writer for specs/<NNN-feature>/. Input: intent.md and questions.md at <hash>.
Wait for it to finish. Update task T4 in the plan.
Spawn critic with review target SPEC. Wait for it to finish. Update task T5.
Sort the findings into two groups:
  A. Findings that can be fixed from intent.md or a PO answer in questions.md.
  B. Findings that need a PO decision (no source, or the sources conflict).
Spawn spec_writer to fix only group A. For group B, spec_writer must not guess:
it moves the item to "Unconfirmed" or marks it [NEEDS CLARIFICATION].
Wait for it to finish. Update task T6.
Spawn critic with review target SPEC again. Wait for it to finish. Update task T7.
Give one summary for gate G3:
  - round 1 findings, with group A or B, and what spec_writer changed
  - round 2 findings
  - group B items that need my decision
Do not ask me anything before this summary.
Stop at gate G3.
```

如果第一輪 findings 很多或分組不確定，改用舊做法：在 T5 之後停下來，由 PO 指定要修的 findings。所有 findings 的處置仍由 PO 在 G3 審查紀錄確認。

## S4 建立 UML

```
Gate G3 is approved. The approved spec.md is at commit <hash>.
Spawn uml_drafter with that commit hash. Wait for it to finish.
Update task T9 in the plan. Do not start S5 yet.
```

## S5 追溯與 UML 審查

```
The UML files are complete at commit <hash>.
Spawn tracer in mode FULL and critic with review target UML in parallel.
tracer writes only traceability.md. critic does not edit files.
Wait for both agents.
Give one summary: traceability gaps and critic findings by group.
Update tasks T10 and T11 in the plan.
Stop at gate G4.
```

## S7 架構雛形（只在最後一個 Bolt）

```
Gate G4 of the last bolt is approved. The approved spec.md and uml/ are at commit <hash>.
Spawn scaffolder with that commit hash. Wait for it to finish.
Then spawn tracer in mode CODE. Wait for it to finish.
Give one summary: UML elements with no code module, and code modules with no requirement ID.
Update tasks T13 and T14 in the plan.
Stop and wait for my review of the code diff.
```

## S6 結案

```
Gate G4 is approved.
Summarize this bolt: accepted and rejected AI output, with the reason for each.
Update task T12 and set all finished tasks to done.
Stop at gate G5. Do not commit.
```

## 變更申請

```
Read changes/CR-<NNN>.md.
Spawn tracer in mode IMPACT. Wait for it to finish.
Give me the impact list. Do not edit approved files.
```

PO 在 CR 勾選「接受」後，依 METHOD.md 第 6 節第 4、5 步修訂。CR 只影響方法文件時（例如 CR-001、CR-003），不使用下面的指令。

### 修訂 spec 與限定範圍再審

```
CR-<NNN> is accepted. Read changes/CR-<NNN>.md, including the impact analysis.
The approved spec.md is at commit <hash>.
Spawn spec_writer to revise only the requirements listed in the CR. Use the PO answers in the CR as the source, and cite CR-<NNN>.
Remove the Unconfirmed items that the CR resolves. Do not change other requirements.
Wait for it to finish. Close the agent.
Spawn critic with review target SPEC. Check only the changed requirements and the requirements that refer to them.
Wait for it to finish. Close the agent.
Give one summary: what spec_writer changed for each CR item, and the critic findings by group (A or B).
Fill the CR execution record rows for the spec. Stop and wait for my review.
```

### 修訂 UML 與限定範圍再審

PO 核准修訂後的 spec 後執行。

```
The revised spec.md for CR-<NNN> is approved at commit <hash>. The approved uml/ is at commit <hash>.
Spawn uml_drafter to revise only the UML elements listed in the CR impact analysis.
Wait for it to finish. Close the agent.
Spawn critic with review target UML and tracer in mode FULL in parallel.
critic checks only the changed UML elements. tracer writes only traceability.md.
Wait for both agents. Close them.
Give one summary: what uml_drafter changed, the critic findings by group, and traceability gaps.
Fill the CR execution record rows for the UML. Stop and wait for PO re-approval.
```

`.codex/config.toml` 限制同時最多 2 個 agent 執行緒。agent 完成後要關閉，否則下一個 agent 無法啟動（CR-002 時發生過）。

## 實作 Bolt（METHOD.md 第 5.3 節，CR-003）

### S1 建立工作計畫

```
Read METHOD.md section 5.3 and AGENTS.md.
Create ai/plans/bolt-<NN>-plan.md from ai/plans/TEMPLATE-implementation.md for specs/<NNN-feature>/.
Fill in the input hashes: spec.md and uml/ at <hash>, the prototype and traceability.md at <hash>.
Fill in the rounds: round 1 <FR IDs>, round 2 <FR IDs>, round 3 <FR IDs>.
Stop at gate G1.
```

### S8 驗收案例

```
Gate G1 is approved. The approved spec.md is at commit <hash>.
Spawn tester in mode CASES. Wait for it to finish. Update task T2.
Spawn critic with review target TEST. Wait for it to finish. Update task T3.
Sort the findings into group A (can be fixed from spec.md) and group B (needs a PO decision).
Spawn tester in mode CASES to fix only group A. Wait for it to finish. Update task T4.
Give one summary for gate G6: findings, what tester changed, and group B items.
Stop at gate G6.
```

### S9 實作與自動化測試

每一輪各執行一次。第 1 輪時同時啟動 tester。

```
Gate G6 is approved. spec.md and uml/ are at <hash>. acceptance.md is at <hash>.
Spawn implementer for round <n>: <FR IDs>.
In round 1 only: spawn tester in mode TESTS in parallel.
Wait for the agents. Update the tasks.
Give one summary: requirements done, packages and npm scripts that a human must add, and open problems.
Do not start the next round. Wait for me.
```

人類安裝回報中列出的套件後，執行全部測試，把結果貼回 Codex。

```
All rounds are done. The code and the tests are at <hash>. Test results: <pass/fail summary>.
Spawn critic with review target CODE and tracer in mode TEST in parallel.
Wait for both agents. Update tasks T10 and T11.
Give one summary: critic findings by group, and traceability gaps.
Stop at gate G7.
```

### S10 人工驗收的缺陷修正

```
Gate G7 is approved. These acceptance test cases failed in the human acceptance test: <AT IDs and what happened>.
Spawn implementer to fix only these defects. Wait for it to finish.
Give one summary: what changed for each defect. Wait for me to test again.
```

### S11 測試品質量測

人類先安裝 Stryker。人類的測試寫在 `backend/test/human/`，不貼給 agent。

```
Measure test quality for the core module <path>. The approved spec.md, uml/ and acceptance.md are at <hash>. The code is at <hash>.
Spawn tester in mode TESTS. Wait for it to finish.
- Add Jest tests for the core module in new files in backend/test/. Derive the expected results from acceptance.md, not from the code. Do not edit existing tests. Do not read or write backend/test/human/.
- Add Stryker config files in backend/test/ that mutate only the core module: one run with only the agent-written tests, one run with only the tests in backend/test/human/.
Give one summary: tests added with their AT-nn IDs, the exact commands for coverage and for each Stryker run, and tests that fail because of the code.
Do not change the code. Stop.
```

### S12 重構

```
The core module is <path> at <hash>. All tests pass.
Spawn critic with review target CODE. List at least three code smells in the core module. For each: the smell name, the lines, why it is a problem, and one named refactoring. Do not edit files.
Give me the list. Stop.
```

人類先完成自己的重構並 commit，再執行下一段。

```
Refactor <path> at <hash>. All tests pass.
Spawn implementer to do only this refactoring: <smell>, <named refactoring>, <lines>.
Do not change behavior, API responses or error messages. Do not edit, add or delete tests.
Run the builds and all tests before and after. Give one summary: what moved where, and the test results before and after. Stop.
```

### S6 結案

```
The human acceptance test is complete.
Summarize this bolt: accepted and rejected AI output with the reason for each; the number of test cases, automated tests, test pass rate, critic CODE findings, and defects found in the human acceptance test.
Update task T13 and set all finished tasks to done.
Stop at gate G8. Do not commit.
```
