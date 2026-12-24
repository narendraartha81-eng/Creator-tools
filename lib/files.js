export function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export const toBlob = (canvas, type = 'image/png', quality) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gambar terlalu besar untuk perangkat ini.'))), type, quality)
  );

export function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gambar tidak bisa dibaca. Coba JPG atau PNG.'));
    };
    img.src = url;
  });
}

/* Muat font lebih dulu agar kanvas tidak digambar dengan font cadangan */
export async function loadFonts() {
  const fonts = ['700 40px "Barlow Condensed"', '600 40px "Barlow Condensed"', '700 40px Rajdhani', '400 40px "Roboto Condensed"'];
  const load = Promise.all(fonts.map((f) => document.fonts.load(f).catch(() => {}))).then(() => document.fonts.ready);
  await Promise.race([load, new Promise((r) => setTimeout(r, 4000))]);
}
