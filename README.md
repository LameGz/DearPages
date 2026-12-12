<p align="center">
  <img src="docs/showcase/dearpages.jpg" width="100%" alt="DearPages 拾页 · 把旅途的照片，写成一本手帐。镰仓，去看海。">
</p>

<p align="center">
  <a href="https://github.com/LameGz/DearPages/releases/download/v0.2.0/DearPages-0.2.0-android.apk"><strong>下载 Android 预览版</strong></a>　·　
  <a href="https://github.com/LameGz/DearPages/releases/download/v0.2.0/DearPages-0.2.0-offline.html">桌面离线版</a>　·　
  <a href="https://github.com/LameGz/DearPages/releases/download/v0.2.0/DearPages-0.2.0-kamakura.pdf">翻阅样书</a>　·　
  <a href="docs/开发指南.md">开发指南</a>　·　
  <a href="docs/English.md">English</a>
</p>

# DearPages · 拾页

> 一下车，海就在那里。<br>
> 鞋里进了半个海滩的沙。<br>
> ——《镰仓，去看海》第一天

**拾页**是一款离线旅行手帐应用。告诉它你哪几天出去了，它会把那几天的照片按时间排好。挑出舍不得删的几张，写下照片里看不见的事，就有了一本可以打印的小书。

在 Android 手机上选片、写字，也可以把手帐带到电脑上继续编辑。照片和草稿都留在设备里，无需注册或配置 API 密钥。

## 先试一页

[0.2.0 预览版](https://github.com/LameGz/DearPages/releases/tag/v0.2.0) 新增四套旅行模板和 40 枚贴纸。翻开[第一天的手帐](docs/showcase/day-one.jpg)，车票上就有当天的日期和地点。

<p align="center">
  <img src="docs/实测/android-7.png" width="30%" alt="覆盖安装后的 Android 版，贴纸样书的沿途票根封面">
  <img src="docs/实测/android-8.png" width="30%" alt="在白日梦剪贴的车站照片旁贴一张当地车票">
  <img src="docs/实测/android-9.png" width="30%" alt="在自制贴纸里导入透明 PNG">
</p>

1. 手机安装 [Android APK](https://github.com/LameGz/DearPages/releases/download/v0.2.0/DearPages-0.2.0-android.apk)，或在电脑上用 Edge / Chrome 打开下载好的[离线网页](https://github.com/LameGz/DearPages/releases/download/v0.2.0/DearPages-0.2.0-offline.html)。
2. 下载[可编辑样书 ZIP](https://github.com/LameGz/DearPages/releases/download/v0.2.0/DearPages-0.2.0-journal.zip)。保留压缩包，打开拾页，点左上角「拾页 → 导入备份」。翻到第一天，点「贴纸」就能把车票挪到喜欢的位置。
3. 换一页，点「模板 → 配贴纸」。拾页会沿照片边缘找空位，避开文字和已有贴纸。点「换一组」只换自动搭配的部分，自己挪过或改过字的会留下。

### 这张贴纸，只有这趟旅行才有

想把车站、早餐或一只路过的猫贴进书里？在「贴纸 → 自制 → 做贴纸」中选本页照片或从设备导入。剪成邮票、圆片、拍立得，也能用手指画轮廓，或保留透明 PNG 的原样。

[![拾页的 40 枚贴纸，含票纸、手写字贴、胶带、旅行、美食和自然](docs/showcase/stickers.jpg)](docs/showcase/stickers.jpg)

拖动贴纸，拉右下角或用双指旋转缩放。选中便签、气泡或字条可以改字。「本页」可以选中被遮住的贴纸，也能找回因重新分页或隐藏封面暂存的贴纸。每页最多 24 枚，每册可存 40 枚自制贴纸。

## 同一趟旅行，十二种写法

[《镰仓，去看海》](docs/showcase/kamakura.pdf) 是应用内置的四天示例。下图对照十二种内页，另有 [24 页封面与内页样册](https://github.com/LameGz/DearPages/releases/download/v0.2.0/DearPages-0.2.0-templates.pdf)。

[![晴日拼贴、沿途票根、白日梦剪贴、分格漫游、那天星期几、旅行画报、胶片放映室、见字如面、心情晴雨表、留白写真、山野采集、蓝调索引](docs/showcase/templates.jpg)](docs/showcase/templates.jpg)

一整本可以沿用同一种纸张和字体，也可以只换一页。比如，白天的电车站用「晴日拼贴」，晚上的街巷换成「胶片放映室」。每页放 1 至 3 张照片，横竖图混排，写得长了会自动续页。

## 从手机相册到第一本手帐

<p align="center">
  <img src="docs/实测/android-2.png" width="23%" alt="输入一段话，识别出四天行程">
  <img src="docs/实测/android-3.png" width="23%" alt="从相册自动选片，星标保留">
  <img src="docs/实测/android-4.png" width="23%" alt="给照片配文，记录当时的心情">
  <img src="docs/实测/android-6.png" width="23%" alt="预览 A4 双拼与裁切标记">
</p>

1. **圈出几天。** 打开示例，挑一个喜欢的版式。点「＋」，输入“我 12 月 2 号到 12 月 5 号出去旅游了”。没写年份时，拾页会取最近一次已经到来的出发日，确认后可手动调整。
2. **留住想要的照片。** 在 Android 上点「按日期查找」，或自己从相册选。电脑上可以直接拖入照片。给必选照片加星，再设定每天的张数。自动选片会参考清晰度、曝光和拍摄时间，跳过相近的连拍。每一张都可以改选。
3. **写一句当时的事。** 点预览里的照片，调整取景，写下配文，选一个心情。还可以给每天起标题，调换同一天里照片的顺序。
4. **把它印出来。** 加上封面，选择纸张、留边和精度。可以导出整本图片版 PDF，也可以只存一页 JPG。

### 选哪种纸？

| 想做什么 | 建议设置 |
| --- | --- |
| 发给同行的朋友 | A5 竖版，150 dpi。先看看 [5 页样书](docs/showcase/kamakura.pdf) |
| 把喜欢的一页贴在墙上 | A4 竖版，300 dpi，导出当前页 |
| 在家裁成一本小册子 | A4 横向双拼，300 dpi，留边 5 mm，打开中心裁切标记 |

双拼按阅读顺序从左到右排列。建议先用「实际大小」或 100% 比例单面试印一张，沿中线裁开后依次装订。做骑马钉小册子需要另外拼版。

## 在本机运行

准备 Git、Node.js 24 和 npm。首次安装依赖需要联网或本地缓存。

```sh
git clone https://github.com/LameGz/DearPages.git
cd DearPages
npm ci
npm run dev
```

在浏览器打开 [127.0.0.1:5178](http://127.0.0.1:5178)，内置样书可以直接翻阅、换模板和试排。不需要先导入自己的相册。

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 检查类型，生成单文件 `output/拾页-离线版.html`，用 Edge 或 Chrome 打开 |
| `npm test` | 检查日期识别、选片、分页、贴纸变换和备份兼容性 |
| `npm run android` | 在 Windows 上构建开发签名的 Android 体验包 |

安卓构建使用 PowerShell 7、JDK 21、Android SDK Platform 34 和 Build Tools 36.1.0。详见[构建步骤与代码导览](docs/开发指南.md)。当前 APK 使用开发签名，最低声明 Android 9，需要较新的系统 WebView。已在 Windows Edge 和 Android 14 模拟器上验证，真机兼容性与实体打印效果仍待验证。

## 照片和草稿存在哪里？

日期识别和选片都使用本地规则。Android 版仅能查找授权范围内的照片，[应用清单](android/AndroidManifest.xml)未申请联网权限。拾页保留最长边不超过 3200 像素的 JPEG 副本，不修改相册原片。

> [!IMPORTANT]
> **分享用 PDF，继续编辑用 ZIP。** 手帐保存在当前设备。卸载应用、清理浏览器数据、移动离线文件或换设备前，请先点「备份手帐」。在另一端通过「拾页 → 导入备份」恢复为新的一册。<br>
> 新版可导入 0.1.0 备份，旧版无法打开新版备份。升级前请先备份。ZIP 未加密，包含自制贴纸、导入的照片副本、原文件名、日期和文字，**也包括未入选和行程外的照片**。请自行保管。单个备份的导入上限为 450 MB。

## 设计与实现

- [产品规划与开源调研](docs/产品规划与开源调研.md) · 模板方法、五个手帐项目的复用范围与素材出处
- [开发指南](docs/开发指南.md) · Preact、TypeScript、Canvas、Android WebView 与模板扩展
- [验收记录](docs/验收记录.md) · 288 页排版检查、Android 截图、跨设备备份与 PDF 校验
- [摄影署名](assets/photos/credits.json) · [字体与第三方许可](THIRD_PARTY_NOTICES.txt) · 样书使用公开摄影作品，行程和文字为创作示例
