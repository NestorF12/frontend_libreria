<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import type { Venta } from '@/models/venta'
import { useAuthStore } from '@/stores/index'

interface DetalleFila {
  key: string
  cliente: string
  fechaClave: string
  fechaCompleta: string
  timestamp: number
  libro: string
  precioUnitario: number
  cantidad: number
  subtotal: number
}

interface OpcionOrden {
  label: string
  value:
    | 'fecha_desc'
    | 'fecha_asc'
    | 'cliente_asc'
    | 'cliente_desc'
    | 'libro_asc'
    | 'libro_desc'
    | 'subtotal_asc'
    | 'subtotal_desc'
}

const ENDPOINT = 'ventas'
const authStore = useAuthStore()
const ventas = ref<Venta[]>([])
const loading = ref<boolean>(true)
const errorMessage = ref<string | null>(null)

const clienteFiltro = ref<string>('Todos')
const fechaFiltro = ref<string>('Todas')
const libroFiltro = ref<string>('Todos')
const buscarTexto = ref<string>('')
const ordenSeleccionado = ref<OpcionOrden['value']>('fecha_desc')

const opcionesOrden: OpcionOrden[] = [
  { label: 'Fecha (Más reciente primero)', value: 'fecha_desc' },
  { label: 'Fecha (Más antigua primero)', value: 'fecha_asc' },
  { label: 'Cliente (A - Z)', value: 'cliente_asc' },
  { label: 'Cliente (Z - A)', value: 'cliente_desc' },
  { label: 'Libro (A - Z)', value: 'libro_asc' },
  { label: 'Libro (Z - A)', value: 'libro_desc' },
  { label: 'Subtotal (Menor a mayor)', value: 'subtotal_asc' },
  { label: 'Subtotal (Mayor a menor)', value: 'subtotal_desc' },
]

function obtenerNombreCliente(venta: Venta): string {
  return (venta.usuario?.nombre ?? '').trim() || 'Cliente no disponible'
}

function formatearFechaClave(fechaRaw?: string | Date): string {
  if (!fechaRaw) return 'Sin fecha'
  const fecha = new Date(fechaRaw)
  if (Number.isNaN(fecha.getTime())) return 'Sin fecha'
  return fecha.toLocaleDateString('es-BO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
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
    const fechaClave = formatearFechaClave(venta.fechaVenta)
    const fechaCompleta = formatearFechaVenta(venta.fechaVenta)
    const timestamp = obtenerTimestampVenta(venta.fechaVenta)

    ;(venta.detalles ?? []).forEach((detalle, idx) => {
      filas.push({
        key: String(detalle.id ?? `${venta.id}-${detalle.libroId}-${idx}`),
        cliente,
        fechaClave,
        fechaCompleta,
        timestamp,
        libro: (detalle.libro?.titulo ?? '').trim() || 'Libro no disponible',
        precioUnitario: Number(detalle.precioUnitario ?? 0),
        cantidad: Number(detalle.cantidad ?? 0),
        subtotal: Number(detalle.subtotal ?? 0),
      })
    })
  }
  return filas
})

// 3. Opciones cruzadas para Cliente (según Fecha y Libro activos)
const opcionesClientes = computed<string[]>(() => {
  const fuente = itemsBase.value.filter((item) => {
    const okFecha = fechaFiltro.value === 'Todas' || item.fechaClave === fechaFiltro.value
    const okLibro = libroFiltro.value === 'Todos' || item.libro === libroFiltro.value
    return okFecha && okLibro
  })
  return ['Todos', ...Array.from(new Set(fuente.map((i) => i.cliente)))]
})

// 4. Opciones cruzadas para Fecha exacta (según Cliente y Libro activos)
const opcionesFechas = computed<string[]>(() => {
  const fuente = itemsBase.value.filter((item) => {
    const okCliente = clienteFiltro.value === 'Todos' || item.cliente === clienteFiltro.value
    const okLibro = libroFiltro.value === 'Todos' || item.libro === libroFiltro.value
    return okCliente && okLibro
  })
  return ['Todas', ...Array.from(new Set(fuente.map((i) => i.fechaClave)))]
})

// 5. Opciones cruzadas para Libro (según Cliente y Fecha activos)
const opcionesLibros = computed<string[]>(() => {
  const fuente = itemsBase.value.filter((item) => {
    const okCliente = clienteFiltro.value === 'Todos' || item.cliente === clienteFiltro.value
    const okFecha = fechaFiltro.value === 'Todas' || item.fechaClave === fechaFiltro.value
    return okCliente && okFecha
  })
  return ['Todos', ...Array.from(new Set(fuente.map((i) => i.libro)))]
})

// 6. Filas filtradas por los Selects cruzados
const itemsPorSelects = computed<DetalleFila[]>(() => {
  return itemsBase.value.filter((item) => {
    const okCliente = clienteFiltro.value === 'Todos' || item.cliente === clienteFiltro.value
    const okFecha = fechaFiltro.value === 'Todas' || item.fechaClave === fechaFiltro.value
    const okLibro = libroFiltro.value === 'Todos' || item.libro === libroFiltro.value
    return okCliente && okFecha && okLibro
  })
})

// 7. Búsqueda de texto acotada al subconjunto filtrado
const itemsFiltrados = computed<DetalleFila[]>(() => {
  const consulta = buscarTexto.value.trim().toLowerCase()
  if (!consulta) return itemsPorSelects.value

  return itemsPorSelects.value.filter((item) => {
    return (
      item.cliente.toLowerCase().includes(consulta) ||
      item.fechaClave.toLowerCase().includes(consulta) ||
      item.fechaCompleta.toLowerCase().includes(consulta) ||
      item.libro.toLowerCase().includes(consulta)
    )
  })
})

// 8. Ordenamiento aplicado sobre los ítems filtrados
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

// 9. Ganancias: totales sin fecha filtrada, o del día seleccionado al elegir una fecha
const gananciasMostradas = computed<number>(() => {
  return itemsOrdenados.value.reduce((acc, item) => acc + Number(item.subtotal || 0), 0)
})

const tituloGanancias = computed<string>(() => {
  if (fechaFiltro.value !== 'Todas') {
    return `Ganancias del día (${fechaFiltro.value})`
  }
  return 'Ganancias Totales'
})

const sinCoincidenciasBusqueda = computed<boolean>(() => {
  return buscarTexto.value.trim().length > 0 && itemsOrdenados.value.length === 0
})

const hayFiltrosActivos = computed<boolean>(() => {
  return (
    clienteFiltro.value !== 'Todos' ||
    fechaFiltro.value !== 'Todas' ||
    libroFiltro.value !== 'Todos' ||
    buscarTexto.value.trim().length > 0 ||
    ordenSeleccionado.value !== 'fecha_desc'
  )
})

function limpiarFiltros() {
  clienteFiltro.value = 'Todos'
  fechaFiltro.value = 'Todas'
  libroFiltro.value = 'Todos'
  buscarTexto.value = ''
  ordenSeleccionado.value = 'fecha_desc'
}

watch(clienteFiltro, () => {
  buscarTexto.value = ''
  if (fechaFiltro.value !== 'Todas' && !opcionesFechas.value.includes(fechaFiltro.value)) {
    fechaFiltro.value = 'Todas'
  }
  if (libroFiltro.value !== 'Todos' && !opcionesLibros.value.includes(libroFiltro.value)) {
    libroFiltro.value = 'Todos'
  }
})

watch(fechaFiltro, () => {
  buscarTexto.value = ''
  if (clienteFiltro.value !== 'Todos' && !opcionesClientes.value.includes(clienteFiltro.value)) {
    clienteFiltro.value = 'Todos'
  }
  if (libroFiltro.value !== 'Todos' && !opcionesLibros.value.includes(libroFiltro.value)) {
    libroFiltro.value = 'Todos'
  }
})

watch(libroFiltro, () => {
  buscarTexto.value = ''
  if (clienteFiltro.value !== 'Todos' && !opcionesClientes.value.includes(clienteFiltro.value)) {
    clienteFiltro.value = 'Todos'
  }
  if (fechaFiltro.value !== 'Todas' && !opcionesFechas.value.includes(fechaFiltro.value)) {
    fechaFiltro.value = 'Todas'
  }
})

async function obtenerLista() {
  try {
    loading.value = true
    errorMessage.value = null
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

      <!-- Barra de filtros cruzados, ordenamiento y buscador -->
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 py-3 border-bottom search-bar-box"
      >
        <div class="d-flex flex-wrap gap-2 flex-grow-1 align-items-center">
          <Select
            v-if="authStore.isVendedor"
            v-model="clienteFiltro"
            :options="opcionesClientes"
            filter
            placeholder="Filtrar por cliente"
            filterPlaceholder="Buscar cliente..."
            class="filtro-select"
          />

          <Select
            v-model="fechaFiltro"
            :options="opcionesFechas"
            filter
            placeholder="Filtrar por fecha"
            filterPlaceholder="Buscar fecha..."
            class="filtro-select"
          />

          <Select
            v-model="libroFiltro"
            :options="opcionesLibros"
            filter
            placeholder="Filtrar por libro"
            filterPlaceholder="Buscar libro..."
            class="filtro-select filtro-libro"
          />

          <Select
            v-model="ordenSeleccionado"
            :options="opcionesOrden"
            optionLabel="label"
            optionValue="value"
            placeholder="Ordenar por..."
            class="filtro-select filtro-orden"
          />

          <div class="d-flex gap-2 flex-grow-1" style="min-width: 230px; max-width: 380px">
            <InputText
              v-model="buscarTexto"
              placeholder="Buscar por cliente, fecha o libro..."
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
          Mostrando <strong>{{ itemsOrdenados.length }}</strong> de
          <strong>{{ itemsPorSelects.length }}</strong> ítem(s)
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
        <span class="fw-bold fs-6 text-success"> Bs. {{ gananciasMostradas.toFixed(2) }} </span>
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

        <div v-else class="w-100">
          <table class="table table-hover align-middle mb-0 custom-table">
            <thead>
              <tr>
                <th>Comprador (Cliente)</th>
                <th>Fecha de Compra</th>
                <th>Libro Adquirido</th>
                <th>Precio Unitario</th>
                <th>Cantidad</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <template v-if="itemsOrdenados.length > 0">
                <tr v-for="item in itemsOrdenados" :key="item.key">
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
                  <td class="fw-bold text-success">Bs. {{ item.subtotal.toFixed(2) }}</td>
                </tr>
              </template>
              <tr v-else>
                <td colspan="6" class="text-center text-muted py-4">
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
  min-width: 175px;
}

.filtro-libro {
  min-width: 205px;
}

.filtro-orden {
  min-width: 225px;
}

:deep(.p-select) {
  background-color: #ffffff;
  color: #2b2126;
  border: 1px solid #d5c6ce;
  border-radius: 8px;
}

:deep(.p-select:not(.p-disabled):hover) {
  border-color: #b08ead;
}

:deep(.p-select.p-focus),
:deep(.p-select.p-open) {
  border-color: #4b3049;
  box-shadow: 0 0 0 0.16rem rgba(75, 48, 73, 0.18);
}

:deep(.p-select-overlay) {
  background-color: #ffffff;
  color: #2b2126;
  border: 1px solid #dfd0d8;
  border-radius: 10px;
  box-shadow: 0 10px 25px rgba(45, 20, 32, 0.14);
}

:deep(.p-select-option) {
  color: #2b2126;
  border-radius: 6px;
  margin: 2px 6px;
}

:deep(.p-select-option:not(.p-disabled):hover) {
  background-color: #f4edf3;
  color: #4b3049;
}

:deep(.p-select-option.p-select-option-selected) {
  background-color: #4b3049;
  color: #ffffff;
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
</style>
