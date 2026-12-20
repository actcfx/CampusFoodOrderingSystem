# Bolt 02 — S10 人工驗收紀錄（UAT）

> 本範本由 AI（Claude Opus 5.5）起草，依 METHOD.md §5.3 與 §8 的欄位。結果、缺陷與簽核由兩位人類填寫。

- 驗收對象：程式與測試 @ `063e9dcdab91d03d974f9db6f7b096cfa94d29fc`（G7 核准版本）；驗收案例 `specs/001-campus-ordering/acceptance.md` @ `e9391946a373bd09a6d1de4caa7ea63b2830ac01`
- 驗收環境：macOS（actcfx 的另一台電腦），Node 22.12.0，Playwright Chromium；後端 port 3100、前端 port 5174；全新的暫存 SQLite 資料庫。PO 決定系統只支援 Linux（見 UAT-N01），macOS 不在支援範圍，但前後端程式與瀏覽器行為和 Linux 相同
- 測試資料：只使用虛構帳號與資料。密碼不寫入本檔。
- 開始時間：2026/12/18 13:57
- 結束時間：2026/12/18 21:01

## 做法：AI 輔助的人工驗收（偏離 METHOD.md §5.3）

PO 決定（2026-12-18）：AT-01 至 AT-50 由 Codex tester 以 Playwright 操作瀏覽器並截圖（182 張），再以 computer use 重跑四個使用者故事的主要流程。actcfx 審查全部截圖，並親自操作故事 1（2026-12-18 完成，結果通過）。BSugarSweet 審核結果並簽核。原因是人工測試太費時。人類仍負責判斷每個案例是否通過與最後簽核。

- Codex 證據與報告：`e2e/uat-evidence/README.md`（分支 `uat-evidence`，`f620a5e`）。
- computer use 登入時使用 `e2e/uat-evidence/stories.cjs` 的角色選擇輔助腳本，其餘步驟以畫面操作。
- 10 個案例因需要控制時鐘、同時送單、回應遺失或呼叫其他商家的資料，畫面上無法完整操作，標示為「未以畫面完整執行」，由 T9 的自動化測試涵蓋（後端 59／59、前端 10／10、E2E 56／56，`762b4be`）。

## 驗收結果

結果填「通過」或「失敗」。失敗時在「缺陷」寫出現象與重現步驟，修正後填「修正 commit」與「重測結果」。

| 案例 | 名稱 | 操作人 | 結果 | 缺陷 | 修正 commit | 重測結果 | 備註 |
|---|---|---|---|---|---|---|---|
| AT-01 | 學生註冊、唯一學號及登入 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 8 張，見 `e2e/uat-evidence/README.md` |
| AT-02 | 各角色登入畫面與介面 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-03 | 後台管理存取權限 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 10 張，見 `e2e/uat-evidence/README.md` |
| AT-04 | 管理者新增商家的資料限制 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-05 | 商家資料維護與新增管理者 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-06 | 訪客商家清單與排序 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-07 | 空清單及沒有上架品項的商家 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-08 | 訪客瀏覽菜單與價格排序 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 8 張，見 `e2e/uat-evidence/README.md` |
| AT-09 | 全站搜尋與品項價格篩選 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 18 張，見 `e2e/uat-evidence/README.md` |
| AT-10 | 自家品項生命週期 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-11 | 自家品項與選項管理權限 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 未以畫面完整執行；由自動化測試涵蓋（T9） | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-12 | 品項名稱與基礎單價邊界 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-13 | 圖片上傳、更換、移除與佔位圖 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 14 張，見 `e2e/uat-evidence/README.md` |
| AT-14 | 自家分類及刪除分類後的品項 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 未以畫面完整執行；由自動化測試涵蓋（T9） | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-15 | 庫存模式的明確選擇與切換 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-16 | 客製化選項設定及選擇限制 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 4 張，見 `e2e/uat-evidence/README.md` |
| AT-17 | 加入數量、可售狀態及不預留庫存 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 4 張，見 `e2e/uat-evidence/README.md` |
| AT-18 | 明細純文字備註 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 4 張，見 `e2e/uat-evidence/README.md` |
| AT-19 | 明細合併條件及編輯後保留兩筆 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 4 張，見 `e2e/uat-evidence/README.md` |
| AT-20 | 同分頁工作階段保存及登入沿用 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-21 | 取餐時間的必填與送單時界線 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 未以畫面完整執行；由自動化測試涵蓋（T9） | — | — | — | 截圖 12 張，見 `e2e/uat-evidence/README.md` |
| AT-22 | 新臺幣整數與拒絕小數設定 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-23 | 計價公式與各畫面金額 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-24 | 固定減額設定與有效範圍 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 未以畫面完整執行；由自動化測試涵蓋（T9） | — | — | — | 截圖 12 張，見 `e2e/uat-evidence/README.md` |
| AT-25 | 訪客無法送單及登入後送單資料 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-26 | 送單重新檢查與整筆失敗保留 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 未以畫面完整執行；由自動化測試涵蓋（T9） | — | — | — | 截圖 18 張，見 `e2e/uat-evidence/README.md` |
| AT-27 | 金額變動必須再次確認 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 16 張，見 `e2e/uat-evidence/README.md` |
| AT-28 | 並行送單競購最後庫存 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 4 張，見 `e2e/uat-evidence/README.md` |
| AT-29 | 連點、回應不明與修改後的新確認 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 未以畫面完整執行；由自動化測試涵蓋（T9） | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-30 | 子訂單合法狀態轉移與操作者 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 未以畫面完整執行；由自動化測試涵蓋（T9） | — | — | — | 截圖 10 張，見 `e2e/uat-evidence/README.md` |
| AT-31 | 拒單依目前模式與實際扣減返還 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 20 張，見 `e2e/uat-evidence/README.md` |
| AT-32 | 停用商家的前台隱藏、唯讀管理及既有單處理 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 8 張，見 `e2e/uat-evidence/README.md` |
| AT-33 | 完整成交內容保存及品項永久刪除 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 6 張，見 `e2e/uat-evidence/README.md` |
| AT-34 | 查詢本人訂單、自家子訂單及識別碼權限 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 未以畫面完整執行；由自動化測試涵蓋（T9） | — | — | — | 截圖 12 張，見 `e2e/uat-evidence/README.md` |
| AT-35 | 識別碼、可見內容與依目前狀態分組 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-36 | 整筆訂單彙總狀態完整規則 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 68 張，見 `e2e/uat-evidence/README.md` |
| AT-37 | 付款範圍的完整送單流程 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-38 | 網頁版交付 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-39 | 待接單包含品項時的永久刪除限制 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 16 張，見 `e2e/uat-evidence/README.md` |
| AT-40 | 合併或編輯後的單筆數量與庫存限制 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-41 | 訪客逾時以最後修改計時 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 未以畫面完整執行；由自動化測試涵蓋（T9） | — | — | — | 截圖 6 張，見 `e2e/uat-evidence/README.md` |
| AT-42 | 單一商家搜尋與分類篩選 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 16 張，見 `e2e/uat-evidence/README.md` |
| AT-43 | SC-01 加購金額只計一次 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-44 | SC-02 跨商家整筆建立與同品項合計庫存 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 4 張，見 `e2e/uat-evidence/README.md` |
| AT-45 | SC-03 成功後重試取得同一訂單 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 未以畫面完整執行；由自動化測試涵蓋（T9） | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-46 | SC-04 單一子訂單更新與商家金額隔離 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 8 張，見 `e2e/uat-evidence/README.md` |
| AT-47 | SC-05 改價下架與固定減額變動不改成交結果 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 6 張，見 `e2e/uat-evidence/README.md` |
| AT-48 | SC-06 超額減額為零且可送單 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-49 | SC-07 只合併第一筆且不跳過超限明細 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |
| AT-50 | SC-08 拒絕新增與編輯負數減額 | Codex tester（AI 操作）；截圖審查：actcfx（已完成） | 通過 | — | — | — | 截圖 2 張，見 `e2e/uat-evidence/README.md` |

## 缺陷清單

| 缺陷 ID | 案例 | 現象 | 嚴重度 | 處置（修正 / 延後） | 修正 commit | 重測結果 |
|---|---|---|---|---|---|---|
| UAT-D01 | — | `backend/prisma/seed.js` 遇到已存在的管理者帳號時不更新密碼（`upsert` 的 `update` 為空），重新 seed 無法重設密碼 | 低（開發工具，不屬於任何需求） | 延後（PO 回答「照你的」，2026-12-18）：不影響使用者，也不屬於任何需求 | — | — |
| UAT-D02 | AT-34（computer use 故事 3） | 另一位學生開啟他人訂單的結果網址時，頁面同時顯示標題「送單成功」與「找不到本人訂單」。訂單內容沒有外洩（符合 FR-29），但「送單成功」的訊息不正確 | 低 | 修正（PO 回答「照你的」，2026-12-18） | `758b0a7` | T9 通過（後端 59／59、前端 10／10、E2E 56／56）；actcfx 於 2026-12-18 以學生 B 開啟他人訂單的 `?result=1` 網址重測，標題為「訂單明細」，通過 |

## 備註

| ID | 內容 |
|---|---|
| UAT-N01 | `frontend/package-lock.json` 只記錄 Linux 平台的選用套件，macOS 上的 `npm ci` 會失敗。PO 決定只支援 Linux（PO 原文：「本來只打算支援 linux 所以不管」），不修正。本次在 macOS 執行時 `frontend` 改用 `npm install`，修改後的 lock 檔不提交 |
| UAT-N02 | `e2e/uat-evidence/results.json`、`results-extra.json`、`run.log` 含有 macOS 的本機路徑（使用者名稱 actcfx），不含密碼 |

## 統計

- 驗收案例數：50
- 通過：40
- 失敗：0
- 未以畫面完整執行：10（AT-11、14、21、24、26、29、30、34、41、45），由自動化測試涵蓋
- 發現缺陷數：2（UAT-D01、UAT-D02）
- 修正並重測通過的缺陷數：1（UAT-D02）
- 延後的缺陷數與理由：1（UAT-D01，開發工具，不屬於任何需求，不影響使用者）

## 簽核

- [x] 人工驗收完成，可以進入 G8

簽核人（不可以是提出者）：BSugarSweet
簽核日期：2026/12/19
