import React, { useState, useEffect, useMemo } from 'react';
import axiosClient from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import ExportModal from '../../components/directivo/ExportModal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  BarChart2,
  Filter,
  Download,
  RotateCcw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { formatOdsNombre, formatLineaNombre } from '../../utils/formHelpers';

const COLORS = [
  '#003B70',
  '#0D9488',
  '#C59B27',
  '#6366F1',
  '#EC4899',
  '#F59E0B',
  '#10B981',
  '#8B5CF6',
  '#3B82F6',
];

const INITIAL_FILTROS = {
  tipoProduccion: '',
  dimension: 'facultad',
  facultadId: '',
  escuelaId: '',
  docenteDni: '',
  genero: '',
  rangoEtario: '',
  nivelRenacyt: '',
  condicion: '',
  categoria: '',
  modalidad: '',
  areaInvestigacionId: '',
  lineaInvestigacionId: '',
  sublinea: '',
  odsId: '',
  programaEstudioId: '',
  vigenciaDocenteInvestigador: '',
  ultimosCincoAnios: false,
};

const buildCleanPayload = (source) => {
  const payload = { ...source };
  Object.keys(payload).forEach((k) => {
    if (payload[k] === '' || payload[k] === null || payload[k] === undefined) {
      delete payload[k];
    }
  });
  if (!payload.ultimosCincoAnios) {
    delete payload.ultimosCincoAnios;
  }
  return payload;
};

const IndicadoresBiView = () => {
  const { error } = useToast();
  const [catalogos, setCatalogos] = useState(null);
  const [dataReporte, setDataReporte] = useState(null);
  const [loading, setLoading] = useState(false);
  const [modalExportOpen, setModalExportOpen] = useState(false);
  const [sidebarFiltersOpen, setSidebarFiltersOpen] = useState(true);
  const [filtros, setFiltros] = useState(INITIAL_FILTROS);

  useEffect(() => {
    axiosClient
      .get('/catalogos/todos')
      .then((res) => {
        setCatalogos(res.data);
      })
      .catch(() => {});
  }, []);

  const payloadActual = useMemo(() => buildCleanPayload(filtros), [filtros]);

  const fetchIndicadores = async (currentFiltros = filtros) => {
    setLoading(true);
    try {
      const payload = buildCleanPayload(currentFiltros);
      const res = await axiosClient.post('/reportes/indicadores', payload);
      setDataReporte(res.data);
    } catch {
      error('Error al calcular los indicadores multidimensionales.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchIndicadores(filtros);
    }, 200);
    return () => clearTimeout(timer);
  }, [filtros]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFiltros((prev) => {
      const updated = { ...prev, [name]: type === 'checkbox' ? checked : value };
      if (name === 'facultadId') updated.escuelaId = '';
      return updated;
    });
  };

  const handleResetFilters = () => {
    setFiltros(INITIAL_FILTROS);
  };

  const chartData = (dataReporte?.datos || []).map((item) => ({
    etiqueta: item.etiqueta || 'Sin asignar',
    total: item.cantidad || 0,
    porcentaje: item.porcentaje || 0,
  }));

  const totalProducciones = dataReporte?.total ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-unt-blue" /> Tablero de Indicadores Institucionales
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Motor analítico multidimensional con 16 filtros combinables en simultáneo (CU-14, RN-09)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setSidebarFiltersOpen((prev) => !prev)}
            className="btn-secondary text-xs py-2 lg:hidden"
          >
            <Filter className="w-4 h-4" /> Filtros
          </button>
          <button
            onClick={() => setModalExportOpen(true)}
            className="btn-primary text-xs py-2"
          >
            <Download className="w-4 h-4" /> Exportar Reporte
          </button>
        </div>
      </div>

      {/* Main Layout: Sidebar 16 Filtros + Analytics Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Barra lateral de los 16 Filtros (RN-09) */}
        <div
          className={`card-unt p-5 space-y-4 lg:col-span-1 ${
            sidebarFiltersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-unt-blue" /> 16 Filtros Combinables
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[11px] text-unt-blue hover:underline flex items-center gap-1"
              title="Restablecer filtros"
            >
              <RotateCcw className="w-3 h-3" /> Limpiar
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {/* Tipo Producción */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Tipo de Producción
              </label>
              <select
                name="tipoProduccion"
                value={filtros.tipoProduccion}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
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

            {/* Dimensión Principal */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Dimensión Principal (Eje X)
              </label>
              <select
                name="dimension"
                value={filtros.dimension}
                onChange={handleChange}
                className="input-unt text-xs py-1.5 font-bold text-unt-blue"
              >
                <option value="facultad">Por Facultad</option>
                <option value="escuela">Por Escuela Profesional</option>
                <option value="investigador">Por Investigador</option>
                <option value="genero">Por Género</option>
                <option value="rangoEtario">Por Rango Etario</option>
                <option value="nivelRenacyt">Por Nivel RENACYT</option>
                <option value="condicion">Por Condición</option>
                <option value="categoria">Por Categoría Docente</option>
                <option value="modalidad">Por Modalidad</option>
                <option value="areaInvestigacion">Por Área CONCYTEC</option>
                <option value="lineaInvestigacion">Por Línea de Investigación</option>
                <option value="sublinea">Por Sublínea</option>
                <option value="ods">Por Objetivo ODS</option>
                <option value="anio">Por Año</option>
                <option value="programaEstudio">Por Programa de Estudio</option>
                <option value="vigenciaDocenteInvestigador">Por Vigencia Investigador</option>
              </select>
            </div>

            {/* 1. Facultad */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                1. Facultad
              </label>
              <select
                name="facultadId"
                value={filtros.facultadId}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todas las Facultades</option>
                {catalogos?.facultades?.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nombre}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Escuela */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                2. Escuela Profesional
              </label>
              <select
                name="escuelaId"
                value={filtros.escuelaId}
                onChange={handleChange}
                disabled={!filtros.facultadId}
                className="input-unt text-xs py-1.5 disabled:bg-slate-100"
              >
                <option value="">Todas las Escuelas</option>
                {catalogos?.escuelas
                  ?.filter((e) => e.facultad?.id === parseInt(filtros.facultadId, 10))
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nombre}
                    </option>
                  ))}
              </select>
            </div>

            {/* 3. Investigador */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                3. Investigador (DNI)
              </label>
              <select
                name="docenteDni"
                value={filtros.docenteDni}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todos los Investigadores</option>
                {catalogos?.docentes?.map((d) => (
                  <option key={d.dni} value={d.dni}>
                    {d.nombreCompleto} ({d.dni})
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Género */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                4. Género Docente
              </label>
              <select
                name="genero"
                value={filtros.genero}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Cualquiera</option>
                <option value="MASCULINO">Masculino</option>
                <option value="FEMENINO">Femenino</option>
              </select>
            </div>

            {/* 5. Rango Etario */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                5. Rango Etario
              </label>
              <select
                name="rangoEtario"
                value={filtros.rangoEtario}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todos los rangos</option>
                <option value="MENOR_A_25">Menor a 25</option>
                <option value="DE_26_A_30">26 – 30</option>
                <option value="DE_31_A_35">31 – 35</option>
                <option value="DE_36_A_40">36 – 40</option>
                <option value="DE_41_A_45">41 – 45</option>
                <option value="DE_46_A_50">46 – 50</option>
                <option value="DE_51_A_55">51 – 55</option>
                <option value="DE_56_A_60">56 – 60</option>
                <option value="DE_61_A_65">61 – 65</option>
                <option value="DE_66_A_70">66 – 70</option>
                <option value="MAYOR_A_70">Mayor a 70</option>
              </select>
            </div>

            {/* 6. Nivel RENACYT */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                6. Nivel RENACYT
              </label>
              <select
                name="nivelRenacyt"
                value={filtros.nivelRenacyt}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todos los niveles</option>
                <option value="DISTINGUIDO">Distinguido</option>
                <option value="NIVEL_I">Nivel I</option>
                <option value="NIVEL_II">Nivel II</option>
                <option value="NIVEL_III">Nivel III</option>
                <option value="NIVEL_IV">Nivel IV</option>
                <option value="NIVEL_V">Nivel V</option>
                <option value="NIVEL_VI">Nivel VI</option>
                <option value="NIVEL_VII">Nivel VII</option>
                <option value="NO">No RENACYT</option>
              </select>
            </div>

            {/* 7. Condición */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                7. Condición Laboral
              </label>
              <select
                name="condicion"
                value={filtros.condicion}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todas</option>
                <option value="NOMBRADO">Nombrado</option>
                <option value="CONTRATADO">Contratado</option>
              </select>
            </div>

            {/* 8. Categoría */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                8. Categoría Docente
              </label>
              <select
                name="categoria"
                value={filtros.categoria}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todas</option>
                <option value="PRINCIPAL">Principal</option>
                <option value="ASOCIADO">Asociado</option>
                <option value="AUXILIAR">Auxiliar</option>
                <option value="JEFE_DE_PRACTICA">Jefe de Práctica</option>
                <option value="NC">No corresponde (NC)</option>
              </select>
            </div>

            {/* 9. Modalidad */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                9. Modalidad
              </label>
              <select
                name="modalidad"
                value={filtros.modalidad}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todas</option>
                <option value="DE">Dedicación Exclusiva (DE)</option>
                <option value="TC">Tiempo Completo (TC)</option>
                <option value="TP">Tiempo Parcial (TP)</option>
              </select>
            </div>

            {/* 10. Área CONCYTEC */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                10. Área de Investigación
              </label>
              <select
                name="areaInvestigacionId"
                value={filtros.areaInvestigacionId}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todas las áreas</option>
                {catalogos?.areasConcytec?.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nombre}
                  </option>
                ))}
              </select>
            </div>

            {/* 11. Línea de Investigación */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                11. Línea de Investigación
              </label>
              <select
                name="lineaInvestigacionId"
                value={filtros.lineaInvestigacionId}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todas las líneas</option>
                {(catalogos?.lineasUnt || catalogos?.lineas)?.map((l) => (
                  <option key={l.id} value={l.id}>
                    {formatLineaNombre(l)}
                  </option>
                ))}
              </select>
            </div>

            {/* 12. Sublínea */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                12. Sublínea de Investigación
              </label>
              <input
                type="text"
                name="sublinea"
                value={filtros.sublinea}
                onChange={handleChange}
                placeholder="Filtrar por sublínea..."
                className="input-unt text-xs py-1.5"
              />
            </div>

            {/* 13. ODS */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                13. Objetivo ODS
              </label>
              <select
                name="odsId"
                value={filtros.odsId}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todos los ODS</option>
                {catalogos?.ods?.map((o) => (
                  <option key={o.id} value={o.id}>
                    {formatOdsNombre(o)}
                  </option>
                ))}
              </select>
            </div>

            {/* 14. Programa de Estudio */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                14. Programa de Estudio
              </label>
              <select
                name="programaEstudioId"
                value={filtros.programaEstudioId}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todos los programas</option>
                {catalogos?.programas?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </div>

            {/* 15. Vigencia Docente Investigador */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                15. Vigencia Investigador
              </label>
              <select
                name="vigenciaDocenteInvestigador"
                value={filtros.vigenciaDocenteInvestigador}
                onChange={handleChange}
                className="input-unt text-xs py-1.5"
              >
                <option value="">Todas</option>
                <option value="ACTIVO">Activo</option>
                <option value="INACTIVO">Inactivo</option>
                <option value="NC">No corresponde (NC)</option>
              </select>
            </div>

            {/* 16. Checkbox Últimos 5 Años (RN-12) */}
            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
              <input
                type="checkbox"
                id="ultimosCincoAnios"
                name="ultimosCincoAnios"
                checked={filtros.ultimosCincoAnios}
                onChange={handleChange}
                className="w-4 h-4 rounded text-unt-blue focus:ring-unt-blue"
              />
              <label htmlFor="ultimosCincoAnios" className="text-xs font-bold text-unt-blue">
                16. Solo últimos 5 años (RN-12)
              </label>
            </div>

            <button
              type="button"
              onClick={() => fetchIndicadores(filtros)}
              className="btn-primary w-full text-xs py-2 mt-2"
            >
              Aplicar Filtros Combinados
            </button>
          </div>
        </div>

        {/* Analytics Canvas */}
        <div className="lg:col-span-3 space-y-6">
          {/* Top Counters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="card-unt p-4">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Total Producciones Filtradas
              </span>
              <span className="text-2xl font-extrabold text-unt-blue">
                {totalProducciones}
              </span>
            </div>

            <div className="card-unt p-4">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Dimensión Activa
              </span>
              <span className="text-base font-bold text-slate-800 uppercase">
                {filtros.dimension.replace(/([A-Z])/g, ' $1')}
              </span>
            </div>

            <div className="card-unt p-4">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Categorías Resultantes
              </span>
              <span className="text-2xl font-extrabold text-slate-800">
                {chartData.length}
              </span>
            </div>
          </div>

          {/* Recharts Bar Chart */}
          <div className="card-unt p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Distribución Gráfica por {filtros.dimension.replace(/([A-Z])/g, ' $1').toUpperCase()}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Totales agregados según tipología:{' '}
                  {filtros.tipoProduccion
                    ? `"${filtros.tipoProduccion.replace(/_/g, ' ')}"`
                    : '"TODAS LAS TIPOLOGÍAS"'}
                </p>
              </div>
            </div>

            {loading ? (
              <LoadingSpinner message="Calculando agregaciones..." />
            ) : chartData.length === 0 ? (
              <div className="text-center p-12 text-xs text-slate-400">
                No hay producciones que cumplan con la combinación de filtros seleccionada.
              </div>
            ) : (
              <div className="h-80 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis
                      dataKey="etiqueta"
                      stroke="#94a3b8"
                      fontSize={11}
                      tickLine={false}
                      angle={-25}
                      textAnchor="end"
                    />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#002244',
                        color: '#fff',
                        borderRadius: '12px',
                        fontSize: '12px',
                        border: 'none',
                      }}
                      formatter={(value) => [`${value} trabajos`, 'Total']}
                    />
                    <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                      {chartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Breakdown Table */}
          {chartData.length > 0 && (
            <div className="card-unt p-0 overflow-hidden">
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Tabla Desglosada de Métricas
                </span>
                <span className="text-[11px] text-slate-500">{chartData.length} grupos</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-6">Etiqueta / Dimensión</th>
                      <th className="py-2.5 px-6 text-right">Cantidad de Producciones</th>
                      <th className="py-2.5 px-6 text-right">Porcentaje del Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {chartData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70">
                        <td className="py-3 px-6 font-semibold text-slate-800 flex items-center gap-2">
                          <div
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                          />
                          {row.etiqueta}
                        </td>
                        <td className="py-3 px-6 text-right font-bold text-slate-900">
                          {row.total}
                        </td>
                        <td className="py-3 px-6 text-right font-mono text-slate-500">
                          {row.porcentaje ? `${row.porcentaje.toFixed(1)}%` : '0%'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Exportación */}
      <ExportModal
        isOpen={modalExportOpen}
        onClose={() => setModalExportOpen(false)}
        filtroActual={payloadActual}
      />
    </div>
  );
};

export default IndicadoresBiView;
