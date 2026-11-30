<script setup lang="ts">
import { ref, watch } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import type { Editorial } from '@/models/editorial'

const ENDPOINT = 'editoriales'

const props = defineProps<{
  editorialEdit?: Editorial | null
}>()

const emit = defineEmits(['saved', 'close'])

interface EditorialFormState {
  id?: number
  nombre: string
  ciudad: string
  pais: string
  direccion: string
  telefono: string
  correo: string
}

const form = ref<EditorialFormState>({
  nombre: '',
  ciudad: '',
  pais: '',
  direccion: '',
  telefono: '',
  correo: '',
})

const loading = ref(false)
const errorMessage = ref<string | null>(null)

watch(
  () => props.editorialEdit,
  (newVal) => {
    errorMessage.value = null
    if (newVal) {
      form.value = {
        id: newVal.id,
        nombre: newVal.nombre ?? '',
        ciudad: newVal.ciudad ?? '',
        pais: newVal.pais ?? '',
        direccion: newVal.direccion ?? '',
        telefono: newVal.telefono ?? '',
        correo: newVal.correo ?? '',
      }
    } else {
      form.value = {
        nombre: '',
        ciudad: '',
        pais: '',
        direccion: '',
        telefono: '',
        correo: '',
      }
    }
  },
  { immediate: true },
)

async function guardar() {
  try {
    loading.value = true
    errorMessage.value = null

    const payload = {
      nombre: form.value.nombre.trim(),
      ciudad: form.value.ciudad.trim() || undefined,
      pais: form.value.pais.trim() || undefined,
      direccion: form.value.direccion.trim() || undefined,
      telefono: form.value.telefono.trim() || undefined,
      correo: form.value.correo.trim() || undefined,
    }

    if (form.value.id) {
      await http.patch(`${ENDPOINT}/${form.value.id}`, payload)
    } else {
      await http.post(ENDPOINT, payload)
    }

    emit('saved')
  } catch (error: unknown) {
    console.error('Error al guardar la editorial:', error)
    const axiosError = error as { response?: { data?: { message?: string | string[] } } }
    const msg = axiosError?.response?.data?.message
    errorMessage.value = Array.isArray(msg)
      ? msg.join(', ')
      : typeof msg === 'string'
        ? msg
        : 'Ocurrió un error al intentar guardar la editorial.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form @submit.prevent="guardar" class="p-fluid">
    <div v-if="errorMessage" class="alert alert-danger mb-3" role="alert">
      {{ errorMessage }}
    </div>

    <!-- Nombre -->
    <div class="field mb-3">
      <label for="nombre" class="form-label fw-bold">Nombre de la Editorial</label>
      <InputText id="nombre" v-model="form.nombre" required placeholder="Ej. Editorial Planeta" />
    </div>

    <!-- Ciudad y País -->
    <div class="row">
      <div class="col-md-6 field mb-3">
        <label for="ciudad" class="form-label fw-bold">Ciudad</label>
        <InputText id="ciudad" v-model="form.ciudad" placeholder="Ej. Barcelona" />
      </div>
      <div class="col-md-6 field mb-3">
        <label for="pais" class="form-label fw-bold">País</label>
        <InputText id="pais" v-model="form.pais" placeholder="Ej. España" />
      </div>
    </div>

    <!-- Dirección -->
    <div class="field mb-3">
      <label for="direccion" class="form-label fw-bold">Dirección</label>
      <InputText id="direccion" v-model="form.direccion" placeholder="Ej. Av. Diagonal 662-664" />
    </div>

    <!-- Teléfono y Correo -->
    <div class="row">
      <div class="col-md-6 field mb-3">
        <label for="telefono" class="form-label fw-bold">Teléfono</label>
        <InputText id="telefono" v-model="form.telefono" placeholder="Ej. +34 934 928 000" />
      </div>
      <div class="col-md-6 field mb-3">
        <label for="correo" class="form-label fw-bold">Correo Electrónico</label>
        <InputText
          id="correo"
          v-model="form.correo"
          type="email"
          placeholder="Ej. contacto@editorialplaneta.com"
        />
      </div>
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
