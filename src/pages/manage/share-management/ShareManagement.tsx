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
  Checkbox,
  createDisclosure,
  Tooltip,
  Input,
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
  Flex,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
} from "@hope-ui/solid"
import { BsEye, BsLink45deg, BsArrowClockwise, BsXCircle } from "solid-icons/bs"
import { RiSystemRefreshLine } from "solid-icons/ri"
import { useT } from "~/hooks"
import { ShareItem, ShareStatus } from "~/types"
import { notify } from "~/utils"
import {
  getShareManagementList,
  cancelShareManagement,
  batchCancelShareManagement,
  checkShareManagementValid,
  ShareManagementItem,
} from "~/utils/share-management-api"
import { ShareDetailModal } from "./ShareDetailModal"
import SyncShareModal from "./SyncShareModal"
import {
  useManageStorage,
  getDriverIcon,
  getDriverName,
} from "~/utils/manageStorageUtils"

const ShareManagement: Component = () => {
  const t = useT()
  const [shareItems, setShareItems] = createSignal<ShareItem[]>([])
  const [selectedItems, setSelectedItems] = createSignal<string[]>([])
  const [error, setError] = createSignal<string | null>(null)
  // 行内检测 loading 状态
  const [checkingMap, setCheckingMap] = createSignal<Record<string, boolean>>(
    {},
  )

  // 搜索相关状态
  const [searchKeyword, setSearchKeyword] = createSignal("")
  const [searchShareURL, setSearchShareURL] = createSignal("")
  const [searchStatus, setSearchStatus] = createSignal("")
  const [searchFileType, setSearchFileType] = createSignal<number | undefined>(
    undefined,
  )
  const [searchReqPath, setSearchReqPath] = createSignal("")
  const [loading, setLoading] = createSignal(false)

  // 分页相关状态
  const [currentPage, setCurrentPage] = createSignal(1)
  const [pageSize, setPageSize] = createSignal(20)
  const [totalItems, setTotalItems] = createSignal(0)

  // 同步相关状态
  const [selectedSyncStorage, setSelectedSyncStorage] = createSignal("")
  const [showSyncModal, setShowSyncModal] = createSignal(false)

  // Use storage management utilities
  const { getStorages, loadStorages } = useManageStorage()

  const {
    isOpen: isDetailModalOpen,
    onOpen: onDetailModalOpen,
    onClose: onDetailModalClose,
  } = createDisclosure()

  const {
    isOpen: isCancelModalOpen,
    onOpen: onCancelModalOpen,
    onClose: onCancelModalClose,
  } = createDisclosure()

  const {
    isOpen: isBatchCancelModalOpen,
    onOpen: onBatchCancelModalOpen,
    onClose: onBatchCancelModalClose,
  } = createDisclosure()

  const [selectedShareItem, setSelectedShareItem] =
    createSignal<ShareItem | null>(null)
  const [cancelDeleteFiles, setCancelDeleteFiles] = createSignal(false)
  const [batchCancelDeleteFiles, setBatchCancelDeleteFiles] =
    createSignal(false)
  const [cancelLoading, setCancelLoading] = createSignal(false)

  // 获取当前搜索参数
  const getCurrentSearchParams = () => ({
    keyword: searchKeyword() || undefined,
    share_url: searchShareURL() || undefined,
    status: searchStatus() || undefined,
    file_type: searchFileType(),
    req_path: searchReqPath() || undefined,
  })

  // 加载分享列表 - 使用API分页
  const loadShareItems = async (searchParams?: {
    keyword?: string
    share_url?: string
    status?: string
    file_type?: number
    req_path?: string
  }) => {
    try {
      setLoading(true)

      // 如果没有传入搜索参数，使用当前的搜索状态
      const params = searchParams || getCurrentSearchParams()

      // 调用分页API
      const response = await getShareManagementList({
        page: currentPage(),
        page_size: pageSize(),
        keyword: params?.keyword,
        share_url: params?.share_url,
        status: params?.status,
        file_type: params?.file_type,
        req_path: params?.req_path,
      })

      if (response.code === 200 && response.data) {
        // 转换API响应为前端格式
        const apiItems: ShareManagementItem[] = response.data.items || []
        const convertedItems: ShareItem[] = apiItems.map((item) => ({
          id: item.id.toString(),
          name: item.title,
          path: item.req_path,
          size: item.total_size,
          is_dir: item.file_type === 0,
          modified: item.updated_at.toString(),
          created_at: item.created_at.toString(),
          driver: item.driver,
          share_id: item.share_id,
          share_url: item.share_url,
          passcode: item.passcode,
          expired_type: item.expired_type,
          expired_at: item.expired_at
            ? new Date(item.expired_at).getTime()
            : undefined,
          status: item.status as ShareStatus,
          view_count: item.view_count,
          is_valid: item.is_valid,
        }))

        setShareItems(convertedItems)
        setTotalItems(response.data.total)
      } else {
        throw new Error(response.message || "获取分享列表失败")
      }
    } catch (err) {
      setError("加载分享列表失败")
      console.error("Failed to load share items:", err)
    } finally {
      setLoading(false)
    }
  }

  // 执行搜索
  const performSearch = () => {
    setCurrentPage(1) // 重置到第一页
    const params = getCurrentSearchParams()
    loadShareItems(params)
  }

  // 重置搜索
  const resetSearch = () => {
    setSearchKeyword("")
    setSearchShareURL("")
    setSearchStatus("")
    setSearchFileType(undefined)
    setSearchReqPath("")
    setCurrentPage(1)
    loadShareItems()
  }

  // 打开同步分享弹窗
  const openSyncModal = () => {
    setShowSyncModal(true)
  }

  // 关闭同步分享弹窗
  const closeSyncModal = () => {
    setShowSyncModal(false)
  }

  // 同步成功后的回调
  const handleSyncSuccess = () => {
    // 重新加载分享列表以显示同步的数据
    loadShareItems()
  }

  // 初始化加载
  createEffect(() => {
    // 加载存储列表用于请求路径下拉框
    loadStorages()
  })

  // 当分页参数变化时重新加载数据
  createEffect(() => {
    // 监听分页变化，包括初始化
    // 显式访问信号以确保追踪（虽然变量未使用，但这是为了让 createEffect 追踪这些信号）
    currentPage()
    pageSize()
    loadShareItems()
  })

  // 获取状态徽章颜色
  const getStatusBadgeColor = (status: ShareStatus) => {
    switch (status) {
      case ShareStatus.ACTIVE:
        return "success"
      case ShareStatus.EXPIRED:
        return "warning"
      case ShareStatus.ILLEGAL:
        return "danger"
      case ShareStatus.DELETE:
        return "danger"
      case ShareStatus.INVALID:
      default:
        return "neutral"
    }
  }

  // 获取状态文本
  const getStatusText = (status: ShareStatus) => {
    switch (status) {
      case ShareStatus.ACTIVE:
        return "有效"
      case ShareStatus.EXPIRED:
        return "已过期"
      case ShareStatus.ILLEGAL:
        return "违规"
      case ShareStatus.DELETE:
        return "已删除"
      case ShareStatus.INVALID:
      default:
        return "无效"
    }
  }

  // 渲染过期时间显示组件
  const renderExpirationBadge = (item: ShareItem) => {
    return (
      <Show
        when={item.expired_type !== 1 && item.expired_at}
        fallback={<Badge colorScheme="success">永久有效</Badge>}
      >
        {(() => {
          const exp = item.expired_at as number
          // 兼容秒/毫秒
          const ms = exp < 10_000_000_000 ? exp * 1000 : exp
          const left = ms - Date.now()
          const isSoon = left > 0 && left < 3 * 24 * 60 * 60 * 1000
          return (
            <Badge
              colorScheme={left <= 0 ? "danger" : isSoon ? "warning" : "info"}
            >
              {new Date(ms).toLocaleString()}
            </Badge>
          )
        })()}
      </Show>
    )
  }

  // 复制分享链接
  const copyShareLink = async (item: ShareItem) => {
    if (!item.share_url) {
      notify.warning("分享链接不可用")
      return
    }

    try {
      let linkToCopy = item.share_url
      // 如果有passcode，拼接到链接后面
      if (item.passcode) {
        linkToCopy += `?pwd=${item.passcode}`
      }
      await navigator.clipboard.writeText(linkToCopy)
      notify.success("分享链接已复制到剪贴板")
    } catch (err) {
      notify.error("复制失败")
    }
  }

  // 显示取消分享确认对话框
  const showCancelConfirm = (item: ShareItem) => {
    setSelectedShareItem(item)
    setCancelDeleteFiles(false)
    onCancelModalOpen()
  }

  // 取消分享项
  const cancelShareItem = async () => {
    const item = selectedShareItem()
    if (!item) return

    setCancelLoading(true)
    try {
      // 使用分享管理API取消分享
      const response = await cancelShareManagement(
        parseInt(item.id),
        cancelDeleteFiles(),
      )
      if (response.code === 200) {
        loadShareItems()
        notify.success("分享已取消")
        onCancelModalClose()
      } else {
        throw new Error(response.message || "取消分享失败")
      }
    } catch (err) {
      notify.error("取消分享失败")
      console.error("Failed to cancel share item:", err)
    } finally {
      setCancelLoading(false)
    }
  }

  // 查看分享详情
  const viewShareDetail = (item: ShareItem) => {
    setSelectedShareItem(item)
    onDetailModalOpen()
  }

  // 显示批量取消分享确认对话框
  const showBatchCancelConfirm = () => {
    const selected = selectedItems()
    if (selected.length === 0) {
      notify.warning("请选择要取消分享的项目")
      return
    }
    setBatchCancelDeleteFiles(false)
    onBatchCancelModalOpen()
  }

  // 批量取消分享
  const batchCancelShare = async () => {
    const selected = selectedItems()
    if (selected.length === 0) return

    setCancelLoading(true)
    try {
      // 转换为数字ID数组
      const shareIds = selected.map((id) => parseInt(id))
      const response = await batchCancelShareManagement(
        shareIds,
        batchCancelDeleteFiles(),
      )
      if (response.code === 200) {
        setSelectedItems([])
        loadShareItems()
        notify.success(`已取消 ${selected.length} 个分享项`)
        onBatchCancelModalClose()
      } else {
        throw new Error(response.message || "批量取消分享失败")
      }
    } catch (err) {
      notify.error("批量取消分享失败")
      console.error("Failed to batch cancel share items:", err)
    } finally {
      setCancelLoading(false)
    }
  }

  // 切换选择
  const toggleSelection = (id: string) => {
    const selected = selectedItems()
    if (selected.includes(id)) {
      setSelectedItems(selected.filter((item) => item !== id))
    } else {
      setSelectedItems([...selected, id])
    }
  }

  // 全选/取消全选
  const toggleSelectAll = () => {
    const items = shareItems()
    const selected = selectedItems()

    if (selected.length === items.length) {
      setSelectedItems([])
    } else {
      setSelectedItems(items.map((item) => item.id))
    }
  }

  const bgColor = useColorModeValue("white", "neutral.800")
  const borderColor = useColorModeValue("neutral.200", "neutral.600")

  return (
    <VStack spacing="$4" alignItems="stretch" p="$4">
      {/* 页面标题 */}
      <HStack justifyContent="space-between" alignItems="center" mb="$2">
        <Text fontSize="$2xl" fontWeight="bold">
          {t("manage.sidemenu.share_management")}
        </Text>
      </HStack>

      {/* 操作工具栏 */}
      <Box class="manage-toolbar" w="$full" mb="$4">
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
          {/* 主要操作按钮 */}
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RiSystemRefreshLine />}
            onClick={() => loadShareItems()}
            colorScheme="neutral"
            _hover={{
              backgroundColor: "$neutral4",
            }}
          >
            <Text fontSize="$sm">刷新</Text>
          </Button>

          {/* 同步功能 */}
          <HStack spacing="$2" alignItems="center">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<BsArrowClockwise />}
              onClick={openSyncModal}
              colorScheme="neutral"
              _hover={{
                backgroundColor: "$neutral4",
              }}
            >
              <Text fontSize="$sm">同步分享</Text>
            </Button>
          </HStack>

          {/* 分隔符 */}
          <Show when={selectedItems().length > 0}>
            <Box w="1px" h="$6" bgColor="$neutral6" />
          </Show>

          {/* 批量操作按钮 */}
          <Show when={selectedItems().length > 0}>
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<BsXCircle />}
              onClick={showBatchCancelConfirm}
              colorScheme="warning"
              _hover={{
                backgroundColor: "$warning4",
              }}
            >
              <Text fontSize="$sm">取消分享 ({selectedItems().length})</Text>
            </Button>
          </Show>
        </HStack>
      </Box>

      {/* 搜索区域 */}
      <Box
        bg={bgColor()}
        p="$4"
        borderRadius="$md"
        border={`1px solid ${borderColor()}`}
      >
        <VStack spacing="$4" alignItems="stretch">
          <Grid templateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap="$4">
            <GridItem>
              <VStack spacing="$2" alignItems="stretch">
                <Text fontSize="$sm" fontWeight="medium">
                  标题关键词
                </Text>
                <Input
                  placeholder="搜索分享标题..."
                  value={searchKeyword()}
                  onInput={(e) => setSearchKeyword(e.currentTarget.value)}
                />
              </VStack>
            </GridItem>

            <GridItem>
              <VStack spacing="$2" alignItems="stretch">
                <Text fontSize="$sm" fontWeight="medium">
                  分享链接
                </Text>
                <Input
                  placeholder="搜索分享链接..."
                  value={searchShareURL()}
                  onInput={(e) => setSearchShareURL(e.currentTarget.value)}
                />
              </VStack>
            </GridItem>

            <GridItem>
              <VStack spacing="$2" alignItems="stretch">
                <Text fontSize="$sm" fontWeight="medium">
                  选择账号
                </Text>
                <Select value={searchReqPath()} onChange={setSearchReqPath}>
                  <SelectTrigger>
                    <SelectPlaceholder>选择账号</SelectPlaceholder>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectListbox>
                      <SelectOption value="">
                        <SelectOptionText>所有账号</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <For each={getStorages()}>
                        {(storage) => (
                          <SelectOption value={storage.mount_path}>
                            <SelectOptionText>
                              <HStack spacing="$2" alignItems="center">
                                {getDriverIcon(storage.driver)}
                                <Text>{getDriverName(storage.driver)}</Text>
                                <Text color="$neutral11">
                                  - {storage.mount_path}
                                </Text>
                              </HStack>
                            </SelectOptionText>
                            <SelectOptionIndicator />
                          </SelectOption>
                        )}
                      </For>
                    </SelectListbox>
                  </SelectContent>
                </Select>
              </VStack>
            </GridItem>

            <GridItem>
              <VStack spacing="$2" alignItems="stretch">
                <Text fontSize="$sm" fontWeight="medium">
                  分享状态
                </Text>
                <Select value={searchStatus()} onChange={setSearchStatus}>
                  <SelectTrigger>
                    <SelectPlaceholder>选择状态</SelectPlaceholder>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectListbox>
                      <SelectOption value="">
                        <SelectOptionText>全部状态</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <SelectOption value="active">
                        <SelectOptionText>有效</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <SelectOption value="expired">
                        <SelectOptionText>已过期</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <SelectOption value="illegal">
                        <SelectOptionText>违规</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <SelectOption value="delete">
                        <SelectOptionText>已删除</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <SelectOption value="invalid">
                        <SelectOptionText>无效</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    </SelectListbox>
                  </SelectContent>
                </Select>
              </VStack>
            </GridItem>

            <GridItem>
              <VStack spacing="$2" alignItems="stretch">
                <Text fontSize="$sm" fontWeight="medium">
                  文件类型
                </Text>
                <Select
                  value={searchFileType()?.toString() || ""}
                  onChange={(value) =>
                    setSearchFileType(value ? parseInt(value) : undefined)
                  }
                >
                  <SelectTrigger>
                    <SelectPlaceholder>选择类型</SelectPlaceholder>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectListbox>
                      <SelectOption value="">
                        <SelectOptionText>全部类型</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <SelectOption value="0">
                        <SelectOptionText>目录</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                      <SelectOption value="1">
                        <SelectOptionText>文件</SelectOptionText>
                        <SelectOptionIndicator />
                      </SelectOption>
                    </SelectListbox>
                  </SelectContent>
                </Select>
              </VStack>
            </GridItem>
          </Grid>

          <HStack spacing="$2">
            <Button
              colorScheme="primary"
              onClick={performSearch}
              loading={loading()}
            >
              搜索
            </Button>
            <Button variant="outline" onClick={resetSearch}>
              重置
            </Button>
          </HStack>
        </VStack>
      </Box>

      {/* 错误提示 */}
      <Show when={error()}>
        <Alert status="danger">
          <AlertIcon />
          <AlertTitle>错误</AlertTitle>
          <AlertDescription>{error()}</AlertDescription>
        </Alert>
      </Show>

      {/* 分享列表 */}
      <Box
        bg={bgColor()}
        borderRadius="$md"
        border={`1px solid ${borderColor()}`}
        overflow="hidden"
      >
        <Show
          when={shareItems().length > 0}
          fallback={
            <VStack spacing="$4" p="$8" alignItems="center">
              <Text color="neutral.500">暂无分享项目</Text>
              <Text fontSize="$sm" color="neutral.400">
                在文件管理页面右键选择文件，然后选择"添加到分享管理"
              </Text>
            </VStack>
          }
        >
          <Table>
            <Thead>
              <Tr>
                <Th>
                  <Checkbox
                    checked={
                      shareItems().length > 0 &&
                      selectedItems().length === shareItems().length
                    }
                    indeterminate={
                      selectedItems().length > 0 &&
                      selectedItems().length < shareItems().length
                    }
                    onChange={toggleSelectAll}
                  />
                </Th>
                <Th>文件名</Th>
                <Th>类型</Th>
                <Th>分享链接</Th>
                {/* <Th>路径</Th>
                <Th>大小</Th>
                <Th>存储驱动</Th> */}
                <Th>分享状态</Th>
                <Th>浏览量</Th>
                {/* <Th>有效状态</Th> */}
                <Th>创建时间</Th>
                <Th>操作</Th>
              </Tr>
            </Thead>
            <Tbody>
              <For each={shareItems()}>
                {(item) => (
                  <Tr>
                    <Td>
                      <Checkbox
                        checked={selectedItems().includes(item.id)}
                        onChange={() => toggleSelection(item.id)}
                      />
                    </Td>
                    <Td>
                      <HStack spacing="$2" alignItems="center">
                        <Text fontWeight="medium">{item.name}</Text>
                        <Show when={item.is_dir}>
                          <Badge colorScheme="info">文件夹</Badge>
                        </Show>
                      </HStack>
                    </Td>
                    <Td>
                      <HStack spacing="$2" alignItems="center">
                        {getDriverIcon(item.driver)}
                        <Text>{getDriverName(item.driver)}</Text>
                        <Text>{1}</Text>
                      </HStack>
                    </Td>
                    <Td>
                      <Show
                        when={item.share_url}
                        fallback={
                          <Text fontSize="$sm" color="neutral.400">
                            -
                          </Text>
                        }
                      >
                        <HStack spacing="$2" alignItems="center">
                          <Text
                            fontSize="$sm"
                            fontFamily="mono"
                            maxWidth="300px"
                            overflow="hidden"
                            color="blue.600"
                            cursor="pointer"
                            css={{
                              whiteSpace: "nowrap",
                              textOverflow: "ellipsis",
                            }}
                            onClick={() => {
                              if (item.share_url) {
                                window.open(item.share_url, "_blank")
                              }
                            }}
                          >
                            {item.share_url}
                          </Text>
                          <Tooltip label="复制分享链接">
                            <IconButton
                              aria-label="复制链接"
                              icon={<BsLink45deg />}
                              variant="ghost"
                              size="xs"
                              onClick={async () => {
                                if (item.share_url) {
                                  try {
                                    await navigator.clipboard.writeText(
                                      item.share_url,
                                    )
                                    notify.success("分享链接已复制到剪贴板")
                                  } catch (err) {
                                    notify.error("复制失败")
                                  }
                                }
                              }}
                            />
                          </Tooltip>
                        </HStack>
                      </Show>
                    </Td>
                    {/* <Td>
                      <Text fontSize="$sm" color="neutral.500">
                        {item.path}
                      </Text>
                    </Td>
                    <Td>
                      <Text fontSize="$sm">
                        {item.is_dir ? "-" : `${(item.size / 1024 / 1024).toFixed(2)} MB`}
                      </Text>
                    </Td>
                    <Td>
                      <Text fontSize="$sm" color="neutral.600">
                        {item.driver || "-"}
                      </Text>
                    </Td> */}
                    <Td>
                      <VStack spacing="$1" alignItems="flex-start">
                        <HStack spacing="$2" alignItems="center">
                          <Show when={item.status !== ShareStatus.ACTIVE}>
                            <Badge
                              colorScheme={getStatusBadgeColor(item.status)}
                            >
                              {getStatusText(item.status)}
                            </Badge>
                          </Show>
                          {/* 显示过期时间信息 */}
                          <Show when={item.status === ShareStatus.ACTIVE}>
                            {renderExpirationBadge(item)}
                          </Show>
                          <Tooltip label="检测分享链接有效性">
                            <IconButton
                              aria-label="检测有效性"
                              icon={
                                checkingMap()[item.id] ? (
                                  <Spinner size="xs" />
                                ) : (
                                  <BsArrowClockwise />
                                )
                              }
                              variant="ghost"
                              size="xs"
                              onClick={async () => {
                                setCheckingMap({
                                  ...checkingMap(),
                                  [item.id]: true,
                                })
                                try {
                                  // 使用分享管理API检查有效性
                                  const response =
                                    await checkShareManagementValid(
                                      parseInt(item.id),
                                    )
                                  if (response.code === 200 && response.data) {
                                    const isValid = response.data.valid

                                    if (isValid) {
                                      notify.success("该分享链接有效")
                                    } else {
                                      notify.warning("该分享链接可能已失效")
                                    }

                                    // 重新加载列表以显示更新后的状态
                                    loadShareItems()
                                  } else {
                                    throw new Error(
                                      response.message || "检测失败",
                                    )
                                  }
                                } catch (e) {
                                  notify.error("检测失败")
                                  console.error(
                                    "Failed to check share validity:",
                                    e,
                                  )
                                  // 重新加载列表
                                  loadShareItems()
                                }
                                setCheckingMap({
                                  ...checkingMap(),
                                  [item.id]: false,
                                })
                              }}
                            />
                          </Tooltip>
                        </HStack>
                      </VStack>
                    </Td>
                    <Td>
                      <Text fontSize="$sm" color="neutral.600">
                        {item.view_count !== undefined
                          ? item.view_count.toLocaleString()
                          : "-"}
                      </Text>
                    </Td>
                    {/* <Td>
                        <Badge colorScheme={item.is_valid === true ? "success" : item.is_valid === false ? "danger" : "neutral"}>
                          {item.is_valid === true ? "有效" : item.is_valid === false ? "无效" : "未知"}
                        </Badge>
                      </Td> */}
                    <Td>
                      <Text fontSize="$sm">
                        {new Date(item.created_at).toLocaleString()}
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
                            onClick={() => viewShareDetail(item)}
                          />
                        </Tooltip>
                        <Show when={item.share_url}>
                          <Tooltip label="复制链接">
                            <IconButton
                              aria-label="复制链接"
                              icon={<BsLink45deg />}
                              size="sm"
                              variant="ghost"
                              onClick={() => copyShareLink(item)}
                            />
                          </Tooltip>
                        </Show>
                        <Tooltip label="取消分享">
                          <IconButton
                            aria-label="取消分享"
                            icon={<BsXCircle />}
                            size="sm"
                            variant="ghost"
                            colorScheme="warning"
                            onClick={() => showCancelConfirm(item)}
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
      </Box>

      {/* 分页控件 */}
      <Show when={totalItems() > 0}>
        <Box
          bg={bgColor()}
          p="$4"
          borderRadius="$md"
          border={`1px solid ${borderColor()}`}
        >
          <Flex
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            gap="$4"
          >
            {/* 分页信息 */}
            <HStack spacing="$4" alignItems="center">
              <Text fontSize="$sm" color="neutral.600">
                共 {totalItems()} 项，第 {currentPage()} /{" "}
                {Math.ceil(totalItems() / pageSize())} 页
              </Text>

              {/* 每页大小选择 */}
              <HStack spacing="$2" alignItems="center">
                <Text fontSize="$sm" color="neutral.600">
                  每页显示:
                </Text>
                <Box w="80px">
                  <Select
                    value={pageSize().toString()}
                    onChange={(value) => {
                      setPageSize(parseInt(value))
                      setCurrentPage(1)
                    }}
                    size="sm"
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectListbox>
                        <SelectOption value="10">
                          <SelectOptionText>10</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                        <SelectOption value="20">
                          <SelectOptionText>20</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                        <SelectOption value="50">
                          <SelectOptionText>50</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                        <SelectOption value="100">
                          <SelectOptionText>100</SelectOptionText>
                          <SelectOptionIndicator />
                        </SelectOption>
                      </SelectListbox>
                    </SelectContent>
                  </Select>
                </Box>
              </HStack>
            </HStack>

            {/* 分页按钮 */}
            <HStack spacing="$2">
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage() === 1 || totalItems() === 0}
                onClick={() => {
                  setCurrentPage(1)
                }}
              >
                首页
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage() === 1 || totalItems() === 0}
                onClick={() => {
                  setCurrentPage(Math.max(1, currentPage() - 1))
                }}
              >
                上一页
              </Button>

              {/* 页码按钮 */}
              <Show when={Math.ceil(totalItems() / pageSize()) > 1}>
                <HStack spacing="$1">
                  {(() => {
                    const totalPages = Math.ceil(totalItems() / pageSize())
                    const current = currentPage()
                    const pages: number[] = []

                    // 计算显示的页码范围
                    let start = Math.max(1, current - 2)
                    let end = Math.min(totalPages, current + 2)

                    // 确保显示5个页码（如果可能）
                    if (end - start < 4) {
                      if (start === 1) {
                        end = Math.min(totalPages, start + 4)
                      } else {
                        start = Math.max(1, end - 4)
                      }
                    }

                    for (let i = start; i <= end; i++) {
                      pages.push(i)
                    }

                    return pages.map((page) => (
                      <Button
                        size="sm"
                        variant={page === current ? "solid" : "outline"}
                        colorScheme={page === current ? "primary" : "neutral"}
                        onClick={() => {
                          setCurrentPage(page)
                        }}
                      >
                        {page}
                      </Button>
                    ))
                  })()}
                </HStack>
              </Show>

              <Button
                size="sm"
                variant="outline"
                disabled={
                  currentPage() === Math.ceil(totalItems() / pageSize()) ||
                  totalItems() === 0
                }
                onClick={() => {
                  setCurrentPage(
                    Math.min(
                      Math.ceil(totalItems() / pageSize()),
                      currentPage() + 1,
                    ),
                  )
                }}
              >
                下一页
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={
                  currentPage() === Math.ceil(totalItems() / pageSize()) ||
                  totalItems() === 0
                }
                onClick={() => {
                  setCurrentPage(Math.ceil(totalItems() / pageSize()))
                }}
              >
                末页
              </Button>
            </HStack>
          </Flex>
        </Box>
      </Show>

      {/* 分享详情模态框 */}
      <ShareDetailModal
        isOpen={isDetailModalOpen()}
        onClose={onDetailModalClose}
        shareItem={selectedShareItem()}
        onUpdate={loadShareItems}
      />

      {/* 取消分享确认对话框 */}
      <Modal opened={isCancelModalOpen()} onClose={onCancelModalClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>确认取消分享</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing="$4" alignItems="stretch">
              <Text>确定要取消分享 "{selectedShareItem()?.name}" 吗？</Text>
              <Checkbox
                checked={cancelDeleteFiles()}
                onChange={(e) => setCancelDeleteFiles(e.currentTarget.checked)}
              >
                同时删除云存储中的文件（谨慎操作，删除后无法恢复）
              </Checkbox>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <HStack spacing="$3">
              <Button
                variant="ghost"
                onClick={onCancelModalClose}
                disabled={cancelLoading()}
              >
                取消
              </Button>
              <Button
                colorScheme="warning"
                loading={cancelLoading()}
                onClick={cancelShareItem}
              >
                确认取消分享
              </Button>
            </HStack>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* 批量取消分享确认对话框 */}
      <Modal
        opened={isBatchCancelModalOpen()}
        onClose={onBatchCancelModalClose}
      >
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>确认批量取消分享</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing="$4" alignItems="stretch">
              <Text>确定要取消选中的 {selectedItems().length} 个分享吗？</Text>
              <Checkbox
                checked={batchCancelDeleteFiles()}
                onChange={(e) =>
                  setBatchCancelDeleteFiles(e.currentTarget.checked)
                }
              >
                同时删除云存储中的文件（谨慎操作，删除后无法恢复）
              </Checkbox>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <HStack spacing="$3">
              <Button
                variant="ghost"
                onClick={onBatchCancelModalClose}
                disabled={cancelLoading()}
              >
                取消
              </Button>
              <Button
                colorScheme="warning"
                loading={cancelLoading()}
                onClick={batchCancelShare}
              >
                确认取消分享
              </Button>
            </HStack>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* 同步分享弹窗 */}
      <SyncShareModal
        isOpen={showSyncModal()}
        onClose={closeSyncModal}
        onSuccess={handleSyncSuccess}
        storages={getStorages().map((storage) => ({
          value: storage.mount_path,
          label: `${getDriverName(storage.driver)} - ${storage.mount_path}`,
          driver: storage.driver,
        }))}
        selectedStorage={selectedSyncStorage()}
      />
    </VStack>
  )
}

export default ShareManagement
