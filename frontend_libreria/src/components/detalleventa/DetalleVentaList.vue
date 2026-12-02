<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Paginator from 'primevue/paginator'
import Select from 'primevue/select'
import type { Venta } from '@/models/venta'
import { useAuthStore } from '@/stores/index'

interface DetalleFila {
  key: string
  cliente: string
  mesClave: string
  mesEtiqueta: string
  fechaCompleta: string
  timestamp: number
  libro: string
  precioUnitario: number
  cantidad: number
  subtotal: number
  cancelado: boolean
  estadoCompra: 'Hecho' | 'Cancelado'
}

interface OpcionOrden {
  label: string
  value:
    | 'cliente_asc'
    | 'cliente_desc'
    | 'fecha_desc'
    | 'fecha_asc'
    | 'libro_asc'
    | 'libro_desc'
    | 'subtotal_asc'
    | 'subtotal_desc'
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

const mesFiltro = ref<string | null>(null)
const libroFiltro = ref<string | null>(null)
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
  { label: 'Libro (A - Z)', value: 'libro_asc' },
  { label: 'Libro (Z - A)', value: 'libro_desc' },
  { label: 'Subtotal (Menor a mayor)', value: 'subtotal_asc' },
  { label: 'Subtotal (Mayor a menor)', value: 'subtotal_desc' },
]

function esVentaCancelada(venta: Venta): boolean {
  const estado = (venta.estado ?? '').trim().toLowerCase()
  return estado === 'cancelado' || estado === 'cancelada' || estado === 'anulado'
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

function formatearFechaVenta(fechaRaw?: string | Date): string {
  if (!fechaRaw) return 'S/F'
  const fecha = new Date(fechaRaw)
  if (Number.isNaN(fecha.getTime())) return 'S/F'
  return fecha.toLocaleString('es-BO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function obtenerTimestampVenta(fechaRaw?: string | Date): number {
  if (!fechaRaw) return 0
  const time = new Date(fechaRaw).getTime()
  return Number.isNaN(time) ? 0 : time
}

// 1. Ventas visibles según el rol del usuario
const ventasVisibles = computed<Venta[]>(() => {
  if (authStore.isVendedor) return ventas.value
  const userId = authStore.user?.id
  if (!userId) return []
  return ventas.value.filter((venta) => venta.usuarioId === userId || venta.usuario?.id === userId)
})

// 2. Filas planas de detalles (1 fila por ítem comprado)
const itemsBase = computed<DetalleFila[]>(() => {
  const filas: DetalleFila[] = []
  for (const venta of ventasVisibles.value) {
    const cliente = obtenerNombreCliente(venta)
    const mesClave = obtenerClaveMes(venta.fechaVenta)
    const mesEtiqueta = formatearEtiquetaMes(venta.fechaVenta)
    const fechaCompleta = formatearFechaVenta(venta.fechaVenta)
    const timestamp = obtenerTimestampVenta(venta.fechaVenta)
    const cancelado = esVentaCancelada(venta)
    const estadoCompra: 'Hecho' | 'Cancelado' = cancelado ? 'Cancelado' : 'Hecho'

    ;(venta.detalles ?? []).forEach((detalle, idx) => {
      filas.push({
        key: String(detalle.id ?? `${venta.id}-${detalle.libroId}-${idx}`),
        cliente,
        mesClave,
        mesEtiqueta,
        fechaCompleta,
        timestamp,
        libro: (detalle.libro?.titulo ?? '').trim() || 'Libro no disponible',
        precioUnitario: Number(detalle.precioUnitario ?? 0),
        cantidad: Number(detalle.cantidad ?? 0),
        subtotal: Number(detalle.subtotal ?? 0),
        cancelado,
        estadoCompra,
      })
    })
  }
  return filas
})

const tieneMesActivo = computed<boolean>(() => {
  return Boolean(mesFiltro.value && mesFiltro.value !== 'Todos')
})

const tieneLibroActivo = computed<boolean>(() => {
  return Boolean(libroFiltro.value && libroFiltro.value !== 'Todos')
})

// 3. Opciones cruzadas para Mes (según Libro activo), ordenadas del más reciente al más antiguo
const opcionesMeses = computed<OpcionMes[]>(() => {
  const fuente = tieneLibroActivo.value
    ? itemsBase.value.filter((item) => item.libro === libroFiltro.value)
    : itemsBase.value

  const mapaMeses = new Map<string, string>()
  fuente.forEach((item) => {
    if (!mapaMeses.has(item.mesClave)) {
      mapaMeses.set(item.mesClave, item.mesEtiqueta)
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

// 4. Opciones cruzadas para Libro (según Mes activo)
const opcionesLibros = computed<string[]>(() => {
  const fuente = tieneMesActivo.value
    ? itemsBase.value.filter((item) => item.mesClave === mesFiltro.value)
    : itemsBase.value

  return ['Todos', ...Array.from(new Set(fuente.map((i) => i.libro)))]
})

// 5. Filas filtradas por los Selects cruzados (Meses y Libros)
const itemsPorSelects = computed<DetalleFila[]>(() => {
  return itemsBase.value.filter((item) => {
    const okMes = !tieneMesActivo.value || item.mesClave === mesFiltro.value
    const okLibro = !tieneLibroActivo.value || item.libro === libroFiltro.value
    return okMes && okLibro
  })
})

// 6. Búsqueda de texto acotada al subconjunto filtrado
const itemsFiltrados = computed<DetalleFila[]>(() => {
  const consulta = buscarTexto.value.trim().toLowerCase()
  if (!consulta) return itemsPorSelects.value

  return itemsPorSelects.value.filter((item) => {
    return (
      item.cliente.toLowerCase().includes(consulta) ||
      item.mesEtiqueta.toLowerCase().includes(consulta) ||
      item.fechaCompleta.toLowerCase().includes(consulta) ||
      item.libro.toLowerCase().includes(consulta) ||
      item.estadoCompra.toLowerCase().includes(consulta)
    )
  })
})

// 7. Ordenamiento aplicado sobre los ítems filtrados
const itemsOrdenados = computed<DetalleFila[]>(() => {
  const lista = [...itemsFiltrados.value]

  switch (ordenSeleccionado.value) {
    case 'fecha_asc':
      return lista.sort((a, b) => a.timestamp - b.timestamp)
    case 'fecha_desc':
      return lista.sort((a, b) => b.timestamp - a.timestamp)
    case 'cliente_asc':
      return lista.sort((a, b) => a.cliente.localeCompare(b.cliente, 'es', { sensitivity: 'base' }))
    case 'cliente_desc':
      return lista.sort((a, b) => b.cliente.localeCompare(a.cliente, 'es', { sensitivity: 'base' }))
    case 'libro_asc':
      return lista.sort((a, b) => a.libro.localeCompare(b.libro, 'es', { sensitivity: 'base' }))
    case 'libro_desc':
      return lista.sort((a, b) => b.libro.localeCompare(a.libro, 'es', { sensitivity: 'base' }))
    case 'subtotal_asc':
      return lista.sort((a, b) => a.subtotal - b.subtotal)
    case 'subtotal_desc':
      return lista.sort((a, b) => b.subtotal - a.subtotal)
    default:
      return lista
  }
})

const itemsPaginados = computed<DetalleFila[]>(() => {
  return itemsOrdenados.value.slice(first.value, first.value + rows.value)
})

// 8. Ganancias: suma ítems en estado Hecho y resta ítems en estado Cancelado
const montoHecho = computed<number>(() => {
  return itemsOrdenados.value
    .filter((item) => !item.cancelado)
    .reduce((acc, item) => acc + Number(item.subtotal || 0), 0)
})

const montoCancelado = computed<number>(() => {
  return itemsOrdenados.value
    .filter((item) => item.cancelado)
    .reduce((acc, item) => acc + Number(item.subtotal || 0), 0)
})

const gananciasMostradas = computed<number>(() => {
  return montoHecho.value
})

const tituloGanancias = computed<string>(() => {
  if (tieneMesActivo.value) {
    return `Ganancias del mes (${etiquetaMesSeleccionado.value})`
  }
  return 'Ganancias Totales'
})

const sinCoincidenciasBusqueda = computed<boolean>(() => {
  return buscarTexto.value.trim().length > 0 && itemsOrdenados.value.length === 0
})

const hayFiltrosActivos = computed<boolean>(() => {
  return (
    tieneMesActivo.value ||
    tieneLibroActivo.value ||
    buscarTexto.value.trim().length > 0 ||
    ordenSeleccionado.value !== 'cliente_asc'
  )
})

function limpiarFiltros() {
  mesFiltro.value = null
  libroFiltro.value = null
  buscarTexto.value = ''
  ordenSeleccionado.value = 'cliente_asc'
  first.value = 0
}

watch([buscarTexto, ordenSeleccionado], () => {
  first.value = 0
})

watch(itemsOrdenados, (lista) => {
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
  if (
    libroFiltro.value &&
    libroFiltro.value !== 'Todos' &&
    !opcionesLibros.value.includes(libroFiltro.value)
  ) {
    libroFiltro.value = null
  }
})

watch(libroFiltro, (nuevoValor) => {
  if (nuevoValor === 'Todos') {
    libroFiltro.value = null
  }
  buscarTexto.value = ''
  first.value = 0
  if (
    mesFiltro.value &&
    mesFiltro.value !== 'Todos' &&
    !opcionesMeses.value.some((op) => op.value === mesFiltro.value)
  ) {
    mesFiltro.value = null
  }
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
    console.error('Error al obtener la lista de detalles de ventas:', error)
    errorMessage.value = 'No se pudo conectar con el servidor.'
  } finally {
    loading.value = false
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
          {{
            authStore.isVendedor ? 'Detalle Analítico de Ítems Vendidos' : 'Detalle de Tus Compras'
          }}
        </span>
        <Button
          label="Actualizar lista"
          icon="pi pi-refresh"
          size="small"
          class="text-white btn-refresh-pillomart"
          @click="obtenerLista"
        />
      </div>

      <!-- Barra de filtros cruzados por mes y libro, ordenamiento y buscador -->
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 py-3 border-bottom search-bar-box"
      >
        <div class="d-flex flex-wrap gap-2 flex-grow-1 align-items-center">
          <Select
            v-model="ordenSeleccionado"
            :options="opcionesOrden"
            optionLabel="label"
            optionValue="value"
            placeholder="Ordenar por..."
            class="filtro-select filtro-orden"
          />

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
            v-model="libroFiltro"
            :options="opcionesLibros"
            filter
            placeholder="Libros"
            filterPlaceholder="Buscar libro..."
            class="filtro-select filtro-libro"
          />

          <div class="d-flex gap-2 flex-grow-1" style="min-width: 230px; max-width: 380px">
            <InputText
              v-model="buscarTexto"
              placeholder="Buscar por cliente, mes o libro..."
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
          Mostrando <strong>{{ itemsPaginados.length }}</strong> de
          <strong>{{ itemsOrdenados.length }}</strong> ítem(s)
        </small>
      </div>

      <!-- Resumen de ganancias debajo de los selects y buscador -->
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 py-2 border-bottom resumen-ganancias-box"
      >
        <div class="d-flex align-items-center gap-2">
          <i class="pi pi-wallet" style="color: #4b3049"></i>
          <span class="fw-semibold" style="color: #4b3049">{{ tituloGanancias }}:</span>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-3">
          <small v-if="montoCancelado > 0" class="text-muted">
            Cancelado: <strong class="text-danger">Bs. {{ montoCancelado.toFixed(2) }}</strong>
          </small>
          <span class="fw-bold fs-6 text-success"> Bs. {{ gananciasMostradas.toFixed(2) }} </span>
        </div>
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
                <th>Comprador (Cliente)</th>
                <th>Fecha de Compra</th>
                <th>Libro Adquirido</th>
                <th>Precio Unitario</th>
                <th>Cantidad</th>
                <th>Estado de compra</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <template v-if="itemsPaginados.length > 0">
                <tr v-for="item in itemsPaginados" :key="item.key">
                  <td>{{ item.cliente }}</td>
                  <td class="text-nowrap">{{ item.fechaCompleta }}</td>
                  <td class="fw-bold" style="color: #4b3049">
                    {{ item.libro }}
                  </td>
                  <td>Bs. {{ item.precioUnitario.toFixed(2) }}</td>
                  <td>
                    <span class="badge bg-secondary text-white">
                      {{ item.cantidad }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      :class="item.cancelado ? 'bg-danger' : 'bg-success'"
                      style="color: #ffffff !important"
                    >
                      {{ item.estadoCompra }}
                    </span>
                  </td>
                  <td
                    class="fw-bold"
                    :class="
                      item.cancelado ? 'text-danger text-decoration-line-through' : 'text-success'
                    "
                  >
                    {{ item.cancelado ? '-' : '+' }}Bs. {{ item.subtotal.toFixed(2) }}
                  </td>
                </tr>
              </template>
              <tr v-else>
                <td colspan="7" class="text-center text-muted py-4">
                  {{
                    hayFiltrosActivos
                      ? 'No se encontraron detalles de ventas con los filtros aplicados.'
                      : authStore.isVendedor
                        ? 'No hay detalles de ventas registrados.'
                        : 'Aún no tienes detalles de compras registrados.'
                  }}
                </td>
              </tr>
            </tbody>
          </table>

          <Paginator
            v-if="itemsOrdenados.length > 0"
            v-model:first="first"
            v-model:rows="rows"
            :totalRecords="itemsOrdenados.length"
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

.resumen-ganancias-box {
  background-color: #f4edf3;
}

.filtro-select {
  min-width: 185px;
}

.filtro-libro {
  min-width: 205px;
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
