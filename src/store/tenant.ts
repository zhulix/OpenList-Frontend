import { createSignal, createEffect } from "solid-js"
import { Tenant, TenantUser } from "~/types/tenant"

// Current tenant state
const [currentTenant, setCurrentTenant] = createSignal<Tenant | null>(null)

// Current tenant-user relationship (contains role information)
const [currentTenantUser, setCurrentTenantUser] =
  createSignal<TenantUser | null>(null)

// Available tenants for the current user
const [userTenants, setUserTenants] = createSignal<Tenant[]>([])

// Loading states
const [tenantsLoading, setTenantsLoading] = createSignal(false)
const [switchingTenant, setSwitchingTenant] = createSignal(false)

// Persist current tenant to localStorage
createEffect(() => {
  const tenant = currentTenant()
  if (tenant) {
    localStorage.setItem("current-tenant", JSON.stringify(tenant))
  } else {
    localStorage.removeItem("current-tenant")
  }
})

// Load current tenant from localStorage on initialization
const loadCurrentTenantFromStorage = () => {
  try {
    const stored = localStorage.getItem("current-tenant")
    if (stored) {
      const tenant = JSON.parse(stored) as Tenant
      setCurrentTenant(tenant)
      return tenant
    }
  } catch (error) {
    console.error("Failed to load tenant from storage:", error)
    localStorage.removeItem("current-tenant")
  }
  return null
}

// Initialize tenant from storage
loadCurrentTenantFromStorage()

// Helper functions
const getCurrentTenantId = (): number | null => {
  const tenant = currentTenant()
  return tenant ? tenant.id : null
}

const getCurrentTenantSlug = (): string | null => {
  const tenant = currentTenant()
  return tenant ? tenant.slug : null
}

const isCurrentTenantActive = (): boolean => {
  const tenant = currentTenant()
  return tenant ? tenant.status === "active" : false
}

const getCurrentUserRole = (): number | null => {
  const tenantUser = currentTenantUser()
  return tenantUser ? tenantUser.role : null
}

const canCurrentUserManageTenant = (): boolean => {
  const role = getCurrentUserRole()
  return role !== null && role >= 1 // Admin or Owner
}

const canCurrentUserDeleteTenant = (): boolean => {
  const role = getCurrentUserRole()
  return role !== null && role >= 2 // Owner only
}

const isCurrentUserTenantOwner = (): boolean => {
  const role = getCurrentUserRole()
  return role === 2
}

const isCurrentUserTenantAdmin = (): boolean => {
  const role = getCurrentUserRole()
  return role !== null && role >= 1
}

const isCurrentUserTenantMember = (): boolean => {
  const role = getCurrentUserRole()
  return role !== null && role >= 0
}

// Find tenant by ID in user's available tenants
const findUserTenantById = (id: number): Tenant | undefined => {
  return userTenants().find((tenant) => tenant.id === id)
}

// Find tenant by slug in user's available tenants
const findUserTenantBySlug = (slug: string): Tenant | undefined => {
  return userTenants().find((tenant) => tenant.slug === slug)
}

// Check if user has access to a specific tenant
const hasAccessToTenant = (tenantId: number): boolean => {
  return userTenants().some((tenant) => tenant.id === tenantId)
}

// Get tenant display name (with fallback)
const getTenantDisplayName = (tenant?: Tenant | null): string => {
  const t = tenant || currentTenant()
  if (!t) return "No Tenant"
  return t.name || t.slug || `Tenant ${t.id}`
}

// Reset tenant state (useful for logout)
const resetTenantState = () => {
  setCurrentTenant(null)
  setCurrentTenantUser(null)
  setUserTenants([])
  setTenantsLoading(false)
  setSwitchingTenant(false)
  localStorage.removeItem("current-tenant")
}

// Update current tenant and related state
const updateCurrentTenant = (tenant: Tenant, tenantUser?: TenantUser) => {
  setCurrentTenant(tenant)
  if (tenantUser) {
    setCurrentTenantUser(tenantUser)
  }
}

// Add or update tenant in user's available tenants
const updateUserTenant = (tenant: Tenant) => {
  setUserTenants((prev) => {
    const index = prev.findIndex((t) => t.id === tenant.id)
    if (index >= 0) {
      // Update existing
      const updated = [...prev]
      updated[index] = tenant
      return updated
    } else {
      // Add new
      return [...prev, tenant]
    }
  })
}

// Remove tenant from user's available tenants
const removeUserTenant = (tenantId: number) => {
  setUserTenants((prev) => prev.filter((t) => t.id !== tenantId))

  // If the removed tenant was the current one, clear current tenant
  const current = currentTenant()
  if (current && current.id === tenantId) {
    setCurrentTenant(null)
    setCurrentTenantUser(null)
  }
}

export {
  // State
  currentTenant,
  setCurrentTenant,
  currentTenantUser,
  setCurrentTenantUser,
  userTenants,
  setUserTenants,
  tenantsLoading,
  setTenantsLoading,
  switchingTenant,
  setSwitchingTenant,

  // Helper functions
  getCurrentTenantId,
  getCurrentTenantSlug,
  isCurrentTenantActive,
  getCurrentUserRole,
  canCurrentUserManageTenant,
  canCurrentUserDeleteTenant,
  isCurrentUserTenantOwner,
  isCurrentUserTenantAdmin,
  isCurrentUserTenantMember,
  findUserTenantById,
  findUserTenantBySlug,
  hasAccessToTenant,
  getTenantDisplayName,
  resetTenantState,
  updateCurrentTenant,
  updateUserTenant,
  removeUserTenant,
  loadCurrentTenantFromStorage,
}
