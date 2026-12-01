<script setup lang="ts">
import { ref } from 'vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Password from 'primevue/password'
import Message from 'primevue/message'
import { useAuthStore } from '../stores/auth'

const emit = defineEmits<{ success: [] }>()
const auth = useAuthStore()
const username = ref('')
const password = ref('')

async function submit() {
  if (!username.value || !password.value) return
  try {
    await auth.login(username.value.trim(), password.value)
    emit('success')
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
