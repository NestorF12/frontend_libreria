<script setup lang="ts">
import { ref } from 'vue'
import DetalleVentaList from '@/components/detalleventa/DetalleVentaList.vue'
import Button from 'primevue/button'
import { useAuthStore } from '@/stores/index'

const authStore = useAuthStore()
const detalleVentaListRef = ref<InstanceType<typeof DetalleVentaList> | null>(null)

function refrescarLista() {
  detalleVentaListRef.value?.obtenerLista()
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
              <h2 class="mb-0">Detalle de Ventas</h2>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. Contenedor principal con ancho completo -->
    <section class="product_list pb-5">
      <div class="container-fluid px-0">
        <!-- Fila 1: Cabecera descriptiva y botón de refrescar -->
        <div class="row mb-4">
          <div
            class="col-12 d-flex justify-content-between align-items-center bg-white p-3 rounded shadow-sm"
          >
            <h4 class="m-0 fw-bold" style="color: #4b3049">
              {{
                authStore.isVendedor
                  ? 'Desglose Analítico de Ítems Vendidos'
                  : 'Desglose de Tus Compras'
              }}
            </h4>
            <Button
              label="Actualizar Lista"
              icon="pi pi-refresh"
              size="small"
              class="text-white btn-refresh-pillomart"
              @click="refrescarLista"
            />
          </div>
        </div>

        <!-- Fila 2: Tabla de detalles analíticos -->
        <div class="row">
          <div class="col-12">
            <div class="card border-0 shadow-sm p-4 bg-white rounded">
              <div
                class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom"
              >
                <h5 class="fw-bold m-0" style="color: #4b3049">Ítems por Transacción</h5>
              </div>

              <div class="table-wrapper">
                <DetalleVentaList ref="detalleVentaListRef" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.card {
  border-radius: 8px;
}

.btn-refresh-pillomart {
  background-color: #b08ead !important;
  border-color: #b08ead !important;
  transition: opacity 0.2s ease;
}

.btn-refresh-pillomart:hover {
  opacity: 0.85;
}

.table-wrapper :deep(.p-datatable-wrapper) {
  overflow-x: visible !important;
}

.table-wrapper :deep(table) {
  width: 100% !important;
  table-layout: auto;
}
</style>
