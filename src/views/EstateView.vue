<template>
  <!-- Hero -->
  <section class="relative min-h-[580px] flex items-center overflow-hidden">
    <div class="absolute inset-0 z-0">
      <img
        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDw-C775UX2Hc1-x0GSyuPOIprYgdPNpu15AKM28v-Wl6UIXDYFMaaOvj9iP0aO4-dwsi2df6SP2l6YZvhrOZnyHeFXvW7SCXwLCiUDNZMKC_CoqI6ZExsW7e6zvyH4PkJavv6pvVNHCqXpcR5gyB_2LpuXUlqNBnwEeuZnkFCHIi35Nfz7Ja76gLcyWn5RIqxhtgwzKRy6y5SIegGbf-jHHW9RGLfToFCNxBrdGIVE-2pJRw4ZeYlRzzurdrp-828MEMJJamJMlN8"
        alt="Modern Nigerian duplex in a lush setting"
        class="w-full h-full object-cover"
      />
      <div class="absolute inset-0 bg-gradient-to-r from-gray-900/75 to-transparent"></div>
    </div>
    <div class="relative z-10 max-w-[1200px] mx-auto px-6 w-full py-20">
      <div class="max-w-2xl">
        <span class="inline-block px-4 py-1.5 rounded-full bg-white/20 text-white text-xs font-semibold uppercase tracking-widest mb-6 backdrop-blur-sm">
          Premium Real Estate
        </span>
        <h1 class="text-[22px] sm:text-[36px] md:text-[56px] font-extrabold leading-[1.15] text-white mb-6" style="font-family: 'Montserrat', sans-serif;">
          Quality Properties<br />in Nigeria
        </h1>
        <p class="text-white/80 text-lg mb-8 leading-relaxed">
          Modern housing solutions designed for comfort and built for the future in the heart of Delta State.
        </p>
        <div class="flex gap-3 flex-wrap">
          <a href="#solar-city-map" class="bg-[#FAC030] text-[#161B30] px-7 py-3.5 rounded-xl font-extrabold hover:bg-yellow-300 transition-all shadow-lg inline-flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px]">map</span>
            <span>Explore Solar City Plots</span>
          </a>
          <RouterLink
            to="/client-portal"
            class="border-2 border-white/40 text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-white/10 transition-all inline-flex items-center gap-2"
          >
            <span class="material-symbols-outlined text-[19px]">dashboard</span>
            <span>{{ clientSession ? 'My Buyer Portal' : 'Buyer Portal' }}</span>
          </RouterLink>
        </div>
      </div>
    </div>
  </section>

  <!-- SOLAR CITY ESTATE — HYBRID PLOT EXPLORER -->
  <section id="solar-city-map" class="py-10 sm:py-14 bg-[#f4f6f8] border-b border-gray-200">
    <div class="max-w-[1320px] mx-auto px-4 sm:px-6">
      <!-- Minimalistic Single-Row Header -->
      <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 class="text-2xl sm:text-3xl font-extrabold text-[#161B30] tracking-tight" style="font-family: 'Montserrat', sans-serif;">
          Solar City Estate
        </h2>
      
        <!-- Compact Signed-In Buyer Pill -->
        <RouterLink
          v-if="clientSession"
          to="/client-portal"
          class="inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-white border border-gray-200 hover:border-[#161B30] text-xs font-bold text-[#161B30] shadow-xs transition-all"
        >
          <span class="w-6 h-6 rounded-full bg-[#161B30] text-[#FAC030] flex items-center justify-center text-[11px] font-extrabold">
            {{ clientSession.fullName?.charAt(0)?.toUpperCase() || 'B' }}
          </span>
          <span>My Portal</span>
          <span class="material-symbols-outlined text-[15px] text-gray-400">arrow_forward</span>
        </RouterLink>
      </div>

      <!-- Toast confirmation when logged-in buyer adds a plot directly -->
      <div
        v-if="actionNotice"
        class="mb-4 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex items-center gap-2">
          <span class="material-symbols-outlined text-emerald-600 text-base">check_circle</span>
          <span>{{ actionNotice }}</span>
        </div>
        <RouterLink
          :to="`/client-portal?plot=${encodeURIComponent(lastActionPlotId)}`"
          class="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all"
        >
          View in Portal →
        </RouterLink>
      </div>

      <SolarCityMap
        mode="public"
        :selected-plot-id="selectedPlotId"
        @select-plot="handleSelectPlot"
        @serious-action="handleSeriousAction"
      />

      <!-- Minimal Single-Line Survey Attribution -->
      <p class="mt-3 text-[11px] text-gray-400 text-right">
        7.029 Hectares (70,290.35 sq.m) · Survey Plan by Surv. Francis E. Ofie (MNIS)
      </p>
    </div>
  </section>

  <!-- GATED AUTH MODAL (Triggered on Reserve / Book Inspection / Save Plot) -->
  <ClientAuthModal
    :show="showAuthModal"
    :plot="pendingPlot"
    :action-type="pendingActionType"
    @close="showAuthModal = false"
    @authenticated="handleAuthSuccess"
  />

  <!-- Real Estate Services -->
  <section id="services" class="py-20 bg-[#f4f6f8]">
    <div class="max-w-[1200px] mx-auto px-6">
      <div class="text-center mb-14">
        <p class="text-xs font-semibold uppercase tracking-widest text-primary mb-2">What We Offer</p>
        <h2 class="text-4xl font-bold text-gray-900" style="font-family: 'Montserrat', sans-serif;">Our Real Estate Services</h2>
        <p class="text-gray-500 mt-3 max-w-xl mx-auto text-[15px]">From land to luxury — every step of the property journey, handled with expertise.</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div v-for="svc in services" :key="svc.title" class="rounded-2xl overflow-hidden bg-white hover:shadow-xl transition-all duration-300 group">
          <div class="relative h-[220px] overflow-hidden">
            <img :src="svc.img" :alt="svc.title" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div class="absolute inset-0 bg-gradient-to-t from-[#161B30]/85 via-[#161B30]/20 to-transparent"></div>
            <div class="absolute bottom-5 left-5 flex items-center gap-2.5">
              <span class="material-symbols-outlined text-[#161B30] bg-[#FAC030] p-2 rounded-lg text-[20px]" style="font-variation-settings:'FILL' 1;">{{ svc.icon }}</span>
              <h4 class="font-extrabold text-white text-[18px]" style="font-family: 'Montserrat', sans-serif;">{{ svc.title }}</h4>
            </div>
          </div>
          <div class="p-7">
            <p class="text-gray-500 text-[15px] leading-relaxed">{{ svc.body }}</p>
            <a href="tel:+2348139522490" class="inline-flex items-center gap-1.5 mt-5 text-[#161B30] font-bold text-sm hover:text-[#FAC030] transition-colors">
              Contact Us <span class="material-symbols-outlined text-[16px]">arrow_forward</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Why Buy From IKEBEST -->
  <section class="py-20 bg-white">
    <div class="max-w-[1200px] mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
      <div>
        <p class="text-xs font-semibold uppercase tracking-widest text-primary mb-3">Why Choose Us</p>
        <h2 class="text-4xl font-bold text-gray-900 mb-5" style="font-family: 'Montserrat', sans-serif;">Why Buy From IKEBEST</h2>
        <ul class="space-y-5">
          <li v-for="point in trustPoints" :key="point.title" class="flex gap-4 items-start">
            <span class="material-symbols-outlined text-[#161B30] bg-[#FAC030] p-2.5 rounded-lg text-[22px] flex-shrink-0" style="font-variation-settings:'FILL' 1;">{{ point.icon }}</span>
            <div>
              <h4 class="font-semibold text-gray-900 mb-0.5">{{ point.title }}</h4>
              <p class="text-gray-500 text-sm leading-relaxed">{{ point.body }}</p>
            </div>
          </li>
        </ul>
      </div>
      <img
        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDKxy35nklOqIW314MHs1N8XIT_SaE7D1jAwVqPxElkURqNzZ3oRvU7tbQh6H4LmMc2rQG2RZpNtl8Cebx9mTLobCyAh7OxiG5eQHz30q-VICnYAjfhEeun_A0EVgu6zla1tb7syRC31ICo9TClZgGg_8qhonkzKYJTqMcjXx_a2_zAC4kKg5CFQJ0Vgf2NZCxKD4viufM03KVTAABgRvWRTQObzNFLgTQJ6usujXWF8dj4Bz9hNWc1B7GkTdtszVODir_bGtphEGQ"
        alt="Nigerian property development"
        class="rounded-xl shadow-lg w-full aspect-[4/3] object-cover"
      />
    </div>
  </section>

  <!-- Real Estate Client Reviews Section (Curated by Admin) -->
  <section class="py-20 bg-[#f4f6f8]">
    <div class="max-w-[1200px] mx-auto px-6">
      <div class="flex flex-wrap items-end justify-between gap-4 mb-12">
        <div>
          <p class="text-xs font-semibold uppercase tracking-widest text-[#161B30] mb-2">Verified Property Buyer Reviews</p>
          <h2 class="text-3xl sm:text-4xl font-bold text-gray-900" style="font-family: 'Montserrat', sans-serif;">
            What Our Real Estate Clients Say
          </h2>
        </div>
        <RouterLink
          to="/feedback"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FAC030] text-[#161B30] font-bold text-xs sm:text-sm hover:bg-yellow-300 transition-all shadow-sm"
        >
          <span class="material-symbols-outlined text-[18px]">rate_review</span>
          <span>Submit Your Real Estate Feedback</span>
        </RouterLink>
      </div>

      <div v-if="estateReviews.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div
          v-for="rev in estateReviews"
          :key="rev.id"
          class="bg-white p-7 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between"
        >
          <div>
            <div class="flex items-center justify-between mb-3">
              <div class="flex text-amber-400 text-sm">
                <span v-for="s in 5" :key="s">{{ s <= rev.rating ? '★' : '☆' }}</span>
              </div>
              <span class="text-[11px] text-gray-400">{{ formatDate(rev.createdAt) }}</span>
            </div>
            <h4 v-if="rev.title" class="font-bold text-gray-900 text-base mb-2">"{{ rev.title }}"</h4>
            <p class="text-gray-600 text-sm leading-relaxed mb-4">"{{ rev.review }}"</p>
          </div>
          <div class="pt-4 border-t border-gray-100 flex items-center justify-between">
            <div>
              <div class="font-bold text-gray-900 text-sm">{{ rev.customerName }}</div>
              <div class="text-xs text-gray-500">{{ rev.location }}</div>
            </div>
            <span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">Verified Buyer</span>
          </div>
        </div>
      </div>

      <div v-else class="text-center py-12 bg-white rounded-2xl border border-gray-100 p-8">
        <p class="text-gray-500 text-sm mb-4">No reviews have been published for Real Estate yet.</p>
        <RouterLink to="/feedback" class="text-[#161B30] font-bold underline text-sm">
          Be the first to leave a real estate review
        </RouterLink>
      </div>
    </div>
  </section>

</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getPublishedFeedbacks, formatDate } from '../services/dataStore.js'
import { getClientSession } from '../services/supabase.js'
import { clientSubmitPlotInterest } from '../services/estateStore.js'
import SolarCityMap from '../components/SolarCityMap.vue'
import ClientAuthModal from '../components/ClientAuthModal.vue'

const router = useRouter()
const estateReviews = computed(() => getPublishedFeedbacks('estate'))

const clientSession = ref(getClientSession())
const selectedPlotId = ref('')
const showAuthModal = ref(false)
const pendingPlot = ref(null)
const pendingActionType = ref('reservation')
const actionNotice = ref('')
const lastActionPlotId = ref('')

function handleSelectPlot(plot) {
  selectedPlotId.value = plot ? plot.id : ''
}

async function handleSeriousAction({ plot, actionType }) {
  const session = getClientSession()
  clientSession.value = session

  // Gate serious actions behind Buyer Portal registration / login
  if (!session) {
    pendingPlot.value = plot
    pendingActionType.value = actionType
    showAuthModal.value = true
    return
  }

  // Already signed in: log plot interest immediately and link straight to Customer Portal
  const res = await clientSubmitPlotInterest({
    client: session,
    plotId: plot.id,
    interestType: actionType
  })

  if (res.success) {
    lastActionPlotId.value = plot.id
    const verb =
      actionType === 'inspection'
        ? 'Site inspection request logged'
        : actionType === 'watchlist'
        ? 'Plot saved to your Buyer Portal'
        : 'Reservation inquiry submitted'
    actionNotice.value = `${verb} for ${plot.plotNumber}! Track live status & updates in your Buyer Portal.`
    if (actionType === 'reservation' || actionType === 'inspection') {
      router.push(`/client-portal?plot=${encodeURIComponent(plot.id)}`)
    }
  }
}

function handleAuthSuccess({ user, plot }) {
  clientSession.value = user
  showAuthModal.value = false
  if (plot) {
    router.push(`/client-portal?plot=${encodeURIComponent(plot.id)}`)
  } else {
    router.push('/client-portal')
  }
}

const services = [
  { icon: 'home_work', title: 'Property Development', body: 'We build premium residential projects from ground up in prime locations.', img: 'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=800&q=80&auto=format&fit=crop' },
  { icon: 'sell', title: 'Property Sales', body: 'Buy or sell residential and commercial properties with our experienced agents.', img: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80&auto=format&fit=crop' },
  { icon: 'landscape', title: 'Land Sales', body: 'Verified serviced plots of land in secure estates across Delta State.', img: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80&auto=format&fit=crop' },
  { icon: 'manage_accounts', title: 'Estate Management', body: 'Professional management for landlords — from tenant screening to maintenance.', img: 'https://images.unsplash.com/photo-1560184897-ae75f418493e?w=800&q=80&auto=format&fit=crop' },
]

const trustPoints = [
  { icon: 'gavel', title: 'Clear Title Documentation', body: 'All our properties come with verified and clean title documents — C of O, deeds, and receipts.' },
  { icon: 'location_on', title: 'Prime Locations', body: 'We develop and sell in established, growing neighbourhoods across Nigeria.' },
  { icon: 'construction', title: 'Quality Construction', body: 'Built with quality materials and to Nigerian building standards for durability.' },
  { icon: 'support_agent', title: 'Post-Sale Support', body: 'We remain available after the sale for documentation, transfers, and related needs.' },
]
</script>
