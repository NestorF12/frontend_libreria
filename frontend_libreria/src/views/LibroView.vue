<script setup lang="ts">
import LibroList from '@/components/libro/LibroList.vue'
import LibroForm from '@/components/libro/LibroForm.vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import { ref, watch } from 'vue'
import { useAuthStore, useLibroStore } from '@/stores/index'
import { useCarritoStore } from '@/stores/carrito'
import type { Libro } from '@/models/libro'

const mostrarDialog = ref(false)
const libroListRef = ref<any | null>(null)
const libroEdit = ref<any>(null)
const avisoStock = ref<string | null>(null)

const authStore = useAuthStore()
const carritoStore = useCarritoStore()
const libroStore = useLibroStore()

function handleAddToCart(libro: Libro) {
  avisoStock.value = null
  const disponible = Number(libro.stock ?? 0)
  if (disponible <= 0) {
    avisoStock.value = `Libro agotado: "${libro.titulo}" no tiene stock disponible.`
    return
  }

  carritoStore.agregarLibro(libro, 1)
  if (carritoStore.errorMessage) {
    avisoStock.value = carritoStore.errorMessage
  }
}

function handleCreate() {
  if (!authStore.isVendedor) return
  libroEdit.value = null
  mostrarDialog.value = true
}

function handleEdit(libro: any) {
  if (!authStore.isVendedor) return
  libroEdit.value = libro
  mostrarDialog.value = true
}

function handleCloseDialog() {
  mostrarDialog.value = false
  libroEdit.value = null
}

async function handleGuardar() {
  mostrarDialog.value = false
  libroEdit.value = null
  libroListRef.value?.obtenerLista?.()
  await libroStore.fetchLibros()
}

watch(
  () => carritoStore.cantidadTotal,
  () => {
    libroListRef.value?.obtenerLista?.()
  },
)
</script>

<template>
  <div>
    <!-- 1. Franja de título compacta -->
    <section class="breadcrumb_part mb-4" style="height: auto; min-height: unset; padding: 30px 0">
      <div class="catalogo-wide-container mx-auto px-2 px-md-3">
        <div class="row">
          <div class="col-lg-12">
            <div class="breadcrumb_iner" style="height: auto; min-height: unset; padding: 0">
              <h2 class="mb-0">Libros</h2>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. Contenedor principal ampliado -->
    <section class="product_list pb-5">
      <div class="catalogo-wide-container mx-auto px-2 px-md-3">
        <!-- Fila 1: Cabecera de catálogo y botón Nuevo Libro (solo vendedor) -->
        <div class="row mb-4">
          <div
            class="col-12 d-flex justify-content-between align-items-center bg-white p-3 rounded shadow-sm"
          >
            <h4 class="m-0 fw-bold" style="color: #4b3049">
              {{ authStore.isVendedor ? 'Gestión de Catálogo' : 'Catálogo de Libros' }}
            </h4>

            <Button
              v-if="authStore.isVendedor"
              label="Nuevo Libro"
              icon="pi pi-plus"
              class="text-white px-4 py-2 btn-custom-pillomart"
              @click="handleCreate"
            />
          </div>
        </div>

        <!-- Aviso de stock o libro agotado -->
        <div v-if="avisoStock" class="alert alert-warning py-2 px-3 mb-3" role="alert">
          {{ avisoStock }}
        </div>

        <!-- Fila 2: Tabla de registros por debajo -->
        <div class="row">
          <div class="col-12">
            <div class="card border-0 shadow-sm p-3 p-md-4 bg-white rounded">
              <div
                class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom"
              >
                <h5 class="fw-bold m-0" style="color: #4b3049">Lista de Registros</h5>
              </div>

              <!-- Componente Lista -->
              <div class="table-wrapper">
                <LibroList ref="libroListRef" @edit="handleEdit" @add-to-cart="handleAddToCart" />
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
      :header="libroEdit ? 'Editar Libro' : 'Crear Nuevo Libro'"
      :style="{ width: '50vw' }"
      :breakpoints="{ '960px': '75vw', '641px': '95vw' }"
      modal
    >
      <LibroForm :libroEdit="libroEdit" @saved="handleGuardar" @close="handleCloseDialog" />
    </Dialog>
  </div>
</template>

<style scoped>
.catalogo-wide-container {
  width: 100%;
  max-width: 1560px;
}

/* Encabezado, cuerpo y contenedor del modal en blanco (#ffffff) */
:global(.p-dialog),
:global(.p-dialog-header),
:global(.p-dialog-content),
:global(.p-dialog-footer) {
  background-color: #ffffff !important;
  color: #2d1e2b !important;
  --p-dialog-background: #ffffff;
  --p-dialog-color: #2d1e2b;
  --p-dialog-header-background: #ffffff;
  --p-dialog-header-color: #4b3049;
}

:global(.p-dialog-header) {
  background-color: #ffffff !important;
  color: #4b3049 !important;
  border-bottom: 1px solid #e5d8e0;
}

:global(.p-dialog-title),
:global(.p-dialog-header-icon) {
  color: #4b3049 !important;
}

/* Fondo oscuro detrás del modal */
:global(.p-dialog-mask) {
  background-color: rgba(43, 33, 38, 0.5) !important;
}

/* Color personalizado del botón y efecto hover */
.btn-custom-pillomart {
  background-color: #b08ead !important;
  border-color: #b08ead !important;
  transition: background-color 0.3s ease;
}

.btn-custom-pillomart:hover {
  background-color: #4b3049 !important;
  border-color: #4b3049 !important;
}

/* Sin scroll horizontal extra en escritorio */
.table-wrapper {
  width: 100%;
  overflow-x: visible;
}

.table-wrapper :deep(.p-datatable-wrapper),
.table-wrapper :deep(.p-datatable-table-container),
.table-wrapper :deep(.table-responsive) {
  overflow-x: visible;
}

.table-wrapper :deep(table) {
  width: 100%;
  table-layout: auto;
}

@media (max-width: 991.98px) {
  .table-wrapper {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .table-wrapper :deep(table) {
    min-width: 720px;
  }
}
</style>
