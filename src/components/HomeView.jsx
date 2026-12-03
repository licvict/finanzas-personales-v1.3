import React, { useState } from 'react';
import {
  PieChart,
  Receipt,
  Wallet,
  BarChart3,
  RefreshCw,
  Lock,
  AlertTriangle,
  Archive,
  CheckCircle2,
} from 'lucide-react';
import { MONTHS } from '../data/initialState';
import { formatUSDFromCents, formatBSFromCents, convertCents } from '../utils/financeEngine';

export default function HomeView({
  activeYear,
  activeMonth,
  monthData,
  activeRate,
  budgetSummary,
  txSummary,
  onNavigate,
  onCloseMonth,
  onAnnualClose,
  archivedYears,
}) {
  const [showCloseMonthModal, setShowCloseMonthModal] = useState(false);
  const [showAnnualModal, setShowAnnualModal] = useState(false);
  const [copyBudgetStructure, setCopyBudgetStructure] = useState(true);

  const rateVal = activeRate?.value || 50;
  const incomeUSD = txSummary.totalIncomeUSDCents;
  const budgetedUSD = budgetSummary.totalBudgetedUSDCents;
  const balanceUSD = incomeUSD - budgetedUSD;

  const modules = [
    {
      id: 'budget',
      title: 'Presupuesto',
      desc: '4 bloques y prorrateo',
      icon: PieChart,
      color: 'bg-indigo-600 text-white',
    },
    {
      id: 'register',
      title: 'Registro',
      desc: 'Ingresos, gastos y $',
      icon: Receipt,
      color: 'bg-slate-900 text-white',
    },
    {
      id: 'cashflow',
      title: 'Flujo de Caja',
      desc: 'Bancos y monederos',
      icon: Wallet,
      color: 'bg-emerald-600 text-white',
    },
    {
      id: 'dashboard',
      title: 'Dashboard',
      desc: 'Liquidez y progreso',
      icon: BarChart3,
      color: 'bg-amber-600 text-white',
    },
    {
      id: 'rates',
      title: 'Tasas BCV',
      desc: `Bs. ${Number(rateVal).toFixed(2)} activa`,
      icon: RefreshCw,
      color: 'bg-cyan-700 text-white',
    },
  ];

  return (
    <div className="p-4 space-y-4">
      {/* Tarjeta de Resumen del Período Activo */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Período Activo</p>
            <h1 className="text-lg font-bold">
              {MONTHS[activeMonth]} {activeYear}
            </h1>
          </div>
          {monthData?.closed ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/40">
              <Lock className="w-3 h-3" /> Mes Cerrado
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
              <CheckCircle2 className="w-3 h-3" /> Mes Abierto
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="bg-slate-800/90 p-3 rounded-xl border border-slate-700/80">
            <p className="text-[11px] text-slate-400">Ingreso Registrado</p>
            <p className="text-base font-bold text-emerald-400 mt-0.5">
              {formatUSDFromCents(incomeUSD)}
            </p>
            <p className="text-[11px] text-slate-400">
              {formatBSFromCents(convertCents(incomeUSD, 'USD', 'BS', rateVal))}
            </p>
          </div>
          <div className="bg-slate-800/90 p-3 rounded-xl border border-slate-700/80">
            <p className="text-[11px] text-slate-400">Total Presupuestado</p>
            <p className="text-base font-bold text-white mt-0.5">
              {formatUSDFromCents(budgetedUSD)}
            </p>
            <p className="text-[11px] text-slate-400">
              {formatBSFromCents(convertCents(budgetedUSD, 'USD', 'BS', rateVal))}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
          <span className="text-slate-400">Margen sin asignar:</span>
          <span className={`font-bold ${balanceUSD < 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
            {formatUSDFromCents(balanceUSD)}
          </span>
        </div>
      </div>

      {/* Cuadrícula de Acceso Directo a los 5 Módulos */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
          Módulos del Sistema
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {modules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="flex flex-col items-start p-3.5 bg-white rounded-2xl border border-slate-200 shadow-xs hover:border-slate-400 active:scale-[0.99] transition text-left"
              >
                <div className={`p-2 rounded-xl ${mod.color} mb-2.5`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-sm font-bold text-slate-900">{mod.title}</span>
                <span className="text-[11px] text-slate-500 mt-0.5">{mod.desc}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controles de Cierre de Mes Manual y Cierre Anual */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Control Contable y Cierres
        </h3>

        {!monthData?.closed ? (
          <button
            type="button"
            onClick={() => setShowCloseMonthModal(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition"
          >
            <Lock className="w-4 h-4" />
            Cierre de mes ({MONTHS[activeMonth]})
          </button>
        ) : (
          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0 text-rose-600" />
            <span>
              <strong>{MONTHS[activeMonth]}</strong> está cerrado en modo solo lectura.
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowAnnualModal(true)}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
        >
          <Archive className="w-4 h-4" />
          Cierre Anual {activeYear} → {activeYear + 1}
        </button>
      </div>

      {/* Historial de Años Archivados */}
      {archivedYears.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Años Consolidados (Histórico)
          </h3>
          {archivedYears.map((arch) => (
            <div
              key={arch.id}
              className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
            >
              <div>
                <p className="font-bold text-slate-800">Año {arch.year}</p>
                <p className="text-[11px] text-slate-500">
                  Ingresos: {formatUSDFromCents(arch.totalIncomeUSDCents)} · Egresos:{' '}
                  {formatUSDFromCents(arch.totalExpenseUSDCents)}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-semibold">
                Solo lectura
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Modal Alerta Roja Cierre de Mes */}
      {showCloseMonthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-[390px] bg-white rounded-2xl border-2 border-rose-600 p-4 shadow-xl space-y-3">
            <div className="flex items-start gap-2.5 text-rose-700">
              <AlertTriangle className="w-6 h-6 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <h4 className="text-sm font-extrabold uppercase">
                  Alerta: Cierre de Mes Irreversible
                </h4>
                <p className="text-xs text-rose-800 mt-1 leading-relaxed">
                  Una vez cerrado <strong>{MONTHS[activeMonth]} {activeYear}</strong>,{' '}
                  <strong>no se podrán modificar, agregar ni eliminar</strong> los datos guardados de
                  este mes (pasará a modo solo lectura). Los saldos finales se conservarán en el
                  arrastre hacia {activeMonth < 11 ? MONTHS[activeMonth + 1] : 'el próximo año'}.
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCloseMonthModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseMonth(activeMonth);
                  setShowCloseMonthModal(false);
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="w-full max-w-[390px] bg-white rounded-2xl border border-slate-300 p-4 shadow-xl space-y-3">
            <h4 className="text-sm font-extrabold text-slate-900">
              Consolidar Cierre Anual {activeYear}
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Se generará el resumen histórico de {activeYear} en modo consulta y se iniciará{' '}
              <strong>Enero {activeYear + 1}</strong> en cero, arrastrando los saldos reales de
              cierre de Diciembre {activeYear} en tus bancos y monederos.
            </p>

            <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={copyBudgetStructure}
                onChange={(e) => setCopyBudgetStructure(e.target.checked)}
                className="rounded text-slate-900"
              />
              <span className="font-medium text-slate-800">
                Copiar estructura de presupuesto del mes actual a Enero {activeYear + 1}
              </span>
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
                className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
              >
                Cerrar Año {activeYear}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
