import React, { useState, useEffect } from 'react';
import {
  Trash2,
  Edit3,
  ArrowRightLeft,
  TrendingUp,
  Lock,
  Check,
  X,
} from 'lucide-react';
import { BLOCKS_META, BS_PAYMENT_METHODS } from '../data/initialState';
import {
  toCents,
  fromCents,
  formatUSDFromCents,
  formatBSFromCents,
  formatMoneyByCurrency,
  convertCents,
  calculateBsBankFeeCents,
  calculateExpenseFeeCents,
} from '../utils/financeEngine';

export default function RegisterView({
  monthData,
  accounts,
  activeRate,
  budgetSummary,
  txSummary,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
}) {
  const isClosed = Boolean(monthData?.closed);
  const rateVal = Number(activeRate?.value || 937);

  // Bloque Superior Oscuro: Ingresos
  const [incConcept, setIncConcept] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incCurrency, setIncCurrency] = useState('USD');
  const [incAccountId, setIncAccountId] = useState('');

  // Selector de Modo Operativo
  const [mode, setMode] = useState('gastos'); // 'gastos' | 'fx'

  // Formulario Registro de Gastos
  const [expBlock, setExpBlock] = useState('variables');
  const [expConcept, setExpConcept] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCurrency, setExpCurrency] = useState('BS');
  const [expAccountId, setExpAccountId] = useState('');
  const [expMethodId, setExpMethodId] = useState('pago_movil');
  const [expCustomFeePct, setExpCustomFeePct] = useState('3.00');

  // Formulario Compra / Venta $
  const [fxAction, setFxAction] = useState('compra'); // 'compra' (Bs -> $) | 'venta' ($ -> Bs)
  const [fxConcept, setFxConcept] = useState('');
  const [fxSourceAmount, setFxSourceAmount] = useState('');
  const [fxSourceAccountId, setFxSourceAccountId] = useState('');
  const [fxDestAccountId, setFxDestAccountId] = useState('');
  const [fxMethodId, setFxMethodId] = useState('pago_movil');
  const [fxSellFeePct, setFxSellFeePct] = useState('0.00');

  // Edición en historial unificado
  const [editingTxId, setEditingTxId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  const bsAccounts = accounts.filter((a) => a.currency === 'BS');
  const usdAccounts = accounts.filter((a) => a.currency === 'USD');

  useEffect(() => {
    if (accounts.length === 0) {
      setIncAccountId('');
      return;
    }
    if (!accounts.some((a) => a.id === incAccountId)) {
      const firstAcc = accounts[0];
      setIncAccountId(firstAcc.id);
      setIncCurrency(firstAcc.currency);
    }
  }, [accounts, incAccountId]);

  useEffect(() => {
    if (!accounts.some((a) => a.id === expAccountId)) {
      const defaultAcc = accounts[0];
      setExpAccountId(defaultAcc?.id || '');
      if (defaultAcc) setExpCurrency(defaultAcc.currency);
    }
  }, [accounts, expAccountId]);

  useEffect(() => {
    const acc = accounts.find((a) => a.id === expAccountId);
    if (!acc) return;
    setExpCurrency(acc.currency);
    if (acc.type === 'nacional_usd') {
      setExpCustomFeePct('3.00');
    } else if (acc.type === 'externo_usd') {
      setExpCustomFeePct(String(acc.defaultFeePercent ?? 0));
    }
  }, [expAccountId, accounts]);

  useEffect(() => {
    if (fxAction === 'compra') {
      if (!bsAccounts.some((a) => a.id === fxSourceAccountId)) {
        setFxSourceAccountId(bsAccounts[0]?.id || '');
      }
      if (!usdAccounts.some((a) => a.id === fxDestAccountId)) {
        setFxDestAccountId(usdAccounts[0]?.id || '');
      }
    } else {
      if (!usdAccounts.some((a) => a.id === fxSourceAccountId)) {
        setFxSourceAccountId(usdAccounts[0]?.id || '');
      }
      if (!bsAccounts.some((a) => a.id === fxDestAccountId)) {
        setFxDestAccountId(bsAccounts[0]?.id || '');
      }
      setFxSellFeePct('0.00');
    }
  }, [fxAction, accounts, bsAccounts, usdAccounts, fxSourceAccountId, fxDestAccountId]);

  const handleSelectIncomeAccount = (accId) => {
    setIncAccountId(accId);
    const chosen = accounts.find((a) => a.id === accId);
    if (chosen) {
      setIncCurrency(chosen.currency);
    }
  };

  const handleChangeIncomeCurrency = (newCurr) => {
    setIncCurrency(newCurr);
    const compatible = accounts.find((a) => a.currency === newCurr);
    if (compatible) {
      setIncAccountId(compatible.id);
    }
  };

  // Cálculos en vivo para Gastos
  const selectedExpAccount = accounts.find((a) => a.id === expAccountId);
  const expRawCents = toCents(expAmount);

  const expAccountAmountCents = selectedExpAccount
    ? convertCents(expRawCents, expCurrency, selectedExpAccount.currency, rateVal)
    : expRawCents;

  const expFeeCents = selectedExpAccount
    ? calculateExpenseFeeCents({
        amountCents: expAccountAmountCents,
        accountType: selectedExpAccount.type,
        methodId: expMethodId,
        customFeePercent: expCustomFeePct,
      })
    : 0;

  const expTotalAccountCents = expAccountAmountCents + expFeeCents;
  const expTotalUSDCents = selectedExpAccount
    ? convertCents(expTotalAccountCents, selectedExpAccount.currency, 'USD', rateVal)
    : 0;

  // Cálculos en vivo para Compra / Venta $
  const fxSourceAmountCents = toCents(fxSourceAmount);
  const fxDestCalculatedCents =
    fxSourceAmountCents > 0
      ? fxAction === 'compra'
        ? convertCents(fxSourceAmountCents, 'BS', 'USD', rateVal)
        : convertCents(fxSourceAmountCents, 'USD', 'BS', rateVal)
      : 0;

  const fxFeeCents =
    fxSourceAmountCents > 0
      ? fxAction === 'compra'
        ? calculateBsBankFeeCents(fxSourceAmountCents, fxMethodId)
        : Math.round(fxSourceAmountCents * ((Number(fxSellFeePct) || 0) / 100))
      : 0;

  const handleAddIncome = (e) => {
    e.preventDefault();
    if (isClosed) return;
    const rawIncCents = toCents(incAmount);
    const targetAccount = accounts.find((a) => a.id === incAccountId);
    if (!incConcept.trim() || rawIncCents <= 0 || !targetAccount) return;

    const finalAccountCents = convertCents(
      rawIncCents,
      incCurrency,
      targetAccount.currency,
      rateVal
    );

    onAddTransaction({
      type: 'income',
      concept: incConcept.trim(),
      amountCents: finalAccountCents,
      currency: targetAccount.currency,
      accountId: targetAccount.id,
      rateAtTx: rateVal,
      date: new Date().toISOString().slice(0, 10),
    });

    setIncConcept('');
    setIncAmount('');
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (isClosed || !selectedExpAccount) return;
    if (!expConcept.trim() || expAccountAmountCents <= 0) return;

    onAddTransaction({
      type: 'expense',
      block: expBlock,
      concept: expConcept.trim(),
      amountCents: expAccountAmountCents,
      feeCents: expFeeCents,
      currency: selectedExpAccount.currency,
      accountId: selectedExpAccount.id,
      methodId: selectedExpAccount.type === 'nacional_bs' ? expMethodId : null,
      feePercent: selectedExpAccount.type !== 'nacional_bs' ? Number(expCustomFeePct) || 0 : null,
      rateAtTx: rateVal,
      date: new Date().toISOString().slice(0, 10),
    });

    setExpConcept('');
    setExpAmount('');
  };

  const handleAddFx = (e) => {
    e.preventDefault();
    if (isClosed || fxSourceAmountCents <= 0 || !fxSourceAccountId || !fxDestAccountId) return;

    onAddTransaction({
      type: 'fx',
      fxAction,
      concept:
        fxConcept.trim() ||
        (fxAction === 'compra' ? 'Compra de Divisas ($)' : 'Venta de Divisas ($)'),
      sourceAmountCents: fxSourceAmountCents,
      destAmountCents: fxDestCalculatedCents,
      feeCents: fxFeeCents,
      sourceCurrency: fxAction === 'compra' ? 'BS' : 'USD',
      destCurrency: fxAction === 'compra' ? 'USD' : 'BS',
      sourceAccountId: fxSourceAccountId,
      destAccountId: fxDestAccountId,
      methodId: fxAction === 'compra' ? fxMethodId : null,
      feePercent: fxAction === 'venta' ? Number(fxSellFeePct) || 0 : null,
      rateAtTx: rateVal,
      date: new Date().toISOString().slice(0, 10),
    });

    setFxConcept('');
    setFxSourceAmount('');
  };

  const startEditTx = (tx) => {
    if (isClosed) return;
    setEditingTxId(tx.id);
    if (tx.type === 'fx') {
      setEditDraft({
        concept: tx.concept,
        amount: fromCents(tx.sourceAmountCents).toFixed(2),
      });
    } else {
      setEditDraft({
        concept: tx.concept,
        amount: fromCents(tx.amountCents).toFixed(2),
        block: tx.block || 'variables',
      });
    }
  };

  const saveEditTx = (tx) => {
    const newCents = toCents(editDraft.amount);
    if (!editDraft.concept.trim() || newCents <= 0) return;

    if (tx.type === 'income') {
      onUpdateTransaction(tx.id, {
        concept: editDraft.concept.trim(),
        amountCents: newCents,
      });
    } else if (tx.type === 'expense') {
      const acc = accounts.find((a) => a.id === tx.accountId);
      const recalculatedFee = acc
        ? calculateExpenseFeeCents({
            amountCents: newCents,
            accountType: acc.type,
            methodId: tx.methodId,
            customFeePercent: tx.feePercent,
          })
        : 0;

      onUpdateTransaction(tx.id, {
        concept: editDraft.concept.trim(),
        block: editDraft.block,
        amountCents: newCents,
        feeCents: recalculatedFee,
      });
    } else if (tx.type === 'fx') {
      const rate = tx.rateAtTx || rateVal;
      const newDestCents =
        tx.fxAction === 'compra'
          ? convertCents(newCents, 'BS', 'USD', rate)
          : convertCents(newCents, 'USD', 'BS', rate);
      const newFeeCents =
        tx.fxAction === 'compra'
          ? calculateBsBankFeeCents(newCents, tx.methodId)
          : Math.round(newCents * ((Number(tx.feePercent) || 0) / 100));

      onUpdateTransaction(tx.id, {
        concept: editDraft.concept.trim(),
        sourceAmountCents: newCents,
        destAmountCents: newDestCents,
        feeCents: newFeeCents,
      });
    }
    setEditingTxId(null);
  };

  const getAccountName = (id) => accounts.find((a) => a.id === id)?.name || 'Cuenta';
  const transactions = monthData?.transactions || [];
  const incomeCount = transactions.filter((t) => t.type === 'income').length;

  return (
    <div className="p-4 space-y-3.5">
      {/* BLOQUE SUPERIOR OSCURO: INGRESO DEL PERÍODO */}
      <div className="bg-[#0b132b] text-white rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              INGRESO DEL PERÍODO
            </p>
            <p className="text-xl font-extrabold text-emerald-400 mt-0.5">
              {formatUSDFromCents(txSummary.totalIncomeUSDCents)}
            </p>
            <p className="text-xs text-slate-400">
              {formatBSFromCents(
                convertCents(txSummary.totalIncomeUSDCents, 'USD', 'BS', rateVal)
              )}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#162447] text-emerald-300 border border-slate-700">
            {incomeCount} {incomeCount === 1 ? 'ingreso' : 'ingresos'}
          </span>
        </div>

        {!isClosed && (
          <form onSubmit={handleAddIncome} className="space-y-2 pt-1">
            <div className="grid grid-cols-12 gap-2">
              <input
                type="text"
                placeholder="Concepto (Ej. Sueldo, Venta)"
                value={incConcept}
                onChange={(e) => setIncConcept(e.target.value)}
                className="col-span-7 px-3 py-2 rounded-xl bg-[#162447] border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
                required
              />
              <div className="col-span-5 flex rounded-xl bg-[#162447] border border-slate-700 overflow-hidden">
                <select
                  value={incCurrency}
                  onChange={(e) => handleChangeIncomeCurrency(e.target.value)}
                  className="px-2 py-2 bg-[#1c2b4f] text-xs font-extrabold text-emerald-400 border-r border-slate-700 focus:outline-none"
                >
                  <option value="USD">$</option>
                  <option value="BS">Bs</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  value={incAmount}
                  onChange={(e) => setIncAmount(e.target.value)}
                  className="w-full px-2 py-2 bg-transparent text-xs font-bold text-white placeholder:text-slate-400 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-12 gap-2">
              <select
                value={incAccountId}
                onChange={(e) => handleSelectIncomeAccount(e.target.value)}
                className="col-span-8 px-3 py-2 rounded-xl bg-[#162447] border border-slate-700 text-xs text-white truncate focus:outline-none"
                required
              >
                {accounts.length === 0 ? (
                  <option value="">Agrega un banco en Flujo de Caja</option>
                ) : (
                  accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      Banco: {acc.name} ({acc.currency})
                    </option>
                  ))
                )}
              </select>
              <button
                type="submit"
                disabled={accounts.length === 0}
                className="col-span-4 py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold transition"
              >
                + Sumar
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Selector de Modo Operativo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2.5 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-600 pl-1">Operación:</span>
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-900 text-xs font-extrabold border border-slate-200 focus:outline-none"
        >
          <option value="gastos">Registro de Gastos</option>
          <option value="fx">Compra/Venta $</option>
        </select>
      </div>

      {/* MODO 1: REGISTRO DE GASTOS */}
      {mode === 'gastos' && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            {Object.values(BLOCKS_META).map((blk) => {
              const cap = budgetSummary.blockTotalsCents[blk.id] || 0;
              const totalBudget = budgetSummary.totalBudgetedUSDCents || 0;
              const pct = budgetSummary.percentages[blk.id] || 0;

              // Disponible real = (Ingreso del período * % del bloque en presupuesto) - Ejecutado
              const allocatedFromIncomeCents =
                totalBudget > 0
                  ? Math.round((txSummary.totalIncomeUSDCents * cap) / totalBudget)
                  : 0;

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
                  <div className="flex items-center justify-between text-xs gap-1">
                    <span
                      className={`font-extrabold ${
                        blk.id === 'variables' ? 'text-amber-600' : 'text-slate-900'
                      }`}
                    >
                      {blk.shortLabel} ({pct.toFixed(1)}%)
                    </span>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      Tope {formatUSDFromCents(cap)}
                    </span>
                  </div>
                  <p className="text-xs font-extrabold text-emerald-700 mt-1">
                    Disp: {formatUSDFromCents(disp)}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Ejecutado: {formatUSDFromCents(exec)}
                  </p>
                </button>
              );
            })}
          </div>

          {!isClosed && (
            <form
              onSubmit={handleAddExpense}
              className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5"
            >
              <p className="text-xs font-extrabold text-slate-800">
                Nuevo movimiento en {BLOCKS_META[expBlock].label}
              </p>

              <div className="grid grid-cols-12 gap-2">
                <input
                  type="text"
                  placeholder="Concepto"
                  value={expConcept}
                  onChange={(e) => setExpConcept(e.target.value)}
                  className="col-span-6 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none"
                  required
                />
                <div className="col-span-6 flex rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <select
                    value={expCurrency}
                    onChange={(e) => setExpCurrency(e.target.value)}
                    className="px-2 py-2 bg-slate-100 text-xs font-extrabold text-slate-700 border-r border-slate-200 focus:outline-none"
                  >
                    <option value="BS">Bs</option>
                    <option value="USD">$</option>
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    className="w-full px-2.5 py-2 bg-white text-xs font-bold focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={expAccountId}
                  onChange={(e) => setExpAccountId(e.target.value)}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold truncate"
                  required
                >
                  {accounts.length === 0 ? (
                    <option value="">Sin cuentas creadas</option>
                  ) : (
                    accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.currency})
                      </option>
                    ))
                  )}
                </select>

                {selectedExpAccount?.type === 'nacional_bs' ? (
                  <select
                    value={expMethodId}
                    onChange={(e) => setExpMethodId(e.target.value)}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs truncate"
                  >
                    {BS_PAYMENT_METHODS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                    <span className="text-[11px] font-semibold text-slate-600">
                      {selectedExpAccount?.type === 'nacional_usd' ? 'IGTF' : 'Com.'}:
                    </span>
                    <div className="flex items-center gap-0.5">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={expCustomFeePct}
                        onChange={(e) => setExpCustomFeePct(e.target.value)}
                        className="w-12 px-1 py-0.5 bg-white border border-slate-300 rounded text-xs font-bold text-right"
                      />
                      <span className="text-[11px] font-bold text-slate-500">%</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="text-[11px] text-slate-500 leading-tight">
                  <p>
                    Comisión:{' '}
                    <strong className="text-slate-700">
                      {selectedExpAccount
                        ? formatMoneyByCurrency(expFeeCents, selectedExpAccount.currency)
                        : formatBSFromCents(0)}
                    </strong>
                  </p>
                  <p>
                    Total a descontar:{' '}
                    <strong className="text-slate-800">
                      {formatUSDFromCents(expTotalUSDCents)}
                    </strong>
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={accounts.length === 0}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition"
                >
                  + Registrar
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {/* MODO 2: COMPRA / VENTA $ */}
      {mode === 'fx' && !isClosed && (
        <form
          onSubmit={handleAddFx}
          className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-800">Mesa de Cambio $</span>
            <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setFxAction('compra')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  fxAction === 'compra'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Compra
              </button>
              <button
                type="button"
                onClick={() => setFxAction('venta')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  fxAction === 'venta'
                    ? 'bg-[#0b132b] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Venta
              </button>
            </div>
          </div>

          <input
            type="text"
            placeholder="Concepto (opcional)"
            value={fxConcept}
            onChange={(e) => setFxConcept(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none"
          />

          {/* Casilla Superior: Cuenta Origen */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-500">
              <span>Cuenta Origen ({fxAction === 'compra' ? 'Bs.' : '$'})</span>
              <span>BCV: Bs. {rateVal.toFixed(2)}</span>
            </div>
            <div className="grid grid-cols-12 gap-2">
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={fxSourceAmount}
                onChange={(e) => setFxSourceAmount(e.target.value)}
                className="col-span-5 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-extrabold"
                required
              />
              <select
                value={fxSourceAccountId}
                onChange={(e) => setFxSourceAccountId(e.target.value)}
                className="col-span-7 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold truncate"
                required
              >
                {(fxAction === 'compra' ? bsAccounts : usdAccounts).map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            {fxAction === 'compra' ? (
              <select
                value={fxMethodId}
                onChange={(e) => setFxMethodId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[11px]"
              >
                {BS_PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="text-slate-600 font-medium">Comisión Venta (%):</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={fxSellFeePct}
                    onChange={(e) => setFxSellFeePct(e.target.value)}
                    className="w-16 px-2 py-1 rounded border border-slate-300 bg-white text-xs font-bold text-right"
                  />
                  <span className="text-xs font-bold text-slate-500">%</span>
                </div>
              </div>
            )}
          </div>

          {/* Casilla Inferior Calculada y Bloqueada: Cuenta Destino */}
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <span className="block text-[10px] font-bold uppercase text-emerald-800">
              Cuenta Destino ({fxAction === 'compra' ? '$' : 'Bs.'}) — Calculado Automático
            </span>
            <div className="grid grid-cols-12 gap-2">
              <input
                type="text"
                readOnly
                disabled
                value={
                  fxAction === 'compra'
                    ? formatUSDFromCents(fxDestCalculatedCents)
                    : formatBSFromCents(fxDestCalculatedCents)
                }
                className="col-span-5 px-2.5 py-2 rounded-lg border border-emerald-300 bg-emerald-100/80 text-xs font-extrabold text-emerald-950 cursor-not-allowed"
              />
              <select
                value={fxDestAccountId}
                onChange={(e) => setFxDestAccountId(e.target.value)}
                className="col-span-7 px-2.5 py-2 rounded-lg border border-emerald-300 bg-white text-xs font-semibold truncate"
                required
              >
                {(fxAction === 'compra' ? usdAccounts : bsAccounts).map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>
            {fxFeeCents > 0 && (
              <p className="text-[11px] text-slate-600">
                Comisión en origen:{' '}
                <strong>
                  {formatMoneyByCurrency(fxFeeCents, fxAction === 'compra' ? 'BS' : 'USD')}
                </strong>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={!fxSourceAccountId || !fxDestAccountId}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0b132b] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold"
          >
            <ArrowRightLeft className="w-4 h-4 text-emerald-400" />
            Registrar {fxAction === 'compra' ? 'Compra de $' : 'Venta de $'}
          </button>
        </form>
      )}

      {/* HISTORIAL UNIFICADO EN CASCADA DEL MES */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            MOVIMIENTOS ({transactions.length})
          </span>
          {isClosed && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
              <Lock className="w-3 h-3" /> Cerrado
            </span>
          )}
        </div>

        {transactions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 text-center text-xs text-slate-400">
            Sin movimientos registrados en este mes.
          </div>
        ) : (
          <div className="space-y-2">
            {[...transactions].reverse().map((tx) => {
              const isIncome = tx.type === 'income';
              const isFx = tx.type === 'fx';
              const isEditing = editingTxId === tx.id;

              if (isEditing) {
                return (
                  <div
                    key={tx.id}
                    className="p-3 rounded-2xl bg-white border-2 border-slate-900 space-y-2"
                  >
                    <div className="grid grid-cols-12 gap-1.5">
                      <input
                        type="text"
                        value={editDraft.concept}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, concept: e.target.value })
                        }
                        className="col-span-7 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={editDraft.amount}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, amount: e.target.value })
                        }
                        className="col-span-5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
                      />
                    </div>
                    {tx.type === 'expense' && (
                      <select
                        value={editDraft.block}
                        onChange={(e) => setEditDraft({ ...editDraft, block: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                      >
                        {Object.values(BLOCKS_META).map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    )}
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingTxId(null)}
                        className="p-1.5 rounded-lg bg-slate-100 text-slate-700"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEditTx(tx)}
                        className="p-1.5 rounded-lg bg-emerald-600 text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              }

              if (isIncome) {
                return (
                  <div
                    key={tx.id}
                    className="p-3.5 rounded-2xl bg-[#0b132b] text-white border border-slate-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <p className="text-xs font-bold truncate">{tx.concept}</p>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {getAccountName(tx.accountId)} · Tasa Bs. {Number(tx.rateAtTx).toFixed(2)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-extrabold text-emerald-400">
                        +{formatMoneyByCurrency(tx.amountCents, tx.currency)}
                      </span>
                      {!isClosed && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditTx(tx)}
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(tx.id)}
                            className="p-1 text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              if (isFx) {
                return (
                  <div
                    key={tx.id}
                    className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <p className="text-xs font-bold text-slate-900 truncate">{tx.concept}</p>
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {getAccountName(tx.sourceAccountId)} → {getAccountName(tx.destAccountId)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Sale:{' '}
                        {formatMoneyByCurrency(
                          tx.sourceAmountCents + (tx.feeCents || 0),
                          tx.sourceCurrency
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-extrabold text-indigo-700">
                        +{formatMoneyByCurrency(tx.destAmountCents, tx.destCurrency)}
                      </span>
                      {!isClosed && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditTx(tx)}
                            className="p-1 text-slate-400 hover:text-slate-800"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTransaction(tx.id)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }

              const blkMeta = BLOCKS_META[tx.block] || BLOCKS_META.variables;
              return (
                <div
                  key={tx.id}
                  className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${blkMeta.badgeClass}`}
                      >
                        {blkMeta.shortLabel}
                      </span>
                      <p className="text-xs font-bold text-slate-900 truncate">{tx.concept}</p>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {getAccountName(tx.accountId)}
                      {tx.feeCents > 0 &&
                        ` · Com: ${formatMoneyByCurrency(tx.feeCents, tx.currency)}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-extrabold text-rose-600">
                      -{formatMoneyByCurrency(tx.amountCents + (tx.feeCents || 0), tx.currency)}
                    </span>
                    {!isClosed && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditTx(tx)}
                          className="p-1 text-slate-400 hover:text-slate-800"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(tx.id)}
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
