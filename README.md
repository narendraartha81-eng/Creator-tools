# Relic

Gameplay ML, Lobby FF, Hapus WM Foto, Teks Grunge, Instagram Stalker, TikTok Stalker, Chat TikTok (2 versi), Kartu Pertanyaan, Notif Layar Kunci, MP4 ke MP3, Chat iPhone, Brat Stiker WA, Foto HD & 4K, TikTok Downloader, Pinterest Downloader, dan Hapus Watermark CapCut.
Next.js (App Router) + Tailwind CSS + Lucide React.

## Struktur folder

```
relic/
├── app/
│   ├── api/download/route.js   # backend TikTok (cari video + proxy unduhan)
│   ├── api/pinterest/route.js  # backend Pinterest
│   ├── globals.css
│   ├── layout.jsx
│   └── page.jsx                # beranda dan navigasi tool
├── components/
│   ├── ChatTool.jsx            # stiker chat ala iPhone
│   ├── BratTool.jsx
│   ├── QuestionTool.jsx
│   ├── PhotoTool.jsx
│   ├── TikTokTool.jsx
│   ├── PinterestTool.jsx
│   ├── CapCutTool.jsx
│   └── ui.jsx
├── lib/
│   ├── brat.js  enhance.js  files.js  question.js
│   ├── chat.js  tiktok.js  pinterest.js  video.js
├── .env.example
├── next.config.mjs
├── package.json
└── postcss.config.mjs
```

## Menjalankan di komputer (Node.js 20.9 atau lebih baru)

```bash
npm install
npm run dev        # buka http://localhost:3000
```

Membuat proyek dari nol secara manual, paket yang dipakai:

```bash
npm install next@16.5.2 react react-dom lucide-react@^0.469.0
npm install -D tailwindcss @tailwindcss/postcss
```

## Online di Vercel

1. Unggah isi folder ini ke repository GitHub (tanpa node_modules).
2. Di vercel.com pilih **Add New > Project**, pilih repository itu, lalu **Deploy**.
3. (Opsional) Isi `RAPIDAPI_KEY` dan `RAPIDAPI_HOST` di **Settings > Environment Variables**, lalu deploy ulang.

## Catatan TikTok Downloader

- Tanpa key memakai tikwm.com (layanan pihak ketiga, bisa membatasi atau berubah sewaktu-waktu).
- HD mengikuti kualitas dari sumber; TikTok umumnya tidak menyediakan 4K.
- Unduh hanya video milikmu atau yang sudah diizinkan pemiliknya.

## Catatan Pinterest

- Hanya pin publik. Data dibaca dari halaman pin, jadi bisa berhenti bekerja bila Pinterest mengubah halamannya.
- Video pin umumnya maksimal 720p.

## Catatan Hapus Watermark CapCut

- Diproses di perangkat, berjalan secepat durasi video. Biarkan layar tetap menyala.
- Area yang dipilih diam; watermark yang berpindah tempat tidak bisa diikuti.
- Hasil MP4 bila browser mendukung, selain itu WebM.
- Cara paling bersih tetap dari CapCut: matikan "Add default ending" atau hapus klip penutup sebelum ekspor.
- Pakai untuk video buatanmu sendiri.

## Login admin
Di Vercel: Settings → Environment Variables, isi `ADMIN_EMAIL` dan `ADMIN_PASSWORD`, lalu Redeploy. Jangan menulis password di kode, repo ini publik.
