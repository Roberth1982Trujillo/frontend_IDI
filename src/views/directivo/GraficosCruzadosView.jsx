import React, { useState, useEffect } from 'react';
import axiosClient from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { GitCompare, BarChart3, Layers, AlertTriangle } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const CHART_COLORS = [
  '#003B70',
  '#0D9488',
  '#C59B27',
  '#6366F1',
  '#EC4899',
  '#F59E0B',
  '#10B981',
  '#8B5CF6',
  '#3B82F6',
  '#EF4444',
];

const GraficosCruzadosView = () => {
  const { error } = useToast();
  const [loading, setLoading] = useState(false);
  const [dimX, setDimX] = useState('facultad');
  const [dimY, setDimY] = useState('genero');
  const [tipoProd, setTipoProd] = useState('');
  const [modoGrafico, setModoGrafico] = useState('agrupado');
  const [dataCruzada, setDataCruzada] = useState(null);

  const fetchCruzados = async () => {
    setLoading(true);
    try {
      const payload = {
        dimension: dimX,
        dimensionSecundaria: dimY,
      };
      if (tipoProd) {
        payload.tipoProduccion = tipoProd;
      }
      const res = await axiosClient.post('/reportes/cruzados', payload);
      setDataCruzada(res.data);
    } catch {
      error('Error al generar la matriz de gráficos cruzados.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCruzados();
  }, [dimX, dimY, tipoProd]);

  const categoriasX = dataCruzada?.categoriasX || [];
  const columnasY = dataCruzada?.categoriasY || [];
  const tablaContingencia = dataCruzada?.tablaContingencia || {};

  const chartData = categoriasX.map((catX) => {
    const rowMap = tablaContingencia[catX] || {};
    const entry = {
      name: catX.length > 26 ? catX.slice(0, 24) + '...' : catX,
      fullName: catX,
    };
    columnasY.forEach((colY) => {
      entry[colY] = rowMap[colY] || 0;
    });
    return entry;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <GitCompare className="w-6 h-6 text-unt-blue" /> Matriz de Gráficos Cruzados (X vs Y)
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Tablas de contingencia y cruce bidimensional para análisis institucional avanzado (CU-15)
        </p>
      </div>

      {/* Selectors Bar */}
      <div className="card-unt p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Tipología de Producción
          </label>
          <select
            value={tipoProd}
            onChange={(e) => setTipoProd(e.target.value)}
            className="input-unt text-xs py-2"
          >
            <option value="">Todas las Tipologías</option>
            <option value="ARTICULO_CIENTIFICO">Artículo Científico</option>
            <option value="SOLICITUD_PATENTE">Solicitud de Patente</option>
            <option value="LIBRO_INVESTIGACION">Libro de Investigación</option>
            <option value="LIBRO_ACADEMICO">Libro Académico</option>
            <option value="PONENCIA_EVENTO">Ponencia Científica</option>
            <option value="PROYECTO_CONCURSABLE">Proyecto Concursable</option>
            <option value="EVALUACION_PROYECTO">Evaluación de Proyecto</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-unt-blue mb-1">
            Dimensión X (Filas de la Matriz)
          </label>
          <select
            value={dimX}
            onChange={(e) => setDimX(e.target.value)}
            className="input-unt text-xs py-2 font-semibold"
          >
            <option value="facultad">Facultad</option>
            <option value="escuela">Escuela Profesional</option>
            <option value="areaInvestigacion">Área CONCYTEC</option>
            <option value="lineaInvestigacion">Línea de Investigación</option>
            <option value="ods">Objetivo ODS</option>
            <option value="anio">Año</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-unt-gold mb-1">
            Dimensión Y (Columnas de la Matriz)
          </label>
          <select
            value={dimY}
            onChange={(e) => setDimY(e.target.value)}
            className="input-unt text-xs py-2 font-semibold"
          >
            <option value="genero">Género (Masculino / Femenino)</option>
            <option value="condicion">Condición (Nombrado / Contratado)</option>
            <option value="categoria">Categoría Docente</option>
            <option value="nivelRenacyt">Nivel RENACYT</option>
            <option value="rangoEtario">Rango Etario</option>
            <option value="modalidad">Modalidad</option>
          </select>
        </div>
      </div>

      {dimX === dimY && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
          <span>
            Seleccionaste la misma variable para X e Y. Elige dimensiones distintas para obtener un cruce informativo.
          </span>
        </div>
      )}

      {/* Chart & Contingency Table Cards */}
      {loading ? (
        <LoadingSpinner message="Calculando matriz de contingencia..." />
      ) : (
        <>
          <div className="card-unt p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-unt-blue" />
                  Gráfico Comparativo: {dimX.toUpperCase()} × {dimY.toUpperCase()}
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Distribución visual de {dataCruzada?.totalGeneral ?? 0} producciones por serie secundaria
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setModoGrafico('agrupado')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    modoGrafico === 'agrupado'
                      ? 'bg-unt-blue text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" /> Agrupado
                </button>
                <button
                  type="button"
                  onClick={() => setModoGrafico('apilado')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    modoGrafico === 'apilado'
                      ? 'bg-unt-blue text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" /> Apilado
                </button>
              </div>
            </div>

            {chartData.length === 0 || columnasY.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-xs text-slate-400">
                No hay datos suficientes para graficar el cruce seleccionado.
              </div>
            ) : (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                    <Tooltip
                      labelFormatter={(label, payload) => payload?.[0]?.payload?.fullName || label}
                      contentStyle={{ fontSize: '12px', borderRadius: '8px', borderColor: '#cbd5e1' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                    {columnasY.map((colY, idx) => (
                      <Bar
                        key={colY}
                        dataKey={colY}
                        name={colY}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        stackId={modoGrafico === 'apilado' ? 'total' : undefined}
                        radius={modoGrafico === 'apilado' ? [0, 0, 0, 0] : [4, 4, 0, 0]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="card-unt p-0 overflow-hidden">
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Matriz Cruzada: {dimX.toUpperCase()} × {dimY.toUpperCase()}
            </span>
            <span className="text-xs text-slate-500 font-medium">
              Total general: {dataCruzada?.totalGeneral ?? 0} producciones
            </span>
          </div>

          {categoriasX.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No hay producciones registradas para generar el cruce seleccionado.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100/70 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">{dimX}</th>
                    {columnasY.map((col, i) => (
                      <th key={i} className="py-3 px-4 text-center">
                        {col}
                      </th>
                    ))}
                    <th className="py-3 px-4 text-right bg-slate-200/50 font-bold">Total Fila</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categoriasX.map((catX, idx) => {
                    const rowMap = tablaContingencia[catX] || {};
                    const totalFila = columnasY.reduce((acc, col) => acc + (rowMap[col] || 0), 0);
                    return (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                          {catX}
                        </td>
                        {columnasY.map((col, i) => {
                          const val = rowMap[col] || 0;
                          return (
                            <td key={i} className="py-3.5 px-4 text-center font-mono">
                              <span
                                className={`px-2 py-0.5 rounded ${
                                  val > 0
                                    ? 'bg-unt-light text-unt-blue font-bold'
                                    : 'text-slate-400'
                                }`}
                              >
                                {val}
                              </span>
                            </td>
                          );
                        })}
                        <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 bg-slate-50 font-mono">
                          {totalFila}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        </>
      )}
    </div>
  );
};

export default GraficosCruzadosView;
