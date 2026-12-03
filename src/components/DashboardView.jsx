import React from 'react';
import { BLOCKS_META } from '../data/initialState';
import {
  formatUSDFromCents,
  formatBSFromCents,
  convertCents,
} from '../utils/financeEngine';

export default function DashboardView({
  activeMonth,
  accounts,
  activeRate,
  monthAccountBalances,
  budgetSummary,
  txSummary,
  yearMonthsData,
}) {
  const rateVal = Number(activeRate?.value || 937);

  // Liquidez total en bancos/monederos del mes activo
  let totalBanksUSDCents = 0;
  accounts.forEach((acc) => {
    const closing = monthAccountBalances?.[acc.id]?.closingCents || 0;
    totalBanksUSDCents +=
      acc.currency === 'USD' ? closing : convertCents(closing, 'BS', 'USD', rateVal);
  });

  // Compromisos pendientes del período: fijos + cuotas de deuda pendientes (y ahorros comprometidos)
  const pendingFixedAndDebtUSDCents = ['fijos', 'deudas'].reduce((sum, blk) => {
    const budgeted = budgetSummary.blockTotalsCents[blk] || 0;
    const executed = txSummary.executedByBlockUSDCents[blk] || 0;
    return sum + Math.max(0, budgeted - executed);
  }, 0);

  const availableRealUSDCents = totalBanksUSDCents - pendingFixedAndDebtUSDCents;

  // Avance acumulado de deudas saldadas y ahorro acumulado
  let totalDebtGoalUSDCents = 0;
  let totalSavingsGoalUSDCents = 0;

  budgetSummary.enrichedItems.forEach((item) => {
    const rawGoal = item.totalGoalCents ?? item.periodicCents;
    const goalUSD =
      item.currency === 'BS' ? convertCents(rawGoal, 'BS', 'USD', rateVal) : rawGoal;
    if (item.block === 'deudas') totalDebtGoalUSDCents += goalUSD;
    if (item.block === 'ahorros') totalSavingsGoalUSDCents += goalUSD;
  });

  let paidDebtUSDCents = 0;
  let savedAmountUSDCents = 0;

  for (let m = 0; m <= activeMonth; m++) {
    const txs = yearMonthsData?.[m]?.transactions || [];
    txs.forEach((tx) => {
      if (tx.type === 'expense') {
        const rate = tx.rateAtTx || rateVal;
        const totalOut = (tx.amountCents || 0) + (tx.feeCents || 0);
        const usd = tx.currency === 'USD' ? totalOut : convertCents(totalOut, 'BS', 'USD', rate);
        if (tx.block === 'deudas') paidDebtUSDCents += usd;
        if (tx.block === 'ahorros') savedAmountUSDCents += usd;
      }
    });
  }

  const debtPct =
    totalDebtGoalUSDCents > 0
      ? Math.min(100, Math.round((paidDebtUSDCents / totalDebtGoalUSDCents) * 100))
      : 0;
  const savingsPct =
    totalSavingsGoalUSDCents > 0
      ? Math.min(100, Math.round((savedAmountUSDCents / totalSavingsGoalUSDCents) * 100))
      : 0;

  return (
    <div className="p-4 space-y-3.5">
      {/* Tarjeta Verde Principal: Disponible Real para Gastar */}
      <div className="bg-[#059669] text-white rounded-2xl p-4 shadow-sm space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-100">
          DISPONIBLE REAL PARA GASTAR
        </p>
        <p className="text-2xl font-extrabold">
          {formatUSDFromCents(availableRealUSDCents)}
        </p>
        <p className="text-xs text-emerald-100">
          {formatBSFromCents(convertCents(availableRealUSDCents, 'USD', 'BS', rateVal))}
        </p>
        <p className="text-[11px] text-emerald-100/90 pt-1">
          Bancos ({formatUSDFromCents(totalBanksUSDCents)}) menos fijos y cuotas de deuda
          pendientes ({formatUSDFromCents(pendingFixedAndDebtUSDCents)}).
        </p>
      </div>

      {/* Presupuesto vs. Ejecutado (Mes) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          PRESUPUESTO VS. EJECUTADO (MES)
        </h2>

        {Object.values(BLOCKS_META).map((blk) => {
          const cap = budgetSummary.blockTotalsCents[blk.id] || 0;
          const exec = txSummary.executedByBlockUSDCents[blk.id] || 0;
          const pct = cap > 0 ? Math.min(100, (exec / cap) * 100) : 0;

          return (
            <div key={blk.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800">{blk.label}</span>
                <span className="font-semibold text-slate-600">
                  {formatUSDFromCents(exec)} / {formatUSDFromCents(cap)}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${blk.barClass} transition-all`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Avance de Deudas Saldadas */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-rose-600 text-[11px]">
            AVANCE DE DEUDAS SALDADAS
          </span>
          <span className="font-extrabold text-rose-600">{debtPct}%</span>
        </div>
        <div className="w-full h-2.5 bg-rose-50 rounded-full overflow-hidden">
          <div
            className="h-full bg-rose-500 transition-all"
            style={{ width: `${debtPct}%` }}
          />
        </div>
        <p className="text-xs text-slate-500">
          Abonado: {formatUSDFromCents(paidDebtUSDCents)} de{' '}
          {formatUSDFromCents(totalDebtGoalUSDCents)}
        </p>
      </div>

      {/* Ahorro Acumulado */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-emerald-700 text-[11px]">
            AHORRO ACUMULADO
          </span>
          <span className="font-extrabold text-emerald-700">{savingsPct}%</span>
        </div>
        <div className="w-full h-2.5 bg-emerald-50 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 transition-all"
            style={{ width: `${savingsPct}%` }}
          />
        </div>
        <p className="text-xs text-slate-500">
          Ahorrado: {formatUSDFromCents(savedAmountUSDCents)} de{' '}
          {formatUSDFromCents(totalSavingsGoalUSDCents)}
        </p>
      </div>
    </div>
  );
}
