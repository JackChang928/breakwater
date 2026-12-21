# BREAKWATER 素材來源

清單見 [assets.manifest.json](../public/assets/assets.manifest.json)。製作日期為 2026-12-21。專案未引入第三方機甲、場景、聲音、字型檔或受限制 IP。原創內容並未對外授予開放授權。系統字型只在使用者裝置上呼叫。

## 參考與交付

- OpenAI ImageGen 產生 [港區概念稿](../art/concepts/breakwater.png)，提示重點是白色分層裝甲、紅肩、雙推進器、橘色港口吊車及六足炮塔。僅用作造型參考，未載入遊戲。
- Three.js 程序模型的來源為 src/render/forge.ts、rig.ts、boss.ts。用 npm run assets 建立圖示、九份可離線讀取的 GLB 及 docs/screenshots 內的四視圖。腳本以 GLTFLoader 回讀並核對節點。art/models 內是靜態設計，友軍、敵機與 MA 在執行時由這些程序建模及驅動關節。
- 玩家使用 [Blender 4.5.18 LTS](https://download.blender.org/release/Blender4.5/) 及 [bpy 腳本](../scripts/build_assets.py) 將原創設計分組綁定、增加噴嘴環及動作，生成 [可編輯原始檔](../art/source/Kestrel.generated.blend) 和執行用 [GLB](../public/assets/Kestrel.glb)。18 根骨骼，增加 elbowL/R 及 ankleL/R，16 段上、下身動作。採頂點色，無外部貼圖。遊戲內以 GLTFLoader 和 AnimationMixer 播放，程式在噴嘴及左臂加上尾焰及光刃。
- 雙足由 root、pelvis、torso、headSensor、leftArm、rightArm、leftLeg、rightLeg、kneeL/R、weaponMount、muzzle、thrusterL/R 組成。view.ts 以移速與側向速度、推進、垂直速度、落地計時、武器狀態、格鬥段數、防禦與受擊、死亡時間驅動關節。Leviathan 使用 carapace、strut、turret、muzzle 子節點，boss.ts 負責掃射、蓄能、恢復及擊毀。
- Three.js 為 MIT 授權，隨包保留 [授權文字](../public/three-LICENSE.txt)。Vite、Playwright、Vitest、Biome、Sharp 為開發工具，不進入遊戲執行碼。
