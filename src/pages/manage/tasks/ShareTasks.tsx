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
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  createDisclosure,
  Select,
  SelectTrigger,
  SelectPlaceholder,
  SelectValue,
  SelectContent,
  SelectListbox,
  SelectOption,
  SelectOptionText,
  SelectOptionIndicator,
  Grid,
  GridItem,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Heading,
} from "@hope-ui/solid"
import { BsPlay, BsTrash } from "solid-icons/bs"
import { RiSystemRefreshLine } from "solid-icons/ri"
import { useManageTitle } from "~/hooks"
import { notify } from "~/utils"
import { Paginator } from "~/components"
import {
  getShareTasksList,
  executeShareTask,
  executeAllPendingShareTasks,
  cancelShareTask,
  deleteShareTask,
  clearCompletedShareTasks,
  ShareTaskItem,
} from "~/utils/share-task-api"
import {
  ShareTaskStatusBadge,
  ShareTaskProgress,
  ShareTaskActionButtons,
} from "./ShareTaskUtils"

const ShareTasks: Component = () => {
  useManageTitle("manage.sidemenu.share_tasks")

  const [shareTaskItems, setShareTaskItems] = createSignal<ShareTaskItem[]>([])
  const [error, setError] = createSignal<string | null>(null)
  const [loading, setLoading] = createSignal(false)
  const [executing, setExecuting] = createSignal<Record<string, boolean>>({})

  // Search and filter states
  const [searchStatus, setSearchStatus] = createSignal("")

  // Pagination states
  const [currentPage, setCurrentPage] = createSignal(1)
  const [pageSize, setPageSize] = createSignal(20)
  const [totalItems, setTotalItems] = createSignal(0)

  const {
    isOpen: isDetailModalOpen,
    onOpen: onDetailModalOpen,
    onClose: onDetailModalClose,
  } = createDisclosure()

  const [selectedTask, setSelectedTask] = createSignal<ShareTaskItem | null>(
    null,
  )

  // Load share tasks
  const loadShareTasks = async () => {
    setLoading(true)
    setError(null)

    try {
      const params: {
        page?: number
        page_size?: number
        status?: string
      } = {
        page: currentPage(),
        page_size: pageSize(),
      }

      if (searchStatus()) {
        params.status = searchStatus()
      }

      const response = await getShareTasksList(params)
      if (response.code !== 200) {
        throw new Error(response.message || "Failed to load share tasks")
      }

      const data = response.data
      setShareTaskItems(data.items || [])
      setTotalItems(data.total || 0)
    } catch (err) {
      console.error("Failed to load share tasks:", err)
      setError(
        err instanceof Error ? err.message : "Failed to load share tasks",
      )
      notify.error("Failed to load share tasks")
    } finally {
      setLoading(false)
    }
  }

  // Execute a single task
  const executeTask = async (taskId: string) => {
    setExecuting((prev) => ({ ...prev, [taskId]: true }))

    try {
      const response = await executeShareTask(taskId)

      if (response.code !== 200) {
        throw new Error(response.message || "Failed to execute task")
      }

      notify.success("Task execution started")
      await loadShareTasks() // Refresh the list
    } catch (err) {
      console.error("Failed to execute task:", err)
      notify.error("Failed to execute task")
    } finally {
      setExecuting((prev) => ({ ...prev, [taskId]: false }))
    }
  }

  // Execute all pending tasks
  const executeAllPendingTasks = async () => {
    setLoading(true)

    try {
      const response = await executeAllPendingShareTasks()

      if (response.code !== 200) {
        throw new Error(response.message || "Failed to execute pending tasks")
      }

      notify.success("All pending tasks execution started")
      await loadShareTasks() // Refresh the list
    } catch (err) {
      console.error("Failed to execute pending tasks:", err)
      notify.error("Failed to execute pending tasks")
    } finally {
      setLoading(false)
    }
  }

  // Cancel a task
  const cancelTask = async (taskId: string) => {
    try {
      const response = await cancelShareTask(taskId)

      if (response.code !== 200) {
        throw new Error(response.message || "Failed to cancel task")
      }

      notify.success("Task cancelled")
      await loadShareTasks() // Refresh the list
    } catch (err) {
      console.error("Failed to cancel task:", err)
      notify.error("Failed to cancel task")
    }
  }

  // Delete a task
  const deleteTask = async (taskId: string) => {
    try {
      const response = await deleteShareTask(taskId)

      if (response.code !== 200) {
        throw new Error(response.message || "Failed to delete task")
      }

      notify.success("Task deleted")
      await loadShareTasks() // Refresh the list
    } catch (err) {
      console.error("Failed to delete task:", err)
      notify.error("Failed to delete task")
    }
  }

  // Clear completed tasks
  const clearCompletedTasks = async () => {
    setLoading(true)

    try {
      const response = await clearCompletedShareTasks()

      if (response.code !== 200) {
        throw new Error(response.message || "Failed to clear completed tasks")
      }

      notify.success("已完成的任务已清空")
      await loadShareTasks() // Refresh the list
    } catch (err) {
      console.error("Failed to clear completed tasks:", err)
      notify.error("Failed to clear completed tasks")
    } finally {
      setLoading(false)
    }
  }

  // Load tasks on component mount and when filters change
  createEffect(() => {
    loadShareTasks()
  })

  createEffect(() => {
    // Reload when page or filters change
    loadShareTasks()
  })

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setCurrentPage(1) // Reset to first page
  }

  const showTaskDetail = (task: ShareTaskItem) => {
    setSelectedTask(task)
    onDetailModalOpen()
  }

  return (
    <VStack w="$full" alignItems="start" spacing="$4">
      <Heading size="xl">分享任务管理</Heading>

      {/* Toolbar */}
      <HStack gap="$2" flexWrap="wrap">
        <Button
          colorScheme="accent"
          loading={loading()}
          onClick={loadShareTasks}
          leftIcon={<RiSystemRefreshLine />}
        >
          刷新
        </Button>

        <Button
          colorScheme="primary"
          loading={loading()}
          onClick={executeAllPendingTasks}
          leftIcon={<BsPlay />}
        >
          执行所有待处理任务
        </Button>

        <Button
          colorScheme="danger"
          loading={loading()}
          onClick={clearCompletedTasks}
          leftIcon={<BsTrash />}
        >
          清空已完成
        </Button>

        <Select
          value={searchStatus()}
          onChange={setSearchStatus}
          placeholder="按状态筛选"
          size="sm"
          w="200px"
        >
          <SelectTrigger>
            <SelectPlaceholder>按状态筛选</SelectPlaceholder>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectListbox>
              <SelectOption value="">全部状态</SelectOption>
              <SelectOption value="pending">
                <SelectOptionText>待处理</SelectOptionText>
                <SelectOptionIndicator />
              </SelectOption>
              <SelectOption value="running">
                <SelectOptionText>执行中</SelectOptionText>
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
              <SelectOption value="cancelled">
                <SelectOptionText>已取消</SelectOptionText>
                <SelectOptionIndicator />
              </SelectOption>
            </SelectListbox>
          </SelectContent>
        </Select>
      </HStack>

      {/* Error Alert */}
      <Show when={error()}>
        <Alert status="danger">
          <AlertIcon />
          <AlertTitle>错误</AlertTitle>
          <AlertDescription>{error()}</AlertDescription>
        </Alert>
      </Show>

      {/* Tasks Table */}
      <Box w="$full" overflowX="auto" shadow="$md" rounded="$lg">
        <Table>
          <Thead>
            <Tr>
              <Th>任务标题</Th>
              <Th>状态</Th>
              <Th>进度</Th>
              <Th>文件数量</Th>
              <Th>创建时间</Th>
              <Th>操作</Th>
            </Tr>
          </Thead>
          <Tbody>
            <Show when={loading()}>
              <Tr>
                <Td colSpan={6} textAlign="center">
                  <Spinner />
                </Td>
              </Tr>
            </Show>
            <For each={shareTaskItems()}>
              {(task) => (
                <Tr>
                  <Td>
                    <VStack alignItems="start" spacing="$1">
                      <Text fontWeight="bold">{task.title}</Text>
                      <Show when={task.description}>
                        <Text fontSize="$sm" color="$neutral11">
                          {task.description}
                        </Text>
                      </Show>
                    </VStack>
                  </Td>
                  <Td>
                    <ShareTaskStatusBadge status={task.status} />
                  </Td>
                  <Td>
                    <Box w="150px">
                      <ShareTaskProgress
                        progress={task.progress}
                        status={task.status}
                        message={task.message}
                        size="sm"
                      />
                    </Box>
                  </Td>
                  <Td>{task.fid_list?.length || 0}</Td>
                  <Td>
                    <Text fontSize="$sm">
                      {new Date(task.created_at).toLocaleString()}
                    </Text>
                  </Td>
                  <Td>
                    <ShareTaskActionButtons
                      task={task}
                      executing={executing()[task.task_id]}
                      onExecute={executeTask}
                      onCancel={cancelTask}
                      onDelete={deleteTask}
                      onViewDetail={showTaskDetail}
                    />
                  </Td>
                </Tr>
              )}
            </For>
          </Tbody>
        </Table>
      </Box>

      {/* Pagination */}
      <Paginator
        total={totalItems()}
        defaultPageSize={pageSize()}
        onChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
      />

      {/* Task Detail Modal */}
      <Modal
        opened={isDetailModalOpen()}
        onClose={onDetailModalClose}
        size="xl"
      >
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>任务详情</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Show when={selectedTask()}>
              {(task) => (
                <VStack alignItems="start" spacing="$4">
                  <Grid templateColumns="1fr 1fr" gap="$4" w="$full">
                    <GridItem>
                      <Text fontWeight="bold">任务ID:</Text>
                      <Text fontSize="$sm">{task().task_id}</Text>
                    </GridItem>
                    <GridItem>
                      <Text fontWeight="bold">状态:</Text>
                      <ShareTaskStatusBadge status={task().status} />
                    </GridItem>
                    <GridItem>
                      <Text fontWeight="bold">标题:</Text>
                      <Text fontSize="$sm">{task().title}</Text>
                    </GridItem>
                    <GridItem>
                      <Text fontWeight="bold">进度:</Text>
                      <ShareTaskProgress
                        progress={task().progress}
                        status={task().status}
                        message={task().message}
                        size="md"
                      />
                    </GridItem>
                  </Grid>

                  <Show when={task().description}>
                    <Box w="$full">
                      <Text fontWeight="bold">描述:</Text>
                      <Text fontSize="$sm">{task().description}</Text>
                    </Box>
                  </Show>

                  <Box w="$full">
                    <Text fontWeight="bold">文件列表:</Text>
                    <VStack alignItems="start" spacing="$1">
                      <For each={task().fid_list}>
                        {(fid) => (
                          <Text fontSize="$sm" fontFamily="mono">
                            {fid}
                          </Text>
                        )}
                      </For>
                    </VStack>
                  </Box>

                  <Show when={task().message}>
                    <Box w="$full">
                      <Text fontWeight="bold">当前消息:</Text>
                      <Text fontSize="$sm">{task().message}</Text>
                    </Box>
                  </Show>

                  <Show when={task().error_msg}>
                    <Box w="$full">
                      <Text fontWeight="bold" color="$danger9">
                        错误信息:
                      </Text>
                      <Text fontSize="$sm" color="$danger9">
                        {task().error_msg}
                      </Text>
                    </Box>
                  </Show>

                  <Show
                    when={
                      task().created_shares && task().created_shares.length > 0
                    }
                  >
                    <Box w="$full">
                      <Text fontWeight="bold">已创建的分享:</Text>
                      <VStack alignItems="start" spacing="$1">
                        <For each={task().created_shares || []}>
                          {(shareId) => (
                            <Text fontSize="$sm">分享ID: {shareId}</Text>
                          )}
                        </For>
                      </VStack>
                    </Box>
                  </Show>

                  <Show
                    when={task().failed_files && task().failed_files.length > 0}
                  >
                    <Box w="$full">
                      <Text fontWeight="bold" color="$danger9">
                        失败的文件:
                      </Text>
                      <VStack alignItems="start" spacing="$1">
                        <For each={task().failed_files || []}>
                          {(failedFile) => (
                            <Box>
                              <Text fontSize="$sm" fontFamily="mono">
                                {failedFile.file_id}
                              </Text>
                              <Text fontSize="$xs" color="$danger9">
                                {failedFile.error}
                              </Text>
                            </Box>
                          )}
                        </For>
                      </VStack>
                    </Box>
                  </Show>
                </VStack>
              )}
            </Show>
          </ModalBody>
          <ModalFooter>
            <Button onClick={onDetailModalClose}>关闭</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </VStack>
  )
}

export default ShareTasks
