import { Component, JSX } from "solid-js"
import {
  Badge,
  Progress,
  VStack,
  HStack,
  Text,
  IconButton,
  Tooltip,
  Box,
} from "@hope-ui/solid"
import {
  BsPlay,
  BsStop,
  BsTrash,
  BsEye,
  BsCheckCircle,
  BsXCircle,
  BsClock,
  BsArrowClockwise,
} from "solid-icons/bs"
import { ShareTaskItem as ApiShareTaskItem } from "~/utils/share-task-api"

// Re-export the ShareTaskItem type for consistency
export type ShareTaskItem = ApiShareTaskItem

// Share task status type
export type ShareTaskStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled"

// Props for status badge component
interface StatusBadgeProps {
  status: ShareTaskStatus
  size?: "sm" | "md" | "lg"
}

// Status badge component
export const ShareTaskStatusBadge: Component<StatusBadgeProps> = (props) => {
  const getStatusBadgeColor = (status: ShareTaskStatus) => {
    switch (status) {
      case "pending":
        return "warning"
      case "running":
        return "info"
      case "completed":
        return "success"
      case "failed":
        return "danger"
      case "cancelled":
        return "neutral"
      default:
        return "neutral"
    }
  }

  const getStatusText = (status: ShareTaskStatus) => {
    switch (status) {
      case "pending":
        return "待处理"
      case "running":
        return "执行中"
      case "completed":
        return "已完成"
      case "failed":
        return "失败"
      case "cancelled":
        return "已取消"
      default:
        return status
    }
  }

  const getStatusIcon = (status: ShareTaskStatus): JSX.Element => {
    switch (status) {
      case "pending":
        return <BsClock />
      case "running":
        return <BsArrowClockwise />
      case "completed":
        return <BsCheckCircle />
      case "failed":
        return <BsXCircle />
      case "cancelled":
        return <BsStop />
      default:
        return <BsClock />
    }
  }

  return (
    <Badge
      colorScheme={getStatusBadgeColor(props.status)}
      size={props.size || "md"}
    >
      <HStack spacing="$1">
        {getStatusIcon(props.status)}
        <Text>{getStatusText(props.status)}</Text>
      </HStack>
    </Badge>
  )
}

// Props for progress component
interface TaskProgressProps {
  progress: number
  status: ShareTaskStatus
  message?: string
  showPercentage?: boolean
  size?: "sm" | "md" | "lg"
}

// Task progress component
export const ShareTaskProgress: Component<TaskProgressProps> = (props) => {
  const getProgressColor = (status: ShareTaskStatus) => {
    switch (status) {
      case "running":
        return "info"
      case "completed":
        return "success"
      case "failed":
        return "danger"
      default:
        return "neutral"
    }
  }

  return (
    <VStack alignItems="start" spacing="$1" w="$full">
      <Progress
        value={props.progress}
        size={props.size || "sm"}
        w="$full"
        colorScheme={getProgressColor(props.status)}
      />
      {props.showPercentage !== false && (
        <Text fontSize="$xs" color="$neutral11">
          {props.progress}%
        </Text>
      )}
      {props.message && (
        <Text fontSize="$xs" color="$neutral11" noOfLines={2}>
          {props.message}
        </Text>
      )}
    </VStack>
  )
}

// Props for action buttons component
interface TaskActionButtonsProps {
  task: ShareTaskItem
  executing?: boolean
  onExecute?: (taskId: string) => void
  onCancel?: (taskId: string) => void
  onDelete?: (taskId: string) => void
  onViewDetail?: (task: ShareTaskItem) => void
  size?: "sm" | "md" | "lg"
}

// Task action buttons component
export const ShareTaskActionButtons: Component<TaskActionButtonsProps> = (
  props,
) => {
  return (
    <HStack spacing="$1">
      <Tooltip label="查看详情">
        <IconButton
          aria-label="查看详情"
          icon={<BsEye />}
          size={props.size || "sm"}
          variant="ghost"
          onClick={() => props.onViewDetail?.(props.task)}
        />
      </Tooltip>

      {props.task.status === "pending" && (
        <Tooltip label="执行任务">
          <IconButton
            aria-label="执行任务"
            icon={<BsPlay />}
            size={props.size || "sm"}
            variant="ghost"
            colorScheme="success"
            loading={props.executing}
            onClick={() => props.onExecute?.(props.task.task_id)}
          />
        </Tooltip>
      )}

      {props.task.status === "pending" && (
        <Tooltip label="取消任务">
          <IconButton
            aria-label="取消任务"
            icon={<BsStop />}
            size={props.size || "sm"}
            variant="ghost"
            colorScheme="warning"
            onClick={() => props.onCancel?.(props.task.task_id)}
          />
        </Tooltip>
      )}

      {props.task.status !== "running" && (
        <Tooltip label="删除任务">
          <IconButton
            aria-label="删除任务"
            icon={<BsTrash />}
            size={props.size || "sm"}
            variant="ghost"
            colorScheme="danger"
            onClick={() => props.onDelete?.(props.task.task_id)}
          />
        </Tooltip>
      )}
    </HStack>
  )
}

// Props for task summary component
interface TaskSummaryProps {
  task: ShareTaskItem
  compact?: boolean
}

// Task summary component
export const ShareTaskSummary: Component<TaskSummaryProps> = (props) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const getDuration = (startedAt?: string, completedAt?: string) => {
    if (!startedAt) return null

    const start = new Date(startedAt)
    const end = completedAt ? new Date(completedAt) : new Date()
    const duration = Math.floor((end.getTime() - start.getTime()) / 1000)

    if (duration < 60) return `${duration}秒`
    if (duration < 3600) return `${Math.floor(duration / 60)}分钟`
    return `${Math.floor(duration / 3600)}小时`
  }

  return (
    <VStack alignItems="start" spacing={props.compact ? "$1" : "$2"}>
      <HStack spacing="$2" alignItems="center">
        <Text fontWeight="bold" fontSize={props.compact ? "$sm" : "$md"}>
          {props.task.title}
        </Text>
        <ShareTaskStatusBadge
          status={props.task.status}
          size={props.compact ? "sm" : "md"}
        />
      </HStack>

      {props.task.description && !props.compact && (
        <Text fontSize="$sm" color="$neutral11" noOfLines={2}>
          {props.task.description}
        </Text>
      )}

      <ShareTaskProgress
        progress={props.task.progress}
        status={props.task.status}
        message={props.task.message}
        size={props.compact ? "sm" : "md"}
      />

      <HStack spacing="$4" fontSize="$xs" color="$neutral11">
        <Text>文件: {props.task.fid_list.length}</Text>
        {props.task.created_shares.length > 0 && (
          <Text>已创建: {props.task.created_shares.length}</Text>
        )}
        {props.task.failed_files.length > 0 && (
          <Text color="$danger9">失败: {props.task.failed_files.length}</Text>
        )}
        <Text>创建: {formatDate(props.task.created_at)}</Text>
        {props.task.started_at && (
          <Text>
            耗时: {getDuration(props.task.started_at, props.task.completed_at)}
          </Text>
        )}
      </HStack>

      {props.task.error_msg && (
        <Box
          p="$2"
          bg="$danger2"
          border="1px solid $danger6"
          rounded="$md"
          w="$full"
        >
          <Text
            fontSize="$xs"
            color="$danger11"
            noOfLines={props.compact ? 1 : 3}
          >
            {props.task.error_msg}
          </Text>
        </Box>
      )}
    </VStack>
  )
}

// Utility functions for task management
export const shareTaskUtils = {
  // Get status priority for sorting
  getStatusPriority: (status: ShareTaskStatus): number => {
    switch (status) {
      case "running":
        return 1
      case "pending":
        return 2
      case "failed":
        return 3
      case "completed":
        return 4
      case "cancelled":
        return 5
      default:
        return 6
    }
  },

  // Check if task can be executed
  canExecute: (task: ShareTaskItem): boolean => {
    return task.status === "pending"
  },

  // Check if task can be cancelled
  canCancel: (task: ShareTaskItem): boolean => {
    return task.status === "pending"
  },

  // Check if task can be deleted
  canDelete: (task: ShareTaskItem): boolean => {
    return task.status !== "running"
  },

  // Get task completion rate
  getCompletionRate: (tasks: ShareTaskItem[]): number => {
    if (tasks.length === 0) return 0
    const completed = tasks.filter((t) => t.status === "completed").length
    return Math.round((completed / tasks.length) * 100)
  },

  // Get task statistics
  getTaskStatistics: (tasks: ShareTaskItem[]) => {
    const stats = {
      total: tasks.length,
      pending: 0,
      running: 0,
      completed: 0,
      failed: 0,
      cancelled: 0,
    }

    tasks.forEach((task) => {
      stats[task.status]++
    })

    return stats
  },
}
