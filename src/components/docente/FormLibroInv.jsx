import React, { useState } from 'react';
import axiosClient from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import EvidenceUploader from './EvidenceUploader';
import ColaboradoresField from './ColaboradoresField';
import DocenteAutorSelect from './DocenteAutorSelect';
import SearchableSelect from '../common/SearchableSelect';
import { Save, Loader2, BookMarked } from 'lucide-react';
import { formatOdsNombre, formatLineaNombre, normalizeUrl, isAdminRole } from '../../utils/formHelpers';

const FormLibroInv = ({ catalogos, onSuccess }) => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [loading, setLoading] = useState(false);
  const [docenteAutorDni, setDocenteAutorDni] = useState('');
  const [evidencias, setEvidencias] = useState([]);
  const [colaboradoresUnt, setColaboradoresUnt] = useState([]);
  const [colaboradoresExternos, setColaboradoresExternos] = useState('');

  const effectiveDocenteDni = isAdminRole(user) ? docenteAutorDni : user?.dni;

  const [formData, setFormData] = useState({
    titulo: '',
    anio: new Date().getFullYear(),
    editorial: '',
    revisionParesExternos: true,
    productoInvestigacion: true,
    enlaceWeb: '',
    lineaUntId: '',
    odsId: '',
    sublineaInvestigacion: '',
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!effectiveDocenteDni) {
      error('Debe seleccionar el docente autor principal.');
      return;
    }
    if (!formData.titulo.trim() || !formData.editorial.trim()) {
      error('Complete el título y la editorial del libro.');
      return;
    }
    if (!formData.lineaUntId || !formData.odsId) {
      error('Debe seleccionar la Línea de Investigación y el ODS.');
      return;
    }
    if (evidencias.length < 2 || evidencias.length > 3) {
      error('Debe adjuntar entre 2 y 3 evidencias documentales (RN-05).');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        titulo: formData.titulo.trim(),
        anio: parseInt(formData.anio, 10),
        editorial: formData.editorial.trim(),
        revisionParesExternos: formData.revisionParesExternos,
        productoInvestigacion: formData.productoInvestigacion,
        enlaceWeb: normalizeUrl(formData.enlaceWeb),
        sublineaInvestigacion: formData.sublineaInvestigacion.trim(),
      };

      const params = new URLSearchParams({
        docenteDni: effectiveDocenteDni,
        lineaUntId: formData.lineaUntId,
        odsId: formData.odsId,
      });

      evidencias.forEach((ev) => {
        params.append('enlaces', ev.enlaceUrl);
      });

      colaboradoresUnt.forEach((c) => {
        params.append('colaboradoresUntDnis', c.dni || c);
      });

      if (colaboradoresExternos.trim()) {
        params.append('colaboradoresExternos', colaboradoresExternos.trim());
      }

      await axiosClient.post(`/producciones/libros-investigacion?${params.toString()}`, payload);

      success('¡Libro de investigación registrado exitosamente!');
      setFormData({
        titulo: '',
        anio: new Date().getFullYear(),
        editorial: '',
        revisionParesExternos: true,
        productoInvestigacion: true,
        enlaceWeb: '',
        lineaUntId: '',
        odsId: '',
        sublineaInvestigacion: '',
      });
      setDocenteAutorDni('');
      setEvidencias([]);
      setColaboradoresUnt([]);
      setColaboradoresExternos('');
      if (onSuccess) onSuccess();
    } catch (err) {
      error(err.response?.data?.message || 'Error al registrar el libro de investigación.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="bg-unt-light/40 border border-unt-blue/15 rounded-xl p-4 flex items-center gap-3">
        <BookMarked className="w-5 h-5 text-unt-blue shrink-0" />
        <div className="text-xs text-unt-dark">
          <strong>Libro de Investigación:</strong> Obra original resultante de proyectos de investigación científica,
          evaluada por pares externos y publicada bajo sello editorial formal.
        </div>
      </div>

      <DocenteAutorSelect
        user={user}
        catalogos={catalogos}
        value={docenteAutorDni}
        onChange={(e) => setDocenteAutorDni(e.target.value)}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Título */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Título del Libro de Investigación <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            name="titulo"
            value={formData.titulo}
            onChange={handleChange}
            required
            placeholder="Ej. Avances en Nanotecnología Aplicada..."
            className="input-unt text-sm"
          />
        </div>

        {/* Editorial */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Editorial / Sello Editorial <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            name="editorial"
            value={formData.editorial}
            onChange={handleChange}
            required
            placeholder="Ej. Fondo Editorial Universitario / Elsevier"
            className="input-unt text-sm"
          />
        </div>

        {/* Año */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Año de Publicación <span className="text-rose-500">*</span>
          </label>
          <input
            type="number"
            name="anio"
            value={formData.anio}
            onChange={handleChange}
            required
            className="input-unt text-sm"
          />
        </div>

        {/* Enlace Web */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Enlace Web / Repositorio / ISBN Online
          </label>
          <input
            type="text"
            name="enlaceWeb"
            value={formData.enlaceWeb}
            onChange={handleChange}
            placeholder="https://repositorio.universidad.edu.pe/... o 'no tiene'"
            className="input-unt text-sm"
          />
        </div>

        {/* Checkbox pares externos */}
        <div className="flex items-center gap-2 py-2">
          <input
            type="checkbox"
            id="revisionParesExternos"
            name="revisionParesExternos"
            checked={formData.revisionParesExternos}
            onChange={handleChange}
            className="w-4 h-4 rounded text-unt-blue focus:ring-unt-blue"
          />
          <label htmlFor="revisionParesExternos" className="text-xs font-medium text-slate-700">
            Cuenta con arbitraje / revisión por pares externos
          </label>
        </div>

        {/* Checkbox producto investigacion */}
        <div className="flex items-center gap-2 py-2">
          <input
            type="checkbox"
            id="productoInvestigacion"
            name="productoInvestigacion"
            checked={formData.productoInvestigacion}
            onChange={handleChange}
            className="w-4 h-4 rounded text-unt-blue focus:ring-unt-blue"
          />
          <label htmlFor="productoInvestigacion" className="text-xs font-medium text-slate-700">
            Es producto directo de un proyecto de investigación
          </label>
        </div>

        {/* Línea de Investigación (50 Líneas Oficiales) */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Línea de Investigación (50 Líneas Oficiales) <span className="text-rose-500">*</span>
          </label>
          <SearchableSelect
            name="lineaUntId"
            value={formData.lineaUntId}
            onChange={handleChange}
            options={catalogos?.lineasUnt || catalogos?.lineas || []}
            placeholder="-- Escriba o seleccione Línea --"
            getOptionLabel={formatLineaNombre}
            getOptionValue={(l) => l?.id}
          />
        </div>

        {/* Objetivo de Desarrollo Sostenible (17 ODS) */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Objetivo de Desarrollo Sostenible (17 ODS) <span className="text-rose-500">*</span>
          </label>
          <SearchableSelect
            name="odsId"
            value={formData.odsId}
            onChange={handleChange}
            options={catalogos?.ods || []}
            placeholder="-- Escriba o seleccione ODS --"
            getOptionLabel={formatOdsNombre}
            getOptionValue={(o) => o?.id}
          />
        </div>

        {/* Sublínea libre */}
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Sublínea / Temática Principal
          </label>
          <input
            type="text"
            name="sublineaInvestigacion"
            value={formData.sublineaInvestigacion}
            onChange={handleChange}
            placeholder="Ej. Polímeros sintéticos y degradación ambiental"
            className="input-unt text-sm"
          />
        </div>
      </div>

      {/* Sección Equipo de Investigación / Colaboradores (RN-11) */}
      <ColaboradoresField
        catalogos={catalogos}
        currentDocenteDni={effectiveDocenteDni}
        colaboradoresUnt={colaboradoresUnt}
        onChangeColaboradores={setColaboradoresUnt}
        colaboradoresExternos={colaboradoresExternos}
        onChangeExternos={setColaboradoresExternos}
      />

      {/* Evidencias */}
      <div className="pt-2 border-t border-slate-100">
        <EvidenceUploader
          evidencias={evidencias}
          onChange={setEvidencias}
          min={2}
          max={3}
          label="Evidencias del Libro (Carátula, Créditos ISBN, Índice o Dictamen de Pares)"
        />
      </div>

      <div className="flex justify-end pt-2">
        <button type="submit" disabled={loading} className="btn-primary min-w-[200px]">
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Guardando libro...
            </>
          ) : (
            <>
              <Save className="w-4 h-4" /> Registrar Libro de Investigación
            </>
          )}
        </button>
      </div>
    </form>
  );
};

export default FormLibroInv;
