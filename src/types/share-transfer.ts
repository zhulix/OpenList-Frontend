// 分享转存相关的类型定义

export interface ShareTransferTask {
  id: number
  task_id: string
  status: "pending" | "completed" | "failed"
  title: string
  description?: string
  share_url: string
  driver_type: string
  target_path: string
  progress: number
  message?: string
  error_msg?: string
  total_files: number
  transferred_files: number
  failed_files: number
  total_size: number
  transferred_size: number
  created_at: string
  updated_at: string
}

export interface BatchTransferRequest {
  links: Array<{
    url: string
    title?: string
  }>
  target: {
    req_path: string
    save_path: string
    dir_id: string
  }
  options?: {
    max_concurrent?: number
  }
}

export interface BatchTransferResponse {
  batch_id: string
  task_ids: string[]
  total: number
  message: string
}

export interface ShareTransferTaskListResponse {
  items: ShareTransferTask[]
  total: number
  page: number
  page_size: number
}

export interface ParsedShareLink {
  url: string
  title?: string
  driver_type: "quark" | "baidu" | "pikpak" | "unknown"
  is_valid?: boolean
}

export interface DirectorySelection {
  path: string
  id: string
  req_path: string
  name: string
  storage?: {
    id: number
    driver: string
    mount_path: string
    remark: string
  }
}
