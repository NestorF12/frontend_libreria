<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Paginator from 'primevue/paginator'
import Select from 'primevue/select'
import type { Venta } from '@/models/venta'
import { useAuthStore } from '@/stores/index'

interface OpcionOrden {
  label: string
  value: 'cliente_asc' | 'cliente_desc' | 'fecha_desc' | 'fecha_asc' | 'total_asc' | 'total_desc'
}

interface OpcionMes {
  label: string
  value: string
}

const ENDPOINT = 'ventas'
const authStore = useAuthStore()
const ventas = ref<Venta[]>([])
const loading = ref<boolean>(true)
const errorMessage = ref<string | null>(null)
const cancelandoId = ref<number | null>(null)

const mesFiltro = ref<string | null>(null)
const buscarTexto = ref<string>('')
const ordenSeleccionado = ref<OpcionOrden['value']>('cliente_asc')

// Paginación compacta para evitar extensión vertical
const first = ref<number>(0)
const rows = ref<number>(8)

const opcionesOrden: OpcionOrden[] = [
  { label: 'Cliente (A - Z)', value: 'cliente_asc' },
  { label: 'Cliente (Z - A)', value: 'cliente_desc' },
  { label: 'Fecha (Más reciente primero)', value: 'fecha_desc' },
  { label: 'Fecha (Más antigua primero)', value: 'fecha_asc' },
  { label: 'Total (Menor a mayor)', value: 'total_asc' },
  { label: 'Total (Mayor a menor)', value: 'total_desc' },
]

function esVentaCancelada(venta: Venta): boolean {
  const estado = (venta.estado ?? '').trim().toLowerCase()
  return estado === 'cancelado' || estado === 'cancelada' || estado === 'anulado'
}

function etiquetaEstadoCompra(venta: Venta): 'Hecho' | 'Cancelado' {
  return esVentaCancelada(venta) ? 'Cancelado' : 'Hecho'
}

function obtenerNombreCliente(venta: Venta): string {
  return (venta.usuario?.nombre ?? '').trim() || 'Cliente no disponible'
}

// Clave única ordenable por año-mes (ej. "2026-12") para filtrar y ordenar
function obtenerClaveMes(fechaRaw?: string | Date): string {
  if (!fechaRaw) return 'sin-mes'
  const fecha = new Date(fechaRaw)
  if (Number.isNaN(fecha.getTime())) return 'sin-mes'
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  return `${anio}-${mes}`
}

// Etiqueta legible en español para el mes (ej. "Diciembre 2026")
function formatearEtiquetaMes(fechaRaw?: string | Date): string {
  if (!fechaRaw) return 'Sin mes'
  const fecha = new Date(fechaRaw)
  if (Number.isNaN(fecha.getTime())) return 'Sin mes'
  const texto = fecha.toLocaleDateString('es-BO', {
    month: 'long',
    year: 'numeric',
  })
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function obtenerTimestampVenta(fechaRaw?: string | Date): number {
  if (!fechaRaw) return 0
  const time = new Date(fechaRaw).getTime()
  return Number.isNaN(time) ? 0 : time
}

// 1. Base de ventas permitidas según el rol del usuario
const ventasBase = computed<Venta[]>(() => {
  if (authStore.isVendedor) return ventas.value
  const userId = authStore.user?.id
  if (!userId) return []
  return ventas.value.filter((venta) => venta.usuarioId === userId || venta.usuario?.id === userId)
})

const tieneMesActivo = computed<boolean>(() => {
  return Boolean(mesFiltro.value && mesFiltro.value !== 'Todos')
})

// 2. Opciones de Mes disponibles ordenadas del más reciente al más antiguo
const opcionesMeses = computed<OpcionMes[]>(() => {
  const mapaMeses = new Map<string, string>()

  ventasBase.value.forEach((venta) => {
    const clave = obtenerClaveMes(venta.fechaVenta)
    if (!mapaMeses.has(clave)) {
      mapaMeses.set(clave, formatearEtiquetaMes(venta.fechaVenta))
    }
  })

  const mesesOrdenados = Array.from(mapaMeses.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([value, label]) => ({ value, label }))

  return [{ value: 'Todos', label: 'Todos los meses' }, ...mesesOrdenados]
})

const etiquetaMesSeleccionado = computed<string>(() => {
  if (!tieneMesActivo.value) return ''
  return (
    opcionesMeses.value.find((op) => op.value === mesFiltro.value)?.label ?? mesFiltro.value ?? ''
  )
})

// 3. Ventas filtradas por mes (si hay uno seleccionado)
const ventasPorMes = computed<Venta[]>(() => {
  if (!tieneMesActivo.value) return ventasBase.value

  return ventasBase.value.filter((venta) => obtenerClaveMes(venta.fechaVenta) === mesFiltro.value)
})

// 4. Búsqueda de texto acotada al mes seleccionado (cliente, fecha, estado o libros)
const ventasFiltradas = computed<Venta[]>(() => {
  const consulta = buscarTexto.value.trim().toLowerCase()
  if (!consulta) return ventasPorMes.value

  return ventasPorMes.value.filter((venta) => {
    const cliente = obtenerNombreCliente(venta).toLowerCase()
    const fechaTexto = venta.fechaVenta
      ? new Date(venta.fechaVenta).toLocaleString('es-BO').toLowerCase()
      : ''
    const mesEtiqueta = formatearEtiquetaMes(venta.fechaVenta).toLowerCase()
    const estadoTexto = etiquetaEstadoCompra(venta).toLowerCase()
    const libros = (venta.detalles ?? [])
      .map((d) => (d.libro?.titulo ?? '').toLowerCase())
      .join(' ')

    return (
      cliente.includes(consulta) ||
      fechaTexto.includes(consulta) ||
      mesEtiqueta.includes(consulta) ||
      estadoTexto.includes(consulta) ||
      libros.includes(consulta)
    )
  })
})

// 5. Ordenamiento aplicado sobre las ventas filtradas
const ventasOrdenadas = computed<Venta[]>(() => {
  const lista = [...ventasFiltradas.value]

  switch (ordenSeleccionado.value) {
    case 'fecha_asc':
      return lista.sort(
        (a, b) => obtenerTimestampVenta(a.fechaVenta) - obtenerTimestampVenta(b.fechaVenta),
      )
    case 'fecha_desc':
      return lista.sort(
        (a, b) => obtenerTimestampVenta(b.fechaVenta) - obtenerTimestampVenta(a.fechaVenta),
      )
    case 'cliente_asc':
      return lista.sort((a, b) =>
        obtenerNombreCliente(a).localeCompare(obtenerNombreCliente(b), 'es', {
          sensitivity: 'base',
        }),
      )
    case 'cliente_desc':
      return lista.sort((a, b) =>
        obtenerNombreCliente(b).localeCompare(obtenerNombreCliente(a), 'es', {
          sensitivity: 'base',
        }),
      )
    case 'total_asc':
      return lista.sort((a, b) => Number(a.total ?? 0) - Number(b.total ?? 0))
    case 'total_desc':
      return lista.sort((a, b) => Number(b.total ?? 0) - Number(a.total ?? 0))
    default:
      return lista
  }
})

const ventasPaginadas = computed<Venta[]>(() => {
  return ventasOrdenadas.value.slice(first.value, first.value + rows.value)
})

const placeholderBuscador = computed<string>(() => {
  if (tieneMesActivo.value) {
    return `Buscar cliente o libro en ${etiquetaMesSeleccionado.value}...`
  }
  return 'Buscar por cliente, mes o libro...'
})

const sinCoincidenciasBusqueda = computed<boolean>(() => {
  return buscarTexto.value.trim().length > 0 && ventasOrdenadas.value.length === 0
})

const hayFiltrosActivos = computed<boolean>(() => {
  return (
    tieneMesActivo.value ||
    buscarTexto.value.trim().length > 0 ||
    ordenSeleccionado.value !== 'cliente_asc'
  )
})

function limpiarFiltros() {
  mesFiltro.value = null
  buscarTexto.value = ''
  ordenSeleccionado.value = 'cliente_asc'
  first.value = 0
}

watch([buscarTexto, ordenSeleccionado], () => {
  first.value = 0
})

watch(ventasOrdenadas, (lista) => {
  if (first.value >= lista.length && lista.length > 0) {
    first.value = 0
  }
})

watch(mesFiltro, (nuevoValor) => {
  if (nuevoValor === 'Todos') {
    mesFiltro.value = null
  }
  buscarTexto.value = ''
  first.value = 0
})

async function obtenerLista() {
  try {
    loading.value = true
    errorMessage.value = null
    first.value = 0
    const response = await http.get(ENDPOINT)

    if (Array.isArray(response.data)) {
      ventas.value = response.data
    } else if (response.data && Array.isArray(response.data.data)) {
      ventas.value = response.data.data
    } else {
      ventas.value = []
    }
  } catch (error) {
    console.error('Error al obtener la lista de ventas:', error)
    errorMessage.value = 'No se pudo conectar con el servidor.'
  } finally {
    loading.value = false
  }
}

async function cancelarCompra(venta: Venta) {
  if (!venta.id || authStore.isVendedor || esVentaCancelada(venta)) return
  if (!confirm('¿Está seguro que desea cancelar esta compra?')) return

  cancelandoId.value = venta.id
  try {
    await http.patch(`${ENDPOINT}/${venta.id}/cancelar`)
    await obtenerLista()
  } catch (error) {
    console.error('Error al cancelar la compra:', error)
    ventas.value = ventas.value.map((item) =>
      item.id === venta.id ? { ...item, estado: 'cancelado' } : item,
    )
  } finally {
    cancelandoId.value = null
  }
}

async function eliminar(id: number) {
  if (!authStore.isVendedor) return
  if (!confirm('¿Está seguro que desea eliminar esta venta?')) return

  try {
    errorMessage.value = null
    await http.delete(`${ENDPOINT}/${id}`)
    await obtenerLista()
  } catch (error) {
    console.error('Error al eliminar la venta:', error)
    errorMessage.value = 'No se pudo eliminar la venta en el servidor.'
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
      <div
        class="card-header text-white d-flex justify-content-between align-items-center py-3 px-4 custom-card-header"
      >
        <span class="fw-bold">
          {{ authStore.isVendedor ? 'Ventas Registradas' : 'Mis Compras Registradas' }}
        </span>
        <Button
          label="Actualizar lista"
          icon="pi pi-refresh"
          size="small"
          class="text-white btn-refresh-pillomart"
          @click="obtenerLista"
        />
      </div>

      <!-- Barra de filtro por mes, orden alfabético de cliente y buscador contextual -->
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 py-3 border-bottom search-bar-box"
      >
        <div class="d-flex flex-wrap gap-2 flex-grow-1 align-items-center">
          <Select
            v-model="mesFiltro"
            :options="opcionesMeses"
            optionLabel="label"
            optionValue="value"
            filter
            placeholder="Meses"
            filterPlaceholder="Buscar mes..."
            class="filtro-select"
          />

          <Select
            v-model="ordenSeleccionado"
            :options="opcionesOrden"
            optionLabel="label"
            optionValue="value"
            placeholder="Ordenar por..."
            class="filtro-select filtro-orden"
          />

          <div class="d-flex gap-2 flex-grow-1" style="min-width: 230px; max-width: 400px">
            <InputText v-model="buscarTexto" :placeholder="placeholderBuscador" class="w-100" />
            <Button
              v-if="buscarTexto"
              icon="pi pi-times"
              severity="secondary"
              outlined
              aria-label="Limpiar búsqueda"
              @click="buscarTexto = ''"
            />
          </div>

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
          Mostrando <strong>{{ ventasPaginadas.length }}</strong> de
          <strong>{{ ventasOrdenadas.length }}</strong> venta(s)
        </small>
      </div>

      <div class="card-body px-0 pb-0">
        <div
          v-if="sinCoincidenciasBusqueda"
          class="alert alert-warning mx-4 mt-3 mb-0 py-2 px-3"
          role="alert"
        >
          No se encontraron coincidencias para "{{ buscarTexto }}" con los filtros seleccionados.
        </div>

        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border custom-spinner" role="status">
            <span class="visually-hidden">Cargando...</span>
          </div>
        </div>

        <div v-else-if="errorMessage" class="alert alert-danger m-3" role="alert">
          {{ errorMessage }}
        </div>

        <div v-else class="w-100 table-scroll-mobile">
          <table class="table table-hover align-middle mb-0 custom-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Total (Bs)</th>
                <th>{{ authStore.isVendedor ? 'Estado de compra' : 'Estado' }}</th>
                <th>Detalle de Libros</th>
                <th class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <template v-if="ventasPaginadas.length > 0">
                <tr v-for="(venta, index) in ventasPaginadas" :key="venta.id || first + index">
                  <td class="fw-bold" style="color: #4b3049">
                    {{ obtenerNombreCliente(venta) }}
                  </td>
                  <td>
                    {{
                      venta.fechaVenta ? new Date(venta.fechaVenta).toLocaleString('es-BO') : 'S/F'
                    }}
                  </td>
                  <td
                    class="fw-bold"
                    :class="
                      esVentaCancelada(venta)
                        ? 'text-muted text-decoration-line-through'
                        : 'text-success'
                    "
                  >
                    Bs. {{ Number(venta.total ?? 0).toFixed(2) }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      :class="esVentaCancelada(venta) ? 'bg-danger' : 'bg-success'"
                      style="color: #ffffff !important"
                    >
                      {{ etiquetaEstadoCompra(venta) }}
                    </span>
                  </td>
                  <td>
                    <ul class="list-unstyled mb-0 small text-muted">
                      <li
                        v-for="(det, detIdx) in venta.detalles"
                        :key="det.id ?? `${venta.id}-${det.libroId}-${detIdx}`"
                      >
                        <strong>{{ det.libro?.titulo || 'Libro no disponible' }}</strong> (x{{
                          det.cantidad
                        }}) - Bs. {{ Number(det.subtotal ?? 0).toFixed(2) }}
                      </li>
                    </ul>
                  </td>
                  <td class="text-center text-nowrap">
                    <template v-if="authStore.isVendedor">
                      <Button
                        icon="pi pi-trash"
                        aria-label="Eliminar"
                        text
                        severity="danger"
                        @click="venta.id && eliminar(venta.id)"
                      />
                    </template>
                    <template v-else>
                      <Button
                        v-if="!esVentaCancelada(venta)"
                        label="Cancelar compra"
                        icon="pi pi-times-circle"
                        size="small"
                        severity="danger"
                        outlined
                        :loading="cancelandoId === venta.id"
                        @click="cancelarCompra(venta)"
                      />
                      <span v-else class="text-danger small fw-semibold">Cancelado</span>
                    </template>
                  </td>
                </tr>
              </template>
              <tr v-else>
                <td colspan="6" class="text-center text-muted py-4">
                  {{
                    hayFiltrosActivos
                      ? 'No se encontraron ventas con los filtros aplicados.'
                      : authStore.isVendedor
                        ? 'No hay ventas registradas.'
                        : 'Aún no tienes compras registradas.'
                  }}
                </td>
              </tr>
            </tbody>
          </table>

          <Paginator
            v-if="ventasOrdenadas.length > 0"
            v-model:first="first"
            v-model:rows="rows"
            :totalRecords="ventasOrdenadas.length"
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

.filtro-select {
  min-width: 195px;
}

.filtro-orden {
  min-width: 225px;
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

:deep(.p-select-filter) {
  background-color: #ffffff !important;
  color: #2b2126 !important;
  border: 1px solid #d5c6ce !important;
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

.table-scroll-mobile {
  width: 100%;
  overflow-x: visible;
}

@media (max-width: 991.98px) {
  .table-scroll-mobile {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .table-scroll-mobile .custom-table {
    min-width: 680px;
  }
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
</style>
