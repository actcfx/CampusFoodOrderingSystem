# Bolt NN 工作計畫（實作 Bolt）

> 實作 Bolt 的範本（METHOD.md 第 5.3 節、CR-003）。需求 Bolt 使用 `TEMPLATE.md`。

- Feature：`specs/NNN-<feature>/`
- 分支：`bolt/NN-<feature>`
- 開始日期：
- 截止日期：
- 計畫建立者：Orchestrator（Codex）
- 計畫確認者：

## 輸入（已核准版本）

| 輸入 | commit hash |
|---|---|
| `spec.md` | |
| `uml/` | |
| 架構雛形 `frontend/`、`backend/` | |
| `traceability.md` | |

## 範圍

（本 Bolt 實作哪些需求；前一個 Bolt 延後的 finding。）

## 實作輪次

| 輪次 | 需求 ID | 預定完成日 |
|---|---|---|
| 1 | | |
| 2 | | |
| 3 | | |

## 任務

| 任務 | Agent / 人類 | 輸入與版本 | 交付物 | 依賴 | 完成條件 | 狀態 | 人工停止點 |
|---|---|---|---|---|---|---|---|
| T1 | Orchestrator、人類 | 上表的輸入 | 本計畫；測試套件與 npm script | 所有需求 Bolt 的 G5 | 輸入都有 hash；測試指令可以執行 | todo | G1 |
| T2 | tester (CASES) | spec@<hash> | `acceptance.md` | G1 | 每條 FR、NFR 至少一個 AT；每個 SC 各一個 AT | todo | — |
| T3 | critic (TEST) | spec@<hash>、`acceptance.md`@<hash> | findings | T2 | 報告完成 | todo | — |
| T4 | tester (CASES) | findings | `acceptance.md` 修訂 | T3 | 每個 finding 都有處置 | todo | G6 |
| T5 | implementer（第 1 輪） | spec、uml、`acceptance.md`@<G6 hash> | 程式 | G6 | 本輪需求完成 | todo | — |
| T6 | implementer（第 2 輪） | 同上 | 程式 | T5 | 本輪需求完成 | todo | — |
| T7 | implementer（第 3 輪） | 同上 | 程式 | T6 | 本輪需求完成 | todo | — |
| T8 | tester (TESTS) | `acceptance.md`@<G6 hash> | 自動化測試 | G6 | 每個 AUTO 的 AT 都有測試 | todo | — |
| T9 | 人類 | 程式與測試@<hash> | 測試結果 | T7、T8 | 全部測試通過，或失敗項目已列出 | todo | — |
| T10 | critic (CODE) | spec、uml、`acceptance.md`、程式與測試@<hash> | findings | T9 | 報告完成 | todo | — |
| T11 | tracer (TEST) | `traceability.md`、`acceptance.md`、測試@<hash> | `traceability.md` 測試案例欄 | T9 | 沒有空白對應或已列出 | todo | G7 |
| T12 | 兩位人類、implementer | 程式@<G7 hash>、`acceptance.md` | `reviews/bolt-NN-uat.md`；缺陷修正 | G7 | 每個 AT 都有結果；缺陷已修正並重測，或已延後 | todo | — |
| T13 | Orchestrator、Reviewer | 本 Bolt 所有紀錄 | 審查紀錄、usage log、transcript、指標 | T12 | 所有紀錄完成 | todo | G8 |

狀態值：todo / doing / blocked / done / rejected

## 平行執行

- T5 至 T7 與 T8 可以平行：都只讀已核准的 `acceptance.md`，寫入不同位置。
- T10 與 T11 可以平行。
- 其他任務循序執行。

## 變更紀錄

| 日期 | 變更 | 確認者 |
|---|---|---|
