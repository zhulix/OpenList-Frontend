import { Component, createSignal, Show, For } from "solid-js"
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Button,
  FormControl,
  FormLabel,
  VStack,
  HStack,
  Text,
  Spinner,
  Alert,
  AlertIcon,
  AlertDescription,
  Box,
  Badge,
} from "@hope-ui/solid"
import { BsArrowClockwise, BsCheck, BsX } from "solid-icons/bs"
import { SelectWrapper } from "~/components"
import { notify } from "~/utils"
import { getMySharePage } from "~/utils/share-api"
import { getDriverIcon } from "~/utils/manageStorageUtils"

interface SyncShareModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  storages: Array<{
    value: string
    label: string
    driver: string
  }>
  selectedStorage?: string
}

interface SyncResult {
  message: string
  sync_complete: boolean
  total_synced: number
  sync_details?: Array<{
    share_id: string
    share_name: string
    status: "success" | "failed" | "skipped"
    message?: string
  }>
}

export const SyncShareModal: Component<SyncShareModalProps> = (props) => {
  const [loading, setLoading] = createSignal(false)
  const [error, setError] = createSignal<string | null>(null)
  const [selectedStorage, setSelectedStorage] = createSignal(
    props.selectedStorage || "",
  )
  const [syncResult, setSyncResult] = createSignal<SyncResult | null>(null)
  const [showResult, setShowResult] = createSignal(false)

  // 重置表单
  const resetForm = () => {
    setSelectedStorage(props.selectedStorage || "")
    setError(null)
    setSyncResult(null)
    setShowResult(false)
  }

  // 处理模态框关闭
  const handleClose = () => {
    if (!loading()) {
      resetForm()
      props.onClose()
    }
  }

  // 执行同步
  const handleSync = async () => {
    const storage = selectedStorage().trim()
    if (!storage) {
      setError("请选择要同步的存储账号")
      return
    }

    setLoading(true)
    setError(null)
    setShowResult(false)

    try {
      const response = await getMySharePage({ req_path: storage }, undefined)

      if (response.code === 200 && response.data) {
        const result = response.data as SyncResult
        setSyncResult(result)
        setShowResult(true)

        if (result.sync_complete) {
          notify.success(`同步完成！已同步 ${result.total_synced} 个分享项目`)
          // 延迟关闭弹窗并触发成功回调
          setTimeout(() => {
            props.onSuccess()
            handleClose()
          }, 2000)
        } else {
          notify.info(result.message || "同步进行中...")
        }
      } else {
        throw new Error(response.message || "同步失败")
      }
    } catch (err) {
      console.error("Sync shares error:", err)
      setError(err instanceof Error ? err.message : "同步分享数据失败")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal opened={props.isOpen} onClose={handleClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>同步分享数据</ModalHeader>
        <ModalCloseButton />

        <ModalBody>
          <VStack spacing="$4" alignItems="stretch">
            {/* 错误提示 */}
            <Show when={error()}>
              <Alert status="danger">
                <AlertIcon />
                <AlertDescription>{error()}</AlertDescription>
              </Alert>
            </Show>

            {/* 同步结果 */}
            <Show when={showResult() && syncResult()}>
              <Alert status={syncResult()?.sync_complete ? "success" : "info"}>
                <AlertIcon />
                <VStack alignItems="stretch" spacing="$3" flex="1">
                  <AlertDescription>{syncResult()?.message}</AlertDescription>

                  <Show when={syncResult()?.sync_complete}>
                    <Box>
                      <Text
                        fontSize="$sm"
                        fontWeight="medium"
                        color="$success11"
                      >
                        ✅ 同步完成！共同步 {syncResult()?.total_synced}{" "}
                        个分享项目
                      </Text>
                    </Box>
                  </Show>

                  {/* 同步详情 */}
                  <Show
                    when={
                      syncResult()?.sync_details &&
                      syncResult()!.sync_details!.length > 0
                    }
                  >
                    <Box>
                      <Text fontSize="$sm" fontWeight="medium" mb="$2">
                        同步详情：
                      </Text>
                      <Box
                        border="1px solid $neutral6"
                        borderRadius="$md"
                        maxHeight="200px"
                        overflowY="auto"
                      >
                        <For each={syncResult()!.sync_details}>
                          {(detail) => (
                            <HStack
                              p="$3"
                              spacing="$3"
                              alignItems="center"
                              borderBottom="1px solid $neutral4"
                              _last={{ borderBottom: "none" }}
                            >
                              {/* 状态图标 */}
                              <Show
                                when={detail.status === "success"}
                                fallback={
                                  <Show
                                    when={detail.status === "failed"}
                                    fallback={<Text color="$warning9">⏸</Text>}
                                  >
                                    <BsX color="$danger9" size={16} />
                                  </Show>
                                }
                              >
                                <BsCheck color="$success9" size={16} />
                              </Show>

                              {/* 分享名称 */}
                              <Text flex="1" fontSize="$sm">
                                {detail.share_name || detail.share_id}
                              </Text>

                              {/* 状态标签 */}
                              <Badge
                                variant="subtle"
                                colorScheme={
                                  detail.status === "success"
                                    ? "success"
                                    : detail.status === "failed"
                                      ? "danger"
                                      : "warning"
                                }
                              >
                                {detail.status === "success"
                                  ? "成功"
                                  : detail.status === "failed"
                                    ? "失败"
                                    : "跳过"}
                              </Badge>
                            </HStack>
                          )}
                        </For>
                      </Box>
                    </Box>
                  </Show>
                </VStack>
              </Alert>
            </Show>

            {/* 存储选择 */}
            <Show when={!showResult()}>
              <FormControl required>
                <FormLabel>选择存储账号</FormLabel>
                <SelectWrapper
                  value={selectedStorage()}
                  onChange={setSelectedStorage}
                  options={props.storages.map((storage) => ({
                    value: storage.value,
                    label: storage.label,
                    icon: getDriverIcon(storage.driver),
                  }))}
                  placeholder="请选择要同步的存储账号"
                />
                <Text fontSize="$sm" color="$neutral9" mt="$2">
                  选择要同步分享数据的存储账号，系统将从该账号获取最新的分享信息
                </Text>
              </FormControl>
            </Show>

            {/* 同步说明 */}
            <Show when={!showResult()}>
              <Box
                p="$4"
                bg="$info1"
                border="1px solid $info6"
                borderRadius="$md"
              >
                <Text fontSize="$sm" color="$info11">
                  <strong>同步说明：</strong>
                  <br />
                  • 同步将获取选定存储账号中的最新分享数据
                  <br />
                  • 已存在的分享将被更新，新分享将被添加
                  <br />• 同步过程可能需要一些时间，请耐心等待
                </Text>
              </Box>
            </Show>
          </VStack>
        </ModalBody>

        <ModalFooter>
          <HStack spacing="$2">
            <Button variant="ghost" onClick={handleClose} disabled={loading()}>
              {showResult() && syncResult()?.sync_complete ? "关闭" : "取消"}
            </Button>
            <Show when={!showResult()}>
              <Button
                colorScheme="primary"
                onClick={handleSync}
                disabled={loading() || !selectedStorage()}
                leftIcon={
                  loading() ? <Spinner size="sm" /> : <BsArrowClockwise />
                }
              >
                {loading() ? "同步中..." : "开始同步"}
              </Button>
            </Show>
          </HStack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}

export default SyncShareModal
