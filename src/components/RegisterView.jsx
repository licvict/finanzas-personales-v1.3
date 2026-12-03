<div className="grid grid-cols-2 gap-2.5">
            {Object.values(BLOCKS_META).map((blk) => {
              const cap = budgetSummary.blockTotalsCents[blk.id] || 0;
              const pct = budgetSummary.percentages[blk.id] || 0;
              const allocatedFromIncomeCents = Math.round(
                (txSummary.totalIncomeUSDCents * pct) / 100
              );
              const exec = txSummary.executedByBlockUSDCents[blk.id] || 0;
              const disp = Math.max(0, allocatedFromIncomeCents - exec);
              const isSelected = expBlock === blk.id;

              return (
                <button
                  key={blk.id}
                  type="button"
                  onClick={() => setExpBlock(blk.id)}
                  className={`bg-white rounded-2xl p-3 border text-left transition ${
                    isSelected
                      ? 'border-amber-500 ring-1 ring-amber-500'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-extrabold ${
                        blk.id === 'variables' ? 'text-amber-600' : 'text-slate-900'
                      }`}
                    >
                      {blk.shortLabel}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Tope {formatUSDFromCents(cap)}
                    </span>
                  </div>
                  <p className="text-xs font-extrabold text-slate-800 mt-1">
                    Disp: {formatUSDFromCents(disp)}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Ejecutado: {formatUSDFromCents(exec)}
                  </p>
                </button>
              );
            })}
          </div>
