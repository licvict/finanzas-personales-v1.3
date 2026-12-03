import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  ArrowRightLeft,
  TrendingUp,
  TrendingDown,
  Lock,
  Check,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  BLOCKS_META,
  BS_PAYMENT_METHODS,
  MONTHS,
} from '../data/initialState';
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
  activeMonth,
  monthData,
  accounts,
  activeRate,
  budgetSummary,
  txSummary,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  onNavigateCashflow,
}) {
  const isClosed = Boolean(monthData?.closed);
  const rateVal = activeRate?.value || 50;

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
  const [fxSellFeePct, setFxSellFeePct] = useState('0.00'); // 0,00% por defecto en venta

  // Edición en historial unificado
  const [editingTxId, setEditingTxId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  const bsAccounts = accounts.filter((a) => a.currency === 'BS');
  const usdAccounts = accounts.filter((a) => a.currency === 'USD');

  // Sincronizar cuentas por defecto cuando cambian las cuentas disponibles
  useEffect(() => {
    const validInc = accounts.filter((a) => a.currency === incCurrency);
    if (!validInc.some((a) => a.id === incAccountId)) {
      setIncAccountId(validInc[0]?.id || '');
    }
  }, [accounts, incCurrency, incAccountId]);

  useEffect(() => {
    if (!accounts.some((a) => a.id === expAccountId)) {
      setExpAccountId(accounts[0]?.id || '');
    }
  }, [accounts, expAccountId]);

  useEffect(() => {
    const acc = accounts.find((a) => a.id === expAccountId);
    if (acc?.type === 'nacional_usd') {
      setExpCustomFeePct('3.00'); // IGTF por defecto en Banco Nacional Moneda Extranjera
    } else if (acc?.type === 'externo_usd') {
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
      setFxSellFeePct('0.00'); // Por defecto 0,00% en Venta
    }
  }, [fxAction, accounts, bsAccounts, usdAccounts, fxSourceAccountId, fxDestAccountId]);

  // Cálculos previos en tiempo real para Gastos
  const selectedExpAccount = accounts.find((a) => a.id === expAccountId);
  const expAmountCents = toCents(expAmount);
  const expFeeCents = selectedExpAccount
    ? calculateExpenseFeeCents({
        amountCents: expAmountCents,
        accountType: selectedExpAccount.type,
        methodId: expMethodId,
        customFeePercent: expCustomFeePct,
      })
    : 0;

  // Cálculos previos en tiempo real para Compra / Venta $
  const fxSourceAmountCents = toCents(fxSourceAmount);
  const fxDestCalculatedCents =
    fxSourceAmountCents > 0
      ? fxAction === 'compra'
        ? convertCents(fxSourceAmountCents, 'BS', 'USD', rateVal) // Equivalente limpio en $
        : convertCents(fxSourceAmountCents, 'USD', 'BS', rateVal) // Equivalente limpio en Bs.
      : 0;

  const fxFeeCents =
    fxSourceAmountCents > 0
      ? fxAction === 'compra'
        ? calculateBsBankFeeCents(fxSourceAmountCents, fxMethodId)
        : Math.round(fxSourceAmountCents * ((Number(fxSellFeePct) || 0) / 100))
      : 0;

  // Handlers de envío
  const handleAddIncome = (e) => {
    e.preventDefault();
    if (isClosed) return;
    const amountCents = toCents(incAmount);
    if (!incConcept.trim() || amountCents <= 0 || !incAccountId) return;

    onAddTransaction({
      type: 'income',
      concept: incConcept.trim(),
      amountCents,
      currency: incCurrency,
      accountId: incAccountId,
      rateAtTx: rateVal,
      date: new Date().toISOString().slice(0, 10),
    });

    setIncConcept('');
    setIncAmount('');
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (isClosed || !selectedExpAccount) return;
    if (!expConcept.trim() || expAmountCents <= 0) return;

    onAddTransaction({
      type: 'expense',
      block: expBlock,
      concept: expConcept.trim(),
      amountCents: expAmountCents,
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

  // Edición en cascada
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

  const getAccountName = (id) => accounts.find((a) => a.id === id)?.name || 'Cuenta eliminada';
  const transactions = monthData?.transactions || [];

  return (
    <div className="p-4 space-y-4">
      {/* Aviso si aún no hay cuentas creadas */}
      {accounts.length === 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 flex items-center justify-between gap-2 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Crea primero tus bancos o monederos para registrar movimientos.</span>
          </div>
          <button
            type="button"
            onClick={onNavigateCashflow}
            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-600 text-white font-bold"
          >
            Crear
          </button>
        </div>
      )}

      {/* BLOQUE SUPERIOR OSCURO: INGRESOS */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">
              Ingresos · {MONTHS[activeMonth]}
            </p>
            <p className="text-xl font-extrabold text-emerald-400">
              {formatUSDFromCents(txSummary.totalIncomeUSDCents)}
            </p>
          </div>
          <span className="text-[11px] text-slate-400">
            {formatBSFromCents(
              convertCents(txSummary.totalIncomeUSDCents, 'USD', 'BS', rateVal)
            )}
          </span>
        </div>

        {!isClosed && accounts.length > 0 && (
          <form onSubmit={handleAddIncome} className="space-y-2 pt-2 border-t border-slate-800">
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="text"
                placeholder="Concepto ingreso"
                value={incConcept}
                onChange={(e) => setIncConcept(e.target.value)}
                className="col-span-2 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
                required
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="Monto"
                value={incAmount}
                onChange={(e) => setIncAmount(e.target.value)}
                className="col-span-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <select
                value={incCurrency}
                onChange={(e) => setIncCurrency(e.target.value)}
                className="col-span-1 px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-bold text-emerald-400 focus:outline-none"
              >
                <option value="USD">$ USD</option>
                <option value="BS">Bs.</option>
              </select>

              <select
                value={incAccountId}
                onChange={(e) => setIncAccountId(e.target.value)}
                className="col-span-2 px-2.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none"
                required
              >
                {accounts
                  .filter((a) => a.currency === incCurrency)
                  .map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition"
            >
              <Plus className="w-4 h-4" />
              Sumar Ingreso
            </button>
          </form>
        )}
      </div>

      {/* SELECTOR DE MODO OPERATIVO */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2.5 flex items-center justify-between gap-2">
        <label htmlFor="modeSelect" className="text-xs font-bold text-slate-600 pl-1">
          Modo Operativo:
        </label>
        <select
          id="modeSelect"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold focus:outline-none"
        >
          <option value="gastos">Registro de Gastos</option>
          <option value="fx">Compra/Venta $</option>
        </select>
      </div>

      {/* MODO 1: REGISTRO DE GASTOS */}
      {mode === 'gastos' && (
        <>
          {/* Tarjetas de Topes vs Ejecutado de los 4 Bloques */}
          <div className="grid grid-cols-2 gap-2">
            {Object.values(BLOCKS_META).map((blk) => {
              const cap = budgetSummary.blockTotalsCents[blk.id] || 0;
              const exec = txSummary.executedByBlockUSDCents[blk.id] || 0;
              const over = cap > 0 && exec > cap;
              return (
                <div
                  key={blk.id}
                  className={`p-2.5 rounded-xl border ${
                    over ? 'bg-rose-50 border-rose-300' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700">{blk.shortLabel}</span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {budgetSummary.percentages[blk.id]}%
                    </span>
                  </div>
                  <p className={`text-xs font-extrabold mt-1 ${over ? 'text-rose-700' : 'text-slate-900'}`}>
                    {formatUSDFromCents(exec)}
                  </p>
                  <p className="text-[10px] text-slate-500">Tope: {formatUSDFromCents(cap)}</p>
                </div>
              );
            })}
          </div>

          {/* Formulario de Registro de Gasto */}
          {!isClosed && accounts.length > 0 && (
            <form
              onSubmit={handleAddExpense}
              className="bg-white rounded-2xl border border-slate-200 p-3.5 space-y-2.5"
            >
              <div className="grid grid-cols-4 gap-1">
                {Object.values(BLOCKS_META).map((blk) => (
                  <button
                    key={blk.id}
                    type="button"
                    onClick={() => setExpBlock(blk.id)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                      expBlock === blk.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {blk.shortLabel}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="Concepto gasto"
                  value={expConcept}
                  onChange={(e) => setExpConcept(e.target.value)}
                  className="col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none"
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder={`Monto ${selectedExpAccount?.currency === 'BS' ? 'Bs.' : '$'}`}
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  className="col-span-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Cuenta Origen
                </label>
                <select
                  value={expAccountId}
                  onChange={(e) => setExpAccountId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({acc.currency})
                    </option>
                  ))}
                </select>
              </div>

              {/* Reglas de Comisión / IGTF */}
              {selectedExpAccount?.type === 'nacional_bs' ? (
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                    Método de Pago (Banca Nacional Bs.)
                  </label>
                  <select
                    value={expMethodId}
                    onChange={(e) => setExpMethodId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                  >
                    {BS_PAYMENT_METHODS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-700 font-medium">
                    {selectedExpAccount?.type === 'nacional_usd'
                      ? 'IGTF Bancario ($)'
                      : 'Comisión Plataforma ($)'}
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={expCustomFeePct}
                      onChange={(e) => setExpCustomFeePct(e.target.value)}
                      className="w-16 px-2 py-1 rounded border border-slate-300 bg-white text-xs font-bold text-right"
                    />
                    <span className="text-xs font-bold text-slate-500">%</span>
                  </div>
                </div>
              )}

              {expAmountCents > 0 && selectedExpAccount && (
                <div className="flex items-center justify-between text-[11px] bg-slate-100 px-3 py-2 rounded-xl">
                  <span className="text-slate-600">
                    Comisión/Impuesto:{' '}
                    <strong>{formatMoneyByCurrency(expFeeCents, selectedExpAccount.currency)}</strong>
                  </span>
                  <span className="font-extrabold text-slate-900">
                    Total:{' '}
                    {formatMoneyByCurrency(
                      expAmountCents + expFeeCents,
                      selectedExpAccount.currency
                    )}
                  </span>
                </div>
              )}

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                <TrendingDown className="w-4 h-4 text-rose-400" />
                Registrar Egreso
              </button>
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
            <span className="text-xs font-bold text-slate-700">Operación Cambiaria</span>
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
                    ? 'bg-indigo-600 text-white'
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
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none"
          />

          {/* Casilla Superior: Monto que sale + Cuenta Origen */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-slate-500">
                Sale de Cuenta Origen ({fxAction === 'compra' ? 'Bs.' : '$'})
              </span>
              <span className="text-[10px] text-slate-500">
                Tasa BCV: Bs. {Number(rateVal).toFixed(2)}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder={fxAction === 'compra' ? 'Monto Bs.' : 'Monto $'}
                value={fxSourceAmount}
                onChange={(e) => setFxSourceAmount(e.target.value)}
                className="col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold"
                required
              />
              <select
                value={fxSourceAccountId}
                onChange={(e) => setFxSourceAccountId(e.target.value)}
                className="col-span-3 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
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
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-600">Comisión salida ($):</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={fxSellFeePct}
                    onChange={(e) => setFxSellFeePct(e.target.value)}
                    className="w-16 px-2 py-1 rounded border border-slate-300 bg-white text-xs font-bold text-right"
                  />
                  <span className="text-slate-500 font-bold">%</span>
                </div>
              </div>
            )}
          </div>

          {/* Casilla Inferior Bloqueada: Monto calculado que entra + Cuenta Destino */}
          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2">
            <span className="block text-[10px] font-bold uppercase text-emerald-800">
              Entra limpio a Cuenta Destino ({fxAction === 'compra' ? '$' : 'Bs.'})
            </span>
            <div className="grid grid-cols-5 gap-2">
              <input
                type="text"
                readOnly
                disabled
                value={
                  fxAction === 'compra'
                    ? formatUSDFromCents(fxDestCalculatedCents)
                    : formatBSFromCents(fxDestCalculatedCents)
                }
                className="col-span-2 px-2.5 py-2 rounded-lg border border-emerald-300 bg-emerald-100/70 text-xs font-extrabold text-emerald-950 cursor-not-allowed"
              />
              <select
                value={fxDestAccountId}
                onChange={(e) => setFxDestAccountId(e.target.value)}
                className="col-span-3 px-2.5 py-2 rounded-lg border border-emerald-300 bg-white text-xs"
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
                Comisión descontada en origen:{' '}
                <strong>
                  {formatMoneyByCurrency(fxFeeCents, fxAction === 'compra' ? 'BS' : 'USD')}
                </strong>
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
          >
            <ArrowRightLeft className="w-4 h-4 text-emerald-400" />
            Ejecutar {fxAction === 'compra' ? 'Compra de $' : 'Venta de $'}
          </button>
        </form>
      )}

      {/* LISTA UNIFICADA EN CASCADA (HISTORIAL DEL MES) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Historial del Mes ({transactions.length})
          </h2>
          {isClosed && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600">
              <Lock className="w-3 h-3" /> Solo lectura
            </span>
          )}
        </div>

        {transactions.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center text-xs text-slate-400">
            No hay movimientos registrados en {MONTHS[activeMonth]}.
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
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={editDraft.concept}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, concept: e.target.value })
                        }
                        className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={editDraft.amount}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, amount: e.target.value })
                        }
                        className="col-span-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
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

              // Ingreso resaltado con el diseño oscuro del bloque superior
              if (isIncome) {
                return (
                  <div
                    key={tx.id}
                    className="p-3.5 rounded-2xl bg-slate-900 text-white border border-slate-800 flex items-center justify-between gap-2"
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

              // Compra / Venta $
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
                        Sale: {formatMoneyByCurrency(tx.sourceAmountCents + (tx.feeCents || 0), tx.sourceCurrency)} · Tasa Bs. {Number(tx.rateAtTx).toFixed(2)}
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
                            className="p-1 text-slate-400 hover:text-slate-700"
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

              // Egreso normal
              const blkMeta = BLOCKS_META[tx.block] || BLOCKS_META.variables;
              return (
                <div
                  key={tx.id}
                  className="p-3.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${blkMeta.badgeClass}`}>
                        {blkMeta.shortLabel}
                      </span>
                      <p className="text-xs font-bold text-slate-900 truncate">{tx.concept}</p>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {getAccountName(tx.accountId)}
                      {tx.feeCents > 0 &&
                        ` · Com/Imp: ${formatMoneyByCurrency(tx.feeCents, tx.currency)}`}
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
                          className="p-1 text-slate-400 hover:text-slate-700"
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
