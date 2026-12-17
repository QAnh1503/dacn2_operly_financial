
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import {
  AlertTriangle,
  ChevronRight,
  Download,
  Lock,
  Search,
  X,
} from "lucide-react-native";
import ManagerLayout from "@/components/manager/ManagerLayout";

type LoaiHanhDong =
  | "tao-don"
  | "cap-nhat-mon"
  | "sua-gia"
  | "duyet-hoan-tien"
  | "huy-don"
  | "dang-nhap"
  | "xuat-kho"
  | "thanh-toan";

type DoiTuongLog = "hoa-don" | "thanh-toan" | "kho" | "he-thong";
type MucDoRuiRo = "binh-thuong" | "canh-bao" | "nghiem-trong";

interface SuKienLienQuan {
  thoiGian: string;
  hanhDong: string;
  nguoiThucHien: string;
}

interface NhatKyHanhDong {
  id: string;
  thoiGian: string;
  nhanVien: string;
  vaiTro: string;
  viTat: string;
  loaiHanhDong: LoaiHanhDong;
  doiTuong: DoiTuongLog;
  moTa: string;
  mucDoRuiRo: MucDoRuiRo;
  duLieuTruoc?: Record<string, string | number>;
  duLieuSau?: Record<string, string | number>;
  chuoiSuKien?: SuKienLienQuan[];
  nhomBatThuong?: string;
}

interface QuyTacCanhBao {
  id: string;
  ten: string;
  moTa: string;
  batTat: boolean;
  mucDo: MucDoRuiRo;
}

const NHAN_HANH_DONG: Record<LoaiHanhDong, string> = {
  "tao-don": "Tạo đơn",
  "cap-nhat-mon": "Cập nhật món",
  "sua-gia": "Sửa giá",
  "duyet-hoan-tien": "Duyệt hoàn tiền",
  "huy-don": "Huỷ đơn",
  "dang-nhap": "Đăng nhập",
  "xuat-kho": "Xuất / điều chỉnh kho",
  "thanh-toan": "Xử lý thanh toán",
};

const NHAN_DOI_TUONG: Record<DoiTuongLog, string> = {
  "hoa-don": "Đơn hàng / Hoá đơn",
  "thanh-toan": "Thanh toán",
  kho: "Kho hàng",
  "he-thong": "Hệ thống",
};

const NHAN_MUC_DO: Record<MucDoRuiRo, string> = {
  "binh-thuong": "Bình thường",
  "canh-bao": "Cảnh báo",
  "nghiem-trong": "Nghiêm trọng",
};

const CHUOI_SU_KIEN_88219: SuKienLienQuan[] = [
  {
    thoiGian: "19:32:05",
    hanhDong: "Khách đặt món (tạo đơn #88219)",
    nguoiThucHien: "Minh Anh — Phục vụ",
  },
  {
    thoiGian: "19:41:12",
    hanhDong: "Bếp xác nhận đã chế biến xong món",
    nguoiThucHien: "Đức — Bếp",
  },
  {
    thoiGian: "19:52:47",
    hanhDong: "Thu ngân chỉnh sửa giá món trên hoá đơn",
    nguoiThucHien: "Lan — Thu ngân",
  },
  {
    thoiGian: "20:03:15",
    hanhDong: "Quản lý duyệt yêu cầu hoàn tiền",
    nguoiThucHien: "Hùng — Quản lý",
  },
];

const NHAT_KY: NhatKyHanhDong[] = [
  {
    id: "LOG-10245",
    thoiGian: "22/08/2026 19:32:05",
    nhanVien: "Minh Anh",
    vaiTro: "Phục vụ",
    viTat: "MA",
    loaiHanhDong: "tao-don",
    doiTuong: "hoa-don",
    moTa: "Tạo đơn hàng mới cho Bàn 12 (Đơn #88219)",
    mucDoRuiRo: "binh-thuong",
    chuoiSuKien: CHUOI_SU_KIEN_88219,
  },
  {
    id: "LOG-10246",
    thoiGian: "22/08/2026 19:41:12",
    nhanVien: "Đức",
    vaiTro: "Bếp",
    viTat: "Đ",
    loaiHanhDong: "cap-nhat-mon",
    doiTuong: "hoa-don",
    moTa: "Đánh dấu hoàn tất chế biến cho Đơn #88219",
    mucDoRuiRo: "binh-thuong",
    chuoiSuKien: CHUOI_SU_KIEN_88219,
  },
  {
    id: "LOG-10247",
    thoiGian: "22/08/2026 19:52:47",
    nhanVien: "Lan",
    vaiTro: "Thu ngân",
    viTat: "L",
    loaiHanhDong: "sua-gia",
    doiTuong: "thanh-toan",
    moTa: "Chỉnh sửa giá món 'Bít tết Wagyu' trên Đơn #88219",
    mucDoRuiRo: "canh-bao",
    duLieuTruoc: {
      monAn: "Bít tết Wagyu",
      gia: "$130.00",
      ghiChu: "(trống)",
    },
    duLieuSau: {
      monAn: "Bít tết Wagyu",
      gia: "$95.00",
      ghiChu: "Giảm giá do khách khiếu nại chất lượng",
    },
    chuoiSuKien: CHUOI_SU_KIEN_88219,
  },
  {
    id: "LOG-10248",
    thoiGian: "22/08/2026 20:03:15",
    nhanVien: "Hùng",
    vaiTro: "Quản lý",
    viTat: "H",
    loaiHanhDong: "duyet-hoan-tien",
    doiTuong: "thanh-toan",
    moTa: "Duyệt hoàn tiền $35.00 cho Đơn #88219 (khiếu nại chất lượng món ăn)",
    mucDoRuiRo: "canh-bao",
    duLieuTruoc: {
      trangThai: "Chờ duyệt",
      soTienHoan: "$35.00",
    },
    duLieuSau: {
      trangThai: "Đã hoàn tiền",
      soTienHoan: "$35.00",
    },
    chuoiSuKien: CHUOI_SU_KIEN_88219,
  },
  {
    id: "LOG-10249",
    thoiGian: "22/08/2026 20:05:02",
    nhanVien: "Hùng",
    vaiTro: "Quản lý",
    viTat: "H",
    loaiHanhDong: "duyet-hoan-tien",
    doiTuong: "thanh-toan",
    moTa: "Duyệt hoàn tiền $18.00 cho Đơn #88203",
    mucDoRuiRo: "nghiem-trong",
    nhomBatThuong: "hoan-tien-lien-tuc",
  },
  {
    id: "LOG-10250",
    thoiGian: "22/08/2026 20:06:19",
    nhanVien: "Hùng",
    vaiTro: "Quản lý",
    viTat: "H",
    loaiHanhDong: "duyet-hoan-tien",
    doiTuong: "thanh-toan",
    moTa: "Duyệt hoàn tiền $42.00 cho Đơn #88195",
    mucDoRuiRo: "nghiem-trong",
    nhomBatThuong: "hoan-tien-lien-tuc",
  },
  {
    id: "LOG-10251",
    thoiGian: "22/08/2026 20:07:33",
    nhanVien: "Hùng",
    vaiTro: "Quản lý",
    viTat: "H",
    loaiHanhDong: "duyet-hoan-tien",
    doiTuong: "thanh-toan",
    moTa: "Duyệt hoàn tiền $27.50 cho Đơn #88188",
    mucDoRuiRo: "nghiem-trong",
    nhomBatThuong: "hoan-tien-lien-tuc",
  },
  {
    id: "LOG-10252",
    thoiGian: "22/08/2026 20:08:41",
    nhanVien: "Hùng",
    vaiTro: "Quản lý",
    viTat: "H",
    loaiHanhDong: "duyet-hoan-tien",
    doiTuong: "thanh-toan",
    moTa: "Duyệt hoàn tiền $60.00 cho Đơn #88176",
    mucDoRuiRo: "nghiem-trong",
    nhomBatThuong: "hoan-tien-lien-tuc",
  },
  {
    id: "LOG-10253",
    thoiGian: "22/08/2026 20:09:58",
    nhanVien: "Hùng",
    vaiTro: "Quản lý",
    viTat: "H",
    loaiHanhDong: "duyet-hoan-tien",
    doiTuong: "thanh-toan",
    moTa: "Duyệt hoàn tiền $15.00 cho Đơn #88160",
    mucDoRuiRo: "nghiem-trong",
    nhomBatThuong: "hoan-tien-lien-tuc",
  },
  {
    id: "LOG-10254",
    thoiGian: "22/08/2026 21:14:02",
    nhanVien: "Quản Trị Viên",
    vaiTro: "Admin",
    viTat: "AD",
    loaiHanhDong: "dang-nhap",
    doiTuong: "he-thong",
    moTa: "Đăng nhập vào hệ thống quản trị từ thiết bị mới",
    mucDoRuiRo: "binh-thuong",
  },
  {
    id: "LOG-10255",
    thoiGian: "23/08/2026 08:02:44",
    nhanVien: "Kho Nam",
    vaiTro: "Thủ kho",
    viTat: "KN",
    loaiHanhDong: "xuat-kho",
    doiTuong: "kho",
    moTa: "Điều chỉnh giảm 6kg 'Thăn bò Wagyu' do kiểm kê chênh lệch",
    mucDoRuiRo: "canh-bao",
    duLieuTruoc: { soLuong: "24 kg" },
    duLieuSau: { soLuong: "18 kg" },
  },
  {
    id: "LOG-10256",
    thoiGian: "23/08/2026 12:20:10",
    nhanVien: "Sarah J.",
    vaiTro: "Phục vụ",
    viTat: "SJ",
    loaiHanhDong: "huy-don",
    doiTuong: "hoa-don",
    moTa: "Huỷ đơn hàng Bàn 04 (Đơn #88260) — khách đổi ý trước khi bếp nhận món",
    mucDoRuiRo: "binh-thuong",
  },
];

const CAC_LOAI_HANH_DONG = Object.keys(
  NHAN_HANH_DONG,
) as LoaiHanhDong[];

const CAC_NHAN_VIEN = Array.from(
  new Set(NHAT_KY.map((log) => log.nhanVien)),
).sort();

const QUY_TAC_MAC_DINH: QuyTacCanhBao[] = [
  {
    id: "rule-1",
    ten: "Duyệt hoàn tiền liên tục",
    moTa: "Cảnh báo khi 1 Quản lý bấm Duyệt hoàn tiền ≥ 5 lần trong vòng 10 phút.",
    batTat: true,
    mucDo: "nghiem-trong",
  },
  {
    id: "rule-2",
    ten: "Sửa giá ngoài giờ",
    moTa: "Cảnh báo khi có thao tác Sửa giá diễn ra sau 23:00 hoặc trước 06:00.",
    batTat: false,
    mucDo: "canh-bao",
  },
  {
    id: "rule-3",
    ten: "Đăng nhập từ thiết bị lạ",
    moTa: "Cảnh báo khi tài khoản Admin đăng nhập từ IP hoặc thiết bị chưa từng ghi nhận.",
    batTat: true,
    mucDo: "canh-bao",
  },
];

type FilterChipProps = {
  label: string;
  active?: boolean;
  onPress: () => void;
};

function FilterChip({ label, active, onPress }: FilterChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function RiskBadge({ level }: { level: MucDoRuiRo }) {
  const colorStyle =
    level === "nghiem-trong"
      ? styles.riskDanger
      : level === "canh-bao"
        ? styles.riskWarning
        : styles.riskNormal;

  return (
    <View style={[styles.riskBadge, colorStyle]}>
      <Text style={styles.riskBadgeText}>{NHAN_MUC_DO[level]}</Text>
    </View>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export default function AuditLogsScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 1100;
  const isTablet = width >= 700 && width < 1100;
  const horizontalPadding = isDesktop ? 30 : isTablet ? 22 : 14;
  const [tuKhoa, setTuKhoa] = useState("");
  const [khungThoiGian, setKhungThoiGian] = useState("30-ngay");
  const [loaiDangChon, setLoaiDangChon] = useState<Set<LoaiHanhDong>>(
    new Set(),
  );
  const [nhanVienDangChon, setNhanVienDangChon] = useState("tat-ca");
  const [doiTuongDangChon, setDoiTuongDangChon] = useState<
    "tat-ca" | DoiTuongLog
  >("tat-ca");
  const [chiXemNhomBatThuong, setChiXemNhomBatThuong] = useState<
    string | null
  >(null);

  const [logDangXem, setLogDangXem] =
    useState<NhatKyHanhDong | null>(null);
  const [quyTac, setQuyTac] =
    useState<QuyTacCanhBao[]>(QUY_TAC_MAC_DINH);
  const [dangXuat, setDangXuat] = useState<string | null>(null);
  const [dangXuLyXuat, setDangXuLyXuat] = useState(false);

  useEffect(() => {
    if (!dangXuat || dangXuLyXuat) return;

    const timer = setTimeout(() => {
      setDangXuat(null);
    }, 3500);

    return () => clearTimeout(timer);
  }, [dangXuat, dangXuLyXuat]);

  const toggleLoaiHanhDong = (loai: LoaiHanhDong) => {
    setLoaiDangChon((prev) => {
      const moi = new Set(prev);
      if (moi.has(loai)) moi.delete(loai);
      else moi.add(loai);
      return moi;
    });
  };

  const datLaiBoLoc = () => {
    setTuKhoa("");
    setKhungThoiGian("30-ngay");
    setLoaiDangChon(new Set());
    setNhanVienDangChon("tat-ca");
    setDoiTuongDangChon("tat-ca");
    setChiXemNhomBatThuong(null);
  };

  const nhatKyDaLoc = useMemo(() => {
    const tk = tuKhoa.trim().toLowerCase();

    return NHAT_KY.filter((log) => {
      if (
        chiXemNhomBatThuong &&
        log.nhomBatThuong !== chiXemNhomBatThuong
      ) {
        return false;
      }

      if (
        loaiDangChon.size > 0 &&
        !loaiDangChon.has(log.loaiHanhDong)
      ) {
        return false;
      }

      if (
        nhanVienDangChon !== "tat-ca" &&
        log.nhanVien !== nhanVienDangChon
      ) {
        return false;
      }

      if (
        doiTuongDangChon !== "tat-ca" &&
        log.doiTuong !== doiTuongDangChon
      ) {
        return false;
      }

      if (
        tk &&
        !log.moTa.toLowerCase().includes(tk) &&
        !log.id.toLowerCase().includes(tk)
      ) {
        return false;
      }

      return true;
    });
  }, [
    tuKhoa,
    loaiDangChon,
    nhanVienDangChon,
    doiTuongDangChon,
    chiXemNhomBatThuong,
  ]);

  const toggleQuyTac = (id: string) => {
    setQuyTac((prev) =>
      prev.map((rule) =>
        rule.id === id
          ? { ...rule, batTat: !rule.batTat }
          : rule,
      ),
    );
  };

  const themQuyTacMoi = () => {
    setQuyTac((prev) => [
      ...prev,
      {
        id: `rule-${prev.length + 1}`,
        ten: "Quy tắc mới",
        moTa: "Nhấn để cấu hình điều kiện cảnh báo cho quy tắc này.",
        batTat: false,
        mucDo: "binh-thuong",
      },
    ]);
  };

  const xuatBaoCao = (dinhDang: "Excel" | "PDF" | "CSV mã hoá") => {
    setDangXuLyXuat(true);
    setDangXuat(`Đang tạo file ${dinhDang}...`);

    setTimeout(() => {
      setDangXuLyXuat(false);
      setDangXuat(
        `Đã xuất ${nhatKyDaLoc.length} bản ghi ra file ${dinhDang} (giả lập).`,
      );
    }, 900);
  };

  const renderFilterLabel = (
    label: string,
    options: { label: string; value: string }[],
    selected: string,
    onSelect: (value: string) => void,
  ) => (
    <View style={styles.filterGroup}>
      <Text style={styles.filterLabel}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalChips}
      >
        {options.map((option) => (
          <FilterChip
            key={option.value}
            label={option.label}
            active={selected === option.value}
            onPress={() => onSelect(option.value)}
          />
        ))}
      </ScrollView>
    </View>
  );

  const renderLogCard = (log: NhatKyHanhDong) => (
    <Pressable
      key={log.id}
      onPress={() => setLogDangXem(log)}
      style={({ pressed }) => [
        styles.logCard,
        isDesktop && { width: "49%" },
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.logCardTop}>
        <Text style={styles.logTime}>{log.thoiGian}</Text>
        <RiskBadge level={log.mucDoRuiRo} />
      </View>

      <View style={styles.logPersonRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{log.viTat}</Text>
        </View>

        <View style={styles.logPersonInfo}>
          <Text style={styles.logPersonName}>{log.nhanVien}</Text>
          <Text style={styles.logPersonRole}>{log.vaiTro}</Text>
        </View>

        <ChevronRight size={18} color="#918980" />
      </View>

      <View style={styles.actionBadge}>
        <Text style={styles.actionBadgeText}>
          {NHAN_HANH_DONG[log.loaiHanhDong]}
        </Text>
      </View>

      <Text style={styles.logDescription}>{log.moTa}</Text>
      <Text style={styles.logId}>{log.id}</Text>
    </Pressable>
  );

  return (
    <ManagerLayout activeKey="audit-logs">
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Page heading */}
        <View style={styles.heading}>
          <Text style={styles.eyebrow}>AUDIT & SECURITY</Text>
          <Text
           style={[
             styles.pageTitle,
             { fontSize: isDesktop ? 30 : isTablet ? 27 : 24 },
           ]}
         >
           Nhật ký hoạt động
         </Text>
          <Text style={styles.pageDescription}>
            Theo dõi các thay đổi và hành động trong hệ thống.
          </Text>
        </View>

        <View style={styles.intro}>
          <Text style={styles.introTitle}>Quản trị hệ thống</Text>
          <Text style={styles.introDescription}>
            Toàn bộ thao tác quan trọng trong nhà hàng được ghi lại tự động
            và không thể thay đổi.
          </Text>
        </View>

        {/* Permission information */}
        <View style={styles.permissionCard}>
          <Text style={styles.permissionHeading}>Được phép</Text>
          <View style={styles.permissionChips}>
            {[
              "Lọc nâng cao",
              "Xem chi tiết / JSON Diff",
              "Xuất Excel / PDF / CSV",
              "Cấu hình cảnh báo bất thường",
            ].map((item) => (
              <View key={item} style={styles.permissionChip}>
                <Text style={styles.permissionChipText}>{item}</Text>
              </View>
            ))}
          </View>

          <View style={styles.permissionDivider} />

          <Text style={styles.permissionDeniedHeading}>
            Không được phép
          </Text>
          <View style={styles.permissionChips}>
            {["Sửa nhật ký", "Xoá nhật ký"].map((item) => (
              <View key={item} style={styles.deniedChip}>
                <Text style={styles.deniedChipText}>{item}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Filters */}
        <View style={styles.card}>
          <SectionTitle> Bộ lọc nhật ký</SectionTitle>

          {renderFilterLabel(
            "Khung thời gian",
            [
              { label: "Hôm nay", value: "hom-nay" },
              { label: "7 ngày qua", value: "7-ngay" },
              { label: "30 ngày qua", value: "30-ngay" },
              { label: "Tuỳ chỉnh", value: "tuy-chinh" },
            ],
            khungThoiGian,
            setKhungThoiGian,
          )}

          {renderFilterLabel(
            "Nhân viên thực hiện",
            [
              { label: "Tất cả", value: "tat-ca" },
              ...CAC_NHAN_VIEN.map((name) => ({
                label: name,
                value: name,
              })),
            ],
            nhanVienDangChon,
            setNhanVienDangChon,
          )}

          {renderFilterLabel(
            "Đối tượng",
            [
              { label: "Tất cả", value: "tat-ca" },
              { label: "Đơn hàng", value: "hoa-don" },
              { label: "Thanh toán", value: "thanh-toan" },
              { label: "Kho hàng", value: "kho" },
              { label: "Hệ thống", value: "he-thong" },
            ],
            doiTuongDangChon,
            (value) =>
              setDoiTuongDangChon(value as "tat-ca" | DoiTuongLog),
          )}

          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Tìm kiếm</Text>
            <View style={styles.searchBox}>
              <Search size={18} color="#918980" />
              <TextInput
                value={tuKhoa}
                onChangeText={setTuKhoa}
                placeholder="Tìm theo mã log hoặc mô tả..."
                placeholderTextColor="#a49d95"
                style={styles.searchInput}
                autoCapitalize="none"
              />
              {tuKhoa.length > 0 && (
                <Pressable onPress={() => setTuKhoa("")}>
                  <X size={17} color="#918980" />
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>Loại hành động</Text>
            <View style={styles.wrapChips}>
              {CAC_LOAI_HANH_DONG.map((loai) => (
                <FilterChip
                  key={loai}
                  label={NHAN_HANH_DONG[loai]}
                  active={loaiDangChon.has(loai)}
                  onPress={() => toggleLoaiHanhDong(loai)}
                />
              ))}
            </View>
          </View>

          <Pressable onPress={datLaiBoLoc} style={styles.resetButton}>
            <Text style={styles.resetButtonText}>Đặt lại bộ lọc</Text>
          </Pressable>
        </View>

        {/* Log list */}
        <View style={styles.listHeader}>
          <View>
            <Text style={styles.listTitle}>Danh sách hoạt động</Text>
            <Text style={styles.listCount}>
              Tìm thấy {nhatKyDaLoc.length} bản ghi
            </Text>
          </View>
        </View>

        {chiXemNhomBatThuong && (
          <Pressable
            onPress={() => setChiXemNhomBatThuong(null)}
            style={styles.activeAnomalyFilter}
          >
            <Text style={styles.activeAnomalyFilterText}>
              Đang lọc cảnh báo bất thường · Bỏ lọc ×
            </Text>
          </Pressable>
        )}

        {nhatKyDaLoc.length > 0 ? (
          <View style={[styles.logList, isDesktop && styles.logListDesktop]}>
            {nhatKyDaLoc.map(renderLogCard)}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Search size={28} color="#a49d95" />
            <Text style={styles.emptyTitle}>Không tìm thấy bản ghi</Text>
            <Text style={styles.emptyDescription}>
              Không có bản ghi nào khớp với bộ lọc hiện tại.
            </Text>
            <Pressable onPress={datLaiBoLoc} style={styles.emptyButton}>
              <Text style={styles.emptyButtonText}>Xoá bộ lọc</Text>
            </Pressable>
          </View>
        )}

        {/* Export */}
        <View style={styles.card}>
          <SectionTitle>Xuất báo cáo</SectionTitle>
          <Text style={styles.mutedText}>
            Xuất {nhatKyDaLoc.length} bản ghi đang hiển thị.
          </Text>

          <View style={styles.exportButtons}>
            {(["Excel", "PDF", "CSV mã hoá"] as const).map((format) => (
              <Pressable
                key={format}
                disabled={dangXuLyXuat}
                onPress={() => xuatBaoCao(format)}
                style={[
                  styles.exportButton,
                  dangXuLyXuat && styles.disabledButton,
                ]}
              >
                <Download size={15} color="#51483f" />
                <Text style={styles.exportButtonText}>{format}</Text>
              </Pressable>
            ))}
          </View>

          {dangXuat && (
            <View style={styles.exportStatus}>
              {dangXuLyXuat && (
                <ActivityIndicator size="small" color="#c65b20" />
              )}
              <Text style={styles.exportStatusText}>{dangXuat}</Text>
            </View>
          )}
        </View>

        {/* Anomaly detection */}
        <View style={styles.card}>
          <View style={styles.sectionHeadingRow}>
            <AlertTriangle size={19} color="#c65b20" />
            <Text style={styles.sectionTitle}>Cảnh báo bất thường</Text>
          </View>
          <Text style={styles.mutedText}>
            Tự động phát hiện chuỗi hành động đáng ngờ.
          </Text>

          <View style={styles.alertCard}>
            <AlertTriangle size={18} color="#b8322b" />
            <View style={styles.alertContent}>
              <Text style={styles.alertTitle}>
                Hùng (Quản lý) — 5 lần duyệt hoàn tiền
              </Text>
              <Text style={styles.alertDescription}>
                Phát hiện 5 lần duyệt hoàn tiền trong 10 phút (20:05 – 20:09).
                Đây là dữ liệu minh hoạ cho tính năng phát hiện bất thường.
              </Text>
              <Pressable
                onPress={() =>
                  setChiXemNhomBatThuong("hoan-tien-lien-tuc")
                }
                style={styles.alertButton}
              >
                <Text style={styles.alertButtonText}>
                  Xem 5 bản ghi liên quan
                </Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.rulesHeading}>Quy tắc cảnh báo</Text>

          {quyTac.map((rule) => (
            <View key={rule.id} style={styles.ruleRow}>
              <View style={styles.ruleInfo}>
                <Text style={styles.ruleName}>{rule.ten}</Text>
                <Text style={styles.ruleDescription}>{rule.moTa}</Text>
                <RiskBadge level={rule.mucDo} />
              </View>
              <Switch
                value={rule.batTat}
                onValueChange={() => toggleQuyTac(rule.id)}
                trackColor={{ false: "#d9d3cb", true: "#e87935" }}
                thumbColor="#ffffff"
              />
            </View>
          ))}

          <Pressable onPress={themQuyTacMoi} style={styles.addRuleButton}>
            <Text style={styles.addRuleText}>+ Thêm quy tắc cảnh báo mới</Text>
          </Pressable>
        </View>

        {/* Immutable notice */}
        <View style={styles.lockedCard}>
          <View style={styles.lockedIcon}>
            <Lock size={19} color="#f18a4c" />
          </View>
          <View style={styles.lockedContent}>
            <Text style={styles.lockedTitle}>
              Nhật ký không thể chỉnh sửa
            </Text>
            <Text style={styles.lockedDescription}>
              Để đảm bảo tính toàn vẹn dữ liệu, không ai — kể cả Quản trị
              viên — có quyền sửa hoặc xoá bản ghi nhật ký đã được ghi nhận.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Log detail modal */}
      <Modal
        visible={!!logDangXem}
        animationType="slide"
        transparent
        onRequestClose={() => setLogDangXem(null)}
      >
          <View
              style={[
                styles.modalBackdrop,
                isDesktop && {
                  justifyContent: "center",
                  paddingHorizontal: 24,
                },
              ]}
            >
          <Pressable
            style={styles.modalDismiss}
            onPress={() => setLogDangXem(null)}
          />

          <View
           style={[
             styles.detailPanel,
             isDesktop && styles.detailPanelDesktop,
           ]}
         >
            <View style={styles.detailHeader}>
              <View>
                <Text style={styles.detailEyebrow}>AUDIT LOG DETAIL</Text>
                <Text style={styles.detailId}>
                  {logDangXem?.id}
                </Text>
              </View>
              <Pressable
                onPress={() => setLogDangXem(null)}
                style={styles.closeButton}
              >
                <X size={20} color="#51483f" />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.detailContent}
            >
              {logDangXem && (
                <>
                  <Text style={styles.detailDescription}>
                    {logDangXem.moTa}
                  </Text>

                  <Text style={styles.detailMeta}>
                    {logDangXem.thoiGian}
                  </Text>
                  <Text style={styles.detailMeta}>
                    {logDangXem.nhanVien} ({logDangXem.vaiTro})
                  </Text>
                  <Text style={styles.detailMeta}>
                    {NHAN_DOI_TUONG[logDangXem.doiTuong]}
                  </Text>

                  <View style={styles.detailRisk}>
                    <RiskBadge level={logDangXem.mucDoRuiRo} />
                  </View>

                  {logDangXem.duLieuTruoc &&
                    logDangXem.duLieuSau && (
                      <View style={styles.detailSection}>
                        <SectionTitle>
                          Chi tiết thay đổi (JSON Diff)
                        </SectionTitle>

                        <View style={styles.diffHeader}>
                          <Text style={[styles.diffHeaderText, styles.diffKey]}>
                            Trường
                          </Text>
                          <Text style={styles.diffHeaderText}>Trước</Text>
                          <Text style={styles.diffHeaderText}>Sau</Text>
                        </View>

                        {Object.entries(logDangXem.duLieuTruoc).map(
                          ([key, oldValue]) => {
                            const newValue =
                              logDangXem.duLieuSau?.[key];
                            const changed =
                              newValue !== undefined &&
                              newValue !== oldValue;

                            return (
                              <View key={key} style={styles.diffRow}>
                                <Text style={[styles.diffCell, styles.diffKey]}>
                                  {key}
                                </Text>
                                <Text
                                  style={[
                                    styles.diffCell,
                                    changed
                                      ? styles.diffOld
                                      : styles.diffSame,
                                  ]}
                                >
                                  {String(oldValue)}
                                </Text>
                                <Text
                                  style={[
                                    styles.diffCell,
                                    changed
                                      ? styles.diffNew
                                      : styles.diffSame,
                                  ]}
                                >
                                  {newValue === undefined
                                    ? "—"
                                    : String(newValue)}
                                </Text>
                              </View>
                            );
                          },
                        )}
                      </View>
                    )}

                  {logDangXem.chuoiSuKien && (
                    <View style={styles.detailSection}>
                      <SectionTitle>Chuỗi sự kiện liên quan</SectionTitle>

                      {logDangXem.chuoiSuKien.map((event, index) => (
                        <View
                          key={`${event.thoiGian}-${index}`}
                          style={styles.timelineItem}
                        >
                          <View style={styles.timelineRail}>
                            <View style={styles.timelineDot} />
                            {index <
                              logDangXem.chuoiSuKien!.length - 1 && (
                              <View style={styles.timelineLine} />
                            )}
                          </View>

                          <View style={styles.timelineContent}>
                            <Text style={styles.timelineTime}>
                              {event.thoiGian}
                            </Text>
                            <Text style={styles.timelineAction}>
                              {event.hanhDong}
                            </Text>
                            <Text style={styles.timelinePerson}>
                              {event.nguoiThucHien}
                            </Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}

                  <View style={styles.immutableNotice}>
                    <Lock size={17} color="#8a8178" />
                    <Text style={styles.immutableText}>
                      Bản ghi bất biến (Immutable). Đây là bản sao chỉ đọc.
                      Hệ thống không cung cấp chức năng sửa hoặc xoá nhật ký
                      này, kể cả với tài khoản Admin.
                    </Text>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
    </ManagerLayout>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f7f5f2",
  },
  content: {
    width: "100%",
    maxWidth: 1500,
    alignSelf: "center",
    paddingTop: 26,
    paddingBottom: 48,
    gap: 16,
  },
  heading: {
    marginBottom: 4,
  },
  eyebrow: {
    color: "#c65b20",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  pageTitle: {
    color: "#1a1714",
    fontSize: 25,
    fontWeight: "800",
    marginTop: 7,
  },
  pageDescription: {
    color: "#817970",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 5,
  },
  intro: {
    gap: 5,
  },
  introTitle: {
    color: "#51483f",
    fontSize: 13,
    fontWeight: "700",
  },
  introDescription: {
    color: "#817970",
    fontSize: 12,
    lineHeight: 19,
  },
  card: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e7e2dc",
    borderRadius: 14,
    padding: 15,
    gap: 13,
  },
  permissionCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e7e2dc",
    borderRadius: 14,
    padding: 15,
    gap: 10,
  },
  permissionHeading: {
    color: "#27804c",
    fontSize: 12,
    fontWeight: "800",
  },
  permissionDeniedHeading: {
    color: "#b8322b",
    fontSize: 12,
    fontWeight: "800",
  },
  permissionChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  permissionChip: {
    backgroundColor: "#f2f0ed",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },
  permissionChipText: {
    color: "#51483f",
    fontSize: 10,
    fontWeight: "600",
  },
  deniedChip: {
    backgroundColor: "#fbe9e7",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },
  deniedChipText: {
    color: "#b8322b",
    fontSize: 10,
    fontWeight: "600",
  },
  permissionDivider: {
    height: 1,
    backgroundColor: "#eeeae5",
    marginVertical: 2,
  },
  sectionTitle: {
    color: "#28231f",
    fontSize: 14,
    fontWeight: "800",
  },
  filterGroup: {
    gap: 8,
  },
  filterLabel: {
    color: "#817970",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  horizontalChips: {
    gap: 7,
    paddingRight: 8,
  },
  wrapChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
  },
  chip: {
    borderWidth: 1,
    borderColor: "#e7e2dc",
    backgroundColor: "#ffffff",
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  chipActive: {
    backgroundColor: "#29231f",
    borderColor: "#29231f",
  },
  chipText: {
    color: "#51483f",
    fontSize: 11,
    fontWeight: "600",
  },
  chipTextActive: {
    color: "#ffffff",
  },
  searchBox: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderColor: "#e7e2dc",
    backgroundColor: "#ffffff",
    borderRadius: 9,
    paddingHorizontal: 11,
  },
  searchInput: {
    flex: 1,
    color: "#28231f",
    fontSize: 12,
    paddingVertical: 9,
  },
  resetButton: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#e7e2dc",
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  resetButtonText: {
    color: "#817970",
    fontSize: 11,
    fontWeight: "700",
  },
  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  listTitle: {
    color: "#28231f",
    fontSize: 17,
    fontWeight: "800",
  },
  listCount: {
    color: "#817970",
    fontSize: 11,
    marginTop: 4,
  },
  activeAnomalyFilter: {
    alignSelf: "flex-start",
    backgroundColor: "#fbe9e7",
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  activeAnomalyFilterText: {
    color: "#b8322b",
    fontSize: 11,
    fontWeight: "700",
  },
  logList: {
    gap: 9,
  },
  logListDesktop: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "stretch",
  },
  logCard: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e7e2dc",
    borderRadius: 12,
    padding: 13,
    gap: 10,
  },
  pressed: {
    opacity: 0.75,
  },
  logCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  logTime: {
    color: "#817970",
    fontSize: 10,
    flexShrink: 1,
  },
  logPersonRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#f2e9df",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "#9c4d22",
    fontSize: 11,
    fontWeight: "800",
  },
  logPersonInfo: {
    flex: 1,
    gap: 2,
  },
  logPersonName: {
    color: "#28231f",
    fontSize: 12,
    fontWeight: "800",
  },
  logPersonRole: {
    color: "#918980",
    fontSize: 10,
  },
  actionBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#f2f0ed",
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  actionBadgeText: {
    color: "#51483f",
    fontSize: 10,
    fontWeight: "700",
  },
  logDescription: {
    color: "#51483f",
    fontSize: 12,
    lineHeight: 18,
  },
  logId: {
    color: "#a49d95",
    fontSize: 10,
  },
  riskBadge: {
    alignSelf: "flex-start",
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  riskNormal: {
    backgroundColor: "#f0efed",
  },
  riskWarning: {
    backgroundColor: "#fff2d9",
  },
  riskDanger: {
    backgroundColor: "#fbe9e7",
  },
  riskBadgeText: {
    color: "#51483f",
    fontSize: 9,
    fontWeight: "800",
  },
  emptyState: {
    alignItems: "center",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e7e2dc",
    borderRadius: 12,
    padding: 28,
    gap: 9,
  },
  emptyTitle: {
    color: "#28231f",
    fontSize: 14,
    fontWeight: "800",
  },
  emptyDescription: {
    color: "#817970",
    fontSize: 11,
    textAlign: "center",
    lineHeight: 17,
  },
  emptyButton: {
    backgroundColor: "#29231f",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginTop: 4,
  },
  emptyButtonText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
  },
  exportButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  exportButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#e7e2dc",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  exportButtonText: {
    color: "#51483f",
    fontSize: 10,
    fontWeight: "700",
  },
  disabledButton: {
    opacity: 0.5,
  },
  mutedText: {
    color: "#817970",
    fontSize: 11,
    lineHeight: 17,
  },
  exportStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  exportStatusText: {
    color: "#c65b20",
    fontSize: 11,
    fontWeight: "600",
    flex: 1,
  },
  sectionHeadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  alertCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#fbe9e7",
    borderRadius: 10,
    padding: 12,
  },
  alertContent: {
    flex: 1,
    gap: 7,
  },
  alertTitle: {
    color: "#a52d27",
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 18,
  },
  alertDescription: {
    color: "#8e3934",
    fontSize: 11,
    lineHeight: 17,
  },
  alertButton: {
    alignSelf: "flex-start",
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e9b8b3",
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  alertButtonText: {
    color: "#a52d27",
    fontSize: 10,
    fontWeight: "800",
  },
  rulesHeading: {
    color: "#51483f",
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
  },
  ruleRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: "#eeeae5",
    paddingTop: 12,
  },
  ruleInfo: {
    flex: 1,
    gap: 6,
  },
  ruleName: {
    color: "#28231f",
    fontSize: 12,
    fontWeight: "800",
  },
  ruleDescription: {
    color: "#817970",
    fontSize: 10,
    lineHeight: 16,
  },
  addRuleButton: {
    alignItems: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#d8d0c7",
    borderRadius: 8,
    padding: 11,
  },
  addRuleText: {
    color: "#817970",
    fontSize: 11,
    fontWeight: "700",
  },
  lockedCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: "#29231f",
    borderRadius: 13,
    padding: 15,
  },
  lockedIcon: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: "#493326",
    alignItems: "center",
    justifyContent: "center",
  },
  lockedContent: {
    flex: 1,
    gap: 6,
  },
  lockedTitle: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  lockedDescription: {
    color: "#c8c0b8",
    fontSize: 11,
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(20,17,14,0.48)",
    justifyContent: "flex-end",
  },
  modalDismiss: {
    flex: 1,
  },
  detailPanel: {
    maxHeight: "88%",
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 25,
  },
  detailPanelDesktop: {
    width: "100%",
    maxWidth: 680,
    maxHeight: "85%",
    alignSelf: "center",
    borderRadius: 18,
    paddingHorizontal: 24,
    paddingTop: 22,
    paddingBottom: 24,
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#eeeae5",
  },
  detailEyebrow: {
    color: "#c65b20",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  detailId: {
    color: "#817970",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 4,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: "#f2f0ed",
    alignItems: "center",
    justifyContent: "center",
  },
  detailContent: {
    paddingTop: 15,
    paddingBottom: 20,
    gap: 8,
  },
  detailDescription: {
    color: "#28231f",
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 22,
    marginBottom: 5,
  },
  detailMeta: {
    color: "#817970",
    fontSize: 11,
    lineHeight: 17,
  },
  detailRisk: {
    marginTop: 5,
    alignSelf: "flex-start",
  },
  detailSection: {
    marginTop: 18,
    gap: 12,
  },
  diffHeader: {
    flexDirection: "row",
    backgroundColor: "#f2f0ed",
    borderRadius: 7,
    padding: 8,
  },
  diffHeaderText: {
    flex: 1,
    color: "#817970",
    fontSize: 10,
    fontWeight: "800",
  },
  diffKey: {
    flex: 0.8,
    fontWeight: "800",
  },
  diffRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#eeeae5",
    paddingVertical: 10,
    gap: 5,
  },
  diffCell: {
    flex: 1,
    color: "#51483f",
    fontSize: 10,
    lineHeight: 16,
  },
  diffOld: {
    color: "#b8322b",
  },
  diffNew: {
    color: "#27804c",
  },
  diffSame: {
    color: "#817970",
  },
  timelineItem: {
    flexDirection: "row",
    gap: 11,
    minHeight: 65,
  },
  timelineRail: {
    width: 12,
    alignItems: "center",
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#d96b2b",
    zIndex: 1,
    marginTop: 3,
  },
  timelineLine: {
    position: "absolute",
    top: 13,
    bottom: -3,
    width: 1,
    backgroundColor: "#e7e2dc",
  },
  timelineContent: {
    flex: 1,
    gap: 3,
    paddingBottom: 12,
  },
  timelineTime: {
    color: "#817970",
    fontSize: 10,
    fontWeight: "700",
  },
  timelineAction: {
    color: "#28231f",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 18,
  },
  timelinePerson: {
    color: "#817970",
    fontSize: 10,
  },
  immutableNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    backgroundColor: "#f2f0ed",
    borderRadius: 9,
    padding: 12,
    marginTop: 16,
  },
  immutableText: {
    flex: 1,
    color: "#70675e",
    fontSize: 10,
    lineHeight: 17,
  },
});
