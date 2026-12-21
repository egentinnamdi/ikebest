<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      @click.self="$emit('close')"
    >
      <div class="bg-white rounded-2xl max-w-[400px] w-full shadow-2xl border border-gray-200 p-7 relative my-auto">
        <!-- Close Button -->
        <button
          type="button"
          @click="$emit('close')"
          class="absolute top-5 right-5 w-8 h-8 rounded-full hover:bg-gray-100 text-gray-400 hover:text-[#161B30] flex items-center justify-center cursor-pointer transition-colors"
          aria-label="Close"
        >
          <span class="material-symbols-outlined text-[19px]">close</span>
        </button>

        <!-- Minimal Heading -->
        <div class="mb-5 pr-8">
          <h3 class="text-xl font-bold text-[#161B30] tracking-tight" style="font-family: 'Montserrat', sans-serif;">
            {{ mode === 'register' ? 'Create account' : 'Sign in' }}
          </h3>
          <p class="text-xs text-gray-500 mt-1">
            {{ mode === 'register' ? 'Quick registration to continue to your Buyer Portal.' : 'Sign in to attach this plot to your portal.' }}
          </p>
        </div>

        <!-- Subtle 1-Line Plot Context Pill -->
        <div
          v-if="plot"
          class="mb-5 px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200/80 flex items-center justify-between gap-2 text-xs"
        >
          <div class="truncate">
            <span class="font-bold text-[#161B30]">{{ plot.plotNumber }}</span>
            <span class="text-gray-400 mx-1.5">·</span>
            <span class="font-semibold text-gray-700">{{ formatPlotPrice(plot.priceNgn) }}</span>
          </div>
          <span class="text-[10px] font-bold uppercase tracking-wider text-gray-500 shrink-0">
            {{ actionLabel }}
          </span>
        </div>

        <!-- Error Message -->
        <div
          v-if="errorMsg"
          class="mb-4 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200/80 text-red-700 text-xs font-medium"
        >
          {{ errorMsg }}
        </div>

        <!-- Form -->
        <form @submit.prevent="handleSubmit" class="space-y-3.5">
          <template v-if="mode === 'register'">
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Full name</label>
              <input
                v-model="form.fullName"
                type="text"
                required
                placeholder="Emeka Okafor"
                class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#161B30] placeholder-gray-400 focus:border-[#161B30] focus:ring-2 focus:ring-[#161B30]/10 outline-none transition-all"
              />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-medium text-gray-700 mb-1">Email</label>
                <input
                  v-model="form.email"
                  type="email"
                  required
                  placeholder="you@example.com"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#161B30] placeholder-gray-400 focus:border-[#161B30] focus:ring-2 focus:ring-[#161B30]/10 outline-none transition-all"
                />
              </div>
              <div>
                <label class="block text-xs font-medium text-gray-700 mb-1">Phone</label>
                <input
                  v-model="form.phone"
                  type="tel"
                  required
                  placeholder="0801 234 5678"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#161B30] placeholder-gray-400 focus:border-[#161B30] focus:ring-2 focus:ring-[#161B30]/10 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Password</label>
              <div class="relative">
                <input
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  required
                  minlength="6"
                  placeholder="Minimum 6 characters"
                  class="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-gray-200 text-sm text-[#161B30] placeholder-gray-400 focus:border-[#161B30] focus:ring-2 focus:ring-[#161B30]/10 outline-none transition-all"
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

            <div v-if="actionType === 'inspection'">
              <label class="block text-xs font-medium text-gray-700 mb-1">Preferred inspection date (optional)</label>
              <input
                v-model="form.preferredInspectionDate"
                type="date"
                class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#161B30] focus:border-[#161B30] outline-none"
              />
            </div>
          </template>

          <template v-else>
            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Email</label>
              <input
                v-model="form.email"
                type="email"
                required
                placeholder="you@example.com"
                class="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-[#161B30] placeholder-gray-400 focus:border-[#161B30] focus:ring-2 focus:ring-[#161B30]/10 outline-none transition-all"
              />
            </div>

            <div>
              <label class="block text-xs font-medium text-gray-700 mb-1">Password</label>
              <div class="relative">
                <input
                  v-model="form.password"
                  :type="showPassword ? 'text' : 'password'"
                  required
                  placeholder="••••••••"
                  class="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-gray-200 text-sm text-[#161B30] placeholder-gray-400 focus:border-[#161B30] focus:ring-2 focus:ring-[#161B30]/10 outline-none transition-all"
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
          </template>

          <button
            type="submit"
            :disabled="submitting"
            class="w-full py-3 px-4 rounded-xl bg-[#161B30] hover:bg-[#1e2545] text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-1"
          >
            <span v-if="submitting" class="material-symbols-outlined animate-spin text-[18px]">progress_activity</span>
            <span>
              {{
                submitting
                  ? 'Please wait...'
                  : mode === 'register'
                  ? 'Continue to Buyer Portal'
                  : 'Sign in & continue'
              }}
            </span>
          </button>
        </form>

        <!-- Minimal Inline Switcher -->
        <div class="mt-5 text-center text-xs text-gray-500">
          <template v-if="mode === 'register'">
            Already have an account?
            <button
              type="button"
              @click="mode = 'login'; errorMsg = ''"
              class="font-semibold text-[#161B30] hover:underline ml-1 cursor-pointer"
            >
              Sign in
            </button>
          </template>
          <template v-else>
            Need an account?
            <button
              type="button"
              @click="mode = 'register'; errorMsg = ''"
              class="font-semibold text-[#161B30] hover:underline ml-1 cursor-pointer"
            >
              Create account
            </button>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { clientRegister, clientLogin } from '../services/supabase.js'
import { clientSubmitPlotInterest, formatPlotPrice } from '../services/estateStore.js'

const props = defineProps({
  show: { type: Boolean, default: false },
  plot: { type: Object, default: null },
  actionType: { type: String, default: 'reservation' }
})

const emit = defineEmits(['close', 'authenticated'])

const mode = ref('register')
const showPassword = ref(false)
const submitting = ref(false)
const errorMsg = ref('')

const form = reactive({
  fullName: '',
  email: '',
  phone: '',
  password: '',
  preferredInspectionDate: ''
})

const actionLabel = computed(() => {
  if (props.actionType === 'inspection') return 'Inspection'
  if (props.actionType === 'watchlist') return 'Save Plot'
  return 'Reserve'
})

async function handleSubmit() {
  submitting.value = true
  errorMsg.value = ''

  try {
    let result
    if (mode.value === 'register') {
      result = await clientRegister({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password
      })
    } else {
      result = await clientLogin(form.email, form.password)
    }

    if (!result.success) {
      errorMsg.value = result.error || 'Authentication failed. Please check your details.'
      return
    }

    if (props.plot) {
      await clientSubmitPlotInterest({
        client: result.user,
        plotId: props.plot.id,
        interestType: props.actionType || 'reservation',
        preferredInspectionDate: form.preferredInspectionDate
      })
    }

    emit('authenticated', { user: result.user, plot: props.plot, actionType: props.actionType })
  } catch {
    errorMsg.value = 'Unexpected error occurred. Please try again.'
  } finally {
    submitting.value = false
  }
}
</script>
