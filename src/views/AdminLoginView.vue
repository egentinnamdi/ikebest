<template>
  <div class="min-h-screen bg-[#0b0f1a] flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-[380px] bg-[#111626] border border-white/10 rounded-2xl p-8 shadow-2xl">
      <!-- Minimal Brand & Heading -->
      <div class="mb-7">
        <RouterLink to="/" class="inline-block mb-5">
          <img
            src="https://res.cloudinary.com/dtetfimeq/image/upload/v1778246625/ikebest-logo_cgx4cg.png"
            alt="IKEBEST"
            class="h-8 w-auto bg-white/95 px-2 py-1 rounded-lg"
          />
        </RouterLink>
        <h1 class="text-xl font-bold text-white tracking-tight" style="font-family: 'Montserrat', sans-serif;">
          Operations sign in
        </h1>
        <p class="text-xs text-gray-400 mt-1">
          Master Admin &amp; Field Engineers
        </p>
      </div>

      <!-- Error Alert -->
      <div
        v-if="errorMessage"
        class="mb-5 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs font-medium"
      >
        {{ errorMessage }}
      </div>

      <!-- Minimal Form -->
      <form @submit.prevent="handleLogin" class="space-y-4">
        <div>
          <label class="block text-xs font-medium text-gray-300 mb-1.5">Email or Engineer ID</label>
          <input
            v-model="email"
            type="text"
            required
            autocomplete="username"
            placeholder="admin@ikebest.com or ENG-2026-001"
            class="w-full bg-[#0b0f1a] text-white placeholder-gray-500 px-3.5 py-2.5 rounded-xl border border-white/10 focus:border-[#FAC030] focus:ring-2 focus:ring-[#FAC030]/15 outline-none text-sm transition-all"
          />
        </div>

        <div>
          <label class="block text-xs font-medium text-gray-300 mb-1.5">Password</label>
          <div class="relative">
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              required
              autocomplete="current-password"
              placeholder="••••••••"
              class="w-full bg-[#0b0f1a] text-white placeholder-gray-500 pl-3.5 pr-10 py-2.5 rounded-xl border border-white/10 focus:border-[#FAC030] focus:ring-2 focus:ring-[#FAC030]/15 outline-none text-sm transition-all"
            />
            <button
              type="button"
              @click="showPassword = !showPassword"
              class="absolute right-3 top-2.5 text-gray-500 hover:text-gray-200 transition-colors cursor-pointer"
              tabindex="-1"
            >
              <span class="material-symbols-outlined text-[18px]">
                {{ showPassword ? 'visibility_off' : 'visibility' }}
              </span>
            </button>
          </div>
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-3 px-4 rounded-xl bg-[#FAC030] hover:bg-yellow-300 text-[#161B30] font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-2"
        >
          <span v-if="loading" class="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
          <span>{{ loading ? 'Signing in...' : 'Sign in' }}</span>
        </button>
      </form>

      <!-- Subtle Back Link -->
      <div class="mt-6 pt-5 border-t border-white/10 text-center">
        <RouterLink
          to="/"
          class="text-xs text-gray-500 hover:text-gray-200 transition-colors inline-flex items-center gap-1"
        >
          <span class="material-symbols-outlined text-[15px]">arrow_back</span>
          <span>Back to website</span>
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { adminLogin } from '../services/supabase.js'

const router = useRouter()
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const errorMessage = ref('')

async function handleLogin() {
  loading.value = true
  errorMessage.value = ''

  try {
    const result = await adminLogin(email.value, password.value)
    if (result.success) {
      router.push('/admin')
    } else {
      errorMessage.value = result.error || 'Invalid credentials.'
    }
  } catch {
    errorMessage.value = 'Unable to sign in right now. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>
