const fs = require('fs');
const https = require('https');
const path = require('path');

const fontsDir = path.join(__dirname, 'public', 'fonts');
if (!fs.existsSync(fontsDir)) {
  fs.mkdirSync(fontsDir, { recursive: true });
}

const fonts = [
  'Barlow-Light.ttf',
  'Barlow-Regular.ttf',
  'Barlow-Medium.ttf',
  'Barlow-SemiBold.ttf',
  'Barlow-Bold.ttf',
  'Barlow-ExtraBold.ttf',
  'Barlow-Black.ttf'
];

const baseUrl = 'https://raw.githubusercontent.com/google/fonts/main/ofl/barlow/';

async function downloadFont(font) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(path.join(fontsDir, font));
    https.get(baseUrl + font, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to get '${font}' (${response.statusCode})`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(path.join(fontsDir, font), () => {});
      reject(err);
    });
  });
}

(async () => {
  console.log('Fetching Barlow fonts...');
  for (const font of fonts) {
    try {
      await downloadFont(font);
      console.log(`Downloaded ${font}`);
    } catch (e) {
      console.error(`Error downloading ${font}:`, e.message);
    }
  }
  console.log('All fonts downloaded.');
})();
