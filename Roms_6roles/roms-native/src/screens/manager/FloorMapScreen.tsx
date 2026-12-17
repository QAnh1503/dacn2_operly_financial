
// import { useEffect, useMemo, useState } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   Modal,
//   Pressable,
//   ScrollView,
//   StyleSheet,
//   Text,
//   TextInput,
//   View,
// } from "react-native";
// import {
//   CalendarDays,
//   Clock3,
//   Utensils,
//   Users,
//   Plus,
//   RotateCw,
//   X,
//   Trash2,
//   CheckCircle2,
//   AlertCircle,
//   QrCode,
//   Sparkles,
// } from "lucide-react-native";
// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// import { tableService } from "@/services/modules/tableService";
// import type { Table, TableStatus } from "@/types/table.types";
// import ManagerKPI from "@/screens/manager/ManagerKPI";
// import { useManagerLocale } from "@/contexts/ManagerLocaleContext";

// const STATUS_CONFIG: Record<
//   TableStatus,
//   {
//     vi: string;
//     en: string;
//     color: string;
//     bg: string;
//     border: string;
//   }
// > = {
//   AVAILABLE: {
//     vi: "Bàn trống",
//     en: "Available",
//     color: "#15803D",
//     bg: "#F0FDF4",
//     border: "#86EFAC",
//   },
//   OCCUPIED: {
//     vi: "Đang phục vụ",
//     en: "Occupied",
//     color: "#B91C1C",
//     bg: "#FEF2F2",
//     border: "#FCA5A5",
//   },
//   RESERVED: {
//     vi: "Đã đặt trước",
//     en: "Reserved",
//     color: "#B45309",
//     bg: "#FFFBEB",
//     border: "#FCD34D",
//   },
//   CLEANING: {
//     vi: "Đang dọn dẹp",
//     en: "Cleaning",
//     color: "#4B5563",
//     bg: "#F3F4F6",
//     border: "#D1D5DB",
//   },
// };

// const STATUS_OPTIONS: TableStatus[] = [
//   "AVAILABLE",
//   "OCCUPIED",
//   "RESERVED",
//   "CLEANING",
// ];

// const FLOOR_OPTIONS = [1, 2, 3];

// const CAPACITY_OPTIONS = [2, 4, 6, 8, 10, 12];

// type ToastState = {
//   message: string;
//   type: "success" | "error";
// };

// export default function FloorMapScreen() {
//   const { isEn, t } = useManagerLocale();
//   const queryClient = useQueryClient();

//   const [selectedTable, setSelectedTable] = useState<Table | null>(null);
//   const [selectedFloor, setSelectedFloor] = useState<number | "ALL">("ALL");
//   const [statusFilter, setStatusFilter] = useState<TableStatus | "ALL">("ALL");

//   const [isAddModalOpen, setIsAddModalOpen] = useState(false);
//   const [newTableData, setNewTableData] = useState({
//     tableNumber: "",
//     floor: 1,
//     capacity: 4,
//   });

//   const [modalError, setModalError] = useState<string | null>(null);
//   const [toast, setToast] = useState<ToastState | null>(null);

//   const getStatusLabel = (status: TableStatus) => {
//     const config = STATUS_CONFIG[status];
//     return isEn ? config?.en : config?.vi;
//   };

//   const showToast = (message: string, type: "success" | "error" = "success") => {
//     setToast({ message, type });
//   };

//   useEffect(() => {
//     if (!toast) return;

//     const timer = setTimeout(() => {
//       setToast(null);
//     }, 3500);

//     return () => clearTimeout(timer);
//   }, [toast]);

//   // Fetch tables from Backend
//   const {
//     data: tables = [],
//     isLoading,
//     isError,
//     refetch,
//     isFetching,
//   } = useQuery({
//     queryKey: ["tables"],
//     queryFn: tableService.getAll,
//   });

//   // Keep selected table synchronized with latest query data
//   const currentSelectedTable = useMemo(() => {
//     if (!selectedTable) return null;

//     return (
//       tables.find((table) => table.id === selectedTable.id) ?? selectedTable
//     );
//   }, [tables, selectedTable]);

//   // Update table status
//   const updateStatusMutation = useMutation({
//     mutationFn: ({
//       id,
//       status,
//     }: {
//       id: string;
//       status: TableStatus;
//     }) => tableService.updateStatus(id, status),

//     onSuccess: (updatedTable) => {
//       queryClient.invalidateQueries({ queryKey: ["tables"] });

//       setSelectedTable((previous) =>
//         previous
//           ? { ...previous, status: updatedTable.status }
//           : null
//       );

//       showToast(
//         t(
//           `Đã chuyển trạng thái sang "${getStatusLabel(updatedTable.status)}"`,
//           `Updated table status to "${getStatusLabel(updatedTable.status)}"`
//         )
//       );
//     },

//     onError: () => {
//       showToast(
//         t(
//           "Không thể cập nhật trạng thái bàn.",
//           "Failed to update table status."
//         ),
//         "error"
//       );
//     },
//   });

//   // Create table
//   const createTableMutation = useMutation({
//     mutationFn: (payload: {
//       tableNumber: string;
//       floor: number;
//       capacity: number;
//     }) => tableService.create(payload),

//     onSuccess: (newTable) => {
//       queryClient.invalidateQueries({ queryKey: ["tables"] });

//       setIsAddModalOpen(false);
//       setNewTableData({
//         tableNumber: "",
//         floor: 1,
//         capacity: 4,
//       });
//       setModalError(null);
//       setSelectedTable(newTable);

//       showToast(
//         t(
//           `Đã tạo bàn "${newTable.name || newTable.tableNumber}" thành công!`,
//           `Table "${newTable.name || newTable.tableNumber}" created successfully!`
//         )
//       );
//     },

//     onError: (error: any) => {
//       const message =
//         error?.response?.data?.message ||
//         t("Không thể tạo bàn mới.", "Could not create new table.");

//       setModalError(
//         Array.isArray(message) ? message.join(", ") : String(message)
//       );
//     },
//   });

//   // Delete table
//   const deleteTableMutation = useMutation({
//     mutationFn: (id: string) => tableService.delete(id),

//     onSuccess: () => {
//       queryClient.invalidateQueries({ queryKey: ["tables"] });
//       setSelectedTable(null);

//       showToast(
//         t("Đã xóa bàn thành công!", "Table deleted successfully!")
//       );
//     },

//     onError: () => {
//       showToast(
//         t("Không thể xóa bàn này.", "Failed to delete table."),
//         "error"
//       );
//     },
//   });

//   // KPI calculations
//   const totalCapacity = useMemo(
//     () => tables.reduce((sum, table) => sum + (table.capacity || 0), 0),
//     [tables]
//   );

//   const occupiedCount = useMemo(
//     () => tables.filter((table) => table.status === "OCCUPIED").length,
//     [tables]
//   );

//   const availableCount = useMemo(
//     () => tables.filter((table) => table.status === "AVAILABLE").length,
//     [tables]
//   );

//   const reservedCount = useMemo(
//     () => tables.filter((table) => table.status === "RESERVED").length,
//     [tables]
//   );

//   const cleaningCount = useMemo(
//     () => tables.filter((table) => table.status === "CLEANING").length,
//     [tables]
//   );

//   const utilizationRate = useMemo(() => {
//     if (tables.length === 0) return 0;
//     return Math.round((occupiedCount / tables.length) * 100);
//   }, [tables.length, occupiedCount]);

//   // Floors
//   const floors = useMemo(() => {
//     const floorList = [...new Set(tables.map((table) => table.floor || 1))];
//     return floorList.sort((a, b) => a - b);
//   }, [tables]);

//   // Filter tables
//   const filteredTables = useMemo(() => {
//     return tables.filter((table) => {
//       const matchFloor =
//         selectedFloor === "ALL" ||
//         (table.floor || 1) === selectedFloor;

//       const matchStatus =
//         statusFilter === "ALL" || table.status === statusFilter;

//       return matchFloor && matchStatus;
//     });
//   }, [tables, selectedFloor, statusFilter]);

//   // Submit create table
//   const handleCreateSubmit = () => {
//     if (!newTableData.tableNumber.trim()) {
//       setModalError(
//         t(
//           "Vui lòng nhập tên/số hiệu bàn.",
//           "Please enter a table name/number."
//         )
//       );
//       return;
//     }

//     setModalError(null);

//     createTableMutation.mutate({
//       tableNumber: newTableData.tableNumber.trim(),
//       floor: Number(newTableData.floor),
//       capacity: Number(newTableData.capacity),
//     });
//   };

//   // Confirm delete
//   const handleDeleteTable = () => {
//     if (!currentSelectedTable) return;

//     const tableName =
//       currentSelectedTable.name || currentSelectedTable.tableNumber;

//     Alert.alert(
//       t("Xác nhận xóa bàn", "Confirm table deletion"),
//       t(
//         `Bạn có chắc chắn muốn xóa bàn "${tableName}" khỏi sơ đồ không?`,
//         `Are you sure you want to delete table "${tableName}" from the floor plan?`
//       ),
//       [
//         {
//           text: t("Hủy", "Cancel"),
//           style: "cancel",
//         },
//         {
//           text: t("Xóa bàn", "Delete table"),
//           style: "destructive",
//           onPress: () => {
//             deleteTableMutation.mutate(currentSelectedTable.id);
//           },
//         },
//       ]
//     );
//   };

//   const handleUpdateStatus = (status: TableStatus) => {
//     if (!currentSelectedTable) return;

//     if (currentSelectedTable.status === status) return;

//     updateStatusMutation.mutate({
//       id: currentSelectedTable.id,
//       status,
//     });
//   };

//   const renderStatusFilter = (
//     status: TableStatus | "ALL",
//     label: string
//   ) => {
//     const active = statusFilter === status;

//     return (
//       <Pressable
//         key={status}
//         onPress={() => setStatusFilter(status)}
//         style={[
//           styles.filterChip,
//           active && styles.filterChipActive,
//         ]}
//       >
//         <Text
//           style={[
//             styles.filterChipText,
//             active && styles.filterChipTextActive,
//           ]}
//         >
//           {label}
//         </Text>
//       </Pressable>
//     );
//   };

//   return (
//     <View style={styles.screen}>
//       <ScrollView
//         showsVerticalScrollIndicator={false}
//         contentContainerStyle={styles.scrollContent}
//       >
//         {/* PAGE HEADING */}
//         <View style={styles.pageHeading}>
//           <View style={styles.headingText}>
//             <Text style={styles.pageTitle}>
//               {t(
//                 "Sơ đồ bàn & Khu vực phục vụ",
//                 "Floor Map & Dining Areas"
//               )}
//             </Text>

//             <Text style={styles.pageDescription}>
//               {t(
//                 "Theo dõi trạng thái bàn và điều phối khu vực phục vụ.",
//                 "Monitor table status and manage dining areas."
//               )}
//             </Text>
//           </View>

//           <View style={styles.headingActions}>
//             <Pressable
//               style={styles.secondaryButton}
//               onPress={() => refetch()}
//               disabled={isFetching}
//             >
//               {isFetching ? (
//                 <ActivityIndicator size="small" color="#334155" />
//               ) : (
//                 <RotateCw size={15} color="#334155" />
//               )}

//               <Text style={styles.secondaryButtonText}>
//                 {t("Tải lại", "Reload")}
//               </Text>
//             </Pressable>

//             <Pressable
//               style={styles.primaryButton}
//               onPress={() => {
//                 setModalError(null);
//                 setIsAddModalOpen(true);
//               }}
//             >
//               <Plus size={17} color="#FFFFFF" />

//               <Text style={styles.primaryButtonText}>
//                 {t("Thêm bàn", "Add Table")}
//               </Text>
//             </Pressable>
//           </View>
//         </View>

//         {/* KPI */}
//         <View style={styles.kpiGrid}>
//           <View style={styles.kpiItem}>
//             <ManagerKPI
//               icon={Users}
//               label={t("TỔNG SỨC CHỨA", "TOTAL CAPACITY")}
//               value={`${totalCapacity} ${t("chỗ", "seats")}`}
//               detail={`${tables.length} ${t(
//                 "bàn ăn đã thiết lập",
//                 "tables configured"
//               )}`}
//             />
//           </View>

//           <View style={styles.kpiItem}>
//             <ManagerKPI
//               icon={Utensils}
//               label={t("ĐANG PHỤC VỤ", "OCCUPIED")}
//               value={`${occupiedCount} / ${tables.length}`}
//               detail={`${utilizationRate}% ${t(
//                 "công suất sảnh",
//                 "hall occupancy"
//               )}`}
//               variant="danger"
//             />
//           </View>

//           <View style={styles.kpiItem}>
//             <ManagerKPI
//               icon={Clock3}
//               label={t("BÀN TRỐNG SẴN SÀNG", "AVAILABLE TABLES")}
//               value={`${availableCount} ${t("bàn", "tables")}`}
//               detail={t(
//                 "Sẵn sàng đón khách mới",
//                 "Ready for seating guests"
//               )}
//             />
//           </View>

//           <View style={styles.summaryCard}>
//             <Text style={styles.summaryLabel}>
//               {t("ĐẶT TRƯỚC & DỌN DẸP", "RESERVED & CLEANING")}
//             </Text>

//             <Text style={styles.summaryValue}>
//               {reservedCount + cleaningCount}
//             </Text>

//             <Text style={styles.summaryDetail}>
//               {reservedCount} {t("đặt trước", "reserved")} ·{" "}
//               {cleaningCount} {t("đang dọn", "cleaning")}
//             </Text>
//           </View>
//         </View>

//         {/* MAIN CONTENT */}
//         <View style={styles.mainLayout}>
//           {/* LEFT: TABLE MAP */}
//           <View style={styles.mapPanel}>
//             <Text style={styles.sectionTitle}>
//               {t("Sơ đồ bàn ăn", "Dining Floor Map")}
//             </Text>

//             {/* FLOOR FILTER */}
//             <Text style={styles.filterTitle}>
//               {t("Khu vực / Tầng", "Area / Floor")}
//             </Text>

//             <ScrollView
//               horizontal
//               showsHorizontalScrollIndicator={false}
//               contentContainerStyle={styles.horizontalChips}
//             >
//               <Pressable
//                 onPress={() => setSelectedFloor("ALL")}
//                 style={[
//                   styles.filterChip,
//                   selectedFloor === "ALL" && styles.filterChipActive,
//                 ]}
//               >
//                 <Text
//                   style={[
//                     styles.filterChipText,
//                     selectedFloor === "ALL" &&
//                       styles.filterChipTextActive,
//                   ]}
//                 >
//                   {t("Tất cả tầng", "All Floors")}
//                 </Text>
//               </Pressable>

//               {floors.map((floor) => (
//                 <Pressable
//                   key={floor}
//                   onPress={() => setSelectedFloor(floor)}
//                   style={[
//                     styles.filterChip,
//                     selectedFloor === floor && styles.filterChipActive,
//                   ]}
//                 >
//                   <Text
//                     style={[
//                       styles.filterChipText,
//                       selectedFloor === floor &&
//                         styles.filterChipTextActive,
//                     ]}
//                   >
//                     {t("Tầng", "Floor")} {floor}
//                   </Text>
//                 </Pressable>
//               ))}
//             </ScrollView>

//             {/* STATUS FILTER */}
//             <Text style={styles.filterTitle}>
//               {t("Lọc theo trạng thái", "Filter by status")}
//             </Text>

//             <View style={styles.filterWrap}>
//               {renderStatusFilter(
//                 "ALL",
//                 t("Tất cả", "All")
//               )}

//               {STATUS_OPTIONS.map((status) =>
//                 renderStatusFilter(status, getStatusLabel(status) || status)
//               )}
//             </View>

//             {/* LEGEND */}
//             <View style={styles.legendContainer}>
//               {STATUS_OPTIONS.map((status) => {
//                 const config = STATUS_CONFIG[status];

//                 return (
//                   <View key={status} style={styles.legendItem}>
//                     <View
//                       style={[
//                         styles.legendDot,
//                         { backgroundColor: config.color },
//                       ]}
//                     />

//                     <Text style={styles.legendText}>
//                       {getStatusLabel(status)}
//                     </Text>
//                   </View>
//                 );
//               })}
//             </View>

//             {/* TABLE GRID */}
//             <View style={styles.tablesGrid}>
//               {isLoading ? (
//                 <View style={styles.centerState}>
//                   <ActivityIndicator size="large" color="#B42318" />

//                   <Text style={styles.stateText}>
//                     {t(
//                       "Đang tải danh sách bàn từ Backend...",
//                       "Loading tables from backend..."
//                     )}
//                   </Text>
//                 </View>
//               ) : isError ? (
//                 <View style={styles.centerState}>
//                   <AlertCircle size={30} color="#DC2626" />

//                   <Text style={styles.errorText}>
//                     {t(
//                       "Không thể kết nối đến máy chủ bàn ăn.",
//                       "Could not connect to table service."
//                     )}
//                   </Text>

//                   <Pressable
//                     style={styles.retryButton}
//                     onPress={() => refetch()}
//                   >
//                     <RotateCw size={15} color="#FFFFFF" />

//                     <Text style={styles.retryButtonText}>
//                       {t("Thử lại", "Retry")}
//                     </Text>
//                   </Pressable>
//                 </View>
//               ) : filteredTables.length === 0 ? (
//                 <View style={styles.centerState}>
//                   <Utensils size={30} color="#A8A29E" />

//                   <Text style={styles.stateText}>
//                     {t(
//                       "Không tìm thấy bàn phù hợp với bộ lọc.",
//                       "No tables match the current filters."
//                     )}
//                   </Text>
//                 </View>
//               ) : (
//                 filteredTables.map((table) => {
//                   const config =
//                     STATUS_CONFIG[table.status] ||
//                     STATUS_CONFIG.AVAILABLE;

//                   const isSelected =
//                     currentSelectedTable?.id === table.id;

//                   return (
//                     <Pressable
//                       key={table.id}
//                       onPress={() => setSelectedTable(table)}
//                       style={[
//                         styles.tableCard,
//                         {
//                           backgroundColor: config.bg,
//                           borderColor: config.border,
//                         },
//                         isSelected && styles.tableCardSelected,
//                       ]}
//                     >
//                       <Text style={styles.tableFloorTag}>
//                         {isEn ? "FL." : "T."}
//                         {table.floor || 1}
//                       </Text>

//                       <Utensils
//                         size={22}
//                         color={config.color}
//                         strokeWidth={1.8}
//                       />

//                       <Text
//                         style={styles.tableNumber}
//                         numberOfLines={1}
//                       >
//                         {table.name || table.tableNumber}
//                       </Text>

//                       <View style={styles.tableCapacity}>
//                         <Users size={12} color="#64748B" />

//                         <Text style={styles.tableCapacityText}>
//                           {table.capacity} {t("chỗ", "seats")}
//                         </Text>
//                       </View>

//                       <View
//                         style={[
//                           styles.statusBadge,
//                           {
//                             borderColor: config.border,
//                             backgroundColor: "#FFFFFF",
//                           },
//                         ]}
//                       >
//                         <View
//                           style={[
//                             styles.statusDot,
//                             { backgroundColor: config.color },
//                           ]}
//                         />

//                         <Text
//                           style={[
//                             styles.statusBadgeText,
//                             { color: config.color },
//                           ]}
//                         >
//                           {getStatusLabel(table.status)}
//                         </Text>
//                       </View>
//                     </Pressable>
//                   );
//                 })
//               )}
//             </View>

//             <Text style={styles.tableCount}>
//               {t("Hiển thị", "Showing")} {filteredTables.length} /{" "}
//               {tables.length} {t("bàn", "tables")}
//             </Text>
//           </View>

//           {/* RIGHT: TABLE DETAILS */}
//           <View style={styles.sidebar}>
//             <View style={styles.sideCard}>
//               <View style={styles.sideCardHeader}>
//                 <Text style={styles.sectionTitle}>
//                   {t("Chi tiết bàn", "Table Details")}
//                 </Text>

//                 {currentSelectedTable && (
//                   <Text style={styles.idText}>
//                     ID: {currentSelectedTable.id.substring(0, 8)}
//                   </Text>
//                 )}
//               </View>

//               {!currentSelectedTable ? (
//                 <View style={styles.emptyDetail}>
//                   <Utensils size={34} color="#CBD5E1" />

//                   <Text style={styles.emptyDetailText}>
//                     {t(
//                       "Chọn một bàn trên sơ đồ để xem thông tin và quản lý trạng thái.",
//                       "Select a table on the map to view details and manage its status."
//                     )}
//                   </Text>
//                 </View>
//               ) : (
//                 <View style={styles.detailContent}>
//                   {/* TABLE HEADER */}
//                   <View style={styles.detailHeader}>
//                     <View style={styles.detailHeaderInfo}>
//                       <Text style={styles.detailTableName}>
//                         {currentSelectedTable.name ||
//                           currentSelectedTable.tableNumber}
//                       </Text>

//                       <Text style={styles.detailFloor}>
//                         {t("Khu vực tầng", "Floor Area")}{" "}
//                         {currentSelectedTable.floor || 1}
//                       </Text>
//                     </View>

//                     <View
//                       style={[
//                         styles.statusBadge,
//                         {
//                           backgroundColor:
//                             STATUS_CONFIG[currentSelectedTable.status]?.bg,
//                           borderColor:
//                             STATUS_CONFIG[currentSelectedTable.status]?.border,
//                         },
//                       ]}
//                     >
//                       <Text
//                         style={{
//                           color:
//                             STATUS_CONFIG[currentSelectedTable.status]?.color,
//                           fontSize: 10,
//                           fontWeight: "700",
//                         }}
//                       >
//                         {getStatusLabel(currentSelectedTable.status)}
//                       </Text>
//                     </View>
//                   </View>

//                   {/* TABLE INFORMATION */}
//                   <View style={styles.metaList}>
//                     <View style={styles.metaRow}>
//                       <Text style={styles.metaLabel}>
//                         {t("Sức chứa", "Capacity")}
//                       </Text>

//                       <Text style={styles.metaValue}>
//                         {currentSelectedTable.capacity}{" "}
//                         {t("khách", "guests")}
//                       </Text>
//                     </View>

//                     <View style={styles.metaRow}>
//                       <Text style={styles.metaLabel}>
//                         {t("Tầng", "Floor")}
//                       </Text>

//                       <Text style={styles.metaValue}>
//                         {t("Tầng", "Floor")}{" "}
//                         {currentSelectedTable.floor || 1}
//                       </Text>
//                     </View>

//                     {currentSelectedTable.qrCodeToken && (
//                       <View style={styles.metaRow}>
//                         <View style={styles.qrLabel}>
//                           <QrCode size={14} color="#64748B" />

//                           <Text style={styles.metaLabel}>
//                             QR Token
//                           </Text>
//                         </View>

//                         <Text
//                           style={styles.qrToken}
//                           numberOfLines={1}
//                         >
//                           {currentSelectedTable.qrCodeToken}
//                         </Text>
//                       </View>
//                     )}
//                   </View>

//                   {/* STATUS CONTROLS */}
//                   <View>
//                     <Text style={styles.controlTitle}>
//                       {t(
//                         "ĐỔI TRẠNG THÁI NHANH",
//                         "QUICK STATUS CHANGE"
//                       )}
//                     </Text>

//                     <View style={styles.statusButtonGrid}>
//                       {STATUS_OPTIONS.map((status) => {
//                         const config = STATUS_CONFIG[status];
//                         const isCurrent =
//                           currentSelectedTable.status === status;

//                         return (
//                           <Pressable
//                             key={status}
//                             disabled={updateStatusMutation.isPending}
//                             onPress={() => handleUpdateStatus(status)}
//                             style={[
//                               styles.statusActionButton,
//                               {
//                                 backgroundColor: config.bg,
//                                 borderColor: config.border,
//                               },
//                               isCurrent && styles.statusActionCurrent,
//                             ]}
//                           >
//                             {updateStatusMutation.isPending &&
//                             !isCurrent ? (
//                               <ActivityIndicator
//                                 size="small"
//                                 color={config.color}
//                               />
//                             ) : (
//                               <View
//                                 style={[
//                                   styles.statusDot,
//                                   { backgroundColor: config.color },
//                                 ]}
//                               />
//                             )}

//                             <Text
//                               style={[
//                                 styles.statusActionText,
//                                 { color: config.color },
//                               ]}
//                             >
//                               {getStatusLabel(status)}
//                             </Text>
//                           </Pressable>
//                         );
//                       })}
//                     </View>
//                   </View>

//                   {/* DELETE */}
//                   <Pressable
//                     style={styles.deleteButton}
//                     onPress={handleDeleteTable}
//                     disabled={deleteTableMutation.isPending}
//                   >
//                     {deleteTableMutation.isPending ? (
//                       <ActivityIndicator
//                         size="small"
//                         color="#DC2626"
//                       />
//                     ) : (
//                       <Trash2 size={15} color="#DC2626" />
//                     )}

//                     <Text style={styles.deleteButtonText}>
//                       {t("Xóa bàn khỏi sơ đồ", "Delete Table")}
//                     </Text>
//                   </Pressable>
//                 </View>
//               )}
//             </View>

//             {/* REAL-TIME OPERATIONS */}
//             <View style={styles.sideCard}>
//               <View style={styles.sideCardHeader}>
//                 <Text style={styles.sectionTitle}>
//                   {t(
//                     "HOẠT ĐỘNG THỜI GIAN THỰC",
//                     "REAL-TIME OPERATIONS"
//                   )}
//                 </Text>

//                 <View style={styles.liveIndicator} />
//               </View>

//               <View style={styles.operationItem}>
//                 <Sparkles
//                   size={17}
//                   color="#D97706"
//                 />

//                 <View style={styles.operationTextContainer}>
//                   <Text style={styles.operationTitle}>
//                     {t("Đồng bộ dữ liệu:", "Data Sync:")}
//                   </Text>

//                   <Text style={styles.operationDescription}>
//                     {t(
//                       "Trạng thái bàn được kết nối trực tiếp với Database ROMS.",
//                       "Table statuses are synchronized with the ROMS database."
//                     )}
//                   </Text>
//                 </View>
//               </View>

//               <View style={styles.operationItem}>
//                 <CalendarDays
//                   size={17}
//                   color="#2563EB"
//                 />

//                 <View style={styles.operationTextContainer}>
//                   <Text style={styles.operationTitle}>
//                     {t("Mã QR khách hàng:", "Guest QR Token:")}
//                   </Text>

//                   <Text style={styles.operationDescription}>
//                     {t(
//                       "Mỗi bàn có một mã định danh riêng phục vụ tính năng quét mã gọi món.",
//                       "Each table has a unique token for QR-based ordering."
//                     )}
//                   </Text>
//                 </View>
//               </View>
//             </View>
//           </View>
//         </View>
//       </ScrollView>

//       {/* ADD TABLE MODAL */}
//       <Modal
//         visible={isAddModalOpen}
//         transparent
//         animationType="fade"
//         onRequestClose={() => setIsAddModalOpen(false)}
//       >
//         <View style={styles.modalOverlay}>
//           <View style={styles.modalCard}>
//             {/* MODAL HEADER */}
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>
//                 {t("Thêm bàn ăn mới", "Add New Dining Table")}
//               </Text>

//               <Pressable
//                 onPress={() => setIsAddModalOpen(false)}
//                 hitSlop={10}
//               >
//                 <X size={21} color="#64748B" />
//               </Pressable>
//             </View>

//             <ScrollView
//               style={styles.modalBody}
//               keyboardShouldPersistTaps="handled"
//               showsVerticalScrollIndicator={false}
//             >
//               {/* ERROR */}
//               {modalError && (
//                 <View style={styles.modalError}>
//                   <AlertCircle size={17} color="#B91C1C" />

//                   <Text style={styles.modalErrorText}>
//                     {modalError}
//                   </Text>
//                 </View>
//               )}

//               {/* TABLE NUMBER */}
//               <View style={styles.formGroup}>
//                 <Text style={styles.formLabel}>
//                   {t("Tên / Số hiệu bàn *", "Table Name / Number *")}
//                 </Text>

//                 <TextInput
//                   value={newTableData.tableNumber}
//                   onChangeText={(value) =>
//                     setNewTableData((previous) => ({
//                       ...previous,
//                       tableNumber: value,
//                     }))
//                   }
//                   placeholder={t(
//                     "VD: Bàn 01, TABLE 15, VIP-02...",
//                     "e.g. Table 01, T-15, VIP-02..."
//                   )}
//                   placeholderTextColor="#A8A29E"
//                   style={styles.textInput}
//                   autoCapitalize="characters"
//                   editable={!createTableMutation.isPending}
//                 />
//               </View>

//               {/* FLOOR */}
//               <View style={styles.formGroup}>
//                 <Text style={styles.formLabel}>
//                   {t("Khu vực / Tầng *", "Floor / Area *")}
//                 </Text>

//                 <View style={styles.optionGrid}>
//                   {FLOOR_OPTIONS.map((floor) => {
//                     const active = newTableData.floor === floor;

//                     return (
//                       <Pressable
//                         key={floor}
//                         onPress={() =>
//                           setNewTableData((previous) => ({
//                             ...previous,
//                             floor,
//                           }))
//                         }
//                         style={[
//                           styles.optionButton,
//                           active && styles.optionButtonActive,
//                         ]}
//                       >
//                         <Text
//                           style={[
//                             styles.optionButtonText,
//                             active && styles.optionButtonTextActive,
//                           ]}
//                         >
//                           {t("Tầng", "Floor")} {floor}
//                         </Text>
//                       </Pressable>
//                     );
//                   })}
//                 </View>
//               </View>

//               {/* CAPACITY */}
//               <View style={styles.formGroup}>
//                 <Text style={styles.formLabel}>
//                   {t("Sức chứa (Số chỗ ngồi) *", "Seating Capacity *")}
//                 </Text>

//                 <View style={styles.optionGrid}>
//                   {CAPACITY_OPTIONS.map((capacity) => {
//                     const active =
//                       newTableData.capacity === capacity;

//                     return (
//                       <Pressable
//                         key={capacity}
//                         onPress={() =>
//                           setNewTableData((previous) => ({
//                             ...previous,
//                             capacity,
//                           }))
//                         }
//                         style={[
//                           styles.optionButton,
//                           active && styles.optionButtonActive,
//                         ]}
//                       >
//                         <Text
//                           style={[
//                             styles.optionButtonText,
//                             active && styles.optionButtonTextActive,
//                           ]}
//                         >
//                           {capacity} {t("chỗ", "seats")}
//                         </Text>
//                       </Pressable>
//                     );
//                   })}
//                 </View>
//               </View>
//             </ScrollView>

//             {/* MODAL FOOTER */}
//             <View style={styles.modalFooter}>
//               <Pressable
//                 style={styles.modalCancelButton}
//                 onPress={() => setIsAddModalOpen(false)}
//                 disabled={createTableMutation.isPending}
//               >
//                 <Text style={styles.modalCancelText}>
//                   {t("Hủy", "Cancel")}
//                 </Text>
//               </Pressable>

//               <Pressable
//                 style={[
//                   styles.modalSubmitButton,
//                   createTableMutation.isPending &&
//                     styles.disabledButton,
//                 ]}
//                 onPress={handleCreateSubmit}
//                 disabled={createTableMutation.isPending}
//               >
//                 {createTableMutation.isPending ? (
//                   <ActivityIndicator
//                     size="small"
//                     color="#FFFFFF"
//                   />
//                 ) : (
//                   <Plus size={16} color="#FFFFFF" />
//                 )}

//                 <Text style={styles.modalSubmitText}>
//                   {createTableMutation.isPending
//                     ? t("Đang tạo...", "Creating...")
//                     : t("Lưu bàn", "Save Table")}
//                 </Text>
//               </Pressable>
//             </View>
//           </View>
//         </View>
//       </Modal>

//       {/* TOAST */}
//       {toast && (
//         <View
//           style={[
//             styles.toast,
//             toast.type === "success"
//               ? styles.toastSuccess
//               : styles.toastError,
//           ]}
//         >
//           {toast.type === "success" ? (
//             <CheckCircle2 size={19} color="#FFFFFF" />
//           ) : (
//             <AlertCircle size={19} color="#FFFFFF" />
//           )}

//           <Text style={styles.toastText}>
//             {toast.message}
//           </Text>

//           <Pressable onPress={() => setToast(null)}>
//             <X size={17} color="#FFFFFF" />
//           </Pressable>
//         </View>
//       )}
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     backgroundColor: "#F7F5F2",
//   },
//   scrollContent: {
//     padding: 18,
//     paddingBottom: 40,
//     gap: 18,
//   },

//   // Heading
//   pageHeading: {
//     gap: 14,
//   },
//   headingText: {
//     gap: 6,
//   },
//   pageTitle: {
//     fontSize: 22,
//     fontWeight: "800",
//     color: "#1E293B",
//   },
//   pageDescription: {
//     fontSize: 13,
//     lineHeight: 20,
//     color: "#64748B",
//   },
//   headingActions: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: 9,
//   },
//   primaryButton: {
//     minHeight: 40,
//     paddingHorizontal: 14,
//     borderRadius: 8,
//     backgroundColor: "#B42318",
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 7,
//   },
//   primaryButtonText: {
//     color: "#FFFFFF",
//     fontSize: 12,
//     fontWeight: "700",
//   },
//   secondaryButton: {
//     minHeight: 40,
//     paddingHorizontal: 13,
//     borderRadius: 8,
//     borderWidth: 1,
//     borderColor: "#CBD5E1",
//     backgroundColor: "#FFFFFF",
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 7,
//   },
//   secondaryButtonText: {
//     fontSize: 12,
//     color: "#334155",
//     fontWeight: "600",
//   },

//   // KPI
//   kpiGrid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: 10,
//   },
//   kpiItem: {
//     width: "48%",
//     flexGrow: 1,
//     minWidth: 145,
//   },
//   summaryCard: {
//     width: "48%",
//     flexGrow: 1,
//     minWidth: 145,
//     minHeight: 112,
//     borderRadius: 12,
//     padding: 15,
//     justifyContent: "center",
//     backgroundColor: "#1E293B",
//     gap: 5,
//   },
//   summaryLabel: {
//     color: "#CBD5E1",
//     fontSize: 10,
//     fontWeight: "700",
//   },
//   summaryValue: {
//     color: "#FFFFFF",
//     fontSize: 26,
//     fontWeight: "800",
//   },
//   summaryDetail: {
//     color: "#CBD5E1",
//     fontSize: 10,
//   },

//   // Main layout
//   mainLayout: {
//     gap: 16,
//   },
//   mapPanel: {
//     padding: 15,
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: "#E5E7EB",
//     backgroundColor: "#FFFFFF",
//     gap: 14,
//   },
//   sectionTitle: {
//     fontSize: 14,
//     fontWeight: "800",
//     color: "#1E293B",
//   },
//   filterTitle: {
//     color: "#475569",
//     fontSize: 12,
//     fontWeight: "700",
//   },
//   horizontalChips: {
//     flexDirection: "row",
//     gap: 7,
//     paddingVertical: 2,
//   },
//   filterWrap: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: 7,
//   },
//   filterChip: {
//     paddingHorizontal: 11,
//     paddingVertical: 8,
//     borderRadius: 7,
//     borderWidth: 1,
//     borderColor: "#E2E8F0",
//     backgroundColor: "#FFFFFF",
//   },
//   filterChipActive: {
//     backgroundColor: "#1E293B",
//     borderColor: "#1E293B",
//   },
//   filterChipText: {
//     color: "#475569",
//     fontSize: 11,
//     fontWeight: "600",
//   },
//   filterChipTextActive: {
//     color: "#FFFFFF",
//   },

//   // Legend
//   legendContainer: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: 12,
//   },
//   legendItem: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 5,
//   },
//   legendDot: {
//     width: 8,
//     height: 8,
//     borderRadius: 5,
//   },
//   legendText: {
//     fontSize: 10,
//     color: "#64748B",
//   },

//   // Table grid
//   tablesGrid: {
//     minHeight: 220,
//     padding: 10,
//     borderWidth: 1,
//     borderStyle: "dashed",
//     borderColor: "#CBD5E1",
//     borderRadius: 10,
//     backgroundColor: "#FAFAF9",
//     flexDirection: "row",
//     flexWrap: "wrap",
//     justifyContent: "flex-start",
//     gap: 10,
//   },
//   tableCard: {
//     width: "47%",
//     minHeight: 145,
//     padding: 12,
//     borderWidth: 1.5,
//     borderRadius: 11,
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 7,
//   },
//   tableCardSelected: {
//     borderColor: "#B42318",
//     borderWidth: 2.5,
//   },
//   tableFloorTag: {
//     position: "absolute",
//     top: 7,
//     left: 8,
//     fontSize: 9,
//     color: "#94A3B8",
//     fontWeight: "700",
//   },
//   tableNumber: {
//     maxWidth: "100%",
//     fontSize: 14,
//     fontWeight: "800",
//     color: "#1E293B",
//     textAlign: "center",
//   },
//   tableCapacity: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 4,
//   },
//   tableCapacityText: {
//     fontSize: 10,
//     color: "#64748B",
//   },
//   statusBadge: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 5,
//     paddingHorizontal: 8,
//     paddingVertical: 5,
//     borderRadius: 20,
//     borderWidth: 1,
//     alignSelf: "flex-start",
//   },
//   statusDot: {
//     width: 7,
//     height: 7,
//     borderRadius: 5,
//   },
//   statusBadgeText: {
//     fontSize: 9,
//     fontWeight: "700",
//   },
//   tableCount: {
//     color: "#94A3B8",
//     fontSize: 11,
//     textAlign: "right",
//   },

//   // Loading / error states
//   centerState: {
//     width: "100%",
//     minHeight: 200,
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 12,
//     padding: 20,
//   },
//   stateText: {
//     color: "#64748B",
//     fontSize: 12,
//     textAlign: "center",
//     lineHeight: 19,
//   },
//   errorText: {
//     color: "#DC2626",
//     fontSize: 12,
//     textAlign: "center",
//   },
//   retryButton: {
//     backgroundColor: "#B42318",
//     paddingHorizontal: 14,
//     paddingVertical: 9,
//     borderRadius: 7,
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 7,
//   },
//   retryButtonText: {
//     color: "#FFFFFF",
//     fontSize: 11,
//     fontWeight: "700",
//   },

//   // Sidebar
//   sidebar: {
//     gap: 15,
//   },
//   sideCard: {
//     padding: 16,
//     borderRadius: 12,
//     borderWidth: 1,
//     borderColor: "#E5E7EB",
//     backgroundColor: "#FFFFFF",
//     gap: 15,
//   },
//   sideCardHeader: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     gap: 8,
//   },
//   idText: {
//     fontSize: 10,
//     color: "#64748B",
//   },
//   emptyDetail: {
//     minHeight: 150,
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 12,
//     paddingHorizontal: 12,
//   },
//   emptyDetailText: {
//     fontSize: 12,
//     color: "#94A3B8",
//     lineHeight: 19,
//     textAlign: "center",
//   },
//   detailContent: {
//     gap: 16,
//   },
//   detailHeader: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     gap: 8,
//     padding: 12,
//     borderRadius: 9,
//     borderWidth: 1,
//     borderColor: "#EDF2F7",
//     backgroundColor: "#F8FAFC",
//   },
//   detailHeaderInfo: {
//     flex: 1,
//     gap: 4,
//   },
//   detailTableName: {
//     color: "#0F172A",
//     fontSize: 16,
//     fontWeight: "800",
//   },
//   detailFloor: {
//     fontSize: 11,
//     color: "#64748B",
//   },
//   metaList: {
//     gap: 10,
//   },
//   metaRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     gap: 10,
//     paddingBottom: 9,
//     borderBottomWidth: 1,
//     borderBottomColor: "#F1F5F9",
//   },
//   metaLabel: {
//     color: "#64748B",
//     fontSize: 12,
//   },
//   metaValue: {
//     color: "#1E293B",
//     fontSize: 12,
//     fontWeight: "700",
//   },
//   qrLabel: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 5,
//   },
//   qrToken: {
//     flex: 1,
//     textAlign: "right",
//     color: "#64748B",
//     fontSize: 10,
//   },

//   // Status actions
//   controlTitle: {
//     color: "#64748B",
//     fontSize: 10,
//     fontWeight: "800",
//     marginBottom: 9,
//   },
//   statusButtonGrid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: 8,
//   },
//   statusActionButton: {
//     width: "48%",
//     minHeight: 39,
//     borderWidth: 1,
//     borderRadius: 7,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 6,
//     paddingHorizontal: 5,
//   },
//   statusActionCurrent: {
//     borderWidth: 2,
//   },
//   statusActionText: {
//     fontSize: 10,
//     fontWeight: "700",
//   },
//   deleteButton: {
//     minHeight: 40,
//     borderRadius: 7,
//     borderWidth: 1,
//     borderColor: "#FECACA",
//     backgroundColor: "#FFFFFF",
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     gap: 7,
//   },
//   deleteButtonText: {
//     color: "#DC2626",
//     fontSize: 11,
//     fontWeight: "600",
//   },

//   // Operations
//   liveIndicator: {
//     width: 9,
//     height: 9,
//     borderRadius: 6,
//     backgroundColor: "#22C55E",
//   },
//   operationItem: {
//     flexDirection: "row",
//     alignItems: "flex-start",
//     gap: 9,
//   },
//   operationTextContainer: {
//     flex: 1,
//     gap: 4,
//   },
//   operationTitle: {
//     color: "#334155",
//     fontSize: 12,
//     fontWeight: "700",
//   },
//   operationDescription: {
//     color: "#64748B",
//     fontSize: 11,
//     lineHeight: 18,
//   },

//   // Modal
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: "rgba(15, 23, 42, 0.55)",
//     justifyContent: "center",
//     alignItems: "center",
//     padding: 18,
//   },
//   modalCard: {
//     width: "100%",
//     maxWidth: 440,
//     maxHeight: "85%",
//     backgroundColor: "#FFFFFF",
//     borderRadius: 14,
//     overflow: "hidden",
//   },
//   modalHeader: {
//     paddingHorizontal: 18,
//     paddingVertical: 16,
//     borderBottomWidth: 1,
//     borderBottomColor: "#F1F5F9",
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//   },
//   modalTitle: {
//     fontSize: 16,
//     fontWeight: "800",
//     color: "#111827",
//   },
//   modalBody: {
//     padding: 18,
//   },
//   modalError: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 8,
//     padding: 11,
//     backgroundColor: "#FEF2F2",
//     borderWidth: 1,
//     borderColor: "#FECACA",
//     borderRadius: 7,
//     marginBottom: 15,
//   },
//   modalErrorText: {
//     flex: 1,
//     fontSize: 11,
//     color: "#B91C1C",
//     lineHeight: 17,
//   },
//   formGroup: {
//     gap: 9,
//     marginBottom: 20,
//   },
//   formLabel: {
//     fontSize: 12,
//     color: "#475569",
//     fontWeight: "700",
//   },
//   textInput: {
//     height: 43,
//     paddingHorizontal: 12,
//     borderWidth: 1,
//     borderColor: "#D1D5DB",
//     borderRadius: 7,
//     fontSize: 13,
//     color: "#1F2937",
//     backgroundColor: "#FFFFFF",
//   },
//   optionGrid: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     gap: 8,
//   },
//   optionButton: {
//     minWidth: 75,
//     paddingHorizontal: 12,
//     paddingVertical: 10,
//     borderRadius: 7,
//     borderWidth: 1,
//     borderColor: "#D1D5DB",
//     backgroundColor: "#FFFFFF",
//     alignItems: "center",
//   },
//   optionButtonActive: {
//     backgroundColor: "#FEF2F2",
//     borderColor: "#B42318",
//   },
//   optionButtonText: {
//     fontSize: 11,
//     color: "#475569",
//     fontWeight: "600",
//   },
//   optionButtonTextActive: {
//     color: "#B42318",
//     fontWeight: "800",
//   },
//   modalFooter: {
//     padding: 14,
//     borderTopWidth: 1,
//     borderTopColor: "#F1F5F9",
//     backgroundColor: "#F8FAFC",
//     flexDirection: "row",
//     justifyContent: "flex-end",
//     gap: 9,
//   },
//   modalCancelButton: {
//     minHeight: 39,
//     paddingHorizontal: 15,
//     borderWidth: 1,
//     borderColor: "#D1D5DB",
//     borderRadius: 7,
//     backgroundColor: "#FFFFFF",
//     justifyContent: "center",
//     alignItems: "center",
//   },
//   modalCancelText: {
//     color: "#374151",
//     fontSize: 12,
//     fontWeight: "600",
//   },
//   modalSubmitButton: {
//     minHeight: 39,
//     paddingHorizontal: 15,
//     borderRadius: 7,
//     backgroundColor: "#B42318",
//     flexDirection: "row",
//     justifyContent: "center",
//     alignItems: "center",
//     gap: 7,
//   },
//   modalSubmitText: {
//     color: "#FFFFFF",
//     fontSize: 12,
//     fontWeight: "700",
//   },
//   disabledButton: {
//     opacity: 0.6,
//   },

//   // Toast
//   toast: {
//     position: "absolute",
//     bottom: 22,
//     left: 16,
//     right: 16,
//     minHeight: 48,
//     paddingHorizontal: 14,
//     paddingVertical: 11,
//     borderRadius: 9,
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 9,
//     elevation: 6,
//   },
//   toastSuccess: {
//     backgroundColor: "#15803D",
//   },
//   toastError: {
//     backgroundColor: "#DC2626",
//   },
//   toastText: {
//     flex: 1,
//     color: "#FFFFFF",
//     fontSize: 12,
//     fontWeight: "600",
//   },
// });
import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native'
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Plus,
  QrCode,
  RotateCw,
  Sparkles,
  Trash2,
  Utensils,
  Users,
  X,
} from 'lucide-react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import ManagerLayout from '@/components/manager/ManagerLayout'
import ManagerKPI from '@/screens/manager/ManagerKPI'
import { useManagerLocale } from '@/contexts/ManagerLocaleContext'
import { tableService } from '@/services/modules/tableService'
import type { Table, TableStatus } from '@/types/table.types'

const STATUS_CONFIG: Record<
  TableStatus,
  {
    vi: string
    en: string
    color: string
    bg: string
    border: string
  }
> = {
  AVAILABLE: {
    vi: 'Bàn trống',
    en: 'Available',
    color: '#15803D',
    bg: '#F0FDF4',
    border: '#86EFAC',
  },
  OCCUPIED: {
    vi: 'Đang phục vụ',
    en: 'Occupied',
    color: '#B91C1C',
    bg: '#FEF2F2',
    border: '#FCA5A5',
  },
  RESERVED: {
    vi: 'Đã đặt trước',
    en: 'Reserved',
    color: '#B45309',
    bg: '#FFFBEB',
    border: '#FCD34D',
  },
  CLEANING: {
    vi: 'Đang dọn dẹp',
    en: 'Cleaning',
    color: '#4B5563',
    bg: '#F3F4F6',
    border: '#D1D5DB',
  },
}

const STATUS_OPTIONS: TableStatus[] = [
  'AVAILABLE',
  'OCCUPIED',
  'RESERVED',
  'CLEANING',
]

const FLOOR_OPTIONS = [1, 2, 3]
const CAPACITY_OPTIONS = [2, 4, 6, 8, 10, 12]

type ToastState = {
  message: string
  type: 'success' | 'error'
}

const INITIAL_TABLE_DATA = {
  tableNumber: '',
  floor: 1,
  capacity: 4,
}

export default function FloorMapScreen() {
  const { isEn, t } = useManagerLocale()
  const queryClient = useQueryClient()
  const { width } = useWindowDimensions()

  const isDesktop = width >= 1100
  const isCompact = width < 600

  const [selectedTable, setSelectedTable] = useState<Table | null>(null)
  const [selectedFloor, setSelectedFloor] = useState<number | 'ALL'>('ALL')
  const [statusFilter, setStatusFilter] = useState<TableStatus | 'ALL'>('ALL')
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [newTableData, setNewTableData] = useState(INITIAL_TABLE_DATA)
  const [modalError, setModalError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)

  const getStatusLabel = (status: TableStatus) => {
    const config = STATUS_CONFIG[status]
    return isEn ? config?.en : config?.vi
  }

  const showToast = (
    message: string,
    type: 'success' | 'error' = 'success',
  ) => {
    setToast({ message, type })
  }

  useEffect(() => {
    if (!toast) return

    const timer = setTimeout(() => {
      setToast(null)
    }, 3500)

    return () => clearTimeout(timer)
  }, [toast])

  const {
    data: tables = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['tables'],
    queryFn: tableService.getAll,
  })

  const currentSelectedTable = useMemo(() => {
    if (!selectedTable) return null

    return (
      tables.find((table) => table.id === selectedTable.id) ?? selectedTable
    )
  }, [tables, selectedTable])

  const updateStatusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string
      status: TableStatus
    }) => tableService.updateStatus(id, status),

    onSuccess: (updatedTable) => {
      queryClient.invalidateQueries({ queryKey: ['tables'] })

      setSelectedTable((previous) =>
        previous
          ? { ...previous, status: updatedTable.status }
          : null,
      )

      showToast(
        t(
          `Đã chuyển trạng thái sang "${getStatusLabel(updatedTable.status)}"`,
          `Updated table status to "${getStatusLabel(updatedTable.status)}"`,
        ),
      )
    },

    onError: () => {
      showToast(
        t(
          'Không thể cập nhật trạng thái bàn.',
          'Failed to update table status.',
        ),
        'error',
      )
    },
  })

  const createTableMutation = useMutation({
    mutationFn: (payload: {
      tableNumber: string
      floor: number
      capacity: number
    }) => tableService.create(payload),

    onSuccess: (newTable) => {
      queryClient.invalidateQueries({ queryKey: ['tables'] })

      setIsAddModalOpen(false)
      setNewTableData(INITIAL_TABLE_DATA)
      setModalError(null)
      setSelectedTable(newTable)

      showToast(
        t(
          `Đã tạo bàn "${newTable.name || newTable.tableNumber}" thành công!`,
          `Table "${newTable.name || newTable.tableNumber}" created successfully!`,
        ),
      )
    },

    onError: (error: any) => {
      const message =
        error?.response?.data?.message ||
        t('Không thể tạo bàn mới.', 'Could not create new table.')

      setModalError(
        Array.isArray(message) ? message.join(', ') : String(message),
      )
    },
  })

  const deleteTableMutation = useMutation({
    mutationFn: (id: string) => tableService.delete(id),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] })
      setSelectedTable(null)

      showToast(
        t('Đã xóa bàn thành công!', 'Table deleted successfully!'),
      )
    },

    onError: () => {
      showToast(
        t('Không thể xóa bàn này.', 'Failed to delete table.'),
        'error',
      )
    },
  })

  const totalCapacity = useMemo(
    () => tables.reduce((sum, table) => sum + (table.capacity || 0), 0),
    [tables],
  )

  const occupiedCount = useMemo(
    () => tables.filter((table) => table.status === 'OCCUPIED').length,
    [tables],
  )

  const availableCount = useMemo(
    () => tables.filter((table) => table.status === 'AVAILABLE').length,
    [tables],
  )

  const reservedCount = useMemo(
    () => tables.filter((table) => table.status === 'RESERVED').length,
    [tables],
  )

  const cleaningCount = useMemo(
    () => tables.filter((table) => table.status === 'CLEANING').length,
    [tables],
  )

  const utilizationRate = useMemo(() => {
    if (tables.length === 0) return 0
    return Math.round((occupiedCount / tables.length) * 100)
  }, [tables.length, occupiedCount])

  const floors = useMemo(() => {
    const floorList = [...new Set(tables.map((table) => table.floor || 1))]
    return floorList.sort((a, b) => a - b)
  }, [tables])

  const filteredTables = useMemo(
    () =>
      tables.filter((table) => {
        const matchFloor =
          selectedFloor === 'ALL' || (table.floor || 1) === selectedFloor
        const matchStatus =
          statusFilter === 'ALL' || table.status === statusFilter

        return matchFloor && matchStatus
      }),
    [tables, selectedFloor, statusFilter],
  )

  const handleCreateSubmit = () => {
    if (!newTableData.tableNumber.trim()) {
      setModalError(
        t(
          'Vui lòng nhập tên/số hiệu bàn.',
          'Please enter a table name/number.',
        ),
      )
      return
    }

    setModalError(null)

    createTableMutation.mutate({
      tableNumber: newTableData.tableNumber.trim(),
      floor: Number(newTableData.floor),
      capacity: Number(newTableData.capacity),
    })
  }

  const handleDeleteTable = () => {
    if (!currentSelectedTable) return

    const tableName =
      currentSelectedTable.name || currentSelectedTable.tableNumber

    Alert.alert(
      t('Xác nhận xóa bàn', 'Confirm table deletion'),
      t(
        `Bạn có chắc chắn muốn xóa bàn "${tableName}" khỏi sơ đồ không?`,
        `Are you sure you want to delete table "${tableName}" from the floor plan?`,
      ),
      [
        {
          text: t('Hủy', 'Cancel'),
          style: 'cancel',
        },
        {
          text: t('Xóa bàn', 'Delete table'),
          style: 'destructive',
          onPress: () => deleteTableMutation.mutate(currentSelectedTable.id),
        },
      ],
    )
  }

  const handleUpdateStatus = (status: TableStatus) => {
    if (!currentSelectedTable) return
    if (currentSelectedTable.status === status) return

    updateStatusMutation.mutate({
      id: currentSelectedTable.id,
      status,
    })
  }

  const renderStatusFilter = (
    status: TableStatus | 'ALL',
    label: string,
  ) => {
    const active = statusFilter === status

    return (
      <Pressable
        key={status}
        onPress={() => setStatusFilter(status)}
        style={[
          styles.filterChip,
          active && styles.filterChipActive,
        ]}
      >
        <Text
          style={[
            styles.filterChipText,
            active && styles.filterChipTextActive,
          ]}
        >
          {label}
        </Text>
      </Pressable>
    )
  }

  return (
    <ManagerLayout activeKey="floor-map">
      <View style={styles.screen}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.pageHeading}>
            <View style={styles.headingText}>
              <Text style={styles.pageEyebrow}>
                {t('QUẢN LÝ VẬN HÀNH', 'OPERATIONS MANAGEMENT')}
              </Text>

              <Text style={styles.pageTitle}>
                {t(
                  'Sơ đồ bàn & Khu vực phục vụ',
                  'Floor Map & Dining Areas',
                )}
              </Text>

              <Text style={styles.pageDescription}>
                {t(
                  'Theo dõi trạng thái bàn và điều phối khu vực phục vụ.',
                  'Monitor table status and manage dining areas.',
                )}
              </Text>
            </View>

            <View style={styles.headingActions}>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => refetch()}
                disabled={isFetching}
              >
                {isFetching ? (
                  <ActivityIndicator size="small" color="#57534E" />
                ) : (
                  <RotateCw size={15} color="#57534E" />
                )}

                <Text style={styles.secondaryButtonText}>
                  {t('Tải lại', 'Reload')}
                </Text>
              </Pressable>

              <Pressable
                style={styles.primaryButton}
                onPress={() => {
                  setModalError(null)
                  setIsAddModalOpen(true)
                }}
              >
                <Plus size={17} color="#FFFFFF" />

                <Text style={styles.primaryButtonText}>
                  {t('Thêm bàn', 'Add Table')}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.kpiGrid}>
            <ManagerKPI
              icon={Users}
              label={t('TỔNG SỨC CHỨA', 'TOTAL CAPACITY')}
              value={`${totalCapacity} ${t('chỗ', 'seats')}`}
              detail={`${tables.length} ${t('bàn ăn đã thiết lập', 'tables configured')}`}
              variant="default"
              style={styles.kpiCard}
            />

            <ManagerKPI
              icon={Utensils}
              label={t('ĐANG PHỤC VỤ', 'OCCUPIED')}
              value={`${occupiedCount} / ${tables.length}`}
              detail={`${utilizationRate}% ${t('công suất sảnh', 'hall occupancy')}`}
              variant="danger"
              style={styles.kpiCard}
            />

            <ManagerKPI
              icon={Clock3}
              label={t('BÀN TRỐNG SẴN SÀNG', 'AVAILABLE TABLES')}
              value={`${availableCount} ${t('bàn', 'tables')}`}
              detail={t('Sẵn sàng đón khách mới', 'Ready for seating guests')}
              variant="success"
              style={styles.kpiCard}
            />

            <View style={styles.summaryCard}>
              <View style={styles.summaryIcon}>
                <CalendarDays size={19} color="#EA580C" />
              </View>

              <Text style={styles.summaryLabel}>
                {t('ĐẶT TRƯỚC & DỌN DẸP', 'RESERVED & CLEANING')}
              </Text>

              <Text style={styles.summaryValue}>
                {reservedCount + cleaningCount}
              </Text>

              <Text style={styles.summaryDetail}>
                {reservedCount} {t('đặt trước', 'reserved')} · {cleaningCount}{' '}
                {t('đang dọn', 'cleaning')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.mainLayout,
              isDesktop && styles.mainLayoutDesktop,
            ]}
          >
            <View style={styles.mapPanel}>
              <View style={styles.panelHeading}>
                <View style={styles.panelHeadingText}>
                  <Text style={styles.sectionTitle}>
                    {t('Sơ đồ bàn ăn', 'Dining Floor Map')}
                  </Text>

                  <Text style={styles.panelDescription}>
                    {t(
                      'Chọn bàn để xem thông tin hoặc cập nhật trạng thái.',
                      'Select a table to view its details or update its status.',
                    )}
                  </Text>
                </View>

                <View style={styles.tableTotalBadge}>
                  <Text style={styles.tableTotalText}>
                    {filteredTables.length} {t('bàn', 'tables')}
                  </Text>
                </View>
              </View>

              <Text style={styles.filterTitle}>
                {t('Khu vực / Tầng', 'Area / Floor')}
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalChips}
              >
                <Pressable
                  onPress={() => setSelectedFloor('ALL')}
                  style={[
                    styles.filterChip,
                    selectedFloor === 'ALL' && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      selectedFloor === 'ALL' && styles.filterChipTextActive,
                    ]}
                  >
                    {t('Tất cả tầng', 'All Floors')}
                  </Text>
                </Pressable>

                {floors.map((floor) => (
                  <Pressable
                    key={floor}
                    onPress={() => setSelectedFloor(floor)}
                    style={[
                      styles.filterChip,
                      selectedFloor === floor && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        selectedFloor === floor && styles.filterChipTextActive,
                      ]}
                    >
                      {t('Tầng', 'Floor')} {floor}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.filterTitle}>
                {t('Lọc theo trạng thái', 'Filter by status')}
              </Text>

              <View style={styles.filterWrap}>
                {renderStatusFilter('ALL', t('Tất cả', 'All'))}

                {STATUS_OPTIONS.map((status) =>
                  renderStatusFilter(
                    status,
                    getStatusLabel(status) || status,
                  ),
                )}
              </View>

              <View style={styles.legendContainer}>
                {STATUS_OPTIONS.map((status) => {
                  const config = STATUS_CONFIG[status]

                  return (
                    <View key={status} style={styles.legendItem}>
                      <View
                        style={[
                          styles.legendDot,
                          { backgroundColor: config.color },
                        ]}
                      />

                      <Text style={styles.legendText}>
                        {getStatusLabel(status)}
                      </Text>
                    </View>
                  )
                })}
              </View>

              <View
                style={[
                  styles.tablesGrid,
                  isDesktop && styles.tablesGridDesktop,
                  isCompact && styles.tablesGridCompact,
                ]}
              >
                {isLoading ? (
                  <View style={styles.centerState}>
                    <ActivityIndicator size="large" color="#F97316" />

                    <Text style={styles.stateText}>
                      {t(
                        'Đang tải danh sách bàn từ Backend...',
                        'Loading tables from backend...',
                      )}
                    </Text>
                  </View>
                ) : isError ? (
                  <View style={styles.centerState}>
                    <AlertCircle size={30} color="#DC2626" />

                    <Text style={styles.errorText}>
                      {t(
                        'Không thể kết nối đến máy chủ bàn ăn.',
                        'Could not connect to table service.',
                      )}
                    </Text>

                    <Pressable
                      style={styles.retryButton}
                      onPress={() => refetch()}
                    >
                      <RotateCw size={15} color="#FFFFFF" />

                      <Text style={styles.retryButtonText}>
                        {t('Thử lại', 'Retry')}
                      </Text>
                    </Pressable>
                  </View>
                ) : filteredTables.length === 0 ? (
                  <View style={styles.centerState}>
                    <Utensils size={30} color="#A8A29E" />

                    <Text style={styles.stateText}>
                      {t(
                        'Không tìm thấy bàn phù hợp với bộ lọc.',
                        'No tables match the current filters.',
                      )}
                    </Text>
                  </View>
                ) : (
                  filteredTables.map((table) => {
                    const config =
                      STATUS_CONFIG[table.status] || STATUS_CONFIG.AVAILABLE
                    const isSelected =
                      currentSelectedTable?.id === table.id

                    return (
                      <Pressable
                        key={table.id}
                        onPress={() => setSelectedTable(table)}
                        style={({ pressed }) => [
                          styles.tableCard,
                          {
                            backgroundColor: config.bg,
                            borderColor: config.border,
                          },
                          isDesktop && styles.tableCardDesktop,
                          isSelected && styles.tableCardSelected,
                          pressed && styles.tableCardPressed,
                        ]}
                      >
                        <Text style={styles.tableFloorTag}>
                          {isEn ? 'FL.' : 'T.'}
                          {table.floor || 1}
                        </Text>

                        <Utensils
                          size={22}
                          color={config.color}
                          strokeWidth={1.8}
                        />

                        <Text style={styles.tableNumber} numberOfLines={1}>
                          {table.name || table.tableNumber}
                        </Text>

                        <View style={styles.tableCapacity}>
                          <Users size={12} color="#78716C" />

                          <Text style={styles.tableCapacityText}>
                            {table.capacity} {t('chỗ', 'seats')}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.statusBadge,
                            {
                              borderColor: config.border,
                              backgroundColor: '#FFFFFF',
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.statusDot,
                              { backgroundColor: config.color },
                            ]}
                          />

                          <Text
                            style={[
                              styles.statusBadgeText,
                              { color: config.color },
                            ]}
                            numberOfLines={1}
                          >
                            {getStatusLabel(table.status)}
                          </Text>
                        </View>
                      </Pressable>
                    )
                  })
                )}
              </View>

              <Text style={styles.tableCount}>
                {t('Hiển thị', 'Showing')} {filteredTables.length} /{' '}
                {tables.length} {t('bàn', 'tables')}
              </Text>
            </View>

            <View
              style={[
                styles.detailsColumn,
                isDesktop && styles.detailsColumnDesktop,
              ]}
            >
              <View style={styles.sideCard}>
                <View style={styles.sideCardHeader}>
                  <View style={styles.panelHeadingText}>
                    <Text style={styles.sectionTitle}>
                      {t('Chi tiết bàn', 'Table Details')}
                    </Text>

                    <Text style={styles.panelDescription}>
                      {t(
                        'Thông tin và thao tác của bàn được chọn.',
                        'Information and actions for the selected table.',
                      )}
                    </Text>
                  </View>

                  {currentSelectedTable ? (
                    <Text style={styles.idText}>
                      ID: {currentSelectedTable.id.substring(0, 8)}
                    </Text>
                  ) : null}
                </View>

                {!currentSelectedTable ? (
                  <View style={styles.emptyDetail}>
                    <View style={styles.emptyIcon}>
                      <Utensils size={27} color="#A8A29E" />
                    </View>

                    <Text style={styles.emptyDetailText}>
                      {t(
                        'Chọn một bàn trên sơ đồ để xem thông tin và quản lý trạng thái.',
                        'Select a table on the map to view details and manage its status.',
                      )}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.detailContent}>
                    <View style={styles.detailHeader}>
                      <View style={styles.detailHeaderInfo}>
                        <Text style={styles.detailTableName}>
                          {currentSelectedTable.name ||
                            currentSelectedTable.tableNumber}
                        </Text>

                        <Text style={styles.detailFloor}>
                          {t('Khu vực tầng', 'Floor Area')}{' '}
                          {currentSelectedTable.floor || 1}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor:
                              STATUS_CONFIG[currentSelectedTable.status]?.bg,
                            borderColor:
                              STATUS_CONFIG[currentSelectedTable.status]
                                ?.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.detailStatusText,
                            {
                              color:
                                STATUS_CONFIG[currentSelectedTable.status]
                                  ?.color,
                            },
                          ]}
                        >
                          {getStatusLabel(currentSelectedTable.status)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.metaList}>
                      <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>
                          {t('Sức chứa', 'Capacity')}
                        </Text>

                        <Text style={styles.metaValue}>
                          {currentSelectedTable.capacity} {t('khách', 'guests')}
                        </Text>
                      </View>

                      <View style={styles.metaRow}>
                        <Text style={styles.metaLabel}>
                          {t('Tầng', 'Floor')}
                        </Text>

                        <Text style={styles.metaValue}>
                          {t('Tầng', 'Floor')}{' '}
                          {currentSelectedTable.floor || 1}
                        </Text>
                      </View>

                      {currentSelectedTable.qrCodeToken ? (
                        <View style={styles.metaRow}>
                          <View style={styles.qrLabel}>
                            <QrCode size={14} color="#78716C" />

                            <Text style={styles.metaLabel}>QR Token</Text>
                          </View>

                          <Text style={styles.qrToken} numberOfLines={1}>
                            {currentSelectedTable.qrCodeToken}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View>
                      <Text style={styles.controlTitle}>
                        {t('ĐỔI TRẠNG THÁI NHANH', 'QUICK STATUS CHANGE')}
                      </Text>

                      <View style={styles.statusButtonGrid}>
                        {STATUS_OPTIONS.map((status) => {
                          const config = STATUS_CONFIG[status]
                          const isCurrent =
                            currentSelectedTable.status === status

                          return (
                            <Pressable
                              key={status}
                              disabled={
                                updateStatusMutation.isPending || isCurrent
                              }
                              onPress={() => handleUpdateStatus(status)}
                              style={[
                                styles.statusActionButton,
                                {
                                  backgroundColor: config.bg,
                                  borderColor: config.border,
                                },
                                isCurrent && styles.statusActionCurrent,
                                updateStatusMutation.isPending &&
                                  styles.disabledButton,
                              ]}
                            >
                              {updateStatusMutation.isPending && !isCurrent ? (
                                <ActivityIndicator
                                  size="small"
                                  color={config.color}
                                />
                              ) : (
                                <View
                                  style={[
                                    styles.statusDot,
                                    { backgroundColor: config.color },
                                  ]}
                                />
                              )}

                              <Text
                                style={[
                                  styles.statusActionText,
                                  { color: config.color },
                                ]}
                                numberOfLines={1}
                              >
                                {getStatusLabel(status)}
                              </Text>
                            </Pressable>
                          )
                        })}
                      </View>
                    </View>

                    <Pressable
                      style={styles.deleteButton}
                      onPress={handleDeleteTable}
                      disabled={deleteTableMutation.isPending}
                    >
                      {deleteTableMutation.isPending ? (
                        <ActivityIndicator size="small" color="#DC2626" />
                      ) : (
                        <Trash2 size={15} color="#DC2626" />
                      )}

                      <Text style={styles.deleteButtonText}>
                        {t('Xóa bàn khỏi sơ đồ', 'Delete Table')}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </View>

              <View style={styles.sideCard}>
                <View style={styles.sideCardHeader}>
                  <View style={styles.panelHeadingText}>
                    <Text style={styles.sectionTitle}>
                      {t(
                        'Hoạt động thời gian thực',
                        'Real-time Operations',
                      )}
                    </Text>

                    <Text style={styles.panelDescription}>
                      {t(
                        'Thông tin đồng bộ và tiện ích bàn ăn.',
                        'Table synchronization and service features.',
                      )}
                    </Text>
                  </View>

                  <View style={styles.liveStatus}>
                    <View style={styles.liveIndicator} />
                    <Text style={styles.liveText}>LIVE</Text>
                  </View>
                </View>

                <View style={styles.operationItem}>
                  <View style={styles.operationIcon}>
                    <Sparkles size={17} color="#D97706" />
                  </View>

                  <View style={styles.operationTextContainer}>
                    <Text style={styles.operationTitle}>
                      {t('Đồng bộ dữ liệu', 'Data Sync')}
                    </Text>

                    <Text style={styles.operationDescription}>
                      {t(
                        'Trạng thái bàn được kết nối trực tiếp với Database ROMS.',
                        'Table statuses are synchronized with the ROMS database.',
                      )}
                    </Text>
                  </View>
                </View>

                <View style={styles.operationItem}>
                  <View style={styles.operationIconBlue}>
                    <CalendarDays size={17} color="#2563EB" />
                  </View>

                  <View style={styles.operationTextContainer}>
                    <Text style={styles.operationTitle}>
                      {t('Mã QR khách hàng', 'Guest QR Token')}
                    </Text>

                    <Text style={styles.operationDescription}>
                      {t(
                        'Mỗi bàn có một mã định danh riêng phục vụ tính năng quét mã gọi món.',
                        'Each table has a unique token for QR-based ordering.',
                      )}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </ScrollView>

        <Modal
          visible={isAddModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setIsAddModalOpen(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={styles.modalHeadingText}>
                  <Text style={styles.modalEyebrow}>
                    {t('SƠ ĐỒ BÀN', 'FLOOR MAP')}
                  </Text>

                  <Text style={styles.modalTitle}>
                    {t('Thêm bàn ăn mới', 'Add New Dining Table')}
                  </Text>
                </View>

                <Pressable
                  onPress={() => setIsAddModalOpen(false)}
                  hitSlop={10}
                  style={styles.modalCloseButton}
                  accessibilityRole="button"
                  accessibilityLabel={t('Đóng', 'Close')}
                >
                  <X size={19} color="#57534E" />
                </Pressable>
              </View>

              <ScrollView
                style={styles.modalBody}
                contentContainerStyle={styles.modalBodyContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {modalError ? (
                  <View style={styles.modalError}>
                    <AlertCircle size={17} color="#B91C1C" />

                    <Text style={styles.modalErrorText}>{modalError}</Text>
                  </View>
                ) : null}

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>
                    {t('Tên / Số hiệu bàn *', 'Table Name / Number *')}
                  </Text>

                  <TextInput
                    value={newTableData.tableNumber}
                    onChangeText={(value) =>
                      setNewTableData((previous) => ({
                        ...previous,
                        tableNumber: value,
                      }))
                    }
                    placeholder={t(
                      'VD: Bàn 01, TABLE 15, VIP-02...',
                      'e.g. Table 01, T-15, VIP-02...',
                    )}
                    placeholderTextColor="#A8A29E"
                    style={styles.textInput}
                    autoCapitalize="characters"
                    editable={!createTableMutation.isPending}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>
                    {t('Khu vực / Tầng *', 'Floor / Area *')}
                  </Text>

                  <View style={styles.optionGrid}>
                    {FLOOR_OPTIONS.map((floor) => {
                      const active = newTableData.floor === floor

                      return (
                        <Pressable
                          key={floor}
                          onPress={() =>
                            setNewTableData((previous) => ({
                              ...previous,
                              floor,
                            }))
                          }
                          disabled={createTableMutation.isPending}
                          style={[
                            styles.optionButton,
                            active && styles.optionButtonActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.optionButtonText,
                              active && styles.optionButtonTextActive,
                            ]}
                          >
                            {t('Tầng', 'Floor')} {floor}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>
                    {t('Sức chứa (Số chỗ ngồi) *', 'Seating Capacity *')}
                  </Text>

                  <View style={styles.optionGrid}>
                    {CAPACITY_OPTIONS.map((capacity) => {
                      const active = newTableData.capacity === capacity

                      return (
                        <Pressable
                          key={capacity}
                          onPress={() =>
                            setNewTableData((previous) => ({
                              ...previous,
                              capacity,
                            }))
                          }
                          disabled={createTableMutation.isPending}
                          style={[
                            styles.optionButton,
                            active && styles.optionButtonActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.optionButtonText,
                              active && styles.optionButtonTextActive,
                            ]}
                          >
                            {capacity} {t('chỗ', 'seats')}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <Pressable
                  style={styles.modalCancelButton}
                  onPress={() => setIsAddModalOpen(false)}
                  disabled={createTableMutation.isPending}
                >
                  <Text style={styles.modalCancelText}>
                    {t('Hủy', 'Cancel')}
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.modalSubmitButton,
                    createTableMutation.isPending && styles.disabledButton,
                  ]}
                  onPress={handleCreateSubmit}
                  disabled={createTableMutation.isPending}
                >
                  {createTableMutation.isPending ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Plus size={16} color="#FFFFFF" />
                  )}

                  <Text style={styles.modalSubmitText}>
                    {createTableMutation.isPending
                      ? t('Đang tạo...', 'Creating...')
                      : t('Lưu bàn', 'Save Table')}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {toast ? (
          <View
            style={[
              styles.toast,
              toast.type === 'success'
                ? styles.toastSuccess
                : styles.toastError,
            ]}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 size={19} color="#FFFFFF" />
            ) : (
              <AlertCircle size={19} color="#FFFFFF" />
            )}

            <Text style={styles.toastText}>{toast.message}</Text>

            <Pressable
              onPress={() => setToast(null)}
              accessibilityRole="button"
              accessibilityLabel={t('Đóng thông báo', 'Dismiss notification')}
            >
              <X size={17} color="#FFFFFF" />
            </Pressable>
          </View>
        ) : null}
      </View>
    </ManagerLayout>
  )
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 1600,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
    gap: 22,
  },

  pageHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 16,
  },
  headingText: {
    flex: 1,
    minWidth: 240,
    gap: 5,
  },
  pageEyebrow: {
    color: '#EA580C',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  pageTitle: {
    color: '#1C1917',
    fontSize: 23,
    lineHeight: 30,
    fontWeight: '800',
  },
  pageDescription: {
    color: '#78716C',
    fontSize: 12,
    lineHeight: 19,
  },
  headingActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 9,
  },
  primaryButton: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: 9,
    backgroundColor: '#F97316',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButtonText: {
    color: '#57534E',
    fontSize: 12,
    fontWeight: '600',
  },

  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    minWidth: 190,
    minHeight: 130,
    borderRadius: 14,
    borderColor: '#E7E5E4',
    padding: 15,
  },
  summaryCard: {
    flex: 1,
    minWidth: 190,
    minHeight: 130,
    borderRadius: 14,
    padding: 15,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E5E4',
    gap: 5,
  },
  summaryIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  summaryLabel: {
    color: '#78716C',
    fontSize: 10,
    fontWeight: '700',
  },
  summaryValue: {
    color: '#1C1917',
    fontSize: 25,
    fontWeight: '800',
  },
  summaryDetail: {
    color: '#A8A29E',
    fontSize: 10,
    lineHeight: 15,
  },

  mainLayout: {
    flexDirection: 'column',
    gap: 16,
    minWidth: 0,
  },
  mainLayoutDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  mapPanel: {
    flex: 1,
    minWidth: 0,
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    backgroundColor: '#FFFFFF',
    gap: 14,
  },
  panelHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  panelHeadingText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  sectionTitle: {
    color: '#292524',
    fontSize: 14,
    fontWeight: '800',
  },
  panelDescription: {
    color: '#A8A29E',
    fontSize: 11,
    lineHeight: 16,
  },
  tableTotalBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FFF7ED',
  },
  tableTotalText: {
    color: '#C2410C',
    fontSize: 10,
    fontWeight: '700',
  },
  filterTitle: {
    color: '#57534E',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: -6,
  },
  horizontalChips: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  filterWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    backgroundColor: '#FFFFFF',
  },
  filterChipActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FDBA74',
  },
  filterChipText: {
    color: '#57534E',
    fontSize: 10,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#C2410C',
    fontWeight: '700',
  },
  legendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingVertical: 2,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
  },
  legendText: {
    color: '#78716C',
    fontSize: 10,
  },
  tablesGrid: {
    minHeight: 220,
    padding: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D6D3D1',
    borderRadius: 11,
    backgroundColor: '#FAFAF9',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    alignContent: 'flex-start',
    gap: 10,
  },
  tablesGridDesktop: {
    padding: 15,
    gap: 12,
  },
  tablesGridCompact: {
    padding: 9,
    gap: 8,
  },
  tableCard: {
    width: '47%',
    minWidth: 115,
    flexGrow: 1,
    maxWidth: 190,
    minHeight: 148,
    paddingHorizontal: 9,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  tableCardDesktop: {
    width: '30%',
    minWidth: 125,
    maxWidth: 190,
  },
  tableCardSelected: {
    borderColor: '#F97316',
    borderWidth: 2.5,
    shadowColor: '#F97316',
    shadowOpacity: 0.12,
    shadowRadius: 7,
    elevation: 2,
  },
  tableCardPressed: {
    opacity: 0.82,
  },
  tableFloorTag: {
    position: 'absolute',
    top: 8,
    left: 9,
    color: '#A8A29E',
    fontSize: 9,
    fontWeight: '700',
  },
  tableNumber: {
    maxWidth: '100%',
    color: '#292524',
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  tableCapacity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tableCapacityText: {
    color: '#78716C',
    fontSize: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    alignSelf: 'center',
    maxWidth: '100%',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    flexShrink: 0,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  tableCount: {
    color: '#A8A29E',
    fontSize: 10,
    textAlign: 'right',
  },

  centerState: {
    width: '100%',
    minHeight: 210,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 20,
  },
  stateText: {
    color: '#78716C',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 38,
    backgroundColor: '#F97316',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  detailsColumn: {
    width: '100%',
    gap: 14,
  },
  detailsColumnDesktop: {
    width: 350,
    flexShrink: 0,
  },
  sideCard: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    backgroundColor: '#FFFFFF',
    gap: 15,
  },
  sideCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  idText: {
    color: '#A8A29E',
    fontSize: 9,
  },
  emptyDetail: {
    minHeight: 170,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 12,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyDetailText: {
    color: '#A8A29E',
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
  },
  detailContent: {
    gap: 16,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F5F5F4',
    backgroundColor: '#FAFAF9',
  },
  detailHeaderInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  detailTableName: {
    color: '#1C1917',
    fontSize: 16,
    fontWeight: '800',
  },
  detailFloor: {
    color: '#78716C',
    fontSize: 10,
  },
  detailStatusText: {
    fontSize: 9,
    fontWeight: '700',
  },
  metaList: {
    gap: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F4',
  },
  metaLabel: {
    color: '#78716C',
    fontSize: 11,
  },
  metaValue: {
    color: '#292524',
    fontSize: 11,
    fontWeight: '700',
  },
  qrLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  qrToken: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
    color: '#78716C',
    fontSize: 9,
  },
  controlTitle: {
    color: '#78716C',
    fontSize: 9,
    fontWeight: '800',
    marginBottom: 9,
    letterSpacing: 0.5,
  },
  statusButtonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusActionButton: {
    width: '48%',
    flexGrow: 1,
    minWidth: 120,
    minHeight: 40,
    borderWidth: 1,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 6,
  },
  statusActionCurrent: {
    borderWidth: 2,
  },
  statusActionText: {
    fontSize: 10,
    fontWeight: '700',
  },
  deleteButton: {
    minHeight: 41,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FFF7F7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  deleteButtonText: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '700',
  },

  liveStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: '#F0FDF4',
  },
  liveIndicator: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: '#22C55E',
  },
  liveText: {
    color: '#15803D',
    fontSize: 8,
    fontWeight: '800',
  },
  operationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  operationIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFBEB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  operationIconBlue: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  operationTextContainer: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  operationTitle: {
    color: '#44403C',
    fontSize: 11,
    fontWeight: '700',
  },
  operationDescription: {
    color: '#78716C',
    fontSize: 10,
    lineHeight: 17,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '88%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E7E5E4',
  },
  modalHeader: {
    paddingHorizontal: 19,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F4',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  modalHeadingText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  modalEyebrow: {
    color: '#EA580C',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  modalTitle: {
    color: '#1C1917',
    fontSize: 16,
    fontWeight: '800',
  },
  modalCloseButton: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: '#F5F5F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingHorizontal: 19,
  },
  modalBodyContent: {
    paddingTop: 18,
    paddingBottom: 8,
  },
  modalError: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 9,
    marginBottom: 16,
  },
  modalErrorText: {
    flex: 1,
    color: '#B91C1C',
    fontSize: 11,
    lineHeight: 17,
  },
  formGroup: {
    gap: 9,
    marginBottom: 20,
  },
  formLabel: {
    color: '#57534E',
    fontSize: 11,
    fontWeight: '700',
  },
  textInput: {
    height: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#D6D3D1',
    borderRadius: 9,
    fontSize: 12,
    color: '#292524',
    backgroundColor: '#FFFFFF',
  },
  optionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    minWidth: 78,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E7E5E4',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  optionButtonActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FB923C',
  },
  optionButtonText: {
    color: '#57534E',
    fontSize: 10,
    fontWeight: '600',
  },
  optionButtonTextActive: {
    color: '#C2410C',
    fontWeight: '800',
  },
  modalFooter: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F4',
    backgroundColor: '#FAFAF9',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 9,
  },
  modalCancelButton: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#D6D3D1',
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#57534E',
    fontSize: 11,
    fontWeight: '600',
  },
  modalSubmitButton: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 9,
    backgroundColor: '#F97316',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.55,
  },

  toast: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    maxWidth: 560,
    alignSelf: 'center',
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    elevation: 6,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 12,
    zIndex: 20,
  },
  toastSuccess: {
    backgroundColor: '#15803D',
  },
  toastError: {
    backgroundColor: '#DC2626',
  },
  toastText: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 16,
  },
})
