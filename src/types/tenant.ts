export interface Tenant {
  id: number
  name: string
  slug: string
  domain?: string
  description?: string
  settings?: string
  status: string
  created_at: string
  updated_at: string
}

export interface TenantUser {
  id: number
  tenant_id: number
  user_id: number
  role: number
  status: string
  joined_at: string
  tenant?: Tenant
  user?: any
}

export interface CreateTenantReq {
  name: string
  slug?: string
  domain?: string
  description?: string
  settings?: string
}

export interface UpdateTenantReq {
  name: string
  slug: string
  domain?: string
  description?: string
  settings?: string
  status?: string
}

export interface TenantUserReq {
  user_id: number
  role: number
}

export interface SwitchTenantReq {
  tenant_id?: number
  tenant_slug?: string
}

// Tenant role constants
export const TenantRole = {
  MEMBER: 0,
  ADMIN: 1,
  OWNER: 2,
} as const

export type TenantRoleType = (typeof TenantRole)[keyof typeof TenantRole]

// Tenant status constants
export const TenantStatus = {
  ACTIVE: "active",
  SUSPENDED: "suspended",
  INACTIVE: "inactive",
} as const

export type TenantStatusType = (typeof TenantStatus)[keyof typeof TenantStatus]

// Tenant user status constants
export const TenantUserStatus = {
  ACTIVE: "active",
  SUSPENDED: "suspended",
  PENDING: "pending",
} as const

export type TenantUserStatusType =
  (typeof TenantUserStatus)[keyof typeof TenantUserStatus]

// Helper functions
export const getTenantRoleName = (role: number): string => {
  switch (role) {
    case TenantRole.MEMBER:
      return "Member"
    case TenantRole.ADMIN:
      return "Admin"
    case TenantRole.OWNER:
      return "Owner"
    default:
      return "Unknown"
  }
}

export const getTenantStatusName = (status: string): string => {
  switch (status) {
    case TenantStatus.ACTIVE:
      return "Active"
    case TenantStatus.SUSPENDED:
      return "Suspended"
    case TenantStatus.INACTIVE:
      return "Inactive"
    default:
      return "Unknown"
  }
}

export const canManageTenant = (role: number): boolean => {
  return role >= TenantRole.ADMIN
}

export const canDeleteTenant = (role: number): boolean => {
  return role >= TenantRole.OWNER
}
