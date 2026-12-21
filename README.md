# PROJECT BREAKWATER 封鎖區

橫向第三人稱機甲搜打撤，單場 PvE。原始規格見 [MECHA_EXTRACTION_DEMO_SPEC.md](MECHA_EXTRACTION_DEMO_SPEC.md)。採 Three.js WebGL2、TypeScript、Vite 和 Web Audio，所有執行資源均為同源本地檔案。無帳號、伺服器邏輯或執行時 API 金鑰。

![實機模擬戰場](docs/screenshots/desktop.png)

## 立即執行

以 Node 24、npm 11 測試。Windows 和 WSL 請選定其中一套 Node 並在同一環境安裝和執行。

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

開啟終端顯示的網址，通常為 http://127.0.0.1:5173/ 。橫向點「出擊」啟用音訊及戰鬥。WebGL2 是必要條件。瀏覽器失焦或切成直向會暫停，回到橫向後點「繼續」。靜音鍵在右上雷達旁。重開一局會重置戰場，無永久進度。

## 第一場怎麼玩

1. 黃色菱形是下一個任務地標，畫面顯示方向與公尺數。雷達上方是前方，青色是友機，紅色是可見威脅，白色是殘骸或核心。開局可對付西側巡邏，或先向右沿著貨櫃南緣橫越，再由中央通道北上。
2. 自動火控在 65 公尺內選取正面可見敵機。長按主槍射擊，重炮需要更長時間抬槍。掩體能擋彈。鎖敵後 28 公尺內可以長按格鬥追擊並接第二擊。正面防禦每次擋擊消耗 10 EN。耗盡需落地恢復。
3. 到中央黃箱 6 公尺內，長按出現的「資料箱」1.5 秒。可同樣回收敵機殘骸。資料值 1000 CR，零件每份 250 CR。
4. 直接撤離可沿南側道路向東走。想挑戰 MA 則沿東側柱群北上，留意扇形掃射、衝擊圈和定點炮擊，抓住恢復時的 1.2 倍傷害窗口。擊破後近身長按「核心」可帶走 5000 CR。資料箱仍為必要目標。
5. 進入東南方青色平台的 9 公尺範圍並落地，連續守住 5 秒。離開或受傷會歸零。玩家死亡或 12 分鐘到期即失敗。

| 動作 | 觸控 | 桌面 |
|---|---|---|
| 移動、視角 | 左搖桿、拖曳右側空白處 | WASD、滑鼠中鍵拖曳 |
| 轉移鎖定 | 換敵 | Q |
| 躍升、推進 | 左下躍升、右下按住推進 | Space、Shift |
| 主槍、重炮、格鬥 | 射擊、重炮、格鬥 | 滑鼠左鍵、R、F |
| 防禦 | 按住盾牌 | 滑鼠右鍵或 Alt |
| 友軍指令 | 協同 → 集火 → 掩護 | C 輪替 |
| 資料、殘骸、核心 | 接近後長按互動 | 按住 E |

鎖定時移動相對於鏡頭，左右是側移。水平拖曳超過 34 CSS px 可離開硬鎖約 1.4 秒，便於轉身撤離。按住推進時可移動及射擊。

## B 方案操作手感

- **取消**　重炮起手後 0.45 秒內點推進會收招，重炮不進冷卻。看到槍口火光後再點，子彈繼續飛行。主槍前搖為 0.16 秒。格鬥已造成的傷害也會保留。每次取消消耗 12 EN，取消後鬆開再按攻擊才會重新起手。受擊硬直期間無法取消。
- **推進**　一般點火消耗 6 EN，約 0.12 秒加速至 35 m/s，0.55 秒後穩定在 23 m/s，長按每秒消耗 28 EN。短點至少推進約 0.19 秒，收油後滑行約 0.35 秒。
- **格鬥衝**　一般機體在 4 m 內直接揮擊，MA 為 8 m。更遠時按鈕會顯示「格鬥衝」，20 m 內追擊消耗 14 EN，20 至 28 m 消耗 23 EN。轉向有上限，目標側移可能閃過。途中可以點推進脫離。

![遊戲中取樣的八種姿勢](docs/screenshots/Kestrel-motion.png)

## iPhone 與部署

```sh
npm run build
npm run preview -- --host 0.0.0.0
```

- 在可信任的同一區域網路，用 Safari 輸入 http://電腦的區網IP:4173/ ，依終端實際埠號調整。開發服也可用 npm run dev -- --host 0.0.0.0 。不要將開發服暴露到網際網路。
- WSL 的 localhost 通常可在同一台 Windows 瀏覽器使用，手機能否直連取決於網路模式及防火牆。若手機連不到 WSL，將 dist 整個目錄複製到 Windows，再在該目錄以已安裝的 Python 執行 `py -m http.server 4173 --bind 0.0.0.0`，只在可信任的私人網路提供存取。
- 正式驗收應以既有 HTTPS 靜態主機提供 dist 內容，包含 manifest、圖示及 assets。支援目錄型子路徑，網址以斜線結尾。Safari 開啟後由「分享 → 加入主畫面」操作，若有選項便選擇以 Web App 開啟。無 Service Worker，離線啟動不在本版範圍。尚未公開部署或執行 iPhone 真機驗收。

## 測試與素材重建

```sh
npx playwright install chromium webkit
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run assets
npm run blender
npm run poses
npm run profile
npm run record
```

Playwright 需要作業系統依賴。Linux 可使用 `npx playwright install --with-deps chromium webkit`。本機 Ubuntu 22.04 amd64 在無 sudo 時可用 `bash scripts/prepare-jammy.sh` 將缺少的函式庫解到專案忽略目錄，測試會自動選用對應 WebKit 2227 啟動腳本。其他平台請使用正常安裝的瀏覽器。效能與影片請分開執行。開發版可用 `/?replay=safe` 或 `/?replay=core` 後按出擊重播自動輸入，正式版不含此功能。

- [平衡與差異](DESIGN_CHANGES.md)　[素材來源](docs/ASSET_LICENSES.md)　[測試報告](docs/TEST_REPORT.md)　[戰鬥錄影](docs/battle.webm)
- src/sim/config.ts 定義組隊、機型、火控、武器、推進及地圖。game.ts 採 60 Hz 固定步長和種子 731，ai.ts 的普通 NPC 每 8 個 tick 分散決策，mission.ts 處理回收和結算。src/render 為模型、場景與動作來源，art/models 為可編輯 GLB。


### 修改玩家機甲

遊玩與一般建置直接讀取 [Kestrel.glb](public/assets/Kestrel.glb)。重建模型才需要 Blender 4.5 LTS。本機 WSL 已安裝在 ~/.local/bin/blender。

1. 若修改了原始設計，先執行 `npm run assets` 重新產生 art/models 的基礎模型。若改動裝甲網格，請同步檢查 scripts/build_assets.py 中的剛性分組。
2. `npm run blender` 會覆寫 [Kestrel.generated.blend](art/source/Kestrel.generated.blend) 和遊戲 GLB。手調前請另存副本。選擇 Kestrel 骨架，在 Action Editor 切換動作，時間單位為 30 fps。上下身分軌，遊戲在 src/render/kestrel.ts 混合，武器判定由 src/sim/config.ts 和 game.ts 控制。
3. 若副本名為 Kestrel.custom.blend，可從專案根目錄執行下列命令，只匯出手調結果。最後一行會重建正式版。

```sh
blender -b art/source/Kestrel.custom.blend --python-exit-code 1 --python scripts/build_assets.py -- --export-only
npm run poses
npm test
npm run build
```
