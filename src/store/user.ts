import { createSignal, createEffect } from "solid-js"
import { User, UserMethods, UserPermissions } from "~/types"
import { getCurrentTenant, getUserTenants } from "~/utils/tenant-api"
import { handleResp } from "~/utils"
import {
  setCurrentTenant,
  setUserTenants,
  updateCurrentTenant,
  resetTenantState,
  loadCurrentTenantFromStorage,
} from "~/store/tenant"

export type Me = User & { otp: boolean }
const [me, setMe] = createSignal<Me>({} as Me)

type Permission = (typeof UserPermissions)[number]
export const userCan = (p: Permission) => {
  const u = me()
  return UserMethods.can(u, UserPermissions.indexOf(p))
}

// Enhanced setMe that also loads tenant information
export const setMeWithTenants = async (user: Me) => {
  setMe(user)

  if (user.id) {
    try {
      // Load user's available tenants
      const tenantsResp = await getUserTenants()
      handleResp(tenantsResp, (tenants) => {
        setUserTenants(tenants)

        // Try to restore current tenant from storage
        const storedTenant = loadCurrentTenantFromStorage()
        if (storedTenant) {
          // Verify user still has access to stored tenant
          const hasAccess = tenants.some((t) => t.id === storedTenant.id)
          if (hasAccess) {
            setCurrentTenant(storedTenant)
          } else {
            // Clear invalid stored tenant and use first available
            if (tenants.length > 0) {
              setCurrentTenant(tenants[0])
            }
          }
        } else if (tenants.length > 0) {
          // Set first available tenant as current
          setCurrentTenant(tenants[0])
        }
      })

      // Load current tenant details if available
      try {
        const currentResp = await getCurrentTenant()
        handleResp(currentResp, (tenant) => {
          updateCurrentTenant(tenant)
        })
      } catch (error) {
        console.debug("No current tenant context available")
      }
    } catch (error) {
      console.error("Failed to load tenant information:", error)
    }
  } else {
    // Clear tenant state if no user
    resetTenantState()
  }
}

export { me, setMe }
