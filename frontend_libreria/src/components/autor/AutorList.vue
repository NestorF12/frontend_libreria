<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import type { Autor } from '@/models/autor'
import { useAuthStore } from '@/stores/index'

const ENDPOINT = 'autores'
const autores = ref<Autor[]>([])
const emit = defineEmits(['edit'])
const loading = ref<boolean>(true)
const errorMessage = ref<string | null>(null)
const authStore = useAuthStore()

// Por defecto en 'Italiana' (puedes cambiar a 'Todas' o elegir otra en el select)
const nacionalidadSeleccionada = ref<string>('Italiana')
const buscarAutor = ref<string>('')

const opcionesNacionalidad = computed<string[]>(() => {
  const base = ['Italiana', 'Boliviana', 'Argentina', 'Colombiana', 'Española', 'Peruana']
  const desdeAutores = autores.value
    .map((a) => (a.nacionalidad ?? '').trim())
    .filter((nac): nac is string => nac.length > 0)

  const unicos = new Set<string>(['Todas', ...base, ...desdeAutores])
  return Array.from(unicos)
})

// 1. Filtra primero por nacionalidad (ej. solo autores italianos)
const autoresPorNacionalidad = computed<Autor[]>(() => {
  const nac = nacionalidadSeleccionada.value.trim().toLowerCase()
  if (!nac || nac === 'todas') return autores.value

  return autores.value.filter((autor) => (autor.nacionalidad ?? '').trim().toLowerCase() === nac)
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

// 3. Detecta cuando se busca un nombre/apellido que no existe en esa nacionalidad
const autorNoEncontrado = computed<boolean>(() => {
  return buscarAutor.value.trim().length > 0 && autoresFiltrados.value.length === 0
})

function limpiarBusqueda() {
  buscarAutor.value = ''
}

function resetearFiltros() {
  nacionalidadSeleccionada.value = 'Todas'
  buscarAutor.value = ''
}

watch(nacionalidadSeleccionada, () => {
  buscarAutor.value = ''
})

async function obtenerLista() {
  try {
    loading.value = true
    errorMessage.value = null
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

      <!-- Barra de filtro por nacionalidad y buscador acotado -->
      <div
        class="d-flex flex-wrap justify-content-between align-items-center gap-2 px-4 py-3 border-bottom search-bar-box"
      >
        <div class="d-flex flex-wrap gap-2 flex-grow-1 align-items-center">
          <Select
            v-model="nacionalidadSeleccionada"
            :options="opcionesNacionalidad"
            filter
            placeholder="Nacionalidad"
            class="filtro-nacionalidad"
          />

          <div class="d-flex gap-2 flex-grow-1" style="max-width: 420px">
            <InputText
              v-model="buscarAutor"
              :placeholder="`Buscar autor (${nacionalidadSeleccionada}) por nombre o apellido...`"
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
            v-if="nacionalidadSeleccionada !== 'Todas' || buscarAutor"
            label="Mostrar todos"
            icon="pi pi-filter-slash"
            size="small"
            text
            class="btn-reset-filter"
            @click="resetearFiltros"
          />
        </div>

        <small class="text-muted">
          Mostrando <strong>{{ autoresFiltrados.length }}</strong> de
          <strong>{{ autoresPorNacionalidad.length }}</strong>
          {{ nacionalidadSeleccionada !== 'Todas' ? `(${nacionalidadSeleccionada})` : 'autor(es)' }}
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

        <div v-else class="w-100">
          <table class="table table-hover align-middle mb-0 custom-table">
            <thead>
              <tr>
                <th>N°</th>
                <th>Nombre</th>
                <th>Apellido</th>
                <th>Nacionalidad</th>
                <th v-if="authStore.isVendedor" class="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              <template v-if="autoresFiltrados && autoresFiltrados.length > 0">
                <tr v-for="(autor, index) in autoresFiltrados" :key="autor.id || index">
                  <td>{{ index + 1 }}</td>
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
                  <template v-else-if="nacionalidadSeleccionada !== 'Todas'">
                    No hay autores registrados con la nacionalidad "{{ nacionalidadSeleccionada }}".
                  </template>
                  <template v-else> No hay registros disponibles. </template>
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

.filtro-nacionalidad {
  min-width: 175px;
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

.btn-edit-icon {
  color: #4b3049 !important;
}

.btn-edit-icon:hover {
  background-color: #f4edf3 !important;
}
</style>
