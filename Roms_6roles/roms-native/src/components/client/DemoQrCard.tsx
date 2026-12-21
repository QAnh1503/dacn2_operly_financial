import React, { useMemo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Rect } from 'react-native-svg'
import { AlertCircle, CheckCircle2, Clock3, QrCode } from 'lucide-react-native'
import { useClientLocale } from '@/contexts/ClientLocaleContext'
import {
  buildDemoQrPayload,
  generateDemoQrMatrix,
  type ReservationQrPaymentStatus,
} from '@/utils/demoQr'

interface DemoQrCardProps {
  kind: 'RESERVATION' | 'PREORDER_DRAFT' | 'ORDER'
  referenceCode: string
  totalFormatted: string
  paymentStatus: ReservationQrPaymentStatus
  depositLabel?: string
  remainingLabel?: string
  subtitle?: string
}

export default function DemoQrCard({
  kind,
  referenceCode,
  totalFormatted,
  paymentStatus,
  depositLabel,
  remainingLabel,
  subtitle,
}: DemoQrCardProps) {
  const { t } = useClientLocale()

  const payload = useMemo(
    () =>
      buildDemoQrPayload({
        kind,
        referenceCode,
        totalFormatted,
        paymentStatus,
      }),
    [kind, referenceCode, totalFormatted, paymentStatus],
  )

  const matrix = useMemo(() => generateDemoQrMatrix(payload), [payload])

  const svgSize = 156
  const quietZone = 2
  const totalCells = matrix.size + quietZone * 2
  const cellSize = svgSize / totalCells

  const statusMeta =
    paymentStatus === 'PAID'
      ? {
          label: t('ĐÃ THANH TOÁN', 'PAID'),
          bg: '#ECFDF5',
          border: '#A7F3D0',
          color: '#047857',
          Icon: CheckCircle2,
        }
      : paymentStatus === 'REFUNDED'
        ? {
            label: t('ĐÃ HOÀN TIỀN', 'REFUNDED'),
            bg: '#EFF6FF',
            border: '#BFDBFE',
            color: '#1D4ED8',
            Icon: Clock3,
          }
        : {
            label: t('CHƯA THANH TOÁN', 'UNPAID'),
            bg: '#FEF2F2',
            border: '#FECACA',
            color: '#B91C1C',
            Icon: Clock3,
          }

  const StatusIcon = statusMeta.Icon

  return (
    <View style={styles.container}>
      {paymentStatus !== 'PAID' ? (
        <View style={styles.noticeBanner}>
          <AlertCircle size={15} color="#9A3412" />
          <Text style={styles.noticeBannerText}>
            {t('Chưa hỗ trợ thanh toán trực tuyến', 'Online payment is not yet supported')}
          </Text>
        </View>
      ) : null}

      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <QrCode size={16} color="#EA580C" />
          <Text style={styles.title}>
            {t('Mã QR nhận diện đơn', 'Order Reference QR')}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: statusMeta.bg, borderColor: statusMeta.border },
          ]}
        >
          <StatusIcon size={13} color={statusMeta.color} />
          <Text style={[styles.statusText, { color: statusMeta.color }]}>
            {statusMeta.label}
          </Text>
        </View>
      </View>

      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

      <View style={styles.qrFrame}>
        <Svg width={svgSize} height={svgSize} viewBox={`0 0 ${svgSize} ${svgSize}`}>
          <Rect x={0} y={0} width={svgSize} height={svgSize} fill="#FFFFFF" />
          {matrix.modules.map((row, rIdx) =>
            row.map((dark, cIdx) =>
              dark ? (
                <Rect
                  key={`${rIdx}-${cIdx}`}
                  x={(cIdx + quietZone) * cellSize}
                  y={(rIdx + quietZone) * cellSize}
                  width={cellSize + 0.05}
                  height={cellSize + 0.05}
                  fill="#1C1917"
                />
              ) : null,
            ),
          )}
        </Svg>
      </View>

      <View style={styles.metaBox}>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>{t('Mã tham chiếu:', 'Reference:')}</Text>
          <Text style={styles.metaValue}>#{referenceCode}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>{t('Tổng giá trị:', 'Total:')}</Text>
          <Text style={styles.metaValue}>{totalFormatted}</Text>
        </View>
        {depositLabel ? (
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>{t('Tiền cọc:', 'Deposit:')}</Text>
            <Text style={styles.metaValue}>{depositLabel}</Text>
          </View>
        ) : null}
        {remainingLabel ? (
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>{t('Còn lại (sau cọc):', 'Remaining (after deposit):')}</Text>
            <Text style={styles.metaValue}>{remainingLabel}</Text>
          </View>
        ) : null}
        <Text style={styles.payloadText} numberOfLines={2}>
          {payload}
        </Text>
      </View>

      <Text style={styles.disclaimer}>
        {t(
          'Hiện chưa hỗ trợ thanh toán trực tuyến qua mã QR này. Quét mã không thực hiện chuyển khoản và không thay đổi trạng thái thanh toán.',
          'Online payment via this QR code is not yet supported. Scanning this QR does not transfer funds or update payment status.',
        )}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#FFFBF5',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 16,
    padding: 15,
    gap: 12,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FFEDD5',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  noticeBannerText: {
    color: '#9A3412',
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    color: '#1C1917',
    fontSize: 13,
    fontWeight: '800',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  subtitle: {
    color: '#57534E',
    fontSize: 12,
    lineHeight: 17,
  },
  qrFrame: {
    alignSelf: 'center',
    padding: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  metaBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    padding: 11,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  metaLabel: {
    color: '#78716C',
    fontSize: 12,
    fontWeight: '600',
  },
  metaValue: {
    color: '#1C1917',
    fontSize: 12,
    fontWeight: '800',
  },
  payloadText: {
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
    color: '#78716C',
    fontSize: 10,
    fontFamily: 'monospace',
  },
  disclaimer: {
    color: '#78716C',
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
})
