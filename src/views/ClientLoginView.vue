<template>
  <div class="min-h-[calc(100vh-128px)] bg-[#fafafa] flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-[400px] bg-white rounded-2xl border border-gray-200/80 shadow-xs p-8 sm:p-9">
      <!-- Minimal Brand & Heading -->
      <div class="mb-7">
        <RouterLink to="/" class="inline-block mb-5">
          <img
            src="https://res.cloudinary.com/dtetfimeq/image/upload/v1778246625/ikebest-logo_cgx4cg.png"
            alt="IKEBEST"
            class="h-8 w-auto"
          />
        </RouterLink>
        <h1 class="text-2xl font-bold text-[#161B30] tracking-tight" style="font-family: 'Montserrat', sans-serif;">
          {{ mode === 'login' ? 'Sign in' : 'Create account' }}
        </h1>
        <p class="text-xs text-gray-500 mt-1">
          {{ mode === 'login' ? 'Access your Solar City Estate buyer portal.' : 'Track plots, reservations, and live updates.' }}
        </p>
      </div>

      <!-- Error Alert -->
      <div
        v-if="errorMsg"
        class="mb-5 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200/80 text-red-700 text-xs font-medium"
      >
        {{ errorMsg }}
      </div>

      <!-- Clean Minimal Form -->
      <form @submit.prevent="handleSubmit" class="space-y-4">
        <template v-if="mode === 'register'">
          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1.5">Full name</label>
            <input
              v-model="form.fullName"
              type="text"
              required
              autocomplete="name"
              placeholder="Chinedu Obi"
              class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-[#161B30] placeholder-gray-400 focus:border-[#161B30] focus:ring-2 focus:ring-[#161B30]/10 outline-none transition-all"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-gray-700 mb-1.5">Phone number</label>
            <input
              v-model="form.phone"
              type="tel"
              required
              autocomplete="tel"
              placeholder="0801 234 5678"
              class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-[#161B30] placeholder-gray-400 focus:border-[#161B30] focus:ring-2 focus:ring-[#161B30]/10 outline-none transition-all"
            />
          </div>
        </template>

        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1.5">Email</label>
          <input
            v-model="form.email"
            type="email"
            required
            autocomplete="email"
            placeholder="you@example.com"
            class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-[#161B30] placeholder-gray-400 focus:border-[#161B30] focus:ring-2 focus:ring-[#161B30]/10 outline-none transition-all"
          />
        </div>

        <div>
          <label class="block text-xs font-medium text-gray-700 mb-1.5">Password</label>
          <div class="relative">
            <input
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              required
              :minlength="mode === 'register' ? 6 : 1"
              :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
              :placeholder="mode === 'register' ? 'Minimum 6 characters' : '••••••••'"
              class="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-gray-200 bg-white text-sm text-[#161B30] placeholder-gray-400 focus:border-[#161B30] focus:ring-2 focus:ring-[#161B30]/10 outline-none transition-all"
            />
            <button
              type="button"
              @click="showPassword = !showPassword"
              class="absolute right-3 top-2.5 text-gray-400 hover:text-gray-700 cursor-pointer"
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
          class="w-full py-3 px-4 rounded-xl bg-[#161B30] hover:bg-[#1e2545] text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-2"
        >
          <span v-if="loading" class="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
          <span>{{ loading ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account' }}</span>
        </button>
      </form>

      <!-- Subtle Inline Mode Switch -->
      <div class="mt-6 text-center text-xs text-gray-500">
        <template v-if="mode === 'login'">
          New to Solar City Estate?
          <button
            type="button"
            @click="mode = 'register'; errorMsg = ''"
            class="font-semibold text-[#161B30] hover:underline ml-1 cursor-pointer"
          >
            Create account
          </button>
        </template>
        <template v-else>
          Already have an account?
          <button
            type="button"
            @click="mode = 'login'; errorMsg = ''"
            class="font-semibold text-[#161B30] hover:underline ml-1 cursor-pointer"
          >
            Sign in
          </button>
        </template>
      </div>

      <!-- Quiet Back Link -->
      <div class="mt-5 pt-5 border-t border-gray-100 text-center">
        <RouterLink
          to="/real-estate#solar-city-map"
          class="text-xs text-gray-400 hover:text-[#161B30] inline-flex items-center gap-1 transition-colors"
        >
          <span class="material-symbols-outlined text-[15px]">arrow_back</span>
          <span>Back to Estate Map</span>
        </RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { clientLogin, clientRegister } from '../services/supabase.js'

const router = useRouter()
const route = useRoute()

const mode = ref(route.query.mode === 'register' ? 'register' : 'login')
const showPassword = ref(false)
const loading = ref(false)
const errorMsg = ref('')

const form = reactive({
  fullName: '',
  phone: '',
  email: '',
  password: ''
})

async function handleSubmit() {
  loading.value = true
  errorMsg.value = ''

  try {
    const res =
      mode.value === 'register'
        ? await clientRegister({
            fullName: form.fullName,
            phone: form.phone,
            email: form.email,
            password: form.password
          })
        : await clientLogin(form.email, form.password)

    if (!res.success) {
      errorMsg.value = res.error || 'Authentication failed.'
      return
    }

    const plotQuery = route.query.plot ? `?plot=${encodeURIComponent(route.query.plot)}` : ''
    router.push(`/client-portal${plotQuery}`)
  } catch {
    errorMsg.value = 'Unable to sign in right now. Please try again.'
  } finally {
    loading.value = false
  }
}
</script>
