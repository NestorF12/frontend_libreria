<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import http from '@/plugins/axios'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import InputNumber from 'primevue/inputnumber'
import Select from 'primevue/select'
import MultiSelect from 'primevue/multiselect'
import type { Libro } from '@/models/libro'
import type { Categoria } from '@/models/categoria'
import type { Autor } from '@/models/autor'

interface Editorial {
  id: number
  nombre: string
  ciudad?: string
  pais?: string
  direccion?: string
  telefono?: string
  correo?: string
}

interface NuevaCategoriaForm {
  nombre: string
  descripcion: string
}

interface NuevoAutorForm {
  nombre: string
  apellido: string
  nacionalidad: string
}

interface NuevaEditorialForm {
  nombre: string
  ciudad: string
  pais: string
  direccion: string
  telefono: string
  correo: string
}

interface LibroFormState {
  id?: number
  titulo: string
  isbn: string
  portada: string
  precio: number
  stock: number
  categoriaId?: number
  autorId?: number
  editorialesIds: number[]
}

const ENDPOINT = 'libros'

const props = defineProps<{
  libroEdit?: Libro | null
}>()

const emit = defineEmits(['saved', 'close'])

const form = ref<LibroFormState>({
  titulo: '',
  isbn: '',
  portada: '',
  precio: 0,
  stock: 0,
  categoriaId: undefined,
  autorId: undefined,
  editorialesIds: [],
})

const categorias = ref<Categoria[]>([])
const autores = ref<Autor[]>([])
const editoriales = ref<Editorial[]>([])
const previewError = ref(false)
const loading = ref(false)
const errorMessage = ref<string | null>(null)

// --- Estado Categoría ---
const modoCrearCategoria = ref(false)
const guardandoCategoria = ref(false)
const errorCategoria = ref<string | null>(null)
const nuevaCategoria = ref<NuevaCategoriaForm>({
  nombre: '',
  descripcion: '',
})

// --- Estado Autor ---
const modoCrearAutor = ref(false)
const guardandoAutor = ref(false)
const errorAutor = ref<string | null>(null)
const nuevoAutor = ref<NuevoAutorForm>({
  nombre: '',
  apellido: '',
  nacionalidad: '',
})

// --- Estado Editorial ---
const modoCrearEditorial = ref(false)
const guardandoEditorial = ref(false)
const errorEditorial = ref<string | null>(null)
const nuevaEditorial = ref<NuevaEditorialForm>({
  nombre: '',
  ciudad: '',
  pais: '',
  direccion: '',
  telefono: '',
  correo: '',
})

watch(
  () => form.value.portada,
  () => {
    previewError.value = false
  },
)

function obtenerMensajeError(error: unknown, fallback: string): string {
  const axiosError = error as { response?: { data?: { message?: string | string[] } } }
  const msg = axiosError?.response?.data?.message
  if (Array.isArray(msg)) return msg.join(', ')
  if (typeof msg === 'string') return msg
  return fallback
}

function extraerLista<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[]
  if (data && typeof data === 'object' && 'data' in data) {
    const inner = (data as { data?: unknown }).data
    if (Array.isArray(inner)) return inner as T[]
  }
  return []
}

function extraerRegistroCreado<T>(data: unknown): T | null {
  if (!data || typeof data !== 'object') return null
  if ('id' in data) return data as T
  if ('data' in data && (data as { data?: unknown }).data) {
    return (data as { data: T }).data
  }
  return null
}

function resetearSubformularios() {
  modoCrearCategoria.value = false
  modoCrearAutor.value = false
  modoCrearEditorial.value = false

  errorCategoria.value = null
  errorAutor.value = null
  errorEditorial.value = null

  nuevaCategoria.value = { nombre: '', descripcion: '' }
  nuevoAutor.value = { nombre: '', apellido: '', nacionalidad: '' }
  nuevaEditorial.value = {
    nombre: '',
    ciudad: '',
    pais: '',
    direccion: '',
    telefono: '',
    correo: '',
  }
}

// --- Categoría ---
function alternarModoCrearCategoria() {
  errorCategoria.value = null
  modoCrearCategoria.value = !modoCrearCategoria.value
  if (!modoCrearCategoria.value) {
    nuevaCategoria.value = { nombre: '', descripcion: '' }
  }
}

async function crearCategoriaEnLibro() {
  const nombre = nuevaCategoria.value.nombre.trim()
  const descripcion = nuevaCategoria.value.descripcion.trim()

  if (!nombre) {
    errorCategoria.value = 'El nombre de la categoría es obligatorio.'
    return
  }

  try {
    guardandoCategoria.value = true
    errorCategoria.value = null

    const res = await http.post('categorias', {
      nombre,
      descripcion: descripcion || undefined,
    })

    const creada = extraerRegistroCreado<Categoria>(res.data)
    if (creada && typeof creada.id === 'number') {
      categorias.value = [...categorias.value, creada]
      form.value.categoriaId = creada.id
    } else {
      await cargarCatalogos()
    }

    nuevaCategoria.value = { nombre: '', descripcion: '' }
    modoCrearCategoria.value = false
  } catch (error: unknown) {
    console.error('Error al crear categoría:', error)
    errorCategoria.value = obtenerMensajeError(error, 'No se pudo guardar la categoría.')
  } finally {
    guardandoCategoria.value = false
  }
}

// --- Autor ---
function alternarModoCrearAutor() {
  errorAutor.value = null
  modoCrearAutor.value = !modoCrearAutor.value
  if (!modoCrearAutor.value) {
    nuevoAutor.value = { nombre: '', apellido: '', nacionalidad: '' }
  }
}

async function crearAutorEnLibro() {
  const nombre = nuevoAutor.value.nombre.trim()
  const apellido = nuevoAutor.value.apellido.trim()
  const nacionalidad = nuevoAutor.value.nacionalidad.trim()

  if (!nombre || !apellido) {
    errorAutor.value = 'Nombre y apellido son obligatorios para crear el autor.'
    return
  }

  try {
    guardandoAutor.value = true
    errorAutor.value = null

    const res = await http.post('autores', {
      nombre,
      apellido,
      nacionalidad: nacionalidad || undefined,
    })

    const creado = extraerRegistroCreado<Autor>(res.data)
    if (creado && typeof creado.id === 'number') {
      autores.value = [...autores.value, creado]
      form.value.autorId = creado.id
    } else {
      await cargarCatalogos()
    }

    nuevoAutor.value = { nombre: '', apellido: '', nacionalidad: '' }
    modoCrearAutor.value = false
  } catch (error: unknown) {
    console.error('Error al crear autor:', error)
    errorAutor.value = obtenerMensajeError(error, 'No se pudo guardar el autor.')
  } finally {
    guardandoAutor.value = false
  }
}

// --- Editorial ---
function alternarModoCrearEditorial() {
  errorEditorial.value = null
  modoCrearEditorial.value = !modoCrearEditorial.value
  if (!modoCrearEditorial.value) {
    nuevaEditorial.value = {
      nombre: '',
      ciudad: '',
      pais: '',
      direccion: '',
      telefono: '',
      correo: '',
    }
  }
}

function esCorreoValido(correo: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)
}

async function crearEditorialEnLibro() {
  const nombre = nuevaEditorial.value.nombre.trim()
  const ciudad = nuevaEditorial.value.ciudad.trim()
  const pais = nuevaEditorial.value.pais.trim()
  const direccion = nuevaEditorial.value.direccion.trim()
  const telefono = nuevaEditorial.value.telefono.trim()
  const correo = nuevaEditorial.value.correo.trim()

  if (!nombre || !ciudad || !pais || !direccion || !telefono || !correo) {
    errorEditorial.value =
      'Completa todos los campos obligatorios de la editorial (nombre, ciudad, país, dirección, teléfono y correo).'
    return
  }

  if (!esCorreoValido(correo)) {
    errorEditorial.value = 'Ingresa un correo electrónico válido para la editorial.'
    return
  }

  try {
    guardandoEditorial.value = true
    errorEditorial.value = null

    const res = await http.post('editoriales', {
      nombre,
      ciudad,
      pais,
      direccion,
      telefono,
      correo,
    })

    const creada = extraerRegistroCreado<Editorial>(res.data)
    if (creada && typeof creada.id === 'number') {
      editoriales.value = [...editoriales.value, creada]
      if (!form.value.editorialesIds.includes(creada.id)) {
        form.value.editorialesIds = [...form.value.editorialesIds, creada.id]
      }
    } else {
      await cargarCatalogos()
    }

    nuevaEditorial.value = {
      nombre: '',
      ciudad: '',
      pais: '',
      direccion: '',
      telefono: '',
      correo: '',
    }
    modoCrearEditorial.value = false
  } catch (error: unknown) {
    console.error('Error al crear editorial:', error)
    errorEditorial.value = obtenerMensajeError(error, 'No se pudo guardar la editorial.')
  } finally {
    guardandoEditorial.value = false
  }
}

async function cargarCatalogos() {
  try {
    const [resCategorias, resAutores, resEditoriales] = await Promise.all([
      http.get('categorias'),
      http.get('autores'),
      http.get('editoriales'),
    ])
    categorias.value = extraerLista<Categoria>(resCategorias.data)
    autores.value = extraerLista<Autor>(resAutores.data)
    editoriales.value = extraerLista<Editorial>(resEditoriales.data)
  } catch (error) {
    console.error('Error al cargar catálogos:', error)
  }
}

function extraerEditorialIds(
  libro: Libro & {
    editoriales?: Array<Editorial | number>
    editorialesIds?: number[]
    editorialIds?: number[]
  },
): number[] {
  if (Array.isArray(libro.editoriales)) {
    return libro.editoriales
      .map((ed) => (typeof ed === 'number' ? ed : ed.id))
      .filter((id): id is number => typeof id === 'number')
  }
  if (Array.isArray(libro.editorialesIds)) {
    return libro.editorialesIds.filter((id): id is number => typeof id === 'number')
  }
  if (Array.isArray(libro.editorialIds)) {
    return libro.editorialIds.filter((id): id is number => typeof id === 'number')
  }
  return []
}

watch(
  () => props.libroEdit,
  (newVal) => {
    previewError.value = false
    errorMessage.value = null
    resetearSubformularios()

    if (newVal) {
      const libroConEditoriales = newVal as Libro & {
        editoriales?: Array<Editorial | number>
        editorialesIds?: number[]
        editorialIds?: number[]
      }
      form.value = {
        id: newVal.id,
        titulo: newVal.titulo ?? '',
        isbn: newVal.isbn ?? '',
        portada: newVal.portada ?? '',
        precio: Number(newVal.precio ?? 0),
        stock: Number(newVal.stock ?? 0),
        categoriaId: newVal.categoria?.id ?? newVal.categoriaId,
        autorId: newVal.autor?.id ?? newVal.autorId,
        editorialesIds: extraerEditorialIds(libroConEditoriales),
      }
    } else {
      form.value = {
        titulo: '',
        isbn: '',
        portada: '',
        precio: 0,
        stock: 0,
        categoriaId: undefined,
        autorId: undefined,
        editorialesIds: [],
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

    if (modoCrearCategoria.value || modoCrearAutor.value || modoCrearEditorial.value) {
      errorMessage.value = 'Guarda o cancela los subformularios abiertos antes de guardar el libro.'
      return
    }

    const portadaLimpia = form.value.portada.trim()
    const editorialesIds = form.value.editorialesIds.map((id) => Number(id))

    const payload = {
      titulo: form.value.titulo.trim(),
      isbn: form.value.isbn.trim(),
      portada: portadaLimpia || undefined,
      precio: Number(form.value.precio ?? 0),
      stock: Number(form.value.stock ?? 0),
      categoriaId: form.value.categoriaId ? Number(form.value.categoriaId) : undefined,
      autorId: form.value.autorId ? Number(form.value.autorId) : undefined,
      editorialesIds,
    }

    if (form.value.id) {
      await http.patch(`${ENDPOINT}/${form.value.id}`, payload)
    } else {
      await http.post(ENDPOINT, payload)
    }

    emit('saved')
  } catch (error: unknown) {
    console.error('Error al guardar el libro:', error)
    errorMessage.value = obtenerMensajeError(
      error,
      'Ocurrió un error al intentar guardar el libro.',
    )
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

    <!-- Título -->
    <div class="field mb-3">
      <label for="titulo" class="form-label fw-bold">Título del Libro</label>
      <InputText
        id="titulo"
        v-model="form.titulo"
        required
        placeholder="Ej. Cien años de soledad"
      />
    </div>

    <!-- ISBN -->
    <div class="field mb-3">
      <label for="isbn" class="form-label fw-bold">ISBN</label>
      <InputText id="isbn" v-model="form.isbn" required placeholder="Ej. 978-3-16-148410-0" />
    </div>

    <!-- URL de Portada -->
    <div class="field mb-3">
      <label for="portada" class="form-label fw-bold">URL de Portada</label>
      <InputText
        id="portada"
        v-model="form.portada"
        type="url"
        placeholder="https://ejemplo.com/portada.jpg"
      />
      <div v-if="form.portada.trim()" class="mt-2 d-flex align-items-center gap-3">
        <img
          v-if="!previewError"
          :src="form.portada.trim()"
          alt="Vista previa de portada"
          class="rounded border"
          style="width: 56px; height: 78px; object-fit: cover"
          @error="previewError = true"
        />
        <small class="text-muted">
          {{
            previewError
              ? 'No se pudo cargar la vista previa de esta URL.'
              : 'Vista previa de la portada'
          }}
        </small>
      </div>
    </div>

    <!-- Precio y Stock -->
    <div class="row">
      <div class="col-md-6 field mb-3">
        <label for="precio" class="form-label fw-bold">Precio (Bs)</label>
        <InputNumber
          id="precio"
          v-model="form.precio"
          prefix="Bs. "
          :minFractionDigits="2"
          :maxFractionDigits="2"
          :min="0"
          required
        />
      </div>
      <div class="col-md-6 field mb-3">
        <label for="stock" class="form-label fw-bold">Stock</label>
        <InputNumber id="stock" v-model="form.stock" :min="0" required />
      </div>
    </div>

    <!-- Categoría -->
    <div class="field mb-3">
      <div class="d-flex justify-content-between align-items-center mb-1">
        <label for="categoria" class="form-label fw-bold mb-0">Categoría</label>
        <Button
          type="button"
          :label="modoCrearCategoria ? 'Escoger categoría existente' : '+ Nueva categoría'"
          size="small"
          text
          @click="alternarModoCrearCategoria"
        />
      </div>

      <Select
        v-if="!modoCrearCategoria"
        id="categoria"
        v-model="form.categoriaId"
        :options="categorias"
        optionLabel="nombre"
        optionValue="id"
        placeholder="Seleccione una categoría"
        filter
        class="w-100"
        required
      />

      <div v-else class="p-3 border rounded bg-light">
        <div v-if="errorCategoria" class="alert alert-danger py-2 px-3 mb-2 small" role="alert">
          {{ errorCategoria }}
        </div>

        <div class="row g-2">
          <div class="col-md-6">
            <label class="form-label small fw-bold mb-1">Nombre *</label>
            <InputText
              v-model="nuevaCategoria.nombre"
              maxlength="100"
              placeholder="Ej. Ficción"
              class="w-100"
            />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-bold mb-1">Descripción (opcional)</label>
            <InputText
              v-model="nuevaCategoria.descripcion"
              maxlength="255"
              placeholder="Breve descripción"
              class="w-100"
            />
          </div>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-3">
          <Button
            type="button"
            label="Cancelar"
            size="small"
            severity="secondary"
            text
            @click="alternarModoCrearCategoria"
          />
          <Button
            type="button"
            label="Guardar categoría"
            icon="pi pi-check"
            size="small"
            severity="info"
            :loading="guardandoCategoria"
            @click="crearCategoriaEnLibro"
          />
        </div>
      </div>
    </div>

    <!-- Autor -->
    <div class="field mb-3">
      <div class="d-flex justify-content-between align-items-center mb-1">
        <label for="autor" class="form-label fw-bold mb-0">Autor</label>
        <Button
          type="button"
          :label="modoCrearAutor ? 'Escoger autor existente' : '+ Nuevo autor'"
          size="small"
          text
          @click="alternarModoCrearAutor"
        />
      </div>

      <Select
        v-if="!modoCrearAutor"
        id="autor"
        v-model="form.autorId"
        :options="autores"
        optionLabel="nombre"
        optionValue="id"
        placeholder="Seleccione un autor"
        filter
        class="w-100"
        required
      >
        <template #option="slotProps">
          <div>{{ slotProps.option.nombre }} {{ slotProps.option.apellido }}</div>
        </template>
        <template #value="slotProps">
          <div v-if="slotProps.value">
            {{
              (() => {
                const encontrado = autores.find((a) => a.id === slotProps.value)
                return encontrado
                  ? `${encontrado.nombre} ${encontrado.apellido ?? ''}`.trim()
                  : slotProps.value
              })()
            }}
          </div>
          <span v-else>{{ slotProps.placeholder }}</span>
        </template>
      </Select>

      <div v-else class="p-3 border rounded bg-light">
        <div v-if="errorAutor" class="alert alert-danger py-2 px-3 mb-2 small" role="alert">
          {{ errorAutor }}
        </div>

        <div class="row g-2">
          <div class="col-md-4">
            <label class="form-label small fw-bold mb-1">Nombre *</label>
            <InputText
              v-model="nuevoAutor.nombre"
              maxlength="100"
              placeholder="Ej. Gabriel"
              class="w-100"
            />
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-bold mb-1">Apellido *</label>
            <InputText
              v-model="nuevoAutor.apellido"
              maxlength="100"
              placeholder="Ej. García Márquez"
              class="w-100"
            />
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-bold mb-1">Nacionalidad</label>
            <InputText
              v-model="nuevoAutor.nacionalidad"
              maxlength="50"
              placeholder="Ej. Colombiana"
              class="w-100"
            />
          </div>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-3">
          <Button
            type="button"
            label="Cancelar"
            size="small"
            severity="secondary"
            text
            @click="alternarModoCrearAutor"
          />
          <Button
            type="button"
            label="Guardar autor"
            icon="pi pi-check"
            size="small"
            severity="info"
            :loading="guardandoAutor"
            @click="crearAutorEnLibro"
          />
        </div>
      </div>
    </div>

    <!-- Editoriales -->
    <div class="field mb-3">
      <div class="d-flex justify-content-between align-items-center mb-1">
        <label for="editoriales" class="form-label fw-bold mb-0">Editoriales</label>
        <Button
          type="button"
          :label="modoCrearEditorial ? 'Escoger editoriales existentes' : '+ Nueva editorial'"
          size="small"
          text
          @click="alternarModoCrearEditorial"
        />
      </div>

      <MultiSelect
        v-if="!modoCrearEditorial"
        id="editoriales"
        v-model="form.editorialesIds"
        :options="editoriales"
        optionLabel="nombre"
        optionValue="id"
        placeholder="Seleccione una o más editoriales"
        display="chip"
        class="w-100"
      />

      <div v-else class="p-3 border rounded bg-light">
        <div v-if="errorEditorial" class="alert alert-danger py-2 px-3 mb-2 small" role="alert">
          {{ errorEditorial }}
        </div>

        <div class="row g-2">
          <div class="col-md-6">
            <label class="form-label small fw-bold mb-1">Nombre *</label>
            <InputText
              v-model="nuevaEditorial.nombre"
              maxlength="120"
              placeholder="Ej. Editorial Planeta"
              class="w-100"
            />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-bold mb-1">Correo electrónico *</label>
            <InputText
              v-model="nuevaEditorial.correo"
              type="email"
              maxlength="120"
              placeholder="Ej. contacto@editorialplaneta.com"
              class="w-100"
            />
          </div>

          <div class="col-md-6">
            <label class="form-label small fw-bold mb-1">Ciudad *</label>
            <InputText
              v-model="nuevaEditorial.ciudad"
              maxlength="80"
              placeholder="Ej. Barcelona"
              class="w-100"
            />
          </div>
          <div class="col-md-6">
            <label class="form-label small fw-bold mb-1">País *</label>
            <InputText
              v-model="nuevaEditorial.pais"
              maxlength="80"
              placeholder="Ej. España"
              class="w-100"
            />
          </div>

          <div class="col-md-7">
            <label class="form-label small fw-bold mb-1">Dirección *</label>
            <InputText
              v-model="nuevaEditorial.direccion"
              maxlength="200"
              placeholder="Ej. Av. Diagonal 662-664"
              class="w-100"
            />
          </div>
          <div class="col-md-5">
            <label class="form-label small fw-bold mb-1">Teléfono *</label>
            <InputText
              v-model="nuevaEditorial.telefono"
              maxlength="30"
              placeholder="Ej. +34 934 928 000"
              class="w-100"
            />
          </div>
        </div>

        <div class="d-flex justify-content-end gap-2 mt-3">
          <Button
            type="button"
            label="Cancelar"
            size="small"
            severity="secondary"
            text
            @click="alternarModoCrearEditorial"
          />
          <Button
            type="button"
            label="Guardar editorial"
            icon="pi pi-check"
            size="small"
            severity="info"
            :loading="guardandoEditorial"
            @click="crearEditorialEnLibro"
          />
        </div>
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

<style scoped>
/* =========================================
   1. CONTENEDOR GENERAL DEL FORMULARIO
   ========================================= */
.p-fluid {
  color: #2d1e2b;
}

/* =========================================
   2. ETIQUETAS Y TEXTOS DE APOYO
   ========================================= */
.form-label,
:deep(label) {
  color: #4b3049;
  font-weight: 600;
}

:deep(small),
.text-muted {
  color: #6e5a65 !important;
}

/* =========================================
   3. SUBFORMULARIOS RÁPIDOS (CATEGORÍA, AUTOR, EDITORIAL)
   Recuadros con clase bg-light dentro del formulario de libro
   ========================================= */
.p-fluid .bg-light {
  background-color: #f8f3f7 !important;
  border: 1px solid #d5c1d3 !important;
  border-left: 4px solid #a682a4 !important;
  border-radius: 8px;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.p-fluid .bg-light:focus-within {
  border-color: #4b3049 !important;
  box-shadow: 0 4px 12px rgba(75, 48, 73, 0.08);
}

/* =========================================
   4. CAMPOS DE TEXTO Y NÚMEROS (INPUTTEXT / INPUTNUMBER)
   ========================================= */
:deep(.p-inputtext),
:deep(.p-inputnumber-input) {
  background-color: #ffffff;
  color: #2d1e2b;
  border: 1px solid #d5c1d3;
  border-radius: 8px;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

:deep(.p-inputtext::placeholder),
:deep(.p-inputnumber-input::placeholder) {
  color: #988590;
}

:deep(.p-inputtext:hover),
:deep(.p-inputnumber:not(.p-disabled):hover .p-inputnumber-input) {
  border-color: #a682a4;
}

:deep(.p-inputtext:focus),
:deep(.p-inputnumber-input:focus) {
  border-color: #4b3049;
  box-shadow: 0 0 0 0.18rem rgba(166, 130, 164, 0.25);
  outline: none;
}

/* =========================================
   5. SELECTORES Y CHIPS (SELECT / MULTISELECT)
   ========================================= */
:deep(.p-select),
:deep(.p-multiselect) {
  background-color: #ffffff;
  color: #2d1e2b;
  border: 1px solid #d5c1d3;
  border-radius: 8px;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

:deep(.p-select:not(.p-disabled):hover),
:deep(.p-multiselect:not(.p-disabled):hover) {
  border-color: #a682a4;
}

:deep(.p-select.p-focus),
:deep(.p-multiselect.p-focus),
:deep(.p-select.p-open),
:deep(.p-multiselect.p-open) {
  border-color: #4b3049;
  box-shadow: 0 0 0 0.18rem rgba(166, 130, 164, 0.25);
}

:deep(.p-select-label),
:deep(.p-multiselect-label) {
  color: #2d1e2b;
}

:deep(.p-select-label.p-placeholder),
:deep(.p-multiselect-label.p-placeholder) {
  color: #988590;
}

:deep(.p-select-dropdown),
:deep(.p-multiselect-dropdown) {
  color: #4b3049;
}

/* Chips de editoriales seleccionadas */
:deep(.p-multiselect-chip) {
  background-color: #f3ebf2;
  color: #4b3049;
  border: 1px solid #d5c1d3;
  border-radius: 6px;
}

:deep(.p-multiselect-chip .p-chip-remove-icon) {
  color: #4b3049;
}

/* Menús desplegables de opciones */
:deep(.p-select-overlay),
:deep(.p-multiselect-overlay) {
  background-color: #ffffff;
  color: #2d1e2b;
  border: 1px solid #d5c1d3;
  border-radius: 10px;
  box-shadow: 0 10px 24px rgba(75, 48, 73, 0.14);
}

:deep(.p-select-header),
:deep(.p-multiselect-header) {
  background-color: #f8f3f7;
  border-bottom: 1px solid #e6d8e4;
  color: #4b3049;
}

:deep(.p-select-option),
:deep(.p-multiselect-option) {
  color: #2d1e2b;
  border-radius: 6px;
  margin: 2px 6px;
}

:deep(.p-select-option:not(.p-disabled):hover),
:deep(.p-multiselect-option:not(.p-disabled):hover) {
  background-color: #f3ebf2;
  color: #4b3049;
}

:deep(.p-select-option.p-select-option-selected),
:deep(.p-multiselect-option.p-multiselect-option-selected) {
  background-color: #4b3049;
  color: #ffffff;
}

:deep(.p-checkbox-checked .p-checkbox-box) {
  background-color: #4b3049;
  border-color: #4b3049;
}

/* =========================================
   6. BOTONES DE ACCIÓN Y SUBFORMULARIOS
   Incluye "+ Nueva categoría/autor/editorial", cancelar y guardar
   ========================================= */
:deep(.p-button.p-button-text) {
  color: #4b3049;
}

:deep(.p-button.p-button-text:not(:disabled):hover) {
  background-color: #f3ebf2;
  color: #4b3049;
}

:deep(.p-button.p-button-info),
:deep(.p-button.p-button-success) {
  background-color: #a682a4;
  border-color: #a682a4;
  color: #ffffff;
  transition:
    background-color 0.25s ease,
    border-color 0.25s ease;
}

:deep(.p-button.p-button-info:not(:disabled):hover),
:deep(.p-button.p-button-success:not(:disabled):hover) {
  background-color: #4b3049;
  border-color: #4b3049;
}

/* =========================================
   7. VISTA PREVIA DE PORTADA
   ========================================= */
img.rounded.border {
  border-color: #d5c1d3 !important;
  background-color: #f8f3f7;
}
</style>
