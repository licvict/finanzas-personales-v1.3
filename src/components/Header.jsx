import React, { useState } from 'react';
import { Calendar, Lock, RefreshCw, Check, PlusCircle } from 'lucide-react';
import { MONTHS } from '../data/initialState';

export default function Header({
  activeYear,
  availableYears,
  onSelectYear,
  onCreateNewYear,
  activeMonth,
  onSelectMonth,
  monthsData,
  activeRate,
  onQuickUpdateRate,
  onNavigateRates,
}) {
  const [editingRate, setEditingRate] = useState(false);
  const [rateInput, setRateInput] = useState(activeRate?.value?.toString() || '50.00');

  const handleSaveRate = (e) => {
    e.preventDefault();
    const parsed = parseFloat(rateInput);
    if (Number.isFinite(parsed) && parsed > 0) {
      onQuickUpdateRate(parsed);
      setEditingRate(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-slate-900 text-white shadow-md">
      {/* Fila superior: Marca, Selector de Año y Tasa BCV */}
      <div className="flex items-center justify-between px-3.5 pt-3 pb-2 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700">
            <Calendar className="w-3.5 h-3.5 text-emerald-400" />
            <select
              value={activeYear}
              onChange={(e) => onSelectYear(Number(e.target.value))}
              aria-label="Seleccionar año"
              className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
            >
              {availableYears.map((y) => (
                <option key={y} value={y} className="bg-slate-900 text-white">
                  {y}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={onCreateNewYear}
            title="Agregar año"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
          >
            <PlusCircle className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Indicador / Editor rápido de Tasa BCV */}
        {editingRate ? (
          <form onSubmit={handleSaveRate} className="flex items-center gap-1">
            <span className="text-[11px] text-slate-400">Bs.</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={rateInput}
              onChange={(e) => setRateInput(e.target.value)}
              className="w-20 px-2 py-1 text-xs font-bold text-slate-900 bg-white rounded focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="p-1 bg-emerald-500 hover:bg-emerald-600 text-slate-950 rounded"
              title="Guardar tasa"
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setRateInput(activeRate?.value?.toString() || '50.00');
                setEditingRate(true);
              }}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 rounded-lg border border-slate-700 transition"
              title="Edición rápida de Tasa BCV"
            >
              <span className="text-[10px] uppercase tracking-wider text-slate-400">BCV</span>
              <span className="text-xs font-bold text-emerald-400">
                Bs. {Number(activeRate?.value || 0).toFixed(2)}
              </span>
            </button>
            <button
              type="button"
              onClick={onNavigateRates}
              className="p-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 text-slate-300"
              title="Historial de tasas BCV"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Cinta deslizante horizontal de los 12 meses */}
      <div className="flex items-center gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar bg-slate-950/60">
        {MONTHS.map((name, idx) => {
          const isSelected = idx === activeMonth;
          const isClosed = monthsData?.[idx]?.closed;
          return (
            <button
              key={name}
              type="button"
              onClick={() => onSelectMonth(idx)}
              className={`shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                isSelected
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : isClosed
                  ? 'bg-slate-800/80 text-slate-400 border border-slate-700'
                  : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <span>{name.slice(0, 3)}</span>
              {isClosed && <Lock className="w-3 h-3 text-rose-400" />}
            </button>
          );
        })}
      </div>
    </header>
  );
}
