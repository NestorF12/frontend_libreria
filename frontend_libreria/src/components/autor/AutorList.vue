<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Paginator from 'primevue/paginator'
import Select from 'primevue/select'
import type { Autor } from '@/models/autor'
import { useAuthStore } from '@/stores/index'

type OrdenAlfabetico = 'nombre_asc' | 'nombre_desc' | 'apellido_asc' | 'apellido_desc'

interface OpcionOrden {
  label: string
  value: OrdenAlfabetico
}

const ENDPOINT = 'autores'
const autores = ref<Autor[]>([])
const emit = defineEmits(['edit'])
const loading = ref<boolean>(true)
const errorMessage = ref<string | null>(null)
const authStore = useAuthStore()

// null muestra el placeholder "Nacionalidad"; 'Todas' en el select restablece el filtro
const nacionalidadSeleccionada = ref<string | null>(null)
const buscarAutor = ref<string>('')
const ordenSeleccionado = ref<OrdenAlfabetico>('nombre_asc')

const opcionesOrden: OpcionOrden[] = [
  { label: 'Nombre (A - Z)', value: 'nombre_asc' },
  { label: 'Nombre (Z - A)', value: 'nombre_desc' },
  { label: 'Apellido (A - Z)', value: 'apellido_asc' },
  { label: 'Apellido (Z - A)', value: 'apellido_desc' },
]

// Paginación compacta para evitar extensión vertical
const first = ref<number>(0)
const rows = ref<number>(8)

function limpiarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
}

function capitalizar(texto: string): string {
  if (!texto) return ''
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

// Clave base sin género: agrupa cualquier par/variante de género (existente o nueva)
function claveGeneroLibre(raw?: string | null): string {
  const limpio = limpiarTexto(raw ?? '')
  if (!limpio) return ''
  if (limpio === 'todas') return 'todas'

  let base = limpio.replace(/(os|as)$/, '').replace(/(eses|ases|oses)$/, 'es')
  if (base.length > 2) {
    base = base.replace(/[oa]$/, '')
  }
  return base
}

// Etiqueta visible neutra para el Select (agrupa ambos géneros en una sola opción)
function etiquetaNeutroNacionalidad(raw?: string | null): string {
  const limpio = limpiarTexto(raw ?? '')
  if (!limpio) return ''
  if (limpio === 'todas') return 'Todas'

  const sinPlural = limpio.replace(/(os|as)$/, '')
  if (/(o|a)$/.test(sinPlural) && sinPlural.length > 2) {
    return capitalizar(sinPlural.replace(/[oa]$/, 'a'))
  }
  if (/(eses|ases)$/.test(limpio) && limpio.length > 4) {
    return capitalizar(limpio.replace(/(eses|ases)$/, 'esa'))
  }
  return capitalizar(sinPlural)
}

const opcionesNacionalidad = computed<string[]>(() => {
  const mapaGrupos = new Map<string, string>()

  for (const autor of autores.value) {
    const clave = claveGeneroLibre(autor.nacionalidad)
    if (!clave) continue
    if (!mapaGrupos.has(clave)) {
      mapaGrupos.set(clave, etiquetaNeutroNacionalidad(autor.nacionalidad))
    }
  }

  const ordenadas = Array.from(mapaGrupos.values()).sort((a, b) =>
    a.localeCompare(b, 'es', { sensitivity: 'base' }),
  )

  return ['Todas', ...ordenadas]
})

const tieneNacionalidadActiva = computed<boolean>(() => {
  return Boolean(
    nacionalidadSeleccionada.value && limpiarTexto(nacionalidadSeleccionada.value) !== 'todas',
  )
})

// 1. Filtra por nacionalidad trayendo ambos géneros (existentes y nuevas)
const autoresPorNacionalidad = computed<Autor[]>(() => {
  if (!tieneNacionalidadActiva.value) return autores.value

  const claveFiltro = claveGeneroLibre(nacionalidadSeleccionada.value)
  if (!claveFiltro || claveFiltro === 'todas') return autores.value

  return autores.value.filter((autor) => claveGeneroLibre(autor.nacionalidad) === claveFiltro)
})

// 2. Busca únicamente dentro de los autores ya filtrados por nacionalidad
const autoresFiltrados = computed<Autor[]>(() => {
  const consulta = buscarAutor.value.trim().toLowerCase()
  if (!consulta) return autoresPorNacionalidad.value

  return autoresPorNacionalidad.value.filter((autor) => {
    const nombre = (autor.nombre ?? '').toLowerCase()
    const apellido = (autor.apellido ?? '').toLowerCase()
    const nombreCompleto = `${nombre} ${apellido}`.trim()
    return nombreCompleto.includes(consulta)
  })
})

// 3. Ordena alfabéticamente por nombre o apellido
const autoresOrdenados = computed<Autor[]>(() => {
  const lista = [...autoresFiltrados.value]
  const comparar = (a: string, b: string) => a.localeCompare(b, 'es', { sensitivity: 'base' })

  return lista.sort((a, b) => {
    const nombreA = (a.nombre ?? '').trim()
    const nombreB = (b.nombre ?? '').trim()
    const apellidoA = (a.apellido ?? '').trim()
    const apellidoB = (b.apellido ?? '').trim()

    switch (ordenSeleccionado.value) {
      case 'nombre_desc':
        return comparar(nombreB, nombreA) || comparar(apellidoB, apellidoA)
      case 'apellido_asc':
        return comparar(apellidoA, apellidoB) || comparar(nombreA, nombreB)
      case 'apellido_desc':
        return comparar(apellidoB, apellidoA) || comparar(nombreB, nombreA)
      case 'nombre_asc':
      default:
        return comparar(nombreA, nombreB) || comparar(apellidoA, apellidoB)
    }
  })
})

const autoresPaginados = computed<Autor[]>(() => {
  return autoresOrdenados.value.slice(first.value, first.value + rows.value)
})

// 4. Detecta cuando se busca un nombre/apellido que no existe en esa nacionalidad
const autorNoEncontrado = computed<boolean>(() => {
  return buscarAutor.value.trim().length > 0 && autoresOrdenados.value.length === 0
})

function limpiarBusqueda() {
  buscarAutor.value = ''
  first.value = 0
}

function resetearFiltros() {
  nacionalidadSeleccionada.value = null
  buscarAutor.value = ''
  ordenSeleccionado.value = 'nombre_asc'
  first.value = 0
}

watch(nacionalidadSeleccionada, (nuevoValor) => {
  if (nuevoValor && limpiarTexto(nuevoValor) === 'todas') {
    nacionalidadSeleccionada.value = null
  }
  buscarAutor.value = ''
  first.value = 0
})

watch([buscarAutor, ordenSeleccionado], () => {
  first.value = 0
})

watch(autoresOrdenados, (lista) => {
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
      autores.value = response.data
    } else if (response.data && Array.isArray(response.data.data)) {
      autores.value = response.data.data
    } else {
      autores.value = []
    }
  } catch (error) {
    console.error('Error al obtener la lista de autores:', error)
    errorMessage.value = 'No se pudo conectar con el servidor.'
  } finally {
    loading.value = false
  }
}

function emitirEdicion(autor: Autor) {
  if (!authStore.isVendedor) return
  emit('edit', autor)
}

async function eliminar(id: number) {
  if (!authStore.isVendedor) return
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
      <div
        class="card-header text-white d-flex justify-content-between align-items-center py-3 px-4 custom-card-header"
      >
        <span class="fw-bold"> Autores </span>
        <Button
          label="Actualizar lista de autores"
          icon="pi pi-refresh"
          size="small"
          class="text-white btn-refresh-pillomart"
          @click="obtenerLista"
        />
      </div>

      <!-- Barra de filtro por nacionalidad, orden alfabético y buscador acotado -->
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-3 border-bottom search-bar-box"
      >
        <div class="d-flex flex-wrap gap-2 flex-grow-1 align-items-center">
          <Select
            v-model="nacionalidadSeleccionada"
            :options="opcionesNacionalidad"
            filter
            placeholder="Nacionalidad"
            filterPlaceholder="Buscar nacionalidad..."
            class="filtro-nacionalidad"
          />

          <Select
            v-model="ordenSeleccionado"
            :options="opcionesOrden"
            optionLabel="label"
            optionValue="value"
            placeholder="Ordenar por..."
            class="filtro-orden"
          />

          <div class="d-flex gap-2 flex-grow-1" style="min-width: 200px; max-width: 380px">
            <InputText
              v-model="buscarAutor"
              :placeholder="
                tieneNacionalidadActiva
                  ? `Buscar autor (${nacionalidadSeleccionada}) por nombre o apellido...`
                  : 'Buscar autor por nombre o apellido...'
              "
              class="w-100"
            />
            <Button
              v-if="buscarAutor"
              icon="pi pi-times"
              severity="secondary"
              outlined
              aria-label="Limpiar búsqueda"
              @click="limpiarBusqueda"
            />
          </div>

          <Button
            v-if="tieneNacionalidadActiva || buscarAutor || ordenSeleccionado !== 'nombre_asc'"
            label="Mostrar todos"
            icon="pi pi-filter-slash"
            size="small"
            text
            class="btn-reset-filter"
            @click="resetearFiltros"
          />
        </div>

        <small class="text-muted text-nowrap">
          Mostrando <strong>{{ autoresPaginados.length }}</strong> de
          <strong>{{ autoresOrdenados.length }}</strong>
          {{ tieneNacionalidadActiva ? `(${nacionalidadSeleccionada})` : 'autor(es)' }}
        </small>
      </div>

      <div class="card-body px-0 pb-0">
        <div
          v-if="autorNoEncontrado"
          class="alert alert-warning mx-4 mt-3 mb-0 py-2 px-3"
          role="alert"
        >
          Autor no encontrado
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
                <th class="col-num">N°</th>
                <th>Nombre</th>
                <th>Apellido</th>
                <th>Nacionalidad</th>
                <th v-if="authStore.isVendedor" class="text-center col-acciones">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <template v-if="autoresPaginados && autoresPaginados.length > 0">
                <tr v-for="(autor, index) in autoresPaginados" :key="autor.id || first + index">
                  <td>{{ first + index + 1 }}</td>
                  <td class="fw-bold" style="color: #4b3049">{{ autor.nombre }}</td>
                  <td>{{ autor.apellido }}</td>
                  <td>{{ autor.nacionalidad || 'No especificada' }}</td>
                  <td v-if="authStore.isVendedor" class="text-center text-nowrap">
                    <Button
                      icon="pi pi-pencil"
                      aria-label="Editar"
                      text
                      class="btn-edit-icon"
                      @click="emitirEdicion(autor)"
                    />
                    <Button
                      icon="pi pi-trash"
                      aria-label="Eliminar"
                      text
                      severity="danger"
                      @click="autor.id && eliminar(autor.id)"
                    />
                  </td>
                </tr>
              </template>
              <tr v-else>
                <td :colspan="authStore.isVendedor ? 5 : 4" class="text-center text-muted py-4">
                  <template v-if="autorNoEncontrado"> Autor no encontrado </template>
                  <template v-else-if="tieneNacionalidadActiva">
                    No hay autores registrados con la nacionalidad "{{ nacionalidadSeleccionada }}".
                  </template>
                  <template v-else> No hay registros disponibles. </template>
                </td>
              </tr>
            </tbody>
          </table>

          <Paginator
            v-if="autoresOrdenados.length > 0"
            v-model:first="first"
            v-model:rows="rows"
            :totalRecords="autoresOrdenados.length"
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

.filtro-nacionalidad {
  min-width: 175px;
}

.filtro-orden {
  min-width: 185px;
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

.custom-table {
  table-layout: auto;
  width: 100%;
}

.custom-table th,
.custom-table td {
  padding: 0.6rem 0.75rem;
  font-size: 0.9rem;
  vertical-align: middle;
}

.col-num {
  width: 52px;
}

.col-acciones {
  width: 120px;
}

.table-scroll-mobile {
  width: 100%;
  overflow-x: visible;
}

@media (max-width: 767.98px) {
  .table-scroll-mobile {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .table-scroll-mobile .custom-table {
    min-width: 520px;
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

.btn-edit-icon {
  color: #4b3049 !important;
}

.btn-edit-icon:hover {
  background-color: #f4edf3 !important;
}
</style>
