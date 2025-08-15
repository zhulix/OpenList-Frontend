import { Component, createSignal, Show } from "solid-js"
import {
  VStack,
  HStack,
  Box,
  Button,
  Text,
  Badge,
  useColorModeValue,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Textarea,
  Tooltip,
  createDisclosure,
} from "@hope-ui/solid"
import { BsInfoCircle, BsLink45deg, BsGear, BsPlus } from "solid-icons/bs"
import { notify } from "~/utils"
import { hasManageStorageSelected } from "~/utils/managePathUtils"
import { getDriverName } from "~/utils/manageStorageUtils"
import { parseShareLinks } from "~/utils/share-transfer-api"
import { ParsedShareLink } from "~/types/share-transfer"
import { ShareTransferConfigModal } from "./ShareTransferConfigModal"

interface ShareTransferOperationsToolbarProps {
  onTasksCreated?: () => void
}

export const ShareTransferOperationsToolbar: Component<
  ShareTransferOperationsToolbarProps
> = (props) => {
  const toolbarBg = useColorModeValue("white", "$neutral2")

  // 状态管理
  const [shareText, setShareText] = createSignal("")
  const [parsedLinks, setParsedLinks] = createSignal<ParsedShareLink[]>([])
  const [selectedPlatforms, setSelectedPlatforms] = createSignal<string[]>([])

  // 模态框状态
  const {
    isOpen: isConfigModalOpen,
    onOpen: openConfigModal,
    onClose: closeConfigModal,
  } = createDisclosure()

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

    // 识别平台类型
    const platforms = [...new Set(links.map((link) => link.driver_type))]
    setSelectedPlatforms(platforms)

    notify.success(
      `解析到 ${links.length} 个分享链接，识别到 ${platforms.length} 个平台`,
    )

    // 打开配置模态框
    openConfigModal()
  }

  // 清空所有内容
  const clearAll = () => {
    setShareText("")
    setParsedLinks([])
    setSelectedPlatforms([])
    closeConfigModal()
  }

  // 处理任务创建完成
  const handleTasksCreated = () => {
    setShareText("")
    setParsedLinks([])
    setSelectedPlatforms([])
    props.onTasksCreated?.()
  }

  return (
    <Box
      class="share-transfer-operations-toolbar"
      w="$full"
      bg={toolbarBg()}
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
          <Show when={shareText() || parsedLinks().length > 0}>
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
                解析链接并配置
              </Button>
              <Text fontSize="$xs" color="$neutral11">
                支持夸克、百度、等网盘分享链接
              </Text>
            </HStack>
          </VStack>

          {/* 解析结果提示 */}
          <Show when={parsedLinks().length > 0}>
            <VStack spacing="$2" alignItems="stretch">
              <HStack spacing="$2" alignItems="center">
                <Badge colorScheme="success" variant="solid">
                  ✓
                </Badge>
                <Text fontSize="$md" fontWeight="$medium">
                  解析完成
                </Text>
                <Badge colorScheme="success">
                  {parsedLinks().length} 个链接
                </Badge>
                <Badge colorScheme="info">
                  {selectedPlatforms().length} 个平台
                </Badge>
              </HStack>
              <HStack
                spacing="$2"
                justifyContent="space-between"
                alignItems="center"
              >
                <Text fontSize="$sm" color="$neutral11">
                  已识别平台:{" "}
                  {selectedPlatforms()
                    .map((p) => getDriverName(p))
                    .join(", ")}
                </Text>
                <Button
                  size="sm"
                  leftIcon={<BsGear />}
                  onClick={openConfigModal}
                  colorScheme="primary"
                  variant="outline"
                >
                  配置转存
                </Button>
              </HStack>
            </VStack>
          </Show>
        </VStack>
      </VStack>

      {/* 配置模态框 */}
      <ShareTransferConfigModal
        isOpen={isConfigModalOpen()}
        onClose={closeConfigModal}
        parsedLinks={parsedLinks()}
        setParsedLinks={setParsedLinks}
        selectedPlatforms={selectedPlatforms()}
        onTasksCreated={handleTasksCreated}
      />
    </Box>
  )
}
