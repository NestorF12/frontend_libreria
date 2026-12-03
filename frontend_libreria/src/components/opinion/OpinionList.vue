<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import Paginator from 'primevue/paginator'
import Select from 'primevue/select'
import Textarea from 'primevue/textarea'
import { useAuthStore, useLibroStore } from '@/stores/index'

interface EditorialRef {
  id?: number | string
  nombre?: string
}

interface EditorialOpcion {
  id: number
  nombre: string
}

interface OpinionItem {
  id?: number
  comentario?: string
  calificacion?: number
  estrellas?: number
  puntuacion?: number
  fechaCreacion?: string
  fecha_creacion?: string
  createdAt?: string
  created_at?: string
  libroId?: number
  editorialId?: number
  editorial?: EditorialRef | string | null
  libro?: {
    id?: number
    titulo?: string
    nombre?: string
    editorialId?: number | string
    editorial?: EditorialRef | string | null
    editoriales?: Array<EditorialRef | number | string>
  }
  usuario?: {
    id?: number
    nombre?: string
    email?: string
  }
  nombreUsuario?: string
}

interface LibroOpcion {
  id: number
  titulo: string
  editorialId: number | null
  editorialNombre: string
  etiquetaSelect: string
}

interface DetalleCompraRaw {
  libroId?: number | string
  libro_id?: number | string
  editorialId?: number | string
  editorial_id?: number | string
  editorial?: EditorialRef | string | null
  libro?: {
    id?: number | string
    titulo?: string
    nombre?: string
    editorialId?: number | string
    editorial_id?: number | string
    editorial?: EditorialRef | string | null
    editoriales?: Array<EditorialRef | number | string>
  }
}

interface VentaCompraRaw {
  id?: number | string
  estado?: string
  usuarioId?: number | string
  usuario_id?: number | string
  clienteId?: number | string
  cliente_id?: number | string
  usuario?: {
    id?: number | string
    email?: string
    nombre?: string
  }
  cliente?: {
    id?: number | string
    email?: string
    nombre?: string
  }
  detalles?: DetalleCompraRaw[]
  detalleVentas?: DetalleCompraRaw[]
  detalle_ventas?: DetalleCompraRaw[]
  items?: DetalleCompraRaw[]
}

type OrdenCalificacion = 'recientes' | 'mejores' | 'peores'

interface OpcionOrden {
  label: string
  value: OrdenCalificacion
}

const ENDPOINT_OPINIONES = 'opiniones'
const ENDPOINT_VENTAS = 'ventas'
const ENDPOINT_LIBROS = 'libros'
const ENDPOINT_EDITORIALES = 'editoriales'
const authStore = useAuthStore()
const libroStore = useLibroStore()

const esVendedor = computed<boolean>(() => {
  if (authStore.isVendedor) return true
  const rol = String(authStore.rol ?? authStore.user?.rol ?? '').toLowerCase()
  return rol === 'vendedor'
})

const opiniones = ref<OpinionItem[]>([])
const ventasUsuario = ref<VentaCompraRaw[]>([])
const editorialesCatalogo = ref<EditorialOpcion[]>([])
const loading = ref<boolean>(true)
const enviando = ref<boolean>(false)
const errorMessage = ref<string | null>(null)
const exitoMessage = ref<string | null>(null)

// Estado del formulario para dejar opinión (solo compradores)
const libroSeleccionadoId = ref<number | null>(null)
const editorialSeleccionadaId = ref<number | null>(null)
const calificacionSeleccionada = ref<number>(5)
const hoverEstrella = ref<number>(0)
const comentarioTexto = ref<string>('')

// Filtros
const libroFiltro = ref<string>('Todos')
const ordenCalificacion = ref<OrdenCalificacion>('recientes')

// Paginación en cuadrícula (múltiplo cómodo para 2 y 3 columnas)
const first = ref<number>(0)
const rows = ref<number>(6)

const opcionesOrden: OpcionOrden[] = [
  { label: 'Orden: Más recientes', value: 'recientes' },
  { label: 'Mejores calificados (5 ★ → 1 ★)', value: 'mejores' },
  { label: 'Peores calificados (1 ★ → 5 ★)', value: 'peores' },
]

function extraerEditorialDeObjeto(raw: Record<string, unknown>): {
  editorialId: number | null
  editorialNombre: string
} {
  const edObj = raw.editorial as EditorialRef | string | undefined
  if (edObj && typeof edObj === 'object') {
    const idNum = Number(edObj.id)
    return {
      editorialId: !Number.isNaN(idNum) && idNum > 0 ? idNum : null,
      editorialNombre: String(edObj.nombre ?? 'Editorial no disponible'),
    }
  }
  if (typeof edObj === 'string' && edObj.trim()) {
    const idDirecto = Number(raw.editorialId ?? raw.editorial_id)
    const coincidencia = editorialesCatalogo.value.find(
      (e) => e.nombre.trim().toLowerCase() === edObj.trim().toLowerCase(),
    )
    return {
      editorialId:
        !Number.isNaN(idDirecto) && idDirecto > 0 ? idDirecto : (coincidencia?.id ?? null),
      editorialNombre: edObj.trim(),
    }
  }

  const eds = raw.editoriales
  if (Array.isArray(eds) && eds.length > 0) {
    const primera = eds[0] as EditorialRef | number | string
    if (primera && typeof primera === 'object') {
      const idNum = Number(primera.id)
      return {
        editorialId: !Number.isNaN(idNum) && idNum > 0 ? idNum : null,
        editorialNombre: String(primera.nombre ?? 'Editorial no disponible'),
      }
    }
    const idNum = Number(primera)
    if (!Number.isNaN(idNum) && idNum > 0) {
      const edMatch = editorialesCatalogo.value.find((e) => e.id === idNum)
      return {
        editorialId: idNum,
        editorialNombre: edMatch?.nombre ?? `Editorial #${idNum}`,
      }
    }
  }

  const idFallback = Number(raw.editorialId ?? raw.editorial_id)
  if (!Number.isNaN(idFallback) && idFallback > 0) {
    const edMatch = editorialesCatalogo.value.find((e) => e.id === idFallback)
    return {
      editorialId: idFallback,
      editorialNombre: edMatch?.nombre ?? `Editorial #${idFallback}`,
    }
  }

  return {
    editorialId: null,
    editorialNombre: 'Editorial no disponible',
  }
}

const catalogoLibros = computed<LibroOpcion[]>(() => {
  const lista = Array.isArray(libroStore.libros) ? libroStore.libros : []
  return lista.map((libro: Record<string, unknown>) => {
    const ed = extraerEditorialDeObjeto(libro)
    const titulo = String(libro.titulo ?? libro.nombre ?? `Libro #${libro.id}`)
    return {
      id: Number(libro.id),
      titulo,
      editorialId: ed.editorialId,
      editorialNombre: ed.editorialNombre,
      etiquetaSelect: titulo,
    }
  })
})

function esCompraValidaDelUsuario(venta: VentaCompraRaw): boolean {
  const userActual = authStore.user
  if (!userActual) return false

  if (venta.estado && String(venta.estado).toLowerCase() !== 'completado') {
    return false
  }

  const userId = userActual.id !== undefined && userActual.id !== null ? String(userActual.id) : ''
  const userEmail = (userActual.email ?? '').trim().toLowerCase()

  const idsVenta = [
    venta.usuarioId,
    venta.usuario_id,
    venta.clienteId,
    venta.cliente_id,
    venta.usuario?.id,
    venta.cliente?.id,
  ]
    .filter((v) => v !== undefined && v !== null)
    .map((v) => String(v))

  if (userId && idsVenta.includes(userId)) {
    return true
  }

  const emailsVenta = [venta.usuario?.email, venta.cliente?.email]
    .filter((e): e is string => Boolean(e && String(e).trim()))
    .map((e) => String(e).trim().toLowerCase())

  return Boolean(userEmail && emailsVenta.includes(userEmail))
}

function obtenerDetallesDeVenta(venta: VentaCompraRaw): DetalleCompraRaw[] {
  return [
    ...(Array.isArray(venta.detalles) ? venta.detalles : []),
    ...(Array.isArray(venta.detalleVentas) ? venta.detalleVentas : []),
    ...(Array.isArray(venta.detalle_ventas) ? venta.detalle_ventas : []),
    ...(Array.isArray(venta.items) ? venta.items : []),
  ]
}

const librosComprados = computed<LibroOpcion[]>(() => {
  if (esVendedor.value) return []

  const candidatos: Array<{
    id: number
    titulo: string
    editorialId: number | null
    editorialNombre: string
  }> = []

  for (const venta of ventasUsuario.value) {
    if (!esCompraValidaDelUsuario(venta)) continue

    for (const det of obtenerDetallesDeVenta(venta)) {
      const numId = Number(det.libroId ?? det.libro_id ?? det.libro?.id)
      if (Number.isNaN(numId) || numId <= 0) continue

      const delCatalogo = catalogoLibros.value.find((l) => l.id === numId)
      const edLibro = det.libro
        ? extraerEditorialDeObjeto(det.libro as Record<string, unknown>)
        : { editorialId: null, editorialNombre: 'Editorial no disponible' }
      const edDet = extraerEditorialDeObjeto(det as Record<string, unknown>)

      const titulo =
        delCatalogo?.titulo ?? det.libro?.titulo ?? det.libro?.nombre ?? `Libro #${numId}`
      const editorialId = delCatalogo?.editorialId ?? edLibro.editorialId ?? edDet.editorialId
      const editorialNombre =
        delCatalogo?.editorialNombre && delCatalogo.editorialNombre !== 'Editorial no disponible'
          ? delCatalogo.editorialNombre
          : edLibro.editorialNombre !== 'Editorial no disponible'
            ? edLibro.editorialNombre
            : edDet.editorialNombre

      candidatos.push({
        id: numId,
        titulo,
        editorialId,
        editorialNombre,
      })
    }
  }

  const unicos = new Map<string, LibroOpcion>()
  for (const item of candidatos) {
    const claveEditorial = item.editorialId
      ? `ed-${item.editorialId}`
      : `edtxt-${item.editorialNombre.trim().toLowerCase()}`
    const claveUnica = `${item.id}::${claveEditorial}`

    if (!unicos.has(claveUnica)) {
      unicos.set(claveUnica, {
        ...item,
        etiquetaSelect: item.titulo,
      })
    }
  }

  const conteoPorTitulo = new Map<string, number>()
  for (const op of unicos.values()) {
    const keyTitulo = op.titulo.trim().toLowerCase()
    conteoPorTitulo.set(keyTitulo, (conteoPorTitulo.get(keyTitulo) ?? 0) + 1)
  }

  return Array.from(unicos.values()).map((op) => {
    const keyTitulo = op.titulo.trim().toLowerCase()
    const tieneDistintasEditoriales = (conteoPorTitulo.get(keyTitulo) ?? 0) > 1
    return {
      ...op,
      etiquetaSelect: tieneDistintasEditoriales
        ? `${op.titulo} (${op.editorialNombre})`
        : op.titulo,
    }
  })
})

const idsLibrosComprados = computed<Set<number>>(() => {
  return new Set(librosComprados.value.map((l) => l.id))
})

const libroCompradoActual = computed<LibroOpcion | undefined>(() => {
  if (!libroSeleccionadoId.value) return undefined
  return librosComprados.value.find((l) => l.id === Number(libroSeleccionadoId.value))
})

watch(
  [libroSeleccionadoId, librosComprados],
  ([idVal, lista]) => {
    if (idVal === null) {
      editorialSeleccionadaId.value = null
      return
    }
    const encontrado = lista.find((item) => item.id === Number(idVal))
    if (!encontrado) {
      libroSeleccionadoId.value = null
      editorialSeleccionadaId.value = null
      return
    }
    editorialSeleccionadaId.value = encontrado.editorialId
  },
  { immediate: true },
)

function obtenerEstrellas(op: OpinionItem): number {
  const raw = op.calificacion ?? op.estrellas ?? op.puntuacion ?? 0
  const num = Number(raw)
  if (Number.isNaN(num)) return 0
  return Math.min(5, Math.max(0, Math.round(num)))
}

function obtenerNombreLibro(op: OpinionItem): string {
  if (op.libro) {
    const t = op.libro.titulo ?? op.libro.nombre
    if (t) return String(t)
  }
  if (op.libroId) {
    const encontrado = catalogoLibros.value.find((l) => l.id === Number(op.libroId))
    if (encontrado) return encontrado.titulo
    return `Libro #${op.libroId}`
  }
  return 'Libro sin especificar'
}

function obtenerNombreEditorial(op: OpinionItem): string {
  if (typeof op.editorial === 'string' && op.editorial.trim()) {
    return op.editorial.trim()
  }
  if (op.editorial && typeof op.editorial === 'object' && op.editorial.nombre) {
    return String(op.editorial.nombre)
  }

  const libro = op.libro
  if (libro) {
    if (typeof libro.editorial === 'string' && libro.editorial.trim()) {
      return libro.editorial.trim()
    }
    if (libro.editorial && typeof libro.editorial === 'object' && libro.editorial.nombre) {
      return String(libro.editorial.nombre)
    }
    if (Array.isArray(libro.editoriales) && libro.editoriales.length > 0) {
      const nombres = libro.editoriales
        .map((ed) => {
          if (typeof ed === 'string') return ed
          if (typeof ed === 'object' && ed !== null) return ed.nombre
          return undefined
        })
        .filter((n): n is string => Boolean(n && String(n).trim()))
      if (nombres.length > 0) return nombres.join(', ')
    }
  }

  const libroId = Number(op.libroId ?? op.libro?.id)
  if (!Number.isNaN(libroId) && libroId > 0) {
    const delCatalogo = catalogoLibros.value.find((l) => l.id === libroId)
    if (delCatalogo?.editorialNombre) return delCatalogo.editorialNombre
  }

  return 'Editorial no disponible'
}

function obtenerNombreUsuario(op: OpinionItem): string {
  if (op.usuario?.nombre) return String(op.usuario.nombre)
  if (op.nombreUsuario) return String(op.nombreUsuario)
  if (op.usuario?.email) return String(op.usuario.email)
  return 'Usuario'
}

function obtenerTimestamp(op: OpinionItem): number {
  const raw = op.fechaCreacion ?? op.fecha_creacion ?? op.createdAt ?? op.created_at
  if (!raw) return 0
  const ms = new Date(raw).getTime()
  return Number.isNaN(ms) ? 0 : ms
}

function formatearFecha(op: OpinionItem): string {
  const raw = op.fechaCreacion ?? op.fecha_creacion ?? op.createdAt ?? op.created_at
  if (!raw) return 'Sin fecha'
  const fecha = new Date(raw)
  if (Number.isNaN(fecha.getTime())) return String(raw)
  return fecha.toLocaleDateString('es-BO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

const opcionesLibrosFiltro = computed<string[]>(() => {
  const deOpiniones = opiniones.value.map(obtenerNombreLibro)
  const deCatalogo = catalogoLibros.value.map((l) => l.titulo)
  return ['Todos', ...Array.from(new Set([...deOpiniones, ...deCatalogo]))]
})

const opinionesFiltradas = computed<OpinionItem[]>(() => {
  let lista = opiniones.value.filter((op) => {
    if (libroFiltro.value !== 'Todos' && obtenerNombreLibro(op) !== libroFiltro.value) {
      return false
    }
    return true
  })

  lista = [...lista]

  if (ordenCalificacion.value === 'mejores') {
    lista.sort((a, b) => {
      const diff = obtenerEstrellas(b) - obtenerEstrellas(a)
      if (diff !== 0) return diff
      return obtenerTimestamp(b) - obtenerTimestamp(a)
    })
  } else if (ordenCalificacion.value === 'peores') {
    lista.sort((a, b) => {
      const diff = obtenerEstrellas(a) - obtenerEstrellas(b)
      if (diff !== 0) return diff
      return obtenerTimestamp(b) - obtenerTimestamp(a)
    })
  } else {
    lista.sort((a, b) => obtenerTimestamp(b) - obtenerTimestamp(a))
  }

  return lista
})

const opinionesPaginadas = computed<OpinionItem[]>(() => {
  return opinionesFiltradas.value.slice(first.value, first.value + rows.value)
})

const hayFiltrosActivos = computed<boolean>(() => {
  return libroFiltro.value !== 'Todos' || ordenCalificacion.value !== 'recientes'
})

function limpiarFiltros() {
  libroFiltro.value = 'Todos'
  ordenCalificacion.value = 'recientes'
  first.value = 0
}

watch([libroFiltro, ordenCalificacion], () => {
  first.value = 0
})

watch(opinionesFiltradas, (lista) => {
  if (first.value >= lista.length && lista.length > 0) {
    first.value = 0
  }
})

async function cargarEditorialesCatalogo() {
  try {
    const res = await http.get(ENDPOINT_EDITORIALES)
    const rawList = Array.isArray(res.data)
      ? res.data
      : Array.isArray(res.data?.data)
        ? res.data.data
        : []

    editorialesCatalogo.value = rawList
      .map((item: Record<string, unknown>) => ({
        id: Number(item.id),
        nombre: String(item.nombre ?? item.titulo ?? `Editorial #${item.id}`),
      }))
      .filter((e: EditorialOpcion) => !Number.isNaN(e.id) && e.id > 0)
  } catch {
    editorialesCatalogo.value = []
  }
}

async function resolverEditorialDeLibro(
  libroId: number,
  libroComprado?: LibroOpcion,
): Promise<{ editorialId: number | null; editorialNombre: string }> {
  if (libroComprado?.editorialId) {
    return {
      editorialId: libroComprado.editorialId,
      editorialNombre: libroComprado.editorialNombre,
    }
  }

  if (editorialSeleccionadaId.value) {
    const edSel = editorialesCatalogo.value.find((e) => e.id === editorialSeleccionadaId.value)
    return {
      editorialId: editorialSeleccionadaId.value,
      editorialNombre: edSel?.nombre ?? libroComprado?.editorialNombre ?? 'Editorial',
    }
  }

  try {
    const res = await http.get(`${ENDPOINT_LIBROS}/${libroId}`)
    const data = res.data?.data ?? res.data
    if (data && typeof data === 'object') {
      const extraida = extraerEditorialDeObjeto(data as Record<string, unknown>)
      if (extraida.editorialId) {
        return extraida
      }
    }
  } catch (err) {
    console.error('No se pudo consultar el detalle del libro para su editorial:', err)
  }

  return {
    editorialId: null,
    editorialNombre: libroComprado?.editorialNombre ?? 'Editorial no disponible',
  }
}

async function cargarComprasUsuario() {
  if (esVendedor.value) {
    ventasUsuario.value = []
    return
  }

  try {
    const response = await http.get(ENDPOINT_VENTAS)
    if (Array.isArray(response.data)) {
      ventasUsuario.value = response.data
    } else if (response.data && Array.isArray(response.data.data)) {
      ventasUsuario.value = response.data.data
    } else {
      ventasUsuario.value = []
    }
  } catch (error) {
    console.error('Error al cargar compras del usuario:', error)
    ventasUsuario.value = []
  }
}

async function cargarDatos() {
  try {
    loading.value = true
    errorMessage.value = null
    first.value = 0

    if (typeof libroStore.fetchLibros === 'function' && catalogoLibros.value.length === 0) {
      await libroStore.fetchLibros()
    }

    if (!esVendedor.value) {
      await cargarEditorialesCatalogo()
      await cargarComprasUsuario()
    }

    const response = await http.get(ENDPOINT_OPINIONES)
    if (Array.isArray(response.data)) {
      opiniones.value = response.data
    } else if (response.data && Array.isArray(response.data.data)) {
      opiniones.value = response.data.data
    } else {
      opiniones.value = []
    }
  } catch (error) {
    console.error('Error al cargar opiniones:', error)
    errorMessage.value = 'No se pudieron cargar las opiniones.'
  } finally {
    loading.value = false
  }
}

async function enviarOpinion() {
  if (esVendedor.value) return

  errorMessage.value = null
  exitoMessage.value = null

  const userActual = authStore.user
  const usuarioIdNum = Number(userActual?.id)
  if (!usuarioIdNum || Number.isNaN(usuarioIdNum)) {
    errorMessage.value = 'Debes iniciar sesión como cliente para dejar una opinión.'
    return
  }

  if (!libroSeleccionadoId.value) {
    errorMessage.value = 'Selecciona uno de los libros que compraste para dejar tu opinión.'
    return
  }

  const libroIdNum = Number(libroSeleccionadoId.value)
  if (!idsLibrosComprados.value.has(libroIdNum)) {
    errorMessage.value = 'Solo puedes dejar opiniones sobre libros que hayas comprado.'
    return
  }

  if (!comentarioTexto.value.trim()) {
    errorMessage.value = 'Escribe un comentario antes de publicar.'
    return
  }

  try {
    enviando.value = true
    const libroComprado = librosComprados.value.find((l) => l.id === libroIdNum)
    const { editorialId, editorialNombre } = await resolverEditorialDeLibro(
      libroIdNum,
      libroComprado,
    )

    if (!editorialId) {
      errorMessage.value = 'Selecciona la editorial del libro antes de publicar tu opinión.'
      return
    }

    const payload = {
      usuarioId: usuarioIdNum,
      libroId: libroIdNum,
      editorialId,
      comentario: comentarioTexto.value.trim(),
      calificacion: calificacionSeleccionada.value,
    }

    const response = await http.post(ENDPOINT_OPINIONES, payload)
    const creada: OpinionItem =
      response.data && typeof response.data === 'object' && !Array.isArray(response.data)
        ? (response.data.data ?? response.data)
        : {}

    const opinionEnriquecida: OpinionItem = {
      ...creada,
      libroId: creada.libroId ?? libroIdNum,
      editorialId: creada.editorialId ?? editorialId,
      libro: creada.libro ?? {
        id: libroIdNum,
        titulo: libroComprado?.titulo ?? 'Libro',
      },
      editorial: creada.editorial ?? {
        id: editorialId,
        nombre: editorialNombre,
      },
      usuario: creada.usuario ?? {
        id: usuarioIdNum,
        nombre: userActual?.nombre ?? userActual?.usuario ?? userActual?.email ?? 'Cliente',
      },
      calificacion: creada.calificacion ?? calificacionSeleccionada.value,
      comentario: creada.comentario ?? comentarioTexto.value.trim(),
      fechaCreacion:
        creada.fechaCreacion ??
        creada.fecha_creacion ??
        creada.createdAt ??
        new Date().toISOString(),
    }

    opiniones.value = [opinionEnriquecida, ...opiniones.value]
    comentarioTexto.value = ''
    calificacionSeleccionada.value = 5
    libroSeleccionadoId.value = null
    editorialSeleccionadaId.value = null
    first.value = 0
    exitoMessage.value = 'Tu opinión se guardó correctamente.'
    await cargarDatos()
  } catch (error: unknown) {
    console.error('Error al publicar opinión:', error)
    const backendMsg = (error as { response?: { data?: { message?: string | string[] } } })
      ?.response?.data?.message
    if (Array.isArray(backendMsg)) {
      errorMessage.value = backendMsg.join(', ')
    } else if (typeof backendMsg === 'string' && backendMsg.trim()) {
      errorMessage.value = backendMsg
    } else {
      errorMessage.value = 'No se pudo guardar la opinión. Intenta nuevamente.'
    }
  } finally {
    enviando.value = false
  }
}

onMounted(() => {
  cargarDatos()
})

defineExpose({ cargarDatos })
</script>

<template>
  <div class="opiniones-wrapper">
    <!-- Encabezado principal -->
    <div class="card border-0 mb-3">
      <div
        class="card-header text-white d-flex justify-content-between align-items-center py-3 px-4 custom-card-header"
      >
        <span class="fw-bold">Opiniones de Lectores</span>
        <Button
          label="Actualizar opiniones"
          icon="pi pi-refresh"
          size="small"
          class="text-white btn-refresh-pillomart"
          @click="cargarDatos"
        />
      </div>

      <!-- Formulario para dejar opinión (solo compradores) -->
      <div v-if="!esVendedor" class="card-body p-4 formulario-box border-bottom">
        <h6 class="fw-bold mb-2" style="color: #4b3049">Deja tu opinión sobre un libro comprado</h6>
        <p class="small text-muted mb-3">
          Solo puedes calificar y comentar libros que figuren en tus compras completadas.
        </p>

        <div v-if="!loading && librosComprados.length === 0" class="alert alert-warning py-2 mb-3">
          Aún no tienes libros comprados disponibles para opinar.
        </div>

        <div class="row g-3 align-items-start">
          <div class="col-12 col-md-4">
            <label class="form-label small fw-semibold mb-1">Libro comprado</label>
            <Select
              v-model="libroSeleccionadoId"
              :options="librosComprados"
              optionLabel="etiquetaSelect"
              optionValue="id"
              filter
              :disabled="librosComprados.length === 0"
              placeholder="Selecciona un libro comprado..."
              filterPlaceholder="Buscar en tus compras..."
              class="w-100"
            />
          </div>

          <div class="col-12 col-md-4">
            <label class="form-label small fw-semibold mb-1">Editorial</label>
            <template v-if="libroCompradoActual?.editorialId">
              <div class="form-control bg-light text-dark">
                {{ libroCompradoActual.editorialNombre }}
              </div>
            </template>
            <template v-else>
              <Select
                v-model="editorialSeleccionadaId"
                :options="editorialesCatalogo"
                optionLabel="nombre"
                optionValue="id"
                filter
                :disabled="!libroSeleccionadoId || editorialesCatalogo.length === 0"
                placeholder="Escoge la editorial..."
                filterPlaceholder="Buscar editorial..."
                class="w-100"
              />
            </template>
          </div>

          <div class="col-12 col-md-4">
            <label class="form-label small fw-semibold mb-1 d-block">Calificación</label>
            <div
              class="estrellas-selector d-inline-flex align-items-center gap-1"
              @mouseleave="hoverEstrella = 0"
            >
              <button
                v-for="estrella in 5"
                :key="estrella"
                type="button"
                class="btn-estrella"
                :disabled="librosComprados.length === 0"
                :class="{
                  activa: estrella <= (hoverEstrella || calificacionSeleccionada),
                }"
                :aria-label="`Calificar con ${estrella} estrellas`"
                @mouseenter="hoverEstrella = estrella"
                @click="calificacionSeleccionada = estrella"
              >
                ★
              </button>
              <span class="ms-2 small fw-semibold" style="color: #4b3049">
                {{ calificacionSeleccionada }} / 5
              </span>
            </div>
          </div>

          <div class="col-12">
            <label class="form-label small fw-semibold mb-1">Comentario</label>
            <Textarea
              v-model="comentarioTexto"
              rows="3"
              :disabled="librosComprados.length === 0"
              placeholder="Escribe qué te pareció este libro..."
              class="w-100"
            />
          </div>

          <div class="col-12 d-flex justify-content-end">
            <Button
              label="Publicar opinión"
              icon="pi pi-send"
              :loading="enviando"
              :disabled="librosComprados.length === 0"
              class="text-white btn-publicar-pillomart"
              @click="enviarOpinion"
            />
          </div>
        </div>

        <div v-if="exitoMessage" class="alert alert-success mt-3 mb-0 py-2" role="alert">
          {{ exitoMessage }}
        </div>
        <div v-if="errorMessage" class="alert alert-danger mt-3 mb-0 py-2" role="alert">
          {{ errorMessage }}
        </div>
      </div>

      <!-- Barra de filtros: por libro, mejores calificados, peores calificados -->
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 py-3 search-bar-box"
      >
        <div class="d-flex flex-wrap gap-2 align-items-center">
          <Select
            v-model="libroFiltro"
            :options="opcionesLibrosFiltro"
            filter
            placeholder="Filtrar por libro"
            filterPlaceholder="Buscar libro..."
            class="filtro-select filtro-libro"
          />

          <Select
            v-model="ordenCalificacion"
            :options="opcionesOrden"
            optionLabel="label"
            optionValue="value"
            placeholder="Ordenar calificación"
            class="filtro-select filtro-orden"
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
          Mostrando <strong>{{ opinionesPaginadas.length }}</strong> de
          <strong>{{ opinionesFiltradas.length }}</strong> opinión(es)
        </small>
      </div>
    </div>

    <!-- Estado de carga -->
    <div v-if="loading" class="text-center py-5">
      <div class="spinner-border custom-spinner" role="status">
        <span class="visually-hidden">Cargando...</span>
      </div>
    </div>

    <!-- Listado paginado en cuadrícula responsiva -->
    <div v-else-if="opinionesPaginadas.length > 0">
      <div class="row g-3 g-md-4">
        <div
          v-for="(op, index) in opinionesPaginadas"
          :key="op.id ?? first + index"
          class="col-12 col-md-6 col-xl-4 d-flex"
        >
          <article class="opinion-card w-100 h-100 p-4 d-flex flex-column justify-content-between">
            <div>
              <div class="opinion-libro">Acerca de {{ obtenerNombreLibro(op) }}</div>
              <div class="opinion-editorial">de la editorial {{ obtenerNombreEditorial(op) }}</div>
              <div class="opinion-meta">
                de {{ obtenerNombreUsuario(op) }} {{ formatearFecha(op) }}
              </div>
              <div class="opinion-estrellas" :aria-label="`${obtenerEstrellas(op)} de 5 estrellas`">
                <span
                  v-for="n in 5"
                  :key="n"
                  class="estrella-item"
                  :class="{ 'estrella-llena': n <= obtenerEstrellas(op) }"
                >
                  ★
                </span>
              </div>
              <p class="opinion-comentario mb-0">{{ op.comentario }}</p>
            </div>
          </article>
        </div>
      </div>

      <Paginator
        v-model:first="first"
        v-model:rows="rows"
        :totalRecords="opinionesFiltradas.length"
        :rowsPerPageOptions="[6, 9, 12]"
        template="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
        class="mt-4"
      />
    </div>

    <!-- Sin resultados -->
    <div v-else class="card border-0 p-4 text-center text-muted">
      {{
        hayFiltrosActivos
          ? 'No hay opiniones que coincidan con los filtros seleccionados.'
          : 'Aún no hay opiniones registradas.'
      }}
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

.formulario-box {
  background-color: #ffffff;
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

.btn-publicar-pillomart {
  background-color: #4b3049 !important;
  border-color: #4b3049 !important;
  transition: background-color 0.2s ease;
}

.btn-publicar-pillomart:hover:not(:disabled) {
  background-color: #b08ead !important;
  border-color: #b08ead !important;
}

.estrellas-selector {
  padding-top: 2px;
}

.btn-estrella {
  background: transparent;
  border: none;
  font-size: 1.65rem;
  line-height: 1;
  color: #d5c6ce;
  cursor: pointer;
  padding: 0 2px;
  transition:
    transform 0.12s ease,
    color 0.12s ease;
}

.btn-estrella:hover:not(:disabled) {
  transform: scale(1.12);
}

.btn-estrella:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.btn-estrella.activa {
  color: #e5a919;
}

.opinion-card {
  background-color: #ffffff;
  border: 1px solid #e6dce3;
  border-top: 4px solid #4b3049;
  border-radius: 10px;
  box-shadow: 0 3px 10px rgba(75, 48, 73, 0.06);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease;
}

.opinion-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 18px rgba(75, 48, 73, 0.1);
  border-color: #d5c1d3;
}

.opinion-libro {
  font-size: 1.05rem;
  font-weight: 700;
  color: #4b3049;
}

.opinion-editorial {
  font-size: 0.92rem;
  color: #6c586a;
  margin-top: 2px;
}

.opinion-meta {
  font-size: 0.88rem;
  color: #5c4d5a;
  margin-top: 2px;
}

.opinion-estrellas {
  margin: 8px 0;
  font-size: 1.25rem;
  letter-spacing: 2px;
}

.estrella-item {
  color: #dcd0d7;
}

.estrella-llena {
  color: #e5a919;
}

.opinion-comentario {
  font-size: 0.98rem;
  color: #2b2126;
  white-space: pre-line;
}

.filtro-select {
  min-width: 210px;
}

.filtro-libro {
  min-width: 230px;
}

.filtro-orden {
  min-width: 250px;
}

:deep(.p-textarea) {
  background-color: #ffffff !important;
  color: #2b2126 !important;
  border: 1px solid #d5c6ce !important;
  border-radius: 8px;
}

:deep(.p-textarea::placeholder) {
  color: #6c586a !important;
  opacity: 1;
}

:deep(.p-textarea:enabled:hover) {
  border-color: #b08ead !important;
}

:deep(.p-textarea:enabled:focus) {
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
  border: 1px solid #e6dce3 !important;
  border-radius: 8px;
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

.custom-spinner {
  color: #b08ead;
}
</style>
