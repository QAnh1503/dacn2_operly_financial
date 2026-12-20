import QRCode from 'qrcode'

export type ReservationQrPaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED'

export interface ReservationQrPayloadInput {
  kind: 'RESERVATION' | 'PREORDER_DRAFT' | 'ORDER'
  referenceCode: string
  totalFormatted: string
  paymentStatus: ReservationQrPaymentStatus
}

export interface ReservationQrMatrix {
  size: number
  modules: boolean[][]
}

export function buildDemoQrPayload(input: ReservationQrPayloadInput): string {
  const cleanRef = input.referenceCode.trim().toUpperCase() || 'REF'
  return `ROMS|TYPE:${input.kind}|REF:${cleanRef}|TOTAL:${input.totalFormatted}|PAYMENT:${input.paymentStatus}|ONLINE_PAYMENT_UNSUPPORTED`
}

export function generateDemoQrMatrix(payload: string): ReservationQrMatrix {
  const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' })
  const size = qr.modules.size
  const data = qr.modules.data
  const modules: boolean[][] = []

  for (let row = 0; row < size; row += 1) {
    const line: boolean[] = []
    for (let col = 0; col < size; col += 1) {
      line.push(Boolean(data[row * size + col]))
    }
    modules.push(line)
  }

  return { size, modules }
}
