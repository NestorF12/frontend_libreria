<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import http from '@/plugins/axios'
import AutorList from '@/components/autor/AutorList.vue'
import AutorForm from '@/components/autor/AutorForm.vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Select from 'primevue/select'
import { useAuthStore } from '@/stores/index'
import type { Autor } from '@/models/autor'

const ENDPOINT = 'autores'

const mostrarDialog = ref(false)
const autorListRef = ref<InstanceType<typeof AutorList> | null>(null)
const autorEdit = ref<Autor | null>(null)
const authStore = useAuthStore()

const autores = ref<Autor[]>([])
const nacionalidadFiltro = ref<string>('Italiana')
const autorSeleccionadoId = ref<number | undefined>(undefined)
const textoBusquedaAutor = ref<string>('')

const opcionesNacionalidad = computed<string[]>(() => {
  const base = ['Italiana', 'Boliviana', 'Argentina', 'Colombiana', 'Española', 'Peruana']
  const desdeLista = autores.value
    .map((a) => (a.nacionalidad ?? '').trim())
    .filter((nac): nac is string => nac.length > 0)

  const unicos = new Set<string>(['Todas', ...base, ...desdeLista])
  return Array.from(unicos)
})

const autoresPorNacionalidad = computed<Autor[]>(() => {
  const nac = nacionalidadFiltro.value.trim().toLowerCase()
  if (!nac || nac === 'todas') return autores.value

  return autores.value.filter((autor) => (autor.nacionalidad ?? '').trim().toLowerCase() === nac)
})

const autoresFiltrados = computed<Autor[]>(() => {
  const consulta = textoBusquedaAutor.value.trim().toLowerCase()
  if (!consulta) return autoresPorNacionalidad.value

  return autoresPorNacionalidad.value.filter((autor) => {
    const nombreCompleto = `${autor.nombre ?? ''} ${autor.apellido ?? ''}`.trim().toLowerCase()
    return nombreCompleto.includes(consulta)
  })
})

const autorNoEncontrado = computed<boolean>(() => {
  return textoBusquedaAutor.value.trim().length > 0 && autoresFiltrados.value.length === 0
})

function onFilterAutor(event: { value?: string }) {
  textoBusquedaAutor.value = event?.value ?? ''
}

function limpiarFiltrosAutor() {
  nacionalidadFiltro.value = 'Todas'
  autorSeleccionadoId.value = undefined
  textoBusquedaAutor.value = ''
}

watch(nacionalidadFiltro, () => {
  textoBusquedaAutor.value = ''
  if (autorSeleccionadoId.value !== undefined) {
    const siguePresente = autoresPorNacionalidad.value.some(
      (a) => a.id === autorSeleccionadoId.value,
    )
    if (!siguePresente) {
      autorSeleccionadoId.value = undefined
    }
  }
})

async function cargarAutores() {
  try {
    const res = await http.get(ENDPOINT)
    const raw = res.data
    if (Array.isArray(raw)) {
      autores.value = raw as Autor[]
    } else if (raw && typeof raw === 'object' && 'data' in raw && Array.isArray(raw.data)) {
      autores.value = raw.data as Autor[]
    } else {
      autores.value = []
    }
  } catch (error) {
    console.error('Error al cargar autores en la vista:', error)
  }
}

function handleCreate() {
  if (!authStore.isVendedor) return
  autorEdit.value = null
  mostrarDialog.value = true
}

function handleEdit(autor: Autor) {
  if (!authStore.isVendedor) return
  autorEdit.value = autor
  mostrarDialog.value = true
}

function handleCloseDialog() {
  mostrarDialog.value = false
  autorEdit.value = null
}

async function handleGuardar() {
  mostrarDialog.value = false
  autorEdit.value = null
  await cargarAutores()
  autorListRef.value?.obtenerLista()
}

onMounted(() => {
  cargarAutores()
})

defineExpose({
  autoresFiltrados,
  autorNoEncontrado,
  nacionalidadFiltro,
  cargarAutores,
})
</script>

<template>
  <div>
    <!-- 1. Franja de título compacta -->
    <section class="breadcrumb_part mb-4" style="height: auto; min-height: unset; padding: 30px 0">
      <div class="container-fluid px-0">
        <div class="row">
          <div class="col-lg-12">
            <div class="breadcrumb_iner" style="height: auto; min-height: unset; padding: 0">
              <h2 class="mb-0">Autores</h2>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. Contenedor principal con ancho completo -->
    <section class="product_list pb-5">
      <div class="container-fluid px-0">
        <!-- Fila 1: Cabecera y botón Nuevo Autor alineado arriba (solo vendedor) -->
        <div class="row mb-4">
          <div
            class="col-12 d-flex justify-content-between align-items-center bg-white p-3 rounded shadow-sm"
          >
            <h4 class="m-0 fw-bold" style="color: #4b3049">
              {{ authStore.isVendedor ? 'Gestión de Autores' : 'Directorio de Autores' }}
            </h4>

            <Button
              v-if="authStore.isVendedor"
              label="Nuevo Autor"
              icon="pi pi-plus"
              class="text-white px-4 py-2 btn-custom-pillomart"
              @click="handleCreate"
            />
          </div>
        </div>

        <!-- Fila 2: Tabla de registros por debajo a ancho completo (sin scroll) -->
        <div class="row">
          <div class="col-12">
            <div class="card border-0 shadow-sm p-4 bg-white rounded">
              <div
                class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3 pb-2 border-bottom"
              >
                <h5 class="fw-bold m-0" style="color: #4b3049">Lista de Registros</h5>

                <div class="d-flex flex-wrap align-items-center gap-2">
                  <Select
                    v-model="nacionalidadFiltro"
                    :options="opcionesNacionalidad"
                    filter
                    placeholder="Nacionalidad"
                    class="filtro-nacionalidad"
                  />

                  <Select
                    v-model="autorSeleccionadoId"
                    :options="autoresPorNacionalidad"
                    optionLabel="nombre"
                    optionValue="id"
                    filter
                    :filterFields="['nombre', 'apellido']"
                    :placeholder="`Buscar autor (${nacionalidadFiltro})...`"
                    filterPlaceholder="Escribir nombre o apellido..."
                    class="buscador-autor"
                    @filter="onFilterAutor"
                  >
                    <template #option="{ option }">
                      <span>{{ option.nombre }} {{ option.apellido }}</span>
                    </template>

                    <template #value="{ value, placeholder }">
                      <span v-if="value">
                        {{
                          (() => {
                            const found = autoresPorNacionalidad.find((a) => a.id === value)
                            return found ? `${found.nombre} ${found.apellido}` : value
                          })()
                        }}
                      </span>
                      <span v-else>{{ placeholder }}</span>
                    </template>

                    <template #emptyfilter>
                      <div class="p-2 text-danger small fw-semibold">Autor no encontrado</div>
                    </template>

                    <template #empty>
                      <div class="p-2 text-muted small">
                        No hay autores con la nacionalidad {{ nacionalidadFiltro }}.
                      </div>
                    </template>
                  </Select>

                  <Button
                    type="button"
                    label="Limpiar"
                    icon="pi pi-filter-slash"
                    size="small"
                    text
                    @click="limpiarFiltrosAutor"
                  />
                </div>
              </div>

              <div v-if="autorNoEncontrado" class="alert alert-warning py-2 px-3 mb-3" role="alert">
                Autor no encontrado
              </div>

              <!-- Componente Lista con todo el ancho disponible -->
              <div class="table-wrapper">
                <AutorList ref="autorListRef" @edit="handleEdit" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Diálogo / Modal para Crear y Editar (solo vendedor) -->
    <Dialog
      v-if="authStore.isVendedor"
      v-model:visible="mostrarDialog"
      :header="autorEdit ? 'Editar Autor' : 'Crear Nuevo Autor'"
      :style="{ width: '50vw' }"
      :breakpoints="{ '960px': '75vw', '641px': '95vw' }"
      modal
    >
      <AutorForm :autorEdit="autorEdit" @saved="handleGuardar" @close="handleCloseDialog" />
    </Dialog>
  </div>
</template>

<style scoped>
.btn-custom-pillomart {
  background-color: #b08ead !important;
  border-color: #b08ead !important;
  transition: background-color 0.3s ease;
}

.btn-custom-pillomart:hover {
  background-color: #4b3049 !important;
  border-color: #4b3049 !important;
}

.filtro-nacionalidad {
  min-width: 170px;
}

.buscador-autor {
  min-width: 240px;
}

:deep(.p-select) {
  background-color: #ffffff;
  color: #2b2126;
  border: 1px solid #d5c6ce;
  border-radius: 8px;
}

:deep(.p-select:not(.p-disabled):hover) {
  border-color: #8c5872;
}

:deep(.p-select.p-focus),
:deep(.p-select.p-open) {
  border-color: #532a3e;
  box-shadow: 0 0 0 0.18rem rgba(83, 42, 62, 0.18);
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
  background-color: #f5ebf0;
  color: #4a2538;
}

:deep(.p-select-option.p-select-option-selected) {
  background-color: #532a3e;
  color: #ffffff;
}

:deep(.p-button.p-button-text) {
  color: #4b3049;
}

:deep(.p-button.p-button-text:not(:disabled):hover) {
  background-color: #f5ebf0;
  color: #351827;
}

.table-wrapper :deep(.p-datatable-wrapper) {
  overflow-x: visible !important;
}

.table-wrapper :deep(table) {
  width: 100% !important;
  table-layout: auto;
}
</style>
