import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import pngToIco from 'png-to-ico';

const root = process.cwd();
const srcLogo = path.join(root, 'build', 'icon-source.jpeg');
const png1024 = path.join(root, 'build', 'icon.png');
const icoPath = path.join(root, 'build', 'icon.ico');

if (!fs.existsSync(srcLogo)) {
  console.error('Missing build/icon-source.jpeg');
  process.exit(1);
}

execSync(
  `convert "${srcLogo}" -resize 900x900 -gravity center -background "#fffdf7" -extent 1024x1024 "${png1024}"`,
  { stdio: 'inherit' }
);

const icoSizes = [16, 32, 48, 64, 128, 256];
const tmpPngs = icoSizes.map((sz) => {
  const p = path.join(root, 'build', `tmp-${sz}.png`);
  execSync(`convert "${png1024}" -resize ${sz}x${sz} "${p}"`);
  return p;
});

const icoBuf = await pngToIco(tmpPngs);
fs.writeFileSync(icoPath, icoBuf);
tmpPngs.forEach((p) => fs.unlinkSync(p));
console.log('Generated build/icon.png and build/icon.ico successfully.');
