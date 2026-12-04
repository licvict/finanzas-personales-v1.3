{/* Presupuesto vs. Ejecutado (Mes) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          PRESUPUESTO VS. EJECUTADO (MES)
        </h2>

        {Object.values(BLOCKS_META).map((blk) => {
          const cap = budgetSummary.blockTotalsCents[blk.id] || 0;
          const totalBudget = budgetSummary.totalBudgetedUSDCents || 0;
          const allocatedFromIncomeCents =
            totalBudget > 0
              ? Math.round((txSummary.totalIncomeUSDCents * cap) / totalBudget)
              : 0;
          const isUnderBudget = cap > 0 && allocatedFromIncomeCents < cap;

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
              {isUnderBudget && (
                <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1">
                  Ingreso asignado ({formatUSDFromCents(allocatedFromIncomeCents)}) menor al
                  presupuesto ({formatUSDFromCents(cap)}): ajusta el presupuesto en{' '}
                  {blk.shortLabel}.
                </p>
              )}
            </div>
          );
        })}
      </div>
