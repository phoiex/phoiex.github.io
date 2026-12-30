# phoiex.github.io

冰柠檬（Ice Lemon）的中英文个人网站。使用 React、TypeScript 和 Vite，构建后输出到 `dist/`。首页中文正文预渲染为 HTML，浏览器接管主题、语言、环境音和画廊。无需数据库和服务器端运行时。

## 手机与轻量版

手机、触屏、窄窗口、开启减少动态效果或省流量的设备默认显示轻量版。点木屋进入书桌，点手账看研究，点电脑看履历。简介和作品墙可以直接下滑浏览。精选画廊先显示缩略图，点开照片后加载大图。

- `?lite=1` 可在电脑上直接打开轻量版。宽屏且使用精细指针的设备默认尝试 3D。移动设备可用 `?3d=1` 尝试 3D，仍遵循减少动态效果、网络和设备性能限制。
- `npm run dev` 和 `npm run build` 自动从原图生成 `public/compact/`，无需提交该目录。
- 构建后执行 `npx playwright install chromium` 和 `npm run test:mobile` 检查手机首屏资源、书桌和画廊。已有 Google Chrome 时也可直接执行 `CHROME_CHANNEL=chrome npm run test:mobile`。

## 本地 3D 试验

在这个工作副本运行 `SKIP_GITHUB_SYNC=1 npm run build`，再运行 `npm run preview -- --host 127.0.0.1 --port 5263`。打开 [湖畔](http://127.0.0.1:5263/#home) 或 [原版对照](http://127.0.0.1:5263/?classic=1#home)。

拖动湖景可以环看木屋。小船、右下角的图标和方向键可以切换全景、船边和木屋剖面。点木屋进入书房，横向拖动、轻扫、触控板横滚和方向键都能转头，纵向滚动仍可浏览整站。Esc 先关闭当前内容，再回到窗前。

- [书桌](http://127.0.0.1:5263/#research)上的手账打开研究手稿，电脑打开履历、近况和计划。底部人像图标显示简介。
- [左侧摄影墙](http://127.0.0.1:5263/#wall)的三张照片可以单独放大。相机打开摄影展。
- [右侧壁炉](http://127.0.0.1:5263/#hearth)旁的唱机与页首环境音开关同步，初始静音。
- [身后](http://127.0.0.1:5263/#library)的两幅装裱作品分别打开项目和论文，木门通往湖畔。

Three.js 在浏览器内生成山谷、松林、木屋和室内陈设。山谷地形与天空分别在 `src/alpine/basin.ts` 和 `materials.ts` 中定义，湖面使用镜像相机。远峰按原版山脊起伏构建，岩面纹理取自 `public/scenes/cabin-morning.webp` 的雪山区域。替换这张图时，需要在 `basin.ts` 中重新校准山脊采样范围。室内由独立的近景模型承接，四面共享相机。改变家具位置时，同步调整 `interiorPlan.ts` 中的投影坐标。四幅 `public/scenes/alpine-*.webp` 用于轻量版和模型加载期间的湖景。无法使用 WebGL 2 或渲染持续严重卡顿时会切换到轻量版。

## 本地预览

推荐 Node.js 22.12+。在项目根目录执行以下命令。

```sh
npm ci
npm run dev
```

检查生产版时运行 `npm run build`，再运行 `npm run preview`，访问终端内的地址。请从 HTTP 服务打开页面，资源基于站点根路径。

## 维护

- 简介、研究、作品、论文、经历和计划集中在 `src/data/`。两个语言版本按 `zh` 和 `en` 组织。
- 新增照片见 [GALLERY_GUIDE.md](./GALLERY_GUIDE.md)。只提交公开的 WebP 与元数据，原片目录由 Git 忽略。
- 开发和构建会刷新 `src/data/repos.generated.json`。GitHub 请求最多等待 3.5 秒。离线、限流或请求失败均保留已提交的快照。GitHub 未识别语言的仓库省略该字段。已安装依赖时可用 `SKIP_GITHUB_SYNC=1 npm run build` 离线构建。
- `public/scenes/` 内含生成的写实风格湖畔主图、手机独立竖图和低多边形室内插图。替换图片时，桌面保留 16∶9、手机保留 852∶1846、室内保留 16∶9。调整木屋或湖岸位置时，同步修改 `src/components/Scene.tsx` 中的光源、烟囱与水面位置。
- 原版场景的书桌只保留手账和电脑两个入口。`--desk-edge` 控制室内画面右侧的取景范围，热点与场景共用坐标系，样式见 `src/components/interior.css`。电脑屏幕、书封和扉页共用 `public/prints/alpine-plate.webp`。
- 原版场景中的书桌 `#research`、三幅画框 `#wall`、摄影展墙 `#gallery` 依次纵向排列。`src/components/cabinTour.ts` 协调地址、导航、物件转场和浏览器历史。
- 桌上手账在 `#pillars` 展开为研究手稿，合书回到书桌。回转书脊与封面的动画在 `bookMotion.ts`。电脑屏幕承载经历、近况与计划。系统要求减少动态效果时直接定位。
- 摄影画框与展签共用一个画廊链接。进入画廊后选取照片可打开暗房。分类和全集根据照片原始比例计算每行高度。
- 展墙使用 `public/scenes/wall-night.webp` 和 `wall-morning.webp`。左侧版画在 `public/prints/workstation.webp`，中间手稿取第一篇论文，右侧画框默认取照片 `p064`。在精选展墙的暗房里切换照片，关闭后会将这张照片留在墙上，刷新页面后恢复默认。
- 字体从站内加载。`public/fonts/serif-sc.woff2` 为 Noto Serif SC 400 的中文标题子集，增加标题用字时可更新子集。未收录字回退至系统字体。许可证见 `public/fonts/`。

## 发布

1. 在 GitHub 使用 `phoiex/phoiex.github.io` 仓库，首次设置时，在 Settings → Pages → Build and deployment 中将 Source 设为 **GitHub Actions**。
2. 将项目文件和锁文件提交并推送到 `main`。工作流 `.github/workflows/deploy.yml` 将安装依赖、构建并发布 `dist/`。也可在 Actions 中手动运行 Publish site。
3. 默认地址为 <https://phoiex.github.io/>。如使用自定义域名，在 Pages 设置中绑定域名，并按 GitHub 的提示配置 DNS。站点使用根路径，无需修改资源地址。

仓库不需要提交 `node_modules/`、`dist/` 或 `output/`。
