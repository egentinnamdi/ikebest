<template>
  <div class="min-h-[calc(100vh-128px)] bg-[#fafafa] pb-20">
    <!-- Clean White Top Header Bar -->
    <header class="bg-white border-b border-gray-200/80">
      <div class="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3.5">
          <div class="w-10 h-10 rounded-full bg-[#161B30] text-[#FAC030] flex items-center justify-center font-bold text-sm shrink-0">
            {{ clientInitial }}
          </div>
          <div>
            <h1 class="text-lg sm:text-xl font-bold text-[#161B30] tracking-tight" style="font-family: 'Montserrat', sans-serif;">
              {{ client?.fullName || 'Buyer Portal' }}
            </h1>
            <p class="text-xs text-gray-500">
              Solar City Estate · <span class="font-mono text-gray-600">{{ client?.clientCode || 'CL-2026' }}</span>
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <RouterLink
            to="/real-estate#solar-city-map"
            class="px-4 py-2 rounded-xl bg-[#161B30] hover:bg-[#1e2545] text-white text-xs font-semibold transition-all inline-flex items-center gap-1.5"
          >
            <span class="material-symbols-outlined text-[16px]">add</span>
            <span>Browse Plots</span>
          </RouterLink>
          <button
            type="button"
            @click="handleLogout"
            class="px-3.5 py-2 rounded-xl text-gray-500 hover:text-[#161B30] hover:bg-gray-100 text-xs font-semibold transition-all cursor-pointer"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>

    <div class="max-w-[1200px] mx-auto px-4 sm:px-6 pt-8">
      <!-- EMPTY STATE: Simple, Clear Next Step -->
      <div
        v-if="trackedPlots.length === 0"
        class="bg-white rounded-2xl border border-gray-200/80 p-10 sm:p-16 text-center max-w-lg mx-auto mt-6"
      >
        <div class="w-14 h-14 rounded-2xl bg-gray-100 text-[#161B30] flex items-center justify-center mx-auto mb-5">
          <span class="material-symbols-outlined text-3xl">map</span>
        </div>
        <h2 class="text-xl font-bold text-[#161B30]" style="font-family: 'Montserrat', sans-serif;">
          No plots saved yet
        </h2>
        <p class="text-sm text-gray-500 mt-2 leading-relaxed">
          Pick any available plot on the Solar City Estate map to reserve it, book a site visit, or track updates here.
        </p>
        <RouterLink
          to="/real-estate#solar-city-map"
          class="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#161B30] hover:bg-[#1e2545] text-white font-semibold text-sm transition-all"
        >
          <span>Open Estate Map</span>
          <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
        </RouterLink>
      </div>

      <!-- ACTIVE WORKSPACE -->
      <div v-else class="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <!-- LEFT SIDEBAR: My Plots Switcher -->
        <aside class="lg:col-span-3 space-y-2">
          <div class="flex items-center justify-between px-1 mb-2">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Your Plots ({{ trackedPlots.length }})
            </span>
            <span class="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Live
            </span>
          </div>

          <button
            v-for="item in trackedPlots"
            :key="item.plot.id"
            type="button"
            @click="selectPlot(item.plot.id)"
            class="w-full text-left px-3.5 py-3 rounded-xl border transition-all cursor-pointer relative overflow-hidden"
            :class="
              activeItem?.plot.id === item.plot.id
                ? 'bg-white border-[#161B30] shadow-xs'
                : 'bg-white/60 border-gray-200/80 hover:bg-white hover:border-gray-300'
            "
          >
            <!-- Left Active Indicator Bar -->
            <span
              v-if="activeItem?.plot.id === item.plot.id"
              class="absolute left-0 top-0 bottom-0 w-1 bg-[#FAC030]"
            ></span>

            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-sm text-[#161B30] truncate">
                {{ item.plot.plotNumber }}
              </span>
              <span
                class="w-2 h-2 rounded-full shrink-0"
                :style="{ backgroundColor: getPlotVisualStyle(item.plot).fill }"
                :title="getPlotVisualStyle(item.plot).label"
              ></span>
            </div>

            <div class="flex items-center justify-between text-xs text-gray-500 mt-1">
              <span>{{ formatPlotPrice(item.plot.priceNgn) }}</span>
              <span class="text-[11px] font-medium" :class="item.isAssignedOwner ? 'text-emerald-600' : 'text-gray-400'">
                {{ item.isAssignedOwner ? 'Assigned' : formatInterestBadge(item.interest) }}
              </span>
            </div>
          </button>

          <!-- Quiet Account Summary Card -->
          <div class="mt-4 pt-4 border-t border-gray-200/80 px-1 space-y-2.5 text-xs">
            <div class="flex items-center justify-between">
              <span class="text-gray-400">Verified paid</span>
              <span class="font-bold text-[#161B30]">{{ formatNaira(totalPaid) }}</span>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-gray-400">Head Office updates</span>
              <span class="font-bold text-[#161B30]">{{ totalUpdatesCount }}</span>
            </div>
          </div>
        </aside>

        <!-- MAIN WORKSPACE: Selected Plot -->
        <main v-if="activeItem" class="lg:col-span-9 bg-white rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
          <!-- 1. Selected Plot Header -->
          <div class="p-6 sm:p-7 border-b border-gray-100">
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div class="flex items-center gap-2 mb-1.5">
                  <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                    <span
                      class="w-2 h-2 rounded-full"
                      :style="{ backgroundColor: getPlotVisualStyle(activeItem.plot).fill }"
                    ></span>
                    {{ getPlotVisualStyle(activeItem.plot).label }}
                  </span>
                  <span class="text-gray-300">·</span>
                  <span class="text-xs text-gray-500">{{ activeItem.plot.blockZone }} Zone</span>
                  <span
                    v-if="activeItem.isAssignedOwner"
                    class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold"
                  >
                    Linked to your account
                  </span>
                </div>

                <h2 class="text-2xl sm:text-3xl font-bold text-[#161B30] tracking-tight" style="font-family: 'Montserrat', sans-serif;">
                  {{ activeItem.plot.plotNumber }}
                </h2>
              </div>

              <div class="sm:text-right">
                <div class="text-2xl font-bold text-[#161B30]" style="font-family: 'Montserrat', sans-serif;">
                  {{ formatPlotPrice(activeItem.plot.priceNgn) }}
                </div>
                <div class="text-xs text-gray-400 mt-0.5">
                  Includes perimeter fencing
                </div>
              </div>
            </div>

            <!-- 2. Clean Connected Stage Progress Track -->
            <div class="mt-7">
              <div class="flex items-center justify-between relative">
                <!-- Background Connecting Line -->
                <div class="absolute left-4 right-4 top-3.5 h-0.5 bg-gray-100"></div>
                <div
                  class="absolute left-4 top-3.5 h-0.5 bg-[#161B30] transition-all duration-300"
                  :style="{ width: `calc(${(currentStageIndex / 3) * 100}% - 16px)` }"
                ></div>

                <div
                  v-for="(step, idx) in acquisitionSteps"
                  :key="step.label"
                  class="relative z-10 flex flex-col items-center text-center w-1/4"
                >
                  <div
                    class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all"
                    :class="
                      idx < currentStageIndex
                        ? 'bg-[#161B30] border-[#161B30] text-[#FAC030]'
                        : idx === currentStageIndex
                        ? 'bg-white border-[#161B30] text-[#161B30] ring-4 ring-[#FAC030]/25'
                        : 'bg-white border-gray-200 text-gray-300'
                    "
                  >
                    <span v-if="idx < currentStageIndex" class="material-symbols-outlined text-[15px]">check</span>
                    <span v-else>{{ idx + 1 }}</span>
                  </div>
                  <span
                    class="mt-2 text-[11px] font-semibold leading-tight"
                    :class="idx <= currentStageIndex ? 'text-[#161B30]' : 'text-gray-400'"
                  >
                    {{ step.label }}
                  </span>
                </div>
              </div>
            </div>

            <!-- 3. Clear Action Strip -->
            <div class="mt-6 pt-5 border-t border-gray-100 flex flex-wrap items-center gap-2.5">
              <a
                :href="createPlotWhatsAppLink(activeItem.plot, client, activeItem.interest?.interestType || 'reservation')"
                target="_blank"
                rel="noopener noreferrer"
                class="px-4 py-2 rounded-xl bg-[#161B30] hover:bg-[#1e2545] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all"
              >
                <span class="material-symbols-outlined text-[16px] text-[#FAC030]">chat</span>
                <span>Chat with Estate Desk</span>
              </a>
              <a
                :href="`https://www.google.com/maps/dir/?api=1&destination=${estateStore.layout.gps.entrance.lat},${estateStore.layout.gps.entrance.lng}`"
                target="_blank"
                rel="noopener noreferrer"
                class="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#161B30] text-xs font-semibold inline-flex items-center gap-1.5 transition-all"
              >
                <span class="material-symbols-outlined text-[16px]">directions</span>
                <span>Directions</span>
              </a>
              <button
                v-if="!activeItem.isAssignedOwner"
                type="button"
                @click="removeTrackedPlot(activeItem.plot.id)"
                class="ml-auto text-xs font-medium text-gray-400 hover:text-red-600 px-2 py-1.5 cursor-pointer transition-colors"
              >
                Remove plot
              </button>
            </div>
          </div>

          <!-- CLEAN INTUITIVE WORKSPACE TABS -->
          <div class="px-6 sm:px-7 border-b border-gray-100 flex items-center gap-6 overflow-x-auto">
            <button
              type="button"
              @click="detailTab = 'overview'"
              class="py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer"
              :class="detailTab === 'overview' ? 'border-[#161B30] text-[#161B30]' : 'border-transparent text-gray-400 hover:text-gray-700'"
            >
              Overview &amp; Visit
            </button>
            <button
              type="button"
              @click="detailTab = 'updates'"
              class="py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-all whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer"
              :class="detailTab === 'updates' ? 'border-[#161B30] text-[#161B30]' : 'border-transparent text-gray-400 hover:text-gray-700'"
            >
              <span>Updates &amp; Documents</span>
              <span
                v-if="activeItem.updates.length > 0"
                class="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FAC030]/25 text-[#161B30]"
              >
                {{ activeItem.updates.length }}
              </span>
            </button>
            <button
              type="button"
              @click="detailTab = 'location'"
              class="py-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-all whitespace-nowrap cursor-pointer"
              :class="detailTab === 'location' ? 'border-[#161B30] text-[#161B30]' : 'border-transparent text-gray-400 hover:text-gray-700'"
            >
              Location on Map
            </button>
          </div>

          <!-- =============================================================== -->
          <!-- TAB 1: OVERVIEW & SITE VISIT                                    -->
          <!-- =============================================================== -->
          <div v-if="detailTab === 'overview'" class="p-6 sm:p-7 space-y-7">
            <!-- Hairline Specs Grid -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-y-5 gap-x-6">
              <div>
                <div class="text-[11px] font-medium text-gray-400">Survey Area</div>
                <div class="text-sm font-bold text-[#161B30] mt-0.5">{{ activeItem.plot.areaSqm.toFixed(1) }} m²</div>
              </div>
              <div>
                <div class="text-[11px] font-medium text-gray-400">Dimensions</div>
                <div class="text-sm font-bold text-[#161B30] mt-0.5">{{ activeItem.plot.dimensions || 'Standard' }}</div>
              </div>
              <div>
                <div class="text-[11px] font-medium text-gray-400">Your Request</div>
                <div class="text-sm font-bold text-[#161B30] mt-0.5 capitalize">{{ formatInterestBadge(activeItem.interest) }}</div>
              </div>
              <div>
                <div class="text-[11px] font-medium text-gray-400">Title Documents</div>
                <div class="text-sm font-bold text-[#161B30] mt-0.5">C of O · Survey · Deed</div>
              </div>
            </div>

            <!-- Payment Progress (Shown cleanly when assigned or payments logged) -->
            <div
              v-if="activeItem.isAssignedOwner || activeItem.plot.amountPaidNgn > 0"
              class="p-5 rounded-2xl bg-gray-50 border border-gray-200/70 space-y-3"
            >
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-[#161B30]">Payment progress</span>
                <span class="font-bold text-emerald-700">{{ paymentPercentage }}% paid</span>
              </div>
              <div class="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  class="h-full bg-[#161B30] rounded-full transition-all duration-500"
                  :style="{ width: `${paymentPercentage}%` }"
                ></div>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 pt-1">
                <span>Paid: <strong class="text-[#161B30]">{{ formatNaira(activeItem.plot.amountPaidNgn) }}</strong></span>
                <span>Balance: <strong class="text-[#161B30]">{{ formatNaira(Math.max(0, (activeItem.plot.priceNgn || 0) - (activeItem.plot.amountPaidNgn || 0))) }}</strong></span>
              </div>
            </div>

            <!-- Included Perks -->
            <div class="pt-5 border-t border-gray-100">
              <div class="text-xs font-semibold text-[#161B30] mb-2.5">What's included with this plot</div>
              <div class="flex flex-wrap gap-2">
                <span class="px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">Perimeter Fencing</span>
                <span class="px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">Off-Grid Solar Power</span>
                <span v-if="activeItem.plot.areaSqm >= 350" class="px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200/80 text-xs font-semibold">
                  + 1 Trailer of Cement
                </span>
                <span class="px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">Private Beach &amp; Clinic</span>
                <span class="px-3 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">Allocation Papers</span>
              </div>
            </div>

            <!-- Intuitive Site Visit / Message Head Office Form -->
            <form @submit.prevent="saveBuyerNote" class="pt-6 border-t border-gray-100 space-y-3">
              <div>
                <h3 class="text-sm font-bold text-[#161B30]">Schedule a site visit or send a note</h3>
                <p class="text-xs text-gray-500 mt-0.5">
                  Pick a preferred inspection date or leave a question — our Estate Desk sees it right away.
                </p>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  v-model="noteForm.preferredInspectionDate"
                  type="date"
                  class="px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#161B30] focus:border-[#161B30] outline-none"
                />
                <input
                  v-model="noteForm.message"
                  type="text"
                  placeholder="e.g. Available Saturday morning for site inspection..."
                  class="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#161B30] placeholder-gray-400 focus:border-[#161B30] outline-none"
                />
              </div>
              <div class="flex items-center justify-between pt-1">
                <span v-if="noteSaved" class="text-xs font-semibold text-emerald-600">✓ Sent to Head Office</span>
                <span v-else class="text-[11px] text-gray-400">Direct line: +234 902 570 2172 · 0815 876 1223</span>
                <button
                  type="submit"
                  class="px-4 py-2 rounded-xl bg-[#FAC030] hover:bg-yellow-300 text-[#161B30] text-xs font-bold transition-all cursor-pointer"
                >
                  Send to Desk
                </button>
              </div>
            </form>
          </div>

          <!-- =============================================================== -->
          <!-- TAB 2: LIVE UPDATES & OFFICIAL DOCUMENTS TIMELINE               -->
          <!-- =============================================================== -->
          <div v-if="detailTab === 'updates'" class="p-6 sm:p-7">
            <div v-if="activeItem.updates.length > 0" class="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-gray-200">
              <div
                v-for="upd in activeItem.updates"
                :key="upd.id"
                class="relative"
              >
                <span
                  class="absolute -left-6 top-1 w-4 h-4 rounded-full border-2 border-white shadow-xs flex items-center justify-center"
                  :class="updateDotClass(upd.updateType)"
                ></span>

                <div class="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 class="text-sm font-bold text-[#161B30]">{{ upd.title }}</h4>
                  <span class="text-[11px] text-gray-400">{{ formatDate(upd.createdAt) }}</span>
                </div>
                <p class="text-xs text-gray-600 mt-1 leading-relaxed">{{ upd.body }}</p>
                <a
                  v-if="upd.attachmentUrl"
                  :href="upd.attachmentUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-[#161B30] transition-colors"
                >
                  <span class="material-symbols-outlined text-[15px]">description</span>
                  <span>Open Document</span>
                </a>
              </div>
            </div>

            <div v-else class="py-12 text-center max-w-sm mx-auto">
              <div class="w-12 h-12 rounded-2xl bg-gray-100 text-gray-400 flex items-center justify-center mx-auto mb-3">
                <span class="material-symbols-outlined text-2xl">notifications</span>
              </div>
              <h4 class="text-sm font-bold text-[#161B30]">No updates from Head Office yet</h4>
              <p class="text-xs text-gray-500 mt-1 leading-relaxed">
                Your interest in <strong>{{ activeItem.plot.plotNumber }}</strong> is logged. Status changes, inspection confirmations, payment receipts, and documents will appear here live.
              </p>
            </div>
          </div>

          <!-- =============================================================== -->
          <!-- TAB 3: EXACT PLOT LOCATION MINI-MAP                             -->
          <!-- =============================================================== -->
          <div v-if="detailTab === 'location'" class="p-6 sm:p-7 space-y-3">
            <div class="flex items-center justify-between">
              <p class="text-xs text-gray-500">
                Highlighted in gold inside Solar City Estate, Okpanam.
              </p>
              <a
                :href="`https://www.google.com/maps/dir/?api=1&destination=${estateStore.layout.gps.entrance.lat},${estateStore.layout.gps.entrance.lng}`"
                target="_blank"
                rel="noopener noreferrer"
                class="text-xs font-semibold text-[#161B30] hover:underline inline-flex items-center gap-1"
              >
                <span>Open in Google Maps</span>
                <span class="material-symbols-outlined text-[14px]">open_in_new</span>
              </a>
            </div>
            <SolarCityMap
              mode="mini"
              :selected-plot-id="activeItem.plot.id"
              :highlighted-plot-ids="allMyPlotIds"
            />
          </div>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getClientSession, clientLogout } from '../services/supabase.js'
import { formatDate, formatNaira } from '../services/dataStore.js'
import {
  estateStore,
  getClientTrackedPlots,
  getPlotVisualStyle,
  formatPlotPrice,
  clientSubmitPlotInterest,
  clientRemovePlotInterest,
  createPlotWhatsAppLink,
  syncEstateWithSupabase
} from '../services/estateStore.js'
import SolarCityMap from '../components/SolarCityMap.vue'

const router = useRouter()
const route = useRoute()

const client = ref(getClientSession())
const selectedPlotId = ref(String(route.query.plot || ''))
const detailTab = ref('overview')
const noteSaved = ref(false)
const noteForm = reactive({
  preferredInspectionDate: '',
  message: ''
})

const clientInitial = computed(() =>
  (client.value?.fullName || 'B').trim().charAt(0).toUpperCase()
)

const trackedPlots = computed(() => {
  if (!client.value?.id) return []
  return getClientTrackedPlots(client.value.id)
})

const allMyPlotIds = computed(() => trackedPlots.value.map(t => t.plot.id))

const activeItem = computed(() => {
  if (trackedPlots.value.length === 0) return null
  const found = trackedPlots.value.find(t => t.plot.id === selectedPlotId.value)
  return found || trackedPlots.value[0]
})

function selectPlot(plotId) {
  selectedPlotId.value = plotId
  detailTab.value = 'overview'
}

watch(
  activeItem,
  (item) => {
    if (item) {
      selectedPlotId.value = item.plot.id
      noteForm.preferredInspectionDate = item.interest?.preferredInspectionDate || ''
      noteForm.message = item.interest?.message || ''
    }
  },
  { immediate: true }
)

const totalPaid = computed(() =>
  trackedPlots.value.reduce((sum, t) => sum + (t.isAssignedOwner ? Number(t.plot.amountPaidNgn) || 0 : 0), 0)
)

const totalUpdatesCount = computed(() =>
  trackedPlots.value.reduce((sum, t) => sum + t.updates.length, 0)
)

const acquisitionSteps = [
  { label: 'Interest Logged' },
  { label: 'Site Review' },
  { label: 'Reserved / Paying' },
  { label: 'Allocated' }
]

const currentStageIndex = computed(() => {
  const item = activeItem.value
  if (!item) return 0
  if (item.plot.status === 'sold' && item.isAssignedOwner) return 3
  if (item.isAssignedOwner || ['reserved', 'installment'].includes(item.plot.status)) return 2
  if (item.interest?.requestStatus === 'contacted' || item.interest?.requestStatus === 'approved') return 1
  return 0
})

const paymentPercentage = computed(() => {
  const item = activeItem.value
  if (!item || !item.plot.priceNgn) return 0
  return Math.min(100, Math.round(((item.plot.amountPaidNgn || 0) / item.plot.priceNgn) * 100))
})

function formatInterestBadge(interest) {
  if (!interest) return 'Tracking'
  if (interest.requestStatus === 'approved') return 'Approved'
  if (interest.requestStatus === 'contacted') return 'In Review'
  if (interest.interestType === 'inspection') return 'Inspection'
  if (interest.interestType === 'watchlist') return 'Saved'
  return 'Reservation'
}

function updateDotClass(type) {
  const map = {
    status: 'bg-amber-500',
    inspection: 'bg-blue-500',
    payment: 'bg-emerald-500',
    document: 'bg-purple-500',
    general: 'bg-[#161B30]'
  }
  return map[type] || 'bg-[#161B30]'
}

async function saveBuyerNote() {
  if (!client.value || !activeItem.value) return
  await clientSubmitPlotInterest({
    client: client.value,
    plotId: activeItem.value.plot.id,
    interestType: activeItem.value.interest?.interestType || 'reservation',
    preferredInspectionDate: noteForm.preferredInspectionDate,
    message: noteForm.message
  })
  noteSaved.value = true
  setTimeout(() => {
    noteSaved.value = false
  }, 3000)
}

async function removeTrackedPlot(plotId) {
  if (!client.value) return
  await clientRemovePlotInterest(client.value.id, plotId)
}

async function handleLogout() {
  await clientLogout()
  router.push('/real-estate#solar-city-map')
}

onMounted(() => {
  syncEstateWithSupabase()
})
</script>
