<template>
  <div class="space-y-6">
    <!-- Top Super Admin Estate Header Banner -->
    <div class="bg-[#161B30] text-white rounded-3xl p-6 shadow-md border border-white/10 flex flex-wrap items-center justify-between gap-4">
      <div>
        <div class="flex items-center gap-2 mb-1.5">
          <span class="px-2.5 py-0.5 rounded-full bg-[#FAC030] text-[#161B30] text-[10px] font-extrabold uppercase tracking-wider">
            Super Admin Exclusive
          </span>
          <span
            class="px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
            :class="estateStore.supabaseConnected ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' : 'bg-amber-500/20 text-amber-300 border-amber-400/30'"
          >
            {{ estateStore.supabaseConnected ? '● Supabase Live' : '● Local Mode (Seed to Sync DB)' }}
          </span>
        </div>
        <h2 class="text-xl sm:text-2xl font-extrabold" style="font-family: 'Montserrat', sans-serif;">
          Solar City Estate — Master Plot Control Center
        </h2>
        <p class="text-xs text-gray-300 mt-1">
          Update plot statuses (colors update live), edit pricing &amp; plot specs, approve buyer reservations, and push live updates to the Customer Portal.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          @click="showBulkModal = true"
          class="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px] text-[#FAC030]">layers</span>
          <span>Bulk Zone Pricing / Status</span>
        </button>
        <button
          type="button"
          :disabled="seeding"
          @click="handleSeedSupabase"
          class="px-4 py-2.5 rounded-xl bg-[#FAC030] hover:bg-yellow-300 text-[#161B30] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-60"
        >
          <span class="material-symbols-outlined text-[16px]" :class="seeding ? 'animate-spin' : ''">
            {{ seeding ? 'progress_activity' : 'cloud_upload' }}
          </span>
          <span>{{ seeding ? 'Syncing 105 Plots...' : 'Sync All Plots to Supabase' }}</span>
        </button>
      </div>
    </div>

    <!-- Feedback Toast -->
    <div
      v-if="toast.message"
      class="p-3.5 rounded-2xl text-xs font-bold flex items-center justify-between border shadow-sm"
      :class="toast.type === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'"
    >
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-base">{{ toast.type === 'error' ? 'error' : 'check_circle' }}</span>
        <span>{{ toast.message }}</span>
      </div>
      <button type="button" @click="toast.message = ''" class="opacity-60 hover:opacity-100 cursor-pointer">
        <span class="material-symbols-outlined text-base">close</span>
      </button>
    </div>

    <!-- Estate KPI Strip -->
    <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
      <div class="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-gray-400">Available</div>
        <div class="text-2xl font-extrabold text-emerald-600 mt-0.5">{{ metrics.available }}</div>
      </div>
      <div class="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-gray-400">Reserved</div>
        <div class="text-2xl font-extrabold text-amber-500 mt-0.5">{{ metrics.reserved }}</div>
      </div>
      <div class="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-gray-400">Installment</div>
        <div class="text-2xl font-extrabold text-blue-600 mt-0.5">{{ metrics.installment }}</div>
      </div>
      <div class="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-gray-400">Sold</div>
        <div class="text-2xl font-extrabold text-rose-600 mt-0.5">{{ metrics.sold }}</div>
      </div>
      <div class="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm">
        <div class="text-[10px] font-bold uppercase text-gray-400">Admin Hold</div>
        <div class="text-2xl font-extrabold text-slate-600 mt-0.5">{{ metrics.admin_hold }}</div>
      </div>
      <button
        type="button"
        @click="subView = 'inquiries'"
        class="text-left bg-amber-50 hover:bg-amber-100/80 p-4 rounded-2xl border border-amber-300 shadow-sm transition-all cursor-pointer"
      >
        <div class="text-[10px] font-extrabold uppercase text-amber-800 flex items-center justify-between">
          <span>Buyer Inquiries</span>
          <span v-if="pendingInquiriesCount > 0" class="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
        </div>
        <div class="text-2xl font-extrabold text-[#161B30] mt-0.5">{{ estateStore.interests.length }}</div>
      </button>
      <button
        type="button"
        @click="subView = 'buyers'"
        class="text-left bg-indigo-50 hover:bg-indigo-100/80 p-4 rounded-2xl border border-indigo-200 shadow-sm transition-all cursor-pointer"
      >
        <div class="text-[10px] font-extrabold uppercase text-indigo-800 flex items-center justify-between">
          <span>Portal Buyers</span>
          <span class="material-symbols-outlined text-[14px] text-indigo-600">group</span>
        </div>
        <div class="text-2xl font-extrabold text-[#161B30] mt-0.5">{{ estateStore.clients.length }}</div>
      </button>
    </div>

    <!-- Sub-View Switcher -->
    <div class="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-gray-200 shadow-sm w-fit">
      <button
        type="button"
        @click="subView = 'map'"
        class="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
        :class="subView === 'map' ? 'bg-[#161B30] text-[#FAC030]' : 'text-gray-600 hover:bg-gray-100'"
      >
        <span class="material-symbols-outlined text-[16px]">map</span>
        <span>Interactive Map &amp; Editor</span>
      </button>
      <button
        type="button"
        @click="subView = 'table'"
        class="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
        :class="subView === 'table' ? 'bg-[#161B30] text-[#FAC030]' : 'text-gray-600 hover:bg-gray-100'"
      >
        <span class="material-symbols-outlined text-[16px]">table_rows</span>
        <span>All Plots Table ({{ estateStore.plots.length }})</span>
      </button>
      <button
        type="button"
        @click="subView = 'inquiries'"
        class="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
        :class="subView === 'inquiries' ? 'bg-[#161B30] text-[#FAC030]' : 'text-gray-600 hover:bg-gray-100'"
      >
        <span class="material-symbols-outlined text-[16px]">notifications_active</span>
        <span>Buyer Inquiries &amp; Reservations</span>
        <span
          v-if="pendingInquiriesCount > 0"
          class="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold"
        >
          {{ pendingInquiriesCount }}
        </span>
      </button>
      <button
        type="button"
        @click="subView = 'buyers'"
        class="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
        :class="subView === 'buyers' ? 'bg-[#161B30] text-[#FAC030]' : 'text-gray-600 hover:bg-gray-100'"
      >
        <span class="material-symbols-outlined text-[16px]">group</span>
        <span>Registered Buyers</span>
        <span
          class="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold"
          :class="subView === 'buyers' ? 'bg-[#FAC030]/20 text-[#FAC030]' : 'bg-indigo-100 text-indigo-700'"
        >
          {{ estateStore.clients.length }}
        </span>
      </button>
    </div>

    <!-- ========================================================================= -->
    <!-- SUB-VIEW 1: SPLIT INTERACTIVE MAP + FULL SUPER ADMIN PLOT EDITOR          -->
    <!-- ========================================================================= -->
    <div v-if="subView === 'map'" class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <!-- Interactive Click-to-Edit Map -->
      <div class="xl:col-span-7">
        <SolarCityMap
          mode="admin"
          :selected-plot-id="selectedPlotId"
          @select-plot="selectPlotForEdit"
        />
      </div>

      <!-- Full Plot Details & Updates Editor -->
      <div class="xl:col-span-5 bg-white rounded-3xl border border-gray-200 shadow-lg p-5 sm:p-6">
        <div v-if="editingPlot" class="space-y-5">
          <!-- Editor Header -->
          <div class="flex items-start justify-between gap-2 pb-4 border-b border-gray-100">
            <div>
              <div class="flex items-center gap-2 mb-1">
                <span class="text-[10px] font-mono font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                  {{ editingPlot.id }}
                </span>
                <span
                  class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border"
                  :class="getPlotVisualStyle(editForm).badgeClass"
                >
                  {{ getPlotVisualStyle(editForm).label }}
                </span>
              </div>
              <h3 class="text-lg font-extrabold text-[#161B30]" style="font-family: 'Montserrat', sans-serif;">
                Edit {{ editingPlot.plotNumber }}
              </h3>
            </div>
            <button
              type="button"
              @click="selectedPlotId = ''"
              class="text-gray-400 hover:text-gray-700 p-1 cursor-pointer"
            >
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>

          <!-- 1-Click Color-Coded Status Selector -->
          <div>
            <label class="block text-[11px] font-extrabold uppercase text-gray-500 mb-2">
              Plot Status (Updates Map Color Instantly)
            </label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="st in editableStatuses"
                :key="st.key"
                type="button"
                @click="editForm.status = st.key"
                class="p-2 rounded-xl border text-[11px] font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                :class="
                  editForm.status === st.key
                    ? 'bg-[#161B30] text-white border-[#161B30] ring-2 ring-[#FAC030]'
                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                "
              >
                <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: st.fill }"></span>
                <span>{{ st.shortLabel }}</span>
              </button>
            </div>
          </div>

          <!-- Core Plot Details Form -->
          <form @submit.prevent="savePlotEdits" class="space-y-3.5">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-gray-600 mb-1">Plot Name / Label</label>
                <input
                  v-model="editForm.plotNumber"
                  type="text"
                  required
                  class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-bold focus:border-[#FAC030] outline-none"
                />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-gray-600 mb-1">Estate Zone</label>
                <select
                  v-model="editForm.blockZone"
                  class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-bold bg-white focus:border-[#FAC030] outline-none"
                >
                  <option value="Palacial">Palacial</option>
                  <option value="VIP">VIP</option>
                  <option value="VVIP">VVIP</option>
                  <option value="S.C Island">S.C Island</option>
                  <option value="Amenity">Amenity</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-gray-600 mb-1">Survey Area (sq.m)</label>
                <input
                  v-model.number="editForm.areaSqm"
                  type="number"
                  step="0.001"
                  class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-mono font-bold focus:border-[#FAC030] outline-none"
                />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-gray-600 mb-1">Dimensions</label>
                <input
                  v-model="editForm.dimensions"
                  type="text"
                  placeholder="e.g. 15m × 30m"
                  class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:border-[#FAC030] outline-none"
                />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold text-gray-600 mb-1">Official Price (₦ NGN)</label>
                <input
                  v-model.number="editForm.priceNgn"
                  type="number"
                  min="0"
                  step="100000"
                  placeholder="e.g. 8500000"
                  class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-mono font-bold focus:border-[#FAC030] outline-none"
                />
              </div>
              <div>
                <label class="block text-[11px] font-bold text-gray-600 mb-1">Verified Amount Paid (₦)</label>
                <input
                  v-model.number="editForm.amountPaidNgn"
                  type="number"
                  min="0"
                  step="50000"
                  class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs font-mono font-bold focus:border-[#FAC030] outline-none"
                />
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-bold text-gray-600 mb-1">Payment Plan Terms (Shown to Buyers)</label>
              <input
                v-model="editForm.paymentPlanSummary"
                type="text"
                class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:border-[#FAC030] outline-none"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-gray-600 mb-1">Highlights / Tags (comma-separated)</label>
              <input
                v-model="editForm.featuresText"
                type="text"
                placeholder="Corner Piece, Main Road, Dry Land"
                class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:border-[#FAC030] outline-none"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-gray-600 mb-1">Public Description</label>
              <textarea
                v-model="editForm.publicDescription"
                rows="2"
                class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:border-[#FAC030] outline-none resize-none"
              ></textarea>
            </div>

            <!-- Buyer Allocation -->
            <div class="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 space-y-2.5">
              <div class="text-[11px] font-extrabold uppercase text-[#161B30]">Assigned Buyer / Portal Link</div>
              <select
                v-model="editForm.assignedClientId"
                @change="syncAssignedBuyerName"
                class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white focus:border-[#FAC030] outline-none"
              >
                <option value="">-- Unassigned (No linked buyer account) --</option>
                <option
                  v-for="cli in estateStore.clients"
                  :key="cli.id"
                  :value="cli.id"
                >
                  {{ cli.fullName }} ({{ cli.clientCode }} · {{ cli.email }})
                </option>
              </select>
              <input
                v-model="editForm.assignedClientName"
                type="text"
                placeholder="Or type offline buyer name (private to Admin)"
                class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-white focus:border-[#FAC030] outline-none"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold text-gray-600 mb-1">Private Super Admin Notes (Hidden from Buyers)</label>
              <textarea
                v-model="editForm.adminNotes"
                rows="2"
                placeholder="Internal title notes, broker commission, negotiation history..."
                class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs bg-amber-50/40 focus:border-[#FAC030] outline-none resize-none"
              ></textarea>
            </div>

            <button
              type="submit"
              class="w-full py-3 rounded-xl bg-[#FAC030] hover:bg-yellow-300 text-[#161B30] font-extrabold text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <span class="material-symbols-outlined text-[18px]">save</span>
              <span>Save Plot Details &amp; Update Live Map</span>
            </button>
          </form>

          <!-- PUSH LIVE UPDATE TO CUSTOMER PORTAL -->
          <div class="pt-5 border-t border-gray-200 space-y-3">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-[#161B30] flex items-center gap-1.5">
              <span class="material-symbols-outlined text-[#FAC030] text-[17px]">campaign</span>
              <span>Push Update / Document to Buyer Portal</span>
            </h4>
            <form @submit.prevent="handlePostUpdate" class="space-y-2.5">
              <div class="grid grid-cols-3 gap-2">
                <input
                  v-model="updateForm.title"
                  type="text"
                  required
                  placeholder="Update title (e.g. Receipt Verified)"
                  class="col-span-2 px-3 py-2 rounded-xl border border-gray-300 text-xs focus:border-[#FAC030] outline-none"
                />
                <select
                  v-model="updateForm.updateType"
                  class="px-2.5 py-2 rounded-xl border border-gray-300 text-xs bg-white focus:border-[#FAC030] outline-none"
                >
                  <option value="general">General</option>
                  <option value="status">Status</option>
                  <option value="inspection">Inspection</option>
                  <option value="payment">Payment</option>
                  <option value="document">Document</option>
                </select>
              </div>
              <textarea
                v-model="updateForm.body"
                rows="2"
                required
                placeholder="Write the update visible inside the buyer's Customer Portal..."
                class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:border-[#FAC030] outline-none resize-none"
              ></textarea>
              <input
                v-model="updateForm.attachmentUrl"
                type="url"
                placeholder="Optional document/receipt URL (https://...)"
                class="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs focus:border-[#FAC030] outline-none"
              />
              <button
                type="submit"
                class="w-full py-2.5 rounded-xl bg-[#161B30] hover:bg-[#1e2545] text-[#FAC030] text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span class="material-symbols-outlined text-[16px]">send</span>
                <span>Publish Update to Interested Buyer(s)</span>
              </button>
            </form>

            <!-- Recent Updates for This Plot -->
            <div v-if="selectedPlotUpdates.length > 0" class="space-y-2 pt-2">
              <div class="text-[10px] font-bold uppercase text-gray-400">Recent Plot Timeline ({{ selectedPlotUpdates.length }})</div>
              <div
                v-for="u in selectedPlotUpdates.slice(0, 4)"
                :key="u.id"
                class="p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-[11px]"
              >
                <div class="flex justify-between font-bold text-[#161B30]">
                  <span>{{ u.title }}</span>
                  <span class="text-[10px] text-gray-400 font-normal">{{ formatDate(u.createdAt) }}</span>
                </div>
                <p class="text-gray-600 mt-0.5">{{ u.body }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- No Plot Selected Empty State -->
        <div v-else class="py-16 text-center px-4">
          <div class="w-16 h-16 rounded-2xl bg-[#FAC030]/20 text-[#161B30] flex items-center justify-center mx-auto mb-4">
            <span class="material-symbols-outlined text-3xl">edit_location_alt</span>
          </div>
          <h3 class="text-base font-extrabold text-[#161B30]">Click Any Plot on the Map to Edit</h3>
          <p class="text-xs text-gray-500 mt-1.5 leading-relaxed">
            Select any parcel on the Solar City layout to change its status color, update price &amp; dimensions, assign a buyer, or publish an update straight to their Customer Portal.
          </p>
        </div>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- SUB-VIEW 2: ALL PLOTS INVENTORY TABLE                                     -->
    <!-- ========================================================================= -->
    <div v-if="subView === 'table'" class="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
      <div class="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <input
            v-model="tableSearch"
            type="text"
            placeholder="Search plot number, zone, or buyer..."
            class="px-3.5 py-2 rounded-xl border border-gray-300 text-xs w-60 outline-none focus:border-[#FAC030]"
          />
          <select
            v-model="tableZone"
            class="px-3 py-2 rounded-xl border border-gray-300 text-xs font-bold bg-white outline-none"
          >
            <option value="all">All Zones</option>
            <option value="Palacial">Palacial</option>
            <option value="VIP">VIP</option>
            <option value="VVIP">VVIP</option>
            <option value="S.C Island">S.C Island</option>
            <option value="Amenity">Amenities</option>
          </select>
          <select
            v-model="tableStatus"
            class="px-3 py-2 rounded-xl border border-gray-300 text-xs font-bold bg-white outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="installment">Installment</option>
            <option value="sold">Sold</option>
            <option value="admin_hold">Admin Hold</option>
          </select>
        </div>
        <div class="text-xs font-bold text-gray-500">
          Showing {{ filteredTablePlots.length }} of {{ estateStore.plots.length }} parcels
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead class="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase text-[10px] font-extrabold">
            <tr>
              <th class="py-3 px-4">Plot</th>
              <th class="py-3 px-4">Zone</th>
              <th class="py-3 px-4">Area &amp; Dimensions</th>
              <th class="py-3 px-4">Price (₦)</th>
              <th class="py-3 px-4">Status</th>
              <th class="py-3 px-4">Assigned Buyer</th>
              <th class="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr
              v-for="p in filteredTablePlots"
              :key="p.id"
              class="hover:bg-gray-50/80 transition-colors"
            >
              <td class="py-3 px-4 font-extrabold text-[#161B30]">{{ p.plotNumber }}</td>
              <td class="py-3 px-4 font-semibold text-gray-600">{{ p.blockZone }}</td>
              <td class="py-3 px-4">
                <div class="font-bold text-gray-800">{{ p.areaSqm.toFixed(2) }} sq.m</div>
                <div class="text-[10px] text-gray-400">{{ p.dimensions }}</div>
              </td>
              <td class="py-3 px-4 font-mono font-bold text-[#161B30]">{{ formatPlotPrice(p.priceNgn) }}</td>
              <td class="py-3 px-4">
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border"
                  :class="getPlotVisualStyle(p).badgeClass"
                >
                  <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: getPlotVisualStyle(p).fill }"></span>
                  {{ getPlotVisualStyle(p).shortLabel }}
                </span>
              </td>
              <td class="py-3 px-4 text-gray-600 font-medium">
                {{ p.assignedClientName || '—' }}
              </td>
              <td class="py-3 px-4 text-right">
                <button
                  type="button"
                  @click="jumpToPlotEditor(p)"
                  class="px-3 py-1.5 rounded-lg bg-[#161B30] hover:bg-[#1e2545] text-[#FAC030] font-bold text-[11px] cursor-pointer"
                >
                  Edit Plot
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- SUB-VIEW 3: BUYER INQUIRIES & RESERVATION QUEUE                           -->
    <!-- ========================================================================= -->
    <div v-if="subView === 'inquiries'" class="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
      <div class="p-5 border-b border-gray-100">
        <h3 class="text-base font-extrabold text-[#161B30]">
          Registered Buyer Plot Interests &amp; Reservation Requests
        </h3>
        <p class="text-xs text-gray-500 mt-0.5">
          Approve a buyer's request to reserve the plot on the live map, link it to their Buyer Portal, and notify them automatically.
        </p>
      </div>

      <div v-if="estateStore.interests.length === 0" class="p-12 text-center text-xs text-gray-500">
        <span class="material-symbols-outlined text-4xl text-gray-300 block mb-2">inbox</span>
        No buyer plot inquiries submitted yet. Once visitors register on <strong>/real-estate</strong> to reserve or inspect a plot, their requests appear here immediately.
      </div>

      <div v-else class="divide-y divide-gray-100">
        <div
          v-for="inq in estateStore.interests"
          :key="inq.id"
          class="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-gray-50/70"
        >
          <div class="space-y-1 max-w-xl">
            <div class="flex flex-wrap items-center gap-2">
              <span class="px-2.5 py-0.5 rounded-lg bg-[#161B30] text-[#FAC030] text-[11px] font-extrabold">
                {{ getPlotName(inq.plotId) }}
              </span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-blue-100 text-blue-800">
                {{ inq.interestType }}
              </span>
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase"
                :class="
                  inq.requestStatus === 'approved'
                    ? 'bg-emerald-100 text-emerald-800'
                    : inq.requestStatus === 'declined'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-amber-100 text-amber-800'
                "
              >
                {{ inq.requestStatus }}
              </span>
              <span class="text-[10px] text-gray-400 font-mono">{{ formatDate(inq.createdAt) }}</span>
            </div>

            <div class="text-sm font-extrabold text-[#161B30]">
              {{ inq.clientName }}
              <span v-if="inq.clientCode" class="text-xs font-mono font-semibold text-gray-500 ml-1">({{ inq.clientCode }})</span>
            </div>
            <div class="text-xs text-gray-600">
              📞 {{ inq.clientPhone || 'N/A' }} · ✉️ {{ inq.clientEmail || 'N/A' }}
              <span v-if="inq.preferredInspectionDate" class="ml-2 font-bold text-[#161B30]">
                · Preferred Visit: {{ inq.preferredInspectionDate }}
              </span>
            </div>
            <p v-if="inq.message" class="text-xs text-gray-500 italic bg-gray-100 px-3 py-1.5 rounded-lg">
              "{{ inq.message }}"
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              v-if="inq.requestStatus !== 'approved'"
              type="button"
              @click="handleApproveInquiry(inq)"
              class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer shadow-sm"
            >
              ✓ Approve &amp; Reserve Plot
            </button>
            <button
              v-if="inq.requestStatus === 'pending'"
              type="button"
              @click="handleMarkContacted(inq)"
              class="px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer"
            >
              Mark Contacted
            </button>
            <button
              type="button"
              @click="jumpToPlotById(inq.plotId)"
              class="px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold cursor-pointer"
            >
              Edit Plot
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- SUB-VIEW 4: REGISTERED CUSTOMER PORTAL BUYERS DIRECTORY                   -->
    <!-- ========================================================================= -->
    <div v-if="subView === 'buyers'" class="bg-white rounded-3xl border border-gray-200 shadow-lg overflow-hidden">
      <!-- Directory Header & Search -->
      <div class="p-4 sm:p-5 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 class="text-base font-extrabold text-[#161B30]" style="font-family: 'Montserrat', sans-serif;">
            Registered Portal Buyers ({{ estateStore.clients.length }})
          </h3>
          <p class="text-xs text-gray-500 mt-0.5">
            Every customer who created a Solar City Buyer Portal account — including sign-ups before selecting a plot.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <!-- Filter Pills -->
          <div class="inline-flex bg-gray-100 p-1 rounded-xl text-[11px] font-bold">
            <button
              type="button"
              @click="buyerFilter = 'all'"
              class="px-2.5 py-1 rounded-lg transition-all cursor-pointer"
              :class="buyerFilter === 'all' ? 'bg-white text-[#161B30] shadow-sm' : 'text-gray-500 hover:text-gray-800'"
            >
              All ({{ estateStore.clients.length }})
            </button>
            <button
              type="button"
              @click="buyerFilter = 'active'"
              class="px-2.5 py-1 rounded-lg transition-all cursor-pointer"
              :class="buyerFilter === 'active' ? 'bg-white text-[#161B30] shadow-sm' : 'text-gray-500 hover:text-gray-800'"
            >
              With Plots ({{ buyersWithPlotsCount }})
            </button>
            <button
              type="button"
              @click="buyerFilter = 'unassigned'"
              class="px-2.5 py-1 rounded-lg transition-all cursor-pointer"
              :class="buyerFilter === 'unassigned' ? 'bg-white text-[#161B30] shadow-sm' : 'text-gray-500 hover:text-gray-800'"
            >
              No Plot Yet ({{ estateStore.clients.length - buyersWithPlotsCount }})
            </button>
          </div>

          <!-- Search Box -->
          <div class="relative">
            <span class="material-symbols-outlined text-gray-400 text-[16px] absolute left-3 top-1/2 -translate-y-1/2">search</span>
            <input
              v-model="buyerSearch"
              type="text"
              placeholder="Search name, email, phone, ID..."
              class="pl-8 pr-3 py-2 rounded-xl border border-gray-300 text-xs focus:border-[#161B30] outline-none w-56 sm:w-64"
            />
          </div>

          <!-- Refresh -->
          <button
            type="button"
            @click="refreshBuyers"
            :disabled="refreshingBuyers"
            class="px-3 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
            title="Sync latest registrations from Supabase"
          >
            <span class="material-symbols-outlined text-[15px]" :class="{ 'animate-spin': refreshingBuyers }">sync</span>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="filteredBuyers.length === 0" class="p-12 text-center">
        <div class="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto mb-3">
          <span class="material-symbols-outlined text-2xl">person_search</span>
        </div>
        <h4 class="text-sm font-extrabold text-[#161B30]">
          {{ estateStore.clients.length === 0 ? 'No Registered Buyers Yet' : 'No Matching Buyers Found' }}
        </h4>
        <p class="text-xs text-gray-500 max-w-md mx-auto mt-1">
          {{
            estateStore.clients.length === 0
              ? 'Whenever someone signs up at /client-portal/login or from the Solar City map, their profile will appear here automatically.'
              : 'Try clearing your search query or switching the filter tab above.'
          }}
        </p>
      </div>

      <!-- Buyers Table -->
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-gray-50 text-[10px] font-extrabold uppercase tracking-wider text-gray-500 border-b border-gray-100">
              <th class="px-5 py-3">Buyer</th>
              <th class="px-4 py-3">Contact</th>
              <th class="px-4 py-3">Tracked &amp; Assigned Plots</th>
              <th class="px-4 py-3">Registered</th>
              <th class="px-5 py-3 text-right">Quick Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 text-xs">
            <tr v-for="entry in filteredBuyers" :key="entry.client.id" class="hover:bg-gray-50/80 transition-colors">
              <!-- Buyer Identity -->
              <td class="px-5 py-3.5 align-top">
                <div class="flex items-center gap-3">
                  <div class="w-9 h-9 rounded-xl bg-[#161B30] text-[#FAC030] font-extrabold text-sm flex items-center justify-center shrink-0">
                    {{ (entry.client.fullName || 'B').charAt(0).toUpperCase() }}
                  </div>
                  <div class="min-w-0">
                    <div class="font-extrabold text-[#161B30] truncate">{{ entry.client.fullName }}</div>
                    <div class="flex items-center gap-1.5 mt-0.5">
                      <span v-if="entry.client.clientCode" class="font-mono text-[10px] font-bold bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                        {{ entry.client.clientCode }}
                      </span>
                      <span
                        v-if="String(entry.client.id).startsWith('local-')"
                        class="text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200"
                        title="Saved on this device (local fallback)"
                      >
                        Local
                      </span>
                    </div>
                  </div>
                </div>
              </td>

              <!-- Contact Info -->
              <td class="px-4 py-3.5 align-top">
                <div class="space-y-1">
                  <a
                    v-if="entry.client.email"
                    :href="`mailto:${entry.client.email}`"
                    class="text-gray-700 hover:text-[#161B30] font-medium flex items-center gap-1.5"
                  >
                    <span class="material-symbols-outlined text-[14px] text-gray-400">mail</span>
                    <span class="truncate max-w-[200px]">{{ entry.client.email }}</span>
                  </a>
                  <a
                    v-if="entry.client.phone"
                    :href="`tel:${entry.client.phone}`"
                    class="text-gray-700 hover:text-[#161B30] font-mono font-semibold flex items-center gap-1.5"
                  >
                    <span class="material-symbols-outlined text-[14px] text-gray-400">call</span>
                    <span>{{ entry.client.phone }}</span>
                  </a>
                  <div v-if="entry.client.address" class="text-[11px] text-gray-400 flex items-center gap-1.5">
                    <span class="material-symbols-outlined text-[13px]">location_on</span>
                    <span class="truncate max-w-[210px]">{{ entry.client.address }}</span>
                  </div>
                </div>
              </td>

              <!-- Tracked & Assigned Plots -->
              <td class="px-4 py-3.5 align-top">
                <div v-if="entry.trackedPlots.length > 0" class="flex flex-wrap gap-1.5 max-w-xs">
                  <button
                    v-for="tp in entry.trackedPlots"
                    :key="tp.plot.id"
                    type="button"
                    @click="jumpToPlotById(tp.plot.id)"
                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all hover:opacity-85 cursor-pointer"
                    :class="getPlotVisualStyle(tp.plot).badgeClass"
                    :title="`Click to edit ${tp.plot.plotNumber} on the map`"
                  >
                    <span>{{ tp.plot.plotNumber }}</span>
                    <span
                      v-if="tp.isAssignedOwner"
                      class="px-1 py-0.2 rounded bg-black/10 text-[9px] uppercase font-extrabold"
                    >
                      Assigned
                    </span>
                    <span
                      v-else-if="tp.interest?.requestStatus"
                      class="px-1 py-0.2 rounded bg-black/10 text-[9px] uppercase font-bold"
                    >
                      {{ tp.interest.requestStatus }}
                    </span>
                  </button>
                </div>
                <span v-else class="inline-flex items-center gap-1 text-[11px] text-gray-400 bg-gray-100 px-2.5 py-1 rounded-lg font-medium">
                  <span class="material-symbols-outlined text-[13px]">hourglass_empty</span>
                  No plot selected yet
                </span>
              </td>

              <!-- Registration Date -->
              <td class="px-4 py-3.5 align-top whitespace-nowrap text-gray-500 font-mono text-[11px]">
                {{ formatDate(entry.client.createdAt) }}
              </td>

              <!-- Actions -->
              <td class="px-5 py-3.5 align-top">
                <div class="flex items-center justify-end gap-1.5 flex-wrap">
                  <a
                    v-if="entry.client.phone"
                    :href="createBuyerWhatsAppLink(entry.client)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                    title="Message buyer on WhatsApp"
                  >
                    <span class="material-symbols-outlined text-[14px]">chat</span>
                    <span>WhatsApp</span>
                  </a>
                  <a
                    v-if="entry.client.phone"
                    :href="`tel:${entry.client.phone}`"
                    class="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                    title="Call buyer"
                  >
                    <span class="material-symbols-outlined text-[14px]">call</span>
                    <span>Call</span>
                  </a>
                  <button
                    type="button"
                    @click="openQuickAssign(entry.client)"
                    class="px-2.5 py-1.5 rounded-lg bg-[#161B30] hover:bg-[#232b4a] text-[#FAC030] text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span class="material-symbols-outlined text-[14px]">add_location_alt</span>
                    <span>Assign Plot</span>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- QUICK ASSIGN PLOT TO BUYER MODAL                                          -->
    <!-- ========================================================================= -->
    <div
      v-if="assignTargetBuyer"
      class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="assignTargetBuyer = null"
    >
      <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4">
        <div class="flex items-start justify-between gap-2 pb-3 border-b border-gray-100">
          <div>
            <h3 class="text-base font-extrabold text-[#161B30]">Assign Plot to Buyer</h3>
            <p class="text-xs text-gray-500 mt-0.5">
              {{ assignTargetBuyer.fullName }}
              <span v-if="assignTargetBuyer.clientCode" class="font-mono text-gray-400">({{ assignTargetBuyer.clientCode }})</span>
            </p>
          </div>
          <button type="button" @click="assignTargetBuyer = null" class="text-gray-400 hover:text-gray-700 cursor-pointer">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <form @submit.prevent="handleQuickAssignSubmit" class="space-y-3.5">
          <div>
            <label class="block text-xs font-bold text-gray-700 mb-1">Select Plot *</label>
            <select
              v-model="quickAssignForm.plotId"
              required
              class="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-xs font-bold bg-white outline-none focus:border-[#161B30]"
            >
              <option value="" disabled>-- Choose a Solar City plot --</option>
              <option v-for="p in assignablePlots" :key="p.id" :value="p.id">
                {{ p.plotNumber }} ({{ p.blockZone }} · {{ p.areaSqm }} m² · {{ getPlotVisualStyle(p).label }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-700 mb-1">Set Plot Status *</label>
            <select
              v-model="quickAssignForm.status"
              class="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-xs font-bold bg-white outline-none focus:border-[#161B30]"
            >
              <option value="reserved">Reserved (Amber)</option>
              <option value="installment">Installment Plan (Blue)</option>
              <option value="sold">Sold / Allocated (Rose)</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-700 mb-1">Initial Amount Paid (₦ NGN — optional)</label>
            <input
              v-model.number="quickAssignForm.amountPaidNgn"
              type="number"
              min="0"
              step="100000"
              placeholder="e.g. 5000000"
              class="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-xs font-mono font-bold outline-none focus:border-[#161B30]"
            />
          </div>

          <div class="flex justify-end gap-2 pt-3">
            <button
              type="button"
              @click="assignTargetBuyer = null"
              class="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              class="px-5 py-2 rounded-xl bg-[#FAC030] hover:bg-yellow-300 text-[#161B30] text-xs font-extrabold cursor-pointer"
            >
              Confirm Assignment
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- ========================================================================= -->
    <!-- BULK ZONE PRICING & STATUS MODAL                                          -->
    <!-- ========================================================================= -->
    <div
      v-if="showBulkModal"
      class="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      @click.self="showBulkModal = false"
    >
      <div class="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-gray-100">
          <h3 class="text-base font-extrabold text-[#161B30]">Bulk Update by Estate Zone</h3>
          <button type="button" @click="showBulkModal = false" class="text-gray-400 hover:text-gray-700 cursor-pointer">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <form @submit.prevent="handleBulkSubmit" class="space-y-3.5">
          <div>
            <label class="block text-xs font-bold text-gray-700 mb-1">Target Zone *</label>
            <select
              v-model="bulkForm.zone"
              class="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-xs font-bold bg-white outline-none"
            >
              <option value="Palacial">Palacial Zone (4 plots)</option>
              <option value="VIP">VIP Corridor (65 plots)</option>
              <option value="VVIP">VVIP Exclusive (22 plots)</option>
              <option value="S.C Island">S.C Island Waterfront (11 plots)</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-700 mb-1">Set Base Price for Zone (₦ NGN — leave blank to keep existing)</label>
            <input
              v-model="bulkForm.priceNgn"
              type="number"
              min="0"
              step="100000"
              placeholder="e.g. 12000000"
              class="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-xs font-mono font-bold outline-none"
            />
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-700 mb-1">Change Status (Optional)</label>
            <select
              v-model="bulkForm.status"
              class="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-xs font-bold bg-white outline-none"
            >
              <option value="">-- Keep Individual Plot Statuses --</option>
              <option value="available">Mark All Available (Emerald)</option>
              <option value="admin_hold">Place All on Management Hold (Slate)</option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-gray-700 mb-1">Payment Plan Terms (Optional)</label>
            <input
              v-model="bulkForm.paymentPlanSummary"
              type="text"
              placeholder="e.g. 30% initial deposit, spread balance over 6 months"
              class="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-xs outline-none"
            />
          </div>

          <div class="flex justify-end gap-2 pt-3">
            <button
              type="button"
              @click="showBulkModal = false"
              class="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              class="px-5 py-2 rounded-xl bg-[#FAC030] hover:bg-yellow-300 text-[#161B30] text-xs font-extrabold cursor-pointer"
            >
              Apply Bulk Update
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { formatDate } from '../services/dataStore.js'
import {
  estateStore,
  PLOT_STATUS_CONFIG,
  getPlotVisualStyle,
  formatPlotPrice,
  getClientTrackedPlots,
  createBuyerWhatsAppLink,
  syncEstateWithSupabase,
  adminUpdatePlot,
  adminBulkUpdatePlots,
  adminPostPlotUpdate,
  adminUpdateInterestStatus,
  seedAllPlotsToSupabase
} from '../services/estateStore.js'
import SolarCityMap from './SolarCityMap.vue'

const subView = ref('map')
const selectedPlotId = ref('')
const seeding = ref(false)
const showBulkModal = ref(false)
const toast = reactive({ message: '', type: 'success' })

const tableSearch = ref('')
const tableZone = ref('all')
const tableStatus = ref('all')

const buyerSearch = ref('')
const buyerFilter = ref('all')
const refreshingBuyers = ref(false)
const assignTargetBuyer = ref(null)
const quickAssignForm = reactive({
  plotId: '',
  status: 'reserved',
  amountPaidNgn: 0
})

const editableStatuses = [
  PLOT_STATUS_CONFIG.available,
  PLOT_STATUS_CONFIG.reserved,
  PLOT_STATUS_CONFIG.installment,
  PLOT_STATUS_CONFIG.sold,
  PLOT_STATUS_CONFIG.admin_hold,
  PLOT_STATUS_CONFIG.amenity
]

const editForm = reactive({
  plotNumber: '',
  blockZone: 'VIP',
  category: 'residential',
  areaSqm: 0,
  dimensions: '',
  priceNgn: 0,
  amountPaidNgn: 0,
  paymentPlanSummary: '',
  featuresText: '',
  publicDescription: '',
  adminNotes: '',
  status: 'available',
  assignedClientId: '',
  assignedClientName: ''
})

const updateForm = reactive({
  title: '',
  body: '',
  updateType: 'general',
  attachmentUrl: ''
})

const bulkForm = reactive({
  zone: 'VIP',
  priceNgn: '',
  status: '',
  paymentPlanSummary: ''
})

const editingPlot = computed(() => {
  if (!selectedPlotId.value) return null
  return estateStore.plots.find(p => p.id === selectedPlotId.value) || null
})

const selectedPlotUpdates = computed(() => {
  if (!selectedPlotId.value) return []
  return estateStore.updates.filter(u => u.plotId === selectedPlotId.value)
})

const metrics = computed(() => {
  const m = { available: 0, reserved: 0, installment: 0, sold: 0, admin_hold: 0 }
  estateStore.plots.forEach(p => {
    if (p.category !== 'amenity' && p.category !== 'green_zone' && m[p.status] !== undefined) {
      m[p.status]++
    }
  })
  return m
})

const pendingInquiriesCount = computed(() =>
  estateStore.interests.filter(i => i.requestStatus === 'pending').length
)

const buyersWithPlots = computed(() =>
  estateStore.clients.map(client => ({
    client,
    trackedPlots: getClientTrackedPlots(client.id)
  }))
)

const buyersWithPlotsCount = computed(() =>
  buyersWithPlots.value.filter(entry => entry.trackedPlots.length > 0).length
)

const filteredBuyers = computed(() => {
  const q = buyerSearch.value.trim().toLowerCase()
  return buyersWithPlots.value.filter(({ client, trackedPlots }) => {
    if (buyerFilter.value === 'active' && trackedPlots.length === 0) return false
    if (buyerFilter.value === 'unassigned' && trackedPlots.length > 0) return false
    if (q) {
      const matchClient =
        (client.fullName || '').toLowerCase().includes(q) ||
        (client.email || '').toLowerCase().includes(q) ||
        (client.phone || '').toLowerCase().includes(q) ||
        (client.clientCode || '').toLowerCase().includes(q) ||
        (client.address || '').toLowerCase().includes(q)
      const matchPlot = trackedPlots.some(tp =>
        (tp.plot.plotNumber || '').toLowerCase().includes(q)
      )
      return matchClient || matchPlot
    }
    return true
  })
})

const assignablePlots = computed(() =>
  estateStore.plots.filter(p => p.category !== 'amenity' && p.category !== 'green_zone')
)

const filteredTablePlots = computed(() => {
  const q = tableSearch.value.trim().toLowerCase()
  return estateStore.plots.filter(p => {
    if (tableZone.value !== 'all' && p.blockZone !== tableZone.value) return false
    if (tableStatus.value !== 'all' && p.status !== tableStatus.value) return false
    if (q) {
      return (
        p.plotNumber.toLowerCase().includes(q) ||
        p.blockZone.toLowerCase().includes(q) ||
        (p.assignedClientName || '').toLowerCase().includes(q)
      )
    }
    return true
  })
})

function showToast(message, type = 'success') {
  toast.message = message
  toast.type = type
  setTimeout(() => {
    if (toast.message === message) toast.message = ''
  }, 5000)
}

function selectPlotForEdit(plot) {
  if (!plot) {
    selectedPlotId.value = ''
    return
  }
  selectedPlotId.value = plot.id
  editForm.plotNumber = plot.plotNumber
  editForm.blockZone = plot.blockZone
  editForm.category = plot.category
  editForm.areaSqm = plot.areaSqm
  editForm.dimensions = plot.dimensions
  editForm.priceNgn = plot.priceNgn
  editForm.amountPaidNgn = plot.amountPaidNgn || 0
  editForm.paymentPlanSummary = plot.paymentPlanSummary || ''
  editForm.featuresText = (plot.features || []).join(', ')
  editForm.publicDescription = plot.publicDescription || ''
  editForm.adminNotes = plot.adminNotes || ''
  editForm.status = plot.status
  editForm.assignedClientId = plot.assignedClientId || ''
  editForm.assignedClientName = plot.assignedClientName || ''
}

function syncAssignedBuyerName() {
  const cli = estateStore.clients.find(c => c.id === editForm.assignedClientId)
  if (cli) {
    editForm.assignedClientName = cli.fullName
  }
}

function jumpToPlotEditor(plot) {
  selectPlotForEdit(plot)
  subView.value = 'map'
}

function jumpToPlotById(plotId) {
  const plot = estateStore.plots.find(p => p.id === plotId)
  if (plot) jumpToPlotEditor(plot)
}

function getPlotName(plotId) {
  return estateStore.plots.find(p => p.id === plotId)?.plotNumber || plotId
}

async function savePlotEdits() {
  if (!editingPlot.value) return
  const features = editForm.featuresText
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)

  const res = await adminUpdatePlot(editingPlot.value.id, {
    plotNumber: editForm.plotNumber,
    blockZone: editForm.blockZone,
    areaSqm: editForm.areaSqm,
    dimensions: editForm.dimensions,
    priceNgn: editForm.priceNgn,
    amountPaidNgn: editForm.amountPaidNgn,
    paymentPlanSummary: editForm.paymentPlanSummary,
    features,
    publicDescription: editForm.publicDescription,
    adminNotes: editForm.adminNotes,
    status: editForm.status,
    assignedClientId: editForm.assignedClientId || null,
    assignedClientName: editForm.assignedClientName
  })

  if (res.success) {
    showToast(`Saved ${editForm.plotNumber} — map colors & Buyer Portal updated live!`)
  } else {
    showToast(res.error || 'Could not update plot.', 'error')
  }
}

async function handlePostUpdate() {
  if (!editingPlot.value) return
  await adminPostPlotUpdate({
    plotId: editingPlot.value.id,
    targetClientId: editForm.assignedClientId || null,
    title: updateForm.title,
    body: updateForm.body,
    updateType: updateForm.updateType,
    attachmentUrl: updateForm.attachmentUrl,
    visibleToClient: true
  })
  updateForm.title = ''
  updateForm.body = ''
  updateForm.attachmentUrl = ''
  showToast(`Published update to Buyer Portal for ${editingPlot.value.plotNumber}!`)
}

async function handleApproveInquiry(inq) {
  await adminUpdateInterestStatus(inq.id, 'approved', { reservePlot: true })
  showToast(`Approved & Reserved ${getPlotName(inq.plotId)} for ${inq.clientName}!`)
}

async function handleMarkContacted(inq) {
  await adminUpdateInterestStatus(inq.id, 'contacted')
  showToast(`Marked ${inq.clientName}'s request as Contacted and updated their Buyer Portal.`)
}

async function handleBulkSubmit() {
  const targetIds = estateStore.plots
    .filter(p => p.blockZone === bulkForm.zone)
    .map(p => p.id)

  const patch = {}
  if (bulkForm.priceNgn !== '' && bulkForm.priceNgn !== null) {
    patch.priceNgn = Number(bulkForm.priceNgn)
  }
  if (bulkForm.status) patch.status = bulkForm.status
  if (bulkForm.paymentPlanSummary.trim()) patch.paymentPlanSummary = bulkForm.paymentPlanSummary.trim()

  const res = await adminBulkUpdatePlots(targetIds, patch)
  showBulkModal.value = false
  showToast(`Bulk updated ${res.count} plots in the ${bulkForm.zone} zone!`)
}

async function refreshBuyers() {
  refreshingBuyers.value = true
  try {
    await syncEstateWithSupabase()
    showToast(`Synced ${estateStore.clients.length} registered portal buyers.`)
  } finally {
    refreshingBuyers.value = false
  }
}

function openQuickAssign(client) {
  assignTargetBuyer.value = client
  quickAssignForm.plotId = ''
  quickAssignForm.status = 'reserved'
  quickAssignForm.amountPaidNgn = 0
}

async function handleQuickAssignSubmit() {
  if (!assignTargetBuyer.value || !quickAssignForm.plotId) return
  const buyer = assignTargetBuyer.value
  const plot = estateStore.plots.find(p => p.id === quickAssignForm.plotId)
  if (!plot) return

  const res = await adminUpdatePlot(plot.id, {
    status: quickAssignForm.status,
    assignedClientId: buyer.id,
    assignedClientName: buyer.fullName,
    amountPaidNgn: Number(quickAssignForm.amountPaidNgn) || plot.amountPaidNgn || 0
  })

  if (res.success) {
    assignTargetBuyer.value = null
    showToast(`Assigned ${plot.plotNumber} to ${buyer.fullName} — Buyer Portal updated live!`)
  } else {
    showToast(res.error || 'Could not assign plot.', 'error')
  }
}

async function handleSeedSupabase() {
  seeding.value = true
  try {
    const res = await seedAllPlotsToSupabase()
    if (res.success) {
      showToast(`Synced all ${res.count} Solar City plots into Supabase live database!`)
    } else {
      showToast(`Supabase sync notice: ${res.error}. Make sure you ran supabase_estate_plots_migration.sql and signed in as Super Admin.`, 'error')
    }
  } finally {
    seeding.value = false
  }
}
</script>
