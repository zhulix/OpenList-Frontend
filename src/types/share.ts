// 分享管理相关的类型定义

export interface ShareItem {
  id: string
  name: string
  path: string
  size: number
  is_dir: boolean
  modified: string
  created_at: string
  driver?: string // 存储驱动标识，如 QuarkOrUC、PikPak
  share_id?: string
  share_url?: string
  passcode?: string
  expired_at?: number // 毫秒或秒时间戳，显示时做兼容
  status: ShareStatus
  expired_type: number
  view_count?: number // 浏览量
  is_valid?: boolean // 有效状态
}

export enum ShareStatus {
  ACTIVE = "active",
  EXPIRED = "expired",
  ILLEGAL = "illegal",
  DELETE = "delete",
  INVALID = "invalid",
}

export interface ShareCreateRequest {
  fid_list: string[]
  req_path: string // 存储挂载路径，用于确定使用哪个存储驱动
  title: string
  url_type: number
  passcode: string
  expired_type: number
}

export interface ShareCreateResponse {
  pwd_id: string
  share_url: string
  title: string
  url_type: number
  expired_type: number
  expired_at: number
}

export interface SharePasswordRequest {
  share_id: string
  req_path: string
}

export interface SharePasswordResponse {
  title: string
  sub_title: string
  thumbnail: string
  share_type: number
  pwd_id: string
  share_url: string
  url_type: number
  expired_type: number
  file_num: number
  expired_at: number
  path_info: string
  partial_violation: boolean
}

export interface ShareDeleteRequest {
  share_ids: string[]
  req_path: string
}

export interface SharePageTokenRequest {
  pwd_id: string
  passcode: string
  req_path: string
  support_visit_limit_private_share: boolean
}

export interface SharePageTokenResponse {
  subscribed: boolean
  stoken: string
  share_type: number
  author: {
    member_type: string
    avatar_url: string
    nick_name: string
  }
  url_type: number
  expired_type: number
  expired_at: number
  title: string
}

export interface SharePageDetailParams {
  pwd_id: string
  stoken: string
  pdir_fid?: string
  page?: number
  size?: number
}

export interface QuarkFileDetail {
  fid: string
  file_name: string
  pdir_fid: string
  category: number
  file_type: number
  size: number
  format_type: string
  status: number
  file_struct: Record<string, string>
  dir: boolean
  file: boolean
  updated_at: string
}

export interface QuarkShare {
  title: string
  share_type: number
  share_id: string
  pwd_id: string
  share_url: string
  url_type: number
  first_fid: string
  expired_type: number
  file_num: number
  click_pv: number
  save_pv: number
  download_pv: number
  path_info: string
  size: number
}

export interface SharePageDetailResponse {
  is_owner: number
  stoken: string
  list: QuarkFileDetail[]
  share: QuarkShare
}

export interface SaveSharePageRequest {
  exclude_fids: string[]
  fid_list: string[]
  fid_token_list: string[]
  pack_dir_name: string
  to_pdir_fid: string
  pwd_id: string
  stoken: string
  pdir_fid: string
  pdir_save_all: boolean
  scene: string
  mode: string
}

export interface TaskResponse {
  task_id: string
  event_id: string
  task_type: number
  task_title: string
  status: number
  created_at: number
  finished_at: number
  share_id: string
  share: Record<string, any>
  save_as: {
    search_exit: boolean
    save_as_select_top_fids: string[]
    remain_capacity: number
    to_pdir_fid: string
    save_as_sum_num: number
    is_pack: string
    save_as_top_fids: string[]
    to_pdir_name: string
    min_save_file_size: number
  }
  creation_snapshot: {
    success_count: number
    failed_count: number
  }
}

// 分享管理状态
export interface ShareManagementState {
  items: ShareItem[]
  selectedItems: string[]
  loading: boolean
  error: string | null
}

// 分享操作结果
export interface ShareOperationResult {
  success: boolean
  message: string
  data?: any
}

// 获取我的分享页请求参数
export interface MySharePageReq {
  // 不再需要分页参数，新API直接同步所有数据
}

// 我的分享项目
export interface MyShareItem {
  share_id: string
  title: string
  share_type: number
  pwd_id: string
  share_url: string
  url_type: number
  expired_type: number
  expired_at: number
  file_num: number
  click_pv: number
  save_pv: number
  download_pv: number
  path_info: string
  size: number
  created_at: number
  updated_at: number
  status: number // 分享状态：0=正常，1=已取消，2=已过期
}

// 我的分享页响应
export interface MySharePageResp {
  message: string // 同步消息，如 "Share data synchronized successfully"
  sync_complete: boolean // 同步是否完成
  total_pages: number // 总页数
  total_synced: number // 已同步的项目数量
}

// 分页信息
export interface PaginationInfo {
  page: number
  size: number
  total: number
  totalPages: number
}
