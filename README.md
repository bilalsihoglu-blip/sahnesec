# SahneSeç
**Offline video triage and timecode shortlisting.** SahneSeç gives editors a technical first pass over multiple local clips with no account, server, or upload.

## Kullanım
1. ZIP’i açın. **SahneSec/index.html** dosyasını Mac’te Chrome ile açın. Uygulama için kurulum veya internet gerekmez.
2. **Örnekle dene** hazır sentetik MP4’ü tarar. Kendi dosyalarınız için **Video seç** veya sürükle-bırak, sonra **Taramayı başlat**. İlk gerçek testinizi 10–15 videoyla yapın.
3. Bir kareye tıklayarak başlangıç ve bitiş arasında izleyin. **Seç** kısa listeye ekler. Aralığı değiştirmek için oynatıcının altına saniye girip **Aralığı uygula**’ya basın. Hızlı tarama yaklaşık 3 saniyede bir, detaylı tarama yaklaşık saniyede bir örnek alır. Uzun dosyalarda yükü sınırlamak için en çok 180 örnek alınır.
4. **CSV indir** Excel/Sheets içe aktarımı, **JSON indir** ise otomasyon için dosya adı ve giriş/çıkış zaman kodlarını verir. Sonucu sekmeyi kapatmadan indirin; yeniden tarama önceki seçimi sıfırlar.

MP4/H.264 önerilir. MOV, HEVC veya HDR desteği tarayıcıya ve cihaza bağlıdır; açılmayan dosyalar işaretlenir. Uygulama orijinalleri değiştirmez. Video montajı, konuşma çözümleme, semantik arama, kişi tanıma, renk denetimi veya yayın izni denetimi yapmaz. Teknik puan, editör kararının yerine geçmez. Ölçtüğü “hareket” örnekler arasındaki piksel farkıdır; kesmeleri ya da kamera sarsıntısını kesin olarak ayırt etmez. Puan, aynı anda işlenen dosyalar arasında yaklaşık bir sıralama sağlar.

## Quick start (English)
Open `index.html` in Chrome on a desktop computer. Try the bundled sample (**Örnekle dene**) or add local videos and start the scan (**Taramayı başlat**). Review candidates, mark selections, adjust in/out in seconds, then download a CSV or JSON edit list. Video bytes, thumbnails and selections are processed in this tab; no service receives them. Export before closing the tab. Standard MP4/H.264 is recommended.

## Output format
Timecodes are elapsed time from the beginning of the file, `HH:MM:SS.mmm`, not SMPTE frame counts. Source names may not be unique across folders, so rename duplicates before scanning if you need to match them unambiguously in your editor. CSV is UTF-8 with BOM. JSON version 1 contains an ordered array `scenes` with source, in/out, length in seconds and technical score. Exports contain only selected scene metadata, not frames, sound or video. They do include filenames; review them before sharing.

## Development
`core.js` implements the scoring and exports, `app.js` handles browser UI and local media, and `demo-data.js` packages the artificial test video for use via `file://`. No build step or runtime dependencies. For the test suite only: install Playwright and its Chromium, then run `node tests/smoke.cjs` (optionally set `CHROMIUM_PATH` to a supported Chrome binary). Test media is artificial color bars and geometric motion generated with FFmpeg, with no customer assets.

MIT license. Before publishing, review owner attribution and the packaged files. Do not commit real footage or exports containing client filenames.
