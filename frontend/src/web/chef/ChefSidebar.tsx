import React from 'react';
import { LogOut } from 'lucide-react'
import {
  LayoutDashboard,
  UtensilsCrossed,
  Layers,
  Archive,
  LineChart,
  Users,
  Settings,
  Lock,
  ChefHat,
} from 'lucide-react';

export const ChefSidebar = ({view,name,logout}:{view:string;name:string;logout:()=>void}) => {
  const navItems = [
    { label: 'Dashboard', path: 'dashboard', icon: LayoutDashboard, exact: true },
    { label: 'Kitchen Queue', path: 'queue', icon: Layers },
    { label: 'Menu Management', path: 'menu', icon: UtensilsCrossed },
    { label: 'Inventory', path: 'inventory', icon: Archive },
    { label: 'AI Analytics', path: 'analytics', icon: LineChart },
  ];

  return (
    <aside className="w-64 hidden lg:flex bg-white border-r border-slate-200 flex-col justify-between p-5 select-none shrink-0 h-screen">
      <div className="space-y-6">
        {/* Logo */}
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-white shadow-md">
            <ChefHat className="w-5 h-5" />
          </div>
          <span className="font-serif text-2xl font-bold tracking-tight text-amber-900">
            Flavoro
          </span>
        </div>

        {/* Operations Group */}
        <div>
          <p className="text-[11px] font-semibold text-slate-400 tracking-wider uppercase px-3 mb-2">
            Operations
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.path}
                  href={'#'+item.path}
                  className={
                    `w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                      view===item.path
                        ? 'bg-amber-500 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>
        </div>

        {/* Administration Group (Locked) */}
        <div>
          <p className="text-[11px] font-semibold text-slate-400 tracking-wider uppercase px-3 mb-2">
            Administration
          </p>
          <nav className="space-y-1">
            <div className="w-full flex items-center justify-between px-3 py-2 text-sm text-slate-400 cursor-not-allowed">
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4" />
                <span>Staff Management</span>
              </div>
              <Lock className="w-3.5 h-3.5" />
            </div>
            <div className="w-full flex items-center justify-between px-3 py-2 text-sm text-slate-400 cursor-not-allowed">
              <div className="flex items-center gap-3">
                <Settings className="w-4 h-4" />
                <span>System Config</span>
              </div>
              <Lock className="w-3.5 h-3.5" />
            </div>
          </nav>
        </div>
      </div>

      {/* User Profile */}
      <div className="pt-4 border-t border-slate-100 flex items-center gap-3">
        <button className="minor" aria-label="Sign out" onClick={logout}><LogOut size={16}/></button>
        <div className="overflow-hidden">
          <h4 className="text-sm font-semibold text-slate-800 truncate leading-tight">{name}</h4>
          <p className="text-xs text-slate-400 truncate">Chef</p>
        </div>
      </div>
    </aside>
  );
};

export default ChefSidebar;
