import { ref, computed, watch } from 'vue'
import { defineStore } from 'pinia'
import http from '@/plugins/axios'
import type { Libro } from '@/models/libro'
import { useAuthStore, useLibroStore } from '@/stores/index'

export interface EditorialCarrito {
  id: number
  nombre: string
}

export interface ItemCarrito {
  libro: Libro
  cantidad: number
  editorialId: number | null
  editorialNombre: string | null
}

const STORAGE_KEY = 'magnabooks_carrito'

function obtenerEditorialesDeLibro(libro: Libro): EditorialCarrito[] {
  const raw = (libro as Libro & { editoriales?: Array<EditorialCarrito | number> }).editoriales
  if (!Array.isArray(raw)) return []

  return raw
    .map((ed, idx): EditorialCarrito | null => {
      if (typeof ed === 'object' && ed !== null && typeof ed.id === 'number') {
        return {
          id: ed.id,
          nombre: ed.nombre?.trim() || `Editorial #${ed.id}`,
        }
      }
      if (typeof ed === 'number') {
        return {
          id: ed,
          nombre: `Editorial #${ed}`,
        }
      }
      return {
        id: -(idx + 1),
        nombre: `Editorial ${idx + 1}`,
      }
    })
    .filter((item): item is EditorialCarrito => item !== null)
}

export const useCarritoStore = defineStore('carrito', () => {
  const authStore = useAuthStore()
  const libroStore = useLibroStore()

  const items = ref<ItemCarrito[]>(cargarDesdeStorage())
  const loading = ref(false)
  const errorMessage = ref<string | null>(null)

  function cargarDesdeStorage(): ItemCarrito[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      if (!Array.isArray(parsed)) return []
      return parsed.map((item: ItemCarrito) => ({
        libro: item.libro,
        cantidad: Number(item.cantidad ?? 1),
        editorialId: item.editorialId ?? null,
        editorialNombre: item.editorialNombre ?? null,
      }))
    } catch {
      return []
    }
  }

  watch(
    items,
    (nuevoValor) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nuevoValor))
    },
    { deep: true },
  )

  const cantidadTotal = computed(() => items.value.reduce((acc, item) => acc + item.cantidad, 0))

  const totalPagar = computed(() =>
    items.value.reduce((acc, item) => acc + Number(item.libro.precio ?? 0) * item.cantidad, 0),
  )

  function obtenerStockActual(libro: Libro): number {
    if (typeof libro.id === 'number') {
      const enStore = libroStore.getLibroPorId(libro.id)
      if (enStore !== undefined) {
        return Math.max(0, Number(enStore.stock ?? 0))
      }
    }
    return Math.max(0, Number(libro.stock ?? 0))
  }

  function cantidadEnCarritoDeLibro(libroId: number): number {
    return items.value
      .filter((i) => i.libro.id === libroId)
      .reduce((acc, item) => acc + item.cantidad, 0)
  }

  function agregarLibro(
    libro: Libro,
    cantidad = 1,
    editorialSeleccionada?: EditorialCarrito | null,
  ) {
    if (!libro?.id) return
    const stockDisponible = obtenerStockActual(libro)
    if (stockDisponible <= 0) {
      errorMessage.value = `Libro agotado: "${libro.titulo}" no tiene stock disponible.`
      return
    }

    const yaEnCarrito = cantidadEnCarritoDeLibro(libro.id)
    const restanteStock = Math.max(0, stockDisponible - yaEnCarrito)
    if (restanteStock <= 0) {
      errorMessage.value = `Ya alcanzaste el stock máximo disponible (${stockDisponible}) para "${libro.titulo}".`
      return
    }

    const editoriales = obtenerEditorialesDeLibro(libro)
    const elegida = editorialSeleccionada ?? (editoriales.length > 0 ? editoriales[0] : null)

    const editorialId = elegida ? elegida.id : null
    const editorialNombre = elegida ? elegida.nombre : 'Sin editorial'

    errorMessage.value = null
    const existente = items.value.find(
      (i) => i.libro.id === libro.id && i.editorialId === editorialId,
    )

    const cantidadAAgregar = Math.min(cantidad, restanteStock)
    if (existente) {
      existente.cantidad += cantidadAAgregar
      existente.editorialNombre = editorialNombre
    } else {
      items.value.push({
        libro: { ...libro, stock: stockDisponible },
        cantidad: cantidadAAgregar,
        editorialId,
        editorialNombre,
      })
    }
  }

  function cambiarEditorial(
    libroId: number,
    editorialIdAnterior: number | null,
    nuevaEditorialId: number | null,
  ) {
    const idx = items.value.findIndex(
      (i) => i.libro.id === libroId && i.editorialId === editorialIdAnterior,
    )
    if (idx === -1) return

    const item = items.value[idx]
    if (!item) return

    const editoriales = obtenerEditorialesDeLibro(item.libro)
    const nuevaEd = editoriales.find((e) => e.id === nuevaEditorialId) ?? null
    const nuevoNombre = nuevaEd ? nuevaEd.nombre : 'Sin editorial'

    const duplicadoIdx = items.value.findIndex(
      (other, i) =>
        i !== idx && other.libro.id === libroId && other.editorialId === nuevaEditorialId,
    )

    if (duplicadoIdx !== -1) {
      const duplicado = items.value[duplicadoIdx]!
      const stockDisponible = obtenerStockActual(item.libro)
      const otrosLibrosCantidad = items.value
        .filter((_, i) => i !== idx && i !== duplicadoIdx && items.value[i]?.libro.id === libroId)
        .reduce((acc, entry) => acc + entry.cantidad, 0)
      const maxPermitido = Math.max(0, stockDisponible - otrosLibrosCantidad)

      duplicado.cantidad = Math.min(maxPermitido, duplicado.cantidad + item.cantidad)
      duplicado.editorialNombre = nuevoNombre
      items.value.splice(idx, 1)
      return
    }

    item.editorialId = nuevaEditorialId
    item.editorialNombre = nuevoNombre
  }

  function actualizarCantidad(
    libroId: number,
    cantidad: number,
    editorialId: number | null = null,
  ) {
    const idx = items.value.findIndex(
      (i) => i.libro.id === libroId && (editorialId === null || i.editorialId === editorialId),
    )
    if (idx === -1) return

    if (cantidad <= 0) {
      items.value.splice(idx, 1)
      return
    }

    const item = items.value[idx]
    if (!item) return

    const stockDisponible = obtenerStockActual(item.libro)
    if (stockDisponible <= 0) {
      errorMessage.value = `Libro agotado: "${item.libro.titulo}" no tiene stock disponible.`
      items.value.splice(idx, 1)
      return
    }

    const otrasLineasMismoLibro = items.value
      .filter((_, i) => i !== idx && items.value[i]?.libro.id === libroId)
      .reduce((acc, entry) => acc + entry.cantidad, 0)

    const maxParaEstaLinea = Math.max(0, stockDisponible - otrasLineasMismoLibro)
    item.cantidad = Math.min(cantidad, maxParaEstaLinea)
  }

  function quitarLibro(libroId: number, editorialId?: number | null) {
    if (editorialId === undefined) {
      items.value = items.value.filter((i) => i.libro.id !== libroId)
      return
    }
    items.value = items.value.filter(
      (i) => !(i.libro.id === libroId && i.editorialId === editorialId),
    )
  }

  function limpiarCarrito() {
    items.value = []
    localStorage.removeItem(STORAGE_KEY)
  }

  async function confirmarCompra(endpointVentas = 'ventas') {
    if (items.value.length === 0) return

    const usuarioId = authStore.user?.id
    if (!usuarioId) {
      errorMessage.value = 'No se pudo identificar al usuario autenticado.'
      throw new Error(errorMessage.value)
    }

    // Validar stock total por libro sumando todas las editoriales elegidas del mismo libro
    const totalesPorLibro = new Map<
      number,
      { titulo: string; cantidad: number; disponible: number }
    >()
    for (const item of items.value) {
      if (typeof item.libro.id !== 'number') continue
      const disponible = obtenerStockActual(item.libro)
      const prev = totalesPorLibro.get(item.libro.id)
      const acumulada = (prev?.cantidad ?? 0) + item.cantidad
      totalesPorLibro.set(item.libro.id, {
        titulo: item.libro.titulo,
        cantidad: acumulada,
        disponible,
      })
    }

    for (const [, info] of totalesPorLibro) {
      if (info.disponible <= 0) {
        errorMessage.value = `Libro agotado: "${info.titulo}" ya no tiene stock disponible.`
        throw new Error(errorMessage.value)
      }
      if (info.cantidad > info.disponible) {
        errorMessage.value = `Solo quedan ${info.disponible} unidad(es) de "${info.titulo}".`
        throw new Error(errorMessage.value)
      }
    }

    try {
      loading.value = true
      errorMessage.value = null

      const detallesPayload = items.value
        .filter(
          (item): item is ItemCarrito & { libro: Libro & { id: number } } =>
            typeof item.libro.id === 'number',
        )
        .map((item) => ({
          libroId: item.libro.id,
          cantidad: item.cantidad,
        }))

      const payload = {
        usuarioId: Number(usuarioId),
        detalles: detallesPayload,
      }

      const response = await http.post(endpointVentas, payload)
      limpiarCarrito()
      await libroStore.refrescarStockTrasCompra(detallesPayload)
      return response.data
    } catch (error: unknown) {
      const axiosError = error as { response?: { data?: { message?: string | string[] } } }
      const backendMessage = axiosError?.response?.data?.message

      if (Array.isArray(backendMessage)) {
        errorMessage.value = backendMessage.join(', ')
      } else if (typeof backendMessage === 'string') {
        errorMessage.value = backendMessage
      } else if (error instanceof Error) {
        errorMessage.value = error.message
      } else {
        errorMessage.value = 'No se pudo completar la compra.'
      }

      throw error
    } finally {
      loading.value = false
    }
  }

  return {
    items,
    loading,
    errorMessage,
    cantidadTotal,
    totalPagar,
    agregarLibro,
    cambiarEditorial,
    actualizarCantidad,
    quitarLibro,
    limpiarCarrito,
    confirmarCompra,
  }
})
