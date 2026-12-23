import React, { useMemo } from 'react'
import { Text, View } from 'react-native'
import Svg, { Path, Rect } from 'react-native-svg'

// Pure-JS core encoder works uniformly on iOS/Android Expo Go and React Native Web
// without pulling Node stream/canvas polyfills from qrcode's top-level entry.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const QRCodeCore = require('qrcode/lib/core/qrcode') as {
  create: (
    text: string,
    opts?: { errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H' },
  ) => {
    modules: {
      size: number
      get: (row: number, col: number) => number | boolean
    }
  }
}

export function buildQrSvgPath(value: string, size: number): string {
  const qr = QRCodeCore.create(value, { errorCorrectionLevel: 'M' })
  const count = qr.modules.size
  const quiet = 2
  const totalModules = count + quiet * 2
  const cellSize = size / totalModules
  const parts: string[] = []
  for (let row = 0; row < count; row += 1) {
    for (let col = 0; col < count; col += 1) {
      if (qr.modules.get(row, col)) {
        const x = (col + quiet) * cellSize
        const y = (row + quiet) * cellSize
        parts.push(
          `M${x.toFixed(2)},${y.toFixed(2)}h${cellSize.toFixed(2)}v${cellSize.toFixed(2)}h-${cellSize.toFixed(2)}z`,
        )
      }
    }
  }
  return parts.join('')
}

export default function QrMatrixSvg({
  value,
  size = 200,
  color = '#171717',
}: {
  value: string
  size?: number
  color?: string
}) {
  const svgPath = useMemo(() => {
    if (!value) return ''
    try {
      return buildQrSvgPath(value, size)
    } catch {
      return ''
    }
  }, [value, size])

  if (!svgPath) {
    return (
      <View
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#FFFFFF',
        }}
      >
        <Text style={{ fontSize: 11, color: '#6B6660', textAlign: 'center' }}>
          {value || 'QR'}
        </Text>
      </View>
    )
  }

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Rect x={0} y={0} width={size} height={size} fill="#FFFFFF" />
      <Path d={svgPath} fill={color} />
    </Svg>
  )
}
