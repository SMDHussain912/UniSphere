// Orthographic sphere. Cache the inverse projection and lighting so rotation
// only needs a longitude shift, even on devices without WebGL.
export function sphereRenderer(canvas, image) {
  const context = canvas.getContext('2d')
  const size = canvas.width
  const texture = document.createElement('canvas')
  texture.width = image.width
  texture.height = image.height
  const source = texture.getContext('2d')
  source.drawImage(image, 0, 0)
  const pixels = source.getImageData(0, 0, image.width, image.height).data
  const frame = context.createImageData(size, size)
  const { data } = frame
  const length = size * size
  const lookup = new Uint32Array(length)
  const light = new Float32Array(length)
  const haze = new Uint8ClampedArray(data.length)
  for (let i = 0; i < length; i++) {
    const x = ((i % size) + .5) * 2 / size - 1
    const y = (Math.floor(i / size) + .5) * 2 / size - 1
    const radius = x * x + y * y
    if (radius > 1) continue
    const z = Math.sqrt(1 - radius)
    const latitude = Math.asin(y * .97 - z * .243)
    const longitude = Math.atan2(x, z * .97 + y * .243)
    const row = Math.floor((.5 + latitude / Math.PI) * (image.height - 1))
    lookup[i] = row * image.width + Math.floor((.5 + longitude / (2 * Math.PI)) * image.width)
    const sun = Math.max(0, -.41 * x - .82 * y + .23 * z + .15)
    const rim = (1 - z) ** 3
    const glow = (1 - z) ** 1.4 * Math.max(.1, -y + .2)
    light[i] = .09 + Math.pow(sun, .85) * 1.07
    haze[i * 4] = rim * 167 + glow * 42 + 4
    haze[i * 4 + 1] = rim * 97 + glow * 144 + 1
    haze[i * 4 + 2] = rim * 226 + glow * 225 + 14
    data[i * 4 + 3] = 255
  }
  return angle => {
    const offset = Math.floor((angle % 360 + 360) / 360 * image.width) % image.width
    for (let i = 0; i < length; i++) {
      const l = light[i]
      if (l === 0) continue
      let p = lookup[i] + offset
      if (lookup[i] % image.width + offset >= image.width) p -= image.width
      p *= 4
      const j = i * 4
      data[j] = pixels[p] * l + haze[j]
      data[j + 1] = pixels[p + 1] * l + haze[j + 1]
      data[j + 2] = pixels[p + 2] * l + haze[j + 2]
    }
    context.putImageData(frame, 0, 0)
  }
}
