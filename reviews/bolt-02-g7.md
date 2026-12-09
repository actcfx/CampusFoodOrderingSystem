# Bolt 02 — Gate G7 審查紀錄

- 關卡：G7（核准程式與測試結果）
- 審查對象與版本（commit hash）：`specs/001-campus-ordering/traceability.md`、`frontend/`、`backend/`、`e2e/`（`063e9dcdab91d03d974f9db6f7b096cfa94d29fc`）
- 審查人：actcfx
- 核准人：BSugarSweet
- 開始時間：2026/12/09 20:22
- 結束時間：2026/12/09 20:28

## 審查結果

> 本紀錄由 AI（Claude Opus 5.5）起草，處置欄為 PO 在對話中的決定（2026-12-09）。核准欄與簽名由人類填寫。

審查範圍：S9 三輪實作（`b897b72`、`2314ad0`、`3be51aa`）、AT-16／AT-37 修正（`7955ede`）、G7 修正（`4c1d8cd`、`5a2de3c`、`762b4be`）與追溯表（`b99b5ac`）。

T9（計畫執行者為人類，依 PO 選擇由 Claude 代為執行，Node 22，臨時虛構密碼環境變數）：`762b4be` 後端 59／59、前端 10／10、E2E 56／56。T10 critic（CODE）只靜態審查主執行緒轉述的摘錄。

| Finding / 項目 | 來源（critic / 人類） | 類型 | 處置（接受 / 拒絕 / 延後） | 理由 |
|---|---|---|---|---|
| F-01 AT-41 在修改存檔完成前前進時間並重新整理 | critic（CODE） | CONFLICT | 接受，已解決 | tester 改為確認修改後的數量與備註出現再前進時間（`4c1d8cd`）；再審確認解決，T9 通過 |
| F-02 `frontend/index.html` 缺少 AT-38 | critic（CODE） | MISSING | 接受，已完成 | 此檔不在 implementer 的寫入範圍（`frontend/src/`），由人類在註解加上 AT-38（`063e9dc`） |
| F-03 圖片讀取中儲存會存成舊圖，較晚的讀取會覆蓋新選擇 | critic（CODE） | CONFLICT | 接受，已解決 | implementer 等待目前的讀取並忽略過時的回呼（`4c1d8cd`）；再審確認解決 |
| F-04 編輯品項其他欄位時寫回開表單時的庫存，造成賣出數量被加回 | critic（CODE） | CONFLICT | 接受，已解決 | 未修改庫存時保留資料庫目前的庫存（`4c1d8cd`）。未採用 critic「明確修改庫存時偵測衝突」的建議，因 spec 未定義衝突時的行為，加入會成為 INVENTED |
| F-05 切換商家時殘留前一家品項，較晚的回應覆蓋目前菜單 | critic（CODE） | CONFLICT | 接受，已解決 | 載入時清除前一家品項並忽略過時的回應（`4c1d8cd`）；再審確認解決 |
| F-06 總額可能超過 Prisma Int 上限，導致送單失敗 | critic（CODE） | CONFLICT | 接受，部分解決；剩餘風險接受（PO 選項 A） | 第 1 次以 8 個 `…Exact` 文字欄位與 Int 並存，PO 拒絕；第 2 次改為每個金額一個 BigInt 欄位，API 一律回傳十進位字串（`5a2de3c`），測試只改型態、預期數值不變（`762b4be`）。再審指出確認後總額超過 SQLite 有號 64 位元上限（9,223,372,036,854,775,807）時回傳 HTTP 500，交易整筆回復、不建立訂單。spec 未定義金額上限，PO 接受此風險並列為已知限制 |
| G7-07 追溯表開頭說明過時，程式模組欄仍為架構雛形 | AI（Claude） | CONFLICT | 接受，已解決 | tracer（CODE）對應至 `762b4be` 並更新開頭的各項基準（`b99b5ac`） |
| G7-08 `acceptance.md` 需求覆蓋表缺 FR-10 → AT-10 | tracer（TEST） | MISSING | 不修正，記錄 | `acceptance.md` 已於 G6 核准，修改須走 CR；AT-10 內文已列 FR-10，追溯表已正確對應 |
| G7-09 ts-jest 要求 `isolatedModules` | AI（Claude） | 其他 | 接受，已解決 | tester 於 `backend/test/tsconfig.json` 設定（`4c1d8cd`），T9 無警告 |
| G7-10 `backend/package.json` 缺少 `db:seed` script | AI（Claude） | 其他 | 接受，已完成 | S10 人工驗收須以 seed 建立管理者帳號；`package.json` 由人類修改（`063e9dc`） |

## AI 產出的處置

| AI 產出 | 接受或拒絕 | 理由 |
|---|---|---|
| Codex implementer 三輪實作與 AT-16、G7 修正 | 接受 | T9 全部通過，再審確認 F-01、F-03 至 F-05 已解決 |
| Codex implementer F-06 第 1 次做法（`…Exact` 文字欄位並存、API 回傳數字或字串） | 拒絕 | 同一金額兩個來源、API 型態不一致；專案沒有需要相容的舊資料 |
| Codex tester 自動化測試與 AT-16、40、41、37 及金額型態的修正 | 接受 | 測試依 `acceptance.md` 撰寫；Claude 比對修改前後的預期數值未變 |
| Codex critic（CODE）的 F-01 至 F-06 | 接受（F-04 的衝突偵測建議不採用） | 見上表 |
| Codex tracer（TEST、CODE）的追溯表 | 接受 | 34 條需求、8 個 SC、50 個 AT 皆有對應；程式模組欄對應目前程式 |
| Claude 第 2 輪「AT-16 是測試寫法問題」的判斷 | 拒絕（Claude 自行更正） | tester 修正後仍失敗，實為程式問題，由 implementer 修正 |

## 決定

- [x] 核准，可以進入下一步
- [ ] 退回，需要修訂（寫明要修訂的項目）

核准人簽名與日期：BSugarSweet 2026/12/10
