<script setup lang="ts">
import { ref, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import type { Editorial } from '@/models/editorial'
import { useAuthStore } from '@/stores/index'
import { useBuscador } from '@/composables/useBuscador'

const ENDPOINT = 'editoriales'
const editoriales = ref<Editorial[]>([])
const emit = defineEmits(['edit'])
const loading = ref<boolean>(true)
const errorMessage = ref<string | null>(null)
const authStore = useAuthStore()

const {
  termino: buscarEditorial,
  itemsFiltrados: editorialesFiltradas,
  limpiarBusqueda: limpiarEditorial,
} = useBuscador(editoriales, (editorial) => [
  editorial.nombre,
  editorial.ciudad,
  editorial.pais,
  editorial.direccion,
  editorial.telefono,
  editorial.correo,
])

async function obtenerLista() {
  try {
    loading.value = true
    errorMessage.value = null
    const response = await http.get(ENDPOINT)
    if (Array.isArray(response.data)) {
      editoriales.value = response.data
    } else if (response.data && Array.isArray(response.data.data)) {
      editoriales.value = response.data.data
    } else {
      editoriales.value = []
    }
  } catch (error) {
    console.error('Error al obtener la lista de editoriales:', error)
    errorMessage.value = 'No se pudo conectar con el servidor.'
  } finally {
    loading.value = false
  }
}

function emitirEdicion(editorial: Editorial) {
  if (!authStore.isVendedor) return
  emit('edit', editorial)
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
        <span class="fw-bold">Editoriales</span>
        <Button
          label="Actualizar lista de editoriales"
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
            v-model="buscarEditorial"
            placeholder="Buscar por nombre, ciudad, país o correo..."
            class="w-100"
          />
          <Button
            v-if="buscarEditorial"
            icon="pi pi-times"
            severity="secondary"
            outlined
            aria-label="Limpiar búsqueda"
            @click="limpiarEditorial"
          />
        </div>

        <small class="text-muted">
          Mostrando <strong>{{ editorialesFiltradas.length }}</strong> de
          <strong>{{ editoriales.length }}</strong> editorial(es)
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
                <th>Nombre</th>
                <th>Ciudad</th>
                <th>País</th>
                <th>Dirección</th>
                <th>Teléfono</th>
                <th>Correo</th>
                <th v-if="authStore.isVendedor" class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <template v-if="editorialesFiltradas && editorialesFiltradas.length > 0">
                <tr v-for="(editorial, index) in editorialesFiltradas" :key="editorial.id || index">
                  <td>{{ index + 1 }}</td>
                  <td class="fw-bold" style="color: #4b3049">{{ editorial.nombre }}</td>
                  <td>{{ editorial.ciudad || 'Sin especificar' }}</td>
                  <td>{{ editorial.pais || 'Sin especificar' }}</td>
                  <td>{{ editorial.direccion || 'Sin especificar' }}</td>
                  <td>{{ editorial.telefono || 'Sin especificar' }}</td>
                  <td>{{ editorial.correo || 'Sin especificar' }}</td>
                  <td v-if="authStore.isVendedor" class="text-center text-nowrap">
                    <Button
                      icon="pi pi-pencil"
                      aria-label="Editar"
                      text
                      class="btn-edit-icon"
                      @click="emitirEdicion(editorial)"
                    />
                    <Button
                      icon="pi pi-trash"
                      aria-label="Eliminar"
                      text
                      severity="danger"
                      @click="editorial.id && eliminar(editorial.id)"
                    />
                  </td>
                </tr>
              </template>
              <tr v-else>
                <td :colspan="authStore.isVendedor ? 8 : 7" class="text-center text-muted py-4">
                  {{
                    buscarEditorial
                      ? `No se encontraron editoriales que coincidan con "${buscarEditorial}".`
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
