# Bolt 02 工作計畫（實作 Bolt）

- Feature：`specs/001-campus-ordering/`
- 分支：`bolt/02-campus-ordering`
- 開始日期：2026-12-06
- 截止日期：2026-12-20
- 計畫建立者：Orchestrator（Codex）
- 計畫確認者：BSugarSweet

## 輸入（已核准版本）

| 輸入 | commit hash |
|---|---|
| `spec.md` | `e9391946a373bd09a6d1de4caa7ea63b2830ac01`（G6） |
| `uml/` | `e9391946a373bd09a6d1de4caa7ea63b2830ac01`（G6） |
| 架構雛形 `frontend/`、`backend/` | `a682b918008786fff13fc0a038acc5fdfa5d58bc` |
| `traceability.md` | `a682b918008786fff13fc0a038acc5fdfa5d58bc` |
| `acceptance.md` | `e9391946a373bd09a6d1de4caa7ea63b2830ac01`（G6） |

## 範圍

實作已核准的 FR-01 至 FR-33 與 NFR-01，建立驗收案例與自動化測試，並在 G7 核准後進行人工驗收。SC-01 至 SC-08 各有一個自動化測試。需求來源見上表版本的 `spec.md`。依 [CR-006](../../changes/CR-006.md)，S10 後量測核心模組 [checkout.ts](../../backend/src/checkout.ts) 的測試品質（S11），再執行兩個具名重構（S12）。結案依據為 `b7a6874`。

Bolt 01 的兩項延後事項須在本 Bolt 解決或記錄延後理由。G5-03 管理者登入表單納入第 1 輪（FR-32）。G5-06 `npm audit` 依賴套件問題已於 G1 解決，`prisma` 和 `@prisma/client` 均固定為 6.12.0（commit `70786d6`）。[Bolt 01 G5 審查](../../reviews/bolt-01-g5.md) · [CR-003](../../changes/CR-003.md)

## 實作輪次

| 輪次 | 需求 ID | 預定完成日 |
|---|---|---|
| 1 | FR-01、FR-02、FR-06 至 FR-11、FR-32、NFR-01 | 2026-12-09 |
| 2 | FR-03 至 FR-05、FR-12 至 FR-15、FR-18 至 FR-21 | 2026-12-11 |
| 3 | FR-16、FR-17、FR-22 至 FR-31、FR-33 | 2026-12-13 |

## 任務

| 任務 | Agent / 人類 | 輸入與版本 | 交付物 | 依賴 | 完成條件 | 狀態 | 人工停止點 |
|---|---|---|---|---|---|---|---|
| T1 | Orchestrator、人類 | 上表的輸入 | 本計畫；測試套件與 npm script | 所有需求 Bolt 的 G5 | 輸入都有 hash，測試套件與 npm script 已備妥 | done | G1 |
| T2 | tester (CASES) | `spec.md`@`a682b918008786fff13fc0a038acc5fdfa5d58bc` | `acceptance.md` | G1 | 每條 FR、NFR 至少一個 AT；每個 SC 各一個 AT | done | — |
| T3 | critic (TEST) | `spec.md`@`a682b918008786fff13fc0a038acc5fdfa5d58bc`、`acceptance.md` 草稿（blob `5d9497796e59593f3e4504617cf8c31a3f554454`） | findings | T2 | 報告完成 | done | — |
| T4 | tester (CASES)、critic (TEST) | T3 findings、原 T4 草稿（blob `15fa4769e1440c8e49f2993925d8b356c9d04df6`）、CR-005 核准的 `spec.md`@`880ab496866d7665ec088ff687672da47d5dbea9` | `acceptance.md` 修訂（blob `0614afc3d2f997949c2d820755b59079f483e8bc`）與限定範圍審查 | T3、CR-005 規格核准 | 每個 finding 都有處置 | done | G6 |
| T5 | implementer（第 1 輪） | 上表版本的 `spec.md`、`uml/`、架構雛形及 `acceptance.md` | `frontend/src/`、`backend/src/`、`backend/prisma/`、`backend/.env.example` | G6 | 本輪需求完成 | done | 等待人工指示後開始第 2 輪 |
| T6 | implementer（第 2 輪） | 上表版本的 `spec.md`、`uml/` 及 `acceptance.md`；第 1 輪程式與測試@`b897b7251d1de1c201762d00371c8a075e8a1dbd` | `frontend/src/`、`backend/src/`、`backend/prisma/`、`backend/.env.example` | G6、T5 | 本輪需求完成 | done | 等待人工指示後開始第 3 輪 |
| T7 | implementer（第 3 輪） | 上表版本的 `spec.md`、`uml/` 及 `acceptance.md`；第 2 輪程式@`2314ad05295f066988c6ba0c1e47023dfe8ccc65` | `frontend/src/`、`backend/src/`、`backend/prisma/`、`backend/.env.example` | G6、T6 | 本輪需求完成 | done | 等待人工指示後開始 T9 |
| T8 | tester (TESTS) | 上表版本的 `spec.md`、`acceptance.md` | `backend/test/`、`frontend/test/`、`e2e/` | G6 | 每個 AUTO 的 AT 都有測試 | done | — |
| T8 補正 | tester (TESTS)，前端與端對端平行 | 上表版本的 `spec.md`、`acceptance.md`；既有測試 | `frontend/test/interface.spec.tsx`、`e2e/tests/cart.spec.ts` | G6、T8 | AT-16 等候購物車更新，AT-40 定位正確品項，AT-41 精確驗證 600000 ms | done | — |
| T7 補正（AT-16） | implementer | 上表 G6 版本；第 3 輪程式與 AT-16 測試@`3be51aaa16cbac71a25a6e5098c18e087e47bc30` | `frontend/src/ordering-front.tsx`、`frontend/src/cart.ts` | G6、T7、T8 | 有效選項可儲存；編輯選項後可將無選項品項加入為第二筆 | done | 等待人工指示後開始 T9 |
| T8 補正（AT-37） | tester (TESTS) | 上表 G6 版本；既有 AT-37 測試@`3be51aaa16cbac71a25a6e5098c18e087e47bc30` | `e2e/tests/checkout.spec.ts` 的 AT-37 | G6、T7、T8 | 分別斷言子訂單總額與整筆訂單總額，保留原驗收預期 | done | 等待人工指示後開始 T9 |
| T9 | 人類（由 Claude 代為執行） | G7 補正後的程式與測試@`762b4be1bb215aad59be8b4694494d2dae3ab834` | Node 22 重跑：後端 59/59、前端 10/10、端對端 56/56 | T7、T8 | 全部測試通過，或失敗項目已列出 | done | — |
| T10 | critic (CODE) | 上表 G6 版本的 `spec.md`、`uml/`、`acceptance.md`；程式與測試@`7955edea54589d884520d85e894b10282b1fce4f` | findings（AMBIGUOUS 0、MISSING 1、CONFLICT 5、INVENTED 0） | T9 | 報告完成 | done | — |
| T11 | tracer (TEST) | 上表版本的 `traceability.md`、`spec.md`、`acceptance.md`；測試@`7955edea54589d884520d85e894b10282b1fce4f`；CR-005 | `traceability.md` 測試案例欄 | T9 | 沒有空白對應或已列出 | done | G7 |
| G7 程式補正 | implementer | 上表 G6 版本；程式@`c97bfcc9f8755e3c8e014d3dc73dabdf4087b2a5` | `frontend/src/`、`backend/src/`、`backend/prisma/` 的指定補正 | T10、人工指定處置 | F-03、F-04、F-05、F-06 | done | G7 |
| G7 測試補正 | tester (TESTS) | 上表 G6 版本；測試@`c97bfcc9f8755e3c8e014d3dc73dabdf4087b2a5` | `e2e/tests/cart.spec.ts`、`backend/test/` 的測試設定 | T10、人工指定處置 | F-01、G7-09 | done | G7 |
| G7 F-06 修訂 | implementer、Orchestrator | 上表 G6 版本；程式與測試@`4c1d8cd617afe8506bbb1980a2edc656f2b5d978` | 金額欄位與金額處理；既有測試執行結果 | PO 指定單一 `BigInt` 欄位 | 同一 API 型別、建置與測試結果已記錄 | done | G7 |
| T12 | tester、兩位人類 | 程式@063e9dcd、`acceptance.md`@e9391946 | `e2e/uat-evidence/`、`reviews/bolt-02-uat.md` | G7 已核准 | 每個 AT 都有結果；缺陷已修正並重測，或已延後 | done | — |
| T14（S11） | 人類、tester (TESTS) | CR-006、核心模組與測試@ `cb48fc5`；量測紀錄@ `b7a6874` | Jest 與 Stryker 設定、agent 45 項與人類 7 項測試、兩組量測報告 | T12 | 分別記錄敘述與分支覆蓋率及 mutation score | done | — |
| T15（S12） | critic (CODE)、PO | CR-006、`checkout.ts`@ `f620a5e`（與 `98fbdba` 的檔案相同） | 3 項 code smell；PO 選定人工與 agent 各一項 | T14 | 記錄問題與 PO 決定 | done | — |
| T16（S12） | 人類 | T15 的 Complicated Conditional；`checkout.ts`@ `cb48fc5` | 以 IDE 執行 Decompose Conditional（`1baaee8`） | T15 | 行為及測試檔維持原樣，記錄重構前後測試結果 | done | — |
| T17（S12） | implementer、人類 | T15 的 Long Method；`checkout.ts`@ `1baaee8` | 對 `createOrder` 執行 Extract Method（`9833ab3`）及重構後量測 | T16 | 行為及測試檔維持原樣，全部測試通過，記錄兩組 mutation score | done | — |
| T18（G8 前追溯） | tracer (TEST) | S11 兩個測試檔、既有追溯表及 CR-006 @ `b7a6874`；`acceptance.md` @ `e9391946` | `traceability.md` 的測試案例欄 | T14、T17 | 兩個新增測試檔皆可從對應案例追溯 | done | — |
| T13（S6） | Orchestrator、Reviewer | 已簽核的 S10 紀錄、S11 與 S12 結果、usage log @ `b7a6874` | 本計畫的結案摘要與指標 | T12、T14 至 T18 | 摘要與指標備妥供 Reviewer 簽核 | done | G8 |

狀態值：todo / doing / blocked / done / rejected

T12 已完成。依 PO 決議，為縮短人工操作時間，tester 以 Playwright 截圖，再以 computer use 重跑四個故事的主要流程。此做法偏離 METHOD.md 第 5.3 節的人工操作流程。人工審查全部 182 張截圖，手動執行故事 1 通過，另一位審查者於 2026-12-19 簽核。[S10 人工驗收紀錄](../../reviews/bolt-02-uat.md)

## T13 結案摘要（停在 G8，待人工簽核）

T13 與 T18 已完成。摘要使用 `b7a6874` 的驗收及量測結果。tracer（TEST）已在[測試案例追溯](../../specs/001-campus-ordering/traceability.md#測試案例追溯)補上 S11 兩組測試對應。G8 待 Reviewer 審查摘要、追溯表、工時、usage log、去敏 transcript 與重構紀錄，並完成簽核。

### 測試與審查指標

- [驗收案例](../../specs/001-campus-ordering/acceptance.md)共 50 案（AT-01 至 AT-50）。[S10](../../reviews/bolt-02-uat.md) 畫面操作通過 40 案、失敗 0 案，另 10 案無法從畫面完整執行，由自動化測試涵蓋。
- UAT-D02 修正後，T9 自動化測試通過 125/125（100%）。S11 新增 52 項後端 Jest 測試。S12 兩次重構後各通過 177/177（100%），後端 111/111、前端 10/10、端對端 56/56。總數按不同測試項目計算。結果見 [AI Usage Log](../usage-log.md)。
- [critic（CODE）](../../reviews/bolt-02-g7.md) 共 6 項，CONFLICT 5、MISSING 1、AMBIGUOUS 0、INVENTED 0。F-01 至 F-05 已解決。F-06 部分解決，PO 接受總額超過 SQLite 有號 64 位元上限時回傳 HTTP 500 並回復交易的限制。S12 另列 3 項 code smell，完成 2 項重構。
- 人工驗收發現 2 項缺陷。UAT-D01 重新執行 seed 無法重設既有管理者密碼，因只影響開發工具且不屬於需求而延後。UAT-D02 由 AI 輔助驗收發現，開啟他人訂單時誤顯示「送單成功」，已於 `758b0a7` 修正，AT-34 人工重測通過。

### S11 測試品質與 S12 重構結果

S11 前，既有後端 Jest 測試通過 59/59。核心模組敘述覆蓋率為 27.16%，分支覆蓋率為 17.74%。[CR-006 量測基準](../../changes/CR-006.md#理由)

| 測試組別 | 新增測試 | S11 敘述覆蓋率 | S11 分支覆蓋率 | 重構前 mutation score | 人類重構後 | Agent 重構後 |
|---|---:|---:|---:|---:|---:|---:|
| [Agent 測試](../../backend/test/checkout-quality.spec.ts) | 45 | 83.46% | 80.51% | 65.27% | 65.42% | 66.39% |
| [人類測試](../../backend/test/human/checkout-human.spec.ts) | 7 | 64.96% | 59.74% | 37.30% | 37.43% | 37.22% |

- S11 的 Jest 與 Stryker 原始量測見 [agent 報告](../../backend/test/quality-results/agent/)與[人類報告](../../backend/test/quality-results/human/)。人類撰寫 7 項測試程式。兩組分類沿用使用紀錄。Claude 提供 6 行準備程式、取餐時間函式與部分案例設計建議。
- S12 列出 Long Method、Duplicate Code、Complicated Conditional。PO 選定人類用 IDE 抽出已確認金額的檢查（`1baaee8`），再由 implementer 將 `createOrder` 拆出 5 個私有方法（`9833ab3`），主方法由 109 行減為 22 行。Duplicate Code 留在本次重構範圍外。兩個 commit 只修改 [checkout.ts](../../backend/src/checkout.ts)，兩次重構後建置與全套測試均通過。
- Agent 重構後的 mutation 初次量測有 17 個逾時。逐一重測後，16 個為 Killed，1 個為 Survived。上表使用修正後的結果。[S11、S12 紀錄](../usage-log.md)

### AI 產出與處置

| 來源 | 處置 | 產出與理由 |
|---|---|---|
| [G1](../../reviews/bolt-02-g1.md) | 接受 | 修訂後的計畫將 34 條需求分配到三輪，每條各一次。Prisma 6.12.0 實測執行期漏洞為 0，無須修改程式。測試套件版本符合 NestJS 11 與 Node 20.19 的限制。 |
| G1 | 拒絕 | PO 要求處理漏洞，因此拒絕維持原版本。另拒絕升級至 Prisma 7.10.1 即可解決的判斷，因實測仍有 3 項高風險漏洞。 |
| [G6](../../reviews/bolt-02-g6.md) | 接受 | 修訂後的案例完整涵蓋需求，使用規格值與虛構資料。TEST 的 7 項發現中，4 項可依規格修正，另 3 項涉及未確認行為，PO 採納 UC-01 至 UC-03 的建議並核准 CR-005。 |
| G6 | 退回修訂 | 初版案例有 7 項 TEST findings，其中 3 項因規格尚無唯一預期結果而交由 PO 決定。CR-005 修訂後的案例仍標示舊規格版本，依 G6-01 更正。 |
| [G7](../../reviews/bolt-02-g7.md) | 接受 | 三輪實作、AT-16 與 G7 修正通過 T9。自動化測試符合驗收案例，修訂後預期數值不變。追溯表涵蓋 34 條需求、8 個 SC、50 個 AT 及現行程式模組。 |
| G7 | 接受 | CODE 的 6 項發現指出測試時序、註記、圖片、庫存、菜單與金額問題。F-06 改用單一 BigInt 欄位及十進位字串 API，讓金額來源與型別一致。 |
| G7 | 拒絕 | AT-16 在修正測試後仍失敗，排除只需修改測試的判斷。F-06 初版並存整數與文字欄位，金額來源重複且 API 型別不一，專案也無舊資料相容需求。 |
| G7 | 部分採納 | F-04 保留未編輯的即時庫存。規格未定義明確修改庫存時的衝突處理，因此未採用額外偵測建議。 |
| [S10](../../reviews/bolt-02-uat.md) | 接受 | 截圖與故事操作紀錄經人工複核並簽核。UAT-D02 修正後，人工重測確認不再誤報成功，T9 全數通過。 |
| S10 | 拒絕 | PO 拒絕將 macOS 的 `npm ci` 失敗列為缺陷。支援範圍為 Linux，因此改記為 UAT-N01。 |
| [CR-006](../../changes/CR-006.md) | 接受 | 在 G8 前新增品質量測與重構，以取得期末比較需要的證據。新增 G9 的初步提案已撤回，工作併入 G8。 |
| [S11](../usage-log.md) | 接受 | Agent 交付 45 項 Jest 測試及量測設定，可獨立量測核心模組。Claude 提供人類測試的準備程式與案例建議，並執行兩組量測。 |
| [S12](../usage-log.md) | 接受 | PO 採用 critic 的三項 code smell 清單。原候選 C-1 未列入清單，PO 改選 Complicated Conditional。Agent 重構在縮排修正後獲接受，程式行為維持原樣，全部測試通過。複核採用逐一重測後的 mutation 數字。 |
| S12 | 拒絕 | PO 退回 agent 首次重構交付，因 4 格與原檔 2 格縮排混用，造成額外 diff。Implementer 只修正空白後再次交付。 |

## 各階段執行紀錄

T1 已確認後端 Jest、supertest，前端 Vitest，以及端對端 Playwright 均已安裝，三個專案皆已定義 `npm test`。測試設定由 T8 交付，完整測試由 T9 執行。

T3 共提出 7 項 finding。T4 已依原核准規格修訂 A 組 F-04 至 F-07，並依 CR-005 核准規格處理 B 組 F-01 至 F-03，更新 AT-08、AT-09、AT-13、AT-42 並移除 UC-01 至 UC-03。限定範圍 TEST 審查 A 組 0 項、B 組 0 項。人工已核准 G6，開始第 1 輪。

T5 已交付 FR-01、FR-02、FR-06 至 FR-11、FR-32 及 NFR-01 的第 1 輪實作。前後端建置、Prisma schema 驗證與 client 產生均通過。購物車選項可在瀏覽器新增及編輯，後端已加入選項驗證；購物車 API 仍回傳雛形資料，分頁工作階段保存及跨輪驗收待後續實作。學生查單、停用商家處理既有子訂單、成交快照及拒單庫存返還須待對應輪次完成才能整合驗收。

T5 無需新增套件。人工可為後端加入選用 npm script `"db:seed": "node prisma/seed.js"`。首次建立管理者需設定 `SEED_ADMIN_PASSWORD`，可選擇設定 `SEED_ADMIN_ACCOUNT`。

AT-03 瀏覽器測試發現未登入訪客開啟管理後台時，空的工作階段回應使登入頁無法顯示。T5 修正工作階段回應為有效 JSON，AT-03 瀏覽器重測通過。

T8 已為 50 個 AUTO 案例及 SC-01 至 SC-08 建立自動化測試，無需新增套件或 npm script。第 1 輪驗證通過後端 23 項（含 AT-39 的 4 項）、前端 10 項及 Playwright 6 項。Playwright 共收集 56 項；完整測試執行留待 T9。人工已指示開始第 2 輪，沿用 T8 交付的測試。

T8 補正完成。AT-40 與 AT-41（600000 ms）在使用替代連接埠的隔離環境通過 Playwright。AT-16 已等候購物車更新，限定 Vitest 執行仍顯示有效選擇送出後購物車為空，並出現「每組須選 1 至 1 項」。完整測試執行留待 T9，下一個人工關卡為 G7。

T6 已交付 FR-03 至 FR-05、FR-12 至 FR-15、FR-18 至 FR-21 的第 2 輪實作，包含商家與菜單排序、搜尋與篩選、購物車明細操作與分頁保存、固定減額及購物車金額。無需新增套件或 npm script。FR-13 的商家子訂單備註顯示、FR-21 的訂單結果及查詢金額顯示，須待第 3 輪訂單功能整合。

第 2 輪前後端建置皆通過，後端限定測試 26/26、Vitest 9/10、Playwright 限定測試 16/17（未納入 AT-40）。AT-16 的 Vitest 斷言未等候非同步儲存，AT-41 的重新整理有時早於儲存完成，AT-40 的編輯輔助函式固定比對另一品項的名稱。另以獨立瀏覽器檢查確認逾時邊界、儲存期間逾時、即時庫存、手動模式數量、選項更換、5 MiB 圖片品項與減額計算。既有測試檔案保留，完整測試執行留待 T9。

T7 已交付 FR-16、FR-17、FR-22 至 FR-31、FR-33，並完成 FR-13 的商家子訂單備註和 FR-21 的送單結果及查詢金額畫面。FR-25 以 `OrderConfirmation` 資料表保存送單確認結果，支援回應中斷後重試。不需新增套件或 npm script。既有資料庫在啟動新程式前須使用後端現有的 `npm run db:generate` 及 `npm run db:push`。

第 3 輪前後端建置、Prisma 驗證及後端訂單測試 33/33 通過。因預設後端連接埠已使用，Playwright 使用隔離連接埠及資料庫。限定測試含重測共通過 35/36，最終瀏覽器回歸測試通過 11/11。AT-37 的 `getByText(/總額/)` 同時比對子訂單與整筆訂單總額，查單斷言失敗。Vitest 通過 9/10，AT-16 仍須釐清連續操作與非同步儲存的時序。T9 完整測試等待人工指示，完成後進行 G7 審查所需工作。

AT-16 補正於發送非同步儲存前檢查選項限制。無選項品項可直接加入一份，再視需要調整本次加入的數量及備註。限定 Vitest 及訪客、學生兩個 Playwright 案例皆通過。相關購物車瀏覽器檢查通過 13/14；AT-41 的「最後修改」案例仍在非同步儲存完成前快轉並重新整理，隔離診斷加上儲存完成的等候後通過 2/2。AT-37 僅修正測試，分別斷言子訂單及整筆訂單皆顯示 NT$50，保留送單及付款欄位的檢查；合併補正後限定 Playwright 通過 1/1。完整測試結果見 T9。

T9 初次記錄的版本為 `7955edea54589d884520d85e894b10282b1fce4f`，後端 59/59、前端 10/10、端對端 55/56。唯一失敗為 AT-41「restarts the guest expiry period at the last modification」，當時懷疑重新整理早於編輯儲存完成。G7 補正後，Claude 代人工以 Node 22 重跑 `762b4be1bb215aad59be8b4694494d2dae3ab834`，後端 59/59、前端 10/10、端對端 56/56 全數通過。

T10 的 CODE 審查以已核准文件及 Orchestrator 提供的指定版本程式與測試摘錄為基礎，需求與案例 ID 註記另以全檔掃描核對。AMBIGUOUS 與 INVENTED 各 0 項，以下 6 項待 G7 處置。

- MISSING F-02（NFR-01、FR-32、AT-38）：`frontend/index.html:2` 的需求註記缺少 AT-38。
- CONFLICT F-01（FR-15、AT-41）：`e2e/tests/cart.spec.ts:150–152` 未等待編輯結果儲存便快轉並重新整理。
- CONFLICT F-03（FR-08、AT-13）：`frontend/src/catalog-page.tsx:78–84` 讀取圖片期間可儲存，延後完成的讀取也可能覆蓋較新的選擇或移除。
- CONFLICT F-04（FR-10、FR-24、AT-15、AT-28）：`backend/src/catalog.ts:235–243` 儲存品項時以表單開啟時的庫存值覆蓋現值，可能加回已售出的庫存。
- CONFLICT F-05（FR-04、FR-05、AT-08、AT-42）：`frontend/src/ordering-front.tsx:148–152` 切換商家時會保留前一家的品項，先前的請求也可能稍後覆蓋目前菜單。
- CONFLICT F-06（FR-18、FR-19、FR-24、AT-22、AT-23）：`backend/src/checkout.ts:293` 計算的有效金額可能超出 Prisma `Int` 欄位範圍，送單因無法保存總額而失敗。

T11 已核對 34 項 FR/NFR、8 項 SC 與 50 個 AT。每項需求皆有案例，每個 AT 皆有自動化測試命名對應，沒有孤立案例。`acceptance.md` 的覆蓋索引漏列 FR-10 的 AT-10，追溯表已依案例正文補列。已依 CR-005 為 FR-04、FR-05、FR-08 補上來源。AT-41 已有追溯連結，失敗結果記在 T9。詳見[測試案例追溯](../../specs/001-campus-ordering/traceability.md#測試案例追溯)。

G7 測試補正已完成。F-01 在快轉前及首次重新整理後確認 AT-41 的修改數量與備註，沿用原逾時預期。G7-09 在 `backend/test/tsconfig.json` 啟用 `isolatedModules`。Node 22.23.4 限定驗證通過 AT-41 三次重複執行（3/3）與後端測試（3/3），未再出現 ts-jest 警告。測試補正無需新增套件或 npm script。

G7 程式補正已完成。F-03 等候目前的圖片讀取完成再送出，忽略已被取代的讀取回呼。F-04 保存未修改庫存的品項時沿用資料庫現值。F-05 載入新商家的菜單時清空前一家的品項，僅套用目前菜單或搜尋請求的回應。F-06 以 `BigInt` 精確計算金額，超過 SQLite Prisma `Int` 欄位範圍的金額保存為十進位文字。超過 JavaScript 安全整數範圍的 API 金額以十進位字串傳遞，原有金額可繼續讀取。

G7 補正後在 Node 22 的完整測試通過後端 59/59、前端 10/10、端對端 56/56，前後端建置通過。隔離驗證確認大額送單與明細查詢保有精度，原有資料庫推送新 schema 後仍保留既有金額與庫存。無需新增套件或 npm script。使用中的資料庫須以後端現有 `npm run db:push` 更新欄位，並使用 `npm run db:generate` 重新產生 Prisma Client。

依 G7 審查期間的 PO 決議，F-06 已改以單一 `BigInt` 欄位保存每項金額，移除額外文字欄位及舊資料回退邏輯。後端以 `bigint` 計算，API 與前端以十進位字串表示金額，未設定的固定減額保留 `null`。使用全新的 SQLite 資料庫推送 schema，並重新產生 Prisma Client。SQLite 的 `BigInt` 使用原生 64 位元有號整數範圍。

F-06 修訂後，在 Node 22.23.4 前後端建置均通過。既有測試執行結果為後端 45/59、前端 10/10、端對端 47/56。失敗的金額斷言需由 tester 依讀取方式更新型別，Prisma 直接讀取為 `bigint`，HTTP 金額為字串。AT-20 的資料庫掃描使用 `JSON.stringify`，需先處理含 `bigint` 的資料列。另以隔離資料庫確認高於 JavaScript 安全整數的金額、重新確認、成交快照及訂單查詢均保持精確。停在 G7，測試修訂與後續追溯等待人工指示。

## 平行執行

- T8 於第 1 輪與 T5 平行執行，兩者使用已核准的 `acceptance.md`，並寫入不同位置。
- T7 補正（AT-16）與 T8 補正（AT-37）平行執行，前者修改程式，後者僅修改 AT-37 測試。
- T10 與 T11 可以平行。
- 其他任務循序執行。

## 變更紀錄

| 日期 | 變更 | 確認者 |
|---|---|---|
| 2026-12-06 | 完成 T1，登錄輸入版本與三輪範圍，停在 G1 | BSugarSweet |
| 2026-12-06 | 依 G1-01 至 G1-03 補上截止日期與三輪預定完成日，記錄 G5-06 已於 G1 解決 | BSugarSweet |
