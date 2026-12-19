# 校園點餐系統

軟體工程期末專題（第三組，AI-agent 方法 SDME）。學生可以跨商家點餐，商家管理菜單與子訂單，管理者管理商家帳號。

- 前端：React 19、Vite 7、TypeScript（`frontend/`）
- 後端：NestJS 11、Prisma 6.12.0、SQLite（`backend/`）
- 測試：後端 Jest 與 supertest（`backend/test/`）、前端 Vitest（`frontend/test/`）、端對端 Playwright（`e2e/`）

需求、UML 與開發方法見「文件」一節。

## 支援環境

- 作業系統：Linux（只支援 Linux。`package-lock.json` 只記錄 Linux 的選用套件，macOS 的 `npm ci` 會失敗，見 `reviews/bolt-02-uat.md` 的 UAT-N01）
- Node.js：22（`^20.19.0 || >=22.12.0`）
- 埠號：後端 3000、前端 5173

## 安裝

在專案根目錄執行：

```bash
nvm use 22
(cd backend && npm ci)
(cd frontend && npm ci)
(cd e2e && npm ci && npx playwright install chromium)
```

## 建立資料庫與第一個管理者

資料庫是 `backend/prisma/campus-ordering.db`（已被 `.gitignore` 忽略）。管理者密碼只從環境變數傳入，不寫進任何檔案。

```bash
cd backend
npm run db:generate
npm run db:push
SEED_ADMIN_ACCOUNT=admin SEED_ADMIN_PASSWORD='請改成你的密碼' npm run db:seed
npm run build
```

注意：`db:seed` 只在帳號不存在時建立帳號，帳號已存在時不會更新密碼（UAT-D01，已延後）。要重設密碼時，先刪除 `backend/prisma/campus-ordering.db`，再從 `db:push` 重新執行。

## 啟動

開兩個終端機分頁。

分頁 A，後端（port 3000）：

```bash
nvm use 22
cd backend
npm start
```

分頁 B，前端（port 5173）：

```bash
nvm use 22
cd frontend
npm run dev
```

用瀏覽器開啟 http://127.0.0.1:5173 。

| 角色 | 登入入口 | 帳號從哪裡來 |
|---|---|---|
| 管理者 | 「後台管理系統登入」 | `db:seed` 建立；之後可在後台新增 |
| 商家 | 「商家後台登入」 | 管理者在後台新增商家時設定的「登入帳號」與「初始密碼」（不是商家名稱） |
| 學生 | 「學生登入」 | 在學生登入頁面自行註冊（學號、暱稱、密碼） |

### port 3000 已被佔用時

後端程式固定使用 port 3000，前端在 port 5173 時也固定連到 port 3000。如果 port 3000 已被其他程式佔用，可以不修改程式，改用 port 3100 與 5174：

```bash
REPO="$(git rev-parse --show-toplevel)"
mkdir -p ~/campus-demo
cat > ~/campus-demo/port-3100.cjs <<'EOF'
const net = require('node:net');
const listen = net.Server.prototype.listen;
net.Server.prototype.listen = function (...args) { if (args[0] === 3000) args[0] = 3100; return listen.apply(this, args); };
EOF
cat > ~/campus-demo/vite.demo.config.mjs <<EOF
export default { root: '$REPO/frontend', server: { host: '127.0.0.1', port: 5174, strictPort: true, proxy: { '/api': 'http://127.0.0.1:3100' } } };
EOF
```

以上在專案內任一資料夾執行一次即可（`REPO` 會自動取得專案根目錄）。若要讓同一網路的手機連線，把 `host` 改成 `'0.0.0.0'`，再用這台電腦的區域網路 IP 開啟；測試完請改回 `'127.0.0.1'`。之後：

- 分頁 A：`cd backend && node --require ~/campus-demo/port-3100.cjs dist/main.js`
- 分頁 B：`cd frontend && node node_modules/vite/bin/vite.js --config ~/campus-demo/vite.demo.config.mjs`
- 瀏覽器開啟 http://127.0.0.1:5174

## 測試

測試使用虛構帳號，密碼從環境變數讀取。以下以隨機值設定，不寫進檔案：

```bash
nvm use 22
export TEST_STUDENT_PASSWORD="S-$(openssl rand -hex 6)"
export TEST_MERCHANT_PASSWORD="M-$(openssl rand -hex 6)"
export TEST_ADMIN_PASSWORD="A-$(openssl rand -hex 6)"
(cd backend && npm test)
(cd frontend && npm test)
(cd e2e && npm test)
```

- 後端與前端測試各自建立臨時資料庫，不會動到 `campus-ordering.db`。
- 端對端測試會自行啟動後端（port 3000）與前端（port 5173），執行前請確認這兩個 port 沒有被佔用。
- Bolt 02 的 T9 結果：後端 59／59、前端 10／10、端對端 56／56。

## 文件

| 文件 | 內容 |
|---|---|
| `METHOD.md` | 開發方法（SDME）、角色、步驟與關卡 |
| `AGENTS.md` | 所有 AI agent 必須遵守的規則 |
| `specs/001-campus-ordering/` | `intent.md`、`questions.md`、`spec.md`、`acceptance.md`、`uml/`、`traceability.md` |
| `changes/` | 變更申請 CR-001 至 CR-005 |
| `reviews/` | 各關卡審查紀錄與人工驗收紀錄 |
| `ai/` | 工作計畫、Codex 指令、AI Usage Log、工時與去敏 transcript |
| `e2e/uat-evidence/` | S10 AI 輔助驗收的截圖與報告 |
