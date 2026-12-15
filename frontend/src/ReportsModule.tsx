import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Download,
  Printer,
  DollarSign,
  Truck,
  Layers,
  Wallet,
  AlertTriangle,
  Package,
  Calendar,
} from 'lucide-react';

export type ReportSubmoduleId =
  | 'rep_sales'
  | 'rep_profitability'
  | 'rep_purchases'
  | 'rep_inventory'
  | 'rep_cash';

interface ReportsModuleProps {
  activeReport: ReportSubmoduleId;
  onSelectReport: (id: ReportSubmoduleId) => void;
  sales: any[];
  purchaseEntries: any[];
  warehouseStocks: any[];
  cashRegisters: any[];
  cashMovements: any[];
  products: any[];
  branches: any[];
  selectedBranchId: string;
  canExport?: boolean;
}

type DatePreset = 'today' | 'week' | '30d' | 'month' | 'prev_month' | 'all';
type GroupByMode = 'day' | 'week' | 'month';

const toIsoDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const getRecordDateStr = (raw: any): string => {
  if (!raw) return '';
  const str = String(raw);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return '';
  return toIsoDate(parsed);
};

const formatBs = (val: number): string =>
  `Bs. ${Number(val || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatAxisTick = (val: number): string => {
  if (val >= 1000) {
    return val.toLocaleString('es-BO', { maximumFractionDigits: 0 });
  }
  return String(Math.round(val));
};

const getBucketKeyAndLabel = (dateStr: string, groupBy: GroupByMode): { key: string; label: string } => {
  if (!dateStr) return { key: 'sin-fecha', label: 'Sin fecha' };
  const [yStr, mStr, dStr] = dateStr.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);

  if (groupBy === 'month') {
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    return {
      key: `${yStr}-${mStr}`,
      label: `${months[(m - 1) % 12]} ${yStr}`,
    };
  }

  if (groupBy === 'week') {
    const dt = new Date(y, m - 1, d);
    const dayOfWeek = dt.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(dt);
    monday.setDate(dt.getDate() + diffToMonday);
    const monStr = toIsoDate(monday);
    return {
      key: monStr,
      label: `Sem ${monStr.slice(8, 10)}/${monStr.slice(5, 7)}`,
    };
  }

  return {
    key: dateStr,
    label: `${dStr}/${mStr}`,
  };
};

interface ChartSeriesItem {
  key: string;
  label: string;
  v1: number;
  v2?: number;
}

const GroupedBarChart: React.FC<{
  title: string;
  series1Label: string;
  series1Color: string;
  series2Label?: string;
  series2Color?: string;
  data: ChartSeriesItem[];
  emptyMessage?: string;
}> = ({
  title,
  series1Label,
  series1Color,
  series2Label,
  series2Color = '#ea580c',
  data,
  emptyMessage = 'No hay registros en el rango de fechas seleccionado.',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxRaw = useMemo(() => {
    let m = 0;
    for (const item of data) {
      if (item.v1 > m) m = item.v1;
      if (item.v2 && item.v2 > m) m = item.v2;
    }
    return m;
  }, [data]);

  // Escala amigable redondeada
  const niceMax = useMemo(() => {
    if (maxRaw <= 0) return 1000;
    const pow = Math.pow(10, Math.floor(Math.log10(maxRaw)));
    const norm = maxRaw / pow;
    let niceNorm = 1;
    if (norm <= 1) niceNorm = 1;
    else if (norm <= 1.2) niceNorm = 1.2;
    else if (norm <= 2) niceNorm = 2;
    else if (norm <= 2.5) niceNorm = 2.5;
    else if (norm <= 4) niceNorm = 4;
    else if (norm <= 5) niceNorm = 5;
    else if (norm <= 8) niceNorm = 8;
    else niceNorm = 10;
    return niceNorm * pow;
  }, [maxRaw]);

  const ticks = [niceMax, niceMax * 0.75, niceMax * 0.5, niceMax * 0.25, 0];

  const svgWidth = Math.max(760, data.length * 72 + 100);
  const svgHeight = 320;
  const padLeft = 64;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 48;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">{title}</h3>
          <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: series1Color }} />
              {series1Label}
            </span>
            {series2Label && (
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: series2Color }} />
                {series2Label}
              </span>
            )}
          </div>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs flex items-center gap-4 shadow-md animate-in fade-in duration-100">
            <span className="font-bold text-teal-300">{data[hoveredIdx].label}</span>
            <span>
              {series1Label}: <strong>{formatBs(data[hoveredIdx].v1)}</strong>
            </span>
            {series2Label && data[hoveredIdx].v2 !== undefined && (
              <span>
                {series2Label}: <strong>{formatBs(data[hoveredIdx].v2 || 0)}</strong>
              </span>
            )}
          </div>
        )}
      </div>

      {data.length === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
          <BarChart3 className="w-10 h-10 text-slate-300 mb-2" />
          <p className="text-xs font-medium">{emptyMessage}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full min-w-[600px] h-72 select-none"
            role="img"
            aria-label={title}
          >
            {/* Gridlines & Y-Axis Ticks */}
            {ticks.map((t, idx) => {
              const y = padTop + plotH - (t / niceMax) * plotH;
              return (
                <g key={idx}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={svgWidth - padRight}
                    y2={y}
                    stroke="currentColor"
                    className={t === 0 ? 'text-slate-300 dark:text-slate-700' : 'text-slate-100 dark:text-slate-800'}
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-slate-500 text-[11px] font-medium"
                  >
                    {formatAxisTick(t)}
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {data.map((item, idx) => {
              const slotW = plotW / data.length;
              const cx = padLeft + slotW * idx + slotW / 2;
              const hasSecond = Boolean(series2Label);
              const barW = Math.min(hasSecond ? 34 : 46, Math.max(12, slotW * (hasSecond ? 0.34 : 0.48)));
              const gap = hasSecond ? 6 : 0;

              const h1 = Math.max(item.v1 > 0 ? 4 : 0, (Math.max(0, item.v1) / niceMax) * plotH);
              const y1 = padTop + plotH - h1;
              const x1 = hasSecond ? cx - barW - gap / 2 : cx - barW / 2;

              const v2Val = Math.max(0, item.v2 || 0);
              const h2 = hasSecond ? Math.max(v2Val > 0 ? 4 : 0, (v2Val / niceMax) * plotH) : 0;
              const y2 = padTop + plotH - h2;
              const x2 = cx + gap / 2;

              const isHovered = hoveredIdx === idx;

              return (
                <g
                  key={item.key}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="cursor-pointer"
                >
                  {/* Hover column highlight */}
                  <rect
                    x={padLeft + slotW * idx + 4}
                    y={padTop}
                    width={Math.max(8, slotW - 8)}
                    height={plotH}
                    rx={8}
                    className={isHovered ? 'fill-slate-100/80 dark:fill-slate-800/50' : 'fill-transparent'}
                  />

                  {/* Bar 1 */}
                  {h1 > 0 && (
                    <rect
                      x={x1}
                      y={y1}
                      width={barW}
                      height={h1}
                      rx={5}
                      fill={series1Color}
                      opacity={hoveredIdx === null || isHovered ? 1 : 0.65}
                    />
                  )}

                  {/* Bar 2 */}
                  {hasSecond && h2 > 0 && (
                    <rect
                      x={x2}
                      y={y2}
                      width={barW}
                      height={h2}
                      rx={5}
                      fill={series2Color}
                      opacity={hoveredIdx === null || isHovered ? 1 : 0.65}
                    />
                  )}

                  {/* Value above bar on hover */}
                  {isHovered && (
                    <text
                      x={cx}
                      y={Math.max(12, Math.min(y1, hasSecond ? y2 : y1) - 6)}
                      textAnchor="middle"
                      className="fill-slate-700 dark:fill-slate-200 text-[10px] font-bold"
                    >
                      {formatBs(item.v1)}
                    </text>
                  )}

                  {/* X-axis label */}
                  <text
                    x={cx}
                    y={padTop + plotH + 20}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 text-[11px] font-medium"
                  >
                    {item.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </div>
  );
};

export const ReportsModule: React.FC<ReportsModuleProps> = ({
  activeReport,
  onSelectReport,
  sales,
  purchaseEntries,
  warehouseStocks,
  cashRegisters,
  cashMovements,
  products,
  branches,
  selectedBranchId,
  canExport = true,
}) => {
  const [preset, setPreset] = useState<DatePreset>('30d');
  const [dateFrom, setDateFrom] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return toIsoDate(d);
  });
  const [dateTo, setDateTo] = useState<string>(() => toIsoDate(new Date()));
  const [groupBy, setGroupBy] = useState<GroupByMode>('day');
  const [reportBranchId, setReportBranchId] = useState<string>(selectedBranchId || 'all');

  useEffect(() => {
    setReportBranchId(selectedBranchId || 'all');
  }, [selectedBranchId]);

  const applyPreset = (p: DatePreset) => {
    setPreset(p);
    const now = new Date();
    const todayStr = toIsoDate(now);
    if (p === 'today') {
      setDateFrom(todayStr);
      setDateTo(todayStr);
    } else if (p === 'week') {
      const d = new Date(now);
      const day = d.getDay();
      const diff = day === 0 ? -6 : 1 - day;
      d.setDate(d.getDate() + diff);
      setDateFrom(toIsoDate(d));
      setDateTo(todayStr);
    } else if (p === '30d') {
      const d = new Date(now);
      d.setDate(d.getDate() - 30);
      setDateFrom(toIsoDate(d));
      setDateTo(todayStr);
    } else if (p === 'month') {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      setDateFrom(toIsoDate(first));
      setDateTo(todayStr);
    } else if (p === 'prev_month') {
      const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const last = new Date(now.getFullYear(), now.getMonth(), 0);
      setDateFrom(toIsoDate(first));
      setDateTo(toIsoDate(last));
    } else if (p === 'all') {
      setDateFrom('');
      setDateTo('');
    }
  };

  const inDateRange = (dateStr: string): boolean => {
    if (preset === 'all') return true;
    if (!dateStr) return false;
    if (dateFrom && dateStr < dateFrom) return false;
    if (dateTo && dateStr > dateTo) return false;
    return true;
  };

  // Ventas filtradas por fecha y sucursal del reporte
  const scopedSales = useMemo(() => {
    return sales.filter((s) => {
      if (reportBranchId !== 'all' && String(s.branch_id) !== String(reportBranchId)) return false;
      const dStr = getRecordDateStr(s.sale_date || s.created_at);
      return inDateRange(dStr);
    });
  }, [sales, reportBranchId, preset, dateFrom, dateTo]);

  // Compras filtradas
  const scopedPurchases = useMemo(() => {
    return purchaseEntries.filter((pe) => {
      const bId = pe.branch_id ?? pe.warehouse?.branch_id;
      if (reportBranchId !== 'all' && String(bId) !== String(reportBranchId)) return false;
      const dStr = getRecordDateStr(pe.entry_date || pe.created_at);
      return inDateRange(dStr);
    });
  }, [purchaseEntries, reportBranchId, preset, dateFrom, dateTo]);

  // Movimientos de caja filtrados
  const scopedCashMovements = useMemo(() => {
    return cashMovements.filter((cm) => {
      if (reportBranchId !== 'all' && String(cm.branch_id) !== String(reportBranchId)) return false;
      const dStr = getRecordDateStr(cm.movement_date || cm.created_at);
      return inDateRange(dStr);
    });
  }, [cashMovements, reportBranchId, preset, dateFrom, dateTo]);

  // Arqueos filtrados
  const scopedCashRegisters = useMemo(() => {
    return cashRegisters.filter((cr) => {
      if (reportBranchId !== 'all' && String(cr.branch_id) !== String(reportBranchId)) return false;
      const dStr = getRecordDateStr(cr.opened_at || cr.created_at);
      return inDateRange(dStr);
    });
  }, [cashRegisters, reportBranchId, preset, dateFrom, dateTo]);

  // Inventario filtrado por sucursal
  const scopedStocks = useMemo(() => {
    return warehouseStocks.filter((stk) => {
      if (reportBranchId !== 'all' && String(stk.warehouse?.branch_id) !== String(reportBranchId)) return false;
      return Number(stk.quantity || 0) > 0;
    });
  }, [warehouseStocks, reportBranchId]);

  // =====================================================================
  // AGREGACIONES POR REPORTE
  // =====================================================================
  const salesMetrics = useMemo(() => {
    let netSales = 0;
    let totalCost = 0;
    let totalDiscounts = 0;
    const periodMap = new Map<string, ChartSeriesItem>();
    const methodMap = new Map<string, { method: string; total: number; count: number }>();

    for (const s of scopedSales) {
      const total = Number(s.total ?? s.total_amount ?? 0);
      const cost = Number(s.total_cost ?? 0);
      const profit = Number(s.gross_profit ?? total - cost);
      const discount = Number(s.discount ?? 0);

      netSales += total;
      totalCost += cost;
      totalDiscounts += discount;

      const dStr = getRecordDateStr(s.sale_date || s.created_at);
      const bucket = getBucketKeyAndLabel(dStr, groupBy);
      const cur = periodMap.get(bucket.key) || { key: bucket.key, label: bucket.label, v1: 0, v2: 0 };
      cur.v1 += total;
      cur.v2 = (cur.v2 || 0) + profit;
      periodMap.set(bucket.key, cur);

      const method = s.payment_method || 'Efectivo';
      const mCur = methodMap.get(method) || { method, total: 0, count: 0 };
      mCur.total += total;
      mCur.count += 1;
      methodMap.set(method, mCur);
    }

    const grossProfit = netSales - totalCost;
    const marginPct = netSales > 0 ? (grossProfit / netSales) * 100 : 0;

    return {
      netSales,
      totalCost,
      grossProfit,
      marginPct,
      totalDiscounts,
      count: scopedSales.length,
      chartData: Array.from(periodMap.values()).sort((a, b) => a.key.localeCompare(b.key)),
      byMethod: Array.from(methodMap.values()).sort((a, b) => b.total - a.total),
    };
  }, [scopedSales, groupBy]);

  const profitabilityMetrics = useMemo(() => {
    const productStats = new Map<
      string,
      { name: string; sku: string; type: string; qty: number; revenue: number; cost: number; profit: number }
    >();

    for (const s of scopedSales) {
      for (const it of s.items || []) {
        const pid = String(it.product_id || it.product?.id || it.product?.name || 'item');
        const qty = Number(it.quantity || 0);
        const rev = Number(it.subtotal ?? qty * Number(it.unit_price || 0));
        const cost = qty * Number(it.unit_cost || 0);
        const cur = productStats.get(pid) || {
          name: it.product?.name || 'Producto / Servicio',
          sku: it.product?.sku || '—',
          type: it.product?.type || 'product',
          qty: 0,
          revenue: 0,
          cost: 0,
          profit: 0,
        };
        cur.qty += qty;
        cur.revenue += rev;
        cur.cost += cost;
        cur.profit += rev - cost;
        productStats.set(pid, cur);
      }
    }

    const rows = Array.from(productStats.values()).sort((a, b) => b.profit - a.profit);
    const operatingExpenses = scopedCashMovements
      .filter((m) => m.type === 'egreso')
      .reduce((acc, m) => acc + Number(m.amount || 0), 0);

    const netEstimated = salesMetrics.grossProfit - operatingExpenses;

    const topChart: ChartSeriesItem[] = rows.slice(0, 8).map((r, i) => ({
      key: `${i}-${r.sku}`,
      label: r.name.length > 14 ? `${r.name.slice(0, 14)}…` : r.name,
      v1: r.revenue,
      v2: r.profit,
    }));

    return {
      rows,
      operatingExpenses,
      netEstimated,
      topProduct: rows[0] || null,
      chartData: topChart,
    };
  }, [scopedSales, scopedCashMovements, salesMetrics]);

  const purchasesMetrics = useMemo(() => {
    let totalAmount = 0;
    let totalUnits = 0;
    const periodMap = new Map<string, ChartSeriesItem>();
    const supplierMap = new Map<string, { name: string; total: number; orders: number }>();

    for (const pe of scopedPurchases) {
      const amount = Number(pe.total_amount || 0);
      totalAmount += amount;
      const units = (pe.items || []).reduce((sum: number, it: any) => sum + Number(it.quantity || 0), 0);
      totalUnits += units;

      const dStr = getRecordDateStr(pe.entry_date || pe.created_at);
      const bucket = getBucketKeyAndLabel(dStr, groupBy);
      const cur = periodMap.get(bucket.key) || { key: bucket.key, label: bucket.label, v1: 0 };
      cur.v1 += amount;
      periodMap.set(bucket.key, cur);

      const supName = pe.supplier?.name || 'Proveedor General';
      const sCur = supplierMap.get(supName) || { name: supName, total: 0, orders: 0 };
      sCur.total += amount;
      sCur.orders += 1;
      supplierMap.set(supName, sCur);
    }

    return {
      totalAmount,
      totalUnits,
      ordersCount: scopedPurchases.length,
      suppliersCount: supplierMap.size,
      avgOrder: scopedPurchases.length > 0 ? totalAmount / scopedPurchases.length : 0,
      chartData: Array.from(periodMap.values()).sort((a, b) => a.key.localeCompare(b.key)),
      bySupplier: Array.from(supplierMap.values()).sort((a, b) => b.total - a.total),
    };
  }, [scopedPurchases, groupBy]);

  const inventoryMetrics = useMemo(() => {
    let costValue = 0;
    let saleValue = 0;
    let totalUnits = 0;
    let expiringSoon = 0;
    let expired = 0;
    const warehouseMap = new Map<string, { name: string; branch: string; costVal: number; saleVal: number; units: number }>();

    const today = new Date();
    const in90Days = new Date();
    in90Days.setDate(today.getDate() + 90);
    const todayIso = toIsoDate(today);
    const in90Iso = toIsoDate(in90Days);

    for (const stk of scopedStocks) {
      const qty = Number(stk.quantity || 0);
      const unitCost = Number(stk.product?.average_cost ?? stk.lot?.unit_purchase_price ?? stk.product?.purchase_price ?? 0);
      const unitSale = Number(stk.product?.sale_price ?? 0);
      const cVal = qty * unitCost;
      const sVal = qty * unitSale;

      costValue += cVal;
      saleValue += sVal;
      totalUnits += qty;

      const exp = stk.lot?.expiration_date;
      if (exp) {
        if (exp < todayIso) expired += 1;
        else if (exp <= in90Iso) expiringSoon += 1;
      }

      const whName = stk.warehouse?.name || 'Almacén';
      const cur = warehouseMap.get(whName) || {
        name: whName,
        branch: stk.warehouse?.branch?.name || '',
        costVal: 0,
        saleVal: 0,
        units: 0,
      };
      cur.costVal += cVal;
      cur.saleVal += sVal;
      cur.units += qty;
      warehouseMap.set(whName, cur);
    }

    const byWarehouse = Array.from(warehouseMap.values()).sort((a, b) => b.costVal - a.costVal);
    const chartData: ChartSeriesItem[] = byWarehouse.map((w, i) => ({
      key: `${i}-${w.name}`,
      label: w.name.length > 16 ? `${w.name.slice(0, 16)}…` : w.name,
      v1: w.costVal,
      v2: w.saleVal,
    }));

    return {
      costValue,
      saleValue,
      potentialProfit: saleValue - costValue,
      totalUnits,
      lotsCount: scopedStocks.length,
      expired,
      expiringSoon,
      byWarehouse,
      chartData,
    };
  }, [scopedStocks]);

  const cashMetrics = useMemo(() => {
    let totalIn = 0;
    let totalOut = 0;
    const periodMap = new Map<string, ChartSeriesItem>();

    for (const cm of scopedCashMovements) {
      const amt = Number(cm.amount || 0);
      const isIn = cm.type === 'ingreso';
      if (isIn) totalIn += amt;
      else totalOut += amt;

      const dStr = getRecordDateStr(cm.movement_date || cm.created_at);
      const bucket = getBucketKeyAndLabel(dStr, groupBy);
      const cur = periodMap.get(bucket.key) || { key: bucket.key, label: bucket.label, v1: 0, v2: 0 };
      if (isIn) cur.v1 += amt;
      else cur.v2 = (cur.v2 || 0) + amt;
      periodMap.set(bucket.key, cur);
    }

    const openCount = scopedCashRegisters.filter((c) => c.status === 'open').length;
    const closedCount = scopedCashRegisters.filter((c) => c.status !== 'open').length;

    return {
      totalIn,
      totalOut,
      netBalance: totalIn - totalOut,
      openCount,
      closedCount,
      chartData: Array.from(periodMap.values()).sort((a, b) => a.key.localeCompare(b.key)),
    };
  }, [scopedCashMovements, scopedCashRegisters, groupBy]);

  // Exportación CSV real en UTF-8 con BOM
  const handleExportCsv = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let filename = 'reporte.csv';

    if (activeReport === 'rep_sales') {
      filename = `reporte-ventas-${dateFrom || 'inicio'}.csv`;
      headers = ['Comprobante', 'Fecha', 'Sucursal', 'Cliente', 'Metodo Pago', 'Total (Bs.)', 'Costo (Bs.)', 'Utilidad Bruta (Bs.)'];
      rows = scopedSales.map((s) => {
        const total = Number(s.total ?? s.total_amount ?? 0);
        const cost = Number(s.total_cost || 0);
        return [
          s.receipt_number || s.invoice_number || s.id,
          getRecordDateStr(s.sale_date || s.created_at),
          s.branch?.name || '',
          s.client_name || '',
          s.payment_method || '',
          total.toFixed(2),
          cost.toFixed(2),
          (total - cost).toFixed(2),
        ];
      });
    } else if (activeReport === 'rep_profitability') {
      filename = `reporte-rentabilidad-${dateFrom || 'inicio'}.csv`;
      headers = ['SKU', 'Producto / Servicio', 'Tipo', 'Cantidad Vendida', 'Ingresos (Bs.)', 'Costo (Bs.)', 'Utilidad (Bs.)', 'Margen %'];
      rows = profitabilityMetrics.rows.map((r) => [
        r.sku,
        r.name,
        r.type === 'service' ? 'Servicio' : 'Producto',
        r.qty,
        r.revenue.toFixed(2),
        r.cost.toFixed(2),
        r.profit.toFixed(2),
        r.revenue > 0 ? ((r.profit / r.revenue) * 100).toFixed(2) : '0.00',
      ]);
    } else if (activeReport === 'rep_purchases') {
      filename = `reporte-compras-${dateFrom || 'inicio'}.csv`;
      headers = ['Factura / Codigo', 'Fecha', 'Proveedor', 'Almacen', 'Total (Bs.)', 'Estado'];
      rows = scopedPurchases.map((pe) => [
        pe.invoice_number || pe.code || pe.id,
        getRecordDateStr(pe.entry_date || pe.created_at),
        pe.supplier?.name || '',
        pe.warehouse?.name || '',
        Number(pe.total_amount || 0).toFixed(2),
        pe.status || '',
      ]);
    } else if (activeReport === 'rep_inventory') {
      filename = `reporte-inventario.csv`;
      headers = ['Almacen', 'Sucursal', 'SKU', 'Producto', 'Lote', 'Vencimiento', 'Stock', 'Costo CPP (Bs.)', 'Valor Costo (Bs.)', 'Valor Venta (Bs.)'];
      rows = scopedStocks.map((stk) => {
        const qty = Number(stk.quantity || 0);
        const uCost = Number(stk.product?.average_cost ?? stk.lot?.unit_purchase_price ?? stk.product?.purchase_price ?? 0);
        const uSale = Number(stk.product?.sale_price ?? 0);
        return [
          stk.warehouse?.name || '',
          stk.warehouse?.branch?.name || '',
          stk.product?.sku || '',
          stk.product?.name || '',
          stk.lot?.lot_number || '',
          stk.lot?.expiration_date || 'Indefinido',
          qty,
          uCost.toFixed(2),
          (qty * uCost).toFixed(2),
          (qty * uSale).toFixed(2),
        ];
      });
    } else {
      filename = `reporte-caja-${dateFrom || 'inicio'}.csv`;
      headers = ['Fecha', 'Sucursal', 'Tipo', 'Categoria', 'Concepto', 'Comprobante', 'Monto (Bs.)'];
      rows = scopedCashMovements.map((cm) => [
        getRecordDateStr(cm.movement_date || cm.created_at),
        cm.branch?.name || '',
        cm.type,
        cm.category || '',
        cm.concept || '',
        cm.receipt_number || '',
        Number(cm.amount || 0).toFixed(2),
      ]);
    }

    const csvEscape = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csvContent =
      '\uFEFF' + [headers.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const reportTitles: Record<ReportSubmoduleId, { title: string; icon: any }> = {
    rep_sales: { title: 'Reporte de ventas', icon: TrendingUp },
    rep_profitability: { title: 'Reporte de rentabilidad', icon: DollarSign },
    rep_purchases: { title: 'Reporte de compras', icon: Truck },
    rep_inventory: { title: 'Reporte de inventario', icon: Layers },
    rep_cash: { title: 'Reporte de caja', icon: Wallet },
  };

  const ActiveTitleIcon = reportTitles[activeReport].icon;

  return (
    <div className="space-y-5">
      {/* Encabezado y botones Exportar / Imprimir + Tabs rápidas */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-[#0d828a] flex items-center justify-center border border-teal-100 dark:border-teal-900/60">
              <ActiveTitleIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {reportTitles[activeReport].title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Análisis gráfico y exportable por sucursal y período en Bolivianos (Bs.)
              </p>
            </div>
          </div>

          {canExport && (
            <div className="flex items-center gap-2.5 print:hidden">
              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition"
              >
                <Download className="w-3.5 h-3.5 text-[#0d828a]" />
                Exportar CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition"
              >
                <Printer className="w-3.5 h-3.5 text-[#0d828a]" />
                Imprimir
              </button>
            </div>
          )}
        </div>

        {/* Pestañas internas de Reportes */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-3 print:hidden">
          {(
            [
              ['rep_sales', 'Ventas'],
              ['rep_profitability', 'Rentabilidad'],
              ['rep_purchases', 'Compras'],
              ['rep_inventory', 'Inventario'],
              ['rep_cash', 'Caja'],
            ] as [ReportSubmoduleId, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectReport(id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeReport === id
                  ? 'bg-[#0d828a] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Barra de Filtros idéntica a la referencia: Presets + Desde / Hasta + Agrupar por + Sucursal */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs print:hidden">
          {activeReport !== 'rep_inventory' && (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['today', 'Hoy'],
                    ['week', 'Esta semana'],
                    ['30d', 'Últimos 30 días'],
                    ['month', 'Este mes'],
                    ['prev_month', 'Mes anterior'],
                    ['all', 'Todo'],
                  ] as [DatePreset, string][]
                ).map(([pId, pLabel]) => (
                  <button
                    key={pId}
                    type="button"
                    onClick={() => applyPreset(pId)}
                    className={`px-3 py-1.5 rounded-full border font-medium transition ${
                      preset === pId
                        ? 'border-[#0d828a] bg-teal-50 dark:bg-teal-950/60 text-[#0d828a] dark:text-teal-300 font-semibold'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {pLabel}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-400">Desde</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => {
                    setPreset('all');
                    setDateFrom(e.target.value);
                    if (preset === 'all') {
                      // mantener filtro personalizado
                    }
                  }}
                  className="bg-transparent text-slate-700 dark:text-slate-200 font-medium outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1">
                <span className="text-slate-400">Hasta</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => {
                    setPreset('all');
                    setDateTo(e.target.value);
                  }}
                  className="bg-transparent text-slate-700 dark:text-slate-200 font-medium outline-none"
                />
              </div>

              {(activeReport === 'rep_sales' || activeReport === 'rep_purchases' || activeReport === 'rep_cash') && (
                <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1">
                  <span className="text-slate-400">Agrupar por</span>
                  <select
                    value={groupBy}
                    onChange={(e) => setGroupBy(e.target.value as GroupByMode)}
                    className="bg-transparent text-slate-700 dark:text-slate-200 font-semibold outline-none"
                  >
                    <option value="day">Día</option>
                    <option value="week">Semana</option>
                    <option value="month">Mes</option>
                  </select>
                </div>
              )}
            </>
          )}

          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl px-2.5 py-1">
            <span className="text-slate-400">Sucursal</span>
            <select
              value={reportBranchId}
              onChange={(e) => setReportBranchId(e.target.value)}
              className="bg-transparent text-slate-700 dark:text-slate-200 font-semibold outline-none"
            >
              <option value="all">Todas</option>
              {branches.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ===============================================================
          TAB 1: REPORTE DE VENTAS
         =============================================================== */}
      {activeReport === 'rep_sales' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Ventas netas</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {formatBs(salesMetrics.netSales)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{salesMetrics.count} venta(s)</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Utilidad bruta</div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {formatBs(salesMetrics.grossProfit)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Margen {salesMetrics.marginPct.toFixed(2)} %
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Costo de ventas</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {formatBs(salesMetrics.totalCost)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Calculado a Costo CPP</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Ticket promedio</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {formatBs(salesMetrics.count > 0 ? salesMetrics.netSales / salesMetrics.count : 0)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Descuentos: {formatBs(salesMetrics.totalDiscounts)}
              </div>
            </div>
          </div>

          <GroupedBarChart
            title="Ventas netas y utilidad bruta por período"
            series1Label="Ventas netas"
            series1Color="#2563eb"
            series2Label="Utilidad bruta"
            series2Color="#ea580c"
            data={salesMetrics.chartData}
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Desglose por método de pago */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <h4 className="text-sm font-bold text-slate-800 dark:text-white">Por método de pago</h4>
              {salesMetrics.byMethod.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">Sin cobros en este período.</p>
              ) : (
                salesMetrics.byMethod.map((m) => {
                  const pct = salesMetrics.netSales > 0 ? (m.total / salesMetrics.netSales) * 100 : 0;
                  return (
                    <div key={m.method} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {m.method} ({m.count})
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {formatBs(m.total)} ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-[#0d828a] rounded-full" style={{ width: `${Math.min(100, pct)}%` }} />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Tabla detalle de ventas del período */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 font-bold text-sm text-slate-800 dark:text-white">
                Detalle de comprobantes ({scopedSales.length})
              </div>
              <div className="overflow-x-auto max-h-72">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 uppercase font-bold border-b border-slate-100 dark:border-slate-800">
                    <tr>
                      <th className="px-4 py-2.5">Comprobante</th>
                      <th className="px-4 py-2.5">Fecha</th>
                      <th className="px-4 py-2.5">Cliente</th>
                      <th className="px-4 py-2.5">Método</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                      <th className="px-4 py-2.5 text-right">Utilidad</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {scopedSales.slice(0, 30).map((s) => {
                      const tot = Number(s.total ?? s.total_amount ?? 0);
                      const prof = Number(s.gross_profit ?? tot - Number(s.total_cost || 0));
                      return (
                        <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <td className="px-4 py-2 font-mono font-bold text-[#0d828a]">{s.receipt_number || s.invoice_number}</td>
                          <td className="px-4 py-2 text-slate-500">{getRecordDateStr(s.sale_date || s.created_at)}</td>
                          <td className="px-4 py-2 font-medium text-slate-700 dark:text-slate-200">{s.client_name}</td>
                          <td className="px-4 py-2">{s.payment_method}</td>
                          <td className="px-4 py-2 text-right font-bold">{formatBs(tot)}</td>
                          <td className="px-4 py-2 text-right font-bold text-emerald-600">{formatBs(prof)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===============================================================
          TAB 2: REPORTE DE RENTABILIDAD
         =============================================================== */}
      {activeReport === 'rep_profitability' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Utilidad bruta ventas</div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {formatBs(salesMetrics.grossProfit)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Margen bruto {salesMetrics.marginPct.toFixed(2)} %</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Egresos operativos</div>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
                {formatBs(profitabilityMetrics.operatingExpenses)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Gastos registrados en caja</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Utilidad neta estimada</div>
              <div className={`text-2xl font-black mt-1 ${profitabilityMetrics.netEstimated >= 0 ? 'text-[#0d828a] dark:text-teal-400' : 'text-rose-600'}`}>
                {formatBs(profitabilityMetrics.netEstimated)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Utilidad bruta − egresos</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Top rentabilidad</div>
              <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-1 truncate">
                {profitabilityMetrics.topProduct ? profitabilityMetrics.topProduct.name : 'Sin datos'}
              </div>
              <div className="text-[11px] text-emerald-600 font-bold mt-1">
                {profitabilityMetrics.topProduct ? formatBs(profitabilityMetrics.topProduct.profit) : 'Bs. 0,00'}
              </div>
            </div>
          </div>

          <GroupedBarChart
            title="Top productos y servicios por ingresos vs utilidad generada"
            series1Label="Ingresos"
            series1Color="#0d828a"
            series2Label="Utilidad"
            series2Color="#10b981"
            data={profitabilityMetrics.chartData}
          />

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 font-bold text-sm text-slate-800 dark:text-white">
              Ranking de rentabilidad por ítem ({profitabilityMetrics.rows.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 uppercase font-bold border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Producto / Servicio</th>
                    <th className="px-4 py-3">Tipo</th>
                    <th className="px-4 py-3 text-right">Vendidos</th>
                    <th className="px-4 py-3 text-right">Ingresos</th>
                    <th className="px-4 py-3 text-right">Costo</th>
                    <th className="px-4 py-3 text-right">Utilidad</th>
                    <th className="px-4 py-3 text-right">Margen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {profitabilityMetrics.rows.map((r, idx) => {
                    const m = r.revenue > 0 ? (r.profit / r.revenue) * 100 : 0;
                    return (
                      <tr key={`${r.sku}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-2.5 font-bold text-slate-800 dark:text-white">
                          {r.name} <span className="font-mono text-[10px] text-slate-400 font-normal">({r.sku})</span>
                        </td>
                        <td className="px-4 py-2.5">{r.type === 'service' ? 'Servicio' : 'Producto'}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">{r.qty}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">{formatBs(r.revenue)}</td>
                        <td className="px-4 py-2.5 text-right text-slate-500">{formatBs(r.cost)}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-emerald-600">{formatBs(r.profit)}</td>
                        <td className="px-4 py-2.5 text-right font-mono font-semibold">{m.toFixed(1)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===============================================================
          TAB 3: REPORTE DE COMPRAS
         =============================================================== */}
      {activeReport === 'rep_purchases' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total compras</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {formatBs(purchasesMetrics.totalAmount)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{purchasesMetrics.ordersCount} recepción(es)</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Unidades ingresadas</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {purchasesMetrics.totalUnits.toLocaleString('es-BO')}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Con trazabilidad de lote</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Proveedores atendidos</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {purchasesMetrics.suppliersCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Laboratorios e importadoras</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Compra promedio</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {formatBs(purchasesMetrics.avgOrder)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Por factura ingresada</div>
            </div>
          </div>

          <GroupedBarChart
            title="Compras a proveedores por período"
            series1Label="Monto comprado"
            series1Color="#ea580c"
            data={purchasesMetrics.chartData}
          />

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
            <h4 className="text-sm font-bold text-slate-800 dark:text-white">Inversión por proveedor</h4>
            {purchasesMetrics.bySupplier.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No hay compras registradas en este rango.</p>
            ) : (
              purchasesMetrics.bySupplier.map((sup) => {
                const pct = purchasesMetrics.totalAmount > 0 ? (sup.total / purchasesMetrics.totalAmount) * 100 : 0;
                return (
                  <div key={sup.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {sup.name} ({sup.orders} ingreso/s)
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatBs(sup.total)} ({pct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ===============================================================
          TAB 4: REPORTE DE INVENTARIO
         =============================================================== */}
      {activeReport === 'rep_inventory' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Valorizado al costo (CPP)</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {formatBs(inventoryMetrics.costValue)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {inventoryMetrics.totalUnits.toLocaleString('es-BO')} unidades en {inventoryMetrics.lotsCount} lote(s)
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Valorizado a precio venta</div>
              <div className="text-2xl font-black text-[#0d828a] dark:text-teal-400 mt-1">
                {formatBs(inventoryMetrics.saleValue)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Ingreso potencial bruto</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Utilidad potencial en stock</div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {formatBs(inventoryMetrics.potentialProfit)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Diferencia venta − costo CPP</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Semáforo FEFO
              </div>
              <div className="text-2xl font-black text-amber-600 mt-1">
                {inventoryMetrics.expiringSoon + inventoryMetrics.expired} lotes
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {inventoryMetrics.expired} vencidos · {inventoryMetrics.expiringSoon} por vencer (&le;90d)
              </div>
            </div>
          </div>

          <GroupedBarChart
            title="Valorización de inventario por almacén (Costo CPP vs Valor Venta)"
            series1Label="Costo CPP"
            series1Color="#0284c7"
            series2Label="Valor a Venta"
            series2Color="#10b981"
            data={inventoryMetrics.chartData}
          />

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-[#0d828a]" />
              Resumen por almacén ({inventoryMetrics.byWarehouse.length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 uppercase font-bold border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Almacén</th>
                    <th className="px-4 py-3">Sucursal</th>
                    <th className="px-4 py-3 text-right">Existencias</th>
                    <th className="px-4 py-3 text-right">Valor Costo CPP</th>
                    <th className="px-4 py-3 text-right">Valor Venta</th>
                    <th className="px-4 py-3 text-right">Margen Potencial</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {inventoryMetrics.byWarehouse.map((w) => (
                    <tr key={w.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-2.5 font-bold text-slate-800 dark:text-white">{w.name}</td>
                      <td className="px-4 py-2.5 text-slate-500">{w.branch}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{w.units}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{formatBs(w.costVal)}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-[#0d828a]">{formatBs(w.saleVal)}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-emerald-600">{formatBs(w.saleVal - w.costVal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===============================================================
          TAB 5: REPORTE DE CAJA
         =============================================================== */}
      {activeReport === 'rep_cash' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total ingresos de caja</div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {formatBs(cashMetrics.totalIn)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Ventas y aportes directos</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total egresos / gastos</div>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
                {formatBs(cashMetrics.totalOut)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Salidas operativas y pagos</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Balance neto de caja</div>
              <div className={`text-2xl font-black mt-1 ${cashMetrics.netBalance >= 0 ? 'text-[#0d828a] dark:text-teal-400' : 'text-rose-600'}`}>
                {formatBs(cashMetrics.netBalance)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Ingresos − egresos</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">Turnos de caja</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">
                {cashMetrics.openCount} / {cashMetrics.closedCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Abiertas / Cerradas en período</div>
            </div>
          </div>

          <GroupedBarChart
            title="Flujo de ingresos vs egresos de caja por período"
            series1Label="Ingresos"
            series1Color="#10b981"
            series2Label="Egresos"
            series2Color="#ef4444"
            data={cashMetrics.chartData}
          />

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 font-bold text-sm text-slate-800 dark:text-white">
              Movimientos de caja en el período ({scopedCashMovements.length})
            </div>
            <div className="overflow-x-auto max-h-72">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 uppercase font-bold border-b border-slate-100 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-2.5">Fecha</th>
                    <th className="px-4 py-2.5">Sucursal</th>
                    <th className="px-4 py-2.5">Tipo</th>
                    <th className="px-4 py-2.5">Categoría / Concepto</th>
                    <th className="px-4 py-2.5 text-right">Monto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {scopedCashMovements.slice(0, 30).map((cm) => (
                    <tr key={cm.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-2 text-slate-500">{getRecordDateStr(cm.movement_date || cm.created_at)}</td>
                      <td className="px-4 py-2">{cm.branch?.name || '—'}</td>
                      <td className="px-4 py-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            cm.type === 'ingreso'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {cm.type}
                        </span>
                      </td>
                      <td className="px-4 py-2 font-medium text-slate-700 dark:text-slate-200">
                        {cm.category ? `${cm.category} · ` : ''}{cm.concept}
                      </td>
                      <td
                        className={`px-4 py-2 text-right font-bold ${
                          cm.type === 'ingreso' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {cm.type === 'ingreso' ? '+' : '-'}{formatBs(Number(cm.amount || 0))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

