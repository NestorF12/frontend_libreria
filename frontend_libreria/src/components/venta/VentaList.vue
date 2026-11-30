<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import type { Venta } from '@/models/venta'
import { useAuthStore } from '@/stores/index'

interface OpcionOrden {
  label: string
  value: 'fecha_desc' | 'fecha_asc' | 'cliente_asc' | 'cliente_desc' | 'total_asc' | 'total_desc'
}

const ENDPOINT = 'ventas'
const authStore = useAuthStore()
const ventas = ref<Venta[]>([])
const loading = ref<boolean>(true)
const errorMessage = ref<string | null>(null)

const clienteFiltro = ref<string>('Todos')
const fechaFiltro = ref<string>('Todas')
const buscarTexto = ref<string>('')
const ordenSeleccionado = ref<OpcionOrden['value']>('fecha_desc')

const opcionesOrden: OpcionOrden[] = [
  { label: 'Fecha (Más reciente primero)', value: 'fecha_desc' },
  { label: 'Fecha (Más antigua primero)', value: 'fecha_asc' },
  { label: 'Cliente (A - Z)', value: 'cliente_asc' },
  { label: 'Cliente (Z - A)', value: 'cliente_desc' },
  { label: 'Total (Menor a mayor)', value: 'total_asc' },
  { label: 'Total (Mayor a menor)', value: 'total_desc' },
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

// 2. Opciones de Cliente: si hay una fecha elegida, muestra solo clientes de esa fecha
const opcionesClientes = computed<string[]>(() => {
  const fuente =
    fechaFiltro.value !== 'Todas'
      ? ventasBase.value.filter((v) => formatearFechaClave(v.fechaVenta) === fechaFiltro.value)
      : ventasBase.value

  const nombres = new Set<string>(['Todos'])
  fuente.forEach((v) => nombres.add(obtenerNombreCliente(v)))
  return Array.from(nombres)
})

// 3. Opciones de Fecha: si hay un cliente elegido, muestra solo fechas de ese cliente
const opcionesFechas = computed<string[]>(() => {
  const fuente =
    clienteFiltro.value !== 'Todos'
      ? ventasBase.value.filter((v) => obtenerNombreCliente(v) === clienteFiltro.value)
      : ventasBase.value

  const fechas = new Set<string>(['Todas'])
  fuente.forEach((v) => fechas.add(formatearFechaClave(v.fechaVenta)))
  return Array.from(fechas)
})

// 4. Ventas filtradas por los Selects cruzados (Cliente + Fecha)
const ventasPorSelects = computed<Venta[]>(() => {
  return ventasBase.value.filter((venta) => {
    const coincideCliente =
      clienteFiltro.value === 'Todos' || obtenerNombreCliente(venta) === clienteFiltro.value
    const coincideFecha =
      fechaFiltro.value === 'Todas' || formatearFechaClave(venta.fechaVenta) === fechaFiltro.value
    return coincideCliente && coincideFecha
  })
})

// 5. Búsqueda de texto acotada al resultado de los Selects (libros, cliente o fecha)
const ventasFiltradas = computed<Venta[]>(() => {
  const consulta = buscarTexto.value.trim().toLowerCase()
  if (!consulta) return ventasPorSelects.value

  return ventasPorSelects.value.filter((venta) => {
    const cliente = obtenerNombreCliente(venta).toLowerCase()
    const fecha = formatearFechaClave(venta.fechaVenta).toLowerCase()
    const libros = (venta.detalles ?? [])
      .map((d) => (d.libro?.titulo ?? '').toLowerCase())
      .join(' ')

    if (clienteFiltro.value !== 'Todos' && fechaFiltro.value === 'Todas') {
      return fecha.includes(consulta) || libros.includes(consulta)
    }

    if (fechaFiltro.value !== 'Todas' && clienteFiltro.value === 'Todos') {
      return cliente.includes(consulta) || libros.includes(consulta)
    }

    return cliente.includes(consulta) || fecha.includes(consulta) || libros.includes(consulta)
  })
})

// 6. Ordenamiento aplicado sobre las ventas filtradas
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

const placeholderBuscador = computed<string>(() => {
  if (clienteFiltro.value !== 'Todos' && fechaFiltro.value === 'Todas') {
    return `Buscar fecha o libro comprado por ${clienteFiltro.value}...`
  }
  if (fechaFiltro.value !== 'Todas' && clienteFiltro.value === 'Todos') {
    return `Buscar cliente o libro comprado el ${fechaFiltro.value}...`
  }
  if (clienteFiltro.value !== 'Todos' && fechaFiltro.value !== 'Todas') {
    return `Buscar libro de ${clienteFiltro.value} (${fechaFiltro.value})...`
  }
  return 'Buscar por cliente, fecha o libro...'
})

const sinCoincidenciasBusqueda = computed<boolean>(() => {
  return buscarTexto.value.trim().length > 0 && ventasOrdenadas.value.length === 0
})

const hayFiltrosActivos = computed<boolean>(() => {
  return (
    clienteFiltro.value !== 'Todos' ||
    fechaFiltro.value !== 'Todas' ||
    buscarTexto.value.trim().length > 0 ||
    ordenSeleccionado.value !== 'fecha_desc'
  )
})

function limpiarFiltros() {
  clienteFiltro.value = 'Todos'
  fechaFiltro.value = 'Todas'
  buscarTexto.value = ''
  ordenSeleccionado.value = 'fecha_desc'
}

watch(clienteFiltro, () => {
  buscarTexto.value = ''
  if (fechaFiltro.value !== 'Todas' && !opcionesFechas.value.includes(fechaFiltro.value)) {
    fechaFiltro.value = 'Todas'
  }
})

watch(fechaFiltro, () => {
  buscarTexto.value = ''
  if (clienteFiltro.value !== 'Todos' && !opcionesClientes.value.includes(clienteFiltro.value)) {
    clienteFiltro.value = 'Todos'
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
    console.error('Error al obtener la lista de ventas:', error)
    errorMessage.value = 'No se pudo conectar con el servidor.'
  } finally {
    loading.value = false
  }
}

async function eliminar(id: number) {
  if (!authStore.isVendedor) return
  if (confirm('¿Está seguro que desea anular/eliminar esta venta?')) {
    try {
      await http.delete(`${ENDPOINT}/${id}`)
      await obtenerLista()
    } catch (error) {
      console.error('Error al eliminar la venta:', error)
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

      <!-- Barra de filtros cruzados, ordenamiento y buscador contextual -->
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
          Mostrando <strong>{{ ventasOrdenadas.length }}</strong> de
          <strong>{{ ventasPorSelects.length }}</strong> venta(s)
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

        <div v-else class="w-100">
          <table class="table table-hover align-middle mb-0 custom-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Total (Bs)</th>
                <th>Estado</th>
                <th>Detalle de Libros</th>
                <th v-if="authStore.isVendedor" class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <template v-if="ventasOrdenadas.length > 0">
                <tr v-for="(venta, index) in ventasOrdenadas" :key="venta.id || index">
                  <td class="fw-bold" style="color: #4b3049">
                    {{ obtenerNombreCliente(venta) }}
                  </td>
                  <td>
                    {{
                      venta.fechaVenta ? new Date(venta.fechaVenta).toLocaleString('es-BO') : 'S/F'
                    }}
                  </td>
                  <td class="fw-bold text-success">
                    Bs. {{ Number(venta.total ?? 0).toFixed(2) }}
                  </td>
                  <td>
                    <span class="badge bg-success" style="color: #ffffff !important">
                      {{ venta.estado || 'completado' }}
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
                  <td v-if="authStore.isVendedor" class="text-center text-nowrap">
                    <Button
                      icon="pi pi-trash"
                      aria-label="Eliminar"
                      text
                      severity="danger"
                      @click="venta.id && eliminar(venta.id)"
                    />
                  </td>
                </tr>
              </template>
              <tr v-else>
                <td :colspan="authStore.isVendedor ? 6 : 5" class="text-center text-muted py-4">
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
  min-width: 185px;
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
