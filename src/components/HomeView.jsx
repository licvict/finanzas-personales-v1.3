import React, { useState } from 'react';
import {
  PieChart,
  Receipt,
  Wallet,
  LayoutGrid,
  TrendingUp,
  Archive,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { MONTHS } from '../data/initialState';
import { formatUSDFromCents, formatBSFromCents, convertCents } from '../utils/financeEngine';

export default function HomeView({
  activeYear,
  activeMonth,
  activeRate,
  budgetSummary,
  txSummary,
  unclosedPreviousMonths,
  onNavigate,
  onClosePreviousMonths,
  onAnnualClose,
  archivedYears,
}) {
  const [showClosePrevModal, setShowClosePrevModal] = useState(false);
  const [showAnnualModal, setShowAnnualModal] = useState(false);
  const [copyBudgetStructure, setCopyBudgetStructure] = useState(true);

  const rateVal = Number(activeRate?.value || 937);
  const incomeUSD = txSummary.totalIncomeUSDCents;
  const budgetedUSD = budgetSummary.totalBudgetedUSDCents;

  const hasPendingPrev = unclosedPreviousMonths.length > 0;
  const closePrevLabel =
    unclosedPreviousMonths.length > 1
      ? 'Cerrar meses anteriores'
      : 'Cerrar mes anterior';

  const prevNamesText = unclosedPreviousMonths
    .map((mIdx) => MONTHS[mIdx])
    .join(', ');

  return (
    <div className="p-4 space-y-3.5">
      {/* Tarjeta Oscura: Período Activo */}
      <div className="bg-[#0b132b] text-white rounded-2xl p-4 shadow-sm space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              PERÍODO ACTIVO
            </p>
            <h1 className="text-xl font-extrabold mt-0.5">
              {MONTHS[activeMonth]} {activeYear}
            </h1>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#162447] text-emerald-400 border border-emerald-500/30 shrink-0">
            Bs. {rateVal.toFixed(2).replace('.', ',')} / $
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <p className="text-[11px] text-slate-400">Ingreso Mensual</p>
            <p className="text-base font-extrabold text-emerald-400 mt-0.5">
              {formatUSDFromCents(incomeUSD)}
            </p>
            <p className="text-[11px] text-slate-400">
              {formatBSFromCents(convertCents(incomeUSD, 'USD', 'BS', rateVal))}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Presupuestado</p>
            <p className="text-base font-extrabold text-white mt-0.5">
              {formatUSDFromCents(budgetedUSD)}
            </p>
            <p className="text-[11px] text-slate-400">
              {formatBSFromCents(convertCents(budgetedUSD, 'USD', 'BS', rateVal))}
            </p>
          </div>
        </div>
      </div>

      {/* Botón Cierre de Mes (solo cuando hay meses anteriores culminados sin cerrar) */}
      {hasPendingPrev && (
        <button
          type="button"
          onClick={() => setShowClosePrevModal(true)}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 text-xs font-extrabold transition"
        >
          <Lock className="w-4 h-4 text-rose-600" />
          {closePrevLabel} ({prevNamesText})
        </button>
      )}

      {/* Fila 1: Presupuesto y Registro */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('budget')}
          className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs hover:border-slate-400 active:scale-[0.99] transition text-left space-y-2.5"
        >
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <PieChart className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-slate-900">Presupuesto</p>
            <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
              4 bloques, cuotas y metas prorrateadas
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('register')}
          className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs hover:border-slate-400 active:scale-[0.99] transition text-left space-y-2.5"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-slate-900">Registro</p>
            <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
              Ingresos, gastos y comisiones VE
            </p>
          </div>
        </button>
      </div>

      {/* Fila 2: Flujo de Caja y Dashboard */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('cashflow')}
          className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs hover:border-slate-400 active:scale-[0.99] transition text-left space-y-2.5"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-slate-900">Flujo de Caja</p>
            <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
              Bancos y divisas en moneda nativa
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs hover:border-slate-400 active:scale-[0.99] transition text-left space-y-2.5"
        >
          <div className="w-9 h-9 rounded-xl bg-[#0b132b] text-white flex items-center justify-center">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-slate-900">Dashboard</p>
            <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
              Disponible real, deudas y ahorros
            </p>
          </div>
        </button>
      </div>

      {/* Tarjeta Ancha: Tasas BCV */}
      <button
        type="button"
        onClick={() => onNavigate('rates')}
        className="w-full bg-white rounded-2xl p-4 border border-slate-200/90 shadow-2xs hover:border-slate-400 active:scale-[0.99] transition text-left space-y-2"
      >
        <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
          <TrendingUp className="w-5 h-5" />
        </div>
        <div>
          <p className="text-sm font-extrabold text-slate-900">Tasas BCV</p>
          <p className="text-[11px] text-slate-500">Historial de tasas por fecha</p>
        </div>
      </button>

      {/* Botón Inferior: Cerrar Año */}
      <button
        type="button"
        onClick={() => setShowAnnualModal(true)}
        className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 shadow-2xs transition"
      >
        <Archive className="w-4 h-4 text-slate-600" />
        Cerrar Año {activeYear} e Iniciar {activeYear + 1}
      </button>

      {/* Años Consolidados */}
      {archivedYears.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Histórico de Cierres Anuales
          </p>
          {archivedYears.map((arch) => (
            <div
              key={arch.id}
              className="flex items-center justify-between text-xs py-1 border-t border-slate-100 first:border-t-0"
            >
              <span className="font-bold text-slate-800">Año {arch.year}</span>
              <span className="text-slate-600">
                Ingresos: {formatUSDFromCents(arch.totalIncomeUSDCents)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Modal Alerta Roja Cierre de Mes(es) Anterior(es) */}
      {showClosePrevModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-[390px] bg-white rounded-2xl border-2 border-rose-600 p-4 shadow-2xl space-y-3">
            <div className="flex items-start gap-2.5 text-rose-700">
              <AlertTriangle className="w-6 h-6 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <h2 className="text-sm font-extrabold uppercase">
                  Alerta Roja: {closePrevLabel}
                </h2>
                <p className="text-xs text-rose-900 mt-1 leading-relaxed">
                  Al realizar este cierre ({prevNamesText} {activeYear}),{' '}
                  <strong>no se podrán modificar los datos guardados</strong> en esos meses (quedarán
                  en modo solo lectura). Los saldos finales en bancos/monederos continúan en arrastre.
                </p>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowClosePrevModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onClosePreviousMonths(unclosedPreviousMonths);
                  setShowClosePrevModal(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
              >
                Confirmar Cierre
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Cierre Anual */}
      {showAnnualModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="w-full max-w-[390px] bg-white rounded-2xl border border-slate-300 p-4 shadow-2xl space-y-3">
            <h2 className="text-sm font-extrabold text-slate-900">
              Cerrar Año {activeYear} e Iniciar {activeYear + 1}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Se guardará el resumen histórico de {activeYear} en consulta y se iniciará{' '}
              <strong>Enero {activeYear + 1}</strong> desde cero conservando los saldos reales de
              cierre de Diciembre.
            </p>
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={copyBudgetStructure}
                onChange={(e) => setCopyBudgetStructure(e.target.checked)}
              />
              <span>Copiar estructura de presupuesto del mes actual a Enero {activeYear + 1}</span>
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAnnualModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onAnnualClose(copyBudgetStructure);
                  setShowAnnualModal(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#0b132b] text-white text-xs font-bold"
              >
                Consolidar e Iniciar {activeYear + 1}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
