import { reactive } from 'vue'
import { supabase, getAuthSession } from './supabase.js'
import solarCityLayout from '../data/solarCityLayout.json'

const ESTATE_STORAGE_KEY = 'ikebest_solar_city_estate_v1'
const CALIBRATION_STORAGE_KEY = 'ikebest_solar_city_gps_cal_v1'

function loadCalibration() {
  const base = solarCityLayout.gps?.geoTransform || {
    metersPerUnit: 0.306305,
    anchorSvgX: 112.1,
    anchorSvgY: 76.6,
    anchorLat: 6.291055,
    anchorLng: 6.679413,
    rotationDeg: 0,
    offsetNorthM: 0,
    offsetEastM: 0
  }
  if (typeof window === 'undefined') return { ...base }
  try {
    const raw = localStorage.getItem(CALIBRATION_STORAGE_KEY)
    return raw ? { ...base, ...JSON.parse(raw) } : { ...base }
  } catch {
    return { ...base }
  }
}

export const PLOT_STATUS_CONFIG = {
  available: {
    key: 'available',
    label: 'Available',
    shortLabel: 'Available',
    fill: '#10B981',
    fillOpacity: 0.72,
    hoverFill: '#059669',
    stroke: '#065F46',
    textColor: '#FFFFFF',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    canInquire: true
  },
  reserved: {
    key: 'reserved',
    label: 'Reserved / Under Offer',
    shortLabel: 'Reserved',
    fill: '#F59E0B',
    fillOpacity: 0.78,
    hoverFill: '#D97706',
    stroke: '#92400E',
    textColor: '#161B30',
    dotClass: 'bg-amber-500',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    canInquire: true
  },
  installment: {
    key: 'installment',
    label: 'On Installment Plan',
    shortLabel: 'Installment',
    fill: '#3B82F6',
    fillOpacity: 0.78,
    hoverFill: '#2563EB',
    stroke: '#1E3A8A',
    textColor: '#FFFFFF',
    dotClass: 'bg-blue-500',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    canInquire: false
  },
  sold: {
    key: 'sold',
    label: 'Sold / Allocated',
    shortLabel: 'Sold',
    fill: '#E11D48',
    fillOpacity: 0.72,
    hoverFill: '#BE123C',
    stroke: '#881337',
    textColor: '#FFFFFF',
    dotClass: 'bg-rose-600',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    canInquire: false
  },
  admin_hold: {
    key: 'admin_hold',
    label: 'Management Hold',
    shortLabel: 'Hold',
    fill: '#64748B',
    fillOpacity: 0.72,
    hoverFill: '#475569',
    stroke: '#1E293B',
    textColor: '#FFFFFF',
    dotClass: 'bg-slate-500',
    badgeClass: 'bg-slate-200 text-slate-700 border-slate-300',
    canInquire: false
  },
  amenity: {
    key: 'amenity',
    label: 'Estate Facility',
    shortLabel: 'Facility',
    fill: '#8B5CF6',
    fillOpacity: 0.62,
    hoverFill: '#7C3AED',
    stroke: '#4C1D95',
    textColor: '#FFFFFF',
    dotClass: 'bg-violet-500',
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-200',
    canInquire: false
  }
}

export function getPlotVisualStyle(plot) {
  if (!plot) return PLOT_STATUS_CONFIG.available
  if (plot.category === 'green_zone') {
    return {
      ...PLOT_STATUS_CONFIG.amenity,
      label: 'Green Zone / Park',
      fill: '#86EFAC',
      fillOpacity: 0.65,
      hoverFill: '#4ADE80',
      stroke: '#15803D',
      textColor: '#14532D',
      dotClass: 'bg-green-400',
      badgeClass: 'bg-green-100 text-green-800 border-green-200'
    }
  }
  if (plot.id === 'AMENITY-HELIPAD' || plot.category === 'amenity') {
    return {
      ...PLOT_STATUS_CONFIG.amenity,
      label: 'Estate Helipad / Facility',
      fill: '#C084FC',
      fillOpacity: 0.65,
      hoverFill: '#A855F7',
      stroke: '#6B21A8',
      textColor: '#3B0764',
      dotClass: 'bg-purple-500',
      badgeClass: 'bg-purple-100 text-purple-800 border-purple-200'
    }
  }
  return PLOT_STATUS_CONFIG[plot.status] || PLOT_STATUS_CONFIG.available
}

export function formatPlotPrice(amount) {
  const num = Number(amount) || 0
  if (num <= 0) return 'Contact for Price'
  return '₦' + num.toLocaleString('en-NG')
}

function buildDefaultPlots() {
  return solarCityLayout.plots.map(p => ({
    ...p,
    adminNotes: '',
    assignedClientId: null,
    assignedClientName: '',
    amountPaidNgn: 0,
    updatedAt: new Date().toISOString()
  }))
}

function mergeLocalClientAccounts(existingClients = []) {
  const byKey = new Map()

  const addSafeClient = (c, overwrite = false) => {
    if (!c || (!c.id && !c.email)) return
    const cleanEmail = (c.email || '').toLowerCase().trim()
    const key = cleanEmail || String(c.id)
    const sanitized = {
      id: c.id || key,
      clientCode: c.clientCode || '',
      fullName: c.fullName || 'Registered Buyer',
      phone: c.phone || '',
      email: cleanEmail,
      address: c.address || '',
      createdAt: c.createdAt || new Date().toISOString()
    }
    if (!byKey.has(key) || overwrite) {
      byKey.set(key, sanitized)
    }
  }

  // Prefer Supabase / existing store records first (real UUIDs take precedence)
  if (Array.isArray(existingClients)) {
    existingClients.forEach(c => addSafeClient(c, true))
  }

  // Merge local fallback registrations (never copy password field)
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('ikebest_client_accounts_v1')
      const localAccounts = raw ? JSON.parse(raw) : []
      if (Array.isArray(localAccounts)) {
        localAccounts.forEach(acc => addSafeClient(acc, false))
      }
    } catch {
      // ignore malformed storage
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    const ta = new Date(a.createdAt || 0).getTime()
    const tb = new Date(b.createdAt || 0).getTime()
    return tb - ta
  })
}

function loadEstateCache() {
  const basePlots = buildDefaultPlots()
  if (typeof window === 'undefined') {
    return { plots: basePlots, interests: [], updates: [], clients: [] }
  }
  try {
    const raw = localStorage.getItem(ESTATE_STORAGE_KEY)
    if (!raw) {
      return {
        plots: basePlots,
        interests: [],
        updates: [],
        clients: mergeLocalClientAccounts([])
      }
    }
    const parsed = JSON.parse(raw)
    const savedById = new Map((parsed.plots || []).map(p => [p.id, p]))
    const mergedPlots = basePlots.map(bp => {
      const saved = savedById.get(bp.id)
      if (!saved) return bp
      return {
        ...bp,
        ...saved,
        // Upgrade previously unpriced (0) cached plots to official flyer tier pricing
        priceNgn: Number(saved.priceNgn) > 0 ? Number(saved.priceNgn) : bp.priceNgn,
        paymentPlanSummary: saved.paymentPlanSummary && !saved.paymentPlanSummary.includes('available upon registration')
          ? saved.paymentPlanSummary
          : bp.paymentPlanSummary,
        features: Array.isArray(saved.features) && saved.features.length >= bp.features.length
          ? saved.features
          : bp.features,
        svgPath: bp.svgPath,
        labelX: bp.labelX,
        labelY: bp.labelY
      }
    })
    return {
      plots: mergedPlots,
      interests: Array.isArray(parsed.interests) ? parsed.interests : [],
      updates: Array.isArray(parsed.updates) ? parsed.updates : [],
      clients: mergeLocalClientAccounts(Array.isArray(parsed.clients) ? parsed.clients : [])
    }
  } catch (err) {
    console.warn('Estate cache read error:', err)
    return { plots: basePlots, interests: [], updates: [], clients: mergeLocalClientAccounts([]) }
  }
}

const initial = loadEstateCache()

export const estateStore = reactive({
  layout: {
    estateName: solarCityLayout.estateName,
    developer: solarCityLayout.developer,
    location: solarCityLayout.location,
    surveyor: solarCityLayout.surveyor,
    origin: solarCityLayout.origin,
    totalAreaSqm: solarCityLayout.totalAreaSqm,
    totalHectares: solarCityLayout.totalHectares,
    viewBox: solarCityLayout.viewBox,
    width: solarCityLayout.width,
    height: solarCityLayout.height,
    gps: solarCityLayout.gps,
    decor: solarCityLayout.decor,
    pricingTiers: solarCityLayout.pricingTiers || [],
    documentation: solarCityLayout.documentation || [],
    estateFeatures: solarCityLayout.estateFeatures || [],
    salesContacts: solarCityLayout.salesContacts || ['+234 902 570 2172', '0815 876 1223']
  },
  plots: initial.plots,
  interests: initial.interests,
  updates: initial.updates,
  clients: initial.clients,
  calibration: loadCalibration(),
  loading: false,
  supabaseConnected: false
})

export function updateSatelliteCalibration(patch) {
  estateStore.calibration = {
    ...estateStore.calibration,
    ...patch
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(estateStore.calibration))
    } catch {
      // ignore
    }
  }
}

export function resetSatelliteCalibration() {
  const base = solarCityLayout.gps?.geoTransform || {
    metersPerUnit: 0.306305,
    anchorSvgX: 112.1,
    anchorSvgY: 76.6,
    anchorLat: 6.291055,
    anchorLng: 6.679413,
    rotationDeg: 0,
    offsetNorthM: 0,
    offsetEastM: 0
  }
  estateStore.calibration = { ...base }
  if (typeof window !== 'undefined') {
    localStorage.removeItem(CALIBRATION_STORAGE_KEY)
  }
}

function persistEstateCache() {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ESTATE_STORAGE_KEY, JSON.stringify({
      plots: estateStore.plots.map(({ svgPath, ...rest }) => rest),
      interests: estateStore.interests,
      updates: estateStore.updates,
      clients: estateStore.clients
    }))
  } catch (err) {
    console.warn('Estate cache persist error:', err)
  }
}

function mapDbPlot(row, baseMap) {
  const base = baseMap.get(row.id) || {}
  return {
    id: row.id,
    plotNumber: row.plot_number || base.plotNumber || row.id,
    shortLabel: row.short_label || base.shortLabel || row.id,
    blockZone: row.block_zone || base.blockZone || 'VIP',
    category: row.category || base.category || 'residential',
    areaSqm: Number(row.area_sqm) || base.areaSqm || 0,
    dimensions: row.dimensions || base.dimensions || '',
    priceNgn: Number(row.price_ngn) > 0 ? Number(row.price_ngn) : (base.priceNgn || 0),
    paymentPlanSummary: row.payment_plan_summary || base.paymentPlanSummary || '',
    features: Array.isArray(row.features) ? row.features : (base.features || []),
    publicDescription: row.public_description || base.publicDescription || '',
    adminNotes: row.admin_notes || '',
    status: row.status || base.status || 'available',
    assignedClientId: row.assigned_client_id || null,
    assignedClientName: row.assigned_client_name || '',
    amountPaidNgn: Number(row.amount_paid_ngn) || 0,
    svgPath: row.svg_path || base.svgPath || '',
    labelX: Number(row.label_x) || base.labelX || 0,
    labelY: Number(row.label_y) || base.labelY || 0,
    updatedAt: row.updated_at || new Date().toISOString()
  }
}

// ==============================================================================
// SUPABASE SYNC & REALTIME
// ==============================================================================
export async function syncEstateWithSupabase() {
  estateStore.loading = true
  const baseMap = new Map(buildDefaultPlots().map(p => [p.id, p]))

  try {
    // 1. Fetch live plots (from estate_plots if available, fallback to public_estate_plots)
    const { data: dbPlots, error: plotErr } = await supabase
      .from('estate_plots')
      .select('*')

    if (!plotErr && Array.isArray(dbPlots)) {
      estateStore.supabaseConnected = true
      if (dbPlots.length > 0) {
        const dbById = new Map(dbPlots.map(r => [r.id, mapDbPlot(r, baseMap)]))
        estateStore.plots = solarCityLayout.plots.map(bp => dbById.get(bp.id) || {
          ...bp,
          adminNotes: '',
          assignedClientId: null,
          assignedClientName: '',
          amountPaidNgn: 0,
          updatedAt: new Date().toISOString()
        })
      }
    }

    // 2. Fetch client profiles (scoped by RLS: own profile for buyer, all for Super Admin)
    const { data: dbClients, error: cErr } = await supabase
      .from('client_profiles')
      .select('*')
      .order('created_at', { ascending: false })

    if (!cErr && Array.isArray(dbClients)) {
      const mapped = dbClients.map(c => ({
        id: c.id,
        clientCode: c.client_code,
        fullName: c.full_name,
        phone: c.phone,
        email: c.email,
        address: c.address || '',
        createdAt: c.created_at
      }))
      estateStore.clients = mergeLocalClientAccounts(mapped)
    } else {
      estateStore.clients = mergeLocalClientAccounts(estateStore.clients)
    }

    // 3. Fetch plot interests
    const { data: dbInterests, error: iErr } = await supabase
      .from('plot_interests')
      .select('*')
      .order('created_at', { ascending: false })

    if (!iErr && Array.isArray(dbInterests) && dbInterests.length > 0) {
      const clientMap = new Map(estateStore.clients.map(c => [c.id, c]))
      estateStore.interests = dbInterests.map(row => {
        const cli = clientMap.get(row.client_id)
        return {
          id: row.id,
          clientId: row.client_id,
          clientName: cli?.fullName || 'Registered Client',
          clientEmail: cli?.email || '',
          clientPhone: cli?.phone || '',
          clientCode: cli?.clientCode || '',
          plotId: row.plot_id,
          interestType: row.interest_type,
          preferredInspectionDate: row.preferred_inspection_date || '',
          message: row.message || '',
          requestStatus: row.request_status,
          createdAt: row.created_at
        }
      })
    }

    // 4. Fetch plot updates
    const { data: dbUpdates, error: uErr } = await supabase
      .from('plot_updates')
      .select('*')
      .order('created_at', { ascending: false })

    if (!uErr && Array.isArray(dbUpdates) && dbUpdates.length > 0) {
      estateStore.updates = dbUpdates.map(u => ({
        id: u.id,
        plotId: u.plot_id,
        targetClientId: u.target_client_id || null,
        title: u.title,
        body: u.body,
        updateType: u.update_type || 'general',
        attachmentUrl: u.attachment_url || '',
        visibleToClient: u.visible_to_client !== false,
        createdBy: u.created_by || 'Super Admin',
        createdAt: u.created_at
      }))
    }

    persistEstateCache()
  } catch (err) {
    console.warn('Estate Supabase sync notice (local CAD data active):', err)
  } finally {
    estateStore.loading = false
  }
}

let realtimeStarted = false
export function initEstateRealtime() {
  if (realtimeStarted || typeof window === 'undefined') return
  realtimeStarted = true

  // Immediately reflect direct client portal registrations in Super Admin directory
  window.addEventListener('ikebest-client-registered', (event) => {
    const detail = event?.detail
    if (!detail) return
    estateStore.clients = mergeLocalClientAccounts([detail, ...estateStore.clients])
    persistEstateCache()
  })

  try {
    supabase
      .channel('ikebest-solar-city-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'estate_plots' }, () => {
        syncEstateWithSupabase()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'client_profiles' }, () => {
        syncEstateWithSupabase()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'plot_interests' }, () => {
        syncEstateWithSupabase()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'plot_updates' }, () => {
        syncEstateWithSupabase()
      })
      .subscribe()
  } catch (err) {
    console.warn('Estate realtime notice:', err)
  }
}

// ==============================================================================
// SUPER ADMIN ONLY OPERATIONS (Verified via session + Supabase RLS)
// ==============================================================================
function ensureSuperAdmin() {
  const session = getAuthSession()
  if (session && session.role === 'engineer') {
    throw new Error('Unauthorized: Only Super Admin can modify estate plots.')
  }
}

export async function seedAllPlotsToSupabase() {
  ensureSuperAdmin()
  const payload = estateStore.plots.map(p => ({
    id: p.id,
    plot_number: p.plotNumber,
    short_label: p.shortLabel,
    block_zone: p.blockZone,
    category: p.category,
    area_sqm: p.areaSqm,
    dimensions: p.dimensions,
    price_ngn: Number(p.priceNgn) || 0,
    payment_plan_summary: p.paymentPlanSummary || '',
    features: p.features || [],
    public_description: p.publicDescription || '',
    admin_notes: p.adminNotes || '',
    status: p.status,
    assigned_client_id: p.assignedClientId && !String(p.assignedClientId).startsWith('local-') ? p.assignedClientId : null,
    assigned_client_name: p.assignedClientName || '',
    amount_paid_ngn: Number(p.amountPaidNgn) || 0,
    svg_path: p.svgPath,
    label_x: p.labelX,
    label_y: p.labelY,
    updated_at: new Date().toISOString()
  }))

  const { error } = await supabase
    .from('estate_plots')
    .upsert(payload, { onConflict: 'id' })

  if (error) {
    return { success: false, error: error.message }
  }
  estateStore.supabaseConnected = true
  return { success: true, count: payload.length }
}

export async function adminUpdatePlot(plotId, patch) {
  ensureSuperAdmin()
  const idx = estateStore.plots.findIndex(p => p.id === plotId)
  if (idx === -1) return { success: false, error: 'Plot not found.' }

  const existing = estateStore.plots[idx]
  const prevStatus = existing.status
  const updated = {
    ...existing,
    ...patch,
    priceNgn: patch.priceNgn !== undefined ? Number(patch.priceNgn) || 0 : existing.priceNgn,
    amountPaidNgn: patch.amountPaidNgn !== undefined ? Number(patch.amountPaidNgn) || 0 : existing.amountPaidNgn,
    areaSqm: patch.areaSqm !== undefined ? Number(patch.areaSqm) || existing.areaSqm : existing.areaSqm,
    updatedAt: new Date().toISOString()
  }

  estateStore.plots[idx] = updated
  persistEstateCache()

  // Sync to Supabase in background
  try {
    const dbRow = {
      id: updated.id,
      plot_number: updated.plotNumber,
      short_label: updated.shortLabel,
      block_zone: updated.blockZone,
      category: updated.category,
      area_sqm: updated.areaSqm,
      dimensions: updated.dimensions,
      price_ngn: updated.priceNgn,
      payment_plan_summary: updated.paymentPlanSummary,
      features: updated.features,
      public_description: updated.publicDescription,
      admin_notes: updated.adminNotes,
      status: updated.status,
      assigned_client_id: updated.assignedClientId && !String(updated.assignedClientId).startsWith('local-') ? updated.assignedClientId : null,
      assigned_client_name: updated.assignedClientName || '',
      amount_paid_ngn: updated.amountPaidNgn,
      svg_path: updated.svgPath,
      label_x: updated.labelX,
      label_y: updated.labelY,
      updated_at: updated.updatedAt
    }
    const { error } = await supabase.from('estate_plots').upsert([dbRow], { onConflict: 'id' })
    if (error) console.warn('Supabase estate_plots upsert notice:', error.message)
  } catch (err) {
    console.warn('Supabase updatePlot fallback:', err)
  }

  // If status changed and there is an assigned/interested client, auto-log a transparent timeline update!
  if (patch.status && patch.status !== prevStatus && !patch._skipAutoLog) {
    const statusLabel = PLOT_STATUS_CONFIG[updated.status]?.label || updated.status
    await adminPostPlotUpdate({
      plotId: updated.id,
      targetClientId: updated.assignedClientId || null,
      title: `Plot Status Updated to ${statusLabel}`,
      body: `Super Admin updated ${updated.plotNumber} from "${PLOT_STATUS_CONFIG[prevStatus]?.label || prevStatus}" to "${statusLabel}".`,
      updateType: 'status',
      visibleToClient: true
    })
  }

  return { success: true, plot: updated }
}

export async function adminBulkUpdatePlots(plotIds, patch) {
  ensureSuperAdmin()
  const ids = new Set(plotIds)
  const touched = []
  for (let i = 0; i < estateStore.plots.length; i++) {
    const p = estateStore.plots[i]
    if (!ids.has(p.id) || p.category === 'amenity' || p.category === 'green_zone') continue
    const next = {
      ...p,
      ...(patch.priceNgn !== undefined ? { priceNgn: Number(patch.priceNgn) || 0 } : {}),
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.paymentPlanSummary ? { paymentPlanSummary: patch.paymentPlanSummary } : {}),
      updatedAt: new Date().toISOString()
    }
    estateStore.plots[i] = next
    touched.push(next)
  }
  persistEstateCache()

  if (touched.length > 0) {
    try {
      const rows = touched.map(p => ({
        id: p.id,
        plot_number: p.plotNumber,
        short_label: p.shortLabel,
        block_zone: p.blockZone,
        category: p.category,
        area_sqm: p.areaSqm,
        dimensions: p.dimensions,
        price_ngn: p.priceNgn,
        payment_plan_summary: p.paymentPlanSummary,
        features: p.features,
        public_description: p.publicDescription,
        admin_notes: p.adminNotes,
        status: p.status,
        assigned_client_id: p.assignedClientId && !String(p.assignedClientId).startsWith('local-') ? p.assignedClientId : null,
        assigned_client_name: p.assignedClientName || '',
        amount_paid_ngn: p.amountPaidNgn,
        svg_path: p.svgPath,
        label_x: p.labelX,
        label_y: p.labelY,
        updated_at: p.updatedAt
      }))
      await supabase.from('estate_plots').upsert(rows, { onConflict: 'id' })
    } catch (err) {
      console.warn('Supabase bulk update notice:', err)
    }
  }
  return { success: true, count: touched.length }
}

export async function adminPostPlotUpdate({
  plotId,
  targetClientId = null,
  title,
  body,
  updateType = 'general',
  attachmentUrl = '',
  visibleToClient = true
}) {
  ensureSuperAdmin()
  const entry = {
    id: `upd-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    plotId,
    targetClientId: targetClientId || null,
    title: (title || '').trim(),
    body: (body || '').trim(),
    updateType,
    attachmentUrl: (attachmentUrl || '').trim(),
    visibleToClient: Boolean(visibleToClient),
    createdBy: 'Super Admin',
    createdAt: new Date().toISOString()
  }

  estateStore.updates.unshift(entry)
  persistEstateCache()

  try {
    const { error } = await supabase.from('plot_updates').insert([{
      plot_id: entry.plotId,
      target_client_id: entry.targetClientId && !String(entry.targetClientId).startsWith('local-') ? entry.targetClientId : null,
      title: entry.title,
      body: entry.body,
      update_type: entry.updateType,
      attachment_url: entry.attachmentUrl,
      visible_to_client: entry.visibleToClient,
      created_by: entry.createdBy
    }])
    if (error) console.warn('Supabase plot_updates insert notice:', error.message)
  } catch (err) {
    console.warn('Supabase postPlotUpdate fallback:', err)
  }

  return { success: true, update: entry }
}

export async function adminUpdateInterestStatus(interestId, requestStatus, { reservePlot = false } = {}) {
  ensureSuperAdmin()
  const item = estateStore.interests.find(i => i.id === interestId)
  if (!item) return { success: false, error: 'Interest record not found.' }

  item.requestStatus = requestStatus
  if (requestStatus === 'approved' && reservePlot) {
    item.interestType = 'reservation'
  }
  persistEstateCache()

  try {
    if (!String(interestId).startsWith('int-')) {
      await supabase
        .from('plot_interests')
        .update({ request_status: requestStatus, interest_type: item.interestType })
        .eq('id', interestId)
    }
  } catch (err) {
    console.warn('Supabase interest status update notice:', err)
  }

  if (requestStatus === 'approved' && reservePlot) {
    await adminUpdatePlot(item.plotId, {
      status: 'reserved',
      assignedClientId: item.clientId,
      assignedClientName: item.clientName,
      _skipAutoLog: true
    })
    await adminPostPlotUpdate({
      plotId: item.plotId,
      targetClientId: item.clientId,
      title: 'Plot Reservation Approved!',
      body: `Congratulations ${item.clientName}! Super Admin has approved your request and reserved this plot under your Client Portal (${item.clientCode || 'Verified Buyer'}). Our allocation team will follow up with next steps.`,
      updateType: 'status',
      visibleToClient: true
    })
  } else if (requestStatus === 'contacted') {
    await adminPostPlotUpdate({
      plotId: item.plotId,
      targetClientId: item.clientId,
      title: 'Estate Desk Reviewing Your Request',
      body: `Our Real Estate Desk has received and reviewed your inquiry on this plot. A representative will reach out via phone/WhatsApp shortly.`,
      updateType: 'inspection',
      visibleToClient: true
    })
  }

  return { success: true, interest: item }
}

// ==============================================================================
// REGISTERED CUSTOMER PORTAL OPERATIONS
// ==============================================================================
export async function clientSubmitPlotInterest({
  client,
  plotId,
  interestType = 'reservation',
  preferredInspectionDate = '',
  message = ''
}) {
  if (!client || !client.id) {
    return { success: false, error: 'You must be signed in to perform this action.' }
  }

  // Upsert local clients list so Admin immediately sees the registered buyer
  if (!estateStore.clients.some(c => c.id === client.id)) {
    estateStore.clients.unshift({
      id: client.id,
      clientCode: client.clientCode || 'CL-2026',
      fullName: client.fullName,
      phone: client.phone,
      email: client.email,
      address: client.address || '',
      createdAt: new Date().toISOString()
    })
  }

  const existingIdx = estateStore.interests.findIndex(
    i => i.clientId === client.id && i.plotId === plotId
  )

  const record = {
    id: existingIdx >= 0 ? estateStore.interests[existingIdx].id : `int-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    clientId: client.id,
    clientName: client.fullName,
    clientEmail: client.email,
    clientPhone: client.phone,
    clientCode: client.clientCode || '',
    plotId,
    interestType,
    preferredInspectionDate: preferredInspectionDate || '',
    message: (message || '').trim(),
    requestStatus: existingIdx >= 0 ? estateStore.interests[existingIdx].requestStatus : 'pending',
    createdAt: existingIdx >= 0 ? estateStore.interests[existingIdx].createdAt : new Date().toISOString()
  }

  if (existingIdx >= 0) {
    estateStore.interests[existingIdx] = record
  } else {
    estateStore.interests.unshift(record)
  }
  persistEstateCache()

  // Sync to Supabase if authenticated with real UUID
  if (!String(client.id).startsWith('local-')) {
    try {
      await supabase.from('plot_interests').upsert([{
        client_id: client.id,
        plot_id: plotId,
        interest_type: interestType,
        preferred_inspection_date: preferredInspectionDate || null,
        message: record.message,
        request_status: record.requestStatus
      }], { onConflict: 'client_id,plot_id' })
    } catch (err) {
      console.warn('Supabase plot_interests upsert notice:', err)
    }
  }

  return { success: true, interest: record }
}

export async function clientRemovePlotInterest(clientId, plotId) {
  estateStore.interests = estateStore.interests.filter(
    i => !(i.clientId === clientId && i.plotId === plotId)
  )
  persistEstateCache()

  if (!String(clientId).startsWith('local-')) {
    try {
      await supabase
        .from('plot_interests')
        .delete()
        .eq('client_id', clientId)
        .eq('plot_id', plotId)
    } catch (err) {
      console.warn('Supabase delete interest notice:', err)
    }
  }
}

export function getClientTrackedPlots(clientId) {
  if (!clientId) return []
  const myInterests = estateStore.interests.filter(i => i.clientId === clientId)
  const plotIds = new Set(myInterests.map(i => i.plotId))
  estateStore.plots.forEach(p => {
    if (p.assignedClientId === clientId) plotIds.add(p.id)
  })

  return Array.from(plotIds)
    .map(pid => {
      const plot = estateStore.plots.find(p => p.id === pid)
      if (!plot) return null
      const interest = myInterests.find(i => i.plotId === pid) || null
      const updates = estateStore.updates.filter(
        u =>
          u.plotId === pid &&
          u.visibleToClient &&
          (u.targetClientId === null || u.targetClientId === clientId)
      )
      return {
        plot,
        interest,
        updates,
        isAssignedOwner: plot.assignedClientId === clientId
      }
    })
    .filter(Boolean)
}

export function createPlotWhatsAppLink(plot, client = null, intent = 'reservation') {
  const num = '2349025702172'
  const priceStr = formatPlotPrice(plot.priceNgn)
  const clientTag = client ? `\nMy Client ID: ${client.clientCode} (${client.fullName}, ${client.phone})` : ''
  const actionText =
    intent === 'inspection'
      ? `I would like to book a physical site inspection for ${plot.plotNumber}`
      : `I am interested in reserving ${plot.plotNumber}`
  const msg = `Hello IKEBEST Real Estate Desk,\n\n${actionText} at Solar City Estate, Okpanam.\n\n• Plot: ${plot.plotNumber} (${plot.blockZone} Zone)\n• Size: ${plot.areaSqm} sq.m (${plot.dimensions})\n• Listed Price: ${priceStr}${clientTag}\n\nPlease share the latest availability & allocation details.`
  return `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
}

export function createBuyerWhatsAppLink(client) {
  const digits = String(client?.phone || '').replace(/\D/g, '')
  if (!digits) return ''
  let normalized = digits
  if (normalized.startsWith('0') && normalized.length === 11) {
    normalized = `234${normalized.slice(1)}`
  }
  const name = client?.fullName || 'Valued Client'
  const codeTag = client?.clientCode ? ` (${client.clientCode})` : ''
  const msg = `Hello ${name}${codeTag},\n\nThank you for registering on the IKEBEST Solar City Estate Buyer Portal. How can our Real Estate Desk assist you with plot availability, inspection booking, or allocation details today?`
  return `https://wa.me/${normalized}?text=${encodeURIComponent(msg)}`
}

// Initialize background sync on import
if (typeof window !== 'undefined') {
  syncEstateWithSupabase()
  initEstateRealtime()
}
