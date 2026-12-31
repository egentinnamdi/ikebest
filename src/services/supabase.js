import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://dpmlprdxxphlwcvqqxjs.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_SVMb4uFNsdUe0LVlnHkhTg_6d3fVzcD'

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  }
})

const ADMIN_SESSION_KEY = 'ikebest_admin_authenticated'

// Check if admin or engineer is currently authenticated
export function isAdminAuthenticated() {
  try {
    const session = sessionStorage.getItem(ADMIN_SESSION_KEY) || localStorage.getItem(ADMIN_SESSION_KEY)
    if (!session) return false
    const parsed = JSON.parse(session)
    return Boolean(parsed && parsed.authenticated)
  } catch {
    return false
  }
}

// Get active session details
export function getAuthSession() {
  try {
    const session = sessionStorage.getItem(ADMIN_SESSION_KEY) || localStorage.getItem(ADMIN_SESSION_KEY)
    if (!session) return null
    return JSON.parse(session)
  } catch {
    return null
  }
}

// Unified portal login with automatic role detection (Master Admin vs Field Engineer)
export async function adminLogin(identifier, password) {
  const masterEmail = (import.meta.env.VITE_ADMIN_EMAIL || 'admin@ikebest.com').toLowerCase().trim()
  const masterPassword = (import.meta.env.VITE_ADMIN_PASSWORD || 'ikebest2026admin').trim()

  const cleanId = (identifier || '').toLowerCase().trim()
  const cleanPassword = (password || '').trim()

  // 1. Try Supabase Auth first (for master admin)
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanId,
      password: cleanPassword
    })

    if (!error && data?.session) {
      const sessionData = {
        authenticated: true,
        role: 'admin',
        name: 'Onyeze ICT Master Admin',
        email: data.user.email,
        timestamp: Date.now()
      }
      sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(sessionData))
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(sessionData))
      return { success: true, user: sessionData }
    }
  } catch (err) {
    console.warn('Supabase auth attempt notice:', err)
  }

  // 2. Master Admin verification
  if (cleanId === masterEmail && cleanPassword === masterPassword) {
    const sessionData = {
      authenticated: true,
      role: 'admin',
      name: 'Onyeze ICT Master Admin',
      email: masterEmail,
      timestamp: Date.now()
    }
    sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(sessionData))
    localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(sessionData))
    return { success: true, user: sessionData }
  }

  // 3. Field Engineer Verification (by Engineer ID e.g. ENG-2026-001 or personal email)
  try {
    let eng = null

    // Query Supabase engineers table
    const { data: engList, error: engErr } = await supabase
      .from('engineers')
      .select('*')
      .or(`id.ilike.${cleanId},email.ilike.${cleanId}`)
      .limit(1)

    if (!engErr && engList && engList.length > 0) {
      eng = engList[0]
    }

    // LocalStorage fallback if offline or table just created
    if (!eng && typeof window !== 'undefined') {
      const raw = localStorage.getItem('ikebest_crm_data_v3')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed.engineers)) {
          eng = parsed.engineers.find(e => 
            (e.id && e.id.toLowerCase() === cleanId) || 
            (e.email && e.email.toLowerCase() === cleanId)
          )
        }
      }
    }

    if (eng) {
      const validPass = (eng.temp_password || eng.tempPassword || '').trim()
      if (validPass && cleanPassword === validPass) {
        if (eng.status === 'pending') {
          return {
            success: false,
            error: 'Your KYC profiling application is currently under security review (2 to 3 business days). You will receive an official approval email with your active portal access once verified.'
          }
        }

        if (eng.status === 'suspended' || eng.status === 'flagged_rogue' || eng.status === 'rejected') {
          return {
            success: false,
            error: 'Your security clearance has been suspended or rejected. Please contact IKEBEST Head Office immediately.'
          }
        }

        const sessionData = {
          authenticated: true,
          role: 'engineer',
          engineerId: eng.id,
          name: eng.full_name || eng.fullName,
          email: eng.email,
          phone: eng.phone,
          passportPhotoUrl: eng.passport_photo_url || eng.passportPhotoUrl || '',
          timestamp: Date.now()
        }
        sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(sessionData))
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(sessionData))
        return { success: true, user: sessionData }
      }
    }
  } catch (err) {
    console.warn('Engineer authentication notice:', err)
  }

  return {
    success: false,
    error: 'Invalid credentials. Access is restricted to authorized IKEBEST personnel only.'
  }
}

// Admin logout
export async function adminLogout() {
  try {
    await supabase.auth.signOut()
  } catch (err) {
    console.warn('Supabase signOut error:', err)
  }
  sessionStorage.removeItem(ADMIN_SESSION_KEY)
  localStorage.removeItem(ADMIN_SESSION_KEY)
}

// ==============================================================================
// CUSTOMER PROPERTY PORTAL AUTHENTICATION (Isolated from /admin Staff Portal)
// ==============================================================================
const CLIENT_SESSION_KEY = 'ikebest_client_authenticated'
const CLIENT_ACCOUNTS_CACHE_KEY = 'ikebest_client_accounts_v1'

function loadLocalClientAccounts() {
  try {
    const raw = localStorage.getItem(CLIENT_ACCOUNTS_CACHE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveLocalClientAccounts(list) {
  try {
    localStorage.setItem(CLIENT_ACCOUNTS_CACHE_KEY, JSON.stringify(list))
  } catch {
    // ignore storage quota
  }
}

function generateClientCode() {
  const year = new Date().getFullYear()
  const rand = Math.floor(100 + Math.random() * 900)
  return `CL-${year}-${rand}`
}

export function isClientAuthenticated() {
  try {
    const raw = sessionStorage.getItem(CLIENT_SESSION_KEY) || localStorage.getItem(CLIENT_SESSION_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw)
    return Boolean(parsed && parsed.authenticated && parsed.role === 'client')
  } catch {
    return false
  }
}

export function getClientSession() {
  try {
    const raw = sessionStorage.getItem(CLIENT_SESSION_KEY) || localStorage.getItem(CLIENT_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && parsed.authenticated ? parsed : null
  } catch {
    return null
  }
}

export async function clientRegister({ fullName, email, phone, password, address = '' }) {
  const cleanEmail = (email || '').toLowerCase().trim()
  const cleanName = (fullName || '').trim()
  const cleanPhone = (phone || '').trim()
  const cleanPass = (password || '').trim()

  if (!cleanName || !cleanEmail || !cleanPhone || cleanPass.length < 6) {
    return {
      success: false,
      error: 'Please enter your full name, valid email, phone number, and a password of at least 6 characters.'
    }
  }

  const clientCode = generateClientCode()
  let userId = `local-${Date.now()}-${Math.floor(Math.random() * 10000)}`
  let syncedToSupabase = false

  // 1. Register via Supabase Auth (instant access when "Confirm email" is disabled)
  try {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: cleanPass,
      options: {
        data: {
          full_name: cleanName,
          phone: cleanPhone,
          client_code: clientCode,
          role: 'client'
        }
      }
    })

    if (error) {
      if (error.message && error.message.toLowerCase().includes('already registered')) {
        return {
          success: false,
          error: 'An account with this email already exists. Please sign in instead.'
        }
      }
      console.warn('Supabase client signUp notice (using instant fallback):', error.message)
    } else if (data?.user) {
      userId = data.user.id
      syncedToSupabase = Boolean(data.session)

      // Upsert client profile if session is active
      if (data.session) {
        try {
          await supabase.from('client_profiles').upsert([{
            id: userId,
            client_code: clientCode,
            full_name: cleanName,
            phone: cleanPhone,
            email: cleanEmail,
            address
          }], { onConflict: 'id' })
        } catch (profErr) {
          console.warn('client_profiles upsert notice:', profErr)
        }
      }
    }
  } catch (err) {
    console.warn('Supabase register exception (using local instant fallback):', err)
  }

  // 2. Persist local client record for seamless instant login & offline fallback
  const accounts = loadLocalClientAccounts()
  const existingIdx = accounts.findIndex(a => a.email === cleanEmail)
  const accountRecord = {
    id: userId,
    clientCode,
    fullName: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    address,
    password: cleanPass,
    createdAt: new Date().toISOString()
  }
  if (existingIdx >= 0) {
    accounts[existingIdx] = { ...accounts[existingIdx], ...accountRecord }
  } else {
    accounts.push(accountRecord)
  }
  saveLocalClientAccounts(accounts)

  const sessionData = {
    authenticated: true,
    role: 'client',
    id: userId,
    clientCode,
    fullName: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    address,
    syncedToSupabase,
    timestamp: Date.now()
  }

  sessionStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify(sessionData))
  localStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify(sessionData))

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ikebest-client-registered', {
      detail: {
        id: userId,
        clientCode,
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        address,
        createdAt: accountRecord.createdAt
      }
    }))
  }

  return { success: true, user: sessionData }
}

export async function clientLogin(email, password) {
  const cleanEmail = (email || '').toLowerCase().trim()
  const cleanPass = (password || '').trim()

  if (!cleanEmail || !cleanPass) {
    return { success: false, error: 'Please enter both your email and password.' }
  }

  // 1. Try Supabase Auth first
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: cleanPass
    })

    if (!error && data?.user) {
      let profile = null
      try {
        const { data: prof } = await supabase
          .from('client_profiles')
          .select('*')
          .eq('id', data.user.id)
          .single()
        profile = prof
      } catch {
        // profile table may not be migrated yet
      }

      const meta = data.user.user_metadata || {}
      const sessionData = {
        authenticated: true,
        role: 'client',
        id: data.user.id,
        clientCode: profile?.client_code || meta.client_code || generateClientCode(),
        fullName: profile?.full_name || meta.full_name || cleanEmail.split('@')[0],
        email: data.user.email,
        phone: profile?.phone || meta.phone || '',
        address: profile?.address || '',
        syncedToSupabase: true,
        timestamp: Date.now()
      }

      sessionStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify(sessionData))
      localStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify(sessionData))
      return { success: true, user: sessionData }
    }
  } catch (err) {
    console.warn('Supabase clientLogin notice:', err)
  }

  // 2. Fallback to local client accounts cache
  const accounts = loadLocalClientAccounts()
  const match = accounts.find(a => a.email === cleanEmail && a.password === cleanPass)
  if (match) {
    const sessionData = {
      authenticated: true,
      role: 'client',
      id: match.id,
      clientCode: match.clientCode,
      fullName: match.fullName,
      email: match.email,
      phone: match.phone,
      address: match.address || '',
      syncedToSupabase: false,
      timestamp: Date.now()
    }
    sessionStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify(sessionData))
    localStorage.setItem(CLIENT_SESSION_KEY, JSON.stringify(sessionData))
    return { success: true, user: sessionData }
  }

  return {
    success: false,
    error: 'Invalid email or password. If you are new to Solar City Estate, switch to "Create Account".'
  }
}

export async function clientLogout() {
  try {
    // Only sign out of Supabase Auth if not concurrently logged in as Super Admin
    if (!isAdminAuthenticated()) {
      await supabase.auth.signOut()
    }
  } catch (err) {
    console.warn('Client signOut notice:', err)
  }
  sessionStorage.removeItem(CLIENT_SESSION_KEY)
  localStorage.removeItem(CLIENT_SESSION_KEY)
}
