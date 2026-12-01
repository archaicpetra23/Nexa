<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Button from 'primevue/button'
import Message from 'primevue/message'

const emit = defineEmits<{ success: [] }>()
const auth = useAuthStore()
const router = useRouter()
const username = ref('')
const password = ref('')

async function submit() {
  if (!username.value || !password.value) return
  try {
    await auth.login(username.value.trim(), password.value)
    emit('success')
    router.push('/dashboard')
  } catch {
    // The store exposes the backend message beside the form.
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-card" aria-labelledby="login-title">
      <div class="login-brand"><span class="logo-box"><i class="pi pi-heart-fill" /></span><strong>Nexa</strong></div>
      <div class="login-heading"><span>Sistem Informasi Casemix</span><h1 id="login-title">Masuk ke akun Anda</h1><p>Gunakan akun staf rumah sakit yang telah terdaftar.</p></div>
      <Message v-if="auth.error" severity="error" :closable="false">{{ auth.error }}</Message>
      <form @submit.prevent="submit">
        <label for="username">Username <b>*</b></label>
        <InputText id="username" v-model="username" autocomplete="username" placeholder="Masukkan username" :disabled="auth.loading" />
        <label for="password">Password <b>*</b></label>
        <Password id="password" v-model="password" :feedback="false" toggle-mask autocomplete="current-password" placeholder="Masukkan password" :disabled="auth.loading" />
        <Button type="submit" label="Masuk" icon="pi pi-sign-in" :loading="auth.loading" :disabled="!username || !password" />
      </form>
      <footer><i class="pi pi-lock" /> Sesi aman menggunakan HttpOnly cookie</footer>
    </section>
  </main>
</template>

<style scoped>
.login-page {
  display: grid;
  min-height: 100vh;
  place-items: center;
  background: var(--color-bg-base);
  padding: 16px;
}

.login-card {
  width: min(100%, 420px);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-base);
  background: var(--color-surface);
  padding: 28px;
  box-shadow: 0 2px 8px rgba(15,39,64,.05);
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--color-primary);
}

.login-brand strong {
  font-size: 20px;
  font-weight: 600;
}

.login-heading {
  margin: 28px 0 20px;
}

.login-heading > span {
  color: var(--color-primary);
  font-size: 13px;
  font-weight: 500;
}

.login-heading h1 {
  margin-top: 6px;
  color: var(--color-text-primary);
  font-size: 24px;
  font-weight: 600;
}

.login-heading p {
  margin-top: 4px;
  color: var(--color-text-secondary);
  font-size: 13px;
}

.login-card form {
  display: flex;
  flex-direction: column;
  margin-top: 18px;
}

.login-card form label {
  margin: 14px 0 6px;
  color: var(--color-text-primary);
  font-size: 13px;
  font-weight: 500;
}

.login-card form label:first-child {
  margin-top: 0;
}

.login-card form label b {
  color: var(--color-status-rejected);
}

.login-card form > .p-inputtext,
.login-card .p-password,
.login-card .p-password-input {
  width: 100%;
}

.login-card form > .p-button {
  width: 100%;
  margin-top: 22px;
}

.login-card footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-top: 24px;
  border-top: 1px solid var(--color-border);
  padding-top: 18px;
  color: var(--color-text-secondary);
  font-size: 12px;
}
</style>