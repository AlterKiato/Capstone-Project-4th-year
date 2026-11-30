/* eslint-disable @typescript-eslint/no-require-imports */
// Uses the existing Sharp installation; run from any directory with Node.
const { readFile, writeFile } = require("node:fs/promises");
const { resolve } = require("node:path");
const sharp = require("sharp");
const root = resolve(__dirname, "..");

async function main() {
  const light = await readFile(resolve(root, "public/branding/thesishs-mark.svg"), "utf8");
  // Keep the supplied 64 x 64 artwork intact inside 16 units of clear space.
  // These existing manifest entries have the default 'any' purpose, not 'maskable'.
  const padded = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" fill="#F6F4EE"/><svg x="16" y="16" width="64" height="64" viewBox="0 0 64 64" fill="none">${light.slice(light.indexOf(">") + 1, light.lastIndexOf("</svg>"))}</svg></svg>`;
  for (const [size, name] of [[180, "thesishs-apple-180.png"], [192, "thesishs-192.png"], [512, "thesishs-512.png"]]) {
    await sharp(Buffer.from(padded)).resize(size, size).removeAlpha().png().toFile(resolve(root, "public/icons", name));
  }

  // ICO directory with PNG-encoded 16, 32 and 48 px images; no new encoder dependency.
  const sizes = [16, 32, 48];
  const images = [];
  for (const size of sizes) images.push(await sharp(Buffer.from(light)).resize(size, size).png().toBuffer());
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  images.forEach((png, index) => {
    const entry = 6 + index * 16;
    header[entry] = sizes[index];
    header[entry + 1] = sizes[index];
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  await writeFile(resolve(root, "app/favicon.ico"), Buffer.concat([header, ...images]));

  // Browser icon media queries follow browser/OS appearance, independently of app preference.
  // Both sets of colors are taken directly from the exported Light/Dark SVGs.
  const icon = light.replace(/(stroke|fill)="(#[\dA-F]+)"/g, (attribute, property, color) => {
    const dark = { "#0B4A59": "#7FAFBD", "#2D7A92": "#91D2C5", "#A17624": "#D2BF6A" }[color];
    return dark ? `${property}="${color}" class="c${color.slice(1)}"` : attribute;
  }).replace(/(<svg[^>]+>)/, '$1\n<style>@media (prefers-color-scheme: dark) { .c0B4A59 { stroke: #7FAFBD; } .c2D7A92 { stroke: #91D2C5; } .cA17624 { fill: #D2BF6A; } }</style>');
  await writeFile(resolve(root, "app/icon.svg"), icon);
  console.log("Generated Academic Mark ICO, adaptive SVG browser icon, and 180/192/512 px application icons.");
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
