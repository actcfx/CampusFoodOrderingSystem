# AI Usage Log（第三組）

每次使用 agent 後加一列。報告中的一頁 AI Usage Log 從這裡整理。

| 日期 | Bolt / 步驟 | 工具與模型 | Agent | 要求內容（摘要） | 接受的內容 | 拒絕的內容與理由 | 時間（節省 + / 損失 −，分鐘） | 記錄人 |
|---|---|---|---|---|---|---|---|---|
| 2026-10-25 | Bolt 01 / S1 | Claude Opus 5.5 | （非 Codex agent） | 把 PO 的 4 項需求整理成 intent.md 並編號；起草 Bolt 01 計畫與 Bolt 切分建議 | intent.md 的格式與 24 個需求編號（I-1.1 至 I-4.6）；Bolt 01 計畫的任務表 | 「整理協助」那行的說明「只做格式整理與編號，沒有新增需求」，已檢查確認，故刪除；Bolt 切分建議（3 個 Bolt）：G1 改為 1 個 Bolt，見 `reviews/bolt-01-g1.md` R-01 |+20| actcfx |
| 2026-10-25 | Bolt 00 / 初始化 | Claude Opus 5.5 | （非 Codex agent） | 檢查 repo 有哪些檔案不該上 GitHub；對照作業說明確認 Git 規則 | 所有檔案可提交；建議新增 `.gitignore` | 無 |  +5 | actcfx |
| 2026-10-25 | Bolt 00 / 初始化 | Claude Opus 5.5 | （非 Codex agent） | 修改 METHOD.md 第 9 節與計畫範本的輸入來源 | 「訪談筆記」改為 `intent.md`／「PO 原始需求」 | 無 | 0 | actcfx |
| 2026-10-26 | Bolt 00 / 初始化 | Claude Opus 5.5 | （非 Codex agent） | 查 Spec Kit 新版初始化參數；更新 METHOD.md 第 10 節 | `--ai codex --ai-skills` 改為 `--integration codex`；先在暫存資料夾試跑確認不會改到既有檔案 | 無 | +10 | actcfx |
| 2026-10-26 | Bolt 00 / G0 | Codex（gpt-6.1-sol） | 主執行緒（`$speckit-constitution`） | 依 METHOD.md 第 2 節與 AGENTS.md 起草憲章 v0.1.0；依審查意見修訂為 v0.2.0 | 七條核心原則；v0.2.0 的修訂 | 起草任務描述段落（R-01，INVENTED）；只列 agent 的檔案負責表（R-02、R-03）；錯誤的範圍來源（R-04） | +60 | actcfx |
| 2026-10-27 | Bolt 00 / G0 | Claude Opus 5.5 | （非 Codex agent） | 審查憲章草稿；起草 G0 審查紀錄與 v1.0.0 核准版本 | R-01 至 R-05、R-07 至 R-09；審查紀錄格式 | R-06（加入 G0 關卡）：G0 只發生一次，由人類執行，維持與 AGENTS.md 一致。審查紀錄初稿把 AI 提出的意見來源寫成「人類」，已改為「AI（Claude）」 | +30 | actcfx |
| 2026-10-28 | CR-001 / 起草 | Claude Opus 5.5 | （非 Codex agent） | 依期中的要求起草 CR-001；建議技術棧；比較 custom agent 與 Spec Kit implement | CR-001 變更內容與完成條件；技術棧 React + Vite + TypeScript、NestJS、SQLite + Prisma；新增 custom agent `scaffolder`；架構雛形只建立一次 | 無 | +10| actcfx |
| 2026-10-28 | CR-001 / 修訂（方法文件） | Claude Opus 5.5 | （非 Codex agent） | 依 CR-001 修改 METHOD.md、AGENTS.md、`tracer.toml`、計畫範本、`ai/prompts.md`，新增 `scaffolder.toml` | 方法文件的全部修改（`d13ae5a`） |Claude 未經確認就直接修改已核准的憲章：還原，改由 Codex 起草 |+10| actcfx |
| 2026-10-28 | CR-001 / 修訂（憲章） | Codex（gpt-6.1-sol） | 主執行緒（`$speckit-constitution`） | 依 CR-001 修訂憲章為 1.1.0 | 範圍加入架構雛形；S7 流程規則（`087bd88`） | 保留了自稱 "remove before committing" 的 Sync Impact Report：刪除；Status 未更新：補上 CR-001；技術棧、agent、目錄與完成條件寫死在憲章：改為引用 METHOD.md §3.2、§5，避免重複（`da9892b`） | +15| actcfx |
| 2026-10-28 | CR-001 / 審查（憲章） | Claude Opus 5.5 | （非 Codex agent） | 審查 Codex 修訂的憲章 1.1.0 | 三項意見：刪除 Sync Impact Report、更新 Status、細節改為引用 METHOD.md | 無 | +10| actcfx |
| 2026-10-29 | Bolt 01 / G1 | Claude Opus 5.5 | （非 Codex agent） | 依 G1 決定（1 個 Bolt）起草 intent.md 的 I-5 編號、更新計畫範圍與 T13/T14、起草 G1 審查紀錄 | I-5.1、I-5.2 編號；計畫改為單一 Bolt 並新增 T13、T14；G1 審查紀錄 R-01 至 R-05 | R-03 原本建議「延後到 S2 由 elicitor 提問」：PO 已知道「先」的意思（暫定不做），直接說明，改為接受並在 intent.md 補上說明 | +10 | actcfx |
| 2026-11-07 | Bolt 01 / 流程改善 | Claude Opus 5.5 | （非 Codex agent） | 減少人工往返：`ai/prompts.md` S2 改為一張表列出所有問題、S3 的 T4 至 T7 一次執行只停在 G3；新增 `scripts/gate.sh`（填審查紀錄的 hash 與時間）、`scripts/timelog.sh`（工時）、`scripts/redact-transcript.sh`（去敏第一輪，只輸出行號）。PO 決定：除了 Git 寫入、關卡核准、簽名與去敏最後確認以外，這三支腳本由 Claude 執行，包含寫入 Reviewer 負責的 `reviews/` 與本檔。這偏離 METHOD.md §3.2 的檔案負責表 | 全部| 無| +10| actcfx |
| 2026-11-08 | Bolt 01 / S2、G2 | Claude Opus 5.5 | （非 Codex agent） | 把 elicitor 的 `questions.md` 帶回 bolt 分支；整理 24 題一覽表；檢查 PO 回答並提出 G2 findings；依 PO 在對話中的回答填入 `questions.md` 的「G2 補充」；執行 `gate.sh`、`timelog.sh`；起草 G2 審查紀錄；更新計畫 T2、T3 | R-01 至 R-12；`questions.md` 的 G2 補充；G2 審查紀錄草稿；計畫 T2、T3 done | 一開始判斷 S2 還沒開始、提議重跑 elicitor：elicitor 已完成，S2 是在等 PO 回答| ＋5| actcfx |
| 2026-11-09 | Bolt 01 / S3（作廢） | Claude Opus 5.5 | （非 Codex agent；以 Claude subagent 代替 spec_writer、critic） | PO 要求「繼續 S3」；Claude 自行擔任 Orchestrator，派 Claude subagent 起草 `spec.md`、critic 審查三輪、spec_writer 修訂兩輪，並更新計畫 T4–T7 | PO 在過程中的回答（整理為 G3-01 至 G3-14，之後記入 `reviews/bolt-01-g3.md`） | 全部 S3 產出：違反 METHOD.md §3.2，S3 應由 Codex 的 spec_writer、critic 執行；`spec.md` 未進入 repo，計畫 T4–T7 改回 todo（`1c76a51`），S3 由 Codex 重跑。見下方 AI 錯誤案例 | −20 | actcfx |
| 2026-11-09 | Bolt 01 / S3 | Claude Opus 5.5 | （非 Codex agent） | 確認 agent worktree 落後遠端、請人類更新；說明 Codex 需在 agent worktree 啟動（workspace-write 只能寫啟動目錄）；整理 PO 回答筆記；建議 commit 前先處理 `questions.md` 標頭 | 全部 | 無 | +5 | actcfx |
| 2026-11-09 至 2026-11-10 | Bolt 01 / S3 T4–T7 | Codex（gpt-6.1-sol） | 主執行緒、spec_writer、critic | 依 `ai/prompts.md` S3 起草並審查 `spec.md`（輸入 questions.md@db1a766）；依 G3 前 PO 決定與 checklist 審查修訂六次；critic 共七輪：F-01 至 F-08、F-07 至 F-09、F-10 至 F-13、F-14 至 F-15、F-16、F-17、最後一輪無新問題 | `spec.md`（blob `41204bb`，commit `32e10ee`）；A 組 F-01 至 F-04、F-09、F-10、F-14 及 checklist 4 項的修正；B 組依 G3-01 至 G3-26 修訂；F-08、F-15、F-16 及其他 4 項待確認事項列入 Unconfirmed | 無。第一次在主工作目錄啟動時，Codex 判斷無法寫入 agent worktree 而停止（正確行為，非錯誤） | ＋30 | actcfx |
| 2026-11-09 至 2026-11-10 | Bolt 01 / G3 | Claude Opus 5.5 | （非 Codex agent） | 整理 Codex 各輪摘要給 PO；對 B 組提出建議；依 PO 回答起草 `reviews/bolt-01-g3.md`（G3-01 至 G3-26、F-01 至 F-17 處置）；提供每輪給 Codex 的指令；逐項檢查 Reviewer 已勾選的 `checklist.md`；起草 PR 2 內文 | G3 審查紀錄草稿；F-07、F-11、F-12、F-13 的建議（G3-18、G3-20 至 G3-22）；F-17 的建議（G3-25）；用 G3-nn 作為需求來源的記錄方式；checklist 檢查找出的 CHK006、CHK008、CHK016、CHK023 四項問題（交 Codex 修正）；PR 2 內文 | 第一版 G3 表把 PO 原文的錯字照抄並將部分回答寫成轉述：PO 要求改正錯字並逐字引用；「不列出」解讀為隱藏無上架品項的商家：PO 改為列出並放最下面（G3-07）；「停用商家」的意思與 PO 的理解不一致，重新提問後 PO 確認保留並新增刪除品項（G3-23、G3-24）；PR 內文預先勾選「檢查」各項：PO 指出應由核准者勾選，改為不勾 | +20 | actcfx |
| 2026-11-10 | Bolt 01 / 紀錄 | Claude Opus 5.5 | （非 Codex agent） | 匯入交接說明與記憶；依 `~/.codex/sessions` 時間戳補記 S3 的 AI 時間、Claude 重做時間與 G3 審查時間（`scripts/timelog.sh add`）；更新本檔工時表 | S3 AI 22 分鐘、重做 27 分鐘、G3 審查 30 分鐘；PO 回答 G3-nn 的 20 分鐘為 PO 估計 | 未依交接說明在 S3 前後執行 `timelog.sh start/stop`，只能事後由 session 紀錄回推 | +10 | actcfx |
| 2026-11-10 | Bolt 01 / 紀錄 | Claude Opus 5.5 | （非 Codex agent） | 檢查全部專案檔案；PO 同意後修正已簽核的 `reviews/bolt-01-g3.md`「AI 產出的處置」第 3 列 | 第 3 列由「四次修訂（critic 共五輪，最終 blob `92a1b53`）」「G3-01 至 G3-24」改為「六次修訂（critic 共七輪，最終 blob `41204bb`）」「G3-01 至 G3-26」，與第 4 行核准版本一致；待 BSugarSweet 於下一個 PR 確認 | 先前自行撰寫 S4 指令，未使用 `ai/prompts.md`，且會接著執行 S5：PO 指出後改用專案指令 | 0 | actcfx |
| 2026-11-10 | Bolt 01 / 紀錄 | Claude Opus 5.5 | （非 Codex agent） | 修正 `scripts/timelog.sh` 在 Linux 上 stop、status 失敗（`date -r` 為 macOS 寫法）；依 PO 指示直接修改已核准 `spec.md` 的狀態標頭 | `fmt_epoch` 先用 GNU `date -d @N`，失敗再用 BSD `date -r N`，已在暫存 repo 測試 start、status、stop、summary；`spec.md` 狀態由「Draft，待 G3 審查」改為已核准並註明核准版本 `32e10ee`。PO 決定不開 CR：只改標頭、不改需求內容，偏離 METHOD.md §6；spec blob 因此不再是 `41204bb`，核准內容仍以 commit `32e10ee` 為準 | 無 | +5 | actcfx |
| 2026-11-10 | Bolt 01 / S4 | Codex（gpt-6.1-sol 主執行緒；uml_drafter gpt-6-luna） | 主執行緒、uml_drafter | 依 `ai/prompts.md` S4 以 G3 核准版本 `32e10ee` 起草 UML | 7 份 DRAFT PlantUML（用例、領域類別、4 張循序、1 張活動）；計畫 T9（`f14a157`） | 無整份拒絕；問題由 S5 critic 提出，於 G4 處置 | ＋10 | actcfx |
| 2026-11-10 | Bolt 01 / S5 | Codex（gpt-6.1-sol；tracer gpt-6-luna） | 主執行緒、tracer（FULL）、critic（UML） | 依 `ai/prompts.md` S5 平行建立追溯表與審查 UML | `traceability.md`；critic U-F01 至 U-F15（`f06f408`） | tracer 把 FR-23 誤標為 Mapped（G4 R-01） | ＋10 | actcfx |
| 2026-11-10 | Bolt 01 / CR-002 | Codex（gpt-6.1-sol；tracer gpt-6-luna） | 主執行緒、tracer（IMPACT）、spec_writer、critic（SPEC） | 影響分析；依 CR-002 修訂 FR-01、FR-30、FR-32、FR-33 並限定範圍再審 | 影響清單；spec 修訂（`35101cc`），critic 無發現 | 第一次派 spec_writer 失敗：同一 Codex 對話的 agent 執行緒已達上限，改用新對話 | ＋5 | actcfx |
| 2026-11-10 | Bolt 01 / G4 修訂 | Codex（gpt-6.1-sol；uml_drafter、tracer gpt-6-luna） | 主執行緒、uml_drafter、critic（UML）、tracer（FULL） | 依 G4 處置與 CR-002 修訂 UML 兩輪，每輪限定範圍再審並更新追溯表 | 第 1 輪（`12a2a06`）；第 2 輪修正 U2-F01 至 U2-F06；追溯表 11 Mapped、23 Partial、0 Gap | U3-F01（活動圖重試路徑）由 PO 拒絕；critic 因 `shell_tool = false` 只審查 Orchestrator 轉述的摘錄 | ＋10 | actcfx |
| 2026-11-10 | Bolt 01 / S4–G4 | Claude Opus 5.5 | （非 Codex agent） | 填入 `ai/prompts.md` 指令的 hash；預檢 UML；對照 critic 與 tracer 結果；起草 G4 處置建議與審查紀錄、CR-002、CR-002 修訂與 UML 修訂兩輪的 Codex 指令；由 `~/.codex/sessions` 推算 AI 時間 | G4 處置（PO 回答「照你說的」）；R-01、R-02；CR-002 推導規則與商家可見範圍建議；U3-F01 拒絕建議；UML 修訂指令（`ai/prompts.md` 沒有對應指令） | 第一次回答 S4 時自行撰寫指令且會接著執行 S5：PO 指出應使用 `ai/prompts.md` | ＋20 | actcfx |
| 2026-11-11 | Bolt 01 / S7 | Codex（gpt-6.1-sol；scaffolder gpt-6.1-sol medium；tracer gpt-6-luna） | 主執行緒、scaffolder、tracer（CODE） | 依 `ai/prompts.md` S7 以 G4 核准版本 `dee9ffa` 建立架構雛形並補追溯表程式模組欄 | `frontend/`、`backend/`（`66be61d`）：12 個 Prisma model、29 個端點、每檔標註需求 ID；追溯表 34 條需求皆有程式對應 | 29 個端點中 27 個回應 501，未達 METHOD.md §5「可以回傳假資料」（G5-01）；`scaffolder.toml` 寫「may return mock data」，與 METHOD.md 不一致 | ＋30 | actcfx |
| 2026-11-11 | Bolt 01 / S7 重做 | Codex（gpt-6.1-sol） | 主執行緒、scaffolder | 只改 `backend/src/` 回傳值，讓 29 個端點回傳固定假資料 | 29 個端點回傳 200 或 201；金額符合 SC-01、SC-06，彙總狀態只在學生回應（`1d3afee`） | 無 | −4 | actcfx |
| 2026-11-11 | Bolt 01 / S6 | Codex（gpt-6.1-sol） | 主執行緒 | 依 `ai/prompts.md` S6 整理本 Bolt 接受與拒絕的 AI 產出，更新 T12 | 計畫「T12 結案摘要」；指出 `traceability.md` 說明文字過時（G5-08） | 無 | ＋15 | actcfx |
| 2026-11-11 | Bolt 01 / S7–G5 | Claude Opus 5.5 | （非 Codex agent） | 依 METHOD.md §5 檢查架構雛形；起草補假資料指令；開啟並起草 G5 紀錄；查 `npm audit` 來源；說明 Node 22 升級；更正 `traceability.md` 兩處說明；推算 AI 時間 | G5-01 至 G5-08 的發現與建議；補假資料指令；traceability 更正（G5-08） | 建議由 Codex 開網路產生 lock 檔的替代方案：PO 改由人類在本機產生 | ＋20 | actcfx |
| 2026-11-11 | Bolt 01 / S6 transcript | Claude Opus 5.5 | （非 Codex agent） | 依 PO 決定提交 Bolt 01 全部 38 份 Codex session：複製到 `ai/transcripts/raw/bolt-01/`（gitignored），執行 `redact-transcript.sh` 第一輪去敏；依 PO 要求再移除 Codex 系統提示與已連接工具清單 | 修正 `redact-transcript.sh` 兩個問題：待查行超過 50 行時因 pipefail 與 SIGPIPE 靜默中止；電話號碼規則誤換 git hash 內的數字（改為前後不可為十六進位字元）。新增 `scripts/strip-codex-system.py`：移除 base_instructions、工具清單、Codex 的 developer 訊息、world_state、collaboration_mode、帳號 ID 與桌面 app 附加頁面，保留 `.codex/agents/` 的專案指令（29 處）。輸出 17 MB，JSON 皆可解析 | 第一次執行時未發現待查清單為空是腳本中止所致，檢查輸出結尾才發現 | 0 | actcfx |
| 2026-12-03 | Bolt 02 / CR-003、CR-004 | Claude Opus 5.5 | （非 Codex agent） | 依期中標準規劃期末（完成並驗收）進度：起草 CR-003（範圍與方法變更，新增 S8 至 S10、G6 至 G8、`implementer`、`tester`）、CR-004（5 項 Unconfirmed 的建議）；依 CR-003 起草 METHOD.md、AGENTS.md、agent 設定、實作 Bolt 計畫範本與 `ai/prompts.md` 指令 | 12/20 截止的時程；CR-003 已決事項（PO 原文「截止先訂 12/20 剩下 ok」、「全部接受」）；CR-004 U-1 至 U-5 建議（PO 回答「全部接受」） | 第一次在錯誤的環境（另一台電腦、`main` 落後遠端）修改：PO 要求打包並還原，改在本機以匯出的 session 紀錄重建相同內容 | ＋30 | actcfx |
| 2026-12-03 | CR-003 / 修訂（憲章） | Codex（gpt-6.2-sol，high） | 主執行緒（`$speckit-constitution`） | 依 CR-003 第 1 項修訂憲章為 1.2.0 | 範圍加入內部功能實作、自動化測試與人工驗收；停止關卡改為 G1–G8（`f8d9f30`） | 再次加入 Sync Impact Report（與 CR-001 相同）：刪除；Status 未更新，改加「pending approval」行：改寫 Status；未同步計畫範本與實作 Bolt 流程規則：補上（R-03、R-04） | ＋10 | actcfx |
| 2026-12-03 | CR-003 / 憲章審查 | Claude Opus 5.5 | （非 Codex agent） | 審查 Codex 憲章原稿，對照 CR-001 的人類修改；依 PO 同意的 R-01 至 R-04 修改憲章；填寫 CR-003 執行紀錄 | R-01 至 R-04 的發現與修改（PO 回答「commit」表示同意） | 無 | ＋10 | actcfx |
| 2026-12-03 | CR-004 / 影響分析 | Codex（gpt-6.2-sol，high；tracer gpt-6-luna） | 主執行緒、tracer（IMPACT） | 依 `ai/prompts.md`「變更申請」分析 CR-004 五項的影響 | 受影響的需求、UML 元素、追溯列與程式模組；指出 `OrderLine` 缺少品項與扣減數量，U-3、U-5 無法實作 | 未提到故事 3 驗收情境 2 的前提也要修改：Claude 對照 spec 後補上 | ＋15 | actcfx |
| 2026-12-03 | CR-004 / 影響分析對照 | Claude Opus 5.5 | （非 Codex agent） | 將 tracer IMPACT 回報與 CR-004 各項「要修改的需求」逐項對照；填寫 CR-004 影響分析表；撰寫修訂 spec 的 Codex 指令 | 五項需求完全一致；D-1（成交明細記錄品項與扣減數量）、D-2（故事 3 情境 2）由 PO 回答「同意」後列入 CR-004 | 無 | ＋15 | actcfx |
| 2026-12-03 | CR-004 / 修訂（spec） | Codex（gpt-6.2-sol，high；spec_writer、critic gpt-6.1-sol） | 主執行緒、spec_writer、critic（SPEC） | 依 `ai/prompts.md`「修訂 spec 與限定範圍再審」，以 `dee9ffa` 為基準修訂 CR-004 的 U-1 至 U-5、D-1、D-2 | FR-02、FR-06、FR-09、FR-10、FR-11、FR-15、FR-20、FR-26、FR-27、商家、購物車與成交明細實體、故事 3 情境 2；刪除 5 項 Unconfirmed；critic A、B 組皆無 finding | critic 沒有 shell，只審查主執行緒轉述的草稿與摘錄（與 Bolt 01 相同）；指令要求關閉 agent，但 Codex 沒有關閉 agent 的動作 | ＋20 | actcfx |
| 2026-12-03 | CR-004 / 修訂（spec，E-1、E-2） | Codex（gpt-6.2-sol，high；spec_writer gpt-6.1-sol） | 主執行緒、spec_writer | 依 PO 審查決定 E-1、E-2 修訂 spec（指令由 Claude 撰寫，`ai/prompts.md` 沒有對應指令） | 恢復 Unconfirmed 標題；FR-15 與購物車實體的 10 分鐘清空只限未登入購物車 | 無 | ＋5 | actcfx |
| 2026-12-03 | CR-004 / spec 審查 | Claude Opus 5.5 | （非 Codex agent） | 審查 spec_writer 修訂版與 critic 結果；提出 E-1、E-2；撰寫 E-1、E-2 修訂指令（`ai/prompts.md` 沒有對應指令）；記錄 PO 核准 | E-1（保留 Unconfirmed 標題）；E-2 改為「已登入的不清空」後由 spec_writer 修訂 | E-2 原建議「已登入購物車也逾時清空」：PO 拒絕，改為已登入不清空 | ＋10 | actcfx |
| 2026-12-03 | CR-004 / 修訂（UML） | Codex（gpt-6.2-sol，high；uml_drafter gpt-6-luna；critic gpt-6.1-sol；tracer gpt-6-luna） | 主執行緒、uml_drafter、critic（UML）、tracer（FULL） | 依 `ai/prompts.md`「修訂 UML 與限定範圍再審」，以 spec `a80bf1e`、UML `dee9ffa` 修訂七份圖並更新追溯表 | 七份圖依 U-1 至 U-5、D-1、E-2 修訂，移除 `StudentAccount–Cart`，新增 `OrderLine–Item` 與 `deductedStockQuantity`；追溯表 14 Mapped、20 Partial、0 Gap，新增 Test case 欄並保留程式模組欄 | critic F-01（刪除限制寫成取決於扣減量）；Claude 檢查另發現追溯表分隔列少一欄、活動圖寫「inactivity」、刪除檢查查詢 Catalog（見 CR-004 UML 審查） | ＋20 | actcfx |
| 2026-12-03 | CR-004 / 修訂（UML 審查） | Codex（gpt-6.2-sol，high；uml_drafter、tracer gpt-6-luna） | 主執行緒、uml_drafter、tracer | 依 UML 審查 F-01、G-1 至 G-3 修正 UML 與追溯表（指令由 Claude 撰寫，`ai/prompts.md` 沒有對應指令） | 四項修正皆依處置完成，未改動其他內容 | 無 | ＋5 | actcfx |
| 2026-12-03 | CR-004 / UML 審查 | Claude Opus 5.5 | （非 Codex agent） | 審查七份 UML 與追溯表的 diff；整理 critic F-01；提出 G-1 至 G-3；撰寫修正指令（`ai/prompts.md` 沒有對應指令）；記錄 PO 重新核准 | F-01、G-1（追溯表分隔列少一欄）、G-2、G-3 的處置 | 無；sequence-catalog else 分支缺回傳訊息、追溯表開頭說明過時兩項建議不處理 | ＋15 | actcfx |
| 2026-12-04 | Bolt 02 / PR #13 | Claude Opus 5.5 | （非 Codex agent） | 起草 PR #13 說明（含給 Reviewer 的補登事項）；merge 後檢查紀錄，補記本表漏掉的 Claude 各列與工時 | PR 說明 | 漏記：CR-004 期間未依規則為 Claude 每個步驟各記一列，也未更新工時表，merge 後才補上 | 0 | actcfx |
| 2026-12-05 | Bolt 02 / S1 測試工具 | Claude Opus 5.5 | （非 Codex agent） | 查詢測試套件版本與相容性；分析 `npm audit` 結果；檢查三個 `package.json`、lock 檔與 `.gitignore`；整理 S1 的 Codex 指令 | `@nestjs/testing` 改用 11（對應 `@nestjs/core` 11）；Vitest 3.2、jsdom 26（最新版需要 Node 22.12 以上，不符合「Node 20.19 以上」）；不執行 `npm audit fix --force`（會把 Prisma 升到 7 或把 Jest 降級）；發現 `e2e/node_modules` 未被忽略、lock 檔未同步 | 無 | ＋20 | actcfx |
| 2026-12-06 | Bolt 02 / S1 | Codex（gpt-6.2-sol，high） | 主執行緒（Orchestrator） | 依 `ai/prompts.md`「實作 Bolt / S1」以 `TEMPLATE-implementation.md` 建立 `bolt-02-plan.md` | 四項輸入皆為 `a682b91`；三輪涵蓋 34 條需求各一次；G5-03 列入第 1 輪 | 截止日期與各輪預定完成日留白；G5-06 延到 G7 才處置（見 G1 審查） | ＋10 | actcfx |
| 2026-12-06 | Bolt 02 / G1 計畫審查與 G5-06 | Claude Opus 5.5 | （非 Codex agent） | 審查 `bolt-02-plan.md`，提出 H-01 至 H-03；查 Prisma 7 升級指南；在暫存副本實測 Prisma 7.10.1 與 6.12.0 的 `npm audit`、validate、generate、build；開啟並起草 `reviews/bolt-02-g1.md`；撰寫計畫修訂指令（`ai/prompts.md` 沒有對應指令） | H-01、H-02；H-03 選項 A：Prisma 換成 6.12.0，`npm audit --omit=dev` 為 0 個漏洞 | 第一次建議「不升級並接受風險」：PO 改選升到 7；實測後發現原先「升到 7.10.1 可修正」的說法錯誤（`effect` 仍有 3 個 high），已更正，PO 改選 A | ＋30 | actcfx |
| 2026-12-06 | Bolt 02 / G1 計畫修訂 | Codex（gpt-6.2-sol，high） | 主執行緒（Orchestrator） | 依 G1-01 至 G1-03 修訂 `bolt-02-plan.md` | 截止日期 2026-12-20；三輪預定完成日；G5-06 改記為已於 G1 解決；新增一列變更紀錄 | 無 | ＋5 | actcfx |
| 2026-12-06 | Bolt 02 / S8 | Codex（gpt-6.2-sol，high；tester、critic gpt-6.1-sol） | 主執行緒、tester（CASES）、critic（TEST） | 依 `ai/prompts.md`「實作 Bolt / S8」，以 spec `a682b91` 撰寫驗收案例、審查並修訂 A 組 | `acceptance.md`：AT-01 至 AT-50 皆為 AUTO，涵蓋 FR-01 至 FR-33、NFR-01，SC-01 至 SC-08 各有專屬案例；A 組 F-04 至 F-07 已修訂 | B 組 F-01 至 F-03（UC-01 至 UC-03）規格無法產生唯一預期值，待 PO 決定 | ＋60 | actcfx |
| 2026-12-06 | Bolt 02 / S8 審查與 CR-005 | Claude Opus 5.5 | （非 Codex agent） | 檢查 `acceptance.md` 的需求覆蓋、AUTO／MANUAL、密碼與 CR-004 案例；為 B 組 UC-01 至 UC-03 提出建議；建議以 CR 處理並起草 CR-005 | UC-01 至 UC-03 的建議與開 CR-005（PO 回答「ok」「開」） | 無 | ＋20 | actcfx |
| 2026-12-06 | CR-005 / 影響分析 | Codex（gpt-6.2-sol，high；tracer gpt-6-luna） | 主執行緒、tracer（IMPACT） | 依 `ai/prompts.md`「變更申請」分析 CR-005 三項的影響 | FR-04、FR-05、FR-08 與 AT-08、AT-09、AT-13、AT-42；UML 與資料結構不需修改；追溯表三列須加入 CR-005 來源 | 無 | ＋10 | actcfx |
| 2026-12-06 | CR-005 / 修訂（spec） | Codex（gpt-6.2-sol，high；spec_writer、critic gpt-6.1-sol） | 主執行緒、spec_writer、critic（SPEC） | 依 `ai/prompts.md`「修訂 spec 與限定範圍再審」，以 spec `a682b91` 修訂 CR-005 的 V-1 至 V-3 | FR-04（排序）、FR-05（搜尋比對與金額端點）、FR-08（5,242,880 bytes）逐條引用 CR-005；critic A、B 組皆無 finding | 無 | ＋15 | actcfx |
| 2026-12-06 | CR-005 / 修訂（acceptance.md） | Codex（gpt-6.2-sol，high；tester、critic gpt-6.1-sol） | 主執行緒、tester（CASES）、critic（TEST） | 依 spec `880ab49` 更新 AT-08、AT-09、AT-13、AT-42，清空 Unconfirmed（指令由 Claude 撰寫，`ai/prompts.md` 沒有對應指令） | 四個案例依 V-1 至 V-3 修訂（AT-13 測 5,242,879、5,242,880、5,242,881 bytes）；critic A、B 組皆無 finding | 文件開頭的需求基準仍寫 `a682b91`（見 G6-01） | ＋15 | actcfx |
| 2026-12-06 | CR-005 / 審查 | Claude Opus 5.5 | （非 Codex agent） | 對照 tracer、spec_writer、tester 的結果與 CR-005；記錄 PO 核准；撰寫 tester 更新指令；依 PO 指示勾選 CR-005「接受」 | 三次對照皆一致；發現 `acceptance.md` 開頭的需求基準未更新（G6-01） | 無 | ＋15 | actcfx |
| 2026-12-06 | Bolt 02 / G6 修正 | Codex（gpt-6.2-sol，high；tester gpt-6.1-sol） | 主執行緒、tester（CASES） | 依 G6-01 修正 `acceptance.md` 第 4 行（指令由 Claude 撰寫，`ai/prompts.md` 沒有對應指令） | 需求基準改為 `880ab49`，並註明 G1 輸入 `a682b91` | 無 | ＋2 | actcfx |
| 2026-12-06 | Bolt 02 / G6 審查 | Claude Opus 5.5 | （非 Codex agent） | 開啟並起草 `reviews/bolt-02-g6.md`；整理 F-01 至 F-07 與 CR-005 的處置；撰寫 G6-01 修正指令 | G6 紀錄草稿；G6-01 | 無 | ＋15 | actcfx |
| 2026-12-06 | Bolt 02 / G6 結案與 PR | Claude Opus 5.5 | （非 Codex agent） | 關閉 G6 並更新審查版本 hash；記錄 G6 審查時間與工時表 S8、CR-005、G6 三列；記錄 CR-005 的 PO 重新核准；起草 G6 PR 說明 | G6 紀錄、CR-005 結案紀錄、工時表、PR 說明 | 漏記：`44d9f3e` commit 前未加本列，PO 提醒後補上 | ＋10 | actcfx |
| 2026-12-07 | Bolt 02 / PR #18、#19、#20 | Claude Opus 5.5 | （非 Codex agent） | 查出 PR #18 由提出者在 G6 核准前合併；說明 revert 與 force push 的差異、指令與風險；確認 force push 結果與 GitHub「Revert」按鈕留下的分支；確認 PR #19、#20；修正工時表 G6 列並補登 timelog | 改用 force push 讓 `main` 回到 `150cac0`（PO 選擇，由人類執行）；修正工時表 G6 列少一欄 | 第一次建議以 revert 處理：PO 改用 force push。本列原應於 `75f4101` 加入但漏寫，2026-12-09 補上 | ＋15 | actcfx |
| 2026-12-07 | Bolt 02 / S9 第 1 輪 | Codex（gpt-6.2-sol，high；implementer、tester gpt-6.1-sol） | 主執行緒、implementer、tester（TESTS） | 依 `ai/prompts.md`「實作 Bolt / S9」，以 `e939194` 實作 FR-01、FR-02、FR-06 至 FR-11、FR-32、NFR-01，並平行撰寫 AT-01 至 AT-50 的自動化測試 | 後端、前端建置通過；寫入位置皆在允許範圍；無寫死的密碼；新增 `backend/prisma/seed.js` 與 `.env.example` | 後端測試 31 通過、28 失敗，失敗案例皆屬第 2、3 輪需求（AT-06、08、09、22、24、30 至 36、42、46、47、50） | ＋120 | actcfx |
| 2026-12-07 | Bolt 02 / S9 第 1 輪檢查 | Claude Opus 5.5 | （非 Codex agent） | 檢查寫入範圍、密碼與 FR/AT 標註；以臨時虛構密碼環境變數執行後端與前端測試，對照失敗案例與輪次 | 後端 31／59、前端 10／10 通過；失敗案例皆屬後續輪次 | 未執行 E2E（需要啟動前後端） | ＋15 | actcfx |
| 2026-12-08 | Bolt 02 / S9 第 2 輪 | Codex（gpt-6.2-sol，high；implementer gpt-6.1-sol） | 主執行緒、implementer | 依 `ai/prompts.md`「實作 Bolt / S9」實作第 2 輪：FR-03 至 FR-05、FR-12 至 FR-15、FR-18 至 FR-21 | 後端第 2 輪案例全部通過（後端 38／59）；同分頁購物車 `frontend/src/cart.ts` | 前端 AT-16 由通過變失敗；E2E AT-40、AT-41（600000 ms）失敗，Codex 判斷為測試寫法問題，交 tester 修正 | ＋90 | actcfx |
| 2026-12-08 | Bolt 02 / S9 第 2 輪檢查 | Claude Opus 5.5 | （非 Codex agent） | 檢查寫入範圍；以臨時虛構密碼執行後端、前端與 E2E 測試；分析 AT-16、40、41；撰寫 tester 修正指令（`ai/prompts.md` 沒有對應指令） | AT-16 確認為測試未等待畫面更新；建議第 3 輪時平行修正測試（PO 回答「是」） | E2E 在 15 分鐘上限時中止，只跑 39 個；AT-40、AT-41 的原因未驗證 | ＋20 | actcfx |
| 2026-12-09 | Bolt 02 / S9 第 3 輪 | Codex（gpt-6.2-sol，high；implementer、tester gpt-6.1-sol） | 主執行緒、implementer、tester（TESTS） | 依 `ai/prompts.md`「實作 Bolt / S9」實作第 3 輪：FR-16、FR-17、FR-22 至 FR-31、FR-33；tester 平行修正 AT-16、40、41（修正指令由 Claude 撰寫） | 後端 59／59 通過；E2E 53／56；AT-40、AT-41 修正後通過；新增 `OrderConfirmation` 供重試取得原結果 | AT-16（前端與 E2E）仍失敗，判斷為程式問題；AT-37 選擇器同時找到兩個總額 | ＋120 | actcfx |
| 2026-12-09 | Bolt 02 / S9 第 3 輪檢查 | Claude Opus 5.5 | （非 Codex agent） | 檢查寫入範圍；重新產生 Prisma Client；以臨時虛構密碼執行後端、前端與完整 E2E；分析 AT-16、AT-37；關閉第 2 輪 E2E 遺留的測試後端 | AT-16 改判為程式問題（第 2 輪判為測試寫法，判斷不完整）；AT-37 判為測試選擇器問題 | 第 2 輪 E2E 以 `timeout` 中止時未關閉 Playwright 啟動的後端，佔用 port 3000 約 20 小時 | ＋20 | actcfx |
| 2026-12-09 | Bolt 02 / S9 修正 AT-16、AT-37 | Codex（gpt-6.2-sol，high；implementer、tester gpt-6.1-sol） | 主執行緒、implementer、tester（TESTS） | implementer 修正 AT-16（FR-11），tester 修正 AT-37 選擇器（指令由 Claude 撰寫，`ai/prompts.md` 沒有對應指令） | 選項上下限改在非同步儲存前檢查，無選項品項可直接加入；AT-37 分別檢查子訂單總額與整筆訂單總額 | Codex 回報 AT-41 偶爾在修改存檔完成前重新整理 | ＋30 | actcfx |
| 2026-12-09 | Bolt 02 / T9 測試執行 | Claude Opus 5.5 | （非 Codex agent） | 依 PO 選擇（選項 A）代人類執行 T9：Node 22、臨時虛構密碼環境變數，執行後端、前端與完整 E2E，結束後關閉測試伺服器 | 後端 59／59、前端 10／10、E2E 55／56 | AT-41「以最後修改重新計時」失敗（上一輪通過，結果不穩定），列入 G7。T9 計畫執行者為人類，本次由 Claude 代為執行 | ＋20 | actcfx |
| 2026-12-09 | Bolt 02 / S9 審查（T10、T11） | Codex（gpt-6.2-sol，high；critic gpt-6.1-sol；tracer gpt-6-luna） | 主執行緒、critic（CODE）、tracer（TEST） | 依 `ai/prompts.md`「實作 Bolt / S9」第二段，以 `7955ede` 平行執行 critic（CODE）與 tracer（TEST），並記錄 T9 | critic：MISSING 1（F-02）、CONFLICT 5（F-01、F-03 至 F-06）；tracer：34 條需求、8 個 SC、50 個 AT 皆有對應，補上 FR-10→AT-10，FR-04、FR-05、FR-08 加入 CR-005 來源 | critic 只靜態審查主執行緒轉述的摘錄；tracer 未更新追溯表開頭說明，程式模組欄仍為架構雛形的對應 | ＋30 | actcfx |
| 2026-12-09 | Bolt 02 / G7 修正（第 1 次） | Codex（gpt-6.2-sol，high；implementer、tester gpt-6.1-sol） | 主執行緒、implementer、tester（TESTS） | 依 G7 處置修正 F-03 至 F-06、F-01、G7-09（指令由 Claude 撰寫，`ai/prompts.md` 沒有對應指令） | F-03、F-04、F-05、F-01、G7-09 的修正；Codex 回報後端 59／59、前端 10／10、E2E 56／56 | F-06 以 8 個 `…Exact String?` 欄位與原 Int 欄位並存、API 回傳數字或字串：PO 拒絕（選項 A），改為單一 BigInt 欄位 | ＋20 | actcfx |
| 2026-12-09 | Bolt 02 / G7 修正（F-06 第 2 次） | Codex（gpt-6.2-sol，high；implementer gpt-6.1-sol） | 主執行緒、implementer | 依 PO 選項 A，把金額改為每個金額一個 BigInt 欄位（指令由 Claude 撰寫，`ai/prompts.md` 沒有對應指令） | 8 個金額欄位改為 BigInt，刪除 `…Exact` 欄位與舊資料相容邏輯；後端以 bigint 計算，API 與前端一律以十進位字串表示金額 | 未修改測試，既有測試因型態改變而失敗（後端 45／59、E2E 47／56），須交 tester 調整 | ＋15 | actcfx |
| 2026-12-09 | Bolt 02 / G7 測試型態調整 | Codex（gpt-6.2-sol，high；tester gpt-6.1-sol） | 主執行緒、tester（TESTS） | 依 F-06 第 2 次的型態改變，調整 7 個測試檔的金額型態檢查（指令由 Claude 撰寫，`ai/prompts.md` 沒有對應指令） | Prisma 檢查改為 bigint，HTTP 與前端改為十進位字串，AT-20 序列化前轉換 bigint；預期數值與行為不變 | 無 | ＋10 | actcfx |
| 2026-12-09 | Bolt 02 / G7 審查與 T9 重跑 | Claude Opus 5.5 | （非 Codex agent） | 整理 G7 的 10 項處置；撰寫 G7 修正、F-06、tester 與 tracer 指令；檢查 F-06 第 1 次做法；比對 tester 修改前後的數值；代人類重跑 T9 | F-06 改為單一 BigInt 欄位（PO 選項 A）；確認測試數值未變；T9：後端 59／59、前端 10／10、E2E 56／56 | G7 修正第 1 次未計時（PO 補登 30 分鐘）；F-04 未採用 critic「偵測衝突」的建議，因 spec 未定義衝突行為 | ＋30 | actcfx |
| 2026-12-09 | Bolt 02 / G7 再審 | Codex（gpt-6.2-sol，high；tracer gpt-6-luna；critic gpt-6.1-sol） | 主執行緒、tracer（CODE）、critic（CODE，限定範圍） | 以 `762b4be` 更新追溯表程式模組欄與開頭說明，並再審 F-01、F-03 至 F-06、G7-09（指令由 Claude 撰寫，`ai/prompts.md` 沒有對應指令） | 追溯表：34 條需求皆對應目前程式，所有程式模組皆有需求 ID；F-01、F-03、F-04、F-05、G7-09 已解決 | F-06 部分解決：確認後總額超過 SQLite 有號 64 位元上限時回傳 HTTP 500（交易回復，不建立訂單） | ＋15 | actcfx |
| 2026-12-09 | Bolt 02 / G7 紀錄與結案 | Claude Opus 5.5 | （非 Codex agent） | 開啟並起草 G7 紀錄；紀錄被刪除後依 PO 要求重新產生並保留原開始時間；檢查人類修改並依 PO 同意還原 `index.html` 的自動格式化；關閉 G7（結束時間記為 PO 說「結束」的 20:28）；記錄工時表 S9、G7 各列；起草 G7 PR 說明（含給 Reviewer 的補登事項） | G7 紀錄、工時表與 PR 說明 | `gate.sh close` 須先 commit 審查對象，自動填入的結束時間 20:29 改回 20:28 | ＋15 | actcfx |
| 2026-12-14 | Bolt 02 / G7 合併檢查與 S10 準備 | Claude Opus 5.5 | （非 Codex agent） | 檢查 PR #21、#22 的合併與 BSugarSweet 的紀錄；補登 BSugarSweet 的 G7 時間；依 `acceptance.md` 的 50 個案例起草 `reviews/bolt-02-uat.md`；在 TickTick 勾選 G7 | UAT 紀錄範本（建議分工 AT-01 至 25、AT-26 至 50） | 發現 `34c8aa2` 未 push、未進入 PR #21，同步後保留 | ＋15（待確認） | actcfx |
| 2026-12-18 | Bolt 02 / S10 AI 輔助驗收 | Codex（另一台 macOS 電腦，gpt-6.2-sol，high；tester gpt-6.1-sol） | 主執行緒、tester | 依 PO 決定以 Playwright 執行 AT-01 至 AT-50 並截圖，再以 computer use 重跑四個使用者故事（指令由 Claude 撰寫，`ai/prompts.md` 沒有對應指令） | 40 通過、0 失敗、10 個未以畫面完整執行（由自動化測試涵蓋）；182 張截圖；computer use 發現 UAT-D02 | computer use 登入時使用輔助腳本；偏離 METHOD.md §5.3（由 AI 操作） | ＋180 | actcfx |
| 2026-12-18 | Bolt 02 / S10 缺陷修正 | Codex（gpt-6.2-sol，high；implementer gpt-6.1-sol） | 主執行緒、implementer | 依 `ai/prompts.md`「S10 人工驗收的缺陷修正」修正 UAT-D02 | 結果頁只在訂單成功載入時顯示「送單成功」 | 修改的那一行縮排與前後不一致（未處理） | ＋10 | actcfx |
| 2026-12-18 | Bolt 02 / S10 整理與 T9 | Claude Opus 5.5 | （非 Codex agent） | 規劃 AI 輔助驗收與指令；處理 macOS 安裝與 push 問題；讀取 Codex 報告與證據並檢查密碼；整理 UAT 紀錄與缺陷；代人類跑 T9（後端 59／59、前端 10／10、E2E 56／56） | UAT 紀錄、UAT-D01（延後）、UAT-D02（修正）、UAT-N01、N02 | S10 計時從 12/14 18:11 未停止，PO 決定作廢後重新計時；建議把 macOS 上 `npm ci` 失敗記為缺陷：PO 決定只支援 Linux，改記為 UAT-N01 | ＋30 | actcfx |
| 2026-12-18 | Bolt 02 / README | Claude Opus 5.5 | （非 Codex agent） | 依 PO 要求撰寫專案根目錄的 `README.md`：支援環境、安裝、資料庫與管理者、啟動、port 被佔用時的做法、測試與文件索引 | `README.md` | 無 | ＋20 | actcfx |
| 2026-12-18 | Bolt 02 / S10 結案與 PR | Claude Opus 5.5 | （非 Codex agent） | 協助 actcfx 啟動系統（修正 Vite 設定路徑、資料庫與手機連線）；指出 AT-34 重測網址缺少 `?result=1`；記錄截圖審查、故事 1 與 AT-34 重測結果；修正 README 的路徑寫法；記錄工時表 S10；起草 S10 PR 說明 | UAT 紀錄、README、工時表與 PR 說明 | 先前 README 與指令以 `$(pwd)` 產生設定檔，在 `backend` 執行時路徑錯誤，已改用 `git rev-parse --show-toplevel` | ＋20 | actcfx |
| 2026-12-20 | Bolt 02 / S6 結案摘要 | Codex（gpt-6.2-sol，high） | 主執行緒（Orchestrator） | 依 `ai/prompts.md`「實作 Bolt / S6」整理接受與拒絕的 AI 產出與實作指標，更新 T1 至 T13 | 計畫的結案摘要與指標（50 個驗收案例、125 個自動化測試、通過率 100%、critic CODE 6 項、UAT 缺陷 2 項） | 無 | ＋15 | actcfx |

## AI 錯誤案例

- 日期與步驟：2026-10-26，Bolt 00 / G0
- Agent 與模型：Codex 主執行緒（gpt-6.1-sol），`$speckit-constitution`
- AI 產出了什麼：憲章 v0.1.0 的「Scope and File Ownership」段落寫入 "This constitution draft is written only to … No Bolt plan or other artifact is created by this task"，並把範圍來源寫成 "user-specified scope"
- 為什麼是錯的：第一段是 agent 描述自己這次的任務，不是專案規則，核准後內容即失效；範圍其實定義在 METHOD.md 開頭，來源寫錯
- 誰發現、如何發現：Claude 審查草稿時提出（R-01、R-04），PO 確認
- 處置：接受意見，由 Codex 修訂為 v0.2.0 時刪除該段並改正來源

- 日期與步驟：2026-11-09，Bolt 01 / S3
- Agent 與模型：Claude Opus 5.5（Claude Code，非 Codex agent）
- AI 產出了什麼：PO 說「繼續 S3」，Claude 自行擔任 Orchestrator，派 Claude subagent 扮演 spec_writer 與 critic，產出 `spec.md`（FR-01 至 FR-57）與三輪審查
- 為什麼是錯的：METHOD.md §3.2 規定 Orchestrator 是 Codex 主執行緒，spec_writer、critic 是 `.codex/agents/` 定義的 Codex subagent。用 Claude 代跑會讓 S3 不是本組方法的產出，也讓三組比較的紀錄失真
- 誰發現、如何發現：PO 在 Claude 停在 G3 時指出「你直接開 subagent 那不是沒有 codex 什麼事了」
- 處置：產出作廢，`spec.md` 移出 repo；計畫 T4–T7 改回 todo（`1c76a51`）；S3 由人類在 agent worktree 啟動 Codex 重跑。PO 過程中的回答保留，於 G3 記為 G3-nn

## 工時

| Bolt | 步驟 | 人類撰寫 | 人類審查 | AI 執行 | 重做 |
|---|---|---|---|---|---|
| 00 | G0 憲章 | 15| 60（actcfx）＋ 48（BSugarSweet） | 2 | 5 |
| CR-001 | 範圍變更（方法文件與憲章 1.1.0） | 10 | 10（actcfx）＋ 15（BSugarSweet） | 1 | 1 |
| 01 | G1 範圍與輸入 | 10 | 10（actcfx）＋ 5（BSugarSweet） | 2 | 0 |
| 01 | G2 澄清問題 | 10 | 21（actcfx）＋ 14（BSugarSweet） | 1 | 0 |
| 01 | S3 需求起草與審查 | 0 | 0 | 22 | 27（Claude 誤代跑 S3，AI 時間） |
| 01 | G3 核准需求 | 0 | 50（actcfx）＋ 55（BSugarSweet） | 0 | 0 |
| 01 | S4 建立 UML | 0 | 0 | 5 | 0 |
| 01 | S5 追溯與 UML 審查 | 0 | 0 | 6 | 0 |
| 01 | CR-002 學生登入與彙總狀態 | 0 | 未記錄（PO 釐清含在 G4 審查時間內） | 4 | 0 |
| 01 | G4 核准 UML（含兩輪修訂） | 0 | 43（actcfx）＋ 28（BSugarSweet） | 12 | 0 |
| 01 | S7 架構雛形 | 0 | 0 | 15 | 4（補假資料，AI 時間） |
| 01 | S6 結案摘要 | 0 | 0 | 3 | 0 |
| 01 | G5 結案審查 | 0 | 47（actcfx）＋ 54（BSugarSweet） | 0 | 0 |
| 02 | CR-003 方法與憲章 | 0 | 20（actcfx）+ 30 (BSugarSweet)  | 1 | 0 |
| 02 | CR-004 五項 Unconfirmed | 0 | 15（actcfx） + 15 (BSugarSweet) | 23（含依審查修正 4） | 0 |
| 02 | S1 工作計畫 | 0 | 0 | 2 | 0 |
| 02 | G1 核准範圍與輸入 | 0 | 6（actcfx）+ 20 (BSugarSweet) | 20 | 0 |
| 02 | S8 驗收案例 | 0 | 10（actcfx） | 20 | 0 |
| 02 | CR-005 搜尋、排序與圖片上限 | 0 | 15（actcfx） | 22 | 0 |
| 02 | G6 核准驗收案例 | 0 | 7（actcfx）＋ 10（BSugarSweet） | 2 | 0 |
| 02 | S9 第 1 輪 | 0 | 0 | 28 | 0 |
| 02 | S9 第 2 輪 | 0 | 0 | 22 | 0 |
| 02 | S9 第 3 輪 | 0 | 0 | 12 | 0 |
| 02 | S9 修正 AT-16、AT-37 | 0 | 0 | 11 | 0 |
| 02 | S9 審查（T10、T11） | 0 | 0 | 34 | 0 |
| 02 | G7 核准程式與測試結果 | 0 | 6（actcfx）；20 (BSugarSweet)  | 47（含依審查修正，其中 30 分鐘為 PO 補登） | 0 |
| 02 | S10 人工驗收（AI 輔助） | 0 | 65（actcfx）; 23 (BSugarSweet) | 29（Codex 驗收 27＋修正 UAT-D02 2） | 0 |
