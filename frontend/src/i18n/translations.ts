export type Locale = 'EN' | 'VI'

export const translations = {
  EN: {
    operations: 'RESTAURANT OPERATIONS', insights: 'AI INSIGHTS', account: 'ACCOUNT',
    orders: 'Order Management', reservations: 'Reservation Management', tables: 'Table Management', menu: 'Menu Management', inventory: 'Inventory Management', staff: 'Staff Management', finance: 'Finance Management',
    overview: 'Overview', revenueAnalytics: 'Revenue Analytics', revenueForecast: 'Revenue Forecasting', demandForecast: 'Demand Forecasting', profitability: 'Profitability Analysis', inventoryOptimize: 'Inventory Optimization', anomalies: 'Anomaly Detection', recommendations: 'Recommendation Engine', profile: 'My Profile', logout: 'Logout',
    dashboard: 'AI Overview', subtitle: 'Your restaurant, at a glance.', tomorrow: 'Tomorrow', week: 'Next week', month: 'Next month', daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly', thisWeek: 'This week', chartTitle: 'Revenue performance', chartSubtitle: 'Actual vs AI forecast', chartAccessible: 'Revenue chart comparing actual and AI forecast for Monday to Sunday', poweredBy: 'Powered by your restaurant data', takeAction: 'Take action', newAlerts: '2 new', help: 'Help center', role: 'Restaurant owner', days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    revenue: 'Total Revenue', forecast: 'AI Forecasted Revenue', margin: 'Dish Profit Margin', alerts: 'Active Anomalies', actual: 'Actual', predicted: 'Forecast',
    recommendationsTitle: 'AI recommendations', seeAll: 'View all', updated: 'Updated just now', restaurant: 'Maison Saigon', location: 'Ho Chi Minh City',
    revenueNote: 'vs. previous period', forecastNote: 'Historical pattern forecast', marginNote: 'Revenue − COGS', alertNote: 'Outlier detection',
    rec1Title: 'Prep for a busy Friday', rec1Body: 'Increase pho broth prep by 18% based on demand trends.', rec2Title: 'Review supplier pricing', rec2Body: 'Basil costs are up 12% this week. Consider a supplier check-in.', rec3Title: 'Protect your best margin', rec3Body: 'Bún chả is trending up. Feature it in tomorrow’s specials.',
    high: 'HIGH IMPACT', medium: 'OPPORTUNITY', low: 'REVENUE BOOST',
  },
  VI: {
    operations: 'VẬN HÀNH NHÀ HÀNG', insights: 'PHÂN TÍCH AI', account: 'TÀI KHOẢN',
    orders: 'Quản lý đơn hàng', reservations: 'Quản lý đặt bàn', tables: 'Quản lý bàn', menu: 'Quản lý thực đơn', inventory: 'Quản lý kho', staff: 'Quản lý nhân viên', finance: 'Quản lý tài chính',
    overview: 'Tổng quan', revenueAnalytics: 'Phân tích doanh thu', revenueForecast: 'Dự báo doanh thu', demandForecast: 'Dự báo nhu cầu', profitability: 'Phân tích lợi nhuận', inventoryOptimize: 'Tối ưu kho hàng', anomalies: 'Phát hiện bất thường', recommendations: 'Đề xuất thông minh', profile: 'Hồ sơ của tôi', logout: 'Đăng xuất',
    dashboard: 'Tổng quan AI', subtitle: 'Nhà hàng của bạn, trong nháy mắt.', tomorrow: 'Ngày mai', week: 'Tuần tới', month: 'Tháng tới', daily: 'Hàng ngày', weekly: 'Hàng tuần', monthly: 'Hàng tháng', thisWeek: 'Tuần này', chartTitle: 'Hiệu suất doanh thu', chartSubtitle: 'Thực tế so với dự báo AI', chartAccessible: 'Biểu đồ doanh thu thực tế và dự báo AI từ thứ Hai đến Chủ nhật', poweredBy: 'Dựa trên dữ liệu nhà hàng của bạn', takeAction: 'Xem đề xuất', newAlerts: '2 mới', help: 'Trung tâm trợ giúp', role: 'Chủ nhà hàng', days: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
    revenue: 'Tổng doanh thu', forecast: 'Doanh thu dự báo AI', margin: 'Biên lợi nhuận món ăn', alerts: 'Bất thường đang mở', actual: 'Thực tế', predicted: 'Dự báo',
    recommendationsTitle: 'Đề xuất AI', seeAll: 'Xem tất cả', updated: 'Vừa cập nhật', restaurant: 'Maison Saigon', location: 'Thành phố Hồ Chí Minh',
    revenueNote: 'so với kỳ trước', forecastNote: 'Dự báo theo xu hướng lịch sử', marginNote: 'Doanh thu − Giá vốn', alertNote: 'Phát hiện ngoại lệ',
    rec1Title: 'Chuẩn bị cho thứ Sáu đông khách', rec1Body: 'Tăng 18% nước dùng phở theo xu hướng nhu cầu.', rec2Title: 'Kiểm tra giá nhà cung cấp', rec2Body: 'Giá húng quế tăng 12% tuần này. Nên trao đổi với nhà cung cấp.', rec3Title: 'Tận dụng món có biên lợi nhuận cao', rec3Body: 'Bún chả đang tăng trưởng. Đưa vào món đặc biệt ngày mai.',
    high: 'TÁC ĐỘNG CAO', medium: 'CƠ HỘI', low: 'TĂNG DOANH THU',
  },
} as const

export const menuDishTranslations: Record<Locale, Record<string, string>> = {
  EN: { 'PB-01': 'Special Beef Pho', 'BB-02': 'Spicy Hue Beef Noodle', 'CG-03': 'Crispy Chicken Rice', 'GC-04': 'Fresh Shrimp & Pork Spring Rolls', 'LT-05': 'Thai Seafood Hotpot', 'BC-06': 'Hanoi Grilled Pork Noodles', 'CN-07': 'Glazed Fish Sauce Chicken Wings', 'TD-08': 'Peach Lemongrass Iced Tea' },
  VI: { 'PB-01': 'Phở Bò Đặc Biệt', 'BB-02': 'Bún Bò Huế Cay', 'CG-03': 'Cơm Gà Giòn', 'GC-04': 'Gỏi Cuốn Tôm Thịt', 'LT-05': 'Lẩu Hải Sản Thái', 'BC-06': 'Bún Chả Hà Nội', 'CN-07': 'Cánh Gà Sốt Nước Mắm', 'TD-08': 'Trà Đào Sả' },
}

export const forecastPatternTranslations: Record<Locale, Record<string, string>> = {
  EN: { '3-Week Uptrend': '3-Week Uptrend', 'Weekend Peak': 'Weekend Peak', 'Steady Demand': 'Steady Demand', 'High Volatility': 'High Volatility', 'Lunch Lift': 'Lunch Lift', 'Evening Lift': 'Evening Lift', 'Warm-Weather Lift': 'Warm-Weather Lift' },
  VI: { '3-Week Uptrend': 'Tăng liên tục 3 tuần', 'Weekend Peak': 'Cao điểm cuối tuần', 'Steady Demand': 'Nhu cầu ổn định', 'High Volatility': 'Biến động cao', 'Lunch Lift': 'Tăng vào giờ trưa', 'Evening Lift': 'Tăng vào buổi tối', 'Warm-Weather Lift': 'Tăng khi trời nóng' },
}

export const ingredientTranslations: Record<Locale, Record<string, string>> = {
  EN: { Beef: 'Beef', 'Rice noodles': 'Rice noodles', 'Fresh herbs': 'Fresh herbs', Chicken: 'Chicken', 'Jasmine rice': 'Jasmine rice', Shrimp: 'Shrimp', Pork: 'Pork', Seafood: 'Seafood', 'Fish sauce': 'Fish sauce', Tea: 'Tea', Peach: 'Peach', Lemongrass: 'Lemongrass' },
  VI: { Beef: 'Thịt bò', 'Rice noodles': 'Bún / phở', 'Fresh herbs': 'Rau thơm', Chicken: 'Thịt gà', 'Jasmine rice': 'Gạo thơm', Shrimp: 'Tôm', Pork: 'Thịt heo', Seafood: 'Hải sản', 'Fish sauce': 'Nước mắm', Tea: 'Trà', Peach: 'Đào', Lemongrass: 'Sả' },
}

export const recommendationTranslations = {
  EN: {
    badge: 'Rule-Based Engine (Phase 1 — No ML)',
    subtitle: 'Synthesized from Module 01–06 analytical & forecast outputs',
    findings: {
      'RULE-01': (quantity: string) => `High dish demand forecasted (Special Beef Pho: ${quantity} portions, +28%)`,
      'RULE-02': (_quantity: string) => 'Ingredient stock below ROP (Beef: 34 kg < ROP 48 kg)',
      'RULE-03': (_quantity: string) => 'Continuous dish revenue drop (Crispy Chicken Rice: -12% across 3 periods)',
      'RULE-04': (_quantity: string) => 'Rising COGS (Spicy Hue Beef Noodle cost +9%, margin down to 46%)',
      'RULE-05': (_quantity: string) => 'Stock discrepancy detected (+17.4 kg variance, Score: 0.84)',
    },
    actions: { 'RULE-01': 'Prepare extra ingredients (+14 kg beef & fresh herbs)', 'RULE-02': 'Suggest restock order (Order 62 kg)', 'RULE-03': 'Review selling price & demand', 'RULE-04': 'Review ingredient costs', 'RULE-05': 'Request physical inventory audit' },
  },
  VI: {
    badge: 'Công cụ theo quy tắc (Giai đoạn 1 — Không dùng ML)',
    subtitle: 'Tổng hợp từ kết quả phân tích và dự báo của Mô-đun 01–06',
    findings: {
      'RULE-01': (quantity: string) => `Dự báo nhu cầu món cao (Phở Bò Đặc Biệt: ${quantity} phần, +28%)`,
      'RULE-02': (_quantity: string) => 'Tồn kho nguyên liệu dưới ROP (Thịt bò: 34 kg < ROP 48 kg)',
      'RULE-03': (_quantity: string) => 'Doanh thu món giảm liên tục (Cơm Gà Giòn: -12% trong 3 kỳ)',
      'RULE-04': (_quantity: string) => 'Giá vốn tăng (Bún Bò Huế Cay tăng 9%, biên lợi nhuận còn 46%)',
      'RULE-05': (_quantity: string) => 'Phát hiện chênh lệch tồn kho (+17,4 kg, điểm 0,84)',
    },
    actions: { 'RULE-01': 'Chuẩn bị thêm nguyên liệu (+14 kg thịt bò và rau thơm)', 'RULE-02': 'Đề xuất nhập hàng (đặt 62 kg)', 'RULE-03': 'Rà soát giá bán và nhu cầu', 'RULE-04': 'Rà soát chi phí nguyên liệu', 'RULE-05': 'Yêu cầu kiểm kê thực tế' },
  },
} as const

export function translate(locale: Locale, english: string, vietnamese: string) {
  return locale === 'VI' ? vietnamese : english
}
