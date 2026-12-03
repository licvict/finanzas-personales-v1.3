import React, { useState } from 'react';
import { Trash2, AlertTriangle, Lock, Edit3, Check, X } from 'lucide-react';
import { BLOCKS_META, FREQUENCIES, TERM_OPTIONS, MONTHS } from '../data/initialState';
import {
  toCents,
  fromCents,
  formatUSDFromCents,
  formatBSFromCents,
  formatMoneyByCurrency,
  convertCents,
  calculateProratedBudgetItem,
} from '../utils/financeEngine';

export default function BudgetView({
  activeMonth,
  monthData,
  activeRate,
  budgetSummary,
  onChangeFrequency,
  onAddBudgetItem,
  onUpdateBudgetItem,
  onDeleteBudgetItem,
}) {
  const isClosed = Boolean(monthData?.closed);
  const rateVal = Number(activeRate?.value || 937);

  const [selectedBlock, setSelectedBlock] = useState('fijos');
  const [concept, setConcept] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [currency, setCurrency] = useState('USD'); // Alternar entre $ y Bs.
  const [term, setTerm] = useState('manual');
  const [paymentFrequency, setPaymentFrequency] = useState('mensual');

  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  const hasProration = selectedBlock === 'deudas' || selectedBlock === 'ahorros';
  const rawCents = toCents(amountInput);
  const baseUSDCents = currency === 'BS' ? convertCents(rawCents, 'BS', 'USD', rateVal) : rawCents;

  const previewProration = hasProration
    ? calculateProratedBudgetItem(baseUSDCents, term, paymentFrequency)
    : { periodicCents: baseUSDCents, totalInstallments: 1, isManual: true };

  const handleAdd = (e) => {
    e.preventDefault();
    if (isClosed || !concept.trim() || rawCents <= 0) return;

    onAddBudgetItem({
      block: selectedBlock,
      concept: concept.trim(),
      amountCents: rawCents,
      totalGoalCents: rawCents,
      currency,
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
      currency: item.currency || 'USD',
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
      currency: editDraft.currency,
      term: isProratedBlock ? editDraft.term : 'manual',
      paymentFrequency: isProratedBlock ? editDraft.paymentFrequency : 'mensual',
    });
    setEditingId(null);
  };

  const activeBlockMeta = BLOCKS_META[selectedBlock];
  const currentBlockItems = budgetSummary.enrichedItems.filter((i) => i.block === selectedBlock);
  const currentBlockTotalUSD = budgetSummary.blockTotalsCents[selectedBlock] || 0;

  return (
    <div className="p-4 space-y-3.5">
      {/* Selector de Frecuencia General */}
      <div className="bg-slate-200/80 p-1 rounded-2xl grid grid-cols-3 gap-1">
        {Object.values(FREQUENCIES).map((freq) => {
          const active = (monthData?.frequency || 'mensual') === freq.id;
          return (
            <button
              key={freq.id}
              type="button"
              disabled={isClosed}
              onClick={() => onChangeFrequency(freq.id)}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                active
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 disabled:opacity-50'
              }`}
            >
              {freq.label}
            </button>
          );
        })}
      </div>

      {isClosed && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-xs font-bold text-rose-700 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" /> {MONTHS[activeMonth]} está cerrado (solo lectura).
        </div>
      )}

      {/* Alerta de Exceso sobre Ingreso */}
      {budgetSummary.exceedsIncome && (
        <div className="bg-rose-50 border-2 border-rose-500 rounded-2xl p-3 flex items-start gap-2 text-rose-900 text-xs">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold">Presupuesto excede al ingreso del mes</p>
            <p className="mt-0.5">
              Exceso de <strong>{formatUSDFromCents(budgetSummary.deficitUSDCents)}</strong> (
              {formatBSFromCents(convertCents(budgetSummary.deficitUSDCents, 'USD', 'BS', rateVal))}).
            </p>
          </div>
        </div>
      )}

      {/* 4 Tarjetas de Bloques con % y Monto */}
      <div className="grid grid-cols-2 gap-2.5">
        {Object.values(BLOCKS_META).map((blk) => {
          const isSelected = blk.id === selectedBlock;
          const totalUSD = budgetSummary.blockTotalsCents[blk.id] || 0;
          const pct = budgetSummary.percentages[blk.id] || 0;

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
              className={`bg-white rounded-2xl p-3.5 border text-left transition ${
                isSelected ? blk.activeCardClass : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-xs font-extrabold ${
                    blk.id === 'fijos'
                      ? 'text-indigo-700'
                      : blk.id === 'variables'
                      ? 'text-slate-900'
                      : blk.id === 'deudas'
                      ? 'text-slate-900'
                      : 'text-slate-900'
                  }`}
                >
                  {blk.shortLabel}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                  {pct.toFixed(1)}%
                </span>
              </div>
              <p className="text-base font-extrabold text-slate-900 mt-1.5">
                {formatUSDFromCents(totalUSD)}
              </p>
              <p className="text-[11px] text-slate-400">
                {formatBSFromCents(convertCents(totalUSD, 'USD', 'BS', rateVal))}
              </p>
            </button>
          );
        })}
      </div>

      {/* Formulario Agregar a Bloque Seleccionado */}
      {!isClosed && (
        <form
          onSubmit={handleAdd}
          className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5"
        >
          <p className="text-xs font-extrabold text-slate-800">
            Agregar a {activeBlockMeta.label}
          </p>

          <div className="grid grid-cols-12 gap-2">
            <input
              type="text"
              placeholder="Concepto"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              className="col-span-6 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-slate-900"
              required
            />
            <div className="col-span-6 flex rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                aria-label="Moneda"
                className="px-2 py-2 bg-slate-100 text-xs font-extrabold text-slate-700 border-r border-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="USD">$</option>
                <option value="BS">Bs</option>
              </select>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="Monto"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full px-2.5 py-2 bg-white text-xs font-bold focus:outline-none"
                required
              />
            </div>
          </div>

          {/* Dos listas desplegables independientes en Deudas y Metas de Ahorro */}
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
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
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
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
                  >
                    <option value="semanal">Semanal</option>
                    <option value="quincenal">Quincenal</option>
                    <option value="mensual">Mensual</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-0.5">
            <span className="text-[11px] text-slate-400">
              {rawCents > 0
                ? hasProration && term !== 'manual'
                  ? `Cuota (${previewProration.totalInstallments} pagos): ${formatUSDFromCents(
                      previewProration.periodicCents
                    )}`
                  : `Equivalente: ${formatUSDFromCents(baseUSDCents)}`
                : 'Ingresa un monto para calcular'}
            </span>

            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#0b132b] hover:bg-slate-800 text-white text-xs font-bold transition"
            >
              + Añadir
            </button>
          </div>
        </form>
      )}

      {/* Partidas del Bloque Seleccionado */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            PARTIDAS ({currentBlockItems.length})
          </span>
          <span className="text-xs font-extrabold text-slate-800">
            {formatUSDFromCents(currentBlockTotalUSD)}
          </span>
        </div>

        {currentBlockItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 text-center text-xs text-slate-400">
            No hay partidas registradas en este bloque.
          </div>
        ) : (
          <div className="space-y-2">
            {currentBlockItems.map((item) => {
              const isEditing = editingId === item.id;
              const isProrated = item.block === 'deudas' || item.block === 'ahorros';

              if (isEditing) {
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-2xl border-2 border-slate-900 p-3 space-y-2"
                  >
                    <div className="grid grid-cols-12 gap-1.5">
                      <input
                        type="text"
                        value={editDraft.concept}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, concept: e.target.value })
                        }
                        className="col-span-6 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <select
                        value={editDraft.currency}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, currency: e.target.value })
                        }
                        className="col-span-2 px-1.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
                      >
                        <option value="USD">$</option>
                        <option value="BS">Bs</option>
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        value={editDraft.amount}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, amount: e.target.value })
                        }
                        className="col-span-4 px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
                      />
                    </div>

                    {isProrated && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={editDraft.term}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, term: e.target.value })
                          }
                          className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs"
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
                          className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs disabled:bg-slate-200 disabled:text-slate-400"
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
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-700"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(item)}
                        className="p-1.5 rounded-lg bg-emerald-600 text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{item.concept}</p>
                    <p className="text-[10px] text-slate-500">
                      Original:{' '}
                      {formatMoneyByCurrency(
                        item.totalGoalCents ?? item.amountCents,
                        item.currency || 'USD'
                      )}
                      {isProrated &&
                        ` · ${
                          item.isManual
                            ? 'Manual'
                            : `${item.term}m (${item.totalInstallments} cuotas ${item.paymentFrequency})`
                        }`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-extrabold text-slate-900">
                      {formatUSDFromCents(item.periodicCents)}
                    </span>
                    {!isClosed && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="p-1 text-slate-400 hover:text-slate-800"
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
    </div>
  );
}
