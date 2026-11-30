import { defineStore } from 'pinia'
import http from '@/plugins/axios'

export interface LibroItem {
  id: number
  titulo: string
  isbn?: string | null
  portada?: string | null
  precio: number | string
  stock: number
  autorId?: number | null
  categoriaId?: number | null
  autor?: { id: number; nombre?: string } | null
  categoria?: { id: number; nombre?: string } | null
  editoriales?: Array<{ id: number; nombre?: string }>
  [key: string]: unknown
}

export const useLibroStore = defineStore('libro', {
  state: () => ({
    libros: [] as LibroItem[],
    loading: false,
    error: null as string | null,
  }),

  getters: {
    getLibroPorId: (state) => {
      return (id: number): LibroItem | undefined =>
        state.libros.find((libro) => Number(libro.id) === Number(id))
    },
    stockDeLibro: (state) => {
      return (id: number): number => {
        const libro = state.libros.find((item) => Number(item.id) === Number(id))
        return libro ? Math.max(0, Number(libro.stock ?? 0)) : 0
      }
    },
    estaAgotado: () => {
      return (libro: Pick<LibroItem, 'stock'> | undefined | null): boolean => {
        if (!libro) return true
        return Number(libro.stock ?? 0) <= 0
      }
    },
  },

  actions: {
    async fetchLibros(): Promise<LibroItem[]> {
      this.loading = true
      this.error = null
      try {
        const response = await http.get('libros')
        const data = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.data)
            ? response.data.data
            : []
        this.libros = data as LibroItem[]
        return this.libros
      } catch (err: unknown) {
        this.error = 'No se pudieron cargar los libros'
        throw err
      } finally {
        this.loading = false
      }
    },

    descontarStockLocal(libroId: number, cantidad: number) {
      const libro = this.libros.find((item) => Number(item.id) === Number(libroId))
      if (!libro) return
      const actual = Number(libro.stock ?? 0)
      libro.stock = Math.max(0, actual - Number(cantidad))
    },

    async refrescarStockTrasCompra(itemsComprados?: Array<{ libroId: number; cantidad: number }>) {
      if (itemsComprados && itemsComprados.length > 0) {
        for (const item of itemsComprados) {
          this.descontarStockLocal(item.libroId, item.cantidad)
        }
      }
      await this.fetchLibros()
    },
  },
})

export default useLibroStore
