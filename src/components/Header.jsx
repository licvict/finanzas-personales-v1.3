import React, { useState } from 'react';
import { Pencil, RefreshCw, Check, Lock } from 'lucide-react';
import { MONTHS_SHORT } from '../data/initialState';

export default function Header({
  activeYear,
  availableYears,
  onSelectYear,
  activeMonth,
  onSelectMonth,
  monthsData,
  activeRate,
  onQuickUpdateRate,
  onNavigateRates,
}) {
  const [editingRate, setEditingRate] = useState(false);
  const [rateInput, setRateInput] = useState(
    Number(activeRate?.value || 937).toFixed(2)
  );

  const handleSaveRate = (e) => {
    e.preventDefault();
    const parsed = parseFloat(rateInput);
    if (Number.isFinite(parsed) && parsed > 0) {
      onQuickUpdateRate(parsed);
      setEditingRate(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#0b132b] text-white shadow-md">
      {/* Barra superior: FINANZAS VE + Selector Año + BCV */}
      <div className="flex items-center justify-between px-3.5 pt-3 pb-2.5 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-black tracking-wider text-emerald-400 uppercase truncate">
            FINANZAS VE
          </span>
          <select
            value={activeYear}
            onChange={(e) => onSelectYear(Number(e.target.value))}
            aria-label="Seleccionar año"
            className="bg-[#1c2541] text-white text-xs font-bold px-2.5 py-1 rounded-lg border border-slate-700 focus:outline-none cursor-pointer"
          >
            {availableYears.map((y) => (
              <option key={y} value={y} className="bg-[#0b132b] text-white">
                {y}
              </option>
            ))}
          </select>
        </div>

        {/* Píldora Tasa BCV con lápiz editar y botón actualizar */}
        {editingRate ? (
          <form onSubmit={handleSaveRate} className="flex items-center gap-1">
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={rateInput}
              onChange={(e) => setRateInput(e.target.value)}
              className="w-20 px-2 py-1 text-xs font-bold text-slate-900 bg-white rounded-lg focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="p-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
              title="Guardar tasa"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-2 bg-[#1c2541] px-2.5 py-1 rounded-xl border border-slate-700/80">
            <span className="text-[10px] font-bold text-slate-300 uppercase">BCV</span>
            <span className="text-xs font-extrabold text-emerald-400">
              Bs. {Number(activeRate?.value || 0).toFixed(2)}
            </span>
            <button
              type="button"
              onClick={() => {
                setRateInput(Number(activeRate?.value || 937).toFixed(2));
                setEditingRate(true);
              }}
              className="text-slate-300 hover:text-white p-0.5"
              title="Editar tasa BCV"
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={onNavigateRates}
              className="text-slate-300 hover:text-emerald-400 p-0.5"
              title="Historial y actualización de tasas BCV"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* Cinta horizontal de meses */}
      <div className="flex items-center gap-1.5 px-3 pb-2.5 overflow-x-auto no-scrollbar">
        {MONTHS_SHORT.map((shortName, idx) => {
          const isSelected = idx === activeMonth;
          const isClosed = Boolean(monthsData?.[idx]?.closed);
          return (
            <button
              key={shortName}
              type="button"
              onClick={() => onSelectMonth(idx)}
              className={`shrink-0 flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold transition ${
                isSelected
                  ? 'bg-[#1f4068] text-white ring-1 ring-sky-400/50'
                  : 'bg-[#16213e] text-slate-300 hover:bg-[#1f4068]/60'
              }`}
            >
              <span>{shortName}</span>
              {isClosed && <Lock className="w-2.5 h-2.5 text-rose-400" />}
            </button>
          );
        })}
      </div>
    </header>
  );
}
