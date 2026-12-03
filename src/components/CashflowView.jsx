import React, { useState } from 'react';
import { Landmark, Plus, Pencil, Check, X } from 'lucide-react';
import { ACCOUNT_TYPES, EXTERNAL_PLATFORMS, MONTHS } from '../data/initialState';
import {
  toCents,
  fromCents,
  formatUSDFromCents,
  formatBSFromCents,
  formatMoneyByCurrency,
  convertCents,
} from '../utils/financeEngine';

export default function CashflowView({
  activeMonth,
  accounts,
  activeRate,
  monthAccountBalances,
  baseBalancesCents,
  onAddAccount,
  onUpdateBaseBalance,
}) {
  const rateVal = Number(activeRate?.value || 937);

  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState('nacional_bs');
  const [platformId, setPlatformId] = useState('binance');
  const [editingBaseId, setEditingBaseId] = useState(null);
  const [baseInput, setBaseInput] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    let finalName = name.trim();
    let defaultFeePercent = 0;

    if (accountType === 'externo_usd') {
      const plat = EXTERNAL_PLATFORMS.find((p) => p.id === platformId);
      if (!finalName) finalName = plat?.label || 'Monedero';
      defaultFeePercent = plat?.defaultFeePercent || 0;
    } else if (!finalName) {
      return;
    }

    onAddAccount({
      name: finalName,
      type: accountType,
      currency: ACCOUNT_TYPES[accountType].currency,
      platformId: accountType === 'externo_usd' ? platformId : null,
      defaultFeePercent,
    });

    setName('');
  };

  // Liquidez total consolidada del mes activo en USD y Bs.
  let totalLiquidityUSDCents = 0;
  accounts.forEach((acc) => {
    const closing = monthAccountBalances?.[acc.id]?.closingCents || 0;
    totalLiquidityUSDCents +=
      acc.currency === 'USD' ? closing : convertCents(closing, 'BS', 'USD', rateVal);
  });

  return (
    <div className="p-4 space-y-3.5">
      {/* Tarjeta Oscura: Liquidez Total Consolidada */}
      <div className="bg-[#0b132b] text-white rounded-2xl p-4 space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          LIQUIDEZ TOTAL CONSOLIDADA · {MONTHS[activeMonth].toUpperCase()}
        </p>
        <p className="text-2xl font-extrabold text-emerald-400">
          {formatUSDFromCents(totalLiquidityUSDCents)}
        </p>
        <p className="text-xs text-slate-400">
          {formatBSFromCents(convertCents(totalLiquidityUSDCents, 'USD', 'BS', rateVal))}
        </p>
      </div>

      {/* Lista de Cuentas con Saldo en Tiempo Real y Arrastre en Cadena */}
      <div className="space-y-2.5">
        {accounts.map((acc) => {
          const bal = monthAccountBalances?.[acc.id] || {
            openingCents: 0,
            deltaCents: 0,
            closingCents: 0,
          };
          const equivCents =
            acc.currency === 'USD'
              ? convertCents(bal.closingCents, 'USD', 'BS', rateVal)
              : convertCents(bal.closingCents, 'BS', 'USD', rateVal);

          const isEditing = editingBaseId === acc.id;

          return (
            <div
              key={acc.id}
              className="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <Landmark className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">{acc.name}</p>
                  <p className="text-[11px] text-slate-400">
                    Equiv:{' '}
                    {formatMoneyByCurrency(
                      equivCents,
                      acc.currency === 'USD' ? 'BS' : 'USD'
                    )}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0 space-y-1">
                <p className="text-xs font-extrabold text-slate-900">
                  {formatMoneyByCurrency(bal.closingCents, acc.currency)}
                </p>

                {isEditing ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.01"
                      value={baseInput}
                      onChange={(e) => setBaseInput(e.target.value)}
                      className="w-20 px-1.5 py-0.5 text-xs font-bold border border-slate-300 rounded"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateBaseBalance(acc.id, toCents(baseInput));
                        setEditingBaseId(null);
                      }}
                      className="p-1 bg-emerald-600 text-white rounded"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingBaseId(null)}
                      className="p-1 bg-slate-200 text-slate-700 rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBaseId(acc.id);
                      setBaseInput(fromCents(baseBalancesCents?.[acc.id] || 0).toFixed(2));
                    }}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-700"
                  >
                    <Pencil className="w-2.5 h-2.5" /> Ajustar saldo
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Agregar Banco o Monedero (Inicia en 0.00) */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5"
      >
        <p className="text-xs font-extrabold text-slate-800">Agregar Banco o Monedero</p>

        <input
          type="text"
          placeholder="Ej. Provincial (0108) o Binance"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none"
          required={accountType !== 'externo_usd'}
        />

        <div className="grid grid-cols-12 gap-2 items-center">
          <select
            value={accountType}
            onChange={(e) => setAccountType(e.target.value)}
            className="col-span-6 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold truncate"
          >
            {Object.values(ACCOUNT_TYPES).map((t) => (
              <option key={t.id} value={t.id}>
                {t.shortLabel}
              </option>
            ))}
          </select>

          {accountType === 'externo_usd' ? (
            <select
              value={platformId}
              onChange={(e) => setPlatformId(e.target.value)}
              className="col-span-4 px-2 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
            >
              {EXTERNAL_PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          ) : (
            <div className="col-span-4 px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-400">
              Saldo 0,00
            </div>
          )}

          <button
            type="submit"
            className="col-span-2 h-9 rounded-xl bg-[#0b132b] hover:bg-slate-800 text-white flex items-center justify-center"
            title="Agregar cuenta"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
