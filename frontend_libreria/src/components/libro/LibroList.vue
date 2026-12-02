<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Paginator from 'primevue/paginator'
import Select from 'primevue/select'
import type { Libro } from '@/models/libro'
import { useAuthStore, useLibroStore } from '@/stores/index'
import { useBuscador } from '@/composables/useBuscador'

interface EditorialItem {
  id?: number
  nombre?: string
}

interface OpinionLibroItem {
  id?: number
  comentario?: string
  calificacion?: number
  estrellas?: number
  puntuacion?: number
  fechaCreacion?: string
  fecha_creacion?: string
  createdAt?: string
  created_at?: string
  libroId?: number | string
  libro?: {
    id?: number | string
    titulo?: string
  }
  editorial?: EditorialItem | string | null
  usuario?: {
    id?: number | string
    nombre?: string
    email?: string
  }
  nombreUsuario?: string
}

type LibroConEditoriales = Libro & {
  editoriales?: Array<EditorialItem | number>
}

type OrdenAlfabetico = 'titulo_asc' | 'titulo_desc'
type FiltroAgotados = 'todos' | 'solo_agotados' | 'sin_agotar'
type OrdenPrecio = 'sin_orden' | 'precio_asc' | 'precio_desc'
type FiltroCantidad = 'todos' | 'con_stock' | 'stock_bajo' | 'cantidad_asc' | 'cantidad_desc'

interface OpcionSelect<T extends string> {
  label: string
  value: T
}

const ENDPOINT = 'libros'
const ENDPOINT_OPINIONES = 'opiniones'
const brokenCovers = ref<Record<string, boolean>>({})
const opiniones = ref<OpinionLibroItem[]>([])
const mostrarModalOpinion = ref<boolean>(false)
const libroOpinionSeleccionado = ref<LibroConEditoriales | null>(null)

const emit = defineEmits(['edit', 'add-to-cart'])
const authStore = useAuthStore()
const libroStore = useLibroStore()

const libros = computed<LibroConEditoriales[]>(() => libroStore.libros as LibroConEditoriales[])
const loading = computed<boolean>(() => libroStore.loading)
const errorMessage = computed<string | null>(() => libroStore.error)

const ordenAlfabetico = ref<OrdenAlfabetico>('titulo_asc')
const filtroAgotados = ref<FiltroAgotados>('todos')
const autorFiltro = ref<string>('Todos')
const ordenPrecio = ref<OrdenPrecio>('sin_orden')
const filtroCantidad = ref<FiltroCantidad>('todos')

// Paginación compacta para evitar extensión vertical
const first = ref<number>(0)
const rows = ref<number>(8)

const opcionesAlfabetico: OpcionSelect<OrdenAlfabetico>[] = [
  { label: 'Alfabético (A - Z)', value: 'titulo_asc' },
  { label: 'Alfabético (Z - A)', value: 'titulo_desc' },
]

const opcionesAgotados: OpcionSelect<FiltroAgotados>[] = [
  { label: 'Agotados: Todos', value: 'todos' },
  { label: 'Solo agotados', value: 'solo_agotados' },
  { label: 'Disponibles', value: 'sin_agotar' },
]

const opcionesPrecio: OpcionSelect<OrdenPrecio>[] = [
  { label: 'Precio: Normal', value: 'sin_orden' },
  { label: 'Del más barato al más caro', value: 'precio_asc' },
  { label: 'Del más caro al más barato', value: 'precio_desc' },
]

const opcionesCantidad: OpcionSelect<FiltroCantidad>[] = [
  { label: 'Cantidad: Todos', value: 'todos' },
  { label: 'Con stock (> 0)', value: 'con_stock' },
  { label: 'Stock bajo (1 a 5)', value: 'stock_bajo' },
  { label: 'Cantidad: Menor a mayor', value: 'cantidad_asc' },
  { label: 'Cantidad: Mayor a menor', value: 'cantidad_desc' },
]

const opinionesPorLibro = computed(() => {
  const mapa = new Map<number, OpinionLibroItem[]>()
  for (const op of opiniones.value) {
    const rawId = op.libroId ?? op.libro?.id
    const numId = Number(rawId)
    if (Number.isNaN(numId) || numId <= 0) continue
    const lista = mapa.get(numId) ?? []
    lista.push(op)
    mapa.set(numId, lista)
  }
  return mapa
})

function obtenerOpinionesDeLibro(libro: LibroConEditoriales): OpinionLibroItem[] {
  const idNum = Number(libro.id)
  if (Number.isNaN(idNum) || idNum <= 0) return []
  return opinionesPorLibro.value.get(idNum) ?? []
}

function abrirModalOpinion(libro: LibroConEditoriales) {
  libroOpinionSeleccionado.value = libro
  mostrarModalOpinion.value = true
}

function estrellasOpinion(op: OpinionLibroItem): number {
  const raw = op.calificacion ?? op.estrellas ?? op.puntuacion ?? 0
  const num = Number(raw)
  if (Number.isNaN(num)) return 0
  return Math.min(5, Math.max(0, Math.round(num)))
}

function autorOpinion(op: OpinionLibroItem): string {
  if (op.usuario?.nombre) return String(op.usuario.nombre)
  if (op.nombreUsuario) return String(op.nombreUsuario)
  if (op.usuario?.email) return String(op.usuario.email)
  return 'Usuario'
}

function editorialOpinion(op: OpinionLibroItem): string | null {
  if (typeof op.editorial === 'string' && op.editorial.trim()) return op.editorial.trim()
  if (op.editorial && typeof op.editorial === 'object' && op.editorial.nombre) {
    return String(op.editorial.nombre)
  }
  return null
}

function fechaOpinion(op: OpinionLibroItem): string {
  const raw = op.fechaCreacion ?? op.fecha_creacion ?? op.createdAt ?? op.created_at
  if (!raw) return ''
  const fecha = new Date(raw)
  if (Number.isNaN(fecha.getTime())) return String(raw)
  return fecha.toLocaleDateString('es-BO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

const OpinionDelLibroSeleccionado = computed<OpinionLibroItem[]>(() => {
  if (!libroOpinionSeleccionado.value) return []
  return obtenerOpinionesDeLibro(libroOpinionSeleccionado.value)
})

function textoEditoriales(libro: LibroConEditoriales): string {
  if (!Array.isArray(libro.editoriales) || libro.editoriales.length === 0) {
    return 'Sin editorial'
  }
  return libro.editoriales
    .map((ed) => (typeof ed === 'object' ? (ed.nombre ?? `#${ed.id ?? ''}`) : `#${ed}`))
    .filter(Boolean)
    .join(', ')
}

function nombreAutorLibro(libro: LibroConEditoriales): string {
  if (libro?.autor) {
    const full = `${libro.autor.nombre ?? ''} ${libro.autor.apellido ?? ''}`.trim()
    if (full) return full
  }
  return libro?.autorId ? `Autor #${libro.autorId}` : 'Sin autor'
}

function stockNumero(libro: Libro): number {
  return Math.max(0, Number(libro?.stock ?? 0))
}

function esAgotado(libro: Libro): boolean {
  return stockNumero(libro) <= 0
}

function precioNumero(libro: Libro): number {
  const num = Number(libro?.precio ?? 0)
  return Number.isNaN(num) ? 0 : num
}

const {
  termino: buscarLibro,
  itemsFiltrados: librosBuscados,
  limpiarBusqueda: limpiarLibro,
} = useBuscador(libros, (libro) => [
  libro.titulo,
  libro.isbn,
  libro.autor ? `${libro.autor.nombre ?? ''} ${libro.autor.apellido ?? ''}` : libro.autorId,
  libro.categoria?.nombre ?? libro.categoriaId,
  textoEditoriales(libro),
])

const opcionesAutores = computed<string[]>(() => {
  const fuente = librosBuscados.value.filter((libro) => {
    const qty = stockNumero(libro)
    const okAgotado =
      filtroAgotados.value === 'todos' ||
      (filtroAgotados.value === 'solo_agotados' && qty <= 0) ||
      (filtroAgotados.value === 'sin_agotar' && qty > 0)

    const okCantidad =
      filtroCantidad.value === 'todos' ||
      filtroCantidad.value === 'cantidad_asc' ||
      filtroCantidad.value === 'cantidad_desc' ||
      (filtroCantidad.value === 'con_stock' && qty > 0) ||
      (filtroCantidad.value === 'stock_bajo' && qty > 0 && qty <= 5)

    return okAgotado && okCantidad
  })

  return ['Todos', ...Array.from(new Set(fuente.map(nombreAutorLibro)))]
})

const librosFiltrados = computed<LibroConEditoriales[]>(() => {
  const lista = librosBuscados.value.filter((libro) => {
    const qty = stockNumero(libro)
    const autor = nombreAutorLibro(libro)

    const okAutor = autorFiltro.value === 'Todos' || autor === autorFiltro.value

    const okAgotado =
      filtroAgotados.value === 'todos' ||
      (filtroAgotados.value === 'solo_agotados' && qty <= 0) ||
      (filtroAgotados.value === 'sin_agotar' && qty > 0)

    const okCantidad =
      filtroCantidad.value === 'todos' ||
      filtroCantidad.value === 'cantidad_asc' ||
      filtroCantidad.value === 'cantidad_desc' ||
      (filtroCantidad.value === 'con_stock' && qty > 0) ||
      (filtroCantidad.value === 'stock_bajo' && qty > 0 && qty <= 5)

    return okAutor && okAgotado && okCantidad
  })

  const ordenados = [...lista]
  ordenados.sort((a, b) => {
    if (ordenPrecio.value === 'precio_asc') {
      const diff = precioNumero(a) - precioNumero(b)
      if (diff !== 0) return diff
    } else if (ordenPrecio.value === 'precio_desc') {
      const diff = precioNumero(b) - precioNumero(a)
      if (diff !== 0) return diff
    }

    if (filtroCantidad.value === 'cantidad_asc') {
      const diff = stockNumero(a) - stockNumero(b)
      if (diff !== 0) return diff
    } else if (filtroCantidad.value === 'cantidad_desc') {
      const diff = stockNumero(b) - stockNumero(a)
      if (diff !== 0) return diff
    }

    const tituloA = String(a.titulo ?? '')
    const tituloB = String(b.titulo ?? '')
    if (ordenAlfabetico.value === 'titulo_desc') {
      return tituloB.localeCompare(tituloA, 'es', { sensitivity: 'base' })
    }
    return tituloA.localeCompare(tituloB, 'es', { sensitivity: 'base' })
  })

  return ordenados
})

const librosPaginados = computed<LibroConEditoriales[]>(() => {
  return librosFiltrados.value.slice(first.value, first.value + rows.value)
})

const hayFiltrosAdicionales = computed<boolean>(() => {
  return (
    ordenAlfabetico.value !== 'titulo_asc' ||
    filtroAgotados.value !== 'todos' ||
    autorFiltro.value !== 'Todos' ||
    ordenPrecio.value !== 'sin_orden' ||
    filtroCantidad.value !== 'todos'
  )
})

function limpiarTodosLosFiltros() {
  limpiarLibro()
  ordenAlfabetico.value = 'titulo_asc'
  filtroAgotados.value = 'todos'
  autorFiltro.value = 'Todos'
  ordenPrecio.value = 'sin_orden'
  filtroCantidad.value = 'todos'
  first.value = 0
}

watch(
  [buscarLibro, ordenAlfabetico, filtroAgotados, autorFiltro, ordenPrecio, filtroCantidad],
  () => {
    first.value = 0
  },
)

watch(librosFiltrados, (lista) => {
  if (first.value >= lista.length && lista.length > 0) {
    first.value = 0
  }
})

watch([filtroAgotados, filtroCantidad], () => {
  if (autorFiltro.value !== 'Todos' && !opcionesAutores.value.includes(autorFiltro.value)) {
    autorFiltro.value = 'Todos'
  }
})

function coverKey(libro: Libro, index: number): string {
  return String(libro.id ?? `${libro.titulo}-${index}`)
}

function mostrarPortada(libro: Libro, index: number): boolean {
  const url = libro.portada?.trim()
  if (!url) return false
  return !brokenCovers.value[coverKey(libro, index)]
}

function marcarImagenRota(libro: Libro, index: number) {
  brokenCovers.value[coverKey(libro, index)] = true
}

async function cargarOpiniones() {
  try {
    const res = await http.get(ENDPOINT_OPINIONES)
    if (Array.isArray(res.data)) {
      opiniones.value = res.data
    } else if (res.data && Array.isArray(res.data.data)) {
      opiniones.value = res.data.data
    } else {
      opiniones.value = []
    }
  } catch (error) {
    console.error('Error al cargar opiniones para libros:', error)
    opiniones.value = []
  }
}

async function obtenerLista() {
  brokenCovers.value = {}
  first.value = 0
  try {
    await Promise.all([libroStore.fetchLibros(), cargarOpiniones()])
  } catch (error) {
    console.error('Error al obtener la lista de libros:', error)
  }
}

function emitirEdicion(libro: Libro) {
  if (!authStore.isVendedor) return
  emit('edit', libro)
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

function agregarAlCarrito(libro: Libro) {
  if (!authStore.isComprador || esAgotado(libro)) return
  emit('add-to-cart', libro)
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
        <span class="fw-bold">Libros</span>
        <Button
          label="Actualizar lista de libros"
          icon="pi pi-refresh"
          size="small"
          class="text-white btn-refresh-pillomart"
          @click="obtenerLista"
        />
      </div>

      <!-- Barra de búsqueda y selects de filtro / ordenamiento -->
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-3 border-bottom search-bar-box"
      >
        <div class="d-flex flex-wrap gap-2 flex-grow-1 align-items-center">
          <div class="d-flex gap-2 flex-grow-1" style="min-width: 200px; max-width: 300px">
            <InputText
              v-model="buscarLibro"
              placeholder="Buscar título, autor, ISBN..."
              class="w-100"
            />
            <Button
              v-if="buscarLibro"
              icon="pi pi-times"
              severity="secondary"
              outlined
              aria-label="Limpiar búsqueda"
              @click="limpiarLibro"
            />
          </div>

          <Select
            v-model="ordenAlfabetico"
            :options="opcionesAlfabetico"
            optionLabel="label"
            optionValue="value"
            placeholder="Orden alfabético"
            class="filtro-select"
          />

          <Select
            v-model="filtroAgotados"
            :options="opcionesAgotados"
            optionLabel="label"
            optionValue="value"
            placeholder="Agotados"
            class="filtro-select"
          />

          <Select
            v-model="autorFiltro"
            :options="opcionesAutores"
            filter
            placeholder="Autor"
            filterPlaceholder="Buscar autor..."
            class="filtro-select filtro-autor"
          />

          <Select
            v-model="ordenPrecio"
            :options="opcionesPrecio"
            optionLabel="label"
            optionValue="value"
            placeholder="Precio"
            class="filtro-select filtro-precio"
          />

          <Select
            v-model="filtroCantidad"
            :options="opcionesCantidad"
            optionLabel="label"
            optionValue="value"
            placeholder="Cantidad"
            class="filtro-select"
          />

          <Button
            v-if="buscarLibro || hayFiltrosAdicionales"
            label="Limpiar filtros"
            icon="pi pi-filter-slash"
            size="small"
            text
            class="btn-reset-filter"
            @click="limpiarTodosLosFiltros"
          />
        </div>

        <small class="text-muted text-nowrap">
          Mostrando <strong>{{ librosPaginados.length }}</strong> de
          <strong>{{ librosFiltrados.length }}</strong> libro(s)
        </small>
      </div>

      <div class="card-body px-0 pb-0">
        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border custom-spinner" role="status">
            <span class="visually-hidden">Cargando...</span>
          </div>
        </div>

        <div v-else-if="errorMessage" class="alert alert-danger" role="alert">
          {{ errorMessage }}
        </div>

        <div v-else class="w-100 table-scroll-mobile">
          <table class="table table-hover align-middle mb-0 custom-table">
            <thead>
              <tr>
                <th class="col-num">N°</th>
                <th class="col-portada">Portada</th>
                <th>Título</th>
                <th>Autor</th>
                <th>Editoriales</th>
                <th>Categoría</th>
                <th class="col-isbn">ISBN</th>
                <th class="col-stock">Stock</th>
                <th class="col-precio">Precio</th>
                <th class="text-center col-opiniones">Opiniones</th>
                <th class="text-center col-acciones">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <template v-if="librosPaginados && librosPaginados.length > 0">
                <tr
                  v-for="(libro, index) in librosPaginados"
                  :key="libro.id || first + index"
                  :class="{ 'row-agotado': esAgotado(libro) }"
                >
                  <td>{{ first + index + 1 }}</td>
                  <td>
                    <img
                      v-if="mostrarPortada(libro, first + index)"
                      :src="libro.portada!.trim()"
                      :alt="`Portada de ${libro.titulo}`"
                      class="book-cover-thumb rounded shadow-sm"
                      @error="marcarImagenRota(libro, first + index)"
                    />
                    <div
                      v-else
                      class="book-cover-placeholder rounded d-flex align-items-center justify-content-center text-muted"
                      title="Sin portada"
                    >
                      <i class="pi pi-book"></i>
                    </div>
                  </td>
                  <td class="fw-bold" style="color: #4b3049">{{ libro.titulo }}</td>
                  <td>
                    {{
                      libro?.autor
                        ? `${libro.autor.nombre} ${libro.autor.apellido}`
                        : libro?.autorId || 'Sin autor'
                    }}
                  </td>
                  <td>{{ textoEditoriales(libro) }}</td>
                  <td>{{ libro?.categoria?.nombre || libro?.categoriaId || 'Sin categoría' }}</td>
                  <td class="text-nowrap">{{ libro.isbn || 'S/N' }}</td>
                  <td class="text-nowrap">
                    <span
                      v-if="!esAgotado(libro)"
                      class="badge bg-success text-white"
                      style="color: #ffffff !important"
                    >
                      {{ stockNumero(libro) }}
                    </span>
                    <span
                      v-else
                      class="badge bg-danger text-white"
                      style="color: #ffffff !important"
                    >
                      Agotado
                    </span>
                  </td>
                  <td class="text-nowrap">Bs. {{ Number(libro.precio ?? 0).toFixed(2) }}</td>
                  <td class="text-center text-nowrap col-opiniones">
                    <Button
                      v-if="obtenerOpinionesDeLibro(libro).length > 0"
                      :label="`Ver (${obtenerOpinionesDeLibro(libro).length})`"
                      icon="pi pi-star"
                      size="small"
                      outlined
                      class="btn-opiniones-pillomart px-2 py-1"
                      @click="abrirModalOpinion(libro)"
                    />
                    <span v-else class="text-muted small">—</span>
                  </td>
                  <td class="text-center text-nowrap">
                    <template v-if="authStore.isVendedor">
                      <Button
                        icon="pi pi-pencil"
                        aria-label="Editar"
                        text
                        class="btn-edit-icon"
                        @click="emitirEdicion(libro)"
                      />
                      <Button
                        icon="pi pi-trash"
                        aria-label="Eliminar"
                        text
                        severity="danger"
                        @click="libro.id && eliminar(libro.id)"
                      />
                    </template>

                    <Button
                      v-if="authStore.isComprador"
                      :label="esAgotado(libro) ? 'Agotado' : 'Agregar'"
                      icon="pi pi-shopping-cart"
                      size="small"
                      class="text-white btn-cart-pillomart px-2 py-1"
                      :disabled="esAgotado(libro)"
                      @click="agregarAlCarrito(libro)"
                    />
                  </td>
                </tr>
              </template>
              <tr v-else>
                <td colspan="11" class="text-center text-muted py-4">
                  {{
                    buscarLibro || hayFiltrosAdicionales
                      ? `No se encontraron libros que coincidan con los filtros${buscarLibro ? ` ("${buscarLibro}")` : ''}.`
                      : 'No hay registros disponibles.'
                  }}
                </td>
              </tr>
            </tbody>
          </table>

          <Paginator
            v-if="librosFiltrados.length > 0"
            v-model:first="first"
            v-model:rows="rows"
            :totalRecords="librosFiltrados.length"
            :rowsPerPageOptions="[5, 8, 10, 15]"
            template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          />
        </div>
      </div>
    </div>

    <!-- Modal para ver las reseñas del libro seleccionado -->
    <Dialog
      v-model:visible="mostrarModalOpinion"
      :header="
        libroOpinionSeleccionado
          ? `Reseñas de: ${libroOpinionSeleccionado.titulo}`
          : 'Reseñas del libro'
      "
      :style="{ width: '44rem' }"
      :breakpoints="{ '960px': '85vw', '641px': '95vw' }"
      modal
    >
      <div v-if="OpinionDelLibroSeleccionado.length > 0" class="d-flex flex-column gap-3">
        <div
          v-for="(op, idx) in OpinionDelLibroSeleccionado"
          :key="op.id ?? idx"
          class="p-3 rounded border"
          style="background-color: #faf7fa; border-color: #e6dce3 !important"
        >
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-1">
            <strong style="color: #4b3049">{{ autorOpinion(op) }}</strong>
            <small class="text-muted">{{ fechaOpinion(op) }}</small>
          </div>
          <div v-if="editorialOpinion(op)" class="small text-muted mb-1">
            Editorial: {{ editorialOpinion(op) }}
          </div>
          <div class="mb-2" style="font-size: 1.1rem; letter-spacing: 2px">
            <span
              v-for="n in 5"
              :key="n"
              :style="{ color: n <= estrellasOpinion(op) ? '#e5a919' : '#dcd0d7' }"
            >
              ★
            </span>
          </div>
          <p class="mb-0" style="color: #2b2126; white-space: pre-line">{{ op.comentario }}</p>
        </div>
      </div>
      <div v-else class="text-center text-muted py-3">Este libro no tiene reseñas registradas.</div>
    </Dialog>
  </div>
</template>

<style scoped>
.custom-table {
  table-layout: auto;
  width: 100%;
}

.custom-table th,
.custom-table td {
  padding: 0.55rem 0.5rem;
  font-size: 0.88rem;
  vertical-align: middle;
}

.col-num {
  width: 42px;
}

.col-portada {
  width: 58px;
}

.col-isbn {
  width: 125px;
}

.col-stock {
  width: 72px;
}

.col-precio {
  width: 95px;
}

/* Columna Opiniones compacta */
.col-opiniones {
  width: 96px;
  max-width: 96px;
}

.col-acciones {
  width: 115px;
}

.btn-opiniones-pillomart {
  color: #4b3049 !important;
  border-color: #b08ead !important;
  font-size: 0.78rem !important;
}

.btn-opiniones-pillomart:hover {
  background-color: #f4edf3 !important;
  border-color: #4b3049 !important;
}

.filtro-select {
  min-width: 165px;
}

.filtro-autor {
  min-width: 185px;
}

.filtro-precio {
  min-width: 210px;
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

.btn-refresh-pillomart {
  background-color: #b08ead !important;
  border-color: #b08ead !important;
  transition: opacity 0.2s ease;
}

.btn-refresh-pillomart:hover {
  opacity: 0.85;
}

.btn-cart-pillomart {
  background-color: #4b3049 !important;
  border-color: #4b3049 !important;
  font-size: 0.78rem !important;
  transition: background-color 0.2s ease;
}

.btn-cart-pillomart:hover:not(:disabled) {
  background-color: #b08ead !important;
  border-color: #b08ead !important;
}

.book-cover-thumb {
  width: 40px;
  height: 56px;
  object-fit: cover;
  display: block;
}

.book-cover-placeholder {
  width: 40px;
  height: 56px;
  background-color: #f4edf3;
  border: 1px dashed #b08ead;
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
    min-width: 720px;
  }
}

.custom-table thead th {
  background-color: #f4edf3;
  color: #4b3049;
  border-bottom: 2px solid #b08ead;
  font-weight: 1000;
}

.custom-table tbody tr:hover {
  background-color: #faf7fa;
}

.row-agotado {
  background-color: #fff8f8;
}

.btn-edit-icon {
  color: #4b3049 !important;
}

.btn-edit-icon:hover {
  background-color: #f4edf3 !important;
}
</style>
