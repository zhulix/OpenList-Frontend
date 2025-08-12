import { Component, createSignal, Show, createEffect } from "solid-js"
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Button,
  VStack,
  HStack,
  Text,
  Badge,
  Divider,
  Box,
  IconButton,
  Spinner,
  Alert,
  AlertIcon,
  AlertDescription,
  useColorModeValue,
} from "@hope-ui/solid"
import { BsLink45deg, BsXCircle, BsArrowClockwise } from "solid-icons/bs"
import { useT } from "~/hooks"
import { ShareItem, ShareStatus } from "~/types"
import {
  checkShareLinkValid,
  deleteShare,
  getCurrentStoragePath,
} from "~/utils/share-api"
import { shareStorageService } from "~/utils/share-storage-service"
import { notify } from "~/utils"

interface ShareDetailModalProps {
  isOpen: boolean
  onClose: () => void
  shareItem: ShareItem | null
  onUpdate: () => void
}

export const ShareDetailModal: Component<ShareDetailModalProps> = (props) => {
  const t = useT()
  const [loading, setLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)
  const [checkingValidity, setCheckingValidity] = createSignal(false)

  // 重置状态
  const resetState = () => {
    setError(null)
    setLoading(false)
    setCheckingValidity(false)
  }

  // 当模态框打开时重置状态
  createEffect(() => {
    if (props.isOpen) {
      resetState()
    }
  })

  // 获取状态徽章颜色
  const getStatusBadgeColor = (status: ShareStatus) => {
    switch (status) {
      case ShareStatus.ACTIVE:
        return "success"
      case ShareStatus.EXPIRED:
        return "warning"
      case ShareStatus.CANCELLED:
        return "neutral"
      case ShareStatus.ILLEGAL:
        return "danger"
      case ShareStatus.DELETE:
      default:
        return "danger"
    }
  }

  // 获取状态文本
  const getStatusText = (status: ShareStatus) => {
    switch (status) {
      case ShareStatus.ACTIVE:
        return "有效"
      case ShareStatus.EXPIRED:
        return "已过期"
      case ShareStatus.CANCELLED:
        return "已取消"
      case ShareStatus.ILLEGAL:
        return "违规"
      case ShareStatus.DELETE:
      default:
        return "已删除"
    }
  }

  // 复制分享链接
  const copyShareLink = async () => {
    const item = props.shareItem
    if (!item?.share_url) {
      notify.warning("分享链接不可用")
      return
    }

    try {
      await navigator.clipboard.writeText(item.share_url)
      notify.success("分享链接已复制到剪贴板")
    } catch (err) {
      notify.error("复制失败")
    }
  }

  // 检查分享链接有效性
  const checkValidity = async () => {
    const item = props.shareItem
    debugger
    if (!item?.share_id) {
      notify.warning("无法检查：缺少分享ID")
      return
    }

    setCheckingValidity(true)
    setError(null)

    try {
      const currentStoragePath = getCurrentStoragePath()
      const response = await checkShareLinkValid(
        item.share_id,
        item.passcode || "",
        currentStoragePath,
      )

      if (response.data) {
        // 使用数据库存储服务更新状态
        const newStatus = response.data
          ? ShareStatus.ACTIVE
          : ShareStatus.EXPIRED
        await shareStorageService.updateShare(item.id, { status: newStatus })

        notify.success(response.data ? "分享链接有效" : "分享链接已失效")
        props.onUpdate()
      } else {
        throw new Error("检查失败")
      }
    } catch (err) {
      console.error("Check validity error:", err)
      setError(err instanceof Error ? err.message : "检查分享链接有效性失败")

      // 更新状态为违规
      await shareStorageService.updateShare(item.id, {
        status: ShareStatus.ILLEGAL,
      })
      props.onUpdate()
    } finally {
      setCheckingValidity(false)
    }
  }

  // 取消分享
  const cancelShare = async () => {
    const item = props.shareItem
    if (!item?.share_id) {
      notify.warning("无法取消：缺少分享ID")
      return
    }

    setLoading(true)
    setError(null)

    try {
      const currentStoragePath = getCurrentStoragePath()
      await deleteShare({
        share_ids: [item.share_id],
        req_path: currentStoragePath,
      })

      // 使用数据库存储服务更新状态
      await shareStorageService.updateShare(item.id, {
        status: ShareStatus.CANCELLED,
      })

      notify.success("分享已取消")
      props.onUpdate()
      props.onClose()
    } catch (err) {
      console.error("Cancel share error:", err)
      setError(err instanceof Error ? err.message : "取消分享失败")
    } finally {
      setLoading(false)
    }
  }

  const bgColor = useColorModeValue("neutral.50", "neutral.700")

  return (
    <Modal opened={props.isOpen} onClose={props.onClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>分享详情</ModalHeader>
        <ModalCloseButton />

        <ModalBody>
          <Show when={props.shareItem}>
            {(item) => (
              <VStack spacing="$4" alignItems="stretch">
                {/* 错误提示 */}
                <Show when={error()}>
                  <Alert status="danger">
                    <AlertIcon />
                    <AlertDescription>{error()}</AlertDescription>
                  </Alert>
                </Show>

                {/* 基本信息 */}
                <Box bg={bgColor} p="$4" borderRadius="$md">
                  <VStack spacing="$3" alignItems="stretch">
                    <HStack justifyContent="space-between">
                      <Text fontWeight="bold" fontSize="$lg">
                        {item().name}
                      </Text>
                      <Badge colorScheme={getStatusBadgeColor(item().status)}>
                        {getStatusText(item().status)}
                      </Badge>
                    </HStack>

                    <VStack spacing="$2" alignItems="stretch">
                      <HStack justifyContent="space-between">
                        <Text color="neutral.500">路径:</Text>
                        <Text>{item().path}</Text>
                      </HStack>

                      <HStack justifyContent="space-between">
                        <Text color="neutral.500">类型:</Text>
                        <Text>{item().is_dir ? "文件夹" : "文件"}</Text>
                      </HStack>

                      <Show when={!item().is_dir}>
                        <HStack justifyContent="space-between">
                          <Text color="neutral.500">大小:</Text>
                          <Text>
                            {(item().size / 1024 / 1024).toFixed(2)} MB
                          </Text>
                        </HStack>
                      </Show>

                      <HStack justifyContent="space-between">
                        <Text color="neutral.500">创建时间:</Text>
                        <Text>
                          {new Date(item().created_at).toLocaleString()}
                        </Text>
                      </HStack>
                    </VStack>
                  </VStack>
                </Box>

                {/* 分享信息 */}
                <Show when={item().share_url}>
                  <Box bg={bgColor} p="$4" borderRadius="$md">
                    <VStack spacing="$3" alignItems="stretch">
                      <Text fontWeight="bold">分享信息</Text>

                      <VStack spacing="$2" alignItems="stretch">
                        <HStack justifyContent="space-between">
                          <Text color="neutral.500">分享链接:</Text>
                          <HStack spacing="$2">
                            <Text
                              fontSize="$sm"
                              fontFamily="mono"
                              maxWidth="200px"
                              overflow="hidden"
                              textOverflow="ellipsis"
                              whiteSpace="nowrap"
                            >
                              {item().share_url}
                            </Text>
                            <IconButton
                              aria-label="复制链接"
                              icon={<BsLink45deg />}
                              size="sm"
                              variant="ghost"
                              onClick={copyShareLink}
                            />
                          </HStack>
                        </HStack>

                        <Show when={item().passcode}>
                          <HStack justifyContent="space-between">
                            <Text color="neutral.500">提取码:</Text>
                            <Text fontFamily="mono">{item().passcode}</Text>
                          </HStack>
                        </Show>

                        <Show when={true}>
                          <HStack justifyContent="space-between">
                            <Text color="neutral.500">过期时间:</Text>
                            <Text>
                              {(() => {
                                const exp = item().expired_at as
                                  | number
                                  | undefined
                                if (!exp) return "永久有效"
                                const ms =
                                  exp < 10_000_000_000 ? exp * 1000 : exp
                                return new Date(ms).toLocaleString()
                              })()}
                            </Text>
                          </HStack>
                        </Show>
                      </VStack>
                    </VStack>
                  </Box>
                </Show>

                <Divider />

                {/* 操作按钮 */}
                <HStack spacing="$2" justifyContent="center">
                  <Button
                    leftIcon={
                      checkingValidity() ? (
                        <Spinner size="sm" />
                      ) : (
                        <BsArrowClockwise />
                      )
                    }
                    onClick={checkValidity}
                    disabled={checkingValidity() || loading()}
                    size="sm"
                  >
                    {checkingValidity() ? "检查中..." : "检查有效性"}
                  </Button>

                  <Show when={item().status === ShareStatus.ACTIVE}>
                    <Button
                      colorScheme="warning"
                      leftIcon={
                        loading() ? <Spinner size="sm" /> : <BsXCircle />
                      }
                      onClick={cancelShare}
                      disabled={loading() || checkingValidity()}
                      size="sm"
                    >
                      {loading() ? "取消中..." : "取消分享"}
                    </Button>
                  </Show>
                </HStack>
              </VStack>
            )}
          </Show>
        </ModalBody>

        <ModalFooter>
          <Button variant="ghost" onClick={props.onClose}>
            关闭
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

export default ShareDetailModal
