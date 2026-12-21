# BREAKWATER 驗收紀錄

2026-12-21 至 12-22，WSL2 Ubuntu 22.04 amd64。本地可玩版本。**未在 iPhone、Safari 真機、HTTPS 主機或加入主畫面模式實測。**

## S0 至 S7

| 階段 | 實際執行與結果 |
|---|---|
| S0 | 原庫只有未追蹤規格，沒有 AGENTS.md。Git 2.34.1、Node 24.21.0、npm 11.19.0、Python 3.10.12。網路授權後 npm 可用。ImageGen 已產圖。WebKit 的系統依賴用 Ubuntu 套件解到專案本地，未更動系統安裝。首版未裝 Blender，採 §6.3 備援。B 方案階段再安裝官方 Blender 4.5.18 LTS 到 ~/.local/bin/blender。 |
| S1 | Chromium 橫向確認全身可見，CDP 多觸點操作搖桿與推進。最終回歸加入射擊第三指及無捲動檢查。 |
| S2 | Vitest 隔離對戰驗證擊破、換敵、超距、遮蔽、側移閃避、兩段格鬥、取消、落地恢復、受擊中斷與破防。B 方案另驗證前後搖取消時機、噴氣加速與回落曲線、格鬥衝刺的距離上限與能量、推進同時射擊，以及玩家機體的骨架與上下身分層動畫。 |
| S3 | 初始 10 台。測試分區警戒、Dijkstra 繞牆、隊友救援、集火及掩護、Boss 三種預警與半血切換。 |
| S4 | 兩條正常輸入路線均完成。測試未帶資料、殘骸回收、受擊或離開重置、最後一刻被擊中、死亡與逾時失敗。瀏覽器驗證成功後重新出擊，失敗路徑由純模擬測試覆蓋。 |
| S5 | npm run assets 匯出 9 種 GLB，重新載入驗證節點並輸出四視圖。檢查 [Kestrel](screenshots/Kestrel.png) 與 [Leviathan](screenshots/Leviathan.png)。B 方案後玩家機體改由 Blender 產生骨架 GLB：18 根骨骼、16 段動畫、3864 個三角面，可編輯原始檔為 art/source/Kestrel.generated.blend。友軍、敵機與 MA 仍採程序關節。 |
| S6 | Playwright 1.57.0、Chromium 143.0.7499.4、Linux WebKit 26.0 WPE。桌面 1100×576，兩種行動瀏覽器使用 iPhone 13 landscape 描述檔，750×342，DPR 1。測試會檢查中心像素差異、console error、pageerror、出擊、攻擊、旋轉暫停與繼續、結算及重玩。 |
| S7 | 12-21 曾乾淨執行 npm ci 成功。12-22 重新執行 npm audit 報告 0 項，npm run typecheck 和 npm run lint 通過，npm test 28/28，npm run test:e2e -- --workers=2 為 8 通過、1 略過（桌面環境不適用觸控連點案例），npm run build 成功。Vite 提醒主 JS 原始大小超過 500 kB，原始 702.12 kB，gzip 後 187.85 kB，完整 dist 為 1243858 bytes。 |

## 路線與證據

種子 731。tests/pilot.ts 使用路徑、視角和操作意圖，未修改傷害、生命值、位置或任務條件。E2E 第二組案例用開發版 fast=1 每個畫面推進 30 個正常模擬 tick 以縮短回歸時間。錄影與效能測試按實際時間執行。這些是自動化通關，沒有真人操作通關紀錄。

- [桌面](screenshots/desktop.png)、[Chromium 橫向](screenshots/touch.png)、[WebKit 橫向](screenshots/webkit.png)。
- [資料撤離](screenshots/webkit-result.png) 約 42 秒，擊倒 3，MA 存活，1000 CR。[核心撤離](screenshots/touch-result.png) 約 69 秒，擊倒 4，MA 擊破，雙友軍存活，6000 CR。
- [75 秒戰鬥 WebM](battle.webm) 為 B 方案與 Blender 骨架完成後錄製的正常速度、無音軌畫面。可看 [巡邏](screenshots/patrol.png)、[中央](screenshots/foundry.png)、[MA 戰場](screenshots/arena.png)、[預警](screenshots/warning.png)、[回收](screenshots/salvage.png)、[平台](screenshots/pad.png)。錄製後只修改測試案例與文件。

## 渲染與量測

WSL 無 /dev/dri，Chromium 使用 SwiftShader 軟體渲染。WebKit 曾只畫出底色，加入截圖像素回歸後又抓到多重取樣黑屏。移除多重取樣並顯式寫入遠平面深度後，重測通過。

載入時間、傳輸量與 WebKit 冷啟動像素檢查是在 B 方案與 Blender 骨架之前量測，之後未重跑。當時正式版以 Chromium 新瀏覽器、844×390、無網路限速的 localhost preview 載入，單次從導航到出擊按鈕啟用約 460 ms。JS 與 CSS 實際傳輸合計 156064 bytes。正式版無 window.read。另測試切換集火、靜音按鈕及 WEBGL_lose_context 中斷提示。再以三個新 WebKit 程序檢查 128×128 戰場像素，DPR 1、1、3 分別取得 194、194、171 種紅色通道值，未重現單色畫面。

| Chromium 844×390，含 Boss 路線 | 時間 | 幀數 | 中位幀時間 | p95 | 中位 FPS | 最高 draw calls |
|---|---:|---:|---:|---:|---:|---:|
| [深度修正前](performance-before-depth.json) | 65.83 s | 1837 | 33.4 ms | 55.1 ms | 29.9 | 103 |
| [B 方案與骨架動畫後](performance.json) | 68.99 s | 1464 | 43.5 ms | 80.0 ms | 23.0 | 93 |

B 方案前最後一次量測為 26.0 FPS，資料檔已被這次覆蓋。samples 依序為模擬秒數、實際幀間隔 ms、繪製次數和像素比例。這次自適應在前 5.3 秒後將比例從 1 降至 0.75，前段 59 幀的中位幀時間 83.4 ms，後段 63.7 秒的中位幀時間 42.9 ms、p95 70 ms。**本機未穩定達到 30 FPS**，B 方案與骨架動畫後也比先前慢。現有合併幾何、影子貼片與降解析度機制仍受軟體渲染限制。接下來應在實際 GPU 上複測，若 GPU 負載過高，可分區剔除港區幾何，將天空噪聲預烘焙，並針對遠景使用更低面數的模型。

## 測試案例修正

桌面案例原本先推進約 0.6 秒再按重炮。敵機第一發若在重炮 0.45 秒前搖內命中，會依規則中斷起手，重炮不發射也不進冷卻。12-22 實測三次都在模擬約 1.25 至 1.30 秒被擊中，重炮冷卻維持 0，案例連跑 10 次全數失敗。以模擬逐 tick 掃描 288 組時序有 278 組失敗。改為先按重炮、確認射出後再推進，掃描 2400 組全通過，桌面案例連跑 10 次全過。遊戲規則未改動。

## iPhone 待驗收清單

請記錄機型、iOS、網址、是否主畫面、螢幕方向、首個可操作時間與幀率。參考機型 iPhone 13 或更新。

- [ ] Safari 橫向，左右手同時移動、射擊、推進，逐一放開各指。測試邊緣安全區、轉直向、回橫向、切背景再繼續、靜音與音訊恢復。
- [ ] 換敵、掩體中斷鎖定、28 公尺內格鬥衝刺與二段格鬥、前後搖取消、噴氣加速與回落。確認兩名友軍集火與掩護，能辨識 MA 三種警告、第二階段和恢復窗口。
- [ ] 各跑一次直接撤離與帶核心撤離，確認中斷、死亡、再出擊後無殘留。記錄實際時長和新手操作困難處。
- [ ] HTTPS 加入主畫面後重測三項流程。持續至少 60 秒含 Boss 的場景，記錄中位幀時間、p95、發熱與掉幀。未經授權不公開部署。
