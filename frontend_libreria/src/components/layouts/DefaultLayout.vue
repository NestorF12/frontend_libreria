<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/index'
import { useCarritoStore } from '@/stores/carrito'

const imagenesFondo = ['/img/fondo_1.jpg', '/img/fondo_2.jpg', '/img/fondo_3.jpg']
const authStore = useAuthStore()
const carritoStore = useCarritoStore()

const indiceActual = ref(0)
const headerRef = ref<HTMLElement | null>(null)
const cabeceraOculta = ref(false)
const menuLateralAbierto = ref(false)
const esMovil = ref(false)

let intervalo: ReturnType<typeof setInterval> | null = null
let observer: IntersectionObserver | null = null

function actualizarTamanoPantalla() {
  esMovil.value = window.innerWidth < 992
}

function toggleMenuLateral() {
  menuLateralAbierto.value = !menuLateralAbierto.value
}

function cerrarMenuLateral() {
  menuLateralAbierto.value = false
}

function handleLogout() {
  authStore.logout()
  cerrarMenuLateral()
}

watch([cabeceraOculta, esMovil], ([oculta, movil]) => {
  if (!oculta) {
    menuLateralAbierto.value = false
  } else if (!movil) {
    // En escritorio se abre automáticamente cuando la cabecera sale de pantalla
    menuLateralAbierto.value = true
  } else {
    // En móvil permanece oculto hasta tocar la pestañita flotante
    menuLateralAbierto.value = false
  }
})

onMounted(() => {
  actualizarTamanoPantalla()
  window.addEventListener('resize', actualizarTamanoPantalla)

  intervalo = setInterval(() => {
    indiceActual.value = (indiceActual.value + 1) % imagenesFondo.length
  }, 5000)

  if (headerRef.value && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        cabeceraOculta.value = !entry.isIntersecting && entry.boundingClientRect.top < 0
      },
      {
        threshold: 0,
      },
    )
    observer.observe(headerRef.value)
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', actualizarTamanoPantalla)
  if (intervalo) clearInterval(intervalo)
  if (observer) observer.disconnect()
})
</script>

<template>
  <div class="app-container d-flex flex-column min-vh-100 w-100">
    <!-- Contenedor fijo del fondo animado -->
    <div class="background-slideshow">
      <div
        v-for="(img, index) in imagenesFondo"
        :key="index"
        class="bg-slide"
        :class="{ active: indiceActual === index }"
        :style="{ backgroundImage: `url(${img})` }"
      ></div>
      <div class="bg-overlay"></div>
    </div>

    <!-- Pestañita flotante semitransparente en móvil cuando la cabecera está oculta -->
    <button
      v-if="cabeceraOculta && esMovil"
      type="button"
      class="sidebar-tab-btn"
      :class="{ open: menuLateralAbierto }"
      :aria-expanded="menuLateralAbierto"
      aria-label="Abrir o cerrar menú lateral"
      @click="toggleMenuLateral"
    >
      <i :class="menuLateralAbierto ? 'fas fa-chevron-left' : 'fas fa-chevron-right'"></i>
      <span class="tab-label">Menú</span>
    </button>

    <!-- Menú lateral izquierdo flotante al esconderse la cabecera -->
    <aside
      class="floating-sidebar"
      :class="{ visible: cabeceraOculta && menuLateralAbierto }"
      aria-label="Menú lateral"
    >
      <div class="sidebar-header d-flex justify-content-between align-items-center">
        <router-link
          class="sidebar-brand text-dark text-decoration-none"
          to="/"
          @click="cerrarMenuLateral"
        >
          ⨝ MagnaBooks
        </router-link>

        <button
          v-if="esMovil"
          type="button"
          class="btn btn-sm p-1 text-dark border-0 bg-transparent"
          aria-label="Cerrar menú lateral"
          @click="cerrarMenuLateral"
        >
          <i class="fas fa-times"></i>
        </button>
      </div>

      <ul class="sidebar-nav">
        <li>
          <router-link
            class="sidebar-link"
            exact-active-class="router-link-exact-active"
            to="/"
            @click="cerrarMenuLateral"
          >
            Home
          </router-link>
        </li>
        <li>
          <router-link class="sidebar-link" to="/libros" @click="cerrarMenuLateral">
            Libros
          </router-link>
        </li>
        <li>
          <router-link class="sidebar-link" to="/autores" @click="cerrarMenuLateral">
            Autores
          </router-link>
        </li>
        <li>
          <router-link class="sidebar-link" to="/categorias" @click="cerrarMenuLateral">
            Categorías
          </router-link>
        </li>
        <li>
          <router-link class="sidebar-link" to="/editoriales" @click="cerrarMenuLateral">
            Editoriales
          </router-link>
        </li>
        <li>
          <router-link class="sidebar-link" to="/opiniones" @click="cerrarMenuLateral">
            Opiniones
          </router-link>
        </li>

        <!-- Opciones exclusivas de "vendedor" -->
        <li v-if="authStore.isVendedor">
          <router-link class="sidebar-link" to="/usuarios" @click="cerrarMenuLateral">
            Usuarios
          </router-link>
        </li>
        <li v-if="authStore.isVendedor">
          <router-link class="sidebar-link" to="/ventas" @click="cerrarMenuLateral">
            Ventas
          </router-link>
        </li>
        <li v-if="authStore.isVendedor">
          <router-link class="sidebar-link" to="/detalle-ventas" @click="cerrarMenuLateral">
            Detalle Ventas
          </router-link>
        </li>

        <!-- Opciones orientadas a "comprador" -->
        <li v-if="authStore.isComprador">
          <router-link
            class="sidebar-link d-flex justify-content-between align-items-center"
            to="/carrito"
            @click="cerrarMenuLateral"
          >
            <span>Carrito</span>
            <span v-if="carritoStore.cantidadTotal > 0" class="badge rounded-pill cart-badge">
              {{ carritoStore.cantidadTotal }}
            </span>
          </router-link>
        </li>
        <li v-if="authStore.isComprador">
          <router-link class="sidebar-link" to="/ventas" @click="cerrarMenuLateral">
            Mis Compras
          </router-link>
        </li>
      </ul>

      <!-- Pie del menú lateral: Cerrar sesión -->
      <div v-if="authStore.token" class="sidebar-footer">
        <button type="button" class="btn btn-danger btn-sm w-100" @click="handleLogout">
          Cerrar Sesión
        </button>
      </div>
    </aside>

    <!--::header part start::-->
    <header ref="headerRef" class="custom-navbar w-100">
      <div class="container-fluid px-3 px-lg-5">
        <div
          class="d-flex flex-wrap flex-lg-nowrap justify-content-between align-items-center py-2 py-lg-3 gap-2 gap-xl-3"
        >
          <!-- 1. Título / Logotipo a la izquierda -->
          <router-link
            class="navbar-brand text-dark m-0 text-decoration-none flex-shrink-0"
            style="font-size: 1.85rem; font-weight: 900; letter-spacing: -0.5px; line-height: 1"
            to="/"
          >
            ⨝ MagnaBooks
          </router-link>

          <!-- 2. Menú de navegación principal al centro -->
          <nav class="header-nav flex-grow-1 d-flex justify-content-center">
            <ul
              class="navbar-nav flex-row flex-wrap flex-lg-nowrap justify-content-center align-items-center gap-1 gap-xl-2 mb-0"
              style="list-style: none"
            >
              <li class="nav-item">
                <router-link
                  class="nav-link px-2 py-1 text-nowrap"
                  exact-active-class="router-link-exact-active"
                  to="/"
                >
                  Home
                </router-link>
              </li>

              <!-- Pestañas protegidas: visibles al iniciar sesión o redirigen a /login si se intenta entrar -->
              <li class="nav-item">
                <router-link class="nav-link px-2 py-1 text-nowrap" to="/libros"
                  >Libros</router-link
                >
              </li>
              <li class="nav-item">
                <router-link class="nav-link px-2 py-1 text-nowrap" to="/autores"
                  >Autores</router-link
                >
              </li>
              <li class="nav-item">
                <router-link class="nav-link px-2 py-1 text-nowrap" to="/categorias"
                  >Categorías</router-link
                >
              </li>
              <li class="nav-item">
                <router-link class="nav-link px-2 py-1 text-nowrap" to="/editoriales"
                  >Editoriales</router-link
                >
              </li>
              <li class="nav-item">
                <router-link class="nav-link px-2 py-1 text-nowrap" to="/opiniones"
                  >Opiniones</router-link
                >
              </li>

              <!-- Opciones exclusivas de "vendedor" -->
              <li v-if="authStore.isVendedor" class="nav-item">
                <router-link class="nav-link px-2 py-1 text-nowrap" to="/usuarios"
                  >Usuarios</router-link
                >
              </li>
              <li v-if="authStore.isVendedor" class="nav-item">
                <router-link class="nav-link px-2 py-1 text-nowrap" to="/ventas"
                  >Ventas</router-link
                >
              </li>
              <li v-if="authStore.isVendedor" class="nav-item">
                <router-link class="nav-link px-2 py-1 text-nowrap" to="/detalle-ventas"
                  >Detalle Ventas</router-link
                >
              </li>

              <!-- Opciones orientadas a "comprador" -->
              <li v-if="authStore.isComprador" class="nav-item">
                <router-link
                  class="nav-link px-2 py-1 text-nowrap d-inline-flex align-items-center gap-1"
                  to="/carrito"
                >
                  <span>Carrito</span>
                  <span v-if="carritoStore.cantidadTotal > 0" class="badge rounded-pill cart-badge">
                    {{ carritoStore.cantidadTotal }}
                  </span>
                </router-link>
              </li>
              <li v-if="authStore.isComprador" class="nav-item">
                <router-link class="nav-link px-2 py-1 text-nowrap" to="/ventas"
                  >Mis Compras</router-link
                >
              </li>
            </ul>
          </nav>

          <!-- 3. Acciones de sesión y carrito a la derecha -->
          <div class="hearer_icon d-flex align-items-center gap-2 flex-shrink-0">
            <router-link
              v-if="authStore.isComprador"
              to="/carrito"
              class="text-dark fs-5 position-relative text-decoration-none d-inline-flex align-items-center"
              title="Ver carrito"
            >
              <i class="flaticon-shopping-cart-black-shape"></i>
              <span
                v-if="carritoStore.cantidadTotal > 0"
                class="badge rounded-pill cart-badge ms-1"
              >
                {{ carritoStore.cantidadTotal }}
              </span>
            </router-link>

            <template v-if="authStore.token">
              <span v-if="authStore.user" class="fw-bold small text-nowrap">
                Hola, {{ authStore.user.nombre }} ({{ authStore.rol ?? authStore.user.rol }})
              </span>

              <button @click="handleLogout" class="btn btn-danger btn-sm text-nowrap">
                Cerrar Sesión
              </button>
            </template>

            <template v-else>
              <router-link
                to="/registro"
                class="btn btn-sm fw-semibold px-3 py-2 text-nowrap btn-register-nav"
              >
                Registrarse
              </router-link>

              <router-link
                to="/login"
                class="btn btn-sm text-white fw-semibold px-3 py-2 text-nowrap btn-login-nav"
              >
                Iniciar Sesión
              </router-link>
            </template>
          </div>
        </div>
      </div>
    </header>
    <!-- Header part end-->

    <!-- Main Content -->
    <main
      class="main-content flex-fill my-4 w-100"
      :class="{ 'sidebar-open': cabeceraOculta && menuLateralAbierto && !esMovil }"
    >
      <div class="container-fluid px-3 px-xl-4" style="max-width: 1600px; margin: 0 auto">
        <router-view />
      </div>
    </main>

    <!--::footer_part start::-->
    <footer
      class="footer_part mt-auto py-4 w-100"
      style="background-color: #faf7fa; border-top: 2px solid #b08ead"
    >
      <div
        class="container-fluid px-3 px-xl-4 text-center"
        style="max-width: 1600px; margin: 0 auto"
      >
        <p class="mb-1 fw-bold" style="color: #4b3049">
          <i class="fas fa-phone-alt me-2" style="color: #b08ead"></i> Contacto: +591 74829104
        </p>
        <p class="mb-0" style="color: #4b3049">
          <i class="fas fa-map-marker-alt me-2" style="color: #b08ead"></i> Dirección: Av. Las
          Américas #452, Zona Central
        </p>
      </div>
    </footer>
    <!--::footer_part end::-->
  </div>
</template>

<style>
html {
  margin: 0 !important;
  padding: 0 !important;
  width: 100% !important;
  max-width: 100vw !important;
}

body {
  margin: 0 !important;
  padding: 0 !important;
  width: 100% !important;
  max-width: 100vw !important;
  overflow-x: clip;
  display: block !important;
}

#app {
  margin: 0 !important;
  padding: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  display: block !important;
}
</style>

<style scoped>
.app-container {
  width: 100%;
  min-height: 100vh;
  position: relative;
}

/* Pestañita flotante semitransparente para abrir/cerrar en móvil */
.sidebar-tab-btn {
  position: fixed;
  top: 42%;
  left: 0;
  transform: translateY(-50%);
  z-index: 1045;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 9px 10px 9px 7px;
  background-color: rgba(75, 48, 73, 0.52);
  backdrop-filter: blur(4px);
  color: #ffffff;
  border: 1px solid rgba(176, 142, 173, 0.75);
  border-left: none;
  border-radius: 0 12px 12px 0;
  box-shadow: 0 4px 14px rgba(75, 48, 73, 0.22);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.3px;
  cursor: pointer;
  transition:
    left 0.3s ease,
    background-color 0.2s ease,
    opacity 0.2s ease;
}

.sidebar-tab-btn:hover,
.sidebar-tab-btn:active {
  background-color: rgba(75, 48, 73, 0.85);
}

.sidebar-tab-btn.open {
  left: 180px;
  background-color: rgba(75, 48, 73, 0.78);
}

.tab-label {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  line-height: 1;
}

.floating-sidebar {
  position: fixed;
  top: 24px;
  left: 0;
  width: 180px;
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  background-color: rgba(255, 255, 255, 0.96);
  border: 2px solid #b08ead;
  border-left: none;
  border-radius: 0 14px 14px 0;
  box-shadow: 0 8px 24px rgba(75, 48, 73, 0.18);
  z-index: 1040;
  padding: 16px 12px;
  transform: translateX(-110%);
  opacity: 0;
  pointer-events: none;
  transition:
    transform 0.3s ease,
    opacity 0.25s ease;
}

.floating-sidebar.visible {
  transform: translateX(0);
  opacity: 1;
  pointer-events: auto;
}

.sidebar-header {
  padding: 4px 8px 12px 8px;
  margin-bottom: 10px;
  border-bottom: 1.5px solid #f0e6f0;
}

.sidebar-brand {
  font-size: 1.35rem;
  font-weight: 900;
  letter-spacing: -0.4px;
  line-height: 1.1;
  display: inline-block;
}

.sidebar-nav {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sidebar-link {
  display: block;
  padding: 8px 12px;
  border-radius: 8px;
  color: #4b3049;
  font-weight: 600;
  font-size: 0.96rem;
  text-decoration: none;
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.sidebar-link:hover,
.sidebar-link.router-link-exact-active {
  background-color: #faf7fa;
  color: #b08ead;
}

.sidebar-footer {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1.5px solid #f0e6f0;
}

.custom-navbar {
  width: 100%;
  background-color: #ffffff;
  border-bottom: 2px solid #b08ead;
  box-shadow: 0 2px 10px rgba(75, 48, 73, 0.08);
  position: relative;
  z-index: 10;
}

.navbar-nav .nav-link {
  color: #4b3049 !important;
  font-weight: 600;
  font-size: 0.96rem;
  transition: color 0.2s ease;
}

.navbar-nav .nav-link:hover,
.navbar-nav .router-link-exact-active {
  color: #b08ead !important;
}

.btn-register-nav {
  background-color: transparent;
  color: #4b3049;
  border: 1.5px solid #4b3049;
  text-decoration: none;
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

.btn-register-nav:hover {
  background-color: #faf7fa;
  color: #b08ead;
  border-color: #b08ead;
}

.btn-login-nav {
  background-color: #4b3049;
  border-color: #4b3049;
  text-decoration: none;
  transition: background-color 0.2s ease;
}

.btn-login-nav:hover {
  background-color: #b08ead;
  border-color: #b08ead;
  color: #ffffff;
}

.cart-badge {
  background-color: #4b3049;
  color: #ffffff;
  font-size: 0.75rem;
  padding: 0.25em 0.5em;
}

.background-slideshow {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
}

.bg-slide {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  opacity: 0;
  transition: opacity 1.5s ease-in-out;
}

.bg-slide.active {
  opacity: 1;
}

.bg-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(248, 245, 248, 0.5);
}

header,
footer {
  position: relative;
  z-index: 2;
}

main {
  position: relative;
  z-index: 1;
}

.main-content {
  min-height: 60vh;
}

@media (min-width: 992px) {
  .main-content.sidebar-open {
    padding-left: 192px;
    transition: padding-left 0.3s ease;
  }
}
</style>
