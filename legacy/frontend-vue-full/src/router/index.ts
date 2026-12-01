import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { requiresAuth: false },
  },
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('../views/DashboardView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/pasien',
    name: 'pasien',
    component: () => import('../views/PasienView.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/rekam-medis',
    name: 'rekam-medis',
    component: () => import('../views/RekamMedisView.vue'),
    meta: { requiresAuth: true, roles: ['dokter', 'admin_ti', 'admin_rs'] },
  },
  {
    path: '/klaim',
    name: 'klaim',
    component: () => import('../views/KlaimView.vue'),
    meta: { requiresAuth: true, roles: ['petugas_klaim', 'admin_ti'] },
  },
  {
    path: '/master',
    name: 'master',
    component: () => import('../views/MasterView.vue'),
    meta: { requiresAuth: true, roles: ['admin_ti'] },
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('../views/AdminView.vue'),
    meta: { requiresAuth: true, roles: ['admin_ti'] },
  },
  {
    path: '/laporan',
    name: 'laporan',
    component: () => import('../views/LaporanView.vue'),
    meta: { requiresAuth: true, roles: ['admin_rs', 'admin_ti'] },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('../views/NotFoundView.vue'),
    meta: { requiresAuth: false },
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return next('/login')
  }

  const allowedRoles = to.meta.roles as string[] | undefined
  if (allowedRoles && !allowedRoles.includes(authStore.user?.role || '')) {
    return next('/dashboard')
  }

  next()
})

export default router