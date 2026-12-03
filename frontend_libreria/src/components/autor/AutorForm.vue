<script setup lang="ts">
import { ref, watch } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import type { Autor } from '@/models/autor'

const ENDPOINT = 'autores'

const props = defineProps<{
  autorEdit?: Autor | null
}>()

const emit = defineEmits(['saved', 'close'])

const nacionalidadesBase: string[] = [
  'Boliviana',
  'Argentina',
  'Colombiana',
  'Peruana',
  'Chilena',
  'Mexicana',
  'Española',
  'Italiana',
  'Uruguaya',
  'Ecuatoriana',
  'Venezolana',
  'Brasileña',
  'Estadounidense',
  'Británica',
  'Francesa',
  'Alemana',
  'Japonesa',
  'Rusa',
]

const opcionesNacionalidades = ref<string[]>([...nacionalidadesBase])

const form = ref<{
  id?: number
  nombre: string
  apellido: string
  nacionalidad: string
}>({
  nombre: '',
  apellido: '',
  nacionalidad: '',
})

const loading = ref(false)
const errorMessage = ref<string | null>(null)

function normalizarNacionalidad(valor: unknown): string {
  if (typeof valor === 'string') return valor.trim()
  if (valor && typeof valor === 'object') {
    const obj = valor as { label?: string; value?: string; nombre?: string }
    return String(obj.value ?? obj.label ?? obj.nombre ?? '').trim()
  }
  return ''
}

function registrarNacionalidadSiNoExiste(nacionalidad: string) {
  if (!nacionalidad) return
  const existe = opcionesNacionalidades.value.some(
    (item) => item.toLowerCase() === nacionalidad.toLowerCase(),
  )
  if (!existe) {
    opcionesNacionalidades.value.unshift(nacionalidad)
  }
}

watch(
  () => props.autorEdit,
  (newVal) => {
    errorMessage.value = null
    if (newVal) {
      const nacActual = normalizarNacionalidad(newVal.nacionalidad)
      registrarNacionalidadSiNoExiste(nacActual)
      form.value = {
        id: newVal.id,
        nombre: newVal.nombre ?? '',
        apellido: newVal.apellido ?? '',
        nacionalidad: nacActual,
      }
    } else {
      form.value = {
        nombre: '',
        apellido: '',
        nacionalidad: '',
      }
    }
  },
  { immediate: true },
)

async function guardar() {
  try {
    loading.value = true
    errorMessage.value = null

    const nacionalidadLimpia = normalizarNacionalidad(form.value.nacionalidad)
    registrarNacionalidadSiNoExiste(nacionalidadLimpia)

    const payload = {
      nombre: form.value.nombre.trim(),
      apellido: form.value.apellido.trim(),
      nacionalidad: nacionalidadLimpia || undefined,
    }

    if (form.value.id) {
      await http.patch(`${ENDPOINT}/${form.value.id}`, payload)
    } else {
      await http.post(ENDPOINT, payload)
    }

    emit('saved')
  } catch (error: unknown) {
    console.error('Error al guardar el autor:', error)
    const axiosError = error as { response?: { data?: { message?: string | string[] } } }
    const msg = axiosError?.response?.data?.message
    errorMessage.value = Array.isArray(msg)
      ? msg.join(', ')
      : typeof msg === 'string'
        ? msg
        : 'Ocurrió un error al intentar guardar el autor.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form @submit.prevent="guardar" class="p-fluid autor-form">
    <div v-if="errorMessage" class="alert alert-danger mb-3" role="alert">
      {{ errorMessage }}
    </div>

    <!-- Nombre -->
    <div class="field mb-3">
      <label for="nombre" class="form-label fw-bold">Nombre</label>
      <InputText
        id="nombre"
        v-model="form.nombre"
        required
        placeholder="Ej. Gabriel"
        class="w-100"
      />
    </div>

    <!-- Apellido -->
    <div class="field mb-3">
      <label for="apellido" class="form-label fw-bold">Apellido</label>
      <InputText
        id="apellido"
        v-model="form.apellido"
        required
        placeholder="Ej. García Márquez"
        class="w-100"
      />
    </div>

    <!-- Nacionalidad editable (permite elegir o escribir una nueva) -->
    <div class="field mb-3">
      <label for="nacionalidad" class="form-label fw-bold">Nacionalidad</label>
      <Select
        id="nacionalidad"
        v-model="form.nacionalidad"
        :options="opcionesNacionalidades"
        editable
        placeholder="Selecciona o escribe una nacionalidad"
        class="w-100"
      />
      <small class="d-block mt-1 text-light opacity-75">
        Puedes elegir de la lista o escribir una nueva directamente.
      </small>
    </div>

    <!-- Botones de Acción -->
    <div class="d-flex justify-content-end gap-2 mt-4">
      <Button type="button" label="Cancelar" severity="secondary" text @click="emit('close')" />
      <Button
        type="submit"
        :label="form.id ? 'Actualizar' : 'Guardar'"
        icon="pi pi-save"
        severity="success"
        :loading="loading"
      />
    </div>
  </form>
</template>

<style scoped>
.autor-form {
  color: #2b2126;
}

.form-label,
:deep(label) {
  color: #e6d6de;
  font-weight: 600;
}

:deep(.p-inputtext),
:deep(.p-select) {
  background-color: #ffffff;
  color: #2b2126;
  border: 1px solid #d5c6ce;
  border-radius: 8px;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

:deep(.p-inputtext:hover),
:deep(.p-select:not(.p-disabled):hover) {
  border-color: #8c5872;
}

:deep(.p-inputtext:focus),
:deep(.p-select.p-focus),
:deep(.p-select.p-open) {
  border-color: #532a3e;
  box-shadow: 0 0 0 0.18rem rgba(83, 42, 62, 0.18);
  outline: none;
}

:deep(.p-select-overlay) {
  background-color: #ffffff;
  color: #2b2126;
  border: 1px solid #dfd0d8;
  border-radius: 10px;
  box-shadow: 0 10px 25px rgba(45, 20, 32, 0.14);
}

:deep(.p-select-header) {
  background-color: #faf7f9;
  border-bottom: 1px solid #eadde4;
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
  color: #532a3e;
}

:deep(.p-button.p-button-text:not(:disabled):hover) {
  background-color: #f5ebf0;
  color: #3b1b2b;
}

:deep(.p-button.p-button-success) {
  background-color: #4a2538;
  border-color: #4a2538;
  color: #ffffff;
}

:deep(.p-button.p-button-success:not(:disabled):hover) {
  background-color: #351827;
  border-color: #351827;
}

:deep(.p-select),
:deep(.p-select-input),
:deep(.p-inputtext) {
  background-color: #ffffff !important;
  color: #2b2126 !important;
  caret-color: #2b2126 !important;
}
</style>
