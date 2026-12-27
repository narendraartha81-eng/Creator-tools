import './globals.css';

export const metadata = {
  title: 'Relic',
  authors: [{ name: 'Naren' }],
  description: 'Chat iPhone, brat stiker, lobby ML & FF, foto HD/4K, downloader TikTok & Pinterest, dan penghapus watermark CapCut.',
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#000000' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700&family=Roboto:wght@400;900&family=Rajdhani:wght@600;700&family=Roboto+Condensed:wght@400;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
