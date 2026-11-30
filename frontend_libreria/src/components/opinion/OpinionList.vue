<script setup lang="ts">
import { ref, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import type { Opinion } from '@/models/opinion'
import { useAuthStore } from '@/stores/index'
import { useBuscador } from '@/composables/useBuscador'

const ENDPOINT = 'opiniones'
const opiniones = ref<Opinion[]>([])
const emit = defineEmits(['edit'])
const loading = ref<boolean>(true)
const errorMessage = ref<string | null>(null)
const authStore = useAuthStore()

function nombreUsuario(op: Opinion): string {
  if (op.usuario) {
    const completo = `${op.usuario.nombre ?? ''} ${op.usuario.apellido ?? ''}`.trim()
    return completo || op.usuario.correo || op.usuario.email || `Usuario #${op.usuarioId}`
  }
  return op.usuarioId ? `Usuario #${op.usuarioId}` : 'Anónimo'
}

function nombreLibro(op: Opinion): string {
  return op.libro?.titulo || (op.libroId ? `Libro #${op.libroId}` : 'Sin libro')
}

function nombreEditorial(op: Opinion): string {
  return op.editorial?.nombre || (op.editorialId ? `Editorial #${op.editorialId}` : 'Sin editorial')
}

function puedeGestionar(op: Opinion): boolean {
  if (!authStore.token) return false
  if (authStore.isVendedor) return true
  return Number(authStore.user?.id) === Number(op.usuario?.id ?? op.usuarioId)
}

const {
  termino: buscarOpinion,
  itemsFiltrados: opinionesFiltradas,
  limpiarBusqueda: limpiarOpinion,
} = useBuscador(opiniones, (op) => [
  op.comentario,
  op.calificacion,
  nombreUsuario(op),
  nombreLibro(op),
  nombreEditorial(op),
])

async function obtenerLista() {
  try {
    loading.value = true
    errorMessage.value = null
    const response = await http.get(ENDPOINT)
    if (Array.isArray(response.data)) {
      opiniones.value = response.data
    } else if (response.data && Array.isArray(response.data.data)) {
      opiniones.value = response.data.data
    } else {
      opiniones.value = []
    }
  } catch (error) {
    console.error('Error al obtener la lista de opiniones:', error)
    errorMessage.value = 'No se pudo conectar con el servidor.'
  } finally {
    loading.value = false
  }
}

function emitirEdicion(opinion: Opinion) {
  if (!puedeGestionar(opinion)) return
  emit('edit', opinion)
}

async function eliminar(opinion: Opinion) {
  if (!puedeGestionar(opinion) || !opinion.id) return
  if (confirm('¿Está seguro que desea eliminar el registro?')) {
    try {
      await http.delete(`${ENDPOINT}/${opinion.id}`)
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
        <span class="fw-bold">Opiniones</span>
        <Button
          label="Actualizar lista de opiniones"
          icon="pi pi-refresh"
          size="small"
          class="text-white btn-refresh-pillomart"
          @click="obtenerLista"
        />
      </div>

      <!-- Barra de búsqueda -->
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 py-3 border-bottom search-bar-box"
      >
        <div class="d-flex gap-2 flex-grow-1" style="max-width: 500px">
          <InputText
            v-model="buscarOpinion"
            placeholder="Buscar por libro, editorial, usuario o comentario..."
            class="w-100"
          />
          <Button
            v-if="buscarOpinion"
            icon="pi pi-times"
            severity="secondary"
            outlined
            aria-label="Limpiar búsqueda"
            @click="limpiarOpinion"
          />
        </div>

        <small class="text-muted">
          Mostrando <strong>{{ opinionesFiltradas.length }}</strong> de
          <strong>{{ opiniones.length }}</strong> opinión(es)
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

        <div v-else class="w-100">
          <table class="table table-hover align-middle mb-0 custom-table">
            <thead>
              <tr>
                <th>N°</th>
                <th>Libro</th>
                <th>Editorial</th>
                <th>Usuario</th>
                <th>Calificación</th>
                <th>Comentario</th>
                <th v-if="authStore.token" class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <template v-if="opinionesFiltradas && opinionesFiltradas.length > 0">
                <tr v-for="(opinion, index) in opinionesFiltradas" :key="opinion.id || index">
                  <td>{{ index + 1 }}</td>
                  <td class="fw-bold" style="color: #4b3049">{{ nombreLibro(opinion) }}</td>
                  <td>{{ nombreEditorial(opinion) }}</td>
                  <td>{{ nombreUsuario(opinion) }}</td>
                  <td>
                    <span
                      v-if="opinion.calificacion"
                      class="badge text-white"
                      style="background-color: #4b3049 !important"
                    >
                      {{ opinion.calificacion }} / 5
                    </span>
                    <span v-else class="text-muted">Sin calificar</span>
                  </td>
                  <td>{{ opinion.comentario }}</td>
                  <td v-if="authStore.token" class="text-center text-nowrap">
                    <template v-if="puedeGestionar(opinion)">
                      <Button
                        icon="pi pi-pencil"
                        aria-label="Editar"
                        text
                        class="btn-edit-icon"
                        @click="emitirEdicion(opinion)"
                      />
                      <Button
                        icon="pi pi-trash"
                        aria-label="Eliminar"
                        text
                        severity="danger"
                        @click="eliminar(opinion)"
                      />
                    </template>
                  </td>
                </tr>
              </template>
              <tr v-else>
                <td :colspan="authStore.token ? 7 : 6" class="text-center text-muted py-4">
                  {{
                    buscarOpinion
                      ? `No se encontraron opiniones que coincidan con "${buscarOpinion}".`
                      : 'No hay registros disponibles.'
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

.btn-edit-icon {
  color: #4b3049 !important;
}

.btn-edit-icon:hover {
  background-color: #f4edf3 !important;
}
</style>
