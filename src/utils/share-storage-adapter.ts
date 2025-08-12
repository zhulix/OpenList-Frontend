import { ShareItem, ShareStatus } from "~/types/share"
import { ShareManagementItem } from "./share-management-api"

// 将数据库格式转换为前端格式
export function convertToShareItem(dbItem: ShareManagementItem): ShareItem {
  return {
    id: dbItem.id.toString(),
    name: dbItem.title,
    path: dbItem.req_path || "/", // 使用实际的 req_path
    size: dbItem.total_size,
    is_dir: dbItem.file_type === 0, // 0=目录，1=文件
    modified: dbItem.updated_at,
    created_at: dbItem.created_at,
    driver: extractDriverFromPath(dbItem.req_path || "/"),
    share_id: dbItem.share_id,
    share_url: dbItem.share_url,
    passcode: dbItem.passcode,
    expired_at: dbItem.expired_at
      ? new Date(dbItem.expired_at).getTime()
      : undefined,
    status: convertStatus(dbItem.status),
    view_count: dbItem.view_count,
    is_valid: dbItem.is_valid,
  }
}

// 将前端格式转换为数据库格式
export function convertToDbFormat(
  shareItem: ShareItem,
): Partial<ShareManagementItem> {
  return {
    title: shareItem.name,
    share_id: shareItem.share_id,
    share_url: shareItem.share_url,
    passcode: shareItem.passcode,
    status: convertStatusToDb(shareItem.status),
    is_valid: shareItem.is_valid,
    view_count: shareItem.view_count,
  }
}

// 状态转换
function convertStatus(dbStatus: string): ShareStatus {
  switch (dbStatus) {
    case "active":
      return ShareStatus.ACTIVE
    case "expired":
      return ShareStatus.EXPIRED
    case "illegal":
      return ShareStatus.ILLEGAL
    case "delete":
      return ShareStatus.DELETE
    case "invalid":
      return ShareStatus.INVALID
    default:
      return ShareStatus.INVALID
  }
}

function convertStatusToDb(status: ShareStatus): string {
  switch (status) {
    case ShareStatus.ACTIVE:
      return "active"
    case ShareStatus.EXPIRED:
      return "expired"
    case ShareStatus.ILLEGAL:
      return "illegal"
    case ShareStatus.DELETE:
      return "delete"
    case ShareStatus.INVALID:
      return "invalid"
    default:
      return "invalid"
  }
}

// 从路径提取驱动名称
function extractDriverFromPath(reqPath: string): string {
  if (reqPath === "/") return "local"
  const parts = reqPath.split("/").filter(Boolean)
  return parts[0] || "local"
}

// 文件类型常量
export const FILE_TYPE = {
  DIRECTORY: 0,
  FILE: 1,
} as const

// 获取文件类型显示名称
export function getFileTypeDisplayName(fileType: number): string {
  switch (fileType) {
    case FILE_TYPE.DIRECTORY:
      return "目录"
    case FILE_TYPE.FILE:
      return "文件"
    default:
      return "未知"
  }
}

// 从 ShareItem 推断文件类型
export function inferFileType(shareItem: ShareItem): number {
  return shareItem.is_dir ? FILE_TYPE.DIRECTORY : FILE_TYPE.FILE
}

// 将数据库分享项转换为创建请求格式
export function convertToCreateRequest(
  fidList: string[],
  title: string,
  options: {
    description?: string
    passcode?: string
    urlType?: number
    expiredType?: number
    resourceId?: string
    sourceLink?: string
    reqPath?: string
    fileType?: number
  } = {},
): {
  fid_list: string[]
  req_path: string
  title: string
  description?: string
  url_type: number
  passcode: string
  expired_type: number
  resource_id?: string
  source_link?: string
  file_type?: number
} {
  return {
    fid_list: fidList,
    req_path: options.reqPath || "/",
    title: title,
    description: options.description,
    url_type: options.urlType || (options.passcode ? 2 : 1),
    passcode: options.passcode || "",
    expired_type: options.expiredType || 1,
    resource_id: options.resourceId,
    source_link: options.sourceLink,
    file_type: options.fileType,
  }
}

// 批量转换数据库项目为前端格式
export function convertToShareItems(
  dbItems: ShareManagementItem[],
): ShareItem[] {
  return dbItems.map(convertToShareItem)
}

// 验证分享数据完整性
export function validateShareItem(item: ShareManagementItem): boolean {
  return !!(item.id && item.title && item.share_id && item.req_path)
}

// 格式化分享状态显示
export function formatShareStatus(status: string, isValid: boolean): string {
  debugger
  if (!isValid) return "已失效"
  switch (status) {
    case "active":
      return "有效"
    case "expired":
      return "已过期"
    case "illegal":
      return "违规"
    case "delete":
      return "已删除"
    case "invalid":
      return "无效"
    default:
      return "无效"
  }
}

// 格式化过期时间显示
export function formatExpiredTime(
  expiredAt?: string,
  expiredType?: number,
): string {
  if (!expiredAt || expiredType === 1) return "永久有效"

  const expiredDate = new Date(expiredAt)
  const now = new Date()

  if (expiredDate < now) return "已过期"

  const diffMs = expiredDate.getTime() - now.getTime()
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays <= 0) return "今天过期"
  if (diffDays === 1) return "明天过期"
  if (diffDays <= 7) return `${diffDays}天后过期`
  if (diffDays <= 30) return `${diffDays}天后过期`

  return expiredDate.toLocaleDateString()
}

// 计算分享统计摘要
export function calculateShareSummary(shares: ShareManagementItem[]): {
  total: number
  active: number
  expired: number
  dumped: number
  totalViews: number
  totalDownloads: number
} {
  return shares.reduce(
    (summary, share) => {
      summary.total++

      if (share.status === "active" && share.is_valid) {
        summary.active++
      }

      if (share.status === "expired" || !share.is_valid) {
        summary.expired++
      }

      if (share.is_dumped) {
        summary.dumped++
      }

      summary.totalViews += share.view_count
      summary.totalDownloads += share.download_count

      return summary
    },
    {
      total: 0,
      active: 0,
      expired: 0,
      dumped: 0,
      totalViews: 0,
      totalDownloads: 0,
    },
  )
}
