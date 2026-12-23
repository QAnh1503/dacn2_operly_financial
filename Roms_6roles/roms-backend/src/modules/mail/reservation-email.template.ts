export interface EmailPreOrderItem {
  menuItemId: string;
  menuItemName: string;
  quantity: number;
  unitPrice: string;
}

export interface ReservationEmailTemplateInput {
  reservationId: string;
  reservationCode: string;
  customerName: string;
  customerEmail: string;
  partySize: number;
  reservationTime: Date;
  specialRequest?: string | null;
  items: EmailPreOrderItem[];
  preOrderTotal: string;
  depositAmount: string;
  depositStatus: string;
  qrPayload: string;
  hasInlineQrImage: boolean;
  isPaymentReceipt?: boolean;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatVietnamDateTime(date: Date): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

function formatMoneyUSD(value: string | number): string {
  const numeric = Number(value);
  const safe = Number.isFinite(numeric) ? numeric : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

function paymentStatusDisplay(depositAmount: string, depositStatus: string): {
  label: string;
  bgColor: string;
  textColor: string;
} {
  const deposit = Number(depositAmount);
  if (depositStatus === 'PAID') {
    return {
      label: 'Đã thanh toán (Xác nhận bởi hệ thống)',
      bgColor: '#ECFDF5',
      textColor: '#047857',
    };
  }
  if (depositStatus === 'REFUNDED') {
    return {
      label: 'Đã hoàn tiền',
      bgColor: '#EFF6FF',
      textColor: '#1D4ED8',
    };
  }
  if (Number.isFinite(deposit) && deposit > 0) {
    return {
      label: 'Chưa thanh toán • Đang chờ Quản lý phê duyệt',
      bgColor: '#FFF7ED',
      textColor: '#C2410C',
    };
  }
  return {
    label: 'Không yêu cầu đặt cọc trước (Chờ Quản lý phê duyệt)',
    bgColor: '#FFFBEB',
    textColor: '#92400E',
  };
}

export function buildReservationEmailHtml(input: ReservationEmailTemplateInput): string {
  const paymentBadge = paymentStatusDisplay(input.depositAmount, input.depositStatus);
  const heading = input.isPaymentReceipt
    ? 'Biên lai xác nhận thanh toán'
    : 'Xác nhận đặt bàn & đặt trước món ăn';

  const totalNumeric = Number(input.preOrderTotal);
  const depositNumeric = Number(input.depositAmount);
  const remainingNumeric = Math.max(
    0,
    (Number.isFinite(totalNumeric) ? totalNumeric : 0) -
      (Number.isFinite(depositNumeric) ? depositNumeric : 0),
  );

  const itemRowsHtml = input.items.length
    ? input.items
        .map((item) => {
          const lineTotal = Number(item.unitPrice) * item.quantity;
          return `
            <tr>
              <td style="padding:10px 12px;border-bottom:1px solid #E7E5E4;color:#1C1917;font-size:14px;">
                ${escapeHtml(item.menuItemName)}
              </td>
              <td style="padding:10px 12px;border-bottom:1px solid #E7E5E4;color:#44403C;font-size:14px;text-align:center;">
                ${item.quantity}
              </td>
              <td style="padding:10px 12px;border-bottom:1px solid #E7E5E4;color:#44403C;font-size:14px;text-align:right;">
                ${escapeHtml(formatMoneyUSD(item.unitPrice))}
              </td>
              <td style="padding:10px 12px;border-bottom:1px solid #E7E5E4;color:#1C1917;font-size:14px;font-weight:700;text-align:right;">
                ${escapeHtml(formatMoneyUSD(lineTotal))}
              </td>
            </tr>
          `;
        })
        .join('')
    : `
      <tr>
        <td colspan="4" style="padding:14px 12px;color:#78716C;font-size:13px;text-align:center;">
          Chưa chọn món đặt trước (khách sẽ gọi món trực tiếp tại nhà hàng).
        </td>
      </tr>
    `;

  const qrBlockHtml = !input.isPaymentReceipt
    ? `
      <div style="margin-top:22px;padding:16px;border:1px solid #FED7AA;border-radius:12px;background:#FFF7ED;">
        <div style="font-size:13px;font-weight:800;color:#C2410C;margin-bottom:6px;">
          Trạng thái xử lý: Đang chờ Quản lý phê duyệt
        </div>
        <div style="font-size:13px;color:#44403C;line-height:1.55;">
          Yêu cầu đặt bàn của bạn đã được ghi nhận ở trạng thái <strong>Pending</strong>. Nếu đặt bàn có khoản đặt cọc, bạn vui lòng chờ Quản lý phê duyệt đơn trước khi thực hiện thanh toán đặt cọc trong ứng dụng ROMS.
        </div>
      </div>
    `
    : input.depositStatus === 'PAID'
      ? `
        <div style="margin-top:22px;padding:16px;border:1px solid #A7F3D0;border-radius:12px;background:#ECFDF5;">
          <div style="font-size:13px;font-weight:800;color:#047857;margin-bottom:6px;">
            Biên lai xác nhận đặt cọc
          </div>
          <div style="font-size:13px;color:#065F46;line-height:1.55;">
            Khoản đặt cọc <strong>${escapeHtml(formatMoneyUSD(input.depositAmount))}</strong> cho đặt bàn <strong>#${escapeHtml(input.reservationCode)}</strong> đã được Quản lý / Thu ngân xác nhận thanh toán thành công.
          </div>
        </div>
      `
      : '';

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>${escapeHtml(heading)} - ROMS Restaurant</title>
</head>
<body style="margin:0;padding:0;background-color:#FFFAF2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1917;">
  <div style="max-width:620px;margin:24px auto;background:#FFFFFF;border:1px solid #E7E5E4;border-radius:16px;overflow:hidden;">
    <div style="background:#1C1917;padding:24px 28px;color:#FFFFFF;">
      <div style="font-size:12px;letter-spacing:1.4px;text-transform:uppercase;color:#FB923C;font-weight:700;">
        ROMS RESTAURANT
      </div>
      <h1 style="margin:8px 0 0;font-size:21px;line-height:1.3;color:#FFFFFF;">
        ${escapeHtml(heading)}
      </h1>
    </div>

    <div style="padding:24px 28px;">
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#44403C;">
        Xin chào <strong>${escapeHtml(input.customerName)}</strong>, cảm ơn bạn đã đặt bàn tại <strong>ROMS Restaurant</strong>. Dưới đây là thông tin chi tiết đơn của bạn:
      </p>

      <table style="width:100%;border-collapse:collapse;background:#FAF8F5;border:1px solid #E7E5E4;border-radius:10px;">
        <tr>
          <td style="padding:10px 14px;font-size:13px;color:#78716C;">Mã đặt bàn / đơn hàng</td>
          <td style="padding:10px 14px;font-size:13px;font-weight:700;color:#EA580C;text-align:right;">#${escapeHtml(input.reservationCode)} (${escapeHtml(input.reservationId)})</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;font-size:13px;color:#78716C;border-top:1px solid #E7E5E4;">Khách hàng</td>
          <td style="padding:10px 14px;font-size:13px;font-weight:700;color:#1C1917;text-align:right;border-top:1px solid #E7E5E4;">${escapeHtml(input.customerName)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;font-size:13px;color:#78716C;border-top:1px solid #E7E5E4;">Email nhận thông báo</td>
          <td style="padding:10px 14px;font-size:13px;color:#1C1917;text-align:right;border-top:1px solid #E7E5E4;">${escapeHtml(input.customerEmail)}</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;font-size:13px;color:#78716C;border-top:1px solid #E7E5E4;">Thời gian đặt bàn</td>
          <td style="padding:10px 14px;font-size:13px;font-weight:700;color:#1C1917;text-align:right;border-top:1px solid #E7E5E4;">${escapeHtml(formatVietnamDateTime(input.reservationTime))} (Giờ VN)</td>
        </tr>
        <tr>
          <td style="padding:10px 14px;font-size:13px;color:#78716C;border-top:1px solid #E7E5E4;">Số lượng khách</td>
          <td style="padding:10px 14px;font-size:13px;font-weight:700;color:#1C1917;text-align:right;border-top:1px solid #E7E5E4;">${input.partySize} khách</td>
        </tr>
        ${
          input.specialRequest
            ? `<tr>
                <td style="padding:10px 14px;font-size:13px;color:#78716C;border-top:1px solid #E7E5E4;">Ghi chú</td>
                <td style="padding:10px 14px;font-size:13px;color:#1C1917;text-align:right;border-top:1px solid #E7E5E4;">${escapeHtml(input.specialRequest)}</td>
              </tr>`
            : ''
        }
      </table>

      <h2 style="margin:22px 0 10px;font-size:15px;color:#1C1917;">Danh sách món đặt trước</h2>
      <table style="width:100%;border-collapse:collapse;border:1px solid #E7E5E4;border-radius:10px;overflow:hidden;">
        <thead>
          <tr style="background:#F5F5F4;">
            <th style="padding:10px 12px;text-align:left;font-size:12px;color:#57534E;">Món ăn</th>
            <th style="padding:10px 12px;text-align:center;font-size:12px;color:#57534E;">SL</th>
            <th style="padding:10px 12px;text-align:right;font-size:12px;color:#57534E;">Đơn giá</th>
            <th style="padding:10px 12px;text-align:right;font-size:12px;color:#57534E;">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          ${itemRowsHtml}
        </tbody>
      </table>

      <div style="margin-top:16px;padding:14px 16px;background:#FAF8F5;border:1px solid #E7E5E4;border-radius:10px;">
        <table style="width:100%;border-collapse:collapse;">
          <tr>
            <td style="padding:4px 0;font-size:14px;color:#57534E;">Tổng tiền đặt trước</td>
            <td style="padding:4px 0;font-size:15px;font-weight:800;color:#1C1917;text-align:right;">${escapeHtml(formatMoneyUSD(input.preOrderTotal))}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;font-size:14px;color:#57534E;">Tiền đặt cọc yêu cầu (30% nếu &gt; $50)</td>
            <td style="padding:4px 0;font-size:14px;font-weight:700;color:#EA580C;text-align:right;">${escapeHtml(formatMoneyUSD(input.depositAmount))}</td>
          </tr>
          <tr>
            <td style="padding:4px 0;font-size:14px;color:#57534E;">Số tiền còn lại (sau cọc)</td>
            <td style="padding:4px 0;font-size:14px;font-weight:700;color:#1C1917;text-align:right;">${escapeHtml(formatMoneyUSD(remainingNumeric))}</td>
          </tr>
          <tr>
            <td style="padding:8px 0 0;font-size:14px;color:#57534E;">Trạng thái thanh toán</td>
            <td style="padding:8px 0 0;text-align:right;">
              <span style="display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:${paymentBadge.bgColor};color:${paymentBadge.textColor};">
                ${escapeHtml(paymentBadge.label)}
              </span>
            </td>
          </tr>
        </table>
      </div>

      ${qrBlockHtml}
    </div>

    <div style="padding:16px 28px;background:#FAF8F5;border-top:1px solid #E7E5E4;font-size:12px;color:#78716C;text-align:center;">
      Email tự động từ hệ thống ROMS Restaurant.
    </div>
  </div>
</body>
</html>`;
}
