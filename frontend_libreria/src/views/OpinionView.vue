<script setup lang="ts">
import OpinionList from '@/components/opinion/OpinionList.vue'
import OpinionForm from '@/components/opinion/OpinionForm.vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import { ref } from 'vue'
import { useAuthStore } from '@/stores/index'
import type { Opinion } from '@/models/opinion'

const mostrarDialog = ref(false)
const opinionListRef = ref<InstanceType<typeof OpinionList> | null>(null)
const opinionEdit = ref<Opinion | null>(null)
const authStore = useAuthStore()

function handleCreate() {
  if (!authStore.token || !authStore.isComprador) return
  opinionEdit.value = null
  mostrarDialog.value = true
}

function handleEdit(opinion: Opinion) {
  if (!authStore.token) return
  opinionEdit.value = opinion
  mostrarDialog.value = true
}

function handleCloseDialog() {
  mostrarDialog.value = false
  opinionEdit.value = null
}

function handleGuardar() {
  mostrarDialog.value = false
  opinionEdit.value = null
  opinionListRef.value?.cargarDatos()
}
</script>

<template>
  <div>
    <!-- 1. Franja de título compacta -->
    <section class="breadcrumb_part mb-4" style="height: auto; min-height: unset; padding: 30px 0">
      <div class="container-fluid px-0">
        <div class="row">
          <div class="col-lg-12">
            <div class="breadcrumb_iner" style="height: auto; min-height: unset; padding: 0">
              <h2 class="mb-0">Opiniones</h2>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. Contenedor principal con ancho completo -->
    <section class="product_list pb-5">
      <div class="container-fluid px-0">
        <!-- Fila 1: Cabecera y botón Nueva Opinión (solo comprador) -->
        <div class="row mb-4">
          <div
            class="col-12 d-flex justify-content-between align-items-center bg-white p-3 rounded shadow-sm"
          >
            <h4 class="m-0 fw-bold" style="color: #4b3049">
              {{ authStore.isVendedor ? 'Gestión de Opiniones' : 'Opiniones de Lectores' }}
            </h4>

            <Button
              v-if="authStore.token && authStore.isComprador"
              label="Nueva Opinión"
              icon="pi pi-plus"
              class="text-white px-4 py-2 btn-custom-pillomart"
              @click="handleCreate"
            />
          </div>
        </div>

        <!-- Fila 2: Listado de registros por debajo a ancho completo -->
        <div class="row">
          <div class="col-12">
            <div class="card border-0 shadow-sm p-4 bg-white rounded">
              <div
                class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom"
              >
                <h5 class="fw-bold m-0" style="color: #4b3049">Lista de Registros</h5>
              </div>

              <div class="table-wrapper">
                <OpinionList ref="opinionListRef" @edit="handleEdit" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Diálogo / Modal para Crear y Editar -->
    <Dialog
      v-if="authStore.token"
      v-model:visible="mostrarDialog"
      :header="opinionEdit ? 'Editar Opinión' : 'Crear Nueva Opinión'"
      :style="{ width: '50vw' }"
      :breakpoints="{ '960px': '75vw', '641px': '95vw' }"
      modal
    >
      <OpinionForm :opinionEdit="opinionEdit" @saved="handleGuardar" @close="handleCloseDialog" />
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

.table-wrapper :deep(.p-datatable-wrapper) {
  overflow-x: visible !important;
}

.table-wrapper :deep(table) {
  width: 100% !important;
  table-layout: auto;
}
</style>
