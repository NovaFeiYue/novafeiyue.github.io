import sharp from 'sharp'

// 构建时生成小图随 HTML 一起送达。即使还在加载首屏、禁用预取或直接跳到末幕，也有画面。
// 每条规则直接写 background-image，不经过 CSS 变量：变量会被继承，滚动时父级一变，
// 浏览器就把内嵌小图当成新图，整张海报逐帧重画。
const art = (name: string) => `src/assets/art/${name}.webp`
const cache = new Map<string, Promise<string>>()

function once(key: string, make: () => Promise<Buffer>) {
  let url = cache.get(key)
  if (!url) {
    url = make().then(data => `url(data:image/webp;base64,${data.toString('base64')})`)
    cache.set(key, url)
  }
  return url
}

const preview = (name: string, width: number) =>
  once(`${name}@${width}`, () => sharp(art(name)).resize(width).webp({ quality: 42 }).toBuffer())

/** 与 CSS 的 saturate() brightness() 同一套算法 */
function colorMatrix(saturate: number, brightness: number): sharp.Matrix3x3 {
  const luma = [0.213, 0.715, 0.072]
  const row = (channel: number) => luma.map((weight, i) =>
    (weight * (1 - saturate) + (i === channel ? saturate : 0)) * brightness) as [number, number, number]
  return [row(0), row(1), row(2)]
}

/** 提前虚化好的底图，代替运行时逐帧计算的 blur()。模糊程度按窗口宽 1670 左右取 */
const blurred = (name: string, width: number, sigma: number, saturate: number, brightness: number, quality = 90) =>
  once(`${name}~${width}`, () => sharp(art(name)).resize(width).blur(sigma)
    .recomb(colorMatrix(saturate, brightness)).webp({ quality, smartSubsample: true }).toBuffer())

/** 第三幕背后的虚化海报：连同底部压暗、圆角和投影一起虚化，四周留出晕开的边。手机上海报小，虚化程度要另取 */
function softTile(id: string, sigma = 1) {
  return once(`${id}~soft${sigma}`, async () => {
    const [width, height, margin] = [36, 54, 13]
    const W = width + margin * 2
    const H = height + margin * 2
    const svg = (body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`)
    const box = `width="${width}" height="${height}"`
    const shadow = await sharp(svg(`<rect x="${margin + 2}" y="${margin + 5}" width="${width - 4}" height="${height - 4}" fill="#000" fill-opacity=".8"/>`)).blur(3.6).png().toBuffer()
    const shade = svg(`<defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#080a10" stop-opacity=".06"/><stop offset=".45" stop-color="#080a10" stop-opacity="0"/><stop offset="1" stop-color="#080a10" stop-opacity=".86"/></linearGradient></defs><rect x="${margin}" y="${margin}" ${box} fill="url(#g)"/>`)
    const poster = await sharp(art(`${id}-poster`)).resize(width, height).png().toBuffer()
    const flat = await sharp(shadow)
      .composite([{ input: poster, left: margin, top: margin }, { input: shade, left: 0, top: 0 }])
      .png().toBuffer()
    return sharp(flat).blur(sigma).webp({ quality: 50, alphaQuality: 40 }).toBuffer()
  })
}

/** 片单海报的投影。单独成层并共用一张小图，海报的图层就不用为投影多占一倍面积 */
const shadow = () => once('shadow', () => sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="88" height="123"><rect x="15.5" y="15" width="57" height="92" rx="2" fill="#000" fill-opacity=".8"/></svg>'))
  .blur(7.5).webp({ quality: 60, alphaQuality: 80 }).toBuffer())

/** 铺满整屏的压暗渐变。axis 是渐变线的起止点，stops 是 [位置, 颜色, 不透明度] */
const shade = (width: number, height: number, axis: number[], stops: [number, string, number][]) =>
  once(`shade ${width} ${axis} ${stops}`, () => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${axis[0]}" y1="${axis[1]}" x2="${axis[2]}" y2="${axis[3]}">${
    stops.map(([offset, color, opacity]) => `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`).join('')
  }</linearGradient></defs><rect width="${width}" height="${height}" fill="url(#g)"/></svg>`)).webp({ lossless: true, exact: true }).toBuffer())

/** CSS 的 linear-gradient(角度) 在给定宽高里的起止点 */
function gradientLine(width: number, height: number, degrees: number) {
  const [sin, cos] = [Math.sin(degrees * Math.PI / 180), Math.cos(degrees * Math.PI / 180)]
  const half = (Math.abs(width * sin) + Math.abs(height * cos)) / 2
  return [width / 2 - sin * half, height / 2 + cos * half, width / 2 + sin * half, height / 2 - cos * half]
}

export async function previewStyles(films: { id: string }[], albums: string[], chapters: number) {
  const styles = []
  for (const { id } of films) {
    styles.push(`[data-film-id="${id}"] .wall-tile-poster,.hero-poster-morph[data-film-id="${id}"],[data-smart-card="${id}"]>.smart-poster-art{background-image:${await preview(`${id}-poster`, 44)}}`)
    styles.push(`[data-soft-film="${id}"]{background-image:${await softTile(id)}}`)
    styles.push(`@media(max-width:600px){[data-soft-film="${id}"]{background-image:${await softTile(id, 1.95)}}}`)
  }
  for (const [index, id] of albums.entries()) {
    styles.push(`[data-album="${index}"] .music-cover-stage,.album-dot[data-album-pick="${index}"]{background-image:${await preview(`${id}-cover`, 64)}}`)
    styles.push(`[data-album="${index}"] .music-bg-cover{background-image:${await blurred(`${id}-cover`, 96, 2.2, 1.6, 0.66)}}`)
  }
  for (let i = 0; i < chapters; i++) {
    styles.push(`.player-soft[data-chapter="${i}"]{background-image:${await blurred(`sundial-ch0${i + 1}`, 112, 1.05, 1.38, 1, 60)}}`)
  }
  styles.push(`.card-shadow i{background-image:${await shadow()}}`)
  styles.push(`.library-shade{background-image:${await shade(160, 90, gradientLine(160, 90, 12), [[0, '#080a10', 0.88], [0.28, '#080a10', 0.56], [0.62, '#080a10', 0]])}}`)
  styles.push(`@media(max-width:900px){.library-shade{background-image:${await shade(8, 200, gradientLine(8, 200, 180), [[0, '#080a10', 0], [0.22, '#080a10', 0], [0.64, '#080a10', 0.74], [1, '#080a10', 0.94]])}}}`)
  styles.push(`.library-shade.is-filename{background-image:${await shade(8, 200, gradientLine(8, 200, 0), [[0, '#080a10', 0.52], [0.28, '#080a10', 0]])}}`)
  styles.push(`.player-vignette{background-image:${await shade(8, 200, gradientLine(8, 200, 180), [[0, '#080c12', 0.56], [0.22, '#080c12', 0.08], [0.58, '#080c12', 0.04], [1, '#24102a', 0.84]])}}`)
  styles.push(`.player-base{background-image:${await preview('sundial-ch01', 96)}}`)
  styles.push(`.handoff-film-bg{background-image:${await blurred('layers/sundial-bg', 160, 1.4, 1.28, 0.62)}}`)
  styles.push(`.handoff-fs-base,.phone-video-slot{background-image:${await preview('sundial-hero', 96)}}`)
  styles.push(`.theater-bg-dark{background-image:${await preview('layers/theater-bg-half', 96)}}`)
  return styles.join('')
}
