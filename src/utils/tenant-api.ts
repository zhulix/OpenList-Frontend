import {
  Tenant,
  TenantUser,
  CreateTenantReq,
  UpdateTenantReq,
  TenantUserReq,
  SwitchTenantReq,
} from "~/types/tenant"
import { PResp, PEmptyResp } from "~/types"
import { r } from "."

// Tenant management APIs (admin only)
export const createTenant = (data: CreateTenantReq): PResp<Tenant> => {
  return r.post("/admin/tenant/create", data)
}

export const getTenant = (id: number): PResp<Tenant> => {
  return r.get("/admin/tenant/get", { params: { id } })
}

export const updateTenant = (
  id: number,
  data: UpdateTenantReq,
): PResp<Tenant> => {
  return r.post("/admin/tenant/update", data, { params: { id } })
}

export const deleteTenant = (id: number): PEmptyResp => {
  return r.post("/admin/tenant/delete", {}, { params: { id } })
}

export const listTenants = (
  page = 1,
  pageSize = 10,
): PResp<{
  tenants: Tenant[]
  total: number
  page: number
  page_size: number
}> => {
  return r.get("/admin/tenant/list", {
    params: { page, page_size: pageSize },
  })
}

export const getTenantUsers = (tenantId: number): PResp<TenantUser[]> => {
  return r.get("/admin/tenant/users", { params: { tenant_id: tenantId } })
}

export const addUserToTenant = (
  tenantId: number,
  data: TenantUserReq,
): PEmptyResp => {
  return r.post("/admin/tenant/add_user", data, {
    params: { tenant_id: tenantId },
  })
}

export const removeUserFromTenant = (
  tenantId: number,
  userId: number,
): PEmptyResp => {
  return r.post(
    "/admin/tenant/remove_user",
    {},
    {
      params: { tenant_id: tenantId, user_id: userId },
    },
  )
}

// User tenant APIs (for authenticated users)
export const getCurrentTenant = (): PResp<Tenant> => {
  return r.get("/tenant/current")
}

export const getUserTenants = (): PResp<Tenant[]> => {
  return r.get("/tenant/my")
}

export const switchTenant = (
  data: SwitchTenantReq,
): PResp<{
  tenant: Tenant
  tenant_user: TenantUser
  message: string
}> => {
  return r.post("/tenant/switch", {}, { params: data })
}

// Helper functions for making tenant-aware API calls
export const withTenantHeader = (tenantId?: number, tenantSlug?: string) => {
  const headers: Record<string, string> = {}

  if (tenantId) {
    headers["X-Tenant-ID"] = tenantId.toString()
  } else if (tenantSlug) {
    headers["X-Tenant-Slug"] = tenantSlug
  }

  return { headers }
}

// Enhanced API functions that automatically include tenant context
export const tenantAwareGet = (
  url: string,
  config?: any,
  tenantId?: number,
  tenantSlug?: string,
) => {
  const tenantHeaders = withTenantHeader(tenantId, tenantSlug)
  return r.get(url, {
    ...config,
    headers: {
      ...config?.headers,
      ...tenantHeaders.headers,
    },
  })
}

export const tenantAwarePost = (
  url: string,
  data?: any,
  config?: any,
  tenantId?: number,
  tenantSlug?: string,
) => {
  const tenantHeaders = withTenantHeader(tenantId, tenantSlug)
  return r.post(url, data, {
    ...config,
    headers: {
      ...config?.headers,
      ...tenantHeaders.headers,
    },
  })
}

export const tenantAwarePut = (
  url: string,
  data?: any,
  config?: any,
  tenantId?: number,
  tenantSlug?: string,
) => {
  const tenantHeaders = withTenantHeader(tenantId, tenantSlug)
  return r.put(url, data, {
    ...config,
    headers: {
      ...config?.headers,
      ...tenantHeaders.headers,
    },
  })
}

export const tenantAwareDelete = (
  url: string,
  config?: any,
  tenantId?: number,
  tenantSlug?: string,
) => {
  const tenantHeaders = withTenantHeader(tenantId, tenantSlug)
  return r.delete(url, {
    ...config,
    headers: {
      ...config?.headers,
      ...tenantHeaders.headers,
    },
  })
}

// Utility function to get current tenant context for API calls
export const getCurrentTenantContext = () => {
  try {
    const stored = localStorage.getItem("current-tenant")
    if (stored) {
      const tenant = JSON.parse(stored) as Tenant
      return {
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
      }
    }
  } catch (error) {
    console.error("Failed to get current tenant context:", error)
  }
  return {}
}

// Auto-tenant-aware API functions (use current tenant automatically)
export const autoTenantGet = (url: string, config?: any) => {
  const { tenantId, tenantSlug } = getCurrentTenantContext()
  return tenantAwareGet(url, config, tenantId, tenantSlug)
}

export const autoTenantPost = (url: string, data?: any, config?: any) => {
  const { tenantId, tenantSlug } = getCurrentTenantContext()
  return tenantAwarePost(url, data, config, tenantId, tenantSlug)
}

export const autoTenantPut = (url: string, data?: any, config?: any) => {
  const { tenantId, tenantSlug } = getCurrentTenantContext()
  return tenantAwarePut(url, data, config, tenantId, tenantSlug)
}

export const autoTenantDelete = (url: string, config?: any) => {
  const { tenantId, tenantSlug } = getCurrentTenantContext()
  return tenantAwareDelete(url, config, tenantId, tenantSlug)
}
