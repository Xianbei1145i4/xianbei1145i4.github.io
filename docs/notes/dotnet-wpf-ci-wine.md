---
title: GitHub 私有镜像、Linux 编 .NET WPF 与 Wine 运行备忘
description: 公开仓库转私有镜像避坑、ubuntu-latest 跨平台构建 .NET 10 Windows WPF 单文件程序，以及 Arch Linux 隔离 Wine 前缀运行 WPF 速查
---

# GitHub 私有镜像、Linux 编 .NET WPF 与 Wine 运行备忘

## 一、公开仓库转私有开发（镜像与 Actions 额度防烧）

GitHub 不允许把公开仓库的原生 Fork 改为 Private；若要私有维护并保留上游同步能力，需要新建独立私有库并通过裸仓库镜像推送历史：

```bash
# 1. 创建私有仓库并先关闭 Actions，避免推送上游分支瞬间烧掉私有库分钟数
gh repo create <owner>/<private-repo> --private
gh api -X PUT repos/<owner>/<private-repo>/actions/permissions -F enabled=false

# 2. 裸克隆上游并仅推送 branches 与 tags（不要用 --mirror，否则会带入只读 refs/pull/* 被拒）
git clone --bare https://github.com/<upstream-owner>/<upstream-repo>.git /tmp/mirror.git
git -C /tmp/mirror.git push --all ssh://git@ssh.github.com:443/<owner>/<private-repo>.git
git -C /tmp/mirror.git push --tags ssh://git@ssh.github.com:443/<owner>/<private-repo>.git
rm -rf /tmp/mirror.git

# 3. 本地克隆并设置只读 upstream 防止误推
git clone ssh://git@ssh.github.com:443/<owner>/<private-repo>.git <local-dir>
git -C <local-dir> remote add upstream https://github.com/<upstream-owner>/<upstream-repo>.git
git -C <local-dir> remote set-url --push upstream no_push
```

> 关键顺序：先禁用 Actions → 镜像历史并切好默认分支 → 删改上游多平台矩阵工作流（如 `macos-latest` 10x / `windows-latest` 2x）→ 再重新启用 `enabled=true`。另外，若 GitHub Token 缺少 `workflow` scope，涉及 `.github/workflows/` 的提交须走 SSH 推送；若 22 端口被拦截可改走 `ssh.github.com:443`。

---

## 二、Linux (`ubuntu-latest`) 跨平台构建 `.NET 10` Windows WPF 单文件程序

当 `.csproj` 开启 `<EnableWindowsTargeting>true</EnableWindowsTargeting>` 与 `<PublishSingleFile>true</PublishSingleFile>` 时，可以直接在 `ubuntu-latest`（1x 免费分钟数）交叉发布 Windows `PE32+` 单文件程序：

```bash
# Linux runner 上对 net10.0-windows 测试项目仅做编译校验（无法直接 dotnet test）
dotnet build "<TestProject>.csproj" -c Release -p:Platform=AnyCPU --nologo

# 发布需要目标机安装 .NET 10 Desktop Runtime 的轻量单文件
dotnet publish "<AppProject>.csproj" \
  -p:Configuration=Release \
  -p:Platform=x64 \
  -p:DeleteExistingFiles=true \
  -o ./artifact \
  --no-self-contained

# 如需免安装运行时的独立单文件包，将末尾参数替换为 --self-contained true
```

工作流产物的手动触发、盯盘与拉取速查：

```bash
# 手动触发 workflow_dispatch
gh workflow run build-windows.yml --repo <owner>/<private-repo> --ref <branch> \
  -f configuration=Release -f architecture=x64

# 盯紧最新一次运行直至完成，并下载对应 Artifact
gh run watch <run-id> --repo <owner>/<private-repo> --exit-status
gh run download <run-id> --repo <owner>/<private-repo> -n <artifact-name>
```

---

## 三、Arch Linux 隔离 Wine 前缀运行 `.NET 10` WPF 应用

为避免污染主 `~/.wine`，为单个 `.NET 10` WPF 应用建立独立 64 位前缀。WiX `.exe` 安装器在 Wine 下极易卡死，直接解压官方便携版 Runtime `.zip` 更稳：

```bash
PREFIX="$HOME/Projects/app-test/wineprefix"

# 1. 初始化独立 64 位前缀（屏蔽 Mono/Gecko 弹窗）
WINEPREFIX="$PREFIX" WINEARCH=win64 WINEDLLOVERRIDES="mscoree,mshtml=" wineboot --init
WINEPREFIX="$PREFIX" wineserver -w

# 2. 禁用 WPF 硬件加速，防止 D3D9 / Wayland 下窗口黑屏
WINEPREFIX="$PREFIX" wine reg add 'HKCU\Software\Microsoft\Avalon.Graphics' \
  /v DisableHWAcceleration /t REG_DWORD /d 1 /f

# 3. 软链系统 Noto CJK 字体，避免中文渲染为方块
mkdir -p "$PREFIX/drive_c/windows/Fonts"
ln -sf /usr/share/fonts/noto-cjk/NotoSansCJK-Regular.ttc "$PREFIX/drive_c/windows/Fonts/"
ln -sf /usr/share/fonts/noto-cjk/NotoSansCJK-Bold.ttc "$PREFIX/drive_c/windows/Fonts/"

# 4. 解压官方便携版 dotnet-runtime 与 windowsdesktop-runtime 到 Program Files\dotnet
mkdir -p "$PREFIX/drive_c/Program Files/dotnet"
unzip -oq dotnet-runtime-10.0.16-win-x64.zip -d "$PREFIX/drive_c/Program Files/dotnet"
unzip -oq windowsdesktop-runtime-10.0.16-win-x64.zip -d "$PREFIX/drive_c/Program Files/dotnet"

# 5. 验证运行时已识别（需包含 Microsoft.NETCore.App 与 Microsoft.WindowsDesktop.App）
WINEPREFIX="$PREFIX" DOTNET_ROOT='C:\Program Files\dotnet' DOTNET_EnableWriteXorExecute=0 \
  wine 'C:\Program Files\dotnet\dotnet.exe' --list-runtimes
```

精简可复用的启动脚本模板：

```bash
#!/usr/bin/env bash
set -euo pipefail
export WINEPREFIX="$HOME/Projects/app-test/wineprefix"
export WINEARCH="win64"
export DOTNET_ROOT='C:\Program Files\dotnet'
export DOTNET_EnableWriteXorExecute=0
export LANG="zh_CN.UTF-8"
export LC_ALL="zh_CN.UTF-8"
cd "$HOME/Projects/app-test/app"
exec wine "./App.exe" "$@"
```

---

## 四、WPF 个人工具微调备忘（OkLCH 主题与外置 JSON 配置）

- **OkLCH 动态换色与索引对齐**：采用 `(Hue, LightAdjust, ChromaAdjust)` 参数表计算整套主题资源刷时，枚举值顺序与 UI 下拉列表数组索引必须保持严格一致；切色或拖动自定义 `H/S/L` 滑块后及时触发资源重算与窗口背景刷新，并注意用标志位防重入以免触发多余的 `SelectionChanged` 递归。
- **易变参数外置本地 JSON**：将需要频繁微调的地址、端口或预设列表抽到同级本地 JSON（如 `AppConfig.json`），首次启动缺失时自动生成带中文说明的示例模板；解析端启用 `PropertyNameCaseInsensitive`、`JsonCommentHandling.Skip` 与 `AllowTrailingCommas`，异常时记录警告并回退默认值，避免每次改配置都要重新走一遍编译发布。
