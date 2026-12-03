import React from 'react';
import { Home, PieChart, Receipt, Wallet, BarChart3, RefreshCw } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'budget', label: 'Presupuesto', icon: PieChart },
  { id: 'register', label: 'Registro', icon: Receipt },
  { id: 'cashflow', label: 'Flujo Caja', icon: Wallet },
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'rates', label: 'Tasas', icon: RefreshCw },
];

export default function BottomNav({ activeTab, onSelectTab }) {
  return (
    <nav className="sticky bottom-0 z-30 bg-white border-t border-slate-200 px-1 py-1.5 shadow-[0_-2px_10px_rgba(0,0,0,0.04)]">
      <div className="grid grid-cols-6 gap-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg transition ${
                isActive
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="text-[10px] leading-tight truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
