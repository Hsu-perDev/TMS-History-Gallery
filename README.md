# 淡江中學校史館｜線上虛擬博物館

[進入虛擬展館](https://hsu-perdev.github.io/TMS-History-Gallery/) · [文物典藏室](https://hsu-perdev.github.io/TMS-History-Gallery/artifacts.html) · [參考館藏](https://tms.howard.taipei/history/)

從八角塔序廳出發，拖曳畫面環視展場，點選光點就能放大照片、閱讀展品故事。從「展區地圖」或按數字鍵 1–6 切換展區，也可以從「館藏圖錄」搜尋展品。

## 八角塔序廳校史影片

綠色展示牆播放使用者提供的《百年淡江｜從滬尾走向世界》60 秒影片。網頁版為 720p H.264 / AAC MP4，保留原音及內容。點擊展示牆播放，點選放大按鈕以完整播放器觀看；離開展區或離開網站時暫停。影片與畫面隨相同的展場相機透視變化，亦支援較低效能裝置的全景模式。

## 器物與時光 · 文物典藏室

典藏室與主展館採相同導覽介面：九座展櫃與入口共十個 360° 環視定點，點選地面、光點、展櫃縮圖或地圖即可參觀。空間重繪為紅磚、暖色吊燈、深木色與墨綠展櫃，以預先渲染的全景及單一輕量 WebGL 紋理顯示；不支援 WebGL 時使用 Canvas 全景投影。文物先以十二個預渲染立體視角快速顯示，可縮放、旋轉、切換原館照片或按「即時 3D」載入可自由旋轉的模型。模型套件只在請求即時 3D 時載入，避免入館時建立大量模型。

所有模型皆依原館公開史料重建，並非實物掃描或正式尺寸測繪。各展品分別標註原館記載的館藏、歷史形態示意與無法確認的部分。

## 在本機開啟

下載並解壓縮本專案，在包含 `index.html` 的根目錄執行以下指令。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

使用瀏覽器開啟 [http://127.0.0.1:8000/](http://127.0.0.1:8000/)。網站使用 JavaScript 模組，不需安裝前端套件。瀏覽器無法啟用 3D 渲染時會切換至全景模式。

## 檔案導覽

- `artifacts.html`、`artifacts.js`、`artifacts.css`、`collection-panorama.js`、`museum-models.js`、`artifacts-engine.js`、`objects-data.js`、`objects/` 負責典藏室、輕量 360° 全景、模型建構及快速預覽。
- `collection.js`、`sources.json`、`art/` 存放展區資料、史料出處與文物影像。
- `renderer.js`、`room/` 存放立體場景程式、模型與材質。
- `panorama.js`、`panos/` 負責六個展區的全景模式。
- `index.html`、`style.css`、`app.js`、`panels.js`、`icons.js` 負責導覽介面與互動。

## 來源與使用

這是依據[新北市私立淡江高級中學校史館](https://tms.howard.taipei/history/)館藏設計的虛擬展覽。展廳配置與八角塔模型為創作示意，與實際空間可能不同。

史料及影像出處見各展品說明。除另有標示外，改編內容採[創用 CC 姓名標示－非商業性－相同方式分享 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) 授權。部分影像權利歸原權利人，另行使用前請向原館確認。第三方程式與字型的授權文件收錄於 `vendor/`。
