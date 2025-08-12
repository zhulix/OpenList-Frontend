import { CancelToken } from "axios"
import { r } from "./request"
import { PResp } from "~/types"

// Share Task interfaces
export interface ShareTaskItem {
  task_id: string
  title: string
  description?: string
  status: "pending" | "running" | "completed" | "failed" | "cancelled"
  progress: number
  message?: string
  error_msg?: string
  fid_list?: string[]
  created_at: string
  updated_at: string
  created_shares?: string[]
  failed_files?: Array<{
    file_id: string
    error: string
  }>
}

export interface ShareTaskListResponse {
  items: ShareTaskItem[]
  total: number
  page: number
  page_size: number
}

// Get share tasks list
export const getShareTasksList = (
  params: {
    page?: number
    page_size?: number
    status?: string
  } = {},
  cancelToken?: CancelToken,
): Promise<PResp<ShareTaskListResponse>> => {
  return r.get("/share-tasks", {
    params: params,
    cancelToken: cancelToken,
  })
}

// Execute a single share task
export const executeShareTask = (
  taskId: string,
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post(
    `/share-tasks/${taskId}/execute`,
    {},
    {
      cancelToken: cancelToken,
    },
  )
}

// Execute all pending share tasks
export const executeAllPendingShareTasks = (
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post(
    "/share-tasks/execute-pending",
    {},
    {
      cancelToken: cancelToken,
    },
  )
}

// Cancel a share task
export const cancelShareTask = (
  taskId: string,
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post(
    `/share-tasks/${taskId}/cancel`,
    {},
    {
      cancelToken: cancelToken,
    },
  )
}

// Delete a share task
export const deleteShareTask = (
  taskId: string,
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.delete(`/share-tasks/${taskId}`, {
    cancelToken: cancelToken,
  })
}

// Get share task detail
export const getShareTaskDetail = (
  taskId: string,
  cancelToken?: CancelToken,
): Promise<PResp<ShareTaskItem>> => {
  return r.get(`/share-tasks/${taskId}`, {
    cancelToken: cancelToken,
  })
}

// Clear completed share tasks
export const clearCompletedShareTasks = (
  cancelToken?: CancelToken,
): Promise<PResp<any>> => {
  return r.post(
    "/share-tasks/clear-completed",
    {},
    {
      cancelToken: cancelToken,
    },
  )
}
