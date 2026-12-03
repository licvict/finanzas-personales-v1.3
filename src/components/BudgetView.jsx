import React, { useState } from 'react';
import { Plus, Trash2, AlertTriangle, Lock, Edit3, Check, X } from 'lucide-react';
import { BLOCKS_META, FREQUENCIES, TERM_OPTIONS, MONTHS } from '../data/initialState';
import {
  toCents,
  fromCents,
  formatUSDFromCents,
  formatBSFromCents,
  convertCents,
  calculateProratedBudgetItem,
} from '../utils/financeEngine';

export default function BudgetView({
  activeMonth,
  monthData,
  activeRate,
  budgetSummary,
  totalIncomeUSDCents,
  onChangeFrequency,
  onAddBudgetItem,
  onUpdateBudgetItem,
  onDeleteBudgetItem,
}) {
  const isClosed = Boolean(monthData?.closed);
  const rateVal = activeRate?.value || 50;

  const [selectedBlock, setSelectedBlock] = useState('fijos');
  const [concept, setConcept] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [term, setTerm] = useState('manual');
  const [paymentFrequency, setPaymentFrequency] = useState('mensual');

  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  const hasProration = selectedBlock === 'deudas' || selectedBlock === 'ahorros';
  const previewAmountCents = toCents(amountInput);
  const previewProration = hasProration
    ? calculateProratedBudgetItem(previewAmountCents, term, paymentFrequency)
    : { periodicCents: previewAmountCents, totalInstallments: 1, isManual: true };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isClosed) return;
    if (!concept.trim() || previewAmountCents <= 0) return;

    onAddBudgetItem({
      block: selectedBlock,
      concept: concept.trim(),
      amountCents: previewAmountCents,
      totalGoalCents: previewAmountCents,
      term: hasProration ? term : 'manual',
      paymentFrequency: hasProration ? paymentFrequency : 'mensual',
    });

    setConcept('');
    setAmountInput('');
    setTerm('manual');
    setPaymentFrequency('mensual');
  };

  const startEdit = (item) => {
    if (isClosed) return;
    setEditingId(item.id);
    setEditDraft({
      concept: item.concept,
      amount: fromCents(item.totalGoalCents ?? item.amountCents).toFixed(2),
      term: item.term || 'manual',
      paymentFrequency: item.paymentFrequency || 'mensual',
    });
  };

  const saveEdit = (item) => {
    const newCents = toCents(editDraft.amount);
    if (!editDraft.concept.trim() || newCents <= 0) return;
    const isProratedBlock = item.block === 'deudas' || item.block === 'ahorros';

    onUpdateBudgetItem(item.id, {
      concept: editDraft.concept.trim(),
      amountCents: newCents,
      totalGoalCents: newCents,
      term: isProratedBlock ? editDraft.term : 'manual',
      paymentFrequency: isProratedBlock ? editDraft.paymentFrequency : 'mensual',
    });
    setEditingId(null);
  };

  return (
    <div className="p-4 space-y-4">
      {/* Encabezado y Selector de Frecuencia General */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-extrabold text-slate-900">
              Presupuesto · {MONTHS[activeMonth]}
            </h1>
            <p className="text-[11px] text-slate-500">Distribución en 4 bloques fundamentales</p>
          </div>
          {isClosed && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
              <Lock className="w-3 h-3" /> Cerrado
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
          {Object.values(FREQUENCIES).map((freq) => {
            const active = (monthData?.frequency || 'mensual') === freq.id;
            return (
              <button
                key={freq.id}
                type="button"
                disabled={isClosed}
                onClick={() => onChangeFrequency(freq.id)}
                className={`py-1.5 rounded-lg text-xs font-bold transition ${
                  active
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 disabled:opacity-50'
                }`}
              >
                {freq.label}
              </button>
            );
          })}
        </div>

        {/* Resumen Ingreso vs Presupuestado */}
        <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
          <div>
            <span className="text-slate-500 block text-[11px]">Ingreso del mes</span>
            <span className="font-bold text-emerald-700">
              {formatUSDFromCents(totalIncomeUSDCents)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block text-[11px]">Total Presupuestado</span>
            <span className="font-bold text-slate-900">
              {formatUSDFromCents(budgetSummary.totalBudgetedUSDCents)}
            </span>
          </div>
        </div>
      </div>

      {/* Alerta de Exceso sobre Ingreso */}
      {budgetSummary.exceedsIncome && (
        <div className="bg-rose-50 border-2 border-rose-500 rounded-2xl p-3 flex items-start gap-2.5 text-rose-900">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-extrabold">Presupuesto excede al ingreso registrado</p>
            <p className="mt-0.5 text-rose-800">
              Déficit de <strong>{formatUSDFromCents(budgetSummary.deficitUSDCents)}</strong> (
              {formatBSFromCents(convertCents(budgetSummary.deficitUSDCents, 'USD', 'BS', rateVal))}
              ). Ajusta montos o plazos en los bloques.
            </p>
          </div>
        </div>
      )}

      {/* Formulario de Nueva Partida */}
      {!isClosed && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3"
        >
          <div className="grid grid-cols-4 gap-1">
            {Object.values(BLOCKS_META).map((blk) => {
              const active = selectedBlock === blk.id;
              return (
                <button
                  key={blk.id}
                  type="button"
                  onClick={() => {
                    setSelectedBlock(blk.id);
                    if (blk.id !== 'deudas' && blk.id !== 'ahorros') {
                      setTerm('manual');
                    }
                  }}
                  className={`py-1.5 px-1 rounded-lg text-[11px] font-bold border transition ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {blk.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="Concepto (ej. Alquiler)"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              className="col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-slate-900"
              required
            />
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder="Monto $"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="col-span-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold focus:outline-none focus:border-slate-900"
              required
            />
          </div>

          {/* Dos listas desplegables independientes para Deudas y Metas de Ahorro */}
          {hasProration && (
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Plazo
                  </label>
                  <select
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold focus:outline-none"
                  >
                    {TERM_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Frecuencia de pago
                  </label>
                  <select
                    value={paymentFrequency}
                    onChange={(e) => setPaymentFrequency(e.target.value)}
                    disabled={term === 'manual'}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold focus:outline-none disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
                  >
                    <option value="semanal">Semanal</option>
                    <option value="quincenal">Quincenal</option>
                    <option value="mensual">Mensual</option>
                  </select>
                </div>
              </div>

              {previewAmountCents > 0 && (
                <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-200">
                  <span>
                    {term === 'manual'
                      ? 'Monto directo sin prorrateo'
                      : `${previewProration.totalInstallments} cuotas (${paymentFrequency})`}
                  </span>
                  <span className="font-bold text-slate-900">
                    Cuota: {formatUSDFromCents(previewProration.periodicCents)}
                  </span>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
          >
            <Plus className="w-4 h-4" />
            Agregar a {BLOCKS_META[selectedBlock].label}
          </button>
        </form>
      )}

      {/* Listado de los 4 Bloques */}
      <div className="space-y-3">
        {Object.values(BLOCKS_META).map((blk) => {
          const blockItems = budgetSummary.enrichedItems.filter((i) => i.block === blk.id);
          const blockTotal = budgetSummary.blockTotalsCents[blk.id] || 0;
          const pct = budgetSummary.percentages[blk.id] || 0;

          return (
            <div key={blk.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${blk.badgeClass}`}>
                    {blk.label}
                  </span>
                  <span className="text-xs font-extrabold text-slate-700">{pct}%</span>
                </div>
                <div className="text-right">
                  <span className="text-xs font-extrabold text-slate-900 block">
                    {formatUSDFromCents(blockTotal)}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {formatBSFromCents(convertCents(blockTotal, 'USD', 'BS', rateVal))}
                  </span>
                </div>
              </div>

              {/* Barra porcentual */}
              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${blk.barClass} transition-all`}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>

              {/* Partidas del bloque */}
              {blockItems.length === 0 ? (
                <p className="text-[11px] text-slate-400 italic py-1">
                  Sin partidas registradas en este bloque.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {blockItems.map((item) => {
                    const isEditing = editingId === item.id;
                    const isProrated = item.block === 'deudas' || item.block === 'ahorros';

                    if (isEditing) {
                      return (
                        <div key={item.id} className="py-2.5 space-y-2 bg-slate-50 p-2 rounded-xl my-1">
                          <div className="grid grid-cols-3 gap-1.5">
                            <input
                              type="text"
                              value={editDraft.concept}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, concept: e.target.value })
                              }
                              className="col-span-2 px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                            />
                            <input
                              type="number"
                              step="0.01"
                              value={editDraft.amount}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, amount: e.target.value })
                              }
                              className="col-span-1 px-2 py-1 text-xs font-bold border border-slate-300 rounded bg-white"
                            />
                          </div>

                          {isProrated && (
                            <div className="grid grid-cols-2 gap-1.5">
                              <select
                                value={editDraft.term}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, term: e.target.value })
                                }
                                className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                              >
                                {TERM_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={editDraft.paymentFrequency}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, paymentFrequency: e.target.value })
                                }
                                disabled={editDraft.term === 'manual'}
                                className="px-2 py-1 text-xs border border-slate-300 rounded bg-white disabled:bg-slate-200 disabled:text-slate-400"
                              >
                                <option value="semanal">Semanal</option>
                                <option value="quincenal">Quincenal</option>
                                <option value="mensual">Mensual</option>
                              </select>
                            </div>
                          )}

                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1.5 rounded bg-slate-200 text-slate-700"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => saveEdit(item)}
                              className="p-1.5 rounded bg-emerald-600 text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-slate-800 truncate">
                            {item.concept}
                          </p>
                          {isProrated && (
                            <p className="text-[10px] text-slate-500">
                              Total: {formatUSDFromCents(item.totalGoalCents)} ·{' '}
                              {item.isManual
                                ? 'Manual'
                                : `${item.term}m (${item.totalInstallments} cuotas ${item.paymentFrequency})`}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs font-bold text-slate-900">
                            {formatUSDFromCents(item.periodicCents)}
                          </span>
                          {!isClosed && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEdit(item)}
                                className="p-1 text-slate-400 hover:text-slate-700"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteBudgetItem(item.id)}
                                className="p-1 text-slate-400 hover:text-rose-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
