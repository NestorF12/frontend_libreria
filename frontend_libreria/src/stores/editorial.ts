import { defineStore } from 'pinia'
import http from '@/plugins/axios'

export interface Editorial {
  id: number
  nombre: string
  pais?: string
}

export interface CrearEditorialPayload {
  nombre: string
  pais?: string
}

export const useEditorialStore = defineStore('editorial', {
  state: () => ({
    editoriales: [] as Editorial[],
    cargando: false,
    error: '' as string,
  }),

  actions: {
    async fetchEditoriales() {
      this.cargando = true
      this.error = ''
      try {
        const { data } = await http.get('editoriales')
        this.editoriales = Array.isArray(data) ? data : (data.data ?? [])
      } catch {
        this.error = 'No se pudieron cargar las editoriales.'
      } finally {
        this.cargando = false
      }
    },

    async crearEditorial(payload: CrearEditorialPayload) {
      this.error = ''
      const { data } = await http.post('editoriales', payload)
      await this.fetchEditoriales()
      return data?.data ?? data
    },

    async actualizarEditorial(id: number, payload: Partial<CrearEditorialPayload>) {
      this.error = ''
      const { data } = await http.patch(`editoriales/${id}`, payload)
      await this.fetchEditoriales()
      return data?.data ?? data
    },

    async eliminarEditorial(id: number) {
      this.error = ''
      await http.delete(`editoriales/${id}`)
      this.editoriales = this.editoriales.filter((e) => e.id !== id)
    },
  },
})

export default useEditorialStore
