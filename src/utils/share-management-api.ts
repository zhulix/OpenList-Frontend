import { CancelToken } from "axios"
import { r } from "."
import { PResp } from "~/types"

// 更新的数据库版本分享管理类型
export interface ShareManagementItem {
  id: number
  share_id: string
  title: string
  description: string
  share_url: string
  passcode?: string
  url_type: number
  expired_type: number
  expired_at?: string
  status: string
  is_valid: boolean
  is_dumped: boolean // 新增
  resource_id: string // 新增
  source_link: string // 新增
  source_pv: number // 新增
  req_path: string // 新增
  file_type: number // 新增：0=目录，1=文件
  view_count: number
  download_count: number
  save_count: number
  file_num: number
  total_size: number
  created_at: string
  updated_at: string
  driver: string
}

export interface ShareManagementCreateRequest {
  fid_list: Array<{ id: string; name: string; dir: string | null }>
  req_path: string
  description?: string
  url_type: number
  passcode: string
  expired_type: number
  resource_id?: string // 新增
  file_type?: number // 新增：0=目录，1=文件
  force_create?: boolean // 新增：是否强制创建
}

// 重复检查响应
export interface DuplicateCheckResponse {
  has_duplicate: boolean
  duplicate_shares?: ShareManagementItem[]
  duplicate_fids?: string[]
  message: string
  can_force_create: boolean
}

// 创建分享响应
export interface ShareCreateResponse {
  success: boolean
  share?: ShareManagementItem
  duplicate_check?: DuplicateCheckResponse
  message: string
}

export interface ShareManagementListResponse {
  items: ShareManagementItem[]
  total: number
  page: number
  page_size: number
}

// 检查文件重复
export const checkShareDuplicate = (
  fidList: string[],
  reqPath: string,
  cancelToken?: CancelToken,
): Promise<PResp<DuplicateCheckResponse>> => {
  return r.post(
    "/share-management/check-duplicate",
    {
      fid_list: fidList,
      req_path: reqPath,
    },
    {
      cancelToken: cancelToken,
    },
  )
}

// 创建分享管理记录（带重复检查）
export const createShareManagement = (
  data: ShareManagementCreateRequest,
  cancelToken?: CancelToken,
): Promise<PResp<ShareCreateResponse>> => {
  return r.post("/share-management", data, {
    cancelToken: cancelToken,
  })
}

// 获取分享管理列表（更新过滤参数）
export const getShareManagementList = (
  params: {
    page?: number
    page_size?: number
    keyword?: string // 标题关键词搜索
    share_url?: string // 分享链接搜索
    status?: string // 状态过滤
    file_type?: number // 文件类型过滤
    is_dumped?: boolean // 是否已转存
    req_path?: string // 请求路径过滤
  } = {},
  cancelToken?: CancelToken,
): Promise<PResp<ShareManagementListResponse>> => {
  return r.get("/share-management", {
    params: params,
    cancelToken: cancelToken,
  })
}

// 获取分享详情
export const getShareManagementDetail = (
  id: number,
  cancelToken?: CancelToken,
): Promise<PResp<ShareManagementItem>> => {
  return r.get(`/share-management/${id}`, {
    cancelToken: cancelToken,
  })
}

// 更新分享
export const updateShareManagement = (
  id: number,
  data: {
    title?: string
    description?: string
    status?: string
    resource_id?: string // 新增
    source_link?: string // 新增
  },
  cancelToken?: CancelToken,
): Promise<PResp<ShareManagementItem>> => {
  return r.put(`/share-management/${id}`, data, {
    cancelToken: cancelToken,
  })
}

// 删除分享
export const deleteShareManagement = (
  id: number,
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.delete(`/share-management/${id}`, {
    cancelToken: cancelToken,
  })
}

// 批量删除分享
export const batchDeleteShareManagement = (
  shareIds: number[],
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post(
    "/share-management/batch-delete",
    {
      share_ids: shareIds,
    },
    {
      cancelToken: cancelToken,
    },
  )
}

// 检查分享有效性
export const checkShareManagementValid = (
  id: number,
  cancelToken?: CancelToken,
): Promise<PResp<{ valid: boolean; status: string }>> => {
  return r.post(
    `/share-management/${id}/check-valid`,
    {},
    {
      cancelToken: cancelToken,
    },
  )
}

// 标记为已转存
export const markShareAsDumped = (
  id: number,
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post(
    `/share-management/${id}/mark-dumped`,
    {},
    {
      cancelToken: cancelToken,
    },
  )
}

// 批量标记为已转存
export const batchMarkSharesAsDumped = (
  shareIds: number[],
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post(
    "/share-management/batch-mark-dumped",
    {
      share_ids: shareIds,
    },
    {
      cancelToken: cancelToken,
    },
  )
}

// 更新来源浏览量
export const updateShareSourcePv = (
  id: number,
  increment: number,
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post(
    `/share-management/${id}/update-source-pv`,
    {
      increment: increment,
    },
    {
      cancelToken: cancelToken,
    },
  )
}

// 取消分享
export const cancelShareManagement = (
  id: number,
  deleteFiles: boolean = false,
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post(
    `/share-management/${id}/cancel`,
    {
      delete_files: deleteFiles,
    },
    {
      cancelToken: cancelToken,
    },
  )
}

// 批量取消分享
export const batchCancelShareManagement = (
  shareIds: number[],
  deleteFiles: boolean = false,
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post(
    "/share-management/batch-cancel",
    {
      share_ids: shareIds,
      delete_files: deleteFiles,
    },
    {
      cancelToken: cancelToken,
    },
  )
}

// 获取分享统计
export const getShareStatistics = (
  cancelToken?: CancelToken,
): Promise<
  PResp<{
    total: number
    active: number
    expired: number
    cancelled: number
    dumped: number
    not_dumped: number
  }>
> => {
  return r.get("/share-management/statistics", {
    cancelToken: cancelToken,
  })
}
