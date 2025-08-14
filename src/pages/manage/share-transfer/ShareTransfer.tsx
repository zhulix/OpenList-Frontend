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
  Textarea,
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
  Input,
} from "@hope-ui/solid"
import {
  BsPlay,
  BsTrash,
  BsEye,
  BsInfoCircle,
  BsCheck,
  BsX,
} from "solid-icons/bs"
import { RiSystemRefreshLine } from "solid-icons/ri"
import { useT } from "~/hooks"
import { notify } from "~/utils"
import { hasManageStorageSelected } from "~/utils/managePathUtils"
import { getDriverIcon, getDriverName } from "~/utils/manageStorageUtils"
import {
  navigateToTargetPath,
  parseTargetPath,
} from "~/utils/shareTransferNavigation"
import { ClickablePath } from "~/components/ClickablePath"
import {
  batchShareTransfer,
  getShareTransferTasks,
  executePendingTransferTasks,
  deleteShareTransferTask,
  parseShareLinks,
} from "~/utils/share-transfer-api"
import {
  ShareTransferTask,
  ParsedShareLink,
  DirectorySelection,
} from "~/types/share-transfer"
import { DirectorySelector } from "./DirectorySelector"
import { TransferTaskDetail } from "./TransferTaskDetail"

const ShareTransfer: Component = () => {
  const t = useT()
  const cardBg = useColorModeValue("white", "$neutral3")

  // 状态管理
  const [shareText, setShareText] = createSignal("")
  const [parsedLinks, setParsedLinks] = createSignal<ParsedShareLink[]>([])
  const [selectedDirectory, setSelectedDirectory] =
    createSignal<DirectorySelection | null>(null)
  const [transferTasks, setTransferTasks] = createSignal<ShareTransferTask[]>(
    [],
  )
  const [loading, setLoading] = createSignal(false)
  const [executing, setExecuting] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)
  const [editingTaskId, setEditingTaskId] = createSignal<string | null>(null)
  const [editingUrl, setEditingUrl] = createSignal("")

  // 分页状态
  const [currentPage, setCurrentPage] = createSignal(1)
  const [pageSize, setPageSize] = createSignal(20)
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

  // 解析分享链接
  const handleParseLinks = () => {
    const text = shareText().trim()
    if (!text) {
      notify.error("请输入分享链接文本")
      return
    }

    const links = parseShareLinks(text)
    if (links.length === 0) {
      notify.error("未找到有效的分享链接")
      return
    }

    setParsedLinks(links)
    notify.success(`解析到 ${links.length} 个分享链接`)
  }

  // 创建批量转存任务
  const handleCreateTransferTasks = async () => {
    if (!hasManageStorageSelected()) {
      notify.error("请先在文件管理中选择存储")
      return
    }

    const links = parsedLinks()
    const directory = selectedDirectory()

    if (links.length === 0) {
      notify.error("请先解析分享链接")
      return
    }

    if (!directory) {
      notify.error("请选择保存目录")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await batchShareTransfer({
        links: links.map((link) => ({
          url: link.url,
        })),
        target: {
          req_path: directory.req_path,
          save_path: directory.path,
          dir_id: directory.id,
        },
      })

      if (response.code === 200) {
        notify.success(`成功创建 ${response.data.total} 个转存任务`)
        setShareText("")
        setParsedLinks([])
        setSelectedDirectory(null)
        await loadTransferTasks()
      } else {
        throw new Error(response.message)
      }
    } catch (err: any) {
      const errorMsg = err.message || "创建转存任务失败"
      setError(errorMsg)
      notify.error(errorMsg)
    } finally {
      setLoading(false)
    }
  }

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

  // 开始编辑分享链接
  const startEditingUrl = (taskId: string, currentUrl: string) => {
    setEditingTaskId(taskId)
    setEditingUrl(currentUrl)
  }

  // 保存编辑的分享链接
  const saveEditedUrl = (taskId: string) => {
    const task = transferTasks().find((t) => t.task_id === taskId)
    if (task) {
      task.share_url = editingUrl()
      notify.success("分享链接已更新")
    }
    setEditingTaskId(null)
    setEditingUrl("")
  }

  // 取消编辑
  const cancelEditing = () => {
    setEditingTaskId(null)
    setEditingUrl("")
  }

  // 处理目标路径点击导航
  const handleTargetPathClick = (targetPath: string) => {
    const parsed = parseTargetPath(targetPath)

    if (!parsed.isValid) {
      notify.error("无效的目标路径")
      return
    }

    // 显示导航提示
    const fullPath = `/${parsed.driveAccount}${parsed.internalPath}`
    notify.info(`正在导航到: ${fullPath}`)

    // 执行导航
    navigateToTargetPath(targetPath)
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

      {/* 创建转存任务区域 */}
      <HStack spacing="$2">
        <Text fontSize="$lg" fontWeight="$semibold">
          创建转存任务
        </Text>
        <Tooltip label="支持夸克、百度、PikPak等网盘分享链接">
          <Box color="$info9" cursor="help">
            <BsInfoCircle size={16} />
          </Box>
        </Tooltip>
      </HStack>

      {/* 输入分享文本 */}
      <VStack spacing="$2" alignItems="stretch" w="$full">
        <Text fontSize="$sm" fontWeight="$medium">
          分享链接文本
        </Text>
        <Textarea
          placeholder={`粘贴包含分享链接的文本，例如：
「2025年软件合集」
链接：https://pan.quark.cn/s/xxx

「学习资料」
链接：https://pan.baidu.com/s/xxx`}
          value={shareText()}
          onInput={(e) => setShareText(e.currentTarget.value)}
          rows={6}
          resize="vertical"
        />
        <HStack spacing="$2" justifyContent="space-between">
          <Button
            size="sm"
            onClick={handleParseLinks}
            disabled={!shareText().trim()}
          >
            解析链接
          </Button>
          <Text fontSize="$xs" color="$neutral11">
            支持夸克、百度、PikPak等网盘分享链接
          </Text>
        </HStack>
      </VStack>

      {/* 解析结果 */}
      <Show when={parsedLinks().length > 0}>
        <VStack spacing="$2" alignItems="stretch" w="$full">
          <HStack spacing="$2">
            <Text fontSize="$sm" fontWeight="$medium">
              解析结果
            </Text>
            <Badge colorScheme="success">{parsedLinks().length} 个链接</Badge>
          </HStack>
          <Box
            maxH="200px"
            overflowY="auto"
            borderWidth="1px"
            borderColor="$neutral6"
            borderRadius="$sm"
            p="$2"
            bg="$neutral2"
          >
            <For each={parsedLinks()}>
              {(link, index) => (
                <HStack
                  spacing="$2"
                  p="$2"
                  borderRadius="$sm"
                  bg={index() % 2 === 0 ? "$neutral3" : "transparent"}
                >
                  <Badge
                    colorScheme={
                      link.driver_type === "unknown" ? "danger" : "info"
                    }
                  >
                    {getDriverName(link.driver_type)}
                  </Badge>
                  <Text fontSize="$sm" flex="1" noOfLines={1}>
                    分享链接 {index() + 1}
                  </Text>
                  <Text
                    fontSize="$xs"
                    color="$neutral11"
                    noOfLines={1}
                    maxW="200px"
                  >
                    {link.url}
                  </Text>
                </HStack>
              )}
            </For>
          </Box>
        </VStack>
      </Show>

      {/* 选择保存目录 */}
      <VStack spacing="$2" alignItems="stretch" w="$full">
        <Text fontSize="$sm" fontWeight="$medium">
          保存目录
        </Text>
        <DirectorySelector
          value={selectedDirectory()}
          onChange={setSelectedDirectory}
        />
      </VStack>

      {/* 创建按钮 */}
      <HStack spacing="$2" justifyContent="space-between" w="$full">
        <Button
          colorScheme="primary"
          loading={loading()}
          disabled={
            parsedLinks().length === 0 ||
            !selectedDirectory() ||
            !hasManageStorageSelected()
          }
          onClick={handleCreateTransferTasks}
        >
          创建转存任务
        </Button>
        <Text fontSize="$xs" color="$neutral11">
          将为每个分享链接创建一个转存任务
        </Text>
      </HStack>

      {/* 任务管理区域 */}
      <HStack spacing="$2" justifyContent="space-between" w="$full" wrap="wrap">
        <HStack spacing="$2">
          <Text fontSize="$lg" fontWeight="$semibold">
            转存任务
          </Text>
          <Badge colorScheme="info">{totalItems()}</Badge>
        </HStack>
        <HStack spacing="$2" wrap="wrap">
          <Select value={statusFilter()} onChange={setStatusFilter} size="sm">
            <SelectTrigger>
              <SelectPlaceholder>状态筛选</SelectPlaceholder>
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
          <Button
            size="sm"
            variant="outline"
            leftIcon={<RiSystemRefreshLine />}
            onClick={loadTransferTasks}
            loading={loading()}
          >
            刷新
          </Button>
          <Button
            size="sm"
            colorScheme="success"
            leftIcon={<BsPlay />}
            onClick={handleExecuteTasks}
            loading={executing()}
          >
            执行任务
          </Button>
        </HStack>
      </HStack>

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
            <Table>
              <Thead>
                <Tr>
                  <Th>驱动账号</Th>
                  <Th>分享链接</Th>
                  <Th>目标路径</Th>
                  <Th>状态</Th>
                  <Th>进度</Th>
                  <Th>创建时间</Th>
                  <Th>操作</Th>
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
                        <Show
                          when={editingTaskId() === task.task_id}
                          fallback={
                            <Text
                              fontSize="$xs"
                              color="$neutral11"
                              noOfLines={1}
                              maxW="120px"
                              cursor="pointer"
                              onClick={() =>
                                startEditingUrl(task.task_id, task.share_url)
                              }
                              _hover={{
                                color: "$neutral9",
                                textDecoration: "underline",
                              }}
                            >
                              {task.share_url}
                            </Text>
                          }
                        >
                          <HStack spacing="$1">
                            <Textarea
                              value={editingUrl()}
                              onInput={(e) =>
                                setEditingUrl(e.currentTarget.value)
                              }
                              size="sm"
                              rows={1}
                              resize="none"
                              style={{
                                "min-width": "120px",
                                "max-width": "200px",
                              }}
                            />
                            <IconButton
                              aria-label="保存"
                              icon={<BsCheck />}
                              size="sm"
                              variant="ghost"
                              colorScheme="success"
                              onClick={() => saveEditedUrl(task.task_id)}
                            />
                            <IconButton
                              aria-label="取消"
                              icon={<BsX />}
                              size="sm"
                              variant="ghost"
                              colorScheme="danger"
                              onClick={cancelEditing}
                            />
                          </HStack>
                        </Show>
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
