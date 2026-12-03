import React from 'react';
import { Wallet, ShieldCheck, TrendingDown, PiggyBank } from 'lucide-react';
import { BLOCKS_META, MONTHS } from '../data/initialState';
import {
  formatUSDFromCents,
  formatBSFromCents,
  convertCents,
} from '../utils/financeEngine';

export default function DashboardView({
  activeYear,
  activeMonth,
  accounts,
  activeRate,
  monthAccountBalances,
  budgetSummary,
  txSummary,
  yearMonthsData,
}) {
  const rateVal = activeRate?.value || 50;

  // 1. Liquidez Total en Bancos y Monederos (Mes Activo)
  let totalLiquidityUSDCents = 0;
  accounts.forEach((acc) => {
    const closing = monthAccountBalances?.[acc.id]?.closingCents || 0;
    totalLiquidityUSDCents +=
      acc.currency === 'USD' ? closing : convertCents(closing, 'BS', 'USD', rateVal);
  });

  // 2. Compromisos pendientes del período (Fijos + Deudas + Ahorros presupuestados no ejecutados aún)
  const pendingCommitmentsUSDCents = ['fijos', 'deudas', 'ahorros'].reduce((sum, blk) => {
    const budgeted = budgetSummary.blockTotalsCents[blk] || 0;
    const executed = txSummary.executedByBlockUSDCents[blk] || 0;
    return sum + Math.max(0, budgeted - executed);
  }, 0);

  // 3. Dinero Disponible Real para Gastar
  const realAvailableToSpendUSDCents = totalLiquidityUSDCents - pendingCommitmentsUSDCents;

  // 4. Progreso Acumulado Anual de Deudas Saldadas y Ahorro Acumulado
  let totalDebtGoalUSDCents = 0;
  let totalSavingsGoalUSDCents = 0;

  budgetSummary.enrichedItems.forEach((item) => {
    if (item.block === 'deudas') totalDebtGoalUSDCents += item.totalGoalCents || item.periodicCents;
    if (item.block === 'ahorros')
      totalSavingsGoalUSDCents += item.totalGoalCents || item.periodicCents;
  });

  let cumulativeDebtPaidUSDCents = 0;
  let cumulativeSavingsDoneUSDCents = 0;

  for (let m = 0; m <= activeMonth; m++) {
    const txs = yearMonthsData?.[m]?.transactions || [];
    txs.forEach((tx) => {
      if (tx.type === 'expense') {
        const rate = tx.rateAtTx || rateVal;
        const totalOut = (tx.amountCents || 0) + (tx.feeCents || 0);
        const usd = tx.currency === 'USD' ? totalOut : convertCents(totalOut, 'BS', 'USD', rate);
        if (tx.block === 'deudas') cumulativeDebtPaidUSDCents += usd;
        if (tx.block === 'ahorros') cumulativeSavingsDoneUSDCents += usd;
      }
    });
  }

  const debtPct =
    totalDebtGoalUSDCents > 0
      ? Math.min(100, Math.round((cumulativeDebtPaidUSDCents / totalDebtGoalUSDCents) * 100))
      : 0;
  const savingsPct =
    totalSavingsGoalUSDCents > 0
      ? Math.min(100, Math.round((cumulativeSavingsDoneUSDCents / totalSavingsGoalUSDCents) * 100))
      : 0;

  return (
    <div className="p-4 space-y-4">
      {/* Tarjeta Principal: Dinero Disponible Real para Gastar */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] uppercase tracking-wider text-slate-400">
            Dashboard · {MONTHS[activeMonth]} {activeYear}
          </span>
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
        </div>

        <div>
          <p className="text-xs text-slate-400">Dinero Disponible Real para Gastar</p>
          <p
            className={`text-2xl font-extrabold mt-0.5 ${
              realAvailableToSpendUSDCents < 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {formatUSDFromCents(realAvailableToSpendUSDCents)}
          </p>
          <p className="text-xs text-slate-400">
            {formatBSFromCents(convertCents(realAvailableToSpendUSDCents, 'USD', 'BS', rateVal))}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs">
          <div className="bg-slate-800/80 p-2.5 rounded-xl">
            <span className="text-[10px] text-slate-400 flex items-center gap-1">
              <Wallet className="w-3 h-3" /> Liquidez en Bancos
            </span>
            <span className="font-bold text-white block mt-0.5">
              {formatUSDFromCents(totalLiquidityUSDCents)}
            </span>
          </div>
          <div className="bg-slate-800/80 p-2.5 rounded-xl">
            <span className="text-[10px] text-slate-400">Compromisos Pendientes</span>
            <span className="font-bold text-amber-400 block mt-0.5">
              -{formatUSDFromCents(pendingCommitmentsUSDCents)}
            </span>
          </div>
        </div>
      </div>

      {/* Semáforo de Ejecución por Bloque */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Semáforo de Ejecución por Bloque
        </h2>

        {Object.values(BLOCKS_META).map((blk) => {
          const cap = budgetSummary.blockTotalsCents[blk.id] || 0;
          const exec = txSummary.executedByBlockUSDCents[blk.id] || 0;
          const ratio = cap > 0 ? Math.round((exec / cap) * 100) : exec > 0 ? 100 : 0;

          let statusColor = 'bg-emerald-500';
          let badgeText = 'En control';
          let badgeStyle = 'bg-emerald-100 text-emerald-800';

          if (ratio >= 100 && cap > 0) {
            statusColor = 'bg-rose-600';
            badgeText = 'Excedido';
            badgeStyle = 'bg-rose-100 text-rose-800';
          } else if (ratio >= 80 && cap > 0) {
            statusColor = 'bg-amber-500';
            badgeText = 'Alerta 80%+';
            badgeStyle = 'bg-amber-100 text-amber-800';
          }

          return (
            <div key={blk.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-800">{blk.label}</span>
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${badgeStyle}`}>
                    {badgeText}
                  </span>
                </div>
                <span className="font-bold text-slate-700">
                  {formatUSDFromCents(exec)} / {formatUSDFromCents(cap)}
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${statusColor} transition-all`}
                  style={{ width: `${Math.min(100, ratio)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Barras de Progreso Acumulado: Deudas Saldadas y Ahorro Acumulado */}
      <div className="grid grid-cols-1 gap-2.5">
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4 text-rose-600" />
              <span className="text-xs font-bold text-slate-800">Deudas Saldadas (Acumulado)</span>
            </div>
            <span className="text-xs font-extrabold text-rose-600">{debtPct}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-rose-600 transition-all"
              style={{ width: `${debtPct}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Pagado hasta {MONTHS[activeMonth]}:{' '}
            <strong className="text-slate-800">
              {formatUSDFromCents(cumulativeDebtPaidUSDCents)}
            </strong>{' '}
            de {formatUSDFromCents(totalDebtGoalUSDCents)}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <PiggyBank className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-bold text-slate-800">Ahorro Acumulado</span>
            </div>
            <span className="text-xs font-extrabold text-emerald-600">{savingsPct}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all"
              style={{ width: `${savingsPct}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Ahorrado hasta {MONTHS[activeMonth]}:{' '}
            <strong className="text-slate-800">
              {formatUSDFromCents(cumulativeSavingsDoneUSDCents)}
            </strong>{' '}
            de {formatUSDFromCents(totalSavingsGoalUSDCents)}
          </p>
        </div>
      </div>
    </div>
  );
}
