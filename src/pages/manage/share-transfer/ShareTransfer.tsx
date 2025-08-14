import { Component, createSignal, createEffect, For, Show } from "solid-js"
import {
  VStack,
  HStack,
  Box,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Text,
  Badge,
  IconButton,
  useColorModeValue,
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Select,
  SelectTrigger,
  SelectPlaceholder,
  SelectValue,
  SelectContent,
  SelectListbox,
  SelectOption,
  SelectOptionText,
  SelectOptionIndicator,
  Progress,
  createDisclosure,
  Tooltip,
} from "@hope-ui/solid"
import { BsPlay, BsTrash, BsEye } from "solid-icons/bs"
import { RiSystemRefreshLine } from "solid-icons/ri"

import { notify } from "~/utils"
import { hasManageStorageSelected } from "~/utils/managePathUtils"
import { getDriverIcon, getDriverName } from "~/utils/manageStorageUtils"
import {
  navigateToTargetPath,
  parseTargetPath,
} from "~/utils/shareTransferNavigation"
import { ClickablePath } from "~/components/ClickablePath"
import {
  getShareTransferTasks,
  executePendingTransferTasks,
  deleteShareTransferTask,
} from "~/utils/share-transfer-api"
import { ShareTransferTask } from "~/types/share-transfer"
import { TransferTaskDetail } from "./TransferTaskDetail"
import { ShareTransferOperationsToolbar } from "./ShareTransferOperationsToolbar"

const ShareTransfer: Component = () => {
  const cardBg = useColorModeValue("white", "$neutral3")

  // 状态管理
  const [transferTasks, setTransferTasks] = createSignal<ShareTransferTask[]>(
    [],
  )
  const [loading, setLoading] = createSignal(false)
  const [executing, setExecuting] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)

  // 分页状态
  const [currentPage, setCurrentPage] = createSignal(1)
  const [pageSize] = createSignal(20)
  const [totalItems, setTotalItems] = createSignal(0)

  // 过滤状态
  const [statusFilter, setStatusFilter] = createSignal("")

  // 模态框状态
  const {
    isOpen: isDetailModalOpen,
    onOpen: onDetailModalOpen,
    onClose: onDetailModalClose,
  } = createDisclosure()
  const [selectedTask, setSelectedTask] =
    createSignal<ShareTransferTask | null>(null)

  // 执行转存任务
  const handleExecuteTasks = async () => {
    setExecuting(true)
    try {
      const response = await executePendingTransferTasks()
      if (response.code === 200) {
        notify.success("转存任务执行已启动")
        await loadTransferTasks()
      } else {
        throw new Error(response.message)
      }
    } catch (err: any) {
      notify.error(err.message || "执行转存任务失败")
    } finally {
      setExecuting(false)
    }
  }

  // 加载转存任务列表
  const loadTransferTasks = async () => {
    setLoading(true)
    try {
      const response = await getShareTransferTasks({
        status: statusFilter() || undefined,
        page: currentPage(),
        page_size: pageSize(),
      })

      if (response.code === 200) {
        setTransferTasks(response.data.items)
        setTotalItems(response.data.total)
      } else {
        throw new Error(response.message)
      }
    } catch (err: any) {
      setError(err.message || "加载转存任务失败")
    } finally {
      setLoading(false)
    }
  }

  // 删除转存任务
  const handleDeleteTask = async (taskId: string) => {
    try {
      const response = await deleteShareTransferTask(taskId)
      if (response.code === 200) {
        notify.success("转存任务已删除")
        await loadTransferTasks()
      } else {
        throw new Error(response.message)
      }
    } catch (err: any) {
      notify.error(err.message || "删除转存任务失败")
    }
  }

  // 处理目标路径点击导航
  const handleTargetPathClick = async (targetPath: string) => {
    const parsed = parseTargetPath(targetPath)

    if (!parsed.isValid) {
      notify.error("无效的目标路径")
      return
    }

    // 显示导航提示
    const fullPath = `/${parsed.driveAccount}${parsed.internalPath}`
    notify.info(`正在导航到: ${fullPath}`)

    // 执行导航
    await navigateToTargetPath(targetPath)
  }

  // 查看任务详情
  const handleViewTaskDetail = (task: ShareTransferTask) => {
    setSelectedTask(task)
    onDetailModalOpen()
  }

  // 获取状态颜色
  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "warning"
      case "completed":
        return "success"
      case "failed":
        return "danger"
      default:
        return "neutral"
    }
  }

  // 获取状态文本
  const getStatusText = (status: string) => {
    switch (status) {
      case "pending":
        return "等待中"
      case "completed":
        return "已完成"
      case "failed":
        return "失败"
      default:
        return status
    }
  }

  // 初始化加载
  createEffect(() => {
    loadTransferTasks()
  })

  // 状态过滤变化时重新加载
  createEffect(() => {
    statusFilter()
    setCurrentPage(1)
    loadTransferTasks()
  })

  // 分页变化时重新加载
  createEffect(() => {
    currentPage()
    loadTransferTasks()
  })

  return (
    <VStack spacing="$2" alignItems="start" w="$full">
      {/* 错误提示 */}
      <Show when={error()}>
        <Alert status="danger">
          <AlertIcon />
          <AlertTitle>错误</AlertTitle>
          <AlertDescription>{error()}</AlertDescription>
        </Alert>
      </Show>

      {/* 存储选择提示 */}
      <Show when={!hasManageStorageSelected()}>
        <Alert status="warning">
          <AlertIcon />
          <AlertTitle>提示</AlertTitle>
          <AlertDescription>
            请先在文件管理页面选择存储，然后再使用批量转存功能
          </AlertDescription>
        </Alert>
      </Show>

      {/* 批量转存操作工具栏 */}
      <ShareTransferOperationsToolbar onTasksCreated={loadTransferTasks} />

      {/* 任务管理区域 */}
      <VStack spacing="$2" alignItems="stretch" w="$full">
        <HStack spacing="$2" justifyContent="space-between" alignItems="center">
          <HStack spacing="$2">
            <Text fontSize="$lg" fontWeight="$semibold">
              转存任务
            </Text>
            <Badge colorScheme="info">{totalItems()}</Badge>
          </HStack>
        </HStack>

        {/* 操作工具栏 */}
        <Box class="manage-toolbar" w="$full">
          <HStack
            class="manage-toolbar-content"
            w="$full"
            alignItems="center"
            p={{ "@initial": "$2", "@sm": "$3" }}
            bgColor="$neutral1"
            rounded="$lg"
            spacing={{ "@initial": "$2", "@sm": "$3" }}
            border="1px solid $neutral4"
            flexWrap="wrap"
            gap="$2"
          >
            {/* 状态筛选 */}
            <HStack spacing="$2" alignItems="center" flexShrink={0}>
              <Text
                fontSize="$sm"
                color="$neutral11"
                style={{ "white-space": "nowrap" }}
              >
                状态筛选:
              </Text>
              <Box minW="120px">
                <Select
                  value={statusFilter()}
                  onChange={setStatusFilter}
                  size="sm"
                >
                  <SelectTrigger>
                    <SelectPlaceholder>全部状态</SelectPlaceholder>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectListbox>
                      <SelectOption value="">
                        <SelectOptionText>全部</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <SelectOption value="pending">
                        <SelectOptionText>等待中</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <SelectOption value="completed">
                        <SelectOptionText>已完成</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <SelectOption value="failed">
                        <SelectOptionText>失败</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    </SelectListbox>
                  </SelectContent>
                </Select>
              </Box>
            </HStack>

            {/* 操作按钮 */}
            <HStack spacing="$2" alignItems="center">
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<RiSystemRefreshLine />}
                onClick={loadTransferTasks}
                loading={loading()}
                colorScheme="neutral"
                _hover={{
                  backgroundColor: "$neutral4",
                }}
              >
                <Text fontSize="$sm">刷新</Text>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={<BsPlay />}
                onClick={handleExecuteTasks}
                loading={executing()}
                colorScheme="success"
                _hover={{
                  backgroundColor: "$success4",
                }}
              >
                <Text fontSize="$sm">执行任务</Text>
              </Button>
            </HStack>
          </HStack>
        </Box>
      </VStack>

      {/* 任务列表 */}
      <Box
        bg={cardBg()}
        borderRadius="$md"
        borderWidth="1px"
        borderColor="$neutral7"
        w="$full"
        overflowX="auto"
      >
        <Show
          when={!loading()}
          fallback={
            <Box textAlign="center" py="$8">
              <Spinner size="lg" />
              <Text mt="$2">加载中...</Text>
            </Box>
          }
        >
          <Show
            when={transferTasks().length > 0}
            fallback={
              <Box textAlign="center" py="$8">
                <Text color="$neutral11">暂无转存任务</Text>
              </Box>
            }
          >
            <Table style={{ "min-width": "1000px" }}>
              <Thead>
                <Tr>
                  <Th width="15%">驱动账号</Th>
                  <Th width="35%">分享链接</Th>
                  <Th width="20%">目标路径</Th>
                  <Th width="8%">状态</Th>
                  <Th width="8%">进度</Th>
                  <Th width="10%">创建时间</Th>
                  <Th width="4%">操作</Th>
                </Tr>
              </Thead>
              <Tbody>
                <For each={transferTasks()}>
                  {(task) => (
                    <Tr>
                      <Td>
                        <HStack spacing="$1" alignItems="center">
                          {getDriverIcon(task.driver_type)}
                          <Text fontSize="$sm">
                            {getDriverName(task.driver_type)}
                          </Text>
                          <Text fontSize="$xs" color="$neutral11">
                            -
                          </Text>
                          {(() => {
                            const parsed = parseTargetPath(task.target_path)
                            return parsed.isValid ? (
                              <Text fontSize="$xs" color="$neutral11">
                                {parsed.driveAccount}
                              </Text>
                            ) : (
                              <Text fontSize="$xs" color="$neutral11">
                                未知账号
                              </Text>
                            )
                          })()}
                        </HStack>
                      </Td>
                      <Td>
                        <Text
                          fontSize="$xs"
                          color="$neutral11"
                          style={{
                            "word-break": "break-all",
                            "white-space": "normal",
                            "line-height": "1.3",
                          }}
                        >
                          {task.share_url}
                        </Text>
                      </Td>
                      <Td>
                        {(() => {
                          const parsed = parseTargetPath(task.target_path)
                          return (
                            <VStack
                              spacing="$1"
                              alignItems="start"
                              maxW="120px"
                            >
                              <Show
                                when={parsed.isValid}
                                fallback={
                                  <Text fontSize="$sm" color="$neutral11">
                                    {task.target_path}
                                  </Text>
                                }
                              >
                                <ClickablePath
                                  path={parsed.internalPath}
                                  onNavigate={() =>
                                    handleTargetPathClick(task.target_path)
                                  }
                                  maxLines={2}
                                />
                              </Show>
                            </VStack>
                          )
                        })()}
                      </Td>
                      <Td>
                        <Badge colorScheme={getStatusColor(task.status)}>
                          {getStatusText(task.status)}
                        </Badge>
                      </Td>
                      <Td>
                        <Show
                          when={task.status === "pending" && task.progress > 0}
                          fallback={
                            <Text fontSize="$sm">
                              {task.status === "completed"
                                ? "100%"
                                : task.status === "failed"
                                  ? "失败"
                                  : "-"}
                            </Text>
                          }
                        >
                          <VStack spacing="$1" alignItems="stretch" w="60px">
                            <Progress value={task.progress} size="sm" />
                            <Text fontSize="$xs" textAlign="center">
                              {task.progress}%
                            </Text>
                          </VStack>
                        </Show>
                      </Td>
                      <Td>
                        <Text fontSize="$sm">
                          {new Date(task.created_at).toLocaleDateString()}
                        </Text>
                      </Td>
                      <Td>
                        <HStack spacing="$1">
                          <Tooltip label="查看详情">
                            <IconButton
                              aria-label="查看详情"
                              icon={<BsEye />}
                              size="sm"
                              variant="ghost"
                              onClick={() => handleViewTaskDetail(task)}
                            />
                          </Tooltip>
                          <Tooltip label="删除任务">
                            <IconButton
                              aria-label="删除任务"
                              icon={<BsTrash />}
                              size="sm"
                              variant="ghost"
                              colorScheme="danger"
                              onClick={() => handleDeleteTask(task.task_id)}
                            />
                          </Tooltip>
                        </HStack>
                      </Td>
                    </Tr>
                  )}
                </For>
              </Tbody>
            </Table>
          </Show>
        </Show>
      </Box>

      {/* 分页 */}
      <Show when={totalItems() > pageSize()}>
        <HStack spacing="$2" justifyContent="center" wrap="wrap">
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage() === 1}
            onClick={() => setCurrentPage(currentPage() - 1)}
          >
            上一页
          </Button>
          <Text fontSize="$sm">
            第 {currentPage()} 页，共 {Math.ceil(totalItems() / pageSize())} 页
          </Text>
          <Button
            size="sm"
            variant="outline"
            disabled={currentPage() >= Math.ceil(totalItems() / pageSize())}
            onClick={() => setCurrentPage(currentPage() + 1)}
          >
            下一页
          </Button>
        </HStack>
      </Show>

      {/* 任务详情模态框 */}
      <Show when={selectedTask()}>
        <TransferTaskDetail
          isOpen={isDetailModalOpen()}
          onClose={onDetailModalClose}
          task={selectedTask()!}
          onRefresh={loadTransferTasks}
        />
      </Show>
    </VStack>
  )
}

export default ShareTransfer
