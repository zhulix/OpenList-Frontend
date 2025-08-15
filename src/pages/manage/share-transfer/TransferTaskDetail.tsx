import { Component, Show } from "solid-js"
import {
  VStack,
  HStack,
  Box,
  Text,
  Badge,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  Button,
  Progress,
  Divider,
  useColorModeValue,
} from "@hope-ui/solid"
import { ShareTransferTask } from "~/types/share-transfer"

interface TransferTaskDetailProps {
  isOpen: boolean
  onClose: () => void
  task: ShareTransferTask
  onRefresh: () => void
}

export const TransferTaskDetail: Component<TransferTaskDetailProps> = (
  props,
) => {
  const cardBg = useColorModeValue("white", "$neutral3")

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

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 B"
    const k = 1024
    const sizes = ["B", "KB", "MB", "GB", "TB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const getDriverTypeText = (driverType: string) => {
    switch (driverType) {
      case "quark":
        return "夸克网盘"
      case "baidu":
        return "百度网盘"
      case "pikpak":
        return "PikPak"
      default:
        return driverType
    }
  }

  return (
    <Modal opened={props.isOpen} onClose={props.onClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>转存任务详情</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack spacing="$4" alignItems="stretch">
            {/* 基本信息 */}
            <Box p="$4" bg={cardBg()} borderRadius="$md">
              <Text fontSize="$lg" fontWeight="$semibold" mb="$3">
                基本信息
              </Text>
              <VStack spacing="$2" alignItems="stretch">
                <HStack justifyContent="space-between">
                  <Text color="$neutral11" fontSize="$sm">
                    任务标题:
                  </Text>
                  <Text fontWeight="$medium" textAlign="right" flex="1">
                    {props.task.title}
                  </Text>
                </HStack>
                <HStack justifyContent="space-between">
                  <Text color="$neutral11" fontSize="$sm">
                    任务ID:
                  </Text>
                  <Text
                    fontSize="$xs"
                    fontFamily="mono"
                    textAlign="right"
                    flex="1"
                  >
                    {props.task.task_id}
                  </Text>
                </HStack>
                <HStack justifyContent="space-between">
                  <Text color="$neutral11" fontSize="$sm">
                    状态:
                  </Text>
                  <Badge colorScheme={getStatusColor(props.task.status)}>
                    {getStatusText(props.task.status)}
                  </Badge>
                </HStack>
                <HStack justifyContent="space-between">
                  <Text color="$neutral11" fontSize="$sm">
                    驱动类型:
                  </Text>
                  <Text>{getDriverTypeText(props.task.driver_type)}</Text>
                </HStack>
                <Show when={props.task.description}>
                  <HStack justifyContent="space-between" alignItems="start">
                    <Text color="$neutral11" fontSize="$sm">
                      描述:
                    </Text>
                    <Text textAlign="right" flex="1" fontSize="$sm">
                      {props.task.description}
                    </Text>
                  </HStack>
                </Show>
              </VStack>
            </Box>

            {/* 分享信息 */}
            <Box p="$4" bg={cardBg()} borderRadius="$md">
              <Text fontSize="$lg" fontWeight="$semibold" mb="$3">
                分享信息
              </Text>
              <VStack spacing="$2" alignItems="stretch">
                <VStack spacing="$1" alignItems="stretch">
                  <Text color="$neutral11" fontSize="$sm">
                    分享链接:
                  </Text>
                  <Box
                    p="$2"
                    bg="$neutral4"
                    borderRadius="$sm"
                    maxH="60px"
                    overflowY="auto"
                  >
                    <Text
                      fontSize="$xs"
                      fontFamily="mono"
                      style={{
                        "word-break": "break-all",
                        "line-height": "1.4",
                      }}
                    >
                      {props.task.share_url}
                    </Text>
                  </Box>
                </VStack>
                <HStack justifyContent="space-between" alignItems="start">
                  <Text color="$neutral11" fontSize="$sm">
                    目标路径:
                  </Text>
                  <Text textAlign="right" flex="1" fontSize="$sm">
                    {props.task.target_path}
                  </Text>
                </HStack>
              </VStack>
            </Box>

            {/* 进度信息 */}
            <Box p="$4" bg={cardBg()} borderRadius="$md">
              <Text fontSize="$lg" fontWeight="$semibold" mb="$3">
                进度信息
              </Text>
              <VStack spacing="$3" alignItems="stretch">
                <Show
                  when={
                    props.task.progress > 0 || props.task.status === "completed"
                  }
                >
                  <VStack spacing="$2" alignItems="stretch">
                    <HStack justifyContent="space-between">
                      <Text color="$neutral11" fontSize="$sm">
                        完成进度:
                      </Text>
                      <Text fontWeight="$medium">
                        {props.task.status === "completed"
                          ? 100
                          : props.task.progress}
                        %
                      </Text>
                    </HStack>
                    <Progress
                      value={
                        props.task.status === "completed"
                          ? 100
                          : props.task.progress
                      }
                    />
                  </VStack>
                </Show>

                <HStack justifyContent="space-between">
                  <Text color="$neutral11" fontSize="$sm">
                    总文件数:
                  </Text>
                  <Text>{props.task.total_files || "-"}</Text>
                </HStack>
                <HStack justifyContent="space-between">
                  <Text color="$neutral11" fontSize="$sm">
                    已转存:
                  </Text>
                  <Text color="$success11">
                    {props.task.transferred_files || 0}
                  </Text>
                </HStack>
                <HStack justifyContent="space-between">
                  <Text color="$neutral11" fontSize="$sm">
                    失败:
                  </Text>
                  <Text color="$danger11">{props.task.failed_files || 0}</Text>
                </HStack>

                <Show when={props.task.total_size > 0}>
                  <Divider />
                  <HStack justifyContent="space-between">
                    <Text color="$neutral11" fontSize="$sm">
                      总大小:
                    </Text>
                    <Text>{formatFileSize(props.task.total_size)}</Text>
                  </HStack>
                  <HStack justifyContent="space-between">
                    <Text color="$neutral11" fontSize="$sm">
                      已转存大小:
                    </Text>
                    <Text color="$success11">
                      {formatFileSize(props.task.transferred_size)}
                    </Text>
                  </HStack>
                </Show>

                <Show when={props.task.message}>
                  <Divider />
                  <VStack spacing="$1" alignItems="stretch">
                    <Text color="$neutral11" fontSize="$sm">
                      状态消息:
                    </Text>
                    <Box p="$2" bg="$neutral4" borderRadius="$sm">
                      <Text fontSize="$sm">{props.task.message}</Text>
                    </Box>
                  </VStack>
                </Show>

                <Show when={props.task.error_msg}>
                  <Divider />
                  <VStack spacing="$1" alignItems="stretch">
                    <Text color="$danger11" fontSize="$sm">
                      错误信息:
                    </Text>
                    <Box p="$2" bg="$danger3" borderRadius="$sm">
                      <Text
                        fontSize="$sm"
                        color="$danger11"
                        style={{
                          "word-break": "break-word",
                        }}
                      >
                        {props.task.error_msg}
                      </Text>
                    </Box>
                  </VStack>
                </Show>
              </VStack>
            </Box>

            {/* 时间信息 */}
            <Box p="$4" bg={cardBg()} borderRadius="$md">
              <Text fontSize="$lg" fontWeight="$semibold" mb="$3">
                时间信息
              </Text>
              <VStack spacing="$2" alignItems="stretch">
                <HStack justifyContent="space-between">
                  <Text color="$neutral11" fontSize="$sm">
                    创建时间:
                  </Text>
                  <Text fontSize="$sm">
                    {new Date(props.task.created_at).toLocaleString()}
                  </Text>
                </HStack>
                <HStack justifyContent="space-between">
                  <Text color="$neutral11" fontSize="$sm">
                    更新时间:
                  </Text>
                  <Text fontSize="$sm">
                    {new Date(props.task.updated_at).toLocaleString()}
                  </Text>
                </HStack>
              </VStack>
            </Box>
          </VStack>
        </ModalBody>
        <ModalFooter>
          <HStack spacing="$2">
            <Button variant="outline" onClick={props.onClose}>
              关闭
            </Button>
            <Button
              colorScheme="primary"
              onClick={() => {
                props.onRefresh()
                props.onClose()
              }}
            >
              刷新状态
            </Button>
          </HStack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
