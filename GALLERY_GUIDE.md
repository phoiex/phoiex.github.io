# 更新画廊

在站点根目录运行命令。首次使用先执行 `npm ci`。

1. 将要公开的照片放入 `photos-raw/` 顶层。支持 JPEG、PNG、WebP、AVIF 和 TIFF。文件名去掉扩展名后用作永久 `id`，建议用简短、无个人信息的名字，如 `lake-01.jpg`。不要使用同名或仅大小写不同的文件。
2. 执行 `npm run photos:sync`。脚本会按原图方向输出 WebP，移除 EXIF 等原始元数据，不放大小图。展示图存入 `public/gallery/`，长边不超过 2000 像素，质量 84。缩略图存入 `public/gallery/thumbs/`，宽度不超过 800 像素，质量 80。
3. 在 `src/data/photos.json` 填写标题、地点、日期、注记和分类。按数组顺序排列照片。分类值使用 `alpine`、`aerial`、`japan` 或 `moments`。把 `featured` 设为 `true` 可加入精选展墙，展览顺序跟随数组顺序。日期可填年份或 `YYYY-MM-DD`，页面只展示年份。文字可留空，缺少某个语言的内容时使用另一种语言。
4. 运行 `npm run dev` 预览，或执行 `npm run build` 后运行 `npm run preview` 检查静态产物。发布时一并提交 `src/data/photos.json` 和 `public/gallery/` 的更改。原图已由 Git 忽略。

### 单项示例

```json
{
  "id": "lake-01",
  "src": "/gallery/lake-01.webp",
  "thumb": "/gallery/thumbs/lake-01.webp",
  "width": 2000,
  "height": 1333,
  "title": { "zh": "湖面", "en": "Lake" },
  "location": { "zh": "湖畔", "en": "Lakeside" },
  "date": "2026-12",
  "caption": { "zh": "", "en": "" },
  "featured": false,
  "category": "alpine"
}
```

### 替换与移除

同名替换后重新同步即可。脚本会更新路径和实际展示尺寸，保留已有条目顺序及手写文字。新增条目按文件名排序后追加。已同步的照片可以移出原图目录，后续同步不会删除已有记录。

要撤下照片，请同时移走原图、删除 JSON 中对应条目，并根据该条目的 `src` 和 `thumb` 路径删除两份 WebP 后重新构建。现有摄影集缩略图使用 `public/gallery/*-thumb.webp`，后续脚本生成的缩略图使用 `public/gallery/thumbs/`。清空画廊时保留 `[]`。
