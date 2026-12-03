import { FREQUENCIES } from '../data/initialState';

// Precisión monetaria estricta en céntimos enteros
export const toCents = (val) => {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100);
};

export const fromCents = (cents) => {
  if (!Number.isFinite(cents)) return 0;
  return Math.round(cents) / 100;
};

export const formatUSDFromCents = (cents) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(fromCents(cents));

export const formatBSFromCents = (cents) =>
  `Bs. ${new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(fromCents(cents))}`;

export const formatMoneyByCurrency = (cents, currency) =>
  currency === 'BS' ? formatBSFromCents(cents) : formatUSDFromCents(cents);

export const convertCents = (amountCents, fromCurrency, toCurrency, rate) => {
  if (!rate || rate <= 0 || fromCurrency === toCurrency) return amountCents;
  const amount = fromCents(amountCents);
  if (fromCurrency === 'USD' && toCurrency === 'BS') {
    return toCents(amount * rate);
  }
  if (fromCurrency === 'BS' && toCurrency === 'USD') {
    return toCents(amount / rate);
  }
  return amountCents;
};

/**
 * Comisión bancaria nacional en Bs.:
 * - Pago Móvil / Transf. Interbancaria: 0.30%, con mínimo base de 14.00 Bs. si monto <= 4667.00 Bs.
 * - Punto de Venta / Mismo Banco: 0.00%
 */
export const calculateBsBankFeeCents = (amountBsCents, methodId) => {
  if (amountBsCents <= 0) return 0;
  if (methodId === 'pago_movil' || methodId === 'transf_inter') {
    if (amountBsCents <= 466700) {
      return 1400; // 14.00 Bs. base
    }
    return Math.round(amountBsCents * 0.003);
  }
  return 0;
};

export const calculateExpenseFeeCents = ({
  amountCents,
  accountType,
  methodId,
  customFeePercent,
}) => {
  if (amountCents <= 0) return 0;
  if (accountType === 'nacional_bs') {
    return calculateBsBankFeeCents(amountCents, methodId);
  }
  const pct = Number(customFeePercent);
  if (!Number.isFinite(pct) || pct <= 0) return 0;
  return Math.round(amountCents * (pct / 100));
};

/**
 * Prorrateo independiente para Deudas y Metas de Ahorro:
 * - Si term === 'manual': toma el monto tal cual sin prorratear.
 * - Si term es 1..12 meses: divide entre (meses * factor de frecuencia).
 */
export const calculateProratedBudgetItem = (totalCents, term, paymentFrequency) => {
  if (term === 'manual') {
    return {
      periodicCents: totalCents,
      totalInstallments: 1,
      isManual: true,
    };
  }
  const months = Math.max(1, Math.min(12, parseInt(term, 10) || 1));
  const freqObj = FREQUENCIES[paymentFrequency] || FREQUENCIES.mensual;
  const totalInstallments = months * freqObj.perMonthFactor;
  const periodicCents = Math.round(totalCents / totalInstallments);
  return {
    periodicCents,
    totalInstallments,
    isManual: false,
  };
};

// Evalúa los 4 bloques del presupuesto del mes en céntimos USD
// Aplicando la frecuencia activa (semanal / quincenal / mensual) sobre el mes
export const evaluateMonthBudget = (monthData, totalIncomeUSDCents, rateVal = 937) => {
  const items = monthData?.budgetItems || [];
  const freqObj = FREQUENCIES[monthData?.frequency || 'mensual'] || FREQUENCIES.mensual;
  const divisor = freqObj.perMonthFactor || 1;

  const rawBlockTotalsCents = { fijos: 0, variables: 0, deudas: 0, ahorros: 0 };

  const enrichedItems = items.map((item) => {
    const rawCents = item.amountCents || 0;
    const baseUSDCents =
      item.currency === 'BS' ? convertCents(rawCents, 'BS', 'USD', rateVal) : rawCents;

    let itemMonthlyUSDCents = baseUSDCents;
    let totalInstallments = 1;
    let isManual = true;

    if (item.block === 'deudas' || item.block === 'ahorros') {
      const goalRawCents = item.totalGoalCents ?? rawCents;
      const goalUSDCents =
        item.currency === 'BS' ? convertCents(goalRawCents, 'BS', 'USD', rateVal) : goalRawCents;

      const res = calculateProratedBudgetItem(
        goalUSDCents,
        item.term || 'manual',
        item.paymentFrequency || 'mensual'
      );
      itemMonthlyUSDCents = res.periodicCents;
      totalInstallments = res.totalInstallments;
      isManual = res.isManual;
    }

    if (rawBlockTotalsCents[item.block] !== undefined) {
      rawBlockTotalsCents[item.block] += itemMonthlyUSDCents;
    }

    const scaledItemCents = Math.round(itemMonthlyUSDCents / divisor);

    return {
      ...item,
      periodicCents: scaledItemCents,
      monthlyPeriodicCents: itemMonthlyUSDCents,
      totalInstallments,
      isManual,
    };
  });

  const blockTotalsCents = {
    fijos: Math.round(rawBlockTotalsCents.fijos / divisor),
    variables: Math.round(rawBlockTotalsCents.variables / divisor),
    deudas: Math.round(rawBlockTotalsCents.deudas / divisor),
    ahorros: Math.round(rawBlockTotalsCents.ahorros / divisor),
  };

  const totalBudgetedUSDCents =
    blockTotalsCents.fijos +
    blockTotalsCents.variables +
    blockTotalsCents.deudas +
    blockTotalsCents.ahorros;

  const percentages = {
    fijos:
      totalBudgetedUSDCents > 0
        ? Math.round((blockTotalsCents.fijos / totalBudgetedUSDCents) * 1000) / 10
        : 0,
    variables:
      totalBudgetedUSDCents > 0
        ? Math.round((blockTotalsCents.variables / totalBudgetedUSDCents) * 1000) / 10
        : 0,
    deudas:
      totalBudgetedUSDCents > 0
        ? Math.round((blockTotalsCents.deudas / totalBudgetedUSDCents) * 1000) / 10
        : 0,
    ahorros:
      totalBudgetedUSDCents > 0
        ? Math.round((blockTotalsCents.ahorros / totalBudgetedUSDCents) * 1000) / 10
        : 0,
  };

  const exceedsIncome = totalIncomeUSDCents > 0 && totalBudgetedUSDCents > totalIncomeUSDCents;
  const deficitUSDCents = exceedsIncome ? totalBudgetedUSDCents - totalIncomeUSDCents : 0;

  return {
    enrichedItems,
    blockTotalsCents,
    totalBudgetedUSDCents,
    percentages,
    exceedsIncome,
    deficitUSDCents,
    frequencyDivisor: divisor,
    frequencyShortUnit: freqObj.shortUnit,
  };
};

// Evalúa movimientos de un mes y calcula flujo neto por cuenta
export const evaluateMonthTransactions = (monthData) => {
  const txs = monthData?.transactions || [];
  let totalIncomeUSDCents = 0;
  const executedByBlockUSDCents = { fijos: 0, variables: 0, deudas: 0, ahorros: 0 };
  const netDeltaByAccountCents = {};

  const addDelta = (accId, deltaCents) => {
    if (!accId) return;
    netDeltaByAccountCents[accId] = (netDeltaByAccountCents[accId] || 0) + deltaCents;
  };

  txs.forEach((tx) => {
    const rate = tx.rateAtTx || 1;

    if (tx.type === 'income') {
      const amountCents = tx.amountCents || 0;
      const usdCents =
        tx.currency === 'USD' ? amountCents : convertCents(amountCents, 'BS', 'USD', rate);
      totalIncomeUSDCents += usdCents;
      addDelta(tx.accountId, amountCents);
    } else if (tx.type === 'expense') {
      const amountCents = tx.amountCents || 0;
      const feeCents = tx.feeCents || 0;
      const totalOutCents = amountCents + feeCents;
      const usdCents =
        tx.currency === 'USD' ? totalOutCents : convertCents(totalOutCents, 'BS', 'USD', rate);

      if (executedByBlockUSDCents[tx.block] !== undefined) {
        executedByBlockUSDCents[tx.block] += usdCents;
      }
      addDelta(tx.accountId, -totalOutCents);
    } else if (tx.type === 'fx') {
      const sourceOutCents = (tx.sourceAmountCents || 0) + (tx.feeCents || 0);
      const destInCents = tx.destAmountCents || 0;
      addDelta(tx.sourceAccountId, -sourceOutCents);
      addDelta(tx.destAccountId, destInCents);
    }
  });

  return {
    totalIncomeUSDCents,
    executedByBlockUSDCents,
    netDeltaByAccountCents,
  };
};

// Arrastre automático en cadena de Enero (0) a Diciembre (11) para Flujo de Caja
export const computeYearAccountBalances = (yearData, accounts) => {
  const chain = {};
  const baseBalances = yearData?.baseBalancesCents || {};

  for (let m = 0; m < 12; m++) {
    chain[m] = {};
    const monthObj = yearData?.months?.[m];
    const { netDeltaByAccountCents } = evaluateMonthTransactions(monthObj);

    accounts.forEach((acc) => {
      const openingCents =
        m === 0 ? baseBalances[acc.id] || 0 : chain[m - 1][acc.id]?.closingCents || 0;
      const deltaCents = netDeltaByAccountCents[acc.id] || 0;
      const closingCents = openingCents + deltaCents;

      chain[m][acc.id] = {
        openingCents,
        deltaCents,
        closingCents,
      };
    });
  }

  return chain;
};

/**
 * Determina meses anteriores culminados y no cerrados respecto al mes seleccionado
 * o al mes calendario actual si el año seleccionado es menor.
 */
export const getUnclosedCulminatedPreviousMonths = (yearData, activeYear, activeMonth) => {
  const now = new Date();
  const realYear = now.getFullYear();
  const realMonth = now.getMonth();

  let maxCulminatedIdx = -1;
  if (activeYear < realYear) {
    maxCulminatedIdx = 11;
  } else if (activeYear === realYear) {
    maxCulminatedIdx = Math.min(activeMonth - 1, realMonth - 1);
  } else {
    maxCulminatedIdx = activeMonth - 1;
  }

  const pending = [];
  for (let i = 0; i <= maxCulminatedIdx; i++) {
    if (!yearData?.months?.[i]?.closed) {
      pending.push(i);
    }
  }
  return pending;
};
