<p align="center">
  <img src="showcase/dearpages.jpg" width="100%" alt="DearPages, a travel journal. Two pages from the Kamakura sample book.">
</p>

<p align="center">
  <a href="../README.md">简体中文</a>　·　
  <a href="showcase/kamakura.pdf"><strong>Read the sample book</strong></a>　·　
  <a href="showcase/templates.jpg">Compare all eight layouts</a>
</p>

# DearPages · 拾页

An offline travel journal for Android and desktop browsers. Pick a few photos from each day, add the things the camera missed, and print a book you can hold.

The interface and date parser are currently in Simplified Chinese. You can also pick dates manually. The [five-page Kamakura journal](showcase/kamakura.pdf) is included so you can try every layout before importing a single photo.

## Make a book

1. **Choose your dates.** Tap **＋** to start a journal. A sentence like “我 12 月 2 号到 12 月 5 号出去旅游了” selects December 2–5. Check the suggested year before importing.
2. **Pick your photos.** Select photos manually, drag files into the desktop editor or let Android search the photos you authorize. Star your favorites, set a daily limit and let the local selection tool suggest a mix of moments. It considers sharpness, exposure, capture time and visual similarity.
3. **Write in the margins.** Tap a photo to reframe it, add a caption or pick a mood. Use a single style throughout the book or give one page its own look. Each page holds up to three photos. Long captions continue on the next page.
4. **Print or share.** Export a page as a JPEG or the book as a raster PDF. Choose A5, A4 or two pages per landscape A4 sheet. For a small book at home, try 300 dpi, 5 mm margins and center cut marks. Print single-sided at 100%, then cut and stack in reading order.

[![Eight journal styles using the same photos and captions](showcase/templates.jpg)](showcase/templates.jpg)

## Run locally

Use Git, Node.js 24 and npm.

```sh
git clone https://github.com/LameGz/DearPages.git
cd DearPages
npm ci
npm run dev
```

Open [127.0.0.1:5178](http://127.0.0.1:5178). Run `npm test` for the rule and layout tests. Run `npm run build` to create a self-contained offline file at `output/拾页-离线版.html`. Open it in Edge or Chrome.

For the Android development build, use Windows with PowerShell 7, JDK 21, Android SDK Platform 34 and Build Tools 36.1.0. Set `JAVA_HOME` and `ANDROID_HOME`, then run `npm run android`. The script generates a local development key. Builds signed with different keys cannot update one another in place.

The app targets Android 14 and declares Android 9 as its minimum. Testing covered Edge on Windows and an Android 14 emulator. Physical devices and paper prints still need testing.

## Keep an editable copy

Date parsing, photo selection and page rendering run on the device. The Android app requests no internet permission. It works with JPEG copies up to 3,200 pixels on the long edge and leaves your originals intact.

> [!IMPORTANT]
> **Share the PDF. Keep the ZIP private.** Export a backup before uninstalling, clearing browser storage, moving the offline file or switching devices. Restore it from **拾页 → 导入备份**. The unencrypted ZIP includes captions, original filenames, dates and imported photos, including photos you left out of the book. The import limit is 450 MB.

[Developer guide (中文)](开发指南.md) · [Test notes (中文)](验收记录.md) · [Photo credits](../assets/photos/credits.json) · [Third-party notices](../THIRD_PARTY_NOTICES.txt)
