import React, { useState } from 'react';
import { Plus, CheckCircle2, Trash2, TrendingUp } from 'lucide-react';

export default function RatesView({
  rates,
  activeRateId,
  onAddRate,
  onSelectActiveRate,
  onDeleteRate,
}) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsed = parseFloat(value);
    if (!Number.isFinite(parsed) || parsed <= 0 || !date) return;

    onAddRate({
      date,
      value: Math.round((parsed + Number.EPSILON) * 100) / 100,
      note: note.trim() || 'Tasa BCV',
    });

    setValue('');
    setNote('');
  };

  return (
    <div className="p-4 space-y-3.5">
      <div className="bg-[#0b132b] text-white rounded-2xl p-4 space-y-1">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <h1 className="text-base font-extrabold">Tasas BCV</h1>
        </div>
        <p className="text-xs text-slate-400">
          Cada movimiento guarda su tasa (<code className="text-emerald-400">rateAtTx</code>) para
          preservar el historial sin alterar registros previos.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5"
      >
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Fecha
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              required
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Tasa (Bs. / $)
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Ej. 937.00"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
              required
            />
          </div>
        </div>

        <input
          type="text"
          placeholder="Nota opcional (ej. BCV Oficial)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0b132b] hover:bg-slate-800 text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          Guardar y Activar Tasa
        </button>
      </form>

      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">
          HISTORIAL DE TASAS ({rates.length})
        </p>

        {[...rates].reverse().map((r) => {
          const isActive = r.id === activeRateId;
          return (
            <div
              key={r.id}
              onClick={() => onSelectActiveRate(r.id)}
              className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition ${
                isActive
                  ? 'bg-emerald-50/70 border-emerald-500'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-slate-900">
                    Bs. {Number(r.value).toFixed(2)}
                  </span>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" /> Activa
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {r.date} · {r.note}
                </p>
              </div>

              {rates.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteRate(r.id);
                  }}
                  className="p-1.5 text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
