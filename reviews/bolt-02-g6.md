# Bolt 02 — Gate G6 審查紀錄

- 關卡：G6（核准驗收案例）
- 審查對象與版本（commit hash）：`specs/001-campus-ordering/acceptance.md`（`e9391946a373bd09a6d1de4caa7ea63b2830ac01`）
- 審查人：actcfx
- 核准人：BSugarSweet
- 開始時間：2026/12/06 21:05
- 結束時間：2026/12/06 21:12

## 審查結果

> 本紀錄由 AI（Claude Opus 5.5）起草，處置欄為 PO 在對話中的決定（2026-12-06）。核准欄與簽名由人類填寫。F-01 至 F-07 的類型未列於 Orchestrator 的摘要，以「—」表示。

審查範圍：S8（T2 至 T4）產生的 `acceptance.md`，以及依 CR-005 修訂的 AT-08、AT-09、AT-13、AT-42。50 個案例皆為 AUTO；FR-01 至 FR-33、NFR-01 均至少有一個案例，SC-01 至 SC-08 各有專屬案例（AT-43 至 AT-50）。

| Finding / 項目 | 來源（critic / 人類） | 類型 | 處置（接受 / 拒絕 / 延後） | 理由 |
|---|---|---|---|---|
| F-01 圖片上限 5 MB 的位元組數未定義（UC-01） | critic（TEST）B 組 | — | 接受，以 CR-005 V-1 處理 | spec FR-08 改為 5,242,880 bytes（`880ab49`），AT-13 改測 5,242,879、5,242,880、5,242,881 bytes（`3d0c035`） |
| F-02 菜單預設排序未定義（UC-02） | critic（TEST）B 組 | — | 接受，以 CR-005 V-2 處理 | spec FR-04 改為分類名稱、品項名稱升冪，Unicode 字碼順序，未分類最後；AT-08 已更新 |
| F-03 搜尋比對與金額端點未定義（UC-03） | critic（TEST）B 組 | — | 接受，以 CR-005 V-3 處理 | spec FR-05 改為去除頭尾空白、部分比對、英文不分大小寫、金額含兩端；AT-09、AT-42 已更新 |
| F-04 AT-09 搜尋案例 | critic（TEST）A 組 | — | 接受 | tester 改用完整同名資料，並明列價格排序與基礎單價篩選結果 |
| F-05 AT-14 分類數量 | critic（TEST）A 組 | — | 接受 | tester 加入同時指定兩個分類的嘗試，查核至多一個分類 |
| F-06 AT-20 登入沿用購物車 | critic（TEST）A 組 | — | 接受 | tester 改用兩個獨立購物車，驗收登入後只沿用同分頁購物車、不合併 |
| F-07 AT-27 減額變動須再確認 | critic（TEST）A 組 | — | 接受 | tester 加入實際折扣與總額不變、但設定值改變時仍須再確認的情況 |
| G6-01 `acceptance.md` 開頭的需求基準仍為 `a682b91` | AI（Claude） | CONFLICT | 接受 | 4 個案例已依 `880ab49` 修訂，開頭須改為 `880ab49`（CR-005 後）。由 tester 修訂 |

## AI 產出的處置

| AI 產出 | 接受或拒絕 | 理由 |
|---|---|---|
| Codex tester 的 `acceptance.md`（S8 原稿 `578030a`，CR-005 修訂 `3d0c035`） | 接受，依 G6-01 修訂 | 需求覆蓋完整，案例只使用 spec 的值與虛構資料，密碼只寫環境變數名稱 |
| Codex critic（TEST）的 F-01 至 F-07 | 接受 | A 組由 tester 修訂；B 組以 CR-005 處理 |
| Claude 對 UC-01 至 UC-03 的建議與開 CR-005 的建議 | 接受 | PO 回答「ok」「開」 |

## 決定

- [x] 核准，可以進入下一步
- [ ] 退回，需要修訂（寫明要修訂的項目）

核准人簽名與日期：BSugarSweet 2026/12/7
