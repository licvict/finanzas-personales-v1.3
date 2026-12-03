export const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export const FREQUENCIES = {
  semanal: { id: 'semanal', label: 'Semanal', periodsPerYear: 52, perMonthFactor: 4, shortUnit: 'sem' },
  quincenal: { id: 'quincenal', label: 'Quincenal', periodsPerYear: 26, perMonthFactor: 2, shortUnit: 'quinc' },
  mensual: { id: 'mensual', label: 'Mensual', periodsPerYear: 12, perMonthFactor: 1, shortUnit: 'mes' },
};

export const TERM_OPTIONS = [
  { value: 'manual', label: 'Manual' },
  { value: '1', label: '1 Mes' },
  { value: '2', label: '2 Meses' },
  { value: '3', label: '3 Meses' },
  { value: '4', label: '4 Meses' },
  { value: '5', label: '5 Meses' },
  { value: '6', label: '6 Meses' },
  { value: '7', label: '7 Meses' },
  { value: '8', label: '8 Meses' },
  { value: '9', label: '9 Meses' },
  { value: '10', label: '10 Meses' },
  { value: '11', label: '11 Meses' },
  { value: '12', label: '12 Meses' },
];

export const BLOCKS_META = {
  fijos: {
    id: 'fijos',
    label: 'Gastos Fijos',
    shortLabel: 'Fijos',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    barClass: 'bg-indigo-600',
    hasProration: false,
  },
  variables: {
    id: 'variables',
    label: 'Gastos Variables',
    shortLabel: 'Variables',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    barClass: 'bg-amber-500',
    hasProration: false,
  },
  deudas: {
    id: 'deudas',
    label: 'Deudas',
    shortLabel: 'Deudas',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    barClass: 'bg-rose-600',
    hasProration: true,
  },
  ahorros: {
    id: 'ahorros',
    label: 'Metas de Ahorro',
    shortLabel: 'Ahorros',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    barClass: 'bg-emerald-600',
    hasProration: true,
  },
};

export const ACCOUNT_TYPES = {
  nacional_bs: {
    id: 'nacional_bs',
    label: 'Banco Nacional (Moneda Nacional Bs.)',
    shortLabel: 'Banco Nacional Bs.',
    currency: 'BS',
  },
  nacional_usd: {
    id: 'nacional_usd',
    label: 'Banco Nacional (Moneda Extranjera $)',
    shortLabel: 'Banco Nacional $',
    currency: 'USD',
  },
  externo_usd: {
    id: 'externo_usd',
    label: 'Monedero / Externo ($)',
    shortLabel: 'Monedero / Externo',
    currency: 'USD',
  },
};

export const EXTERNAL_PLATFORMS = [
  { id: 'zelle', label: 'Zelle', defaultFeePercent: 0 },
  { id: 'paypal', label: 'PayPal', defaultFeePercent: 5.4 },
  { id: 'binance', label: 'Binance', defaultFeePercent: 0 },
  { id: 'western_union', label: 'Western Union', defaultFeePercent: 0 },
  { id: 'efectivo', label: 'Efectivo ($)', defaultFeePercent: 0 },
];

export const BS_PAYMENT_METHODS = [
  { id: 'pago_movil', label: 'Pago Móvil (0,30% / mín. 14 Bs.)', isInterbank: true },
  { id: 'transf_inter', label: 'Transf. Interbancaria (0,30% / mín. 14 Bs.)', isInterbank: true },
  { id: 'pos', label: 'Punto de Venta (0,00%)', isInterbank: false },
  { id: 'transf_mismo', label: 'Transf. Mismo Banco (0,00%)', isInterbank: false },
];

export const createEmptyMonth = () => ({
  frequency: 'mensual',
  budgetItems: [],
  transactions: [],
  closed: false,
  closedAt: null,
});

export const createInitialYearData = () => {
  const months = {};
  for (let i = 0; i < 12; i++) {
    months[i] = createEmptyMonth();
  }
  return {
    months,
    baseBalancesCents: {}, // { [accountId]: number } ajustes manuales opcionales en Enero
  };
};

export const createInitialAppState = () => {
  const currentYear = new Date().getFullYear();
  const todayISO = new Date().toISOString().slice(0, 10);
  return {
    activeYear: currentYear,
    activeMonth: 0, // Enero
    accounts: [], // Inicia vacío; el usuario crea sus bancos nacionales y monederos, todos con saldo 0.00
    rates: [
      {
        id: 'rate_init',
        date: todayISO,
        value: 50.0,
        note: 'Tasa BCV inicial',
      },
    ],
    activeRateId: 'rate_init',
    years: {
      [currentYear]: createInitialYearData(),
    },
    archivedYears: [],
  };
};
