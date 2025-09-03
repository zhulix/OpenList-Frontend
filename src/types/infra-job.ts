// Infra Job 定时任务相关类型定义

export interface InfraJob {
  id: number
  job_name: string
  job_key: string
  job_type: string
  description: string
  cron_expression: string
  interval_seconds?: number
  status: InfraJobStatus
  max_retry_count: number
  share_url?: string // 分享链接（仅用于 share_monitor 类型）
  password?: string // 提取码（仅用于 share_monitor 类型）
  config: any // 通用配置，根据job_type动态解析
  next_run_time?: string
  last_run_time?: string
  total_run_count: number
  success_count: number
  fail_count: number
  created_at: string
  updated_at: string
}

export enum InfraJobStatus {
  ENABLED = "enabled",
  DISABLED = "disabled",
  PAUSED = "paused",
}

export interface InfraJobLog {
  id: number
  job_id: number
  job_name: string
  job_key: string
  job_type: string
  execution_id: string
  trigger_type: string
  status: InfraJobLogStatus
  start_time: string
  end_time?: string
  duration_ms?: number
  message: string
  checked_shares: number
  found_new_files: number
  transferred_files: number
  failed_files: number
  result_detail?: any
  created_at: string
}

export enum InfraJobLogStatus {
  RUNNING = "running",
  SUCCESS = "success",
  FAILED = "failed",
  TIMEOUT = "timeout",
  CANCELLED = "cancelled",
}

export interface MonitorConfig {
  share_url: string
  password?: string
  share_dir_path?: string // 分享源目录路径
  share_dir_id?: string // 分享源目录ID
  target_path: string
  target_req_path: string
  target_dir_id: string
  auto_transfer: boolean
  only_new_files: boolean
  file_extensions: string[]
  min_file_size: number
  max_file_size: number
}

export interface ShareMonitorTarget {
  share_url: string
  password: string
  last_checksum: string
  last_check: Date | null // 使用 Date 类型表示最后检查时间
  file_snapshot: Record<string, string>
}

// 通用任务配置类型
export type JobConfig = MonitorConfig

export interface JobManagerStatus {
  status: string
  running_jobs_count: number
  running_jobs: JobInfo[]
  supported_job_types: string[]
}

export interface JobInfo {
  job_id: number
  entry_id: number
  next_run: string
  prev_run: string
}

// API 请求/响应类型
export interface CreateJobRequest {
  job_name: string
  job_key: string
  job_type: string
  description: string
  cron_expression?: string
  interval_seconds?: number
  config: any // 通用配置，根据job_type动态设置
}

export interface UpdateJobRequest {
  job_name?: string
  description?: string
  cron_expression?: string
  interval_seconds?: number
  config?: any // 通用配置，根据job_type动态设置
  status?: InfraJobStatus
}

export interface JobListResponse {
  items: InfraJob[]
  total: number
  page: number
  page_size: number
}

export interface JobLogListResponse {
  items: InfraJobLog[]
  total: number
  page: number
  page_size: number
}

export interface JobListParams {
  page?: number
  page_size?: number
  status?: string
  job_type?: string
  keyword?: string
}

export interface JobLogListParams {
  page?: number
  page_size?: number
  job_id?: number
  status?: string
  keyword?: string
}

// 表单相关类型
export interface JobFormData {
  job_name: string
  job_key: string
  job_type: string
  description: string
  schedule_type: "cron" | "interval"
  cron_expression: string
  interval_seconds: number
  config: any // 通用配置，根据job_type动态设置
}

export interface JobFormErrors {
  job_name?: string
  job_key?: string
  job_type?: string
  cron_expression?: string
  interval_seconds?: string
  config?: any // 通用配置错误，根据job_type动态设置
}

// 监控结果类型
export interface MonitorResult {
  status: InfraJobLogStatus
  message: string
  checked_shares: number
  found_new_files: number
  transferred_files: number
  failed_files: number
  new_files: NewFileInfo[]
  errors: string[]
}

export interface NewFileInfo {
  share_url: string
  file_name: string
  file_size: number
  file_path: string
}

// 任务类型配置
export interface JobTypeConfig {
  type: string
  name: string
  description: string
  icon: string
  configSchema?: any
}

// 分页组件参数
export interface PaginationProps {
  current: number
  total: number
  pageSize: number
  onChange: (page: number, pageSize: number) => void
  showSizeChanger?: boolean
  showQuickJumper?: boolean
  showTotal?: boolean
}

// 搜索过滤器
export interface JobSearchFilters {
  keyword?: string
  status?: InfraJobStatus
  job_type?: string
  date_range?: [string, string]
}

export interface JobLogSearchFilters {
  keyword?: string
  status?: InfraJobLogStatus
  job_id?: number
  date_range?: [string, string]
}
