interface FaviconOptions {
  size?: number
  zoom?: number
}

export function applyCircleFavicon(src: string, options: FaviconOptions = {}) {
  const size = options.size ?? 128
  const zoom = options.zoom ?? 1
  const image = new Image()

  image.onload = () => {
    const probe = document.createElement('canvas')
    probe.width = image.naturalWidth
    probe.height = image.naturalHeight
    const probeContext = probe.getContext('2d', { willReadFrequently: true })
    if (!probeContext) return

    probeContext.drawImage(image, 0, 0)
    const { data, width, height } = probeContext.getImageData(
      0,
      0,
      probe.width,
      probe.height,
    )

    let minX = width
    let minY = height
    let maxX = -1
    let maxY = -1
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 16) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    if (maxX < 0) {
      minX = 0
      minY = 0
      maxX = width - 1
      maxY = height - 1
    }

    const cropW = maxX - minX + 1
    const cropH = maxY - minY + 1
    const scale = (size / Math.max(cropW, cropH)) * zoom
    const drawW = cropW * scale
    const drawH = cropH * scale

    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext('2d')
    if (!context) return

    context.beginPath()
    context.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
    context.closePath()
    context.clip()
    context.drawImage(
      image,
      minX,
      minY,
      cropW,
      cropH,
      (size - drawW) / 2,
      (size - drawH) / 2,
      drawW,
      drawH,
    )

    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']")
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    link.type = 'image/png'
    link.href = canvas.toDataURL('image/png')
  }

  image.src = src
}