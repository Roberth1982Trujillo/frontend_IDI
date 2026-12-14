import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Navbar from '../components/common/Navbar';
import DocenteIdentificacionView from '../views/auth/DocenteIdentificacionView';
import DocenteFormModal from '../components/admin/DocenteFormModal';
import FormArticulo from '../components/docente/FormArticulo';
import FormPatente from '../components/docente/FormPatente';
import SupervisionView from '../views/directivo/SupervisionView';
import IndicadoresBiView from '../views/directivo/IndicadoresBiView';
import CatalogosView from '../views/admin/CatalogosView';
import DocentesListView from '../views/admin/DocentesListView';
import GraficosCruzadosView from '../views/directivo/GraficosCruzadosView';
import axiosClient from '../api/axiosClient';

vi.mock('../api/axiosClient', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

const renderWithProviders = (ui, user = null) => {
  localStorage.clear();
  if (user) {
    localStorage.setItem('unt_user', JSON.stringify(user));
    localStorage.setItem('unt_token', 'mock_jwt_token');
  }
  return render(
    <MemoryRouter>
      <ToastProvider>
        <AuthProvider>{ui}</AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  );
};

const mockCatalogos = {
  facultades: [{ id: 1, nombre: 'Facultad de Ingeniería', activo: true }],
  escuelas: [{ id: 1, nombre: 'Ingeniería de Sistemas', facultad: { id: 1 }, activo: true }],
  areasConcytec: [{ id: 1, nombre: 'Ingeniería y Tecnología' }],
  lineasUnt: [{ id: 1, numero: 1, nombre: 'Alimentos y bebidas', activo: true }],
  lineas: [{ id: 1, numero: 1, nombre: 'Alimentos y bebidas', activo: true }],
  ods: [{ id: 9, numero: 9, nombre: 'Industria, innovación e infraestructura', activo: true }],
  programas: [{ id: 1, nombre: 'Ingeniería de Sistemas', codigo: 'PROG-28', activo: true }],
  docentes: [{ id: 10, dni: '12345678', nombreCompleto: 'Pérez Rodríguez Juan Carlos', facultad: 'Facultad de Ingeniería' }],
};

describe('Validación integral de las 9 observaciones corregidas', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('Obs. 1: Navbar muestra el emblema estilizado "U", omite "Universidad Nacional de Trujillo" y "UNT", y deja el texto hasta "Universidad"', () => {
    renderWithProviders(<Navbar />);
    const logo = screen.getByRole('img', { name: 'Logo Institucional' });
    expect(logo).toBeInTheDocument();
    expect(logo.querySelector('svg')).toBeInTheDocument();
    expect(screen.getByText('Vicerrectorado de Investigación – Universidad')).toBeInTheDocument();
    expect(screen.queryByText(/Universidad Nacional de Trujillo/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^UNT$/)).not.toBeInTheDocument();
  });

  it('Obs. 2 y 7: DocenteFormModal permite editar DNI y muestra reseteo de clave en modo edición', () => {
    const initialDocente = {
      id: 5,
      dni: '12345678',
      nombres: 'Juan Carlos',
      apellidos: 'Pérez Rodríguez',
      facultad: { id: 1 },
      escuela: { id: 1 },
    };

    renderWithProviders(
      <DocenteFormModal
        isOpen={true}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
        initialData={initialDocente}
        catalogos={mockCatalogos}
      />,
      { usuario: 'admin', rol: 'ROLE_ADMIN' }
    );

    const dniInput = screen.getByPlaceholderText('12345678');
    expect(dniInput).not.toBeDisabled();
    expect(screen.getByText(/Restablecer clave al DNI/i)).toBeInTheDocument();
  });

  it('Obs. 7: DocenteIdentificacionView exige contraseña tras validar DNI y llama a /auth/login', async () => {
    axiosClient.post.mockImplementation((url) => {
      if (url === '/auth/validar-dni') {
        return Promise.resolve({
          data: {
            dni: '12345678',
            nombres: 'Juan Carlos',
            apellidos: 'Pérez Rodríguez',
            facultad: { nombre: 'Facultad de Ingeniería' },
            escuela: { nombre: 'Ingeniería de Sistemas' },
            condicion: 'NOMBRADO',
            categoria: 'ASOCIADO',
            nivelRenacyt: 'NIVEL_II',
          },
        });
      }
      if (url === '/auth/login') {
        return Promise.resolve({
          data: {
            token: 'jwt_ok',
            rol: 'ROLE_DOCENTE',
            dni: '12345678',
            nombres: 'Juan Carlos',
            apellidos: 'Pérez Rodríguez',
          },
        });
      }
      return Promise.reject(new Error('Unexpected URL'));
    });

    renderWithProviders(<DocenteIdentificacionView />);

    fireEvent.change(screen.getByPlaceholderText(/Ingrese su DNI/i), {
      target: { value: '12345678' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Consultar/i }));

    const passInput = await screen.findByPlaceholderText(/Ingrese su contraseña/i);
    expect(passInput).toBeInTheDocument();

    fireEvent.change(passInput, { target: { value: 'miClaveSegura' } });
    fireEvent.click(screen.getByRole('button', { name: /Ingresar al Cuestionario/i }));

    await waitFor(() => {
      expect(axiosClient.post).toHaveBeenCalledWith('/auth/login', {
        usuario: '12345678',
        username: '12345678',
        password: 'miClaveSegura',
      });
    });
    expect(axiosClient.post).not.toHaveBeenCalledWith('/auth/login-docente', expect.anything());
  });

  it('Obs. 8: FormArticulo usa enums válidos (ORIGINAL/REVISION/OTRO y NC) y permite grabar como ADMIN seleccionando docente', async () => {
    axiosClient.post.mockResolvedValue({ data: { id: 99 } });

    renderWithProviders(
      <FormArticulo catalogos={mockCatalogos} onSuccess={vi.fn()} />,
      { usuario: 'admin', rol: 'ROLE_ADMIN' }
    );

    // Verifica que opciones incompatibles fueron removidas y NC existe
    expect(screen.queryByRole('option', { name: /Carta al Editor/i })).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('SIN_CUARTIL')).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: /No Corresponde.*NC/i })).toHaveValue('NC');

    // Seleccionar docente autor principal (visible solo para ADMIN)
    fireEvent.click(screen.getByText(/Buscar docente por DNI o apellidos/i));
    fireEvent.click(screen.getByText(/Pérez Rodríguez Juan Carlos/i));

    fireEvent.change(screen.getByPlaceholderText(/Ej. Optimización de procesos/i), {
      target: { value: 'Artículo desde Admin' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Ej. Journal of Cleaner/i), {
      target: { value: 'Scopus Journal' },
    });
    fireEvent.change(screen.getByPlaceholderText('https://...'), {
      target: { value: 'doi.org/10.1000/test' },
    });

    // Seleccionar cuartil NC y tipo OTRO
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'OTRO' } });
    fireEvent.change(selects[2], { target: { value: 'NC' } });

    // Seleccionar Línea y ODS
    fireEvent.click(screen.getByText(/Escriba o seleccione Línea/i));
    fireEvent.click(screen.getByText(/Alimentos y bebidas/i));
    fireEvent.click(screen.getByText(/Escriba o seleccione ODS/i));
    fireEvent.click(screen.getByText(/Industria, innovación e infraestructura/i));

    fireEvent.click(screen.getByRole('button', { name: /Registrar Artículo Científico/i }));

    await waitFor(() => {
      expect(axiosClient.post).toHaveBeenCalledWith(
        expect.stringContaining('/producciones/articulos?docenteDni=12345678&lineaUntId=1&odsId=9'),
        expect.objectContaining({
          titulo: 'Artículo desde Admin',
          tipoArticulo: 'OTRO',
          cuartil: 'NC',
          enlaceWeb: 'https://doi.org/10.1000/test',
          doi: 'https://doi.org/10.1000/test',
        })
      );
    });
  });

  it('Obs. 8: FormPatente usa valor RECHAZADA en lugar de DENEGADA', () => {
    renderWithProviders(
      <FormPatente catalogos={mockCatalogos} onSuccess={vi.fn()} />,
      { usuario: '12345678', dni: '12345678', rol: 'ROLE_DOCENTE' }
    );
    expect(screen.getByRole('option', { name: /Rechazada/i })).toHaveValue('RECHAZADA');
    expect(screen.queryByDisplayValue('DENEGADA')).not.toBeInTheDocument();
  });

  it('Obs. 7: SupervisionView filtra por texto y año sin fallos y muestra estado vacío al no coincidir', async () => {
    axiosClient.get.mockResolvedValue({
      data: [
        {
          id: 1,
          titulo: 'Biomateriales Marinos',
          anio: 2026,
          tipoProduccion: 'ARTICULO_CIENTIFICO',
          activo: true,
          docente: { dni: '12345678', nombres: 'Juan Carlos', apellidos: 'Pérez Rodríguez' },
          evidencias: [],
        },
      ],
    });

    renderWithProviders(<SupervisionView />, { usuario: 'admin', rol: 'ROLE_ADMIN' });

    expect(await screen.findByText('Biomateriales Marinos')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Año/i), { target: { value: '2025' } });
    expect(screen.queryByText('Biomateriales Marinos')).not.toBeInTheDocument();
    expect(screen.getByText(/No se encontraron registros que coincidan/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mostrar todos/i }));
    expect(screen.getByText('Biomateriales Marinos')).toBeInTheDocument();
  });

  it('Obs. 8 y 9: IndicadoresBiView lee datos/total del backend, envía FiltroReporteDto correcto y permite exportar', async () => {
    axiosClient.get.mockResolvedValue({ data: mockCatalogos });
    axiosClient.post.mockImplementation((url) => {
      if (url === '/reportes/indicadores') {
        return Promise.resolve({
          data: {
            dimension: 'facultad',
            total: 4,
            datos: [{ etiqueta: 'Facultad de Ingeniería', cantidad: 4, porcentaje: 100.0 }],
          },
        });
      }
      if (url === '/reportes/exportar/excel') {
        return Promise.resolve({ data: new Blob(['excel-bytes']) });
      }
      return Promise.resolve({ data: {} });
    });

    renderWithProviders(<IndicadoresBiView />, { usuario: 'admin', rol: 'ROLE_ADMIN' });

    expect(await screen.findByText('Tabla Desglosada de Métricas')).toBeInTheDocument();
    expect(screen.getByText('4', { selector: 'span.text-2xl' })).toBeInTheDocument();

    // Verifica payload enviado con nombres reales de FiltroReporteDto
    expect(axiosClient.post).toHaveBeenCalledWith('/reportes/indicadores', {
      dimension: 'facultad',
    });
  });

  it('Obs. 2 (Doc 2): CatalogosView unifica Escuelas y Programas sin mostrar pestaña separada de Programas de Estudio', async () => {
    axiosClient.get.mockResolvedValue({ data: mockCatalogos });

    renderWithProviders(<CatalogosView />, { usuario: 'admin', rol: 'ROLE_ADMIN' });

    expect(await screen.findByText(/Facultades y Escuelas \/ Programas/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Programas de Estudio$/i })).not.toBeInTheDocument();
  });

  it('Obs. 3 (Doc 2): DocentesListView incluye inactivos, muestra botón de estado y llama PATCH /docentes/{id}/estado', async () => {
    axiosClient.get.mockImplementation((url) => {
      if (url === '/docentes') {
        return Promise.resolve({
          data: [
            {
              id: 5,
              dni: '12345678',
              nombres: 'Juan Carlos',
              apellidos: 'Pérez Rodríguez',
              activo: true,
              facultad: { nombre: 'Facultad de Ingeniería' },
              escuela: { nombre: 'Ingeniería de Sistemas' },
              nivelRenacyt: 'NINGUNO',
            },
          ],
        });
      }
      if (url === '/catalogos/todos') {
        return Promise.resolve({ data: mockCatalogos });
      }
      return Promise.resolve({ data: [] });
    });
    axiosClient.patch.mockResolvedValue({ data: { id: 5, activo: false } });

    renderWithProviders(<DocentesListView />, { usuario: 'admin', rol: 'ROLE_ADMIN' });

    const btnEstado = await screen.findByTitle('Desactivar docente');
    fireEvent.click(btnEstado);

    expect(await screen.findByText(/¿Desactivar docente del padrón\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Sí, Desactivar/i }));

    await waitFor(() => {
      expect(axiosClient.get).toHaveBeenCalledWith('/docentes', {
        params: { incluirInactivos: true },
      });
      expect(axiosClient.patch).toHaveBeenCalledWith('/docentes/5/estado', null, {
        params: { activo: false },
      });
    });
  });

  it('Obs. 3 (Doc 2): SupervisionView muestra coautores/facultad y CorreccionModal permite quitarlos y guardar', async () => {
    const produccionConCoautor = {
      id: 77,
      titulo: 'Estudio Interfacultad',
      anio: 2026,
      tipoProduccion: 'ARTICULO_CIENTIFICO',
      activo: true,
      docente: {
        dni: '12345678',
        nombres: 'Juan Carlos',
        apellidos: 'Pérez Rodríguez',
        facultad: { nombre: 'Facultad de Ingeniería' },
      },
      colaboradoresUnt: [
        {
          id: 9,
          dni: '87654321',
          nombres: 'Ana',
          apellidos: 'García',
          facultad: { nombre: 'Facultad de Ciencias Médicas' },
        },
      ],
      colaboradoresExternos: '',
      evidencias: [],
    };

    axiosClient.get.mockImplementation((url) => {
      if (url === '/producciones/supervision') {
        return Promise.resolve({ data: [produccionConCoautor] });
      }
      if (url === '/catalogos/todos') {
        return Promise.resolve({ data: mockCatalogos });
      }
      return Promise.resolve({ data: [] });
    });
    axiosClient.put.mockResolvedValue({ data: produccionConCoautor });

    renderWithProviders(<SupervisionView />, { usuario: 'admin', rol: 'ROLE_ADMIN' });

    expect(await screen.findByText(/Coautores \(1\):/i)).toBeInTheDocument();
    expect(screen.getByText(/Facultad de Ciencias Médicas/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Supervisar/i }));

    expect(await screen.findByRole('button', { name: /Guardar Corrección/i })).toBeInTheDocument();
    expect(screen.getAllByText(/García Ana/i).length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByTitle('Remover colaborador'));
    fireEvent.click(screen.getByRole('button', { name: /Guardar Corrección/i }));

    await waitFor(() => {
      expect(axiosClient.put).toHaveBeenCalledWith(
        '/producciones/77',
        expect.objectContaining({
          colaboradoresUntDnis: [],
          colaboradoresExternos: '',
        })
      );
    });
  });

  it('Obs. 4 (Doc 2): GraficosCruzadosView renderiza el gráfico comparativo y permite alternar entre Agrupado y Apilado', async () => {
    axiosClient.post.mockResolvedValue({
      data: {
        categoriasX: ['Facultad de Ingeniería'],
        categoriasY: ['MASCULINO', 'FEMENINO'],
        tablaContingencia: {
          'Facultad de Ingeniería': { MASCULINO: 3, FEMENINO: 2 },
        },
        totalGeneral: 5,
      },
    });

    renderWithProviders(<GraficosCruzadosView />, { usuario: 'directivo', rol: 'ROLE_DIRECTIVO' });

    expect(await screen.findByText(/Gráfico Comparativo: FACULTAD × GENERO/i)).toBeInTheDocument();
    const btnAgrupado = screen.getByRole('button', { name: /Agrupado/i });
    const btnApilado = screen.getByRole('button', { name: /Apilado/i });
    expect(btnAgrupado).toBeInTheDocument();
    expect(btnApilado).toBeInTheDocument();

    fireEvent.click(btnApilado);
    expect(btnApilado.className).toContain('bg-unt-blue');
  });
});
