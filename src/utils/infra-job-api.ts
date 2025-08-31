import { CancelToken } from "axios"
import { r } from "~/utils"
import {
  InfraJob,
  InfraJobLog,
  CreateJobRequest,
  UpdateJobRequest,
  JobListResponse,
  JobLogListResponse,
  JobListParams,
  JobLogListParams,
  JobManagerStatus,
} from "~/types/infra-job"
import { PResp } from "~/types"

// 任务管理 API

/**
 * 获取任务列表
 */
export const getJobList = (
  params: JobListParams = {},
  cancelToken?: CancelToken,
): PResp<JobListResponse> => {
  const searchParams = new URLSearchParams()

  if (params.page) searchParams.append("page", params.page.toString())
  if (params.page_size)
    searchParams.append("page_size", params.page_size.toString())
  if (params.status) searchParams.append("status", params.status)
  if (params.job_type) searchParams.append("job_type", params.job_type)
  if (params.keyword) searchParams.append("keyword", params.keyword)

  return r.get(`/job/list?${searchParams.toString()}`, {
    cancelToken: cancelToken,
  })
}

/**
 * 获取单个任务详情
 */
export const getJob = (
  id: number,
  cancelToken?: CancelToken,
): PResp<InfraJob> => {
  return r.get(`/job/${id}`, {
    cancelToken: cancelToken,
  })
}

/**
 * 创建任务
 */
export const createJob = (
  data: CreateJobRequest,
  cancelToken?: CancelToken,
): PResp<InfraJob> => {
  return r.post("/job/create", data, {
    cancelToken: cancelToken,
  })
}

/**
 * 更新任务
 */
export const updateJob = (
  id: number,
  data: UpdateJobRequest,
  cancelToken?: CancelToken,
): PResp<InfraJob> => {
  return r.post(`/job/${id}/update`, data, {
    cancelToken: cancelToken,
  })
}

/**
 * 删除任务
 */
export const deleteJob = (
  id: number,
  cancelToken?: CancelToken,
): PResp<any> => {
  return r.post(
    `/job/${id}/delete`,
    {},
    {
      cancelToken: cancelToken,
    },
  )
}

/**
 * 立即执行任务
 */
export const executeJob = (
  id: number,
  cancelToken?: CancelToken,
): PResp<any> => {
  return r.post(
    `/job/${id}/execute`,
    {},
    {
      cancelToken: cancelToken,
    },
  )
}

// 任务日志 API

/**
 * 获取任务执行日志列表
 */
export const getJobLogList = (
  params: JobLogListParams = {},
  cancelToken?: CancelToken,
): PResp<JobLogListResponse> => {
  const searchParams = new URLSearchParams()

  if (params.page) searchParams.append("page", params.page.toString())
  if (params.page_size)
    searchParams.append("page_size", params.page_size.toString())
  if (params.job_id) searchParams.append("job_id", params.job_id.toString())
  if (params.status) searchParams.append("status", params.status)
  if (params.keyword) searchParams.append("keyword", params.keyword)

  return r.get(`/job/logs?${searchParams.toString()}`, {
    cancelToken: cancelToken,
  })
}

/**
 * 获取单个任务执行日志详情
 */
export const getJobLog = (
  executionId: string,
  cancelToken?: CancelToken,
): PResp<InfraJobLog> => {
  return r.get(`/job/logs/${executionId}`, {
    cancelToken: cancelToken,
  })
}

// 系统管理 API

/**
 * 获取任务管理器状态
 */
export const getJobManagerStatus = (
  cancelToken?: CancelToken,
): PResp<JobManagerStatus> => {
  return r.get("/job/manager/status", {
    cancelToken: cancelToken,
  })
}

/**
 * 获取支持的任务类型
 */
export const getSupportedJobTypes = (
  cancelToken?: CancelToken,
): PResp<{ job_types: string[]; count: number }> => {
  return r.get("/job/types", {
    cancelToken: cancelToken,
  })
}

// 工具函数

/**
 * 格式化任务状态
 */
export const formatJobStatus = (status: string) => {
  const statusMap: Record<string, { text: string; color: string }> = {
    enabled: { text: "启用", color: "success" },
    disabled: { text: "禁用", color: "neutral" },
    paused: { text: "暂停", color: "warning" },
  }
  return statusMap[status] || { text: status, color: "neutral" }
}

/**
 * 格式化日志状态
 */
export const formatLogStatus = (status: string) => {
  const statusMap: Record<string, { text: string; color: string }> = {
    running: { text: "运行中", color: "info" },
    success: { text: "成功", color: "success" },
    failed: { text: "失败", color: "danger" },
    timeout: { text: "超时", color: "warning" },
    cancelled: { text: "已取消", color: "neutral" },
  }
  return statusMap[status] || { text: status, color: "neutral" }
}

/**
 * 格式化任务类型
 */
export const formatJobType = (type: string) => {
  const typeMap: Record<string, string> = {
    share_monitor: "分享监控",
    cleanup: "清理任务",
    sync: "同步任务",
  }
  return typeMap[type] || type
}

/**
 * 格式化执行时长
 */
export const formatDuration = (durationMs?: number) => {
  if (!durationMs) return "-"

  const seconds = Math.floor(durationMs / 1000)
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)

  if (hours > 0) {
    return `${hours}小时${minutes % 60}分${seconds % 60}秒`
  } else if (minutes > 0) {
    return `${minutes}分${seconds % 60}秒`
  } else {
    return `${seconds}秒`
  }
}

/**
 * 格式化文件大小
 */
export const formatFileSize = (bytes: number) => {
  if (bytes === 0) return "0 B"

  const k = 1024
  const sizes = ["B", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
}

/**
 * 验证 Cron 表达式
 */
export const validateCronExpression = (expression: string): boolean => {
  if (!expression.trim()) return false

  // 简单的 Cron 表达式验证（支持秒级）
  const parts = expression.trim().split(/\s+/)
  if (parts.length !== 6) return false

  // 这里可以添加更详细的验证逻辑
  return true
}

/**
 * 生成任务 Key
 */
export const generateJobKey = (jobName: string, jobType: string): string => {
  const timestamp = Date.now()
  const cleanName = jobName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, "_")
  return `${jobType}_${cleanName}_${timestamp}`
}

/**
 * 解析 Cron 表达式为人类可读格式
 */
export const parseCronExpression = (expression: string): string => {
  if (!expression) return ""

  // 简单的 Cron 表达式解析
  const parts = expression.split(/\s+/)
  if (parts.length !== 6) return expression

  const [_second, _minute, _hour, _day, _month, _weekday] = parts

  // 常见模式识别
  if (expression === "0 */30 * * * *") return "每30分钟执行一次"
  if (expression === "0 0 * * * *") return "每小时执行一次"
  if (expression === "0 0 2 * * *") return "每天凌晨2点执行"
  if (expression === "0 0 0 * * 1") return "每周一凌晨执行"

  return expression
}

/**
 * 获取下次执行时间的友好显示
 */
export const getNextRunTimeDisplay = (nextRunTime?: string): string => {
  if (!nextRunTime) return "未设置"

  const now = new Date()
  const next = new Date(nextRunTime)
  const diff = next.getTime() - now.getTime()

  if (diff < 0) return "已过期"

  const minutes = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)

  if (days > 0) {
    return `${days}天后`
  } else if (hours > 0) {
    return `${hours}小时后`
  } else if (minutes > 0) {
    return `${minutes}分钟后`
  } else {
    return "即将执行"
  }
}
