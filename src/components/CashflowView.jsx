import React, { useState } from 'react';
import { Plus, Landmark, Wallet, Edit3, Check, X, Trash2 } from 'lucide-react';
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
  onDeleteAccount,
  onUpdateBaseBalance,
}) {
  const rateVal = activeRate?.value || 50;

  const [accountType, setAccountType] = useState('nacional_bs');
  const [name, setName] = useState('');
  const [platformId, setPlatformId] = useState('zelle');
  const [editingBaseId, setEditingBaseId] = useState(null);
  const [baseInput, setBaseInput] = useState('');

  const handleCreateAccount = (e) => {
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

  // Totales consolidados del mes activo
  let totalUsdCents = 0;
  let totalBsCents = 0;

  accounts.forEach((acc) => {
    const closing = monthAccountBalances?.[acc.id]?.closingCents || 0;
    if (acc.currency === 'USD') {
      totalUsdCents += closing;
    } else {
      totalBsCents += closing;
    }
  });

  const grandTotalUSDCents =
    totalUsdCents + convertCents(totalBsCents, 'BS', 'USD', rateVal);

  return (
    <div className="p-4 space-y-4">
      {/* Tarjeta Consolidada de Liquidez */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[11px] uppercase tracking-wider text-slate-400">
            Flujo de Caja · {MONTHS[activeMonth]}
          </p>
          <span className="text-[11px] text-emerald-400 font-semibold">
            Tasa Bs. {Number(rateVal).toFixed(2)}
          </span>
        </div>

        <div>
          <p className="text-[11px] text-slate-400">Disponibilidad Total Equivalente</p>
          <p className="text-2xl font-extrabold text-white">
            {formatUSDFromCents(grandTotalUSDCents)}
          </p>
          <p className="text-xs text-slate-400">
            {formatBSFromCents(convertCents(grandTotalUSDCents, 'USD', 'BS', rateVal))}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px]">Cuentas en Divisas ($)</span>
            <span className="font-bold text-emerald-400">{formatUSDFromCents(totalUsdCents)}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">Cuentas en Bolívares</span>
            <span className="font-bold text-white">{formatBSFromCents(totalBsCents)}</span>
          </div>
        </div>
      </div>

      {/* Crear Banco Nacional o Monedero */}
      <form
        onSubmit={handleCreateAccount}
        className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5"
      >
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Agregar Banco o Monedero (Inicia en 0,00)
        </h2>

        <select
          value={accountType}
          onChange={(e) => setAccountType(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
        >
          {Object.values(ACCOUNT_TYPES).map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>

        {accountType === 'externo_usd' ? (
          <div className="grid grid-cols-2 gap-2">
            <select
              value={platformId}
              onChange={(e) => setPlatformId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
            >
              {EXTERNAL_PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Alias (opcional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>
        ) : (
          <input
            type="text"
            placeholder={
              accountType === 'nacional_bs'
                ? 'Ej. Banco de Venezuela (Moneda Nacional)'
                : 'Ej. Banco de Venezuela (Moneda Extranjera)'
            }
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
            required
          />
        )}

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          Crear Cuenta (Saldo 0,00)
        </button>
      </form>

      {/* Listado de Cuentas con Arrastre y Saldo Calculado en Tiempo Real */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Cuentas y Saldos en Tiempo Real
        </h3>

        {accounts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center text-xs text-slate-400">
            Aún no has agregado cuentas bancarias ni monederos.
          </div>
        ) : (
          accounts.map((acc) => {
            const bal = monthAccountBalances?.[acc.id] || {
              openingCents: 0,
              deltaCents: 0,
              closingCents: 0,
            };
            const equivCents =
              acc.currency === 'USD'
                ? convertCents(bal.closingCents, 'USD', 'BS', rateVal)
                : convertCents(bal.closingCents, 'BS', 'USD', rateVal);

            const isEditingBase = editingBaseId === acc.id;

            return (
              <div
                key={acc.id}
                className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="p-2 rounded-xl bg-slate-100 text-slate-700 shrink-0">
                      {acc.type === 'externo_usd' ? (
                        <Wallet className="w-4 h-4" />
                      ) : (
                        <Landmark className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{acc.name}</p>
                      <p className="text-[10px] text-slate-500">
                        {ACCOUNT_TYPES[acc.type]?.shortLabel}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-extrabold ${
                        bal.closingCents < 0 ? 'text-rose-600' : 'text-slate-900'
                      }`}
                    >
                      {formatMoneyByCurrency(bal.closingCents, acc.currency)}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      ≈ {formatMoneyByCurrency(equivCents, acc.currency === 'USD' ? 'BS' : 'USD')}
                    </p>
                  </div>
                </div>

                {/* Desglose de arrastre mensual */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
                  <div>
                    <span className="text-slate-400">Saldo inicial mes: </span>
                    <span className="font-semibold">
                      {formatMoneyByCurrency(bal.openingCents, acc.currency)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400">Flujo mes: </span>
                    <span
                      className={`font-semibold ${
                        bal.deltaCents >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {bal.deltaCents >= 0 ? '+' : ''}
                      {formatMoneyByCurrency(bal.deltaCents, acc.currency)}
                    </span>
                  </div>
                </div>

                {/* Ajuste puntual de saldo base (Enero) y eliminación */}
                <div className="flex items-center justify-between pt-1">
                  {isEditingBase ? (
                    <div className="flex items-center gap-1.5 w-full">
                      <span className="text-[10px] text-slate-500">Base Enero:</span>
                      <input
                        type="number"
                        step="0.01"
                        value={baseInput}
                        onChange={(e) => setBaseInput(e.target.value)}
                        className="w-24 px-2 py-1 text-xs font-bold border border-slate-300 rounded"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateBaseBalance(acc.id, toCents(baseInput));
                          setEditingBaseId(null);
                        }}
                        className="p-1 rounded bg-emerald-600 text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingBaseId(null)}
                        className="p-1 rounded bg-slate-200 text-slate-700"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBaseId(acc.id);
                          setBaseInput(fromCents(baseBalancesCents?.[acc.id] || 0).toFixed(2));
                        }}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800"
                      >
                        <Edit3 className="w-3 h-3" /> Ajustar base inicial
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAccount(acc.id)}
                        className="inline-flex items-center gap-1 text-[11px] text-rose-500 hover:text-rose-700"
                      >
                        <Trash2 className="w-3 h-3" /> Eliminar
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
