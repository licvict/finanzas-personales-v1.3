import React, { useState, useEffect, useMemo } from 'react';
import {
  createInitialAppState,
  createInitialYearData,
  createEmptyMonth,
} from './data/initialState';
import {
  evaluateMonthBudget,
  evaluateMonthTransactions,
  computeYearAccountBalances,
  convertCents,
} from './utils/financeEngine';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import HomeView from './components/HomeView';
import BudgetView from './components/BudgetView';
import RegisterView from './components/RegisterView';
import CashflowView from './components/CashflowView';
import DashboardView from './components/DashboardView';
import RatesView from './components/RatesView';

const STORAGE_KEY = 'afp_ve_state_v1';

const uid = (prefix = 'id') =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.years && parsed.activeYear) return parsed;
      }
    } catch {
      // Fallback al estado inicial en cero
    }
    return createInitialAppState();
  });

  const [activeTab, setActiveTab] = useState('home');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignorar errores de cuota
    }
  }, [state]);

  const activeYearData = useMemo(() => {
    return state.years[state.activeYear] || createInitialYearData();
  }, [state.years, state.activeYear]);

  const activeMonthData = useMemo(() => {
    return activeYearData.months?.[state.activeMonth] || createEmptyMonth();
  }, [activeYearData, state.activeMonth]);

  const activeRate = useMemo(() => {
    return (
      state.rates.find((r) => r.id === state.activeRateId) ||
      state.rates[state.rates.length - 1] || { value: 50.0 }
    );
  }, [state.rates, state.activeRateId]);

  const txSummary = useMemo(() => {
    return evaluateMonthTransactions(activeMonthData);
  }, [activeMonthData]);

  const budgetSummary = useMemo(() => {
    return evaluateMonthBudget(activeMonthData, txSummary.totalIncomeUSDCents);
  }, [activeMonthData, txSummary.totalIncomeUSDCents]);

  const yearBalancesChain = useMemo(() => {
    return computeYearAccountBalances(activeYearData, state.accounts);
  }, [activeYearData, state.accounts]);

  const monthAccountBalances = yearBalancesChain[state.activeMonth] || {};

  // Helper para actualizar el mes activo
  const updateActiveMonth = (updater) => {
    setState((prev) => {
      const yearObj = prev.years[prev.activeYear] || createInitialYearData();
      const monthObj = yearObj.months[prev.activeMonth] || createEmptyMonth();
      if (monthObj.closed) return prev;

      const updatedMonth = updater(monthObj);
      return {
        ...prev,
        years: {
          ...prev.years,
          [prev.activeYear]: {
            ...yearObj,
            months: {
              ...yearObj.months,
              [prev.activeMonth]: updatedMonth,
            },
          },
        },
      };
    });
  };

  // Gestión de Tasas BCV
  const handleQuickUpdateRate = (newVal) => {
    const newRate = {
      id: uid('rate'),
      date: new Date().toISOString().slice(0, 10),
      value: Math.round((newVal + Number.EPSILON) * 100) / 100,
      note: 'Actualización rápida BCV',
    };
    setState((prev) => ({
      ...prev,
      rates: [...prev.rates, newRate],
      activeRateId: newRate.id,
    }));
  };

  const handleAddRate = ({ date, value, note }) => {
    const newRate = { id: uid('rate'), date, value, note };
    setState((prev) => ({
      ...prev,
      rates: [...prev.rates, newRate],
      activeRateId: newRate.id,
    }));
  };

  const handleDeleteRate = (rateId) => {
    setState((prev) => {
      if (prev.rates.length <= 1) return prev;
      const filtered = prev.rates.filter((r) => r.id !== rateId);
      const nextActive =
        prev.activeRateId === rateId ? filtered[filtered.length - 1].id : prev.activeRateId;
      return { ...prev, rates: filtered, activeRateId: nextActive };
    });
  };

  // Cierre de Mes Manual (Modo Solo Lectura)
  const handleCloseMonth = (monthIdx) => {
    setState((prev) => {
      const yearObj = prev.years[prev.activeYear] || createInitialYearData();
      const targetMonth = yearObj.months[monthIdx] || createEmptyMonth();
      return {
        ...prev,
        years: {
          ...prev.years,
          [prev.activeYear]: {
            ...yearObj,
            months: {
              ...yearObj.months,
              [monthIdx]: {
                ...targetMonth,
                closed: true,
                closedAt: new Date().toISOString(),
              },
            },
          },
        },
      };
    });
  };

  // Cierre Anual
  const handleAnnualClose = (copyBudgetStructure) => {
    setState((prev) => {
      const closingYear = prev.activeYear;
      const nextYear = closingYear + 1;
      const yearObj = prev.years[closingYear] || createInitialYearData();
      const rateVal = activeRate?.value || 50;

      // Calcular totales consolidados del año que cierra
      let totalIncomeUSDCents = 0;
      let totalExpenseUSDCents = 0;

      for (let m = 0; m < 12; m++) {
        const mSummary = evaluateMonthTransactions(yearObj.months[m]);
        totalIncomeUSDCents += mSummary.totalIncomeUSDCents;
        Object.values(mSummary.executedByBlockUSDCents).forEach((v) => {
          totalExpenseUSDCents += v;
        });
      }

      // Saldos reales de cierre de Diciembre pasan como saldo base de Enero del año siguiente
      const decBalances = yearBalancesChain[11] || {};
      const nextBaseBalancesCents = {};
      prev.accounts.forEach((acc) => {
        nextBaseBalancesCents[acc.id] = decBalances[acc.id]?.closingCents || 0;
      });

      const nextYearObj = createInitialYearData();
      nextYearObj.baseBalancesCents = nextBaseBalancesCents;

      if (copyBudgetStructure) {
        const currentItems = yearObj.months[prev.activeMonth]?.budgetItems || [];
        nextYearObj.months[0].frequency = yearObj.months[prev.activeMonth]?.frequency || 'mensual';
        nextYearObj.months[0].budgetItems = currentItems.map((item) => ({
          ...item,
          id: uid('b'),
        }));
      }

      const archiveRecord = {
        id: uid('arch'),
        year: closingYear,
        closedAt: new Date().toISOString(),
        rateAtClose: rateVal,
        totalIncomeUSDCents,
        totalExpenseUSDCents,
        totalExpenseBSCents: convertCents(totalExpenseUSDCents, 'USD', 'BS', rateVal),
      };

      return {
        ...prev,
        activeYear: nextYear,
        activeMonth: 0,
        years: {
          ...prev.years,
          [nextYear]: nextYearObj,
        },
        archivedYears: [archiveRecord, ...prev.archivedYears],
      };
    });
  };

  // Gestión de Años
  const handleCreateNewYear = () => {
    const maxYear = Math.max(...Object.keys(state.years).map(Number));
    const newYear = maxYear + 1;
    setState((prev) => ({
      ...prev,
      activeYear: newYear,
      activeMonth: 0,
      years: {
        ...prev.years,
        [newYear]: createInitialYearData(),
      },
    }));
  };

  // CRUD Presupuesto
  const handleChangeFrequency = (frequency) => {
    updateActiveMonth((m) => ({ ...m, frequency }));
  };

  const handleAddBudgetItem = (item) => {
    updateActiveMonth((m) => ({
      ...m,
      budgetItems: [...m.budgetItems, { ...item, id: uid('b') }],
    }));
  };

  const handleUpdateBudgetItem = (id, patch) => {
    updateActiveMonth((m) => ({
      ...m,
      budgetItems: m.budgetItems.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    }));
  };

  const handleDeleteBudgetItem = (id) => {
    updateActiveMonth((m) => ({
      ...m,
      budgetItems: m.budgetItems.filter((it) => it.id !== id),
    }));
  };

  // CRUD Registro (Ingresos, Gastos, Compra/Venta $)
  const handleAddTransaction = (tx) => {
    updateActiveMonth((m) => ({
      ...m,
      transactions: [...m.transactions, { ...tx, id: uid('tx') }],
    }));
  };

  const handleUpdateTransaction = (id, patch) => {
    updateActiveMonth((m) => ({
      ...m,
      transactions: m.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  };

  const handleDeleteTransaction = (id) => {
    updateActiveMonth((m) => ({
      ...m,
      transactions: m.transactions.filter((t) => t.id !== id),
    }));
  };

  // CRUD Cuentas Flujo de Caja
  const handleAddAccount = (acc) => {
    setState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, { ...acc, id: uid('acc') }],
    }));
  };

  const handleDeleteAccount = (accId) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.filter((a) => a.id !== accId),
    }));
  };

  const handleUpdateBaseBalance = (accId, cents) => {
    setState((prev) => {
      const yearObj = prev.years[prev.activeYear] || createInitialYearData();
      return {
        ...prev,
        years: {
          ...prev.years,
          [prev.activeYear]: {
            ...yearObj,
            baseBalancesCents: {
              ...(yearObj.baseBalancesCents || {}),
              [accId]: cents,
            },
          },
        },
      };
    });
  };

  const availableYears = Object.keys(state.years)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <div className="min-h-screen bg-slate-200 flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-slate-50 flex flex-col shadow-xl relative">
        <Header
          activeYear={state.activeYear}
          availableYears={availableYears}
          onSelectYear={(y) => setState((prev) => ({ ...prev, activeYear: y, activeMonth: 0 }))}
          onCreateNewYear={handleCreateNewYear}
          activeMonth={state.activeMonth}
          onSelectMonth={(m) => setState((prev) => ({ ...prev, activeMonth: m }))}
          monthsData={activeYearData.months}
          activeRate={activeRate}
          onQuickUpdateRate={handleQuickUpdateRate}
          onNavigateRates={() => setActiveTab('rates')}
        />

        <main className="flex-1 pb-4">
          {activeTab === 'home' && (
            <HomeView
              activeYear={state.activeYear}
              activeMonth={state.activeMonth}
              monthData={activeMonthData}
              activeRate={activeRate}
              budgetSummary={budgetSummary}
              txSummary={txSummary}
              onNavigate={setActiveTab}
              onCloseMonth={handleCloseMonth}
              onAnnualClose={handleAnnualClose}
              archivedYears={state.archivedYears}
            />
          )}

          {activeTab === 'budget' && (
            <BudgetView
              activeMonth={state.activeMonth}
              monthData={activeMonthData}
              activeRate={activeRate}
              budgetSummary={budgetSummary}
              totalIncomeUSDCents={txSummary.totalIncomeUSDCents}
              onChangeFrequency={handleChangeFrequency}
              onAddBudgetItem={handleAddBudgetItem}
              onUpdateBudgetItem={handleUpdateBudgetItem}
              onDeleteBudgetItem={handleDeleteBudgetItem}
            />
          )}

          {activeTab === 'register' && (
            <RegisterView
              activeMonth={state.activeMonth}
              monthData={activeMonthData}
              accounts={state.accounts}
              activeRate={activeRate}
              budgetSummary={budgetSummary}
              txSummary={txSummary}
              onAddTransaction={handleAddTransaction}
              onUpdateTransaction={handleUpdateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onNavigateCashflow={() => setActiveTab('cashflow')}
            />
          )}

          {activeTab === 'cashflow' && (
            <CashflowView
              activeMonth={state.activeMonth}
              accounts={state.accounts}
              activeRate={activeRate}
              monthAccountBalances={monthAccountBalances}
              baseBalancesCents={activeYearData.baseBalancesCents}
              onAddAccount={handleAddAccount}
              onDeleteAccount={handleDeleteAccount}
              onUpdateBaseBalance={handleUpdateBaseBalance}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              activeYear={state.activeYear}
              activeMonth={state.activeMonth}
              accounts={state.accounts}
              activeRate={activeRate}
              monthAccountBalances={monthAccountBalances}
              budgetSummary={budgetSummary}
              txSummary={txSummary}
              yearMonthsData={activeYearData.months}
            />
          )}

          {activeTab === 'rates' && (
            <RatesView
              rates={state.rates}
              activeRateId={state.activeRateId}
              onAddRate={handleAddRate}
              onSelectActiveRate={(id) => setState((prev) => ({ ...prev, activeRateId: id }))}
              onDeleteRate={handleDeleteRate}
            />
          )}
        </main>

        <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
      </div>
    </div>
  );
}
