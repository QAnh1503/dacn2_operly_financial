import React from "react";


import {
  History,
  LifeBuoy,
  Receipt,
  Settings,
  TableProperties,
  WalletCards,
  BarChart3,
} from "lucide-react";

interface SidebarItem {
  label: string;
  path: string;
  icon: React.ElementType;
}

const sidebarItems: SidebarItem[] = [

  {
    label: "Bàn & Khu vực",
    path: "/cashier/tables",
    icon: TableProperties,
  },
  {
    label: "Thanh toán",
    path: "/cashier/checkout",
    icon: WalletCards,
  },
  {
    label: "Lịch sử & Hoàn tiền",
    path: "/cashier/history-refund",
    icon: History,
  },
  {
    label: "Doanh thu & Audit",
    path: "/cashier/revenue-audit-log",
    icon: BarChart3,
  },
  {
    label: "Báo cáo cuối ngày",
    path: "/cashier/end-of-day",
    icon: Receipt,
  },
  {
    label: "Cài đặt",
    path: "/cashier/settings",
    icon: Settings,
  },
];

export default function CashierSidebar({view}:{view:string}) {
  const labels = {
    tables:"Tables & Areas",checkout:"Checkout",history:"History & Refunds",
    revenue:"Revenue & Audit",endOfDay:"End of Day Report",settings:"Settings",
  }
  const localizedItems = sidebarItems.map((item, index) => ({
    ...item,
    label: [
      labels.tables,
      labels.checkout,
      labels.history,
      labels.revenue,
      labels.endOfDay,
      labels.settings,
    ][index],
  }));

  return (
    <aside className="hidden w-[260px] shrink-0 flex-col bg-[#1a1d21] text-white lg:flex">

      {/* =====================================================
          BRAND
      ===================================================== */}

      <div className="flex h-[92px] items-center gap-4 border-b border-white/5 px-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#c2410c] text-xl font-bold">
          B
        </div>

        <div>
          <h1 className="text-[18px] font-bold tracking-tight">
            Bistro POS
          </h1>

          <p className="mt-1 text-[13px] text-slate-400">
            Cashier
          </p>
        </div>
      </div>

      {/* =====================================================
          NAVIGATION
      ===================================================== */}

      <nav className="mt-6 flex-1 overflow-y-auto px-4">

        {localizedItems.map((item) => {
          const Icon = item.icon;

          const page=item.path.split('/').pop()
          const isActive=page===view
          if(!['tables','checkout','history-refund'].includes(page||''))return (
            <button disabled title="Unavailable for this account" key={item.path} className="mb-2 flex h-12 items-center gap-4 px-4 text-[14px]">
              <Icon size={20}/>{item.label}
            </button>
          )
          return (
            <a key={item.path} href={'#'+page} className={'group relative mb-2 flex h-12 w-full items-center gap-4 rounded-xl px-4 text-[14px] transition '+(isActive?'bg-white/10 text-white':'text-slate-400 hover:bg-white/5 hover:text-white')}>
                  {isActive && (
                    <span className="absolute left-0 top-2.5 h-7 w-1 rounded-r-full bg-[#f35b25]" />
                  )}

                  <Icon
                    size={20}
                    strokeWidth={isActive ? 2.2 : 1.8}
                    className={
                      isActive
                        ? "text-[#f35b25]"
                        : "text-slate-400 group-hover:text-white"
                    }
                  />

                  <span
                    className={
                      isActive
                        ? "font-bold"
                        : "font-medium"
                    }
                  >
                    {item.label}
                  </span>
            </a>
          )
        })}
      </nav>
      <button disabled className="m-5 row"><LifeBuoy size={16}/>Support</button>
    </aside>
  )
}
