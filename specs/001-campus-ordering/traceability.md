# Bolt 01 需求追溯表

- **模式** FULL（CR-004 修訂草稿，等待 critic 審查與 PO 重新核准）
- **規格基準** PO 核准的 CR-004 版本 `specs/001-campus-ordering/spec.md` @ `a80bf1ed2147efbce5bd9c5546bc43313c9ec5ae`
- **UML 基準** `specs/001-campus-ordering/uml/` @ `dee9ffa9afed681cf0d4eec9da627e7b0dcc49fb` 加 CR-004 草稿修訂（尚未提交）
- **程式模組欄** 保留前一輪 CODE 對架構雛形的對應，基準為 UML `dee9ffa9afed681cf0d4eec9da627e7b0dcc49fb`、scaffold `66be61d`、mock responses `1d3afee`；本次 FULL 未重新評估程式模組。
- **測試案例欄** 依已核准 `acceptance.md` @ `e9391946a373bd09a6d1de4caa7ea63b2830ac01` 填入 AT-nn。括號標示 AT 是否在自動化測試檔案中出現。
- **狀態說明** Mapped 表示有對應且圖中至少描述主要結構或流程。Partial 表示圖中只有廣義步驟、屬性或需求 ID 註記，未表達全部規則。Gap 表示找不到能表達該需求的 UML 元素。

| Source | Requirement ID | UML element | Code module（前次 CODE 基準） | Test case | Status |
|---|---|---|---|---|---|
| Q-01, Q-20, Q-24, G3-06, G3-15, CR-002 | FR-01 | UC_Register、UC_Login（use-cases.puml）；學生註冊與登入序列（sequence-order.puml）；StudentAccount（domain-class.puml） | `backend/src/accounts.ts` (StudentAccount, UC_Register, UC_Login); `backend/prisma/schema.prisma` (StudentAccount); `frontend/src/app.tsx` (registration/sign-in screens) | AT-01 (AUTO)、AT-02 (AUTO)、AT-25 (AUTO) | Mapped |
| Q-01 (R-05, R-09, R-10), Q-03 (R-07), G3-06, CR-004 (U-2, U-4) | FR-02 | UC_Merchants, UC_Admins, UC_Login (use-cases.puml); merchant fields, required/unique validation, credential handoff, administrator create/edit/deactivate flows (sequence-admin.puml); Merchant, MerchantAccount, AdministratorAccount (domain-class.puml); deactivated merchant read-only behavior (sequence-catalog.puml, sequence-suborders.puml) | `backend/src/accounts.ts` (account management/sign-in contracts); `backend/prisma/schema.prisma` (account and merchant models); `frontend/src/app.tsx` (role sign-in screens) | AT-03 (AUTO)、AT-04 (AUTO)、AT-05 (AUTO)、AT-32 (AUTO) | Mapped |
| I-1.1, Q-01, Q-02 (R-09), G3-07, G3-09, G3-21, G3-25 | FR-03 | UC_Browse (use-cases.puml); Visitor/System/Catalog browse active merchants (sequence-order.puml); Browse active merchants step (activity-order.puml); Merchant (domain-class.puml) | `backend/src/catalog.ts` (merchant listing); `backend/prisma/schema.prisma` (Merchant); `frontend/src/app.tsx` (browse screen); `backend/src/app.module.ts`, `backend/src/main.ts` (system bootstrap) | AT-06 (AUTO)、AT-07 (AUTO)、AT-32 (AUTO) | Partial |
| I-1.2, Q-01, Q-02 (R-06), Q-04, G3-09, G3-11, G3-21, CR-005 | FR-04 | UC_Browse (use-cases.puml); Visitor/System/Catalog browse menu (sequence-order.puml); Merchant, Item (domain-class.puml) | `backend/src/catalog.ts` (menu query); `backend/prisma/schema.prisma` (Merchant, Item) | AT-07 (AUTO)、AT-08 (AUTO)、AT-32 (AUTO) | Partial |
| Q-02 (R-06), Q-05, G3-08, G3-10, G3-21, G3-26, CR-005 | FR-05 | UC_Search (use-cases.puml); Search/filter catalog step (activity-order.puml); System/Catalog search results (sequence-order.puml) | `backend/src/catalog.ts` (search/filter query) | AT-09 (AUTO)、AT-32 (AUTO)、AT-42 (AUTO) | Partial |
| I-2.1–I-2.3, Q-06, Q-19, G3-17, G3-21, G3-23, G3-24, CR-004 (U-4, U-5, D-1) | FR-06 | UC_Catalog (use-cases.puml); create/edit/take down/relist/delete and pending-suborder deletion guard (sequence-catalog.puml); Merchant.active, Item, OrderLine–Item association (domain-class.puml); pending-suborder reference (sequence-suborders.puml) | `backend/src/catalog.ts` (catalog management); `backend/prisma/schema.prisma` (Merchant, Item) | AT-10 (AUTO)、AT-11 (AUTO)、AT-32 (AUTO)、AT-33 (AUTO)、AT-39 (AUTO) | Mapped |
| I-2.4, I-2.6, Q-03 (R-11) | FR-07 | Item.name, Item.basePrice (domain-class.puml); create/edit own item (sequence-catalog.puml) | `backend/src/catalog.ts` (ItemDetails); `backend/prisma/schema.prisma` (Item) | AT-12 (AUTO)、AT-22 (AUTO) | Partial |
| I-2.5, Q-04, CR-005 | FR-08 | Item.image (domain-class.puml); create/edit item (sequence-catalog.puml) | `backend/src/catalog.ts` (ItemImageUpload, ItemDetails); `backend/prisma/schema.prisma` (Item.image) | AT-13 (AUTO) | Partial |
| I-2.7, Q-05, G3-01, CR-004 (U-4) | FR-09 | Category; Merchant–Category and Category–Item associations (domain-class.puml); category management, deletion to 未分類, inactive merchant read-only branch (sequence-catalog.puml) | `backend/src/catalog.ts` (category management); `backend/prisma/schema.prisma` (Category, Merchant, Item) | AT-14 (AUTO)、AT-32 (AUTO)、AT-42 (AUTO) | Mapped |
| I-2.8, Q-03 (R-04), Q-07, CR-004 (U-3) | FR-10 | Item.inventoryMode, stockQuantity, manuallySoldOut (domain-class.puml); inventory check/deduct (sequence-order.puml, activity-order.puml); current-mode rejection decision (sequence-suborders.puml) | `backend/src/catalog.ts` (InventorySettings); `backend/src/checkout.ts` (Inventory contract); `backend/prisma/schema.prisma` (Item inventory fields) | AT-10 (AUTO)、AT-15 (AUTO)、AT-31 (AUTO)、AT-32 (AUTO) | Partial |
| I-3.3, I-4.3, Q-09, Q-15, G3-03, G3-17, CR-004 (U-4) | FR-11 | OptionGroup, CustomOption and associations (domain-class.puml); valid option selection (sequence-order.puml, activity-order.puml); inactive merchant read-only branch (sequence-catalog.puml) | `backend/src/catalog.ts` (option group/item contracts); `backend/src/checkout.ts` (CartLine selection); `backend/prisma/schema.prisma` (OptionGroup, CustomOption) | AT-11 (AUTO)、AT-16 (AUTO)、AT-32 (AUTO) | Partial |
| I-1.3, I-3.1, I-3.2, Q-07, Q-08, Q-10, G3-03, G3-04 | FR-12 | UC_Cart (use-cases.puml); Visitor adds item (sequence-order.puml); select available items/add to cart (activity-order.puml); CartLine.quantity (domain-class.puml) | `backend/src/checkout.ts` (Cart, CartLine); `frontend/src/app.tsx` (cart screen) | AT-17 (AUTO)、AT-19 (AUTO)、AT-40 (AUTO)、AT-49 (AUTO) | Partial |
| I-3.4, Q-11, Q-13, Q-24 | FR-13 | CartLine.note, OrderLine.note (domain-class.puml); Visitor adds item with note (sequence-order.puml) | `backend/src/checkout.ts` (CartLine note); `backend/src/suborders.ts` (OrderLine note view); `backend/prisma/schema.prisma` (OrderLine.note) | AT-18 (AUTO)、AT-33 (AUTO) | Partial |
| I-1.3, Q-10, Q-11, Q-14, G3-03, G3-05, G3-20 | FR-14 | UC_Cart (use-cases.puml); edit quantities/options/notes (activity-order.puml); CartLine (domain-class.puml) | `backend/src/checkout.ts` (cart edit contract) | AT-19 (AUTO)、AT-40 (AUTO)、AT-49 (AUTO) | Partial |
| Q-14, G3-03, CR-004 (U-1, E-2) | FR-15 | Cart storage and timeout constraints (domain-class.puml); UC_Cart (use-cases.puml); cart session storage, 10-minute unauthenticated expiry, same-cart sign-in continuity without timeout clearing or merging (sequence-order.puml, activity-order.puml) | `backend/src/checkout.ts` (prior scaffold Cart contract; browser session storage and expiry behavior were not implemented in that scaffold) | AT-20 (AUTO)、AT-41 (AUTO) | Mapped |
| I-1.4, Q-13 (R-03, R-12), Q-20 | FR-16 | UC_Submit (use-cases.puml); create parent order and merchant suborders (sequence-order.puml); Order–Suborder relationship (domain-class.puml) | `backend/src/checkout.ts` (order submission); `backend/prisma/schema.prisma` (Order, Suborder) | AT-23 (AUTO)、AT-44 (AUTO) | Mapped |
| I-3.5, Q-12, Q-13 (R-12) | FR-17 | Set pickup time per merchant suborder (activity-order.puml); sequence-order.puml explicitly validates each pickup time as same-day and future in Asia/Taipei; Suborder.pickupTime (domain-class.puml) | `backend/src/checkout.ts` (pickup time submission contract); `backend/src/suborders.ts` (pickup time query); `backend/prisma/schema.prisma` (Suborder.pickupTime) | AT-21 (AUTO)、AT-26 (AUTO)、AT-44 (AUTO) | Mapped |
| I-4.6, Q-15 | FR-18 | System boundary note states integer New Taiwan dollar amounts (use-cases.puml) | `backend/src/catalog.ts` (integer price contracts); `backend/src/checkout.ts` (amount breakdown); `backend/src/suborders.ts` (amount views); `backend/prisma/schema.prisma` (integer price/amount fields); `frontend/src/app.tsx` (amount display) | AT-22 (AUTO)、AT-23 (AUTO)、AT-43 (AUTO) | Partial |
| I-4.1–I-4.3, I-4.6, Q-13 (R-12), Q-16 | FR-19 | OrderLine/SelectedOption snapshots and Suborder totals (domain-class.puml); UC_Discount references FR-19–FR-21 formulas (use-cases.puml); no explicit calculation steps | `backend/src/checkout.ts` (amount breakdown); `backend/src/suborders.ts` (amount and snapshot views); `backend/prisma/schema.prisma` (order line and total models) | AT-23 (AUTO)、AT-43 (AUTO) | Partial |
| I-4.4, I-4.6, Q-13 (R-12), Q-17 (R-08), G3-02, G3-18, CR-004 (U-4) | FR-20 | Merchant.fixedDiscount, Suborder.discount (domain-class.puml); UC_Discount and fixed-discount setting/editing (use-cases.puml, sequence-catalog.puml); inactive merchant read-only branch (sequence-catalog.puml) | `backend/src/catalog.ts` (fixed discount contract); `backend/src/checkout.ts` (effective discount amount contract); `backend/src/suborders.ts` (stored discount view); `backend/prisma/schema.prisma` (fixedDiscount, discount) | AT-24 (AUTO)、AT-27 (AUTO)、AT-32 (AUTO)、AT-44 (AUTO)、AT-47 (AUTO)、AT-48 (AUTO)、AT-50 (AUTO) | Partial |
| I-4.1–I-4.6, Q-13 (R-03, R-12), Q-16–Q-18, G3-12, G3-18 | FR-21 | Order.total, Suborder.discount/total (domain-class.puml); UC_Discount references formulas in FR-19–FR-21; fixed discount behavior and stored totals (use-cases.puml, sequence-catalog.puml); display amounts in order query (sequence-suborders.puml) | `backend/src/checkout.ts` (amount breakdown); `backend/src/suborders.ts` (order amount view); `backend/prisma/schema.prisma` (Order, Suborder totals); `frontend/src/app.tsx` (total display) | AT-23 (AUTO)、AT-35 (AUTO)、AT-37 (AUTO)、AT-46 (AUTO)、AT-48 (AUTO) | Partial |
| I-1.4, Q-08, Q-12, Q-19, G3-21, G3-24 | FR-22 | Revalidate merchants/items/options/stock/time (sequence-order.puml, activity-order.puml); broad validation-failure branch | `backend/src/checkout.ts` (revalidation and Inventory contracts); `backend/src/catalog.ts` (catalog query contracts); `backend/prisma/schema.prisma` (catalog/stock models) | AT-26 (AUTO)、AT-32 (AUTO) | Partial |
| I-4.6, Q-09, Q-19, G3-02 | FR-23 | sequence-order.puml guard names base price, selected option surcharge, and fixed discount changes; activity-order.puml shows reconfirmation decision | `backend/src/checkout.ts` (amount-change/reconfirmation contract) | AT-27 (AUTO) | Mapped |
| I-1.4, Q-01, Q-08, Q-10, Q-11, Q-13, Q-14, Q-20, G3-03 | FR-24 | UC_Submit (use-cases.puml); create order/deduct stock (sequence-order.puml); main ordering activity (activity-order.puml) | `backend/src/checkout.ts` (atomic order/stock operation contract); `backend/prisma/schema.prisma` (Order/Suborder models); `backend/src/app.module.ts`, `backend/src/main.ts` (API bootstrap) | AT-25 (AUTO)、AT-26 (AUTO)、AT-28 (AUTO)、AT-44 (AUTO) | Partial |
| I-1.4, I-1.5, Q-13, Q-21 | FR-25 | sequence-order.puml returns the first attempt result on retry, branches for first-attempt success or failure, returns parent ID only on success, and prevents another deduction; activity-order.puml shows retry only after atomic-operation outcomes, not after the earlier validation-failure branch | `backend/src/checkout.ts` (confirmation ID and retry result contracts) | AT-29 (AUTO)、AT-45 (AUTO) | Partial |
| I-1.5, Q-13 (R-12), Q-22, G3-21, CR-004 (U-4) | FR-26 | UC_Suborders (use-cases.puml); initial 待接單, valid transitions, terminal states and inactive merchant access to existing nonterminal suborders (sequence-suborders.puml); Merchant.active and Suborder.status (domain-class.puml) | `backend/src/suborders.ts` (status update and merchant query); `backend/prisma/schema.prisma` (SuborderStatus, Suborder) | AT-30 (AUTO)、AT-31 (AUTO)、AT-32 (AUTO)、AT-44 (AUTO)、AT-46 (AUTO) | Mapped |
| Q-07, Q-08, Q-13 (R-12), Q-22, G3-19, CR-004 (U-3, U-5, D-1) | FR-27 | Item inventory fields and OrderLine.deductedStockQuantity with OrderLine–Item association (domain-class.puml); record deducted quantity at submission (sequence-order.puml, activity-order.puml); rejection restores recorded quantity only in current quantity mode (sequence-suborders.puml); permanent deletion guard for pending suborders (sequence-catalog.puml) | `backend/src/checkout.ts` (Inventory restoration contract); `backend/src/suborders.ts` (rejection/status contract); `backend/prisma/schema.prisma` (stock and Suborder models) | AT-31 (AUTO)、AT-39 (AUTO) | Mapped |
| Q-13 (R-03, R-12), Q-23, G3-02, G3-12, CR-004 (D-1) | FR-28 | OrderLine and SelectedOption snapshots, OrderLine.item reference and deductedStockQuantity (domain-class.puml); order snapshot preservation note (sequence-catalog.puml) | `backend/src/catalog.ts` (catalog changes); `backend/src/checkout.ts` (order snapshot/amount contracts); `backend/src/suborders.ts` (snapshot read model); `backend/prisma/schema.prisma` (snapshot fields) | AT-33 (AUTO)、AT-47 (AUTO) | Partial |
| I-1.5, Q-13 (R-12), Q-24 | FR-29 | UC_ViewOrder/UC_Suborders (use-cases.puml); own suborders and own order details (sequence-suborders.puml) | `backend/src/suborders.ts` (student and merchant query endpoints); `backend/prisma/schema.prisma` (order relations); `backend/src/app.module.ts` (controller registration) | AT-34 (AUTO)、AT-46 (AUTO) | Partial |
| I-1.5, Q-13 (R-12), Q-20, Q-23, Q-24, G3-13, CR-002 | FR-30 | Order.orderId, Suborder.suborderId (domain-class.puml); sequence-suborders.puml shows parent ID and visible details, groups visible suborder IDs by status including rejected; merchant sees only own suborders, student alone sees aggregate status | `backend/src/suborders.ts` (student/merchant order view contracts); `backend/prisma/schema.prisma` (Order, Suborder identifiers) | AT-35 (AUTO)、AT-46 (AUTO) | Mapped |
| I-5.1, Q-18 | FR-31 | System boundary note states payment scope is limited to amount display and excludes online payment/status flows (use-cases.puml) | `frontend/src/app.tsx` (amount display); `backend/src/checkout.ts` (amount contracts); `backend/src/suborders.ts` (amount views) | AT-37 (AUTO) | Mapped |
| Q-01, G3-15, G3-16, CR-002 | FR-32 | UC_Login explicitly notes separate role sign-in screens; student sign-in appears in sequence-order, administrator sign-in in sequence-admin, and merchant login has no dedicated interaction sequence. Student ordering system and Merchant Back Office have separate lifelines (sequence-order.puml, sequence-catalog.puml) | `backend/src/accounts.ts` (role sign-in contracts); `frontend/src/app.tsx` (student, merchant, administrator screens) | AT-02 (AUTO)、AT-03 (AUTO)、AT-05 (AUTO) | Partial |
| I-1.5, Q-22, G3-14, CR-002 | FR-33 | Order.aggregateStatus derivation rule and student-only query aggregation (domain-class.puml, sequence-suborders.puml); groups visible suborder IDs by state (use-cases.puml, sequence-suborders.puml) | `backend/src/suborders.ts` (AggregateOrderStatus contract and query); `backend/prisma/schema.prisma` (derived-status note) | AT-35 (AUTO)、AT-36 (AUTO) | Mapped |
| I-5.2 | NFR-01 | System boundary note states this version is a web application (use-cases.puml) | `frontend/src/app.tsx`, `frontend/src/main.tsx`, `frontend/index.html` (web application); `backend/src/main.ts`, `backend/src/app.module.ts` (web API) | AT-38 (AUTO) | Mapped |

## 追溯結果摘要

核對 34 項需求（FR-01 至 FR-33、NFR-01）後，14 項為 Mapped、20 項為 Partial、0 項為 Gap。每項需求都有 UML 對應。Partial 表示圖中有相應元素，但未展開需求的全部規則。

| Status | 數量 |
|---|---:|
| Mapped | 14 |
| Partial | 20 |
| Gap | 0 |

## 需求未追溯到 UML

沒有完全缺少 UML 對應的需求。以下需求仍為 Partial，原因如下。

| Requirement ID | Partial coverage |
|---|---|
| FR-03–FR-05 | 瀏覽、搜尋、排序與篩選有用例及流程。G3-25 商家分組排序、G3-26 全站價格排序/篩選細節依 G4 決議維持 Partial。 |
| FR-07–FR-08 | 名稱、價格、圖片欄位及新增/編輯流程有表示，欄位驗證與圖片失敗流程未建模。 |
| FR-10 | 庫存模式欄位、送單檢查、扣減及拒單時依目前模式處理已表示。新增品項時的欄位驗證與切換模式操作細節未完整展開。 |
| FR-11–FR-14 | 選項限制、購物車明細及編輯有相應元素。完整選項數量限制、訪客購物車重整及編輯細節仍未逐項展開，依 G4 U-F13 決議維持 Partial。 |
| FR-18 | 用例圖註明整數新台幣金額，未表達拒絕小數等完整規則。 |
| FR-19–FR-22 | FR-19–FR-21 計價公式以用例圖註記引用，折扣管理及總額有序列與資料欄位表示，未展開完整計算步驟。FR-22 各項送單驗證細節未逐項展開。 |
| FR-20 | 固定減額設定、上限與停用商家的唯讀行為已表示。FR-20 依該需求仍有的計算與適用細節由註記引用規格，未逐項畫出。 |
| FR-24 | 原子建立與扣庫存、失敗不建單及保留購物車已表示。完整檢查與並行送單細節未逐項展開。 |
| FR-25 | 循序圖表示成功及失敗結果的重試回傳。活動圖的重試只接在原子操作結果後，未覆蓋前段檢查失敗，依 G4 U3-F01 決議維持 Partial。 |
| FR-28–FR-29 | 成交快照、品項關聯與訂單查詢有相應資料結構及流程。FR-28 的所有成交欄位保存細節、FR-29 的完整查詢權限與更新情境未逐項展開。 |
| FR-32 | 用例圖列出各角色分開登入，學生、管理者與商家的登入入口已有流程或後台 lifeline。商家登入沒有專屬登入互動序列。 |

CR-004 新增或明確化的 UML 對應中，FR-02、FR-06、FR-09、FR-15、FR-26、FR-27 已涵蓋其變更規則。FR-10、FR-11、FR-20、FR-28 維持 Partial，因相應圖面只表達部分規則或引用規格。D-1 的 OrderLine–Item 關聯及成交時實際扣減數量已表示於 `domain-class.puml`，送單時記錄數量見 `sequence-order.puml` 與 `activity-order.puml`。D-2 更新的拒單前提由 `sequence-suborders.puml` 的目前庫存模式分支表示。

## UML 元素未對應需求

在七張圖的參與者、用例、活動、類別、屬性、訊息及關聯中，未發現完全沒有需求來源的元素。圖面以需求 ID 註記支持所有元素。`OrderLine–Item` 關聯、購物車的儲存屬性與停用商家唯讀分支分別由 FR-06、FR-15、FR-02 等需求支持。

## 測試案例追溯

T11 TEST 覆蓋檢查（程式與測試基準 `7955edea54589d884520d85e894b10282b1fce4f`）：34 項 FR/NFR 均有 acceptance.md 案例連結，0 項需求缺少 AT 對應。逐案來源核對發現 acceptance.md 的覆蓋索引漏列 AT-10 對 FR-10，但 AT-10 的案例正文明列 FR-10；本表已依正文納入 AT-10。AT-32 的索引與正文均列出 FR-02 至 FR-06、FR-09 至 FR-11、FR-20、FR-22、FR-26，FR-22 的索引亦已包含 AT-32。AT-01 至 AT-50 均出現在至少一個自動化測試的命名宣告中，沒有孤立案例 ID。此為命名連結檢查，不代表每個案例的所有預期結果均有完整自動斷言；例如 AT-32 涵蓋多項需求，需逐項核對各測試宣告實際驗證的行為。SC-01 至 SC-08 各自映射 AT-43 至 AT-50，且均見於自動化測試命名宣告。T9 人工回報 Node 22 測試後端 59/59、前端 10/10、端對端 55/56。唯一執行失敗為 AT-41「訪客逾時以最後修改計時」；先前執行曾通過，本次可能於編輯儲存完成前重新整理。此為執行結果失敗，AT-41 仍有 acceptance 與自動化測試對應。

## 前次程式模組追溯紀錄

以下資訊由先前 CODE 模式保留，對應架構雛形及當時核准 UML `dee9ffa9afed681cf0d4eec9da627e7b0dcc49fb`，不代表本次 CR-004 UML 草稿已核准後的程式一致性檢查。

- 前次 CODE 模式中，34 項需求均有程式模組對應；前端、後端與 Prisma 模組依需求 ID 註解列於表格。
- 前次 UML 元素未對應程式模組：`StudentAccount–Cart` 關聯，以及管理者將商家帳密交付商家的人工步驟。CR-004 已移除 `StudentAccount–Cart` 關聯；帳密交付仍是人工步驟。
- 前次 UML UI 步驟未對應已實作 UI：管理者帳密顯示、商家與管理者帳號管理畫面、商家菜單管理畫面、學生點餐和購物車介面、學生及商家訂單畫面。這是架構雛形的歷史狀態，不在本次 FULL 模式重查範圍。
- 前次程式模組未對應需求 ID：未發現。
- 前次程式為含固定假資料的架構介面，不代表已實作商業邏輯。該次記錄指出 `clearAfterSubmission()` 尚為 stub，且未提供 HTTP route。
