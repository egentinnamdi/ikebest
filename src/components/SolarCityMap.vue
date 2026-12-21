<template>
  <div class="w-full">
    <!-- Minimalistic Control Bar (hidden in compact mini mode) -->
    <div
      v-if="mode !== 'mini'"
      class="flex flex-wrap items-center justify-between gap-2.5 mb-3 bg-white px-3 py-2.5 rounded-2xl border border-gray-200/90 shadow-xs"
    >
      <!-- Dual Mode Switcher: Satellite View FIRST (Default), Estate Layout SECOND -->
      <div class="inline-flex items-center bg-[#f1f3f7] p-1 rounded-xl">
        <button
          type="button"
          @click="switchToSatellite"
          class="px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          :class="
            mapTab === 'satellite'
              ? 'bg-[#161B30] text-[#FAC030] shadow-xs'
              : 'text-gray-600 hover:text-[#161B30]'
          "
        >
          <span class="material-symbols-outlined text-[15px]">satellite_alt</span>
          <span>Satellite View</span>
        </button>
        <button
          type="button"
          @click="mapTab = 'layout'"
          class="px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          :class="
            mapTab === 'layout'
              ? 'bg-[#161B30] text-[#FAC030] shadow-xs'
              : 'text-gray-600 hover:text-[#161B30]'
          "
        >
          <span class="material-symbols-outlined text-[15px]">grid_view</span>
          <span>Estate Layout</span>
        </button>
      </div>

      <!-- Compact Search, Zone Filter & Directions -->
      <div class="flex flex-wrap items-center gap-2">
        <div class="relative">
          <span class="material-symbols-outlined absolute left-2.5 top-1.5 text-gray-400 text-[16px]">search</span>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search plot..."
            class="pl-8 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-gray-800 outline-none focus:border-[#FAC030] w-36 sm:w-44"
          />
        </div>

        <select
          v-model="zoneFilter"
          @change="focusZone(zoneFilter)"
          class="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-700 outline-none focus:border-[#FAC030] cursor-pointer"
        >
          <option value="all">All Zones ({{ sellableCount }})</option>
          <option value="Palacial">Palacial (4)</option>
          <option value="VIP">VIP (65)</option>
          <option value="VVIP">VVIP (22)</option>
          <option value="S.C Island">S.C Island (11)</option>
        </select>

        <a
          v-if="mapTab === 'satellite'"
          :href="`https://www.google.com/maps/dir/?api=1&destination=${estateStore.layout.gps.entrance.lat},${estateStore.layout.gps.entrance.lng}`"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FAC030] hover:bg-yellow-300 text-[#161B30] text-xs font-bold transition-all"
          title="Get Google Maps directions to Solar City Estate"
        >
          <span class="material-symbols-outlined text-[15px]">directions</span>
          <span class="hidden sm:inline">Directions</span>
        </a>
      </div>
    </div>

    <!-- Minimal Inline Status Legend Pills (Click to Filter) -->
    <div
      v-if="mode !== 'mini'"
      class="flex flex-wrap items-center gap-1.5 mb-3"
    >
      <button
        v-for="item in legendItems"
        :key="item.key"
        type="button"
        @click="toggleStatusFilter(item.key)"
        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer"
        :class="
          statusFilter === item.key
            ? 'bg-[#161B30] text-white border-[#161B30]'
            : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
        "
      >
        <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: item.color }"></span>
        <span>{{ item.label }}</span>
        <span class="opacity-65 font-mono text-[10px]">{{ item.count }}</span>
      </button>

      <button
        v-if="statusFilter !== 'all'"
        type="button"
        @click="statusFilter = 'all'"
        class="text-[11px] font-semibold text-gray-400 hover:text-[#161B30] px-2 py-1 cursor-pointer"
      >
        Clear filter
      </button>
    </div>

    <!-- FULL-WIDTH HYBRID MAP STAGE WITH RIGHT SLIDE-OVER DRAWER (isolated stacking context so fixed site navbar stays above) -->
    <div
      class="relative isolate z-0 w-full rounded-3xl overflow-hidden border border-gray-200 shadow-lg bg-[#0f172a]"
      :class="[
        mode === 'public' ? 'h-[620px] sm:h-[680px]' : '',
        mode === 'admin' ? 'h-[560px] sm:h-[640px]' : '',
        mode === 'mini' ? 'h-[340px]' : ''
      ]"
    >
        <!-- ============================================================= -->
        <!-- TAB 2: ESTATE LAYOUT (Unmounted when on Satellite to save DOM/GPU!) -->
        <!-- ============================================================= -->
        <div
          v-if="mapTab === 'layout'"
          ref="viewportRef"
          class="w-full h-full relative overflow-hidden select-none touch-none"
          :class="isDragging ? 'cursor-grabbing' : 'cursor-grab'"
          @wheel.prevent="handleWheel"
          @pointerdown="startPan"
          @pointermove="onPan"
          @pointerup="endPan"
          @pointercancel="endPan"
        >
          <!-- Subtle Blueprint Grid Background -->
          <div
            class="absolute inset-0 pointer-events-none opacity-20"
            style="background-image: radial-gradient(#94a3b8 1px, transparent 1px); background-size: 24px 24px;"
          ></div>

          <!-- Transformed SVG Layer -->
          <div
            class="w-full h-full flex items-center justify-center origin-center will-change-transform"
            :style="{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transition: isDragging ? 'none' : 'transform 160ms ease-out'
            }"
          >
            <svg
              :viewBox="estateStore.layout.viewBox"
              class="w-full h-full max-h-full"
              xmlns="http://www.w3.org/2000/svg"
            >
              <!-- Architectural Background: Estate Roads & Perimeter -->
              <path
                :d="estateStore.layout.decor.roadsPath"
                fill="none"
                stroke="#64748B"
                stroke-width="2.4"
                stroke-linecap="round"
                opacity="0.7"
              />

              <!-- Solar City Beach Flowing Water Curves -->
              <path
                :d="estateStore.layout.decor.beachPath"
                fill="none"
                stroke="#22D3EE"
                stroke-width="3"
                stroke-linecap="round"
                opacity="0.85"
              />

              <!-- Central Estate Roundabout -->
              <g class="pointer-events-none">
                <circle
                  :cx="estateStore.layout.decor.roundabout.cx"
                  :cy="estateStore.layout.decor.roundabout.cy"
                  :r="estateStore.layout.decor.roundabout.r"
                  fill="#1E293B"
                  stroke="#FAC030"
                  stroke-width="2.8"
                />
                <circle
                  :cx="estateStore.layout.decor.roundabout.cx"
                  :cy="estateStore.layout.decor.roundabout.cy"
                  r="8"
                  fill="#10B981"
                />
              </g>

              <!-- ALL 105 INTERACTIVE & SHARPLY DEMARCATED PLOT POLYGONS -->
              <g>
                <g
                  v-for="plot in estateStore.plots"
                  :key="plot.id"
                  class="cursor-pointer transition-opacity duration-150"
                  :opacity="isPlotDimmed(plot) ? 0.18 : 1"
                  @click.stop="handlePlotClick(plot)"
                  @mouseenter="hoveredPlot = plot"
                  @mouseleave="hoveredPlot = null"
                >
                  <path
                    :d="plot.svgPath"
                    :fill="getPlotVisualStyle(plot).fill"
                    :fill-opacity="isPlotSelected(plot) ? 0.95 : getPlotVisualStyle(plot).fillOpacity"
                    :stroke="isPlotSelected(plot) ? '#FAC030' : '#0f172a'"
                    :stroke-width="isPlotSelected(plot) ? 6.5 : 2.8"
                    stroke-linejoin="round"
                    pointer-events="all"
                    class="estate-plot-path"
                  />

                  <!-- Compact Plot Number Badge inside Polygon -->
                  <text
                    :x="plot.labelX"
                    :y="plot.labelY + 3.5"
                    text-anchor="middle"
                    :fill="isPlotSelected(plot) ? '#FFFFFF' : getPlotVisualStyle(plot).textColor"
                    :font-size="plot.shortLabel.length > 4 ? 10.5 : (plot.blockZone === 'Palacial' || plot.id === 'AMENITY-HELIPAD' ? 18 : 12.5)"
                    font-weight="800"
                    font-family="Montserrat, sans-serif"
                    class="pointer-events-none select-none"
                    style="paint-order: stroke; stroke: rgba(15,23,42,0.7); stroke-width: 2.5px;"
                  >
                    {{ plot.shortLabel }}
                  </text>

                  <!-- Highlight Pulse Pin for Customer's Owned/Tracked Plots -->
                  <circle
                    v-if="highlightedSet.has(plot.id)"
                    :cx="plot.labelX"
                    :cy="plot.labelY - 14"
                    r="8"
                    fill="#FAC030"
                    stroke="#161B30"
                    stroke-width="2.5"
                    class="pointer-events-none"
                  />
                </g>
              </g>

              <!-- Architectural Street & Landmark Annotations -->
              <g class="pointer-events-none select-none">
                <text
                  v-for="lm in estateStore.layout.decor.landmarks"
                  :key="lm.text"
                  :x="lm.x"
                  :y="lm.y"
                  :transform="`rotate(${lm.angle}, ${lm.x}, ${lm.y})`"
                  text-anchor="middle"
                  :fill="lm.type === 'water' ? '#67E8F9' : lm.type === 'farmland' ? '#86EFAC' : lm.type === 'gate' ? '#FAC030' : '#CBD5E1'"
                  :font-size="lm.type === 'water' ? 19 : lm.type === 'road' ? 16 : 13"
                  font-weight="800"
                  letter-spacing="1.5"
                  font-family="Montserrat, sans-serif"
                  opacity="0.92"
                >
                  {{ lm.text }}
                </text>
              </g>
            </svg>
          </div>

          <!-- Floating Hover Tooltip (Top-Left) -->
          <div
            v-if="hoveredPlot && mode !== 'mini'"
            class="absolute top-3 left-3 z-20 pointer-events-none bg-[#161B30]/95 backdrop-blur-md text-white px-3.5 py-2.5 rounded-xl border border-white/15 shadow-xl max-w-[260px]"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-extrabold text-xs text-[#FAC030]">{{ hoveredPlot.plotNumber }}</span>
              <span
                class="px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase"
                :class="getPlotVisualStyle(hoveredPlot).badgeClass"
              >
                {{ getPlotVisualStyle(hoveredPlot).shortLabel }}
              </span>
            </div>
            <div class="text-[11px] text-gray-300 mt-1 flex items-center gap-2">
              <span>{{ hoveredPlot.areaSqm.toFixed(1) }} sq.m</span>
              <span>·</span>
              <span>{{ hoveredPlot.blockZone }}</span>
            </div>
            <div v-if="hoveredPlot.category !== 'amenity' && hoveredPlot.category !== 'green_zone'" class="text-xs font-extrabold text-white mt-1">
              {{ formatPlotPrice(hoveredPlot.priceNgn) }}
            </div>
          </div>

          <!-- Floating Zoom & Reset Controls (Bottom-Right) -->
          <div class="absolute bottom-3 right-3 z-20 flex flex-col gap-1.5">
            <button
              type="button"
              @click="zoomIn"
              class="w-9 h-9 rounded-xl bg-white/95 hover:bg-white text-[#161B30] shadow-md flex items-center justify-center font-bold cursor-pointer border border-gray-200"
              title="Zoom In"
            >
              <span class="material-symbols-outlined text-[20px]">add</span>
            </button>
            <button
              type="button"
              @click="zoomOut"
              class="w-9 h-9 rounded-xl bg-white/95 hover:bg-white text-[#161B30] shadow-md flex items-center justify-center font-bold cursor-pointer border border-gray-200"
              title="Zoom Out"
            >
              <span class="material-symbols-outlined text-[20px]">remove</span>
            </button>
            <button
              type="button"
              @click="resetView"
              class="w-9 h-9 rounded-xl bg-[#FAC030] hover:bg-yellow-300 text-[#161B30] shadow-md flex items-center justify-center font-bold cursor-pointer"
              title="Reset View"
            >
              <span class="material-symbols-outlined text-[18px]">center_focus_strong</span>
            </button>
          </div>
        </div>

        <!-- ============================================================= -->
        <!-- TAB 2: LIVE SATELLITE GPS MAP (All 105 Plots Modeled on Esri) -->
        <!-- ============================================================= -->
        <div v-show="mapTab === 'satellite'" class="w-full h-full relative">
          <div ref="leafletEl" class="w-full h-full z-10"></div>

          <!-- Top-Right Satellite Quick Controls (Fit Estate + Super Admin GPS Calibration) -->
          <div class="absolute top-3 right-3 z-[400] flex flex-col items-end gap-2">
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                @click="fitSatelliteToEstate"
                class="px-3 py-1.5 rounded-xl bg-[#161B30]/90 hover:bg-[#161B30] text-[#FAC030] border border-white/15 text-[11px] font-extrabold shadow-md flex items-center gap-1 cursor-pointer"
              >
                <span class="material-symbols-outlined text-[15px]">fit_screen</span>
                <span>Fit Estate</span>
              </button>
              <button
                v-if="mode === 'admin'"
                type="button"
                @click="showCalibration = !showCalibration"
                class="px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#161B30] border border-gray-300 text-[11px] font-extrabold shadow-md flex items-center gap-1 cursor-pointer"
              >
                <span class="material-symbols-outlined text-[15px]">tune</span>
                <span>{{ showCalibration ? 'Hide Alignment' : 'Align GPS' }}</span>
              </button>
            </div>

            <!-- Super Admin Live Satellite Alignment Calibration Panel -->
            <div
              v-if="mode === 'admin' && showCalibration"
              class="w-64 bg-[#161B30]/95 backdrop-blur-md text-white p-3.5 rounded-2xl border border-white/15 shadow-2xl text-[11px] space-y-2.5"
            >
              <div class="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span class="font-extrabold text-[#FAC030] uppercase tracking-wider text-[10px]">
                  Fine-Tune Satellite Alignment
                </span>
                <button
                  type="button"
                  @click="handleResetCalibration"
                  class="text-[10px] text-gray-300 hover:text-white underline cursor-pointer"
                >
                  Reset
                </button>
              </div>

              <div>
                <div class="flex justify-between text-[10px] text-gray-300 mb-0.5">
                  <span>North / South Shift</span>
                  <span class="font-mono text-[#FAC030]">{{ estateStore.calibration.offsetNorthM }}m</span>
                </div>
                <input
                  type="range"
                  min="-120"
                  max="120"
                  step="1"
                  :value="estateStore.calibration.offsetNorthM"
                  @input="onCalChange('offsetNorthM', Number($event.target.value))"
                  class="w-full accent-[#FAC030]"
                />
              </div>

              <div>
                <div class="flex justify-between text-[10px] text-gray-300 mb-0.5">
                  <span>East / West Shift</span>
                  <span class="font-mono text-[#FAC030]">{{ estateStore.calibration.offsetEastM }}m</span>
                </div>
                <input
                  type="range"
                  min="-120"
                  max="120"
                  step="1"
                  :value="estateStore.calibration.offsetEastM"
                  @input="onCalChange('offsetEastM', Number($event.target.value))"
                  class="w-full accent-[#FAC030]"
                />
              </div>

              <div>
                <div class="flex justify-between text-[10px] text-gray-300 mb-0.5">
                  <span>Rotation Angle</span>
                  <span class="font-mono text-[#FAC030]">{{ estateStore.calibration.rotationDeg }}°</span>
                </div>
                <input
                  type="range"
                  min="-15"
                  max="15"
                  step="0.2"
                  :value="estateStore.calibration.rotationDeg"
                  @input="onCalChange('rotationDeg', Number($event.target.value))"
                  class="w-full accent-[#FAC030]"
                />
              </div>

              <p class="text-[10px] text-gray-400 leading-snug">
                Nudge all 105 plots onto the exact Okpanam road/clearing visible on satellite. Saves automatically.
              </p>
            </div>
          </div>
        </div>

      <!-- ============================================================= -->
      <!-- MINIMALISTIC RIGHT-SIDE SLIDE-OVER PLOT DRAWER (Public Mode)  -->
      <!-- ============================================================= -->
      <Transition
        enter-active-class="transition duration-250 ease-out"
        enter-from-class="translate-x-full opacity-0"
        enter-to-class="translate-x-0 opacity-100"
        leave-active-class="transition duration-200 ease-in"
        leave-from-class="translate-x-0 opacity-100"
        leave-to-class="translate-x-full opacity-0"
      >
        <aside
          v-if="mode === 'public' && activePlot"
          class="absolute top-0 right-0 bottom-0 z-[500] w-full sm:w-[390px] bg-white shadow-2xl border-l border-gray-200 flex flex-col overflow-hidden"
        >
          <!-- CINEMATIC SILENT BACKGROUND VIDEO / MEDIA HERO WITH TEXT OVERLAY -->
          <div class="relative h-48 sm:h-52 bg-[#0d1120] shrink-0 overflow-hidden">
            <!-- Looping Silent Estate Highlight Video (unmounts during fullscreen lightbox to prevent dual decode!) -->
            <video
              v-if="drawerMediaIndex === 0 && !showMediaLightbox"
              :key="activePlot.id + '-vid'"
              autoplay
              loop
              muted
              playsinline
              @volumechange="enforceMuted"
              poster="/estate/solar-city-flyer.jpg"
              class="w-full h-full object-cover"
            >
              <source src="/estate/solar-city-tour.mp4" type="video/mp4" />
            </video>

            <!-- Poster frame while fullscreen lightbox is open -->
            <img
              v-else-if="drawerMediaIndex === 0 && showMediaLightbox"
              src="/estate/solar-city-flyer.jpg"
              alt="Solar City Estate"
              class="w-full h-full object-cover"
            />

            <!-- Architectural Renders & Floor Plan Slides -->
            <img
              v-else
              :src="drawerMediaItems[drawerMediaIndex].src"
              :alt="drawerMediaItems[drawerMediaIndex].label"
              class="w-full h-full object-cover"
            />

            <!-- Clean Gradient Scrim for Legible Text Overlay -->
            <div class="absolute inset-0 bg-gradient-to-t from-[#0d1120] via-[#0d1120]/45 to-[#0d1120]/25 pointer-events-none"></div>

            <!-- Top Floating Controls (Expand, Close) -->
            <div class="absolute top-3 left-3 right-3 flex items-center justify-between">
              <button
                type="button"
                @click="openMediaLightbox"
                class="w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer transition-all"
                title="Expand fullscreen"
              >
                <span class="material-symbols-outlined text-[16px]">open_in_full</span>
              </button>

              <button
                type="button"
                @click="clearSelection"
                class="w-8 h-8 rounded-full bg-black/55 hover:bg-black/80 backdrop-blur-sm text-white flex items-center justify-center cursor-pointer transition-all"
                title="Close panel"
              >
                <span class="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <!-- Overlaid Plot Identity & Price directly on Video/Image -->
            <div class="absolute bottom-3 left-4 right-4 text-white">
              <div class="flex items-center gap-2 mb-1">
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-black/55 backdrop-blur-sm border border-white/20"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :style="{ backgroundColor: getPlotVisualStyle(activePlot).fill }"></span>
                  {{ getPlotVisualStyle(activePlot).shortLabel }}
                </span>
                <span class="text-[11px] font-semibold text-white/80">
                  {{ activePlot.blockZone }} Zone
                </span>
              </div>

              <div class="flex items-end justify-between gap-2">
                <h3
                  class="text-lg sm:text-xl font-extrabold tracking-tight leading-tight"
                  style="font-family: 'Montserrat', sans-serif;"
                >
                  {{ activePlot.plotNumber }}
                </h3>
                <div
                  v-if="activePlot.category !== 'amenity' && activePlot.category !== 'green_zone'"
                  class="text-lg sm:text-xl font-extrabold text-[#FAC030] shrink-0"
                  style="font-family: 'Montserrat', sans-serif;"
                >
                  {{ formatPlotPrice(activePlot.priceNgn) }}
                </div>
              </div>
            </div>
          </div>

          <!-- Compact Media Switcher Strip (Video / Duplex / Floor Plan) -->
          <div class="px-4 py-2 bg-gray-50 border-b border-gray-100 flex items-center gap-1.5 shrink-0">
            <button
              v-for="(item, idx) in drawerMediaItems"
              :key="item.label"
              type="button"
              @click="drawerMediaIndex = idx"
              class="px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
              :class="
                drawerMediaIndex === idx
                  ? 'bg-[#161B30] text-[#FAC030]'
                  : 'text-gray-500 hover:text-[#161B30] hover:bg-gray-200/70'
              "
            >
              <span class="material-symbols-outlined text-[14px]">{{ item.icon }}</span>
              <span>{{ item.label }}</span>
            </button>
          </div>

          <!-- MINIMALISTIC BODY (Fits cleanly with zero desktop scrollbar; safe touch scroll on small screens) -->
          <div class="p-4 flex-1 overflow-y-auto overscroll-contain space-y-3.5">
            <!-- 3-Column Hairline Specs -->
            <div class="grid grid-cols-3 divide-x divide-gray-200 text-center py-0.5">
              <div class="px-1.5">
                <div class="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Size</div>
                <div class="text-sm font-extrabold text-[#161B30] mt-0.5">{{ activePlot.areaSqm.toFixed(1) }} m²</div>
              </div>
              <div class="px-1.5">
                <div class="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Dimensions</div>
                <div class="text-xs font-extrabold text-[#161B30] mt-1">{{ activePlot.dimensions || 'Standard' }}</div>
              </div>
              <div class="px-1.5">
                <div class="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Title</div>
                <div class="text-xs font-extrabold text-[#161B30] mt-1">C of O · Survey</div>
              </div>
            </div>

            <!-- Concise Included Perks (Sellable Plots) -->
            <div
              v-if="activePlot.category !== 'amenity' && activePlot.category !== 'green_zone'"
              class="pt-3 border-t border-gray-100 space-y-2"
            >
              <div class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Included With Plot</div>
              <div class="flex flex-wrap gap-1.5">
                <span class="px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-[11px] font-semibold">
                  Perimeter Fencing
                </span>
                <span class="px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-[11px] font-semibold">
                  Off-Grid Solar
                </span>
                <span
                  v-if="activePlot.areaSqm >= 350"
                  class="px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 text-[11px] font-bold border border-amber-200"
                >
                  + 1 Trailer of Cement
                </span>
                <span class="px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-[11px] font-semibold">
                  Deed &amp; Allocation
                </span>
                <span class="px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-[11px] font-semibold">
                  Private Beach &amp; Clinic
                </span>
              </div>
            </div>

            <!-- Amenity Note -->
            <div
              v-else
              class="pt-3 border-t border-gray-100 text-xs text-gray-500 leading-relaxed"
            >
              Shared community infrastructure inside Solar City Estate, Asaba. Select any green parcel to inspect pricing or reserve.
            </div>
          </div>

          <!-- MINIMAL STICKY ACTION FOOTER -->
          <div class="p-3.5 border-t border-gray-100 bg-white space-y-2 shrink-0">
            <template v-if="activePlot.status === 'available' || activePlot.status === 'reserved'">
              <button
                type="button"
                @click="emitSeriousAction('reservation')"
                class="w-full py-2.5 px-4 rounded-xl bg-[#FAC030] hover:bg-yellow-300 text-[#161B30] font-extrabold text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span class="material-symbols-outlined text-[18px]">verified</span>
                <span>{{ activePlot.status === 'reserved' ? 'Join Priority Waitlist' : 'Reserve This Plot' }}</span>
              </button>

              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  @click="emitSeriousAction('inspection')"
                  class="py-2 px-3 rounded-xl bg-[#161B30] hover:bg-[#1e2545] text-white font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span class="material-symbols-outlined text-[15px] text-[#FAC030]">calendar_month</span>
                  <span>Inspection</span>
                </button>
                <button
                  type="button"
                  @click="emitSeriousAction('watchlist')"
                  class="py-2 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#161B30] font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span class="material-symbols-outlined text-[15px]">bookmark_add</span>
                  <span>Save</span>
                </button>
              </div>
            </template>

            <div
              v-else-if="activePlot.category !== 'amenity' && activePlot.category !== 'green_zone'"
              class="py-2.5 px-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold text-center"
            >
              Currently {{ getPlotVisualStyle(activePlot).label }} · Select an available plot
            </div>

            <div class="text-[11px] text-center text-gray-400">
              Sales: <a href="tel:+2349025702172" class="font-semibold text-gray-600 hover:text-[#161B30]">+234 902 570 2172</a>
              <span class="mx-1">·</span>
              <a href="tel:+2348158761223" class="font-semibold text-gray-600 hover:text-[#161B30]">0815 876 1223</a>
            </div>
          </div>
        </aside>
      </Transition>
    </div>

    <!-- FULLSCREEN MEDIA LIGHTBOX (Teleported to body at z-[9999] so nothing ever overlaps it!) -->
    <Teleport to="body">
      <div
        v-if="showMediaLightbox"
        class="fixed inset-0 z-[9999] bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
        @click.self="showMediaLightbox = false"
      >
        <div class="max-w-5xl w-full bg-[#0d1120] rounded-2xl overflow-hidden shadow-2xl border border-white/10">
          <div class="px-5 py-3 flex items-center justify-between text-white border-b border-white/10">
            <span class="text-xs sm:text-sm font-bold">{{ drawerMediaItems[drawerMediaIndex].fullTitle }}</span>
            <button
              type="button"
              @click="showMediaLightbox = false"
              class="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <span class="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
          <div class="bg-black flex items-center justify-center max-h-[82vh]">
            <video
              v-if="drawerMediaIndex === 0"
              controls
              autoplay
              loop
              muted
              playsinline
              @volumechange="enforceMuted"
              poster="/estate/solar-city-flyer.jpg"
              class="w-full max-h-[82vh] object-contain"
            >
              <source src="/estate/solar-city-tour.mp4" type="video/mp4" />
            </video>
            <img
              v-else
              :src="drawerMediaItems[drawerMediaIndex].src"
              :alt="drawerMediaItems[drawerMediaIndex].fullTitle"
              class="w-full max-h-[82vh] object-contain"
            />
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  estateStore,
  PLOT_STATUS_CONFIG,
  getPlotVisualStyle,
  formatPlotPrice,
  updateSatelliteCalibration,
  resetSatelliteCalibration
} from '../services/estateStore.js'
import { getClientSession } from '../services/supabase.js'

const props = defineProps({
  mode: {
    type: String,
    default: 'public' // 'public' | 'admin' | 'mini'
  },
  selectedPlotId: {
    type: String,
    default: ''
  },
  highlightedPlotIds: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['select-plot', 'serious-action'])

const mapTab = ref(props.mode === 'mini' ? 'layout' : 'satellite')
const searchQuery = ref('')
const debouncedSearch = ref('')
let searchTimer = null
watch(searchQuery, (val) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    debouncedSearch.value = val.trim().toLowerCase()
  }, 150)
})
const zoneFilter = ref('all')
const statusFilter = ref('all')
const internalSelectedId = ref(props.selectedPlotId || '')
const hoveredPlot = shallowRef(null)
const clientSession = ref(getClientSession())

// Slide-Over Drawer Media State (Silent Background Video + Architectural Renders)
const drawerMediaIndex = ref(0)
const showMediaLightbox = ref(false)
const drawerMediaItems = [
  {
    label: 'Tour Video',
    icon: 'play_circle',
    src: '/estate/solar-city-tour.mp4',
    fullTitle: 'Solar City Estate, Asaba — Highlight Tour'
  },
  {
    label: 'Duplex',
    icon: 'villa',
    src: '/estate/prototype-duplex-interior.jpg',
    fullTitle: 'Luxury Interior & Contemporary Duplex Prototype'
  },
  {
    label: 'Floor Plan',
    icon: 'architecture',
    src: '/estate/prototype-rooftop-plan.jpg',
    fullTitle: 'Rooftop Lounge Duplex & Ground Floor Architectural Plan'
  }
]

function enforceMuted(e) {
  if (e?.target) {
    e.target.muted = true
    e.target.volume = 0
  }
}

function openMediaLightbox() {
  showMediaLightbox.value = true
}

watch(
  () => props.selectedPlotId,
  (val) => {
    internalSelectedId.value = val || ''
    if (val && props.mode === 'mini') {
      focusSinglePlot(val)
    }
  }
)

const highlightedSet = computed(() => new Set(props.highlightedPlotIds || []))

const activePlot = computed(() => {
  if (!internalSelectedId.value) return null
  return estateStore.plots.find(p => p.id === internalSelectedId.value) || null
})

const sellablePlots = computed(() =>
  estateStore.plots.filter(p => p.category !== 'amenity' && p.category !== 'green_zone')
)

const sellableCount = computed(() => sellablePlots.value.length)

const statusCounts = computed(() => {
  const counts = { available: 0, reserved: 0, installment: 0, sold: 0, admin_hold: 0, amenity: 0 }
  estateStore.plots.forEach(p => {
    if (p.category === 'amenity' || p.category === 'green_zone') {
      counts.amenity++
    } else if (counts[p.status] !== undefined) {
      counts[p.status]++
    }
  })
  return counts
})

const legendItems = computed(() => {
  const items = [
    { key: 'available', label: 'Available', color: PLOT_STATUS_CONFIG.available.fill, count: statusCounts.value.available },
    { key: 'reserved', label: 'Reserved', color: PLOT_STATUS_CONFIG.reserved.fill, count: statusCounts.value.reserved },
    { key: 'installment', label: 'Installment', color: PLOT_STATUS_CONFIG.installment.fill, count: statusCounts.value.installment },
    { key: 'sold', label: 'Sold', color: PLOT_STATUS_CONFIG.sold.fill, count: statusCounts.value.sold },
  ]
  if (props.mode === 'admin' || statusCounts.value.admin_hold > 0) {
    items.push({ key: 'admin_hold', label: 'Hold', color: PLOT_STATUS_CONFIG.admin_hold.fill, count: statusCounts.value.admin_hold })
  }
  items.push({ key: 'amenity', label: 'Facilities', color: '#A855F7', count: statusCounts.value.amenity })
  return items
})

function toggleStatusFilter(key) {
  statusFilter.value = statusFilter.value === key ? 'all' : key
}

function isPlotSelected(plot) {
  return internalSelectedId.value === plot.id
}

function isPlotDimmed(plot) {
  if (props.mode === 'mini' && highlightedSet.value.size > 0) {
    return !highlightedSet.value.has(plot.id) && internalSelectedId.value !== plot.id
  }
  const q = debouncedSearch.value
  if (q) {
    const match =
      plot.plotNumber.toLowerCase().includes(q) ||
      plot.shortLabel.toLowerCase().includes(q) ||
      plot.blockZone.toLowerCase().includes(q) ||
      plot.id.toLowerCase().includes(q)
    if (!match) return true
  }
  if (zoneFilter.value !== 'all' && plot.blockZone !== zoneFilter.value) {
    return true
  }
  if (statusFilter.value !== 'all') {
    if (statusFilter.value === 'amenity') {
      if (plot.category !== 'amenity' && plot.category !== 'green_zone') return true
    } else if (plot.status !== statusFilter.value) {
      return true
    }
  }
  return false
}

function getPlotFill(plot) {
  const st = getPlotVisualStyle(plot)
  if (hoveredPlot.value?.id === plot.id) return st.hoverFill
  return st.fill
}

function getPlotOpacity(plot) {
  if (isPlotSelected(plot)) return 0.95
  if (hoveredPlot.value?.id === plot.id) return 0.92
  return getPlotVisualStyle(plot).fillOpacity
}

function handlePlotClick(plot) {
  if (didDrag.value) return
  internalSelectedId.value = plot.id
  drawerMediaIndex.value = 0
  clientSession.value = getClientSession()
  emit('select-plot', plot)
}

function clearSelection() {
  internalSelectedId.value = ''
  emit('select-plot', null)
}

function emitSeriousAction(actionType) {
  if (!activePlot.value) return
  emit('serious-action', { plot: activePlot.value, actionType })
}

// =========================================================================
// PAN & ZOOM ENGINE (Zero external library bloat, buttery smooth)
// =========================================================================
const viewportRef = ref(null)
const zoom = ref(1.05)
const pan = ref({ x: 0, y: 0 })
const isDragging = ref(false)
const didDrag = ref(false)
let dragStart = { x: 0, y: 0, panX: 0, panY: 0 }

function clampZoom(val) {
  return Math.max(0.95, Math.min(4.8, val))
}

function zoomIn() {
  zoom.value = clampZoom(zoom.value * 1.32)
}

function zoomOut() {
  zoom.value = clampZoom(zoom.value / 1.32)
}

function resetView() {
  zoom.value = 1.05
  pan.value = { x: 0, y: 0 }
}

function focusZone(zone) {
  if (mapTab.value === 'satellite' && leafletMap) {
    focusSatelliteZone(zone)
  }
  if (zone === 'all') {
    resetView()
    return
  }
  const zonePresets = {
    Palacial: { zoom: 2.5, x: 240, y: 420 },
    VIP: { zoom: 1.75, x: 40, y: 60 },
    VVIP: { zoom: 2.1, x: -70, y: -230 },
    'S.C Island': { zoom: 2.4, x: -240, y: -420 }
  }
  const preset = zonePresets[zone]
  if (preset) {
    zoom.value = preset.zoom
    pan.value = { x: preset.x, y: preset.y }
  }
}

function focusSinglePlot(plotId) {
  const plot = estateStore.plots.find(p => p.id === plotId)
  if (!plot) return
  const vw = estateStore.layout.width || 1350
  const vh = estateStore.layout.height || 2575
  // Normalized offset from center of SVG
  const nx = (vw / 2 - plot.labelX) / vw
  const ny = (vh / 2 - plot.labelY) / vh
  zoom.value = 2.4
  pan.value = { x: Math.round(nx * 460), y: Math.round(ny * 760) }
}

function handleWheel(e) {
  const delta = e.deltaY < 0 ? 1.15 : 0.87
  zoom.value = clampZoom(zoom.value * delta)
}

function startPan(e) {
  isDragging.value = true
  didDrag.value = false
  dragStart = { x: e.clientX, y: e.clientY, panX: pan.value.x, panY: pan.value.y }
}

function onPan(e) {
  if (!isDragging.value) return
  const dx = e.clientX - dragStart.x
  const dy = e.clientY - dragStart.y
  if (Math.hypot(dx, dy) > 6) {
    didDrag.value = true
  }
  pan.value = { x: dragStart.panX + dx, y: dragStart.panY + dy }
}

function endPan() {
  isDragging.value = false
  setTimeout(() => {
    didDrag.value = false
  }, 50)
}

// =========================================================================
// LEAFLET SATELLITE GPS MAP — GPU CANVAS RENDERER FOR 60FPS SMOOTHNESS
// =========================================================================
const leafletEl = ref(null)
const showCalibration = ref(false)
let leafletMap = null
let canvasRenderer = null
let plotLayerGroup = null
let labelLayerGroup = null
let decorLayerGroup = null
let lastSelectedSatelliteId = ''
const leafletPlotPolygons = new Map()

// Exact metric projection from CAD SVG coordinates (0.306305 m/unit) to WGS84 [lat, lng]
function svgPointToLatLng(x, y) {
  const cal = estateStore.calibration
  const mpp = cal.metersPerUnit || 0.306305
  const dx = (x - cal.anchorSvgX) * mpp
  const dy = -(y - cal.anchorSvgY) * mpp // SVG Y increases southward; Latitude increases northward

  const rad = ((cal.rotationDeg || 0) * Math.PI) / 180
  const cosR = Math.cos(rad)
  const sinR = Math.sin(rad)

  const eastM = dx * cosR - dy * sinR + (cal.offsetEastM || 0)
  const northM = dx * sinR + dy * cosR + (cal.offsetNorthM || 0)

  const mPerDegLat = 111320.0
  const mPerDegLng = 111320.0 * Math.cos((cal.anchorLat * Math.PI) / 180)

  return [cal.anchorLat + northM / mPerDegLat, cal.anchorLng + eastM / mPerDegLng]
}

function parseSvgPolygonToLatLngs(svgPath) {
  const coords = []
  const tokens = (svgPath || '').split(/\s+/)
  for (const tok of tokens) {
    if (tok.startsWith('M') || tok.startsWith('L')) {
      const [xs, ys] = tok.slice(1).split(',')
      const x = parseFloat(xs)
      const y = parseFloat(ys)
      if (!Number.isNaN(x) && !Number.isNaN(y)) {
        coords.push(svgPointToLatLng(x, y))
      }
    }
  }
  return coords
}

function parseSvgSegmentsToLatLngPairs(svgPath) {
  const segs = []
  const tokens = (svgPath || '').split(/\s+/)
  let current = null
  for (const tok of tokens) {
    if (tok.startsWith('M')) {
      const [xs, ys] = tok.slice(1).split(',')
      current = svgPointToLatLng(parseFloat(xs), parseFloat(ys))
    } else if (tok.startsWith('L') && current) {
      const [xs, ys] = tok.slice(1).split(',')
      const next = svgPointToLatLng(parseFloat(xs), parseFloat(ys))
      segs.push([current, next])
      current = next
    }
  }
  return segs
}

function getLeafletStyleForPlot(plot) {
  const visual = getPlotVisualStyle(plot)
  const selected = internalSelectedId.value === plot.id
  const dimmed = isPlotDimmed(plot)
  return {
    color: selected ? '#FAC030' : '#0f172a',
    weight: selected ? 3.5 : 1.4,
    fillColor: visual.fill,
    fillOpacity: dimmed ? 0.14 : selected ? 0.9 : 0.68,
    opacity: dimmed ? 0.25 : 0.95
  }
}

function renderSatelliteLayers() {
  if (!leafletMap || !plotLayerGroup || !decorLayerGroup || !labelLayerGroup) return

  plotLayerGroup.clearLayers()
  decorLayerGroup.clearLayers()
  labelLayerGroup.clearLayers()
  leafletPlotPolygons.clear()

  // 1. Estate road network lines projected on GPU canvas
  const roadSegs = parseSvgSegmentsToLatLngPairs(estateStore.layout.decor.roadsPath)
  if (roadSegs.length > 0) {
    L.polyline(roadSegs, {
      renderer: canvasRenderer,
      color: '#e2e8f0',
      weight: 1.4,
      opacity: 0.55,
      interactive: false
    }).addTo(decorLayerGroup)
  }

  // 2. Solar City Beach flowing cyan curves projected on GPU canvas
  const beachSegs = parseSvgSegmentsToLatLngPairs(estateStore.layout.decor.beachPath)
  if (beachSegs.length > 0) {
    L.polyline(beachSegs, {
      renderer: canvasRenderer,
      color: '#22D3EE',
      weight: 2.2,
      opacity: 0.85,
      interactive: false
    }).addTo(decorLayerGroup)
  }

  // 3. Central Roundabout circle on GPU canvas
  const rb = estateStore.layout.decor.roundabout
  if (rb) {
    L.circle(svgPointToLatLng(rb.cx, rb.cy), {
      renderer: canvasRenderer,
      radius: rb.r * (estateStore.calibration.metersPerUnit || 0.306305),
      color: '#FAC030',
      weight: 2,
      fillColor: '#10B981',
      fillOpacity: 0.5,
      interactive: false
    }).addTo(decorLayerGroup)
  }

  // 4. ALL 105 INTERACTIVE COLOR-CODED PLOT POLYGONS ON SINGLE GPU CANVAS
  estateStore.plots.forEach((plot) => {
    const latlngs = parseSvgPolygonToLatLngs(plot.svgPath)
    if (latlngs.length < 3) return

    const poly = L.polygon(latlngs, {
      renderer: canvasRenderer,
      ...getLeafletStyleForPlot(plot)
    })

    const visual = getPlotVisualStyle(plot)
    const priceLine =
      plot.category === 'amenity' || plot.category === 'green_zone'
        ? visual.label
        : `${visual.shortLabel} · ${formatPlotPrice(plot.priceNgn)}`

    poly.bindTooltip(
      `<div style="font-family:Montserrat,sans-serif;line-height:1.35;">
        <div style="font-weight:800;font-size:11px;color:#161B30;">${plot.plotNumber}</div>
        <div style="font-size:10px;color:#475569;">${plot.areaSqm.toFixed(1)} sq.m · ${plot.blockZone}</div>
        <div style="font-weight:800;font-size:10px;color:#0f172a;margin-top:2px;">${priceLine}</div>
      </div>`,
      { sticky: true, direction: 'top', offset: [0, -6] }
    )

    poly.on('click', () => {
      internalSelectedId.value = plot.id
      drawerMediaIndex.value = 0
      clientSession.value = getClientSession()
      emit('select-plot', plot)
      updateSelectedSatellitePlotOnly(plot.id)
    })

    poly.on('mouseover', () => {
      if (internalSelectedId.value !== plot.id) {
        poly.setStyle({ weight: 2.8, fillOpacity: 0.85, color: '#FAC030' })
      }
    })

    poly.on('mouseout', () => {
      poly.setStyle(getLeafletStyleForPlot(plot))
    })

    poly.addTo(plotLayerGroup)
    leafletPlotPolygons.set(plot.id, poly)
  })

  refreshSatelliteLabelsOnly()
}

// O(1) fast style update on click — touches only old + new plot (zero 105-marker DOM thrash!)
function updateSelectedSatellitePlotOnly(newId) {
  if (lastSelectedSatelliteId && lastSelectedSatelliteId !== newId) {
    const oldPlot = estateStore.plots.find((p) => p.id === lastSelectedSatelliteId)
    const oldPoly = leafletPlotPolygons.get(lastSelectedSatelliteId)
    if (oldPlot && oldPoly) oldPoly.setStyle(getLeafletStyleForPlot(oldPlot))
  }
  if (newId) {
    const newPlot = estateStore.plots.find((p) => p.id === newId)
    const newPoly = leafletPlotPolygons.get(newId)
    if (newPlot && newPoly) {
      newPoly.setStyle(getLeafletStyleForPlot(newPlot))
      newPoly.bringToFront()
    }
  }
  lastSelectedSatelliteId = newId || ''
}

function refreshSatelliteStyles() {
  if (!leafletMap || leafletPlotPolygons.size === 0) return
  estateStore.plots.forEach((plot) => {
    const poly = leafletPlotPolygons.get(plot.id)
    if (poly) {
      poly.setStyle(getLeafletStyleForPlot(plot))
      if (internalSelectedId.value === plot.id) {
        poly.bringToFront()
      }
    }
  })
  lastSelectedSatelliteId = internalSelectedId.value || ''
  refreshSatelliteLabelsOnly()
}

function refreshSatelliteLabelsOnly() {
  if (!leafletMap || !labelLayerGroup) return
  labelLayerGroup.clearLayers()

  const z = leafletMap.getZoom()

  // ZOOMED OUT (z <= 16): Show clean iconic "Solar City Estate" label (click zooms into estate!)
  if (z <= 16) {
    const rb = estateStore.layout.decor.roundabout
    const centerLatLng = rb ? svgPointToLatLng(rb.cx, rb.cy) : estateStore.layout.gps.center
    const estatePin = L.marker(centerLatLng, {
      interactive: true,
      icon: L.divIcon({
        className: 'sat-estate-overview-label',
        html: `<div style="background:rgba(22,27,48,0.94);color:#FAC030;border:2px solid #FAC030;font-weight:900;font-size:12px;letter-spacing:1.2px;padding:6px 14px;border-radius:999px;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,0.55);font-family:Montserrat,sans-serif;transform:translate(-50%,-50%);text-transform:uppercase;cursor:pointer;">Solar City Estate</div>`,
        iconSize: [0, 0]
      })
    })
    estatePin.on('click', () => {
      leafletMap.setView(centerLatLng, 17, { animate: true })
    })
    estatePin.addTo(labelLayerGroup)

    // Still show subtle Solar City Beach badge at mid-zoom (16), hide at far zoom (14-15)
    if (z === 16 && estateStore.layout.decor.beachLabel) {
      const bl = estateStore.layout.decor.beachLabel
      L.marker(svgPointToLatLng(bl.x, bl.y), {
        interactive: false,
        icon: L.divIcon({
          className: 'sat-beach-label',
          html: `<div style="background:rgba(8,51,68,0.84);color:#67E8F9;border:1px solid rgba(34,211,238,0.6);font-weight:800;font-size:9px;letter-spacing:0.5px;padding:2px 8px;border-radius:999px;white-space:nowrap;font-family:Montserrat,sans-serif;transform:translate(-50%,-50%);text-transform:uppercase;">Solar City Beach</div>`,
          iconSize: [0, 0]
        })
      }).addTo(labelLayerGroup)
    }
    return
  }

  // ZOOMED IN (z >= 17): Show Solar City Beach badge + crisp per-plot short labels
  const bl = estateStore.layout.decor.beachLabel
  if (bl) {
    L.marker(svgPointToLatLng(bl.x, bl.y), {
      interactive: false,
      icon: L.divIcon({
        className: 'sat-beach-label',
        html: `<div style="background:rgba(8,51,68,0.88);color:#67E8F9;border:1px solid rgba(34,211,238,0.65);font-weight:800;font-size:10px;letter-spacing:0.6px;padding:3px 9px;border-radius:999px;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,0.45);font-family:Montserrat,sans-serif;transform:translate(-50%,-50%);text-transform:uppercase;">Solar City Beach</div>`,
        iconSize: [0, 0]
      })
    }).addTo(labelLayerGroup)
  }

  estateStore.plots.forEach((plot) => {
    if (isPlotDimmed(plot)) return
    const center = svgPointToLatLng(plot.labelX, plot.labelY)
    L.marker(center, {
      interactive: false,
      icon: L.divIcon({
        className: 'sat-plot-label',
        html: `<div style="color:#ffffff;font-weight:800;font-size:9px;text-shadow:0 1px 3px rgba(0,0,0,0.95),0 0 2px #000;white-space:nowrap;text-align:center;font-family:Montserrat,sans-serif;transform:translate(-50%,-50%);">${plot.shortLabel}</div>`,
        iconSize: [0, 0]
      })
    }).addTo(labelLayerGroup)
  })
}

function fitSatelliteToEstate() {
  if (!leafletMap || !plotLayerGroup) return
  const bounds = plotLayerGroup.getBounds()
  if (bounds.isValid()) {
    leafletMap.fitBounds(bounds, { padding: [36, 36], maxZoom: 18 })
  }
}

function focusSatelliteZone(zone) {
  if (!leafletMap) return
  if (zone === 'all') {
    fitSatelliteToEstate()
    return
  }
  const matching = estateStore.plots.filter((p) => p.blockZone === zone)
  const latlngs = matching.map((p) => svgPointToLatLng(p.labelX, p.labelY))
  if (latlngs.length > 0) {
    leafletMap.fitBounds(L.latLngBounds(latlngs), { padding: [45, 45], maxZoom: 18 })
  }
}

function onCalChange(key, value) {
  updateSatelliteCalibration({ [key]: value })
  renderSatelliteLayers()
}

function handleResetCalibration() {
  resetSatelliteCalibration()
  renderSatelliteLayers()
  fitSatelliteToEstate()
}

// Fast O(1) watcher for selection changes (avoids 105-marker DOM rebuild!)
watch(internalSelectedId, (newId) => {
  if (leafletMap && mapTab.value === 'satellite') {
    updateSelectedSatellitePlotOnly(newId)
  }
})

// Separate watcher for actual filter / admin status updates
watch(
  [
    () => estateStore.plots.map((p) => `${p.status}:${p.priceNgn}`).join('|'),
    debouncedSearch,
    zoneFilter,
    statusFilter
  ],
  () => {
    if (leafletMap && mapTab.value === 'satellite') {
      refreshSatelliteStyles()
    }
  }
)

async function switchToSatellite() {
  mapTab.value = 'satellite'
  await nextTick()
  if (!leafletMap && leafletEl.value) {
    const gps = estateStore.layout.gps
    const estateAreaBounds = L.latLngBounds(
      [6.278, 6.670],
      [6.299, 6.692]
    )

    canvasRenderer = L.canvas({ padding: 0.5 })

    leafletMap = L.map(leafletEl.value, {
      center: gps.center,
      zoom: 17,
      minZoom: 14,
      maxZoom: 20,
      preferCanvas: true,
      maxBounds: estateAreaBounds,
      maxBoundsViscosity: 0.85,
      zoomControl: true
    })

    // Seamless High-Res Satellite Imagery (zero seasonal tile seam)
    L.tileLayer('https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
      subdomains: ['0', '1', '2', '3'],
      attribution: 'Satellite Imagery © Google',
      maxNativeZoom: 20,
      maxZoom: 20,
      updateWhenIdle: true,
      keepBuffer: 2
    }).addTo(leafletMap)

    decorLayerGroup = L.layerGroup().addTo(leafletMap)
    plotLayerGroup = L.featureGroup().addTo(leafletMap)
    labelLayerGroup = L.layerGroup().addTo(leafletMap)

    renderSatelliteLayers()
    fitSatelliteToEstate()

    leafletMap.on('zoomend', () => {
      refreshSatelliteLabelsOnly()
    })
  } else if (leafletMap) {
    setTimeout(() => {
      leafletMap.invalidateSize()
      refreshSatelliteStyles()
    }, 100)
  }
}

onMounted(() => {
  if (props.mode === 'mini') {
    if (props.selectedPlotId) focusSinglePlot(props.selectedPlotId)
  } else {
    switchToSatellite()
  }
})

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  if (leafletMap) {
    leafletMap.remove()
    leafletMap = null
  }
})
</script>

<style scoped>
/* Pure GPU-friendly CSS hover for SVG Estate Layout — zero Vue reactive re-render lag */
.estate-plot-path {
  transition: fill-opacity 120ms ease, stroke 120ms ease;
}
.estate-plot-path:hover {
  fill-opacity: 0.94;
  stroke: #ffffff;
  stroke-width: 4.2;
}
</style>
