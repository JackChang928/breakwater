# PROJECT BREAKWATER — 機甲搜打撤 Prototype
## Game Design Document（GDD）× Technical Design Document（TDD）× Codex 執行指令

版本：0.1 / 日期：2026-12-21 / 狀態：可交付 Codex 啟動開發  
代號：PROJECT BREAKWATER（暫定，可改名）  
目標：在 iPhone Safari 與加入主畫面的 Web App 中，完整玩完一場第三人稱 3D 機甲 PvE 搜打撤 Demo。

---

# 0. 給 Codex 的最高優先指令

你是此專案的主要開發 Agent。請讀完本文，先檢查環境，再實作從開局到撤離的可玩遊戲。不要只產出架構說明、空白網頁、靜態視覺效果、戰鬥影片或規劃文件；最終交付必須能操控 3D 機甲，進行即時戰鬥，指揮隊友、搜刮並撤離。

- 使用者要求：iOS Web App、單一遊戲模式、第三人稱可見自身完整機甲、兩個友方 NPC、三組敵方 NPC、單一 MA Boss。
- 此案參考的是機甲對戰中的鎖敵、攻防節奏、推進管理、取消及隊友協作等抽象玩法；必須設計原創遊戲、機體、動作、介面、地圖、名稱與聲音。不使用既有機甲 IP 名稱、標誌、角色造型、原作模型、音樂、關卡或可辨識的 UI。
- 操作應以自動火控鎖敵為中心，不做傳統 FPS 瞄準為主的遊戲。
- 遊戲開始直接進入戰場（可有一個必要的「出擊/啟用音訊」按鈕及簡短操作提示），不製作機庫、登入、商店、配對、抽卡、帳戶等管理 UI。
- 全部素材由 AI 協助製作的原創可編輯素材、經查驗授權的開放素材、或自製程序化素材構成。不得把生成的 2D 機甲概念圖假冒可旋轉的 3D 模型。
- 先檢查實際可用的工具、權限與安裝狀態；能自行安裝的專案依賴自行處理；如缺少 Blender、ImageGen、網路、必要授權或真機，提出一張精簡的阻塞清單，說明使用者要做什麼、為何需要及替代方案，不要每一步都問。
- 沒有 AI 影像工具時，仍可用授權素材與程序化 Blender/Three.js 模型完成；不得因缺少非必要工具而停止核心開發。
- 不要要求使用者先購買付費服務或暴露 API key。付費、公開部署、帳號授權另行請求同意。遊戲運行時無 LLM/API 依賴。
- 每階段自測並迭代，保留素材授權與測試證據。實作後安排實機驗收；無 iPhone 時必須註記尚未真機驗證，不冒稱完成 iOS 測試。
- 若專案內另有 AGENTS.md，遵守之。因本文提供許多可調的暫定數值，可主動迭代平衡，但不擅改必做範圍與核心理念；在 DESIGN_CHANGES.md 記錄理由及前後值。

建議執行方式：把本文件放在空的 Git 專案根目錄，指示 Codex 完整閱讀並開始執行。若使用既有 repo，先檢查內容與 git status；不覆蓋無關工作。

---

# 1. 產品定位與設計支柱

## 1.1 一句話

三維機甲戰術搜打撤：以自動火控降低操作門檻，以推進、攻防時機、取消、鎖敵切換及小隊配合提供技術深度，並用 Cost 約束編成。

不是 FPS，不是無腦自動戰鬥，也不是固定場地的競技對戰。

## 1.2 必須保留的遊戲體驗

1. 可見自己機甲的第三人稱移動、轉向、推進、射擊、格鬥、防禦與戰損回饋。
2. 玩家無需精準滑動準星就能發揮基本戰力；高手能靠資源/距離/時機、取消與多目標切換提高上限。
3. 隊友不是陪跑的裝飾，能牽制、救援、製造破綻、圍攻、保護玩家。
4. 高 Cost 個體性能較強，低 Cost 單位透過協作、功能分工與機動彌補。
5. 玩家可以選擇交戰或規避，搜刮與安全撤離才是這場模式終點；擊殺 Boss 並非唯一勝利方式。
6. 有可辨識的原創科幻機械美術，清楚可讀的命中、護盾、推進、鎖定與 Boss 預警。

## 1.3 Demo 範圍

| Must-have | 明確不做（本 Demo） |
|---|---|
| 單一固定 PvE 地圖、可重玩 | PvP、多人連線、伺服器同步 |
| 1 名玩家 + 2 名真實行為 NPC | 好友系統、配對、帳號 |
| 3 組敵方 NPC，各 2 台，另 1 台大型機甲 Boss | 更多關卡、無限刷怪、開放世界 |
| 第三人稱、三維機體與可操控垂直躍升 | 無限制全三維飛行、全物理破壞 |
| 自動鎖定、切換、主武裝、格鬥、推進、取消、防禦、重武裝 | 以精準 FPS 瞄準作為必要條件 |
| Cost 配置是資料化且可驗證的 | 完整裝備庫、Cost 戰損重生、交易、造船 |
| 搜刮、撤離、勝敗結果、立即重玩 | 永久進度、資產經濟、商業化 |
| iPhone 橫向觸控、桌面鍵鼠（開發便利） | App Store 原生應用、Xcode 專案 |
| 原創或開放素材、模型動畫、HUD、特效、簡單音效 | 正式上市級的全手工美術/配音 |

可選 stretch（必須按順序做，不能延誤 Must-have）：手動火控試驗模式（開發用開關，非新遊戲模式）、更豐富的模型動畫、額外戰場事件。不得增加選單/管理 UI 來擴大範圍。

---

# 2. Demo：BREAKWATER 封鎖區

## 2.1 戰鬥人數與 Cost

本次編成固定，不必製作機體選擇器。隊伍總上限 6000，這是為驗證不對稱戰鬥所設的資料規則，非貨幣、非重生點數。戰損不會立即補員，局內沒有重生。

| 隊別 | 機體類型（原創暫名） | Cost | HP（初值） | 數量 | 職能 |
|---|---|---:|---:|---:|---|
| 玩家 | Kestrel / 中高階突擊雙足 | 2500 | 900 | 1 | 機動通用、近中距離攻防 |
| 友方 A | Bulwark / 重裝防護雙足 | 2000 | 1150 | 1 | 吸引火力、掩護、壓制 |
| 友方 B | Wisp / 輕型偵察雙足 | 1500 | 650 | 1 | 側翼、標定、支援射擊 |
| 敵方第 1 組 | Skirmisher × 2 | 各 1500 | 550 | 2 | 入口巡邏、教學遭遇 |
| 敵方第 2 組 | Striker + Scout | 2500 + 1000 | 850 / 450 | 各 1 | 中區進攻與分散 |
| 敵方第 3 組 | Defender + Gunner | 3000 + 2000 | 1200 / 750 | 各 1 | Boss 區外圍守備 |
| MA Boss | Leviathan（大型自主重裝機械） | 不計入小隊預算 | 2700 | 1 | 獨立 PvE Boss |

共 10 個機械作戰實體：1 玩家、2 友軍、6 敵機、1 Boss。敵方小隊的 Cost 不強制與我方相同；場上三組有區域與警戒範圍，不能開局同時圍殺玩家。非對稱隊伍編成是未來真人合作的核心，本 Demo 僅用資料規則與 NPC 表現初步驗證；不能聲稱已經驗證 2 人對 4 人的真人平衡。

將 Cost、速度、推進、武器、火控、HP、AI 角色等全部放到 config，而非散落程式碼。
保留通用編成驗證器：二人 3000+3000、三人 2500+2000+1500、四人 2000+1500+1500+1000 都合法；超過 6000 或人數不在 2～4 拒絕。Demo 可用固定 roster，無 UI。

## 2.2 地圖

原創的廢棄採掘/軍工港區，低飽和灰藍色、鏽蝕金屬、醒目的橘色工安塗裝、冷白環境光。半開放、多掩體、可側翼，不能只有平坦空無一物的廣場。地圖初始約 220 × 180 遊戲公尺（1 unit ≈ 1m），玩家機體約 5–6m 高，Boss 約 13–16m 高。可調整以適合手機螢幕。

- 西南：出擊區，給玩家安全操作空間。
- 西側：集裝箱與管線區，第 1 組巡邏；設置一處可繞過接敵的替代路。
- 中央：冶煉場，第 2 組守備，放置主資料箱。
- 東北：大型維修井，第 3 組守備；可繞行。
- 東部：Boss 場，存在可遮蔽直射火力的厚柱與兩條出入口；Boss 不離場追到全圖。
- 東南：撤離平台，明確地標、可從主路或側路到達。

簡化拓樸（不是線性闖關，不應畫成狹窄走廊）：

```puml
@startuml
left to right direction
rectangle "出擊區" as S
rectangle "西側/敵組1" as P1
rectangle "中央/敵組2\n主資料箱" as P2
rectangle "東北/敵組3" as P3
rectangle "MA 維修井\n選擇性核心" as B
rectangle "撤離點" as E
S -- P1
S -- P2 : 側路
P1 -- P2
P2 -- P3
P3 -- B
P2 -- E : 低風險撤離路
B -- E
@enduml
```

地形使用固定高度場/低坡、簡單台階與邏輯碰撞 AABB/圓柱；不要讓機體卡入障礙、穿過牆、鏡頭被遮蔽或站在無支撐的位置。規模可為性能而縮減，但要保持三組敵人、Boss、遭遇與繞行。

## 2.3 任務與勝敗

預估一局 6–10 分鐘，硬上限 12 分鐘（暫定）。

1. 開局玩家與兩 NPC 在出擊區，3 秒簡短操作提示（不阻擋操作）。
2. 取得至少 1 個任務資料箱：在中央區或其替代進路的任務物件旁 6m 內長按互動 1.5s。箱子不可設成完全只能看不到的碰撞物。可以在戰鬥未清場時冒險回收。
3. 敵機被擊毀，留下可回收殘骸。靠近後互動獲得簡化的回收品/零件價值；不做背包格子，只顯示本局數量與價值。
4. Boss 為可選高風險目標，擊倒後回收其核心（高價值）。
5. 帶任務資料到撤離點，距中心 9m 內持續 5s，當離開/玩家受有效傷害時重置讀條。若未取得任務資料，顯示尚缺目標而不結算。存活隊友會朝撤離點集合；不強制等到全部友軍抵達。
6. 玩家死亡或時間用盡 = 失敗；友軍死亡會永久失去該局支援，但不直接失敗。
7. 結果頁只顯示成功/失敗、時間、擊倒普通敵數、Boss 是否擊倒、友軍存活、回收物及「再出擊」。重玩應徹底清除前局狀態。

因此玩家有「回收資料並撤離」與「另外冒險打 Boss」兩種路線，但屬於同一模式。

---

# 3. 戰鬥系統詳細規格

## 3.1 鎖敵與 FCS（Fire Control System）

設計原則：鎖敵提供機械瞄準追蹤，但不替玩家決定開火時機，也不保證命中。

- 預設泛用 FCS：可偵測範圍 65m、初次鎖定角度為畫面方向約 ±50°、取得時間 0.15s；已鎖定可追蹤至 75m。
- 按「鎖定/換敵」：無目標時選擇視野內可見候選；有目標時按穩定順序切換活敵（候選依視角、距離、entityId 排序；不隨每幀跳動）。
- 目標死亡或超距時自動清除並在有合法候選時切換；被掩體遮蔽約 0.8s 後解除硬鎖（短時間遮蔽可保留標記，但不可無視掩體攻擊）。
- 第三人稱鏡頭在鎖定時讓玩家與敵機均有合適畫面空間，機體朝向火控指向；移動仍由 joystick 決定。
- 鎖定圈、距離、HP 與火控狀態必須即時顯示；自由視角時可以滑動右側非控制按鈕的空白區。
- 攻擊經過實際的投射物/射線、距離、視線與碰撞檢查；目標快速推進可躲開射擊。
- FCS 與瞄準分離為資料與介面，例如 FcsProfile(acquireRange, trackingRange, acquireConeDeg, acquireTime, occlusionGrace, leadFactor, switchPolicy, assistMode)。
- 手動火控試驗（可選）：不強迫鎖敵，以視角/準星決定武器方向，禁用或降低預測。較低火控 Cost 可節省改裝預算；本 Demo **不要求**完整手動射擊平衡，也不應用其取代預設鎖敵。後續可做多目標 FCS、協同 FCS、電子干擾。

## 3.2 移動與推進

使用 XZ 平面移動、Y 軸短暫躍升與下降；並非純平面 2D 戰鬥，也不需要完整自由飛行。

| 參數 | 玩家初值 |
|---|---:|
| 一般移動速度 | 9 m/s |
| 推進速度 | 23 m/s |
| 推進槽上限 | 100 |
| 水平推進耗量 | 28/s |
| 垂直躍升初始耗量 | 15 |
| 躍升最高相對地面高度 | 8m |
| 落地後恢復延遲 | 0.45s |
| 推進自然恢復 | 35/s（落地且非推進/受硬直） |
| 推進耗盡 | 強制下降；落地恢復後才能再推進 |

- 方向由 joystick 決定，無方向時按推進鍵向當前朝向移動；推進長按持續耗能，放開後逐步減速。
- 加入清晰的機體傾斜、尾焰、加速，不能只平移一個沒有動作的模型。
- 飛行不能無限滯空；空中有重力，躍升後可用水平推進但仍會落地。所有速度/加速度以 dt 計算。
- 可恢復/不可恢復狀態清楚呈現；耗盡時不要瞬移回地面。

## 3.3 武裝與取消

玩家具有四類攻防動作，這是 Demo 體驗的核心。不做數十種技能或複雜角色職業。

| 動作 | 初始設定 | 特性 |
|---|---|---|
| 主武裝（脈衝步槍） | 傷害 70；彈匣 6；0.38s 間隔；回填 2.2s；射程 75m；彈速 95m/s | 半自動單發或長按按射擊間隔；可預判，掩體會擋 |
| 重武裝（能量榴彈） | 傷害 145；冷卻 5s；彈速 55m/s；小範圍傷害 | 封鎖路線、逼迫迴避；顯著前搖與後搖 |
| 格鬥（機械震擊刃） | 前兩擊 90/115；最大 8m 啟動距離，近距離命中 | 兩段連擊；前搖明顯，移動接近時不得穿牆 |
| 防禦 | 約 110° 正面防禦角；傷害降為 25%；消耗 10 推進/次（或傷害比例，統一落地） | 側後方仍吃傷害；耗盡後破防；禁止長期無成本無敵 |

這些是初測數值，需要透過實際遊玩調整。NPC 可使用縮減版的相同攻防動作與不同頻率。

### 動作時間初值與取消規則

| 動作 | 前搖 | 生效/命中窗 | 後搖 | 可取消 |
|---|---:|---:|---:|---|
| 主武裝 | 0.14s | 一次發射 | 0.26s | 生效後 0.10s 起可推進取消 |
| 重武裝 | 0.35s | 一次發射 | 0.55s | 後搖 0.25s 後可推進取消 |
| 格鬥第一擊 | 0.20s | 0.15s | 0.35s | 生效窗結束後可二段或推進取消 |
| 格鬥第二擊 | 0.24s | 0.16s | 0.45s | 後搖 0.15s 後可推進取消 |
| 防禦 | 0.08s | 按住持續 | 0.16s | 放開後回自由態 |
| 受擊硬直 | — | 普通 0.15–0.25s；重擊約 0.45s | — | 不可正常取消 |

取消以 gameplay state 判斷，而非由動畫檔案播放長度決定。

- 在合法 cancel window 中按推進，立即消耗 12 推進點並進入推進狀態；若不足則拒絕並正常後搖。持續推進另按時間耗能。
- 閃避由實際位移躲避投射物，預設不給長時間無敵。
- 防禦不是萬能取消；避免同幀攻擊/格鬥/防禦互相覆蓋造成無限連段。
- 允許一個約 120ms 的輸入緩衝；一個 hit event 只傷害一次。格鬥命中有短暫 hit-stop 或畫面抖動，不能凍住所有輸入。
- 受擊須中斷未生效的攻擊或推進（由硬直/防禦結果決定），受連續硬直採上限/遞減避免無限鎖死。
- 所有攻擊要有可辨識的動作、準備提示、發射特效、命中回饋與恢復；不以只有數字變動算完成。

### 戰鬥邏輯狀態機

```puml
@startuml
[*] --> Free
Free --> Boost : 推進按下/資源足夠
Free --> Rise : 跃升/資源足夠
Free --> AttackWindup : 主武裝/格鬥/重武裝
AttackWindup --> AttackActive : 前搖完成
AttackActive --> Recovery : 生效完成
Recovery --> Boost : 合法取消窗口/有資源
Recovery --> AttackWindup : 合法二段格鬥
Recovery --> Free : 後搖完成
Free --> Guard : 按住防禦
Guard --> Recovery : 放開或破防
Boost --> Free : 放開/耗盡
Rise --> Free : 躍升結束（空中狀態仍獨立）
Free --> Hitstun : 有效受擊
Boost --> Hitstun : 有效受擊
AttackWindup --> Hitstun : 被中斷
AttackActive --> Hitstun : 被中斷
Recovery --> Hitstun : 有效受擊
Guard --> Hitstun : 破防或側後受擊
Hitstun --> Free : 恢復
Free --> Destroyed : HP=0
note right of Destroyed : HP=0 可由任何活躍狀態進入\n死亡具有最高優先級
@enduml
```

位移的地面/空中狀態可拆成獨立、正交的 locomotion state，避免狀態組合爆炸。

## 3.4 盟友 NPC 與團隊默契

必做：兩位隊友具備戰術 AI，不能只是跟著玩家射擊同一目標或卡在牆邊。

| 指令 | 行為 |
|---|---|
| 自由協同（預設） | 維持隊形、選擇射程內威脅、適時側翼與救援 |
| 集火 | 優先攻擊玩家目前鎖定的活敵；無合法目標時回到自由協同 |
| 集合/掩護 | 朝玩家身邊合理間隔集合，優先攔截逼近玩家的敵機、隨玩家撤離 |

手機上用單一「隊形/指令」鍵輪替 3 個模式，並顯示狀態，避免多按鈕；桌面可另提供數字鍵。

- 重裝 Bulwark：通常在玩家前側或威脅與玩家之間，對高威脅採壓制/防禦；若玩家正在逃，轉為掩護撤退。
- 偵察 Wisp：優先找側向射線，偏好標定與支援射擊；在低 HP 時保持距離，不必每次搶玩家的擊殺。
- 救援：依據短時間內傷害/敵人鎖定數/玩家 HP 與近敵威脅判斷，當玩家遭兩台敵機壓制時，至少一台友軍應在合法路徑及武器範圍允許時，轉移火力至未被玩家控制的威脅。
- AI 不可偷看到隔牆目標或無限彈藥/推進，遵守相同視線、冷卻、基本資源規則；敵方友方可有參數差異。
- NPC 之間維持最低間距，不永久阻擋玩家路徑。以 waypoint graph/A* + 局部避障為原型即可；對卡住超時重尋路，禁止頻繁可見瞬移。
- AI 不應在玩家完全不操作時替玩家輕鬆打完所有敵人或自動撤離。

## 3.5 敵方小隊 AI

每組有 Patrol、Alert、Engage、Reposition、Disengage、Destroyed；簡單狀態機或 utility AI 皆可。

- 偵測：距離、視線、戰鬥事件（如附近開火，不是全圖通知）；巡邏區有 leash。
- 職能：近戰突襲者接近；射擊者維持距離；防禦者會防禦及保護近友。
- 攻擊有可閱讀的前搖與冷卻；NPC 不使用逐幀完美預測或完美瞄準；視線丟失則搜尋最近已知位置。
- 敵方同組會因隊友受擊變警戒，三組不必同時啟動。
- 不同組可在交界被合理引入交戰，但不得無條件感知全圖。

## 3.6 MA Boss（大型機械）

原創多足/重裝浮遊式大型作戰機械，輪廓明顯不同於普通雙足機，約 2–3 倍高度/寬度。
具獨立血條；兩階段（HP ≤ 50% 進第二階段），有清楚可讀的攻擊預警與可利用空窗。

| 攻擊 | 預警 | 效果 / 基礎冷卻 |
|---|---|---|
| 扇形掃射 | 地面橘色扇形/炮口蓄能 1.2s | 依序掃射，離開扇形可躲避；約 6s |
| 重力衝擊 | Boss 周圍地面環形 1.0s | 範圍傷害及短硬直；約 7s |
| 定點炮擊 | 玩家附近有數個明顯地面圈 1.3s | 給足反應時間；約 5s |

二階段可縮短間隔約 15%，但不得使預警低於 0.8s 或三招同時堵住所有合法逃生方向。
攻擊後有約 1s 的明顯恢復空窗，該時段可適度提高 Boss 所受傷害（例如 1.2x），鼓勵隊友協同進攻。
Boss 不需要全套永久部位破壞，但應有獨立動作、炮口/腿部運動、傷害閃光、死亡演出及可拾取核心；不能只放大普通 HP 方塊。

---

# 4. iPhone 操作與 HUD

採橫向、滿版第三人稱 3D 畫面。玩家應能清楚看到機甲背部、腿、推進器及武器，不是第一人稱槍口視角。

```text
┌────────────────────────────────────────────────────────┐
│ HP / 推進 / 主武器彈藥       任務 / 戰場時間   小雷達      │
│ 友軍A HP   B HP        目標HP、距離（鎖定時）              │
│                                                        │
│                      敵機鎖定標記                        │
│                  玩家機甲（第三人稱）                    │
│                                                        │
│  [虛擬搖桿]        [隊形] [互動]     [換敵] [主武裝]       │
│       [躍升]           [防禦]       [推進] [格鬥] [重武裝]  │
└────────────────────────────────────────────────────────┘
```

只是資訊配置草案。視覺設計應原創，避免照搬任何商業遊戲 HUD。依真機畫面調整按鈕位置與大小。

- 左手：連續移動搖桿、可觸及的躍升鍵。
- 右手：主武裝、格鬥、重武裝、推進、鎖定/換敵；防禦可按住，需安排在不妨礙移動且易觸及區域。
- 隊形鍵單擊輪替。互動在近箱子/殘骸/撤離點才亮起；能看到進度及原因。
- 自由鏡頭：無按鈕區右側拖曳；鎖敵時自動跟拍，不搶走按鍵 touch。
- HP、推進、彈藥、重武器 CD、敵目標、友軍狀態、任務、時間、撤離狀態可讀；鎖定/命中/危險使用形狀及色彩雙重辨識。
- HUD 不阻擋遊戲主畫面，利用半透明、少文字、大圖示與長按提示；按鍵以至少約 44 CSS px 的有效觸區為下限，按拇指距離調狀態。
- 使用 Pointer Events 及每個 pointerId 的 capture；移動+射擊+推進能同時工作。pointercancel、lostpointercapture、blur、visibilitychange 全部清除輸入。阻止遊戲區瀏覽器捲動、選取、手勢造成按鈕漏放（不要全站不必要禁用無障礙縮放）。
- landscape layout、CSS safe-area-inset、viewport-fit=cover、動態 viewport 高度；直向時顯示旋轉手機提示並暫停模擬。不可假設瀏覽器允許強制鎖方向/全螢幕。
- 相機：距離約 12m、高度 4–5m、具阻尼，掩體 raycast 縮短距離；視角不突變，不進入機體。鎖定時保留敵機輪廓與玩家位置，允許合理偏移。
- 首次點擊「出擊」才啟用 AudioContext（iOS 使用者手勢限制）；提供音量/靜音按鈕即可，不做設定頁。
- 桌面鍵鼠輔助測試：WASD 移動、Space 跃升、Shift 推進、Q 換敵、滑鼠左鍵射擊、F 格鬥、R 重武裝、右鍵/Alt 防禦、E 互動、C 隊形。支援鍵盤+滑鼠操作且避免按鍵卡住。
- 最低可玩性：所有必要動作都必須在真實觸控下可完成，不得用鍵鼠取代手機驗收。

---

# 5. 技術架構

## 5.1 技術選型（預設）

| 選項 | 選擇 / 原因 |
|---|---|
| 語言、打包 | TypeScript + Vite（vanilla-ts），npm lockfile，快速迭代、靜態部署 |
| 3D 引擎 | Three.js WebGLRenderer（WebGL2），不以 WebGPU 為必要條件 |
| 模型格式 | glTF/GLB，GLTFLoader；優先保留可編輯 Blender source |
| 動畫 | AnimationMixer + 骨骼/機械關節變換；程式控制戰鬥事件/混合 |
| 碰撞 | 輕量運動學、自訂圓柱/AABB、地面射線、swept projectile；不先引入重型物理引擎 |
| AI | 本地有限狀態機/utility、waypoint graph + 局部避障 |
| HUD | Canvas 上疊 HTML/CSS，原生 DOM，避免重型 UI framework 成為必要依賴 |
| 音訊 | Web Audio；短音效原創程序生成或 CC0 檔案 |
| PWA | Web App Manifest、圖示、可選 service worker（必須不造成更新卡舊版）；同源 HTTPS 部署 |
| 測試 | Vitest + Playwright Chromium/WebKit、真實 iOS Safari |
| 後端 | 無；靜態前端，本地模擬 |

不選原生 Unity/iOS 為本次首選：本案以 Codex 生成可檢視的網頁、容易快速發佈及 iPhone 可直接遊玩為優先。Godot Web export 也可做，但此單場小規模 3D 原型預設較輕的 Three.js 路線；若改選需先說明實際優勢與 iOS 風險，不擅自重做成原生 App。

使用者若指定其他引擎、明確依賴或版本，以其後續指示為準。先核對最新版相容性，固定驗證過的版本，不盲目使用 latest。

## 5.2 模組分離

```puml
@startuml
skinparam componentStyle rectangle
package "Presentation" {
  [Touch / Keyboard] as Input
  [HUD + Audio] as HUD
  [Third-person Camera] as Camera
  [Three.js View] as View
}
package "Simulation (engine-independent)" {
  [MatchController] as Match
  [World / Entity Store] as World
  [Squad / Cost Config] as Cost
  [FCS / Targeting] as FCS
  [Locomotion] as Move
  [Combat FSM] as Combat
  [NPC / Boss AI] as AI
  [Collision / LOS] as Collision
  [Loot / Extraction] as Loot
  [Events] as Events
}
Input --> Match : InputIntent
Match --> Cost
Match --> World
Match --> FCS
Match --> Move
Match --> Combat
Match --> AI
Match --> Loot
FCS --> Collision
Move --> Collision
Combat --> Collision
AI --> FCS
AI --> Combat : same intent rules
Combat --> Events
Loot --> Events
World --> View : render snapshot
World --> Camera
World --> HUD
Events --> HUD
Events --> View
@enduml
```

建議資料結構：MechSpec / FcsProfile / WeaponSpec / SquadSpec / EntityState / InputIntent / CombatState / CombatEvent / MissionState；用可序列化資料、穩定 entityId，避免每個 NPC 都複製一套 combat 實作。

- 固定 60Hz simulation tick（可降為 30Hz，但必須保證時間窗、輸入緩衝及射擊碰撞正確）；render loop 與 sim 分離，插值呈現。
- frame delta clamp，限制 catch-up steps，頁面進入背景即暫停（不要讓敵人繼續殺玩家或模擬爆炸）。
- AI 決策 5–10Hz staggered，動作與碰撞每 sim tick；目標/LOS 檢查按需節流，但玩家火控與操作回應即時。
- 投射物使用上一位置至目前位置的 swept segment collision；射擊要查世界遮擋及敵機碰撞，禁止穿牆。
- 隨機數使用可指定 seed 的 PRNG；可重現 AI/掉落/測試。
- 生命週期：load → ready → playing → paused → success/fail → dispose/restart；每次重設實例，清除輸入、timers、音源、事件、GPU resources 或復用明確快取。
- Sim 不必依賴 Three.js Object3D；使用矩陣/小型向量資料，render 只讀狀態，測試不需 WebGL 也能驗證核心戰鬥。

## 5.3 推薦 repo 結構（可依實際需求調整）

```text
/
  MECHA_EXTRACTION_DEMO_SPEC.md
  README.md
  DESIGN_CHANGES.md
  package.json
  package-lock.json
  src/
    app/                 # lifecycle / mount / PWA
    sim/
      config/            # mechs / FCS / weapons / squads / balance
      world/             # entities, map collision, nav
      input/             # intents
      combat/            # attacks, cancel, guard, damage
      ai/                # allies / enemies / boss
      mission/           # salvage, objectives, extraction
    render/              # camera, models, animation, VFX
    ui/                  # touch controls + HUD
    audio/
  public/
    assets/
      models/            # GLB runtime
      textures/
      ui/
      audio/
      assets.manifest.json
    manifest.webmanifest
  art/
    concepts/            # AI concept references (not all served)
    source/              # editable .blend etc.
  scripts/
    build_assets.py       # Blender --background
    validate_assets.py   # files, nodes/clips, manifest
  tests/
    unit/
    e2e/
  docs/
    ASSET_LICENSES.md
    TEST_REPORT.md
    screenshots/
```

---

# 6. 素材生產方案（Codex 如何「直接生成美術」）

## 6.1 已查證實作方法

官方案例表明 Codex 可用 ImageGen 生成概念稿、紋理、精靈圖及美術參考，並用程式與 Blender 等工具實際建立 3D 幾何、動畫、材質及輸出資產。不是用 2D 圖片模型直接生產完整骨骼 GLB 的保證。

- OpenAI 官方文章 Building games with Astra：先生成各視角飛船概念稿，再在 Blender 建模，控制三角面與材質批次後供網頁遊戲使用。
- Little Ritual：建立可編輯、具有命名零件的 Blender 3D 資產，再迭代瀏覽器遊戲、手機操作及相機。
- Tiny Rails Rollercoaster：ImageGen 作美術方向，Three.js 作遊戲場景、相機、動畫。
- Brick Platformer：示範 Game Studio、ImageGen 和 Playwright Interactive 協同，但本案為 3D，不採用 2D Phaser 作主要引擎。
- Physics museum：編寫可重現的 Blender 生成腳本與可編輯 .blend 檔、再匯出網頁模型。

相關來源在第 11 章。實際 Codex 客戶端/CLI/雲端環境可用插件及工具可能不同，必須現場檢查，不能假定所有工具已安裝。

## 6.2 主路線：AI concept → Blender Python → GLB → Three.js

1. **Art bible**：原創近未來工業機甲、分段裝甲、外露液壓與機械關節、低飽和冷金屬配警示色，具明確重量感、輪廓清楚。目標是細節適中的 stylized hard-surface，不追求寫實電影級。
2. **用 ImageGen（若可用）**：同風格生成玩家機甲及 Boss 概念稿、前/側/後參考、武器、地圖環境、工業材質、App icon。生成圖供建模參考或直接作可用紋理/UI/背景，不拿來當假 3D 機體。
3. **程序化 Blender**：Codex 寫 Python bpy 建模腳本，創造可編輯零件、關節 pivot、裝甲斜面、層疊輪廓、液壓桿、推進器、感測器、肩膀與武器，建立 PBR 材質與命名插槽。保存 .blend，產生可重複編譯腳本。
4. **動畫**：機械關節適合 rigid segmented animation（個別父子節點轉動）或簡單 armature；idle、walk/strafe、boost、rise/fall/land、shoot、melee1/2、guard、hit、destroy。Boss 需移動/蓄能/掃射/衝擊/受擊/死亡；敵機可共用合適 rig + 動畫。
5. **匯出**：GLB、合理 UV/法線、統一比例及朝向、材質、動畫名稱、socket 節點；Blender → glTF 座標轉換後驗證面向與尺度。根節點原點在腳底/地面；武器與機體不分離漂移。
6. **驗證/預覽**：離線產生正面、側面、背面與 3/4 預覽，查輪廓、關節旋轉、材質及穿插；Three.js 中逐個測試 clip、角色縮放、shadow、機體部位及武器火光。
7. **整合**：戰鬥 event 在生效窗觸發音效、Muzzle flash、命中/粒子、推進尾焰；程式 AnimationMixer 混合，不依動畫回呼作唯一傷害裁決。
8. **驗收**：截取玩家、兩友軍、敵組、Boss、手機戰鬥 HUD、撤離完成畫面；至少一次真實戰鬥錄影（若環境可錄製）而非只有模型渲染圖。

Windows 類似命令（實際 executable 依安裝位置）：

```powershell
blender --version
blender --background --python-exit-code 1 --python scripts/build_assets.py -- --out public/assets/models
```

此命令須由 Codex 建立腳本後驗證。若 Blender 不在 PATH，請使用可執行檔完整路徑；WSL 專案應確認可使用 Linux Blender 或透過既有 Windows Blender 呼叫與路徑轉換，不要求為此重建系統。

## 6.3 備援路線：開放 3D 素材 + 原創改裝/程序關節

如 Blender/ImageGen 或素材生成能力受限：

- 候選：Quaternius Animated Mech Pack，原頁標示 CC0 與可商用，包含 4 種機甲及動畫（下載後檢查實際格式，可能需要 Blender 從 FBX 匯出）。模型外型未必符合主角，因此可用部分適合的模型作敵機/Boss 基礎，或作完整備援。
- 候選：Kenney 的科幻/工業場景道具與 UI 包、Poly Haven 的適用金屬材質/環境資產。下載前核對每一資產頁面及實際授權。未驗證到授權，則不納入。
- Codex 可自行用 Three.js 幾何、模組化節點、合併材質、機械動畫創建原創機甲，或用 GLTFExporter 匯出支持的幾何/動畫，不強制 Blender 成為執行期依賴。
- 不要讓最終遊戲只剩盒子人、膠囊碰撞體、粒子方塊或平面貼圖即當成機甲。即使程序化也必須有明顯肩部、關節、裝甲、武器、腿/推進器與機甲剪影，Boss 有獨立輪廓。
- 外部付費 Image-to-3D API（例如 Meshy/Tripo 類）只列為可選後續，不是本 Demo 必要工具；如果採用，要先取得使用者對帳號、費用、授權及預算同意。其 mesh 仍需重拓樸、材質、rig、動畫及手機優化，不可直接假定遊戲可用。
- 若無網路/下載受限，使用程序化模型、程序紋理與原創 Web Audio 不阻塞 demo。

## 6.4 資產清單與完成門檻

| 類別 | 最少完成數量 | 要求 |
|---|---:|---|
| 玩家機甲 | 1 | 原創中高階雙足、明顯武器與背部推進器 |
| 友軍機甲 | 2 | 輪廓與部件至少有重裝/輕型可辨識差異 |
| 敵方機甲 | 3 種變體 | 共 6 台；可共用骨架與零件，不只換顏色 |
| MA Boss | 1 | 獨立 mesh/rig/輪廓，具有掃射炮與預警 |
| 戰鬥動畫 | 玩家至少 10 類 | idle, walk, strafe, boost, rise/fall/land, shoot, melee1, melee2, guard, hit, destroy（必要動作可組合） |
| 場景 | 1 | 基地工業廢墟、掩體、入口、撤離區、Boss arena |
| VFX | 至少 8 種 | 推進、主槍、重槍、格鬥弧、命中、防禦、爆炸、Boss 預警 |
| 物件 | 資料箱、殘骸、Boss 核心、撤離標識 | 需可視、可互動 |
| UI | 鎖敵/雷達/部件圖示、控制圖示、App icon | 原創 AI 產圖/自製/CC0，少文字、控制清楚 |
| 聲音 | 至少 7 類 | 推進、射擊、格鬥、命中、防禦、Boss 預警、撤離/結果；可 Web Audio 合成 |

機械骨架/節點最低約定（可按實際 rig 增補，但提供 mapping）：root、pelvis、torso、headSensor、left/right arm joint、left/right leg joint、weaponMount、muzzle、thrusterL/R；Boss 獨立 muzzle/關節。若使用程序動畫，依同名動作提供對應的 pose function，並由狀態機觸發。所有 GLB 應可離線載入，本地檔案不得依賴不穩定外部 URL。

美術品質與性能目標：玩家模型初始 12k–20k tris、普通 NPC 各 5k–12k，Boss 15k–25k；可視情況調低或升高，但優先顧及手機。材質 2–5 個/一般模型，盡量共用 atlas；預設 512–1024 textures，關鍵部位不超過 2048；不需要昂貴寫實光追。

## 6.5 素材授權與可重製

docs/ASSET_LICENSES.md + assets.manifest.json：

- asset id、檔案、來源 URL/作者、授權 SPDX/實際條款、下載日期、修改內容、必要署名；AI 生成記錄工具/日期/簡要 prompt。
- 原創程序化模型註記 repo 內腳本、commit 或相對路徑；同時保存 .blend/sources 或可從腳本重建。
- 優先 CC0 或明確允許遊戲再散布/修改的授權；CC-BY 依條款署名。避免非商用、來源不明、禁止重分發的素材，以及未經授權的既有 IP 模型。
- 發佈包不得包含無權再散布的原素材。若非必要素材不明授權，直接替換。

---

# 7. iOS Web App 部署與性能預算

- 目標先以 iPhone 13 或較新設備作真機參考（暫定；詢問使用者實際機型）；iOS Safari 的 WebGL2 能力需 runtime feature check。
- 首選固定 WebGL2 renderer，避免把 WebGPU 僅有的功能作必要條件；若 WebGL2 初始化失敗，顯示明確診斷而非白屏。
- 以 30 FPS 穩定可玩為最低目標、60 FPS 作較強設備目標。預設 mobile balanced，pixel ratio 上限 1.5；持續慢幀降到 1.0/較低渲染比例，盡量穩定而非每幀跳品質。
- 初始 runtime 資產總傳輸目標 ≤ 20MB（優先更小，量測實際），首屏場景 ≤ 10MB；在 Wi-Fi 連線第一次可理解的 loading progress。這不是已測得數字，超標報告並優化。
- 每幀 draw calls 目標 ≤ 180（量測並盡量減），場景 static instancing/合併 geometry；同模型與材質共用 cache，對遠距離敵機降低 animation update/LOD。
- 簡單燈光：1 主光 + ambient/hemisphere。預設低成本 blob shadow 或小型 shadow map，不強制反射、全場動態陰影、SSAO、bloom、物理特效。
- VFX 與投射物 pooling；避免 simulation/render 每幀建立大量物件或 DOM。HUD 更新可節流至 10–20Hz（必要狀態變更及時）。
- 顯示 webglcontextlost/restore 的降級 UI；安全暫停，可重試初始化或重開一局，不能無提示卡死。
- PWA 配置 manifest、display: standalone、name/short_name/start_url、192/512 icons、apple-touch-icon、theme color、必要 viewport meta。若使用 service worker，需版本化且清除舊快取；dev 模式禁用 SW，更新後可重載。
- iPhone Safari 可透過「分享 → 加入主畫面 → 可用時選擇打開為 Web App」進入。部分 iOS 功能、使用者手勢、方向鎖定及可用記憶體受版本影響；不宣稱與原生 App 等同。
- 本地調試可由 Codex 啟動 dev server --host 0.0.0.0，使用者於同一 LAN 打開主機 IP:port。僅在可信本地網路使用；不要直接對 Internet 開發服暴露。PWA 安裝/Service Worker 完整驗收以 HTTPS host 作準（手機存取另一台電腦的 HTTP IP 並非 localhost secure context）。
- 靜態 dist/ 可以放使用者已有的 Nginx/Caddy/Cloudflare Pages 或其他 HTTPS 靜態 hosting；如採 Codex Sites 插件也先確認支援所需功能與部署權限。除非本次已獲明確同意，不得公開部署或建立付費資源。

---

# 8. 開發環境準備與 Codex preflight

## 8.1 前置清單（請 Codex 真實檢查後才請使用者操作）

| 依賴 | 必須/選用 | 怎麼處理 |
|---|---|---|
| Codex（桌面/CLI/受支援環境）與 repo 寫入 | 必須 | 使用者開新專案並交付此文件；檢查目錄、git status、AGENTS.md、工具權限 |
| Node.js + npm | 必須 | 建議 Node 22.12+ 或相容更新的 LTS；以鎖定的 Vite/依賴實際要求為準；node -v、npm -v |
| Git | 建議 | git --version；已有 repo 不重新初始化或覆蓋 |
| Blender LTS | 強烈建議 | blender --version；若缺少，請使用者安裝官方 Blender LTS 或批准自行安裝；可用程序化 Three.js/開放素材備援 |
| ImageGen / Game Studio（Codex skills/plugins） | 選用，強烈建議 ImageGen | 先檢查本環境是否實際可呼叫；官方案例出現 @game-studio、$imagegen、@playwright-interactive，但名稱/可用性可因環境不同；用可用插件目錄/Skills UI，不臆造安裝命令 |
| Playwright browser runtime | 開發驗證需要 | npm 安裝專案 test deps，npx playwright install chromium webkit；若系統依賴缺少/權限阻塞，先說明需要的具體安裝 |
| Python 3（非 Blender 執行環境） | 建議 | 素材驗證/輔助腳本，python --version 或 python3 --version；Blender 自身帶 Python |
| 外部素材下載網路 | 選用 | 僅從已查驗授權來源下載；網路受限需明確列出資源 URL 或改用離線生成 |
| iPhone + Safari/同 LAN 或 HTTPS host | 最終真機驗收需要 | 使用者實際機型、iOS 版本、網頁開啟方式；Codex 提供步驟與測試清單 |
| 付費 3D AI / OpenAI API Key / Mac / Xcode | 不需要 | Web App 不需要 Mac 或 Apple Developer 帳號；本次不強迫準備 |

使用者是 Windows/WSL 開發環境時，建議將專案 Node/CLI 工具放在同一 OS 路徑；例如 Blender 在 Windows 而 npm 專案在 WSL，先明確資產 export 路徑，避免混用 Windows 與 Linux node_modules。Python 驗證腳本不得下載、執行不明第三方程式。任何憑證僅留本地環境變數，不提交 Git。

第一個 Codex 回覆應只列真正阻塞項、可立即執行的步驟，以及必要時一個要求使用者安裝/允許的決策。若僅缺 ImageGen，而程序化/開放素材可完成，就先做。資料表中不是全部都要使用者手動裝。

## 8.2 標準啟動命令（建立專案後）

```text
npm ci
npm run dev -- --host 0.0.0.0
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
npm run preview -- --host 0.0.0.0
```

Codex 需在 package.json 實際提供上述 scripts，確認乾淨安裝可運作。新專案第一次建立可用 npm install 生成 lockfile；重建以 npm ci；測試可使用 Node 兼容版本。README 說明 Windows/WSL、LAN 及 HTTPS 手機操作方式。

---

# 9. Codex 施工順序與 checkpoint

每個 stage 完成後必須真實執行相關測試、檢查瀏覽器畫面與 console，再往下做。若必須簡化，保住戰鬥、手機觸控、回收撤離和正確 NPC 數量，不犧牲核心機制。素材與戰鬥可交錯迭代。

| 階段 | 交付 | 必過門檻 |
|---|---|---|
| S0 Preflight | tool audit、原始 repo 檢查、架構/素材路線 | 有阻塞才請使用者準備；可立即工作的部分先做 |
| S1 基礎 3D 輸入 | Vite、WebGL2、相機、player/敵暫模、地形、觸控 HUD | 玩家多指移動+按鍵，第三人稱可見完整渲染機體；無穿牆、無頁面滑動 |
| S2 戰鬥垂直切片 | FCS、推進、武器、格鬥、防禦、取消、受擊 | 對一敵實際完成戰鬥；合法取消有成本，射擊可被掩體擋；核心 unit tests |
| S3 完整戰場 | 兩友軍、三組各兩敵、陣形指令、Boss 狀態機、完整地圖 | 10 個初始機械實體；友軍能救援，敵組有不同區域行為，Boss 三種攻擊可辨識 |
| S4 單場循環 | 回收、計時、撤離、勝敗、重玩 | 兩個完成但同一模式：取資料安全撤離；額外打 Boss 再撤離；失敗/重玩可用 |
| S5 美術生產/整合 | 原創模型、動作、環境、VFX、聲音、icon、授權記錄 | GLB/節點/動畫驗證、正背側預覽、遊戲全程畫面可讀；無未處理的大量占位 |
| S6 iOS 調校 | manifest、橫向、safe area、背景暫停、效能量測、WebKit 測試 | 桌面+mobile emulation 正常；實機手感/效能驗收如無設備須列待驗 |
| S7 最終交付 | README、build、seed、screenshots、tests、報告 | 乾淨 npm ci/build 通過；有完整可玩路徑、未驗事項、修復記錄 |

不應把 S5 的正式模型解讀為必須在所有邏輯完成後才工作；S1 起就用代表性機甲剪影驗證相機/操作。Debug UI 可以裝在 DEV flag 下，不能出現在預設玩家畫面。

---

# 10. 驗收標準（Definition of Done）

## 10.1 功能測試（必做）

- [ ] 初始 1 player + 恰好 2 friendly + 三組各 2 enemy + 1 MA Boss，友軍總 Cost 6000。
- [ ] 程式能驗證二、三、四人有效編成與拒絕非法 Cost/人數；無需真人隊伍 UI。
- [ ] 玩家能移動、躍升、推進、射擊、重武裝、格鬥兩段、防禦與切換敵方目標。
- [ ] 自動火控正確取得和切換候選，死亡/遮蔽/超距處理；不鎖定友方；迅速側移可避開投射物。
- [ ] 推進耗盡、恢復、合法取消、非法取消、二段格鬥、命中去重、遮蔽及防禦角測試。
- [ ] NPC 非假模型：會遭受傷害、攻擊、重尋路；集火及集合有效；在設計的可行場景會救援被壓制玩家。
- [ ] 3 個敵組巡邏/警戒/交戰分開，Boss 有 3 種預警攻擊與二階段。
- [ ] 資料箱可回收、殘骸可搜刮；缺少任務資料不能完成撤離；靠近平台並維持 5s 可撤離。
- [ ] 玩家死亡/時間用盡正確失敗，任務完成正確成功，撤離結算及重啟無殘留。
- [ ] 完成一局「取得資料即撤離」；另完成一局「擊倒 Boss、回收核心並撤離」。後者可用調校後的合理難度，不能靠作弊當成唯一通關證據。
- [ ] 模型非平面圖假裝 3D；每個核心動作相應動畫，無重大穿模、錯向，HUD 清楚且戰鬥視野可見。

## 10.2 自動測試策略

- Vitest 覆蓋純 sim/config：cost、FCS、碰撞、推進、取消、guard/damage、NPC 指令決策、loot/extraction、match state。固定種子，可對邊界值測試。
- 用 Playwright Chromium + 真正 WebKit project（browserName: 'webkit'，iPhone landscape device emulation）開啟網站，擷取 screenshot、console error、pageerror，測試 HUD、start/reset/結果、核心動作。
- 開發專用 debug seed/狀態讀取與 deterministic harness 可以協助端到端測試；不公開任意改 HP/跳關，不將只跑測試 hook 誤報為真人操作通關。
- 自動化 mobile emulation 驗證 viewport 及觸控事件的基本流程；真實多指、Safari GPU/效能、Safari 加主畫面仍需實機驗證，不能只靠 WebKit 桌面 emulation。
- 記錄實際測試命令、通過/失敗項、平台、裝置、版本、渲染品質、FPS（取至少 60 秒代表性戰鬥含 Boss 的 median 與 p95 frame time）、初始資產大小、首次可操控時間（註明網路條件）、draw calls；效能不符需有修正方案及測得結果。
- 至少在真機完成 3 個場景：橫向多指移動+射擊+推進、目標切換/格鬥取消/Boss 預警、回收撤離與重玩。另檢查直轉橫、切背景回來、Safari 與主畫面模式、靜音。

## 10.3 使用者試玩設計問題（不是自動化測試能取代的）

1. 是否在不熟悉 FPS 的前提下仍可快速上手？
2. 玩家是否感覺自己在駕駛有質量與性能差異的機甲？
3. 推進消耗/取消/防禦是否有真正的時機取捨，而非無限連打？
4. 隊友是否在需要時提供可觀察的幫助，而不是自動打完所有敵人？
5. 鎖敵切換是否足夠直覺，能自然救援或支援友軍？
6. 是不是願意再玩一次、採不同路線或挑戰 Boss？

Demo 不必證明未來 PvP 可平衡。下一階段才是多人驗證 2 高 Cost vs 3～4 低 Cost、機體定製及資產搜打撤經濟。

## 10.4 最終交付

- 可執行 repo（source、lockfile、runtime assets、可編輯 assets/source 或可重現 scripts），非只有 preview URL。
- npm run build 產出 dist/，可部署 HTTPS 靜態主機。
- README：依賴、指令、操作、iPhone 開啟、部署、素材、生效的設定參數。
- DESIGN_CHANGES.md：偏離本規格的決策及數值調整理由。
- ASSET_LICENSES.md / assets.manifest.json：完整授權與生成 provenance。
- TEST_REPORT.md：自測與真機/未測項目，screenshot/影片（如可錄影）。
- 如尚無真機或部署權限：仍交付完整本地可玩 repo，提供明確試玩方式並把「iOS 真機未驗證」列為待辦；不能以環境限制直接宣稱全部完成。

---

# 11. 查證來源（官方 / 素材原站）

查閱日期：2026-12-21。下列為方法和工具資料來源，非宣稱已對此 Demo 完成安裝/下載或效能實測。

1. OpenAI Developers, **Building games with Astra** — 3D 概念圖 → Blender 生成 → Three.js / runtime art 工作流程  
   https://developers.openai.com/blog/how-to-build-games-with-astra
2. OpenAI Showcase, **Little Ritual** — 3D browser game、editable Blender assets、named parts、mobile controls  
   https://developers.openai.com/showcase/little-ritual
3. OpenAI Showcase, **Tiny Rails Rollercoaster** — ImageGen + Three.js  
   https://developers.openai.com/showcase/tiny-rails-rollercoaster
4. OpenAI Showcase, **Brick Platformer** — Game Studio、ImageGen、Playwright Interactive 範例（2D，非本案引擎）  
   https://developers.openai.com/showcase/brick-platformer
5. OpenAI Showcase, **Physics museum** — reproducible Blender asset script  
   https://developers.openai.com/showcase/physics-museum
6. Blender Python API, **Use Blender without its User Interface**  
   https://docs.blender.org/api/main/info_tips_and_tricks.html
7. Blender Manual, **glTF 2.0 import/export and animations**  
   https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html
8. Three.js, **WebGLRenderer** / **Loading 3D Models** / **GLTFLoader**  
   https://threejs.org/docs/pages/WebGLRenderer.html  
   https://threejs.org/manual/pages/loading-3d-models.html  
   https://threejs.org/docs/pages/GLTFLoader.html
9. Vite, **Getting Started**（Node 要求以實際版本為準）  
   https://vite.dev/guide/
10. Playwright, **Emulation**（明確區別模擬與真機）  
    https://playwright.dev/docs/emulation
11. Apple, **Turn a website into an app in Safari on iPhone**  
    https://support.apple.com/guide/iphone/iphea86e5236/ios
12. Quaternius, **Animated Mech Pack**（原頁 CC0，實際素材使用前再次核對）  
    https://quaternius.com/packs/animatedmech
13. Godot, **Exporting for the Web — mobile considerations**（替代引擎風險）  
    https://docs.godotengine.org/en/latest/tutorials/export/exporting_for_web.html
14. Kenney / Poly Haven（可選候選，未指定/下載具體素材；每個檔案先確認授權）  
    https://kenney.nl/assets  
    https://polyhaven.com/

---

# 附錄 A — 一鍵交接 Prompt

以下可直接貼給 Codex，並將本文件放進 repo 根目錄。

> 請完整讀取 MECHA_EXTRACTION_DEMO_SPEC.md，作為本專案的 GDD + TDD + 驗收標準。你要交付一個能在 iPhone Safari 及加入主畫面模式運行的原創第三人稱 3D 機甲搜打撤 Web App Demo。請先檢查現有 repo、Node、Blender、ImageGen/可用遊戲技能、Playwright 及資源下載能力。如果有無法自行解決的必要前置需求，請集中告訴我需要安裝或核准哪些工具、為什麼、如何操作，並先做不被阻塞的工作。請依 S0–S7 實作、測試、迭代，不要止於規劃。AI 生成概念稿與 Blender Python 建模/動畫輸出 GLB 是優先美術路線；若工具不可用採開放授權素材或原創程序化建模，但最終機體不能只是立方體占位。遵守固定模式、兩名 NPC 隊友、三組 NPC 敵人與一個 MA Boss，優先第三人稱鎖敵、推進/武裝資源、取消、攻防時機與隊友配合。不得仿製既有 IP 角色和畫面。完成實際回收撤離流程、手機多指操作、可重複執行的測試和本地啟動/部署文件。沒有真機時列出未驗證項，不宣稱已驗證 iOS。未經我的允許不要開通付費服務或公開發佈。

# 附錄 B — 本文暫定設計決策

- 6000 Cost、玩家 2500/兩隊友 2000+1500、各敵組兩台、場地規模、敵機/武器/時間數值，都是為降低 Demo 歧義而設定，待試玩調整。
- 任務資料箱為必要回收目標、Boss 為可選高價值支線，因「搜打撤」不能退化成必須清場的 PvE 競技關卡。
- 本次不實作團隊重生池、真人多隊編成、機庫、局外經濟及完整手動瞄準；火控、Cost 與部件數據化，為後續預留介面。
- 預設 iPhone 13 或較新為參考測試機，沒有確認使用者實機型號。
- Three.js / Vite / WebGL2 是第一版實作建議，不是使用者指定的引擎；尚未在本次任務中實作遊戲或驗證效能。
