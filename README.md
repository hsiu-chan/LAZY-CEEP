<p align="center">
  <img src="assets/logo.png" width="128" alt="LAZY CEEP Logo">
</p>

# LAZY CEEP v1.1.8

北醫 CEEP2 牙科實習表單自動填寫擴充功能（支援 **Tampermonkey / Violentmonkey / iOS Safari Userscripts**、**Chrome / Edge / Brave**、**Firefox 140+** 與 **Firefox for Android 142+**）。

## 支援表單
1. **DC2-住診教學紀錄表**
2. **DC3-門診病歷寫作教學紀錄表**
3. **牙科門診教學紀錄表-全人 (UGY, PGY, R)**（含依病歷推斷科部與地點、AJAX 簽核者查詢帶入）
4. **全人醫療照護課後自評表**（一鍵選擇 `UGY` 並全選「已落實」）

## 主要功能
- 支援貼上多筆病歷、一次匯入多個 `.txt` 檔，或直接**拖曳 `.txt` 檔案丟進面板**，並自動辨識 **UTF-8 / Big5 (ANSI) / UTF-16** 編碼（適用醫院舊電腦匯出之文字檔）。
- 支援「一鍵填入表單」、「填入並暫存」與「一鍵清空表單」，**絕不自動按「送出」**。
- 內建離線臨床心得產生器，亦支援於設定頁填入 Gemini API Key 或一鍵「複製 AI 提示詞」。

---

## 安裝與分發方式

### 1. Tampermonkey / 竄改猴 / iOS Safari（最推薦跨平台）
適用 **Chrome、Edge、Firefox、Android、iPhone / iPad Safari**：
1. 在瀏覽器安裝 **Tampermonkey（竄改猴）** 或 **Violentmonkey**；iPhone / iPad Safari 可於 App Store 安裝免費的 **Userscripts**。
2. 若使用新版 Chrome，請至 `chrome://extensions/` → 點進 Tampermonkey「詳細資料」→ 開啟「**允許使用者指令碼**」（或開啟開發人員模式）。
3. 直接點擊以下連結即可一鍵安裝，之後也會透過 `@updateURL` 自動檢查更新：
   https://raw.githubusercontent.com/hsiu-chan/LAZY-CEEP/main/dist/LAZY-CEEP.user.js
   （或手動複製 `dist/LAZY-CEEP.user.js` 內容新增腳本；點面板右上角 **⚙** 按鈕即可直接設定預設值與 Gemini API Key）。

### 2. Chrome / Edge / Brave（獨立擴充功能）
1. 將 `dist/LAZY-CEEP-chrome-v1.1.8.zip` 解壓縮（或直接使用 `dist/chrome/` 資料夾）。
2. 在瀏覽器網址列開啟 `chrome://extensions/`（Edge 為 `edge://extensions/`）。
3. 開啟右上角「**開發人員模式**」。
4. 點選「**載入未封裝項目**」，選擇解壓後的資料夾即可使用。

> 若要上架 Chrome 線上應用程式商店，可直接上傳 `dist/LAZY-CEEP-chrome-v1.1.8.zip`。

### 3. Firefox（桌面版 140+ 與 Android 手機版 142+）
- **本機測試（暫時載入）**：
  1. 在 Firefox 網址列開啟 `about:debugging#/runtime/this-firefox`。
  2. 點選「**載入暫用附加元件…**」，選擇 `dist/LAZY-CEEP-firefox-v1.1.8.xpi`（或 `dist/firefox/manifest.json`）。
- **永久安裝與分發給同學**：
  1. 由於正式版 Firefox 要求 `.xpi` 須經 Mozilla 數位簽署，可免費註冊 [addons.mozilla.org (AMO)](https://addons.mozilla.org/developers/)。
  2. 上傳 `dist/LAZY-CEEP-firefox-v1.1.8.xpi`，發佈方式選擇「**On your own（自我分發／不公開上架）**」，相容應用程式請同時勾選 **Firefox** 與 **Firefox for Android**，系統會自動簽署並提供已簽署的 `.xpi` 下載。
  3. 將簽署後的 `.xpi` 傳給同學，在電腦或手機版 Firefox 開啟即可永久安裝。

---

## 重新打包指令
修改 `src/` 內的程式碼後，執行：
```bash
node build.js
```
即可重新產生 `dist/LAZY-CEEP.user.js`、`dist/chrome/`、`dist/firefox/`、`dist/LAZY-CEEP-chrome-v1.1.8.zip` 與 `dist/LAZY-CEEP-firefox-v1.1.8.xpi`。
