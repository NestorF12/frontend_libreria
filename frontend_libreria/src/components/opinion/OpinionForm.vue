<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import Select from 'primevue/select'
import InputNumber from 'primevue/inputnumber'
import Textarea from 'primevue/textarea'
import { useAuthStore } from '@/stores/index'
import type { Opinion } from '@/models/opinion'
import type { Libro } from '@/models/libro'
import type { Editorial } from '@/models/editorial'

const ENDPOINT = 'opiniones'

const props = defineProps<{
  opinionEdit?: Opinion | null
}>()

const emit = defineEmits(['saved', 'close'])
const authStore = useAuthStore()

interface OpinionFormState {
  id?: number
  usuarioId?: number
  libroId?: number
  editorialId?: number
  comentario: string
  calificacion?: number | null
}

const form = ref<OpinionFormState>({
  usuarioId: authStore.user?.id ? Number(authStore.user.id) : undefined,
  libroId: undefined,
  editorialId: undefined,
  comentario: '',
  calificacion: 5,
})

const libros = ref<Libro[]>([])
const editoriales = ref<Editorial[]>([])
const loading = ref(false)
const errorMessage = ref<string | null>(null)

async function cargarCatalogos() {
  try {
    const [resLibros, resEditoriales] = await Promise.all([
      http.get('libros'),
      http.get('editoriales'),
    ])
    libros.value = Array.isArray(resLibros.data) ? resLibros.data : resLibros.data?.data || []
    editoriales.value = Array.isArray(resEditoriales.data)
      ? resEditoriales.data
      : resEditoriales.data?.data || []
  } catch (error) {
    console.error('Error al cargar libros y editoriales:', error)
  }
}

watch(
  () => props.opinionEdit,
  (newVal) => {
    errorMessage.value = null
    if (newVal) {
      form.value = {
        id: newVal.id,
        usuarioId: Number(newVal.usuario?.id ?? newVal.usuarioId),
        libroId: Number(newVal.libro?.id ?? newVal.libroId),
        editorialId: Number(newVal.editorial?.id ?? newVal.editorialId),
        comentario: newVal.comentario ?? '',
        calificacion: newVal.calificacion ?? null,
      }
    } else {
      form.value = {
        usuarioId: authStore.user?.id ? Number(authStore.user.id) : undefined,
        libroId: undefined,
        editorialId: undefined,
        comentario: '',
        calificacion: 5,
      }
    }
  },
  { immediate: true },
)

onMounted(() => {
  cargarCatalogos()
})

async function guardar() {
  try {
    loading.value = true
    errorMessage.value = null

    const usuarioIdFinal = Number(form.value.usuarioId ?? authStore.user?.id)
    const libroIdFinal = Number(form.value.libroId)
    const editorialIdFinal = Number(form.value.editorialId)

    if (!usuarioIdFinal || usuarioIdFinal <= 0) {
      errorMessage.value = 'No se pudo identificar el ID del usuario.'
      return
    }
    if (!libroIdFinal || libroIdFinal <= 0) {
      errorMessage.value = 'Debe seleccionar un libro.'
      return
    }
    if (!editorialIdFinal || editorialIdFinal <= 0) {
      errorMessage.value = 'Debe seleccionar una editorial.'
      return
    }

    const payload = {
      usuarioId: usuarioIdFinal,
      libroId: libroIdFinal,
      editorialId: editorialIdFinal,
      comentario: form.value.comentario.trim(),
      calificacion:
        form.value.calificacion !== null && form.value.calificacion !== undefined
          ? Number(form.value.calificacion)
          : undefined,
    }

    if (form.value.id) {
      await http.patch(`${ENDPOINT}/${form.value.id}`, payload)
    } else {
      await http.post(ENDPOINT, payload)
    }

    emit('saved')
  } catch (error: unknown) {
    console.error('Error al guardar la opinión:', error)
    const axiosError = error as { response?: { data?: { message?: string | string[] } } }
    const msg = axiosError?.response?.data?.message
    errorMessage.value = Array.isArray(msg)
      ? msg.join(', ')
      : typeof msg === 'string'
        ? msg
        : 'Ocurrió un error al intentar guardar la opinión.'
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

    <!-- Libro y Editorial -->
    <div class="row">
      <div class="col-md-6 field mb-3">
        <label for="libro" class="form-label fw-bold">Libro</label>
        <Select
          id="libro"
          v-model="form.libroId"
          :options="libros"
          optionLabel="titulo"
          optionValue="id"
          placeholder="Seleccione un libro"
          class="w-100"
          required
        />
      </div>

      <div class="col-md-6 field mb-3">
        <label for="editorial" class="form-label fw-bold">Editorial</label>
        <Select
          id="editorial"
          v-model="form.editorialId"
          :options="editoriales"
          optionLabel="nombre"
          optionValue="id"
          placeholder="Seleccione una editorial"
          class="w-100"
          required
        />
      </div>
    </div>

    <!-- Calificación (1 a 5) -->
    <div class="field mb-3">
      <label for="calificacion" class="form-label fw-bold">Calificación (1 a 5)</label>
      <InputNumber
        id="calificacion"
        v-model="form.calificacion"
        :min="1"
        :max="5"
        showButtons
        placeholder="Ej. 5"
      />
    </div>

    <!-- Comentario -->
    <div class="field mb-3">
      <label for="comentario" class="form-label fw-bold">Opinión / Comentario</label>
      <Textarea
        id="comentario"
        v-model="form.comentario"
        rows="4"
        :maxlength="1000"
        required
        placeholder="Escribe tu opinión sobre el libro y la editorial..."
      />
      <small class="text-muted">{{ form.comentario.length }} / 1000 caracteres</small>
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
