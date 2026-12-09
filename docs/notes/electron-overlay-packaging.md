---
title: Electron 透明桌面浮层与 Windows 绿色打包备忘
description: Electron 透明置顶与智能鼠标穿透、esbuild 多目标极速构建、国内镜像拉取、portable.flag 便携存档与 rcedit 写图标/PE 元数据速查
---

# Electron 透明桌面浮层与 Windows 绿色打包备忘

## 一、透明置顶窗口与按区域鼠标穿透

制作桌面悬浮窗 / 桌宠层时，核心问题是既要置顶显示实体，又不能让大片透明区域挡住底层窗口点击：

```ts
const win = new BrowserWindow({
  transparent: true,
  frame: false,
  alwaysOnTop: true,
  skipTaskbar: true,
  hasShadow: false,
  resizable: false,
  webPreferences: {
    preload: path.join(__dirname, 'preload.js'),
    contextIsolation: true
  }
})

// 默认穿透整个透明层，但仍向渲染进程转发鼠标移动事件
win.setIgnoreMouseEvents(true, { forward: true })
```

渲染层监听 `pointermove` / 命中状态，在鼠标进入实体或操作胶囊时通知主进程关闭穿透，移回空白桌面时立即恢复：

```ts
ipcMain.on('overlay:set-hit', (_event, isOverInteractive: boolean) => {
  win.setIgnoreMouseEvents(!isOverInteractive, { forward: true })
})
```

---

## 二、轻量 esbuild 构建与国内镜像装 Electron

对于主进程 + 预加载脚本 + 多渲染页的轻量桌面应用，直接用 `esbuild` 分目标打包（单次构建通常在数百毫秒内），省去重型打包器与独立 DevServer 开销：

```js
// scripts/build.mjs 思路：并行构建 main / preload / renderer 多入口
await Promise.all([
  esbuild.build({ entryPoints: ['src/main/main.ts'], platform: 'node', bundle: true, external: ['electron'], outfile: 'dist/main/main.js' }),
  esbuild.build({ entryPoints: ['src/main/preload.ts'], platform: 'node', bundle: true, external: ['electron'], outfile: 'dist/main/preload.js' }),
  esbuild.build({ entryPoints: ['src/desktop/index.ts', 'src/ui/index.tsx'], bundle: true, outdir: 'dist/renderer' })
])
```

全新环境安装依赖时，如果从 GitHub Releases 拉取 Electron 二进制卡慢，可指定国内镜像后重跑安装脚本：

```powershell
# PowerShell
$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'
node .\node_modules\electron\install.js
```

```bash
# Bash
ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/' node ./node_modules/electron/install.js
```

---

## 三、Windows 便携绿色版、存档隔离与 `rcedit` 写图标

- **免安装便携存档（`portable.flag`）**：在打包脚本中于可执行文件同级放置 `portable.flag` 标记文件；启动时检测到该文件即把存档目录切到程序同级 `save/save.json`（否则回落 `%APPDATA%`），并在存档 JSON 中维护版本号（如 `SAVE_VERSION`），启动读取旧版存档时执行向前兼容迁移，保证版本升级不丢进度。
- **`rcedit` 写入多尺寸图标与 PE 元数据**：将矢量 SVG 栅格化为包含 `16–256px` 多分辨率的 PNG-in-ICO 文件，打包后用 `rcedit` 直接修改拷贝出来的 `.exe`（避开直接修改 `node_modules/electron` 缓存本体）：

```js
import { rcedit } from 'rcedit'

await rcedit('release/App.exe', {
  icon: 'build/app-icon.ico',
  'version-string': {
    ProductName: 'AppName',
    FileDescription: 'Portable Desktop App',
    FileVersion: '1.0.0',
    ProductVersion: '1.0.0'
  }
})
```

- **自动化验收隔离存档**：执行无头冒烟测试或自动截图时，显式传入 `--user-data-dir=<tempDir>`，避免污染本机真实用户数据目录。

---

## 四、零依赖 Web Audio 合成音效要点

对于点击、状态切换、提示音等短反馈音效，可直接用浏览器原生 `AudioContext` 振荡器 + 增益包络（ADSR）实时合成，免去随包携带额外音频资源：

- **最小间隔节流**：为高频事件（如连续拖动、批量触发）维护按音效类型划分的 `MIN_INTERVAL_MS` 时间戳表，防止叠音爆音。
- **多窗口去重**：若主进程同时向多个渲染窗口广播状态事件，指定仅由主 UI 窗口或桌面层之一触发播放，避免同一事件响两次。
