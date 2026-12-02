<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Paginator from 'primevue/paginator'
import Select from 'primevue/select'
import type { Usuario } from '@/models/usuario'

type CriterioUsuario =
  | 'todos'
  | 'recientes_creados'
  | 'antiguos_creados'
  | 'sesiones_recientes'
  | 'sesiones_antiguas'
  | 'eliminados'

type FiltroRolUsuario = 'todos' | 'cliente' | 'administrador'

type OrdenAlfabeticoUsuario =
  'sin_orden' | 'nombre_asc' | 'nombre_desc' | 'email_asc' | 'email_desc'

interface OpcionFiltroUsuario {
  label: string
  value: CriterioUsuario
}

interface OpcionRolUsuario {
  label: string
  value: FiltroRolUsuario
}

interface OpcionOrdenUsuario {
  label: string
  value: OrdenAlfabeticoUsuario
}

const ENDPOINT = 'usuarios'
const usuarios = ref<Usuario[]>([])
const emit = defineEmits(['edit'])
const loading = ref<boolean>(true)
const errorMessage = ref<string | null>(null)

const buscarTexto = ref<string>('')
const criterioSeleccionado = ref<CriterioUsuario>('todos')
const rolSeleccionado = ref<FiltroRolUsuario>('todos')
const ordenAlfabetico = ref<OrdenAlfabeticoUsuario>('sin_orden')

// Paginación compacta para evitar extensión vertical
const first = ref<number>(0)
const rows = ref<number>(8)

const opcionesFiltro: OpcionFiltroUsuario[] = [
  { label: 'Todos los usuarios', value: 'todos' },
  { label: 'Recién creados', value: 'recientes_creados' },
  { label: 'Más antiguos creados', value: 'antiguos_creados' },
  { label: 'Sesiones recientes', value: 'sesiones_recientes' },
  { label: 'Sesiones antiguas', value: 'sesiones_antiguas' },
  { label: 'Eliminados', value: 'eliminados' },
]

const opcionesRol: OpcionRolUsuario[] = [
  { label: 'Rol: Todos', value: 'todos' },
  { label: 'Cliente', value: 'cliente' },
  { label: 'Administrador', value: 'administrador' },
]

const opcionesOrdenAlfabetico: OpcionOrdenUsuario[] = [
  { label: 'Alfabético: Normal', value: 'sin_orden' },
  { label: 'Nombre (A - Z)', value: 'nombre_asc' },
  { label: 'Nombre (Z - A)', value: 'nombre_desc' },
  { label: 'Correo (A - Z)', value: 'email_asc' },
  { label: 'Correo (Z - A)', value: 'email_desc' },
]

type RegistroUsuario = Usuario & Record<string, unknown>

function obtenerRolRaw(usuario: Usuario): string {
  const reg = usuario as RegistroUsuario
  const candidato =
    reg.rol ??
    reg.role ??
    reg.tipoUsuario ??
    reg.tipo_usuario ??
    (typeof reg.rolObj === 'object' && reg.rolObj !== null
      ? (reg.rolObj as Record<string, unknown>).nombre
      : '')
  return String(candidato ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function coincideConRol(usuario: Usuario, filtroRol: FiltroRolUsuario): boolean {
  if (filtroRol === 'todos') return true
  const rol = obtenerRolRaw(usuario)

  if (filtroRol === 'cliente') {
    return (
      rol === 'cliente' ||
      rol === 'comprador' ||
      rol === 'user' ||
      rol === 'usuario' ||
      rol.includes('client')
    )
  }

  return rol === 'administrador' || rol === 'admin' || rol === 'vendedor' || rol.includes('admin')
}

function obtenerFechaRaw(usuario: Usuario, claves: string[]): string | Date | null {
  const reg = usuario as RegistroUsuario
  for (const clave of claves) {
    const valor = reg[clave]
    if (valor !== undefined && valor !== null && String(valor).trim() !== '') {
      return valor as string | Date
    }
  }
  return null
}

function obtenerTimestamp(fechaRaw: string | Date | null): number {
  if (!fechaRaw) return 0
  const time = new Date(fechaRaw).getTime()
  return Number.isNaN(time) ? 0 : time
}

function formatearFechaHora(fechaRaw: string | Date | null, respaldo = 'S/F'): string {
  if (!fechaRaw) return respaldo
  const fecha = new Date(fechaRaw)
  if (Number.isNaN(fecha.getTime())) return respaldo
  return fecha.toLocaleString('es-BO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function obtenerFechaCreacion(usuario: Usuario): string | Date | null {
  return obtenerFechaRaw(usuario, ['fechaCreacion', 'fecha_creacion', 'createdAt', 'created_at'])
}

function obtenerUltimaSesion(usuario: Usuario): string | Date | null {
  return obtenerFechaRaw(usuario, [
    'ultimaSesion',
    'ultima_sesion',
    'fechaUltimaSesion',
    'fecha_ultima_sesion',
    'ultimoAcceso',
    'ultimo_acceso',
    'lastLogin',
    'last_login',
  ])
}

function obtenerFechaEliminacion(usuario: Usuario): string | Date | null {
  return obtenerFechaRaw(usuario, [
    'fechaEliminacion',
    'fecha_eliminacion',
    'deletedAt',
    'deleted_at',
  ])
}

function estaEliminado(usuario: Usuario): boolean {
  const reg = usuario as RegistroUsuario
  if (obtenerFechaEliminacion(usuario) !== null) return true
  if (reg.eliminado === true || reg.isDeleted === true || reg.activo === false) return true
  const estado = String(reg.estado ?? '').toLowerCase()
  return estado === 'eliminado' || estado === 'inactivo' || estado === 'deleted'
}

const usuariosProcesados = computed<Usuario[]>(() => {
  const consulta = buscarTexto.value.trim().toLowerCase()

  let lista = usuarios.value.filter((usuario) => {
    if (!coincideConRol(usuario, rolSeleccionado.value)) {
      return false
    }

    if (criterioSeleccionado.value === 'eliminados' && !estaEliminado(usuario)) {
      return false
    }

    if (!consulta) return true

    const nombre = (usuario.nombre ?? '').toLowerCase()
    const email = (usuario.email ?? '').toLowerCase()
    const telefono = (usuario.telefono ?? '').toLowerCase()
    const rol = obtenerRolRaw(usuario)

    return (
      nombre.includes(consulta) ||
      email.includes(consulta) ||
      telefono.includes(consulta) ||
      rol.includes(consulta)
    )
  })

  lista = [...lista]
  const comparar = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base' })

  if (ordenAlfabetico.value !== 'sin_orden') {
    return lista.sort((a, b) => {
      const nombreA = (a.nombre ?? '').trim()
      const nombreB = (b.nombre ?? '').trim()
      const emailA = (a.email ?? '').trim()
      const emailB = (b.email ?? '').trim()

      switch (ordenAlfabetico.value) {
        case 'nombre_asc':
          return comparar(nombreA, nombreB) || comparar(emailA, emailB)
        case 'nombre_desc':
          return comparar(nombreB, nombreA) || comparar(emailB, emailA)
        case 'email_asc':
          return comparar(emailA, emailB) || comparar(nombreA, nombreB)
        case 'email_desc':
          return comparar(emailB, emailA) || comparar(nombreB, nombreA)
        default:
          return 0
      }
    })
  }

  switch (criterioSeleccionado.value) {
    case 'recientes_creados':
      return lista.sort(
        (a, b) =>
          obtenerTimestamp(obtenerFechaCreacion(b)) - obtenerTimestamp(obtenerFechaCreacion(a)),
      )
    case 'antiguos_creados':
      return lista.sort(
        (a, b) =>
          obtenerTimestamp(obtenerFechaCreacion(a)) - obtenerTimestamp(obtenerFechaCreacion(b)),
      )
    case 'sesiones_recientes':
      return lista.sort(
        (a, b) =>
          obtenerTimestamp(obtenerUltimaSesion(b)) - obtenerTimestamp(obtenerUltimaSesion(a)),
      )
    case 'sesiones_antiguas':
      return lista.sort(
        (a, b) =>
          obtenerTimestamp(obtenerUltimaSesion(a)) - obtenerTimestamp(obtenerUltimaSesion(b)),
      )
    case 'eliminados':
      return lista.sort(
        (a, b) =>
          obtenerTimestamp(obtenerFechaEliminacion(b)) -
          obtenerTimestamp(obtenerFechaEliminacion(a)),
      )
    default:
      return lista
  }
})

const usuariosPaginados = computed<Usuario[]>(() => {
  return usuariosProcesados.value.slice(first.value, first.value + rows.value)
})

const hayFiltrosActivos = computed<boolean>(() => {
  return (
    buscarTexto.value.trim().length > 0 ||
    criterioSeleccionado.value !== 'todos' ||
    rolSeleccionado.value !== 'todos' ||
    ordenAlfabetico.value !== 'sin_orden'
  )
})

function limpiarFiltros() {
  buscarTexto.value = ''
  criterioSeleccionado.value = 'todos'
  rolSeleccionado.value = 'todos'
  ordenAlfabetico.value = 'sin_orden'
  first.value = 0
}

watch([buscarTexto, criterioSeleccionado, rolSeleccionado, ordenAlfabetico], () => {
  first.value = 0
})

watch(usuariosProcesados, (lista) => {
  if (first.value >= lista.length && lista.length > 0) {
    first.value = 0
  }
})

async function obtenerLista() {
  try {
    loading.value = true
    errorMessage.value = null
    first.value = 0
    const response = await http.get(ENDPOINT)

    if (Array.isArray(response.data)) {
      usuarios.value = response.data
    } else if (response.data && Array.isArray(response.data.data)) {
      usuarios.value = response.data.data
    } else {
      usuarios.value = []
    }
  } catch (error) {
    console.error('Error al obtener la lista de usuarios:', error)
    errorMessage.value = 'No se pudo conectar con el servidor.'
  } finally {
    loading.value = false
  }
}

function emitirEdicion(usuario: Usuario) {
  emit('edit', usuario)
}

async function eliminar(id: number) {
  if (confirm('¿Está seguro que desea eliminar el registro?')) {
    try {
      await http.delete(`${ENDPOINT}/${id}`)
      await obtenerLista()
    } catch (error) {
      console.error('Error al eliminar:', error)
    }
  }
}

onMounted(() => {
  obtenerLista()
})

defineExpose({ obtenerLista })
</script>

<template>
  <div>
    <div class="card border-0">
      <!-- Encabezado superior con el tono ciruela de la plantilla -->
      <div
        class="card-header text-white d-flex justify-content-between align-items-center py-3 px-4 custom-card-header"
      >
        <span class="fw-bold">Usuarios</span>
        <Button
          label="Actualizar lista de usuarios"
          icon="pi pi-refresh"
          size="small"
          class="text-white btn-refresh-pillomart"
          @click="obtenerLista"
        />
      </div>

      <!-- Barra de búsqueda y filtro/ordenamiento -->
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 py-3 border-bottom search-bar-box"
      >
        <div class="d-flex flex-wrap gap-2 flex-grow-1 align-items-center">
          <div class="d-flex gap-2 flex-grow-1" style="min-width: 220px; max-width: 340px">
            <InputText
              v-model="buscarTexto"
              placeholder="Buscar por nombre, correo, teléfono o rol..."
              class="w-100"
            />
            <Button
              v-if="buscarTexto"
              icon="pi pi-times"
              severity="secondary"
              outlined
              aria-label="Limpiar búsqueda"
              @click="buscarTexto = ''"
            />
          </div>

          <Select
            v-model="rolSeleccionado"
            :options="opcionesRol"
            optionLabel="label"
            optionValue="value"
            placeholder="Rol de usuario"
            class="filtro-rol"
          />

          <Select
            v-model="ordenAlfabetico"
            :options="opcionesOrdenAlfabetico"
            optionLabel="label"
            optionValue="value"
            placeholder="Orden alfabético"
            class="filtro-orden"
          />

          <Select
            v-model="criterioSeleccionado"
            :options="opcionesFiltro"
            optionLabel="label"
            optionValue="value"
            placeholder="Filtrar / ordenar usuarios"
            class="filtro-select"
          />

          <Button
            v-if="hayFiltrosActivos"
            label="Limpiar filtros"
            icon="pi pi-filter-slash"
            size="small"
            text
            class="btn-reset-filter"
            @click="limpiarFiltros"
          />
        </div>

        <small class="text-muted">
          Mostrando <strong>{{ usuariosPaginados.length }}</strong> de
          <strong>{{ usuariosProcesados.length }}</strong> usuario(s)
        </small>
      </div>

      <div class="card-body px-0 pb-0">
        <!-- Estado de carga -->
        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border custom-spinner" role="status">
            <span class="visually-hidden">Cargando...</span>
          </div>
        </div>

        <!-- Mensaje de error -->
        <div v-else-if="errorMessage" class="alert alert-danger m-3" role="alert">
          {{ errorMessage }}
        </div>

        <!-- Tabla de datos -->
        <div v-else class="w-100 table-responsive">
          <table class="table table-hover align-middle mb-0 custom-table">
            <thead>
              <tr>
                <th>N°</th>
                <th>Nombre</th>
                <th>Teléfono</th>
                <th>Correo Electrónico</th>
                <th>Fecha de Creación</th>
                <th>Última Sesión</th>
                <th>Fecha de Eliminación</th>
                <th class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <template v-if="usuariosPaginados && usuariosPaginados.length > 0">
                <tr
                  v-for="(usuario, index) in usuariosPaginados"
                  :key="usuario.id || first + index"
                >
                  <td>{{ first + index + 1 }}</td>
                  <td class="fw-bold" style="color: #4b3049">{{ usuario.nombre }}</td>
                  <td>{{ usuario.telefono || 'S/N' }}</td>
                  <td>{{ usuario.email }}</td>
                  <td class="text-nowrap">
                    {{ formatearFechaHora(obtenerFechaCreacion(usuario)) }}
                  </td>
                  <td class="text-nowrap">
                    {{ formatearFechaHora(obtenerUltimaSesion(usuario), 'Sin registro') }}
                  </td>
                  <td class="text-nowrap">
                    <span v-if="estaEliminado(usuario)" class="text-danger fw-bold">
                      {{
                        formatearFechaHora(obtenerFechaEliminacion(usuario), 'Eliminado sin fecha')
                      }}
                    </span>
                    <span v-else class="text-muted">—</span>
                  </td>
                  <td class="text-center text-nowrap">
                    <template v-if="!estaEliminado(usuario)">
                      <Button
                        icon="pi pi-pencil"
                        aria-label="Editar"
                        text
                        class="btn-edit-icon"
                        @click="emitirEdicion(usuario)"
                      />
                      <Button
                        icon="pi pi-trash"
                        aria-label="Eliminar"
                        text
                        severity="danger"
                        @click="usuario.id && eliminar(usuario.id)"
                      />
                    </template>
                    <span v-else class="text-danger small fw-semibold">Eliminado</span>
                  </td>
                </tr>
              </template>
              <tr v-else>
                <td colspan="8" class="text-center text-muted py-4">
                  {{
                    hayFiltrosActivos
                      ? 'No se encontraron usuarios con los criterios aplicados.'
                      : 'No hay registros disponibles.'
                  }}
                </td>
              </tr>
            </tbody>
          </table>

          <Paginator
            v-if="usuariosProcesados.length > 0"
            v-model:first="first"
            v-model:rows="rows"
            :totalRecords="usuariosProcesados.length"
            :rowsPerPageOptions="[5, 8, 10, 15]"
            template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.card {
  border-radius: 8px;
}

.custom-card-header {
  background-color: #4b3049;
  border-radius: 8px 8px 0 0;
}

.search-bar-box {
  background-color: #faf7fa;
}

.filtro-rol {
  min-width: 165px;
}

.filtro-orden {
  min-width: 185px;
}

.filtro-select {
  min-width: 220px;
}

:deep(.p-inputtext) {
  background-color: #ffffff !important;
  color: #2b2126 !important;
  border: 1px solid #d5c6ce !important;
  border-radius: 8px;
}

:deep(.p-inputtext::placeholder) {
  color: #6c586a !important;
  opacity: 1;
}

:deep(.p-inputtext:enabled:hover) {
  border-color: #b08ead !important;
}

:deep(.p-inputtext:enabled:focus) {
  border-color: #4b3049 !important;
  box-shadow: 0 0 0 0.16rem rgba(75, 48, 73, 0.18) !important;
}

:deep(.p-select) {
  background-color: #ffffff !important;
  color: #2b2126 !important;
  border: 1px solid #d5c6ce !important;
  border-radius: 8px;
}

:deep(.p-select-label) {
  color: #2b2126 !important;
}

:deep(.p-select-label.p-placeholder) {
  color: #6c586a !important;
}

:deep(.p-select-dropdown) {
  color: #4b3049 !important;
}

:deep(.p-select:not(.p-disabled):hover) {
  border-color: #b08ead !important;
}

:deep(.p-select.p-focus),
:deep(.p-select.p-open) {
  border-color: #4b3049 !important;
  box-shadow: 0 0 0 0.16rem rgba(75, 48, 73, 0.18) !important;
}

:deep(.p-select-overlay) {
  background-color: #ffffff !important;
  color: #2b2126 !important;
  border: 1px solid #dfd0d8 !important;
  border-radius: 10px;
  box-shadow: 0 10px 25px rgba(45, 20, 32, 0.14);
}

:deep(.p-select-option) {
  color: #2b2126 !important;
  border-radius: 6px;
  margin: 2px 6px;
}

:deep(.p-select-option:not(.p-disabled):hover) {
  background-color: #f4edf3 !important;
  color: #4b3049 !important;
}

:deep(.p-select-option.p-select-option-selected) {
  background-color: #4b3049 !important;
  color: #ffffff !important;
}

:deep(.p-paginator) {
  background-color: #faf7fa !important;
  color: #2b2126 !important;
  border-top: 1px solid #e6dce3 !important;
  border-radius: 0 0 8px 8px;
  padding: 0.65rem 1rem;
}

:deep(.p-paginator-page),
:deep(.p-paginator-first),
:deep(.p-paginator-prev),
:deep(.p-paginator-next),
:deep(.p-paginator-last) {
  color: #4b3049 !important;
  border-radius: 8px;
  min-width: 2.25rem;
  height: 2.25rem;
}

:deep(.p-paginator-page:not(.p-disabled):hover),
:deep(.p-paginator-first:not(.p-disabled):hover),
:deep(.p-paginator-prev:not(.p-disabled):hover),
:deep(.p-paginator-next:not(.p-disabled):hover),
:deep(.p-paginator-last:not(.p-disabled):hover) {
  background-color: #f4edf3 !important;
  color: #4b3049 !important;
}

:deep(.p-paginator-page.p-paginator-page-selected) {
  background-color: #4b3049 !important;
  color: #ffffff !important;
}

.btn-reset-filter {
  color: #4b3049 !important;
}

.btn-reset-filter:hover {
  background-color: #f4edf3 !important;
}

.btn-refresh-pillomart {
  background-color: #b08ead !important;
  border-color: #b08ead !important;
  transition: opacity 0.2s ease;
}

.btn-refresh-pillomart:hover {
  opacity: 0.85;
}

.custom-spinner {
  color: #b08ead;
}

.custom-table thead th {
  background-color: #f4edf3;
  color: #4b3049;
  border-bottom: 2px solid #b08ead;
  font-weight: 700;
}

.custom-table tbody tr:hover {
  background-color: #faf7fa;
}

.btn-edit-icon {
  color: #4b3049 !important;
}

.btn-edit-icon:hover {
  background-color: #f4edf3 !important;
}
</style>
