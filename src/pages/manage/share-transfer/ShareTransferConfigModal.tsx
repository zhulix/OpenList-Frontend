import { Component, createSignal, For, Show } from "solid-js"
import {
  VStack,
  HStack,
  Box,
  Button,
  Text,
  Badge,
  IconButton,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Textarea,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
} from "@hope-ui/solid"
import { BsX, BsPencil, BsPlus } from "solid-icons/bs"
import { notify } from "~/utils"
import { hasManageStorageSelected } from "~/utils/managePathUtils"
import { getDriverIcon, getDriverName } from "~/utils/manageStorageUtils"
import { batchShareTransfer } from "~/utils/share-transfer-api"
import { ParsedShareLink, DirectorySelection } from "~/types/share-transfer"
import { DirectorySelector } from "./DirectorySelector"

interface ShareTransferConfigModalProps {
  isOpen: boolean
  onClose: () => void
  parsedLinks: ParsedShareLink[]
  setParsedLinks: (links: ParsedShareLink[]) => void
  selectedPlatforms: string[]
  onTasksCreated?: () => void
}

export const ShareTransferConfigModal: Component<
  ShareTransferConfigModalProps
> = (props) => {
  // 状态管理
  const [platformDirectories, setPlatformDirectories] = createSignal<
    Record<string, DirectorySelection | null>
  >({})
  const [currentConfigStep, setCurrentConfigStep] = createSignal<2 | 3 | 4>(2)
  const [loading, setLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)
  const [editingLinkIndex, setEditingLinkIndex] = createSignal<number | null>(
    null,
  )
  const [editingUrl, setEditingUrl] = createSignal("")

  // 设置平台目录
  const setPlatformDirectory = (
    platform: string,
    directory: DirectorySelection | null,
  ) => {
    setPlatformDirectories((prev) => ({
      ...prev,
      [platform]: directory,
    }))
  }

  // 获取平台目录
  const getPlatformDirectory = (platform: string) => {
    return platformDirectories()[platform] || null
  }

  // 检查是否所有平台都已配置目录
  const areAllPlatformsConfigured = () => {
    const platforms = props.selectedPlatforms
    const directories = platformDirectories()
    return platforms.every((platform) => directories[platform] !== null)
  }

  // 开始编辑解析的链接
  const startEditingLink = (index: number, currentUrl: string) => {
    setEditingLinkIndex(index)
    setEditingUrl(currentUrl)
  }

  // 保存编辑的解析链接
  const saveEditedLink = (index: number) => {
    const links = [...props.parsedLinks]
    if (links[index]) {
      links[index].url = editingUrl()
      props.setParsedLinks(links)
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
    const links = [...props.parsedLinks]
    links.splice(index, 1)
    props.setParsedLinks(links)
    notify.success("链接已删除")
  }

  // 创建批量转存任务
  const handleCreateTransferTasks = async () => {
    if (!hasManageStorageSelected()) {
      notify.error("请先在文件管理中选择存储")
      return
    }

    const links = props.parsedLinks
    const directories = platformDirectories()

    if (links.length === 0) {
      notify.error("请先解析分享链接")
      return
    }

    // 检查所有平台都已配置保存目录
    const platforms = props.selectedPlatforms
    const missingPlatforms = platforms.filter(
      (platform) => !directories[platform],
    )
    if (missingPlatforms.length > 0) {
      notify.error(
        `请为以下平台配置保存目录: ${missingPlatforms.map((p) => getDriverName(p)).join(", ")}`,
      )
      return
    }

    setLoading(true)
    setError(null)

    try {
      let totalCreated = 0

      // 按平台分组创建任务
      for (const platform of platforms) {
        const platformLinks = links.filter(
          (link) => link.driver_type === platform,
        )
        const directory = directories[platform]!

        if (platformLinks.length > 0) {
          const response = await batchShareTransfer({
            links: platformLinks.map((link) => ({
              url: link.url,
            })),
            target: {
              req_path: directory.req_path,
              save_path: directory.path,
              dir_id: directory.id,
            },
          })

          if (response.code === 200) {
            totalCreated += response.data.total
          } else {
            throw new Error(response.message)
          }
        }
      }

      notify.success(`成功创建 ${totalCreated} 个转存任务`)
      props.onClose()
      props.onTasksCreated?.()
    } catch (err: any) {
      const errorMsg = err.message || "创建转存任务失败"
      setError(errorMsg)
      notify.error(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  // 关闭模态框时重置状态
  const handleClose = () => {
    setCurrentConfigStep(2)
    setPlatformDirectories({})
    setError(null)
    setEditingLinkIndex(null)
    setEditingUrl("")
    props.onClose()
  }

  return (
    <Modal opened={props.isOpen} onClose={handleClose} size="xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>配置转存设置</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack spacing="$4" alignItems="stretch">
            {/* 错误提示 */}
            <Show when={error()}>
              <Alert status="danger">
                <AlertIcon />
                <AlertTitle>错误</AlertTitle>
                <AlertDescription>{error()}</AlertDescription>
              </Alert>
            </Show>

            {/* 步骤指示器 */}
            <HStack spacing="$4" justifyContent="center">
              <HStack spacing="$2" alignItems="center">
                <Badge
                  colorScheme={currentConfigStep() >= 2 ? "primary" : "neutral"}
                  variant="solid"
                >
                  2
                </Badge>
                <Text
                  fontSize="$sm"
                  color={currentConfigStep() >= 2 ? "$primary11" : "$neutral11"}
                >
                  查看解析结果
                </Text>
              </HStack>
              <Text color="$neutral9">→</Text>
              <HStack spacing="$2" alignItems="center">
                <Badge
                  colorScheme={currentConfigStep() >= 3 ? "primary" : "neutral"}
                  variant="solid"
                >
                  3
                </Badge>
                <Text
                  fontSize="$sm"
                  color={currentConfigStep() >= 3 ? "$primary11" : "$neutral11"}
                >
                  配置保存位置
                </Text>
              </HStack>
              <Text color="$neutral9">→</Text>
              <HStack spacing="$2" alignItems="center">
                <Badge
                  colorScheme={currentConfigStep() >= 4 ? "primary" : "neutral"}
                  variant="solid"
                >
                  4
                </Badge>
                <Text
                  fontSize="$sm"
                  color={currentConfigStep() >= 4 ? "$primary11" : "$neutral11"}
                >
                  创建任务
                </Text>
              </HStack>
            </HStack>

            {/* 步骤2: 解析结果 */}
            <Show when={currentConfigStep() === 2}>
              <VStack spacing="$3" alignItems="stretch">
                <HStack spacing="$2" alignItems="center">
                  <Text fontSize="$lg" fontWeight="$semibold">
                    解析结果
                  </Text>
                  <Badge colorScheme="success">
                    {props.parsedLinks.length} 个链接
                  </Badge>
                  <Badge colorScheme="info">
                    {props.selectedPlatforms.length} 个平台
                  </Badge>
                </HStack>

                <Box
                  maxH="300px"
                  overflowY="auto"
                  borderWidth="1px"
                  borderColor="$neutral6"
                  borderRadius="$md"
                  p="$3"
                  bg="$neutral2"
                >
                  <VStack spacing="$2" alignItems="stretch">
                    <For each={props.parsedLinks}>
                      {(link, index) => (
                        <VStack
                          spacing="$2"
                          p="$3"
                          borderRadius="$md"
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
                              <Text fontSize="$sm" fontWeight="$medium">
                                {getDriverName(link.driver_type)}
                              </Text>
                            </HStack>
                            <Text fontSize="$sm" color="$neutral11">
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

            {/* 步骤3: 配置保存位置 */}
            <Show when={currentConfigStep() === 3}>
              <VStack spacing="$3" alignItems="stretch">
                <HStack spacing="$2" alignItems="center">
                  <Text fontSize="$lg" fontWeight="$semibold">
                    配置保存位置
                  </Text>
                  <Badge colorScheme="info">
                    {props.selectedPlatforms.length} 个平台
                  </Badge>
                </HStack>

                <Text fontSize="$sm" color="$neutral11">
                  为每个平台配置专属的保存目录，不同平台的文件将保存到对应的目录中。
                </Text>

                <VStack spacing="$4" alignItems="stretch">
                  <For each={props.selectedPlatforms}>
                    {(platform) => (
                      <VStack spacing="$2" alignItems="stretch">
                        <HStack spacing="$2" alignItems="center">
                          {getDriverIcon(platform)}
                          <Text fontSize="$md" fontWeight="$medium">
                            {getDriverName(platform)}
                          </Text>
                          <Badge colorScheme="neutral">
                            {
                              props.parsedLinks.filter(
                                (link) => link.driver_type === platform,
                              ).length
                            }{" "}
                            个链接
                          </Badge>
                          <Show when={getPlatformDirectory(platform)}>
                            <Badge colorScheme="success">已配置</Badge>
                          </Show>
                        </HStack>
                        <DirectorySelector
                          value={getPlatformDirectory(platform)}
                          onChange={(dir) =>
                            setPlatformDirectory(platform, dir)
                          }
                          platformRestriction={platform}
                        />
                      </VStack>
                    )}
                  </For>
                </VStack>
              </VStack>
            </Show>

            {/* 步骤4: 创建任务 */}
            <Show when={currentConfigStep() === 4}>
              <VStack spacing="$3" alignItems="stretch">
                <HStack spacing="$2" alignItems="center">
                  <Text fontSize="$lg" fontWeight="$semibold">
                    创建转存任务
                  </Text>
                </HStack>

                <Text fontSize="$sm" color="$neutral11">
                  确认配置信息，点击创建按钮开始批量转存任务。
                </Text>

                {/* 配置摘要 */}
                <Box
                  p="$4"
                  borderWidth="1px"
                  borderColor="$neutral6"
                  borderRadius="$md"
                  bg="$neutral2"
                >
                  <VStack spacing="$3" alignItems="stretch">
                    <Text fontSize="$md" fontWeight="$medium">
                      配置摘要
                    </Text>
                    <VStack spacing="$2" alignItems="stretch">
                      <For each={props.selectedPlatforms}>
                        {(platform) => {
                          const platformLinks = props.parsedLinks.filter(
                            (link) => link.driver_type === platform,
                          )
                          const directory = getPlatformDirectory(platform)
                          return (
                            <HStack
                              spacing="$2"
                              alignItems="center"
                              justifyContent="space-between"
                            >
                              <HStack spacing="$2" alignItems="center">
                                {getDriverIcon(platform)}
                                <Text fontSize="$sm" fontWeight="$medium">
                                  {getDriverName(platform)}
                                </Text>
                                <Badge colorScheme="neutral">
                                  {platformLinks.length} 个链接
                                </Badge>
                              </HStack>
                              <Text
                                fontSize="$xs"
                                color="$neutral11"
                                textAlign="right"
                              >
                                {directory ? directory.path : "未配置"}
                              </Text>
                            </HStack>
                          )
                        }}
                      </For>
                    </VStack>
                  </VStack>
                </Box>
              </VStack>
            </Show>
          </VStack>
        </ModalBody>
        <ModalFooter>
          <HStack spacing="$2">
            <Button variant="outline" onClick={handleClose}>
              取消
            </Button>
            <Show when={currentConfigStep() === 2}>
              <Button
                colorScheme="primary"
                onClick={() => setCurrentConfigStep(3)}
                disabled={props.parsedLinks.length === 0}
              >
                下一步：配置保存位置
              </Button>
            </Show>
            <Show when={currentConfigStep() === 3}>
              <Button variant="outline" onClick={() => setCurrentConfigStep(2)}>
                上一步
              </Button>
              <Button
                colorScheme="primary"
                onClick={() => setCurrentConfigStep(4)}
                disabled={!areAllPlatformsConfigured()}
              >
                下一步：创建任务
              </Button>
            </Show>
            <Show when={currentConfigStep() === 4}>
              <Button variant="outline" onClick={() => setCurrentConfigStep(3)}>
                上一步
              </Button>
              <Button
                colorScheme="primary"
                loading={loading()}
                disabled={
                  !areAllPlatformsConfigured() || !hasManageStorageSelected()
                }
                onClick={handleCreateTransferTasks}
                leftIcon={<BsPlus />}
              >
                创建 {props.parsedLinks.length} 个转存任务
              </Button>
            </Show>
          </HStack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
