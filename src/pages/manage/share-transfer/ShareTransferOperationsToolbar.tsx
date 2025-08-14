import { Component, createSignal, For, Show } from "solid-js"
import {
  VStack,
  HStack,
  Box,
  Button,
  Text,
  Badge,
  IconButton,
  useColorModeValue,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Textarea,
  Tooltip,
  Input,
} from "@hope-ui/solid"
import {
  BsInfoCircle,
  BsX,
  BsPencil,
  BsLink45deg,
  BsFolder,
  BsPlus,
} from "solid-icons/bs"
import { useT } from "~/hooks"
import { notify } from "~/utils"
import { hasManageStorageSelected } from "~/utils/managePathUtils"
import { getDriverIcon, getDriverName } from "~/utils/manageStorageUtils"
import { batchShareTransfer, parseShareLinks } from "~/utils/share-transfer-api"
import {
  ParsedShareLink,
  DirectorySelection,
  BatchTransferRequest,
} from "~/types/share-transfer"
import { DirectorySelector } from "./DirectorySelector"

interface ShareTransferOperationsToolbarProps {
  onTasksCreated?: () => void
}

export const ShareTransferOperationsToolbar: Component<
  ShareTransferOperationsToolbarProps
> = (props) => {
  const t = useT()
  const cardBg = useColorModeValue("white", "$neutral3")
  const toolbarBg = useColorModeValue("$neutral1", "$neutral2")

  // 状态管理
  const [shareText, setShareText] = createSignal("")
  const [parsedLinks, setParsedLinks] = createSignal<ParsedShareLink[]>([])
  const [selectedDirectory, setSelectedDirectory] =
    createSignal<DirectorySelection | null>(null)
  const [loading, setLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)
  const [editingLinkIndex, setEditingLinkIndex] = createSignal<number | null>(
    null,
  )
  const [editingUrl, setEditingUrl] = createSignal("")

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
        props.onTasksCreated?.()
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

  // 开始编辑解析的链接
  const startEditingLink = (index: number, currentUrl: string) => {
    setEditingLinkIndex(index)
    setEditingUrl(currentUrl)
  }

  // 保存编辑的解析链接
  const saveEditedLink = (index: number) => {
    const links = parsedLinks()
    if (links[index]) {
      links[index].url = editingUrl()
      setParsedLinks([...links])
      notify.success("链接已更新")
    }
    setEditingLinkIndex(null)
    setEditingUrl("")
  }

  // 取消编辑解析链接
  const cancelEditingLink = () => {
    setEditingLinkIndex(null)
    setEditingUrl("")
  }

  // 删除解析的链接
  const removeLink = (index: number) => {
    const links = parsedLinks()
    links.splice(index, 1)
    setParsedLinks([...links])
    notify.success("链接已删除")
  }

  // 清空所有内容
  const clearAll = () => {
    setShareText("")
    setParsedLinks([])
    setSelectedDirectory(null)
    setError(null)
    setEditingLinkIndex(null)
    setEditingUrl("")
  }

  return (
    <Box
      class="share-transfer-operations-toolbar"
      w="$full"
      bg={toolbarBg}
      borderRadius="$lg"
      border="1px solid $neutral4"
      p="$4"
      mb="$4"
    >
      <VStack spacing="$4" alignItems="stretch" w="$full">
        {/* 工具栏标题 */}
        <HStack spacing="$3" justifyContent="space-between" alignItems="center">
          <HStack spacing="$2">
            <BsPlus size={20} color="var(--hope-colors-primary9)" />
            <Text fontSize="$lg" fontWeight="$semibold" color="$primary11">
              批量转存操作
            </Text>
            <Tooltip label="支持夸克、百度、PikPak等网盘分享链接">
              <Box color="$info9" cursor="help">
                <BsInfoCircle size={16} />
              </Box>
            </Tooltip>
          </HStack>
          <Show
            when={
              shareText() || parsedLinks().length > 0 || selectedDirectory()
            }
          >
            <Button
              size="sm"
              variant="ghost"
              colorScheme="neutral"
              onClick={clearAll}
            >
              清空所有
            </Button>
          </Show>
        </HStack>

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

        {/* 操作步骤 */}
        <VStack spacing="$4" alignItems="stretch">
          {/* 步骤1: 输入分享文本 */}
          <VStack spacing="$2" alignItems="stretch">
            <HStack spacing="$2" alignItems="center">
              <Badge colorScheme="primary" variant="solid">
                1
              </Badge>
              <Text fontSize="$md" fontWeight="$medium">
                输入分享链接文本
              </Text>
            </HStack>
            <Textarea
              placeholder={`粘贴包含分享链接的文本，例如：
「2025年软件合集」
链接：https://pan.quark.cn/s/xxx

「学习资料」
链接：https://pan.baidu.com/s/xxx`}
              value={shareText()}
              onInput={(e) => setShareText(e.currentTarget.value)}
              rows={4}
              resize="vertical"
            />
            <HStack spacing="$2" justifyContent="space-between">
              <Button
                size="sm"
                leftIcon={<BsLink45deg />}
                onClick={handleParseLinks}
                disabled={!shareText().trim()}
                colorScheme="primary"
                variant="outline"
              >
                解析链接
              </Button>
              <Text fontSize="$xs" color="$neutral11">
                支持夸克、百度、PikPak等网盘分享链接
              </Text>
            </HStack>
          </VStack>

          {/* 步骤2: 解析结果 */}
          <Show when={parsedLinks().length > 0}>
            <VStack spacing="$2" alignItems="stretch">
              <HStack spacing="$2" alignItems="center">
                <Badge colorScheme="success" variant="solid">
                  2
                </Badge>
                <Text fontSize="$md" fontWeight="$medium">
                  解析结果
                </Text>
                <Badge colorScheme="success">
                  {parsedLinks().length} 个链接
                </Badge>
              </HStack>
              <Box
                maxH="200px"
                overflowY="auto"
                borderWidth="1px"
                borderColor="$neutral6"
                borderRadius="$sm"
                p="$3"
                bg="$neutral2"
              >
                <VStack spacing="$2" alignItems="stretch">
                  <For each={parsedLinks()}>
                    {(link, index) => (
                      <VStack
                        spacing="$2"
                        p="$2"
                        borderRadius="$sm"
                        bg={index() % 2 === 0 ? "$neutral3" : "transparent"}
                        alignItems="stretch"
                      >
                        <HStack
                          spacing="$2"
                          alignItems="center"
                          flexWrap="wrap"
                        >
                          <HStack spacing="$1" alignItems="center">
                            {getDriverIcon(link.driver_type)}
                            <Text fontSize="$xs">
                              {getDriverName(link.driver_type)}:
                            </Text>
                          </HStack>
                          <Text fontSize="$sm" fontWeight="$medium">
                            链接 {index() + 1}
                          </Text>
                          <HStack spacing="$1" alignItems="center" ml="auto">
                            <IconButton
                              aria-label="编辑链接"
                              icon={<BsPencil />}
                              size="xs"
                              variant="ghost"
                              colorScheme="primary"
                              onClick={() =>
                                startEditingLink(index(), link.url)
                              }
                            />
                            <IconButton
                              aria-label="删除链接"
                              icon={<BsX />}
                              size="xs"
                              variant="ghost"
                              colorScheme="danger"
                              onClick={() => removeLink(index())}
                            />
                          </HStack>
                        </HStack>
                        <Show
                          when={editingLinkIndex() === index()}
                          fallback={
                            <Text
                              fontSize="$xs"
                              color="$neutral11"
                              style={{
                                "word-break": "break-all",
                                "white-space": "normal",
                                "line-height": "1.3",
                              }}
                            >
                              {link.url}
                            </Text>
                          }
                        >
                          <VStack spacing="$2" alignItems="stretch">
                            <Textarea
                              value={editingUrl()}
                              onInput={(e) =>
                                setEditingUrl(e.currentTarget.value)
                              }
                              size="sm"
                              rows={2}
                              resize="vertical"
                              placeholder="编辑分享链接..."
                            />
                            <HStack spacing="$2" justifyContent="flex-end">
                              <Button
                                size="xs"
                                colorScheme="success"
                                onClick={() => saveEditedLink(index())}
                              >
                                保存
                              </Button>
                              <Button
                                size="xs"
                                variant="outline"
                                onClick={cancelEditingLink}
                              >
                                取消
                              </Button>
                            </HStack>
                          </VStack>
                        </Show>
                      </VStack>
                    )}
                  </For>
                </VStack>
              </Box>
            </VStack>
          </Show>

          {/* 步骤3: 选择保存目录 */}
          <VStack spacing="$2" alignItems="stretch">
            <HStack spacing="$2" alignItems="center">
              <Badge
                colorScheme={selectedDirectory() ? "success" : "neutral"}
                variant="solid"
              >
                3
              </Badge>
              <Text fontSize="$md" fontWeight="$medium">
                选择保存目录
              </Text>
              <Show when={selectedDirectory()}>
                <Badge colorScheme="success">已选择</Badge>
              </Show>
            </HStack>
            <DirectorySelector
              value={selectedDirectory()}
              onChange={setSelectedDirectory}
            />
          </VStack>

          {/* 步骤4: 创建任务 */}
          <VStack spacing="$2" alignItems="stretch">
            <HStack spacing="$2" alignItems="center">
              <Badge colorScheme="warning" variant="solid">
                4
              </Badge>
              <Text fontSize="$md" fontWeight="$medium">
                创建转存任务
              </Text>
            </HStack>
            <HStack
              spacing="$2"
              justifyContent="space-between"
              alignItems="center"
            >
              <Button
                colorScheme="primary"
                loading={loading()}
                disabled={
                  parsedLinks().length === 0 ||
                  !selectedDirectory() ||
                  !hasManageStorageSelected()
                }
                onClick={handleCreateTransferTasks}
                leftIcon={<BsPlus />}
              >
                创建 {parsedLinks().length} 个转存任务
              </Button>
              <Text fontSize="$xs" color="$neutral11">
                将为每个分享链接创建一个转存任务
              </Text>
            </HStack>
          </VStack>
        </VStack>
      </VStack>
    </Box>
  )
}
