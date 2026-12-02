import React from 'react';
import SearchableSelect from '../common/SearchableSelect';
import { UserCheck } from 'lucide-react';
import { isAdminRole } from '../../utils/formHelpers';

const DocenteAutorSelect = ({ user, catalogos, value, onChange }) => {
  if (!isAdminRole(user)) return null;

  const docentes = catalogos?.docentes || [];

  return (
    <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-2">
      <label className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
        <UserCheck className="w-4 h-4 text-amber-700" />
        Docente Autor Principal (Registro Administrativo) <span className="text-rose-500">*</span>
      </label>
      <p className="text-[11px] text-amber-800/90">
        Como estás registrando desde la cuenta Administrador, selecciona el docente del padrón al que se asociará esta producción.
      </p>
      <SearchableSelect
        name="docenteAutorDni"
        value={value}
        onChange={onChange}
        options={docentes}
        getOptionLabel={(d) =>
          `${d.nombreCompleto} (${d.dni})${d.facultad ? ` - ${d.facultad}` : ''}`
        }
        getOptionValue={(d) => d.dni}
        placeholder="-- Buscar docente por DNI o apellidos --"
      />
    </div>
  );
};

export default DocenteAutorSelect;
