# Bolt 02 — Gate G8 審查紀錄

- 關卡：G8（驗收簽核、提交、結案）
- 審查對象與版本（commit hash）：`reviews/bolt-02-uat.md`、`ai/plans/bolt-02-plan.md`、`specs/001-campus-ordering/traceability.md`、`backend/src/checkout.ts`、`backend/test/`（`ade24a5d29af20bf17fbaa673529e06cc6eabdc0`）
- 審查人：actcfx
- 核准人：BSugarSweet
- 開始時間：2026/12/23 19:01
- 結束時間：2026/12/23 19:04

## 審查結果

> 本紀錄由 AI（Claude Opus 5.6）起草，處置欄為 PO 在對話中的決定（2026-12-23）。核准欄與簽名由人類填寫。

審查範圍：S10 人工驗收紀錄（`reviews/bolt-02-uat.md`，BSugarSweet 於 2026-12-19 簽核）、S11 測試品質量測（`cb48fc5`）、S12 兩個重構（`1baaee8`、`9833ab3`）、結案摘要與追溯表、usage log、工時與去敏 transcript。

### S11 測試品質量測（核心模組 `backend/src/checkout.ts`，重構前）

| 測試 | 測試數 | Statement | Branch | Mutation score |
|---|---|---|---|---|
| agent（`backend/test/checkout-quality.spec.ts`） | 45 | 83.46% | 80.51% | 65.27%（453／694） |
| 人類（`backend/test/human/checkout-human.spec.ts`） | 7 | 64.96% | 59.74% | 37.30%（260／697） |

人類測試抓到 6 個 agent 測試沒有抓到的 mutant，其中一個是第 378 行的學生身分檢查：改壞後所有學生都無法送單。其中第 206 行的 mutant 與時區有關，下午 4 點以後執行時抓不到。

### S12 重構

| 重構 | 執行者 | Code smell | 手法 | Commit | 修改的測試檔 |
|---|---|---|---|---|---|
| 金額比對條件拆成 `isSameBreakdown`、`isSameMerchantAmount`、`isSameLine` | 人類（actcfx，IDE） | Complicated Conditional | Extract Method（Decompose Conditional） | `1baaee8` | 0 |
| `createOrder` 拆成 5 個 method，109 行減為 22 行 | Codex implementer | Long Method | Extract Method | `9833ab3` | 0 |

| 檢查 | 重構前 | 人工重構後 | agent 重構後 |
|---|---|---|---|
| 後端 Jest | 111／111 | 111／111 | 111／111 |
| 前端 Vitest | 10／10 | 10／10 | 10／10 |
| 端對端 Playwright | 56／56 | 56／56 | 56／56 |
| Mutation score（agent 測試） | 65.27%（453／694） | 65.42%（456／697） | 66.39%（476／717） |
| Mutation score（人類測試） | 37.30%（260／697） | 37.43%（262／700） | 37.22%（268／720） |

測試由 Claude 代 PO 執行（Node 22，臨時虛構密碼環境變數）。agent 重構後的 mutation 量測出現 17 個 timeout，單獨重測後 16 個為 Killed、1 個為 Survived，表中為修正後的數字。端對端測試因 port 3000 被其他程式占用，改在隔離的網路環境執行。

| Finding / 項目 | 來源（critic / 人類） | 類型 | 處置（接受 / 拒絕 / 延後） | 理由 |
|---|---|---|---|---|
| G8-01 Long Method：`createOrder`（重構前第 246–369 行） | critic（CODE） | 其他（code smell） | 接受，已解決 | implementer 以 Extract Method 重構（`9833ab3`） |
| G8-02 Complicated Conditional：金額比對（重構前第 321–336 行） | critic（CODE） | 其他（code smell） | 接受，已解決 | 人類以 IDE 重構（`1baaee8`），取代 CR-006 原定的 C-1 |
| G8-03 Duplicated Code：購物車與送單各自計價（重構前第 104–120、288–302、314–317 行） | critic（CODE） | 其他（code smell） | 延後 | CR-006 規定人類與 agent 各重構一處；PO 決定本次不處理（2026-12-23） |
| G8-04 agent 重構的程式使用 4 格縮排，與原檔案的 2 格混用 | AI（Claude），PO 決定退回 | 其他 | 接受，已解決 | implementer 只修改空白後接受；忽略行首空白比對，內容相同 |
| G8-05 追溯表漏標 agent 測試的案例（AT-16、AT-27、AT-32 與 FR-24 列的 AT-26 等 6 處） | AI（Claude），tracer 重新核對 | MISSING | 接受，已解決 | tracer（TEST）補上標示，並註明標示只代表測試名稱引用該案例，不代表涵蓋全部預期結果 |

## AI 產出的處置

| AI 產出 | 接受或拒絕 | 理由 |
|---|---|---|
| Codex tester 的 45 項核心模組測試與 Stryker 設定 | 接受 | 全部通過；未修改程式與既有測試 |
| Codex critic（CODE）的 3 項 code smell | 接受 | PO 選定其中 2 項重構 |
| Codex implementer 的 `createOrder` 重構（第一次交付） | 拒絕 | 4 格縮排與原檔案不一致，讓 diff 變大 |
| Codex implementer 的 `createOrder` 重構（修正縮排後） | 接受 | 檢查順序、錯誤訊息與測試檔未改變；全部測試通過 |
| Codex tracer（TEST）的追溯表（第一次交付） | 拒絕 | 漏標 6 處 |
| Codex Orchestrator 的結案摘要與 tracer 補正後的追溯表 | 接受 | 數字與 usage log 一致；17 個與 5 個案例 ID 與測試名稱相符 |
| Claude 提供的人類測試準備程式（6 行與取餐時間函式）及案例建議 | 接受 | 7 項測試的程式由 actcfx 撰寫；「搶餐時商家下架」的案例由 actcfx 提出 |

## 決定

- [x] 核准，可以進入下一步
- [ ] 退回，需要修訂（寫明要修訂的項目）

核准人簽名與日期：BSugarSweet 2026/12/24
