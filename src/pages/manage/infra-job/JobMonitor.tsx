import { Component, createSignal, createEffect, For, Show } from "solid-js"
import {
  VStack,
  HStack,
  Box,
  Button,
  Text,
  Badge,
  useColorModeValue,
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Grid,
  GridItem,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Divider,
} from "@hope-ui/solid"
import {
  BsGear,
  BsPlay,
  BsActivity,
  BsServer,
  BsClock,
  BsCheckCircle,
  BsXCircle,
} from "solid-icons/bs"
import { RiSystemRefreshLine } from "solid-icons/ri"
import { JobManagerStatus } from "~/types/infra-job"
import { notify } from "~/utils"
import {
  getJobManagerStatus,
  getSupportedJobTypes,
  formatJobType,
  getNextRunTimeDisplay,
} from "~/utils/infra-job-api"

const JobMonitor: Component = () => {
  // 状态管理
  const [managerStatus, setManagerStatus] =
    createSignal<JobManagerStatus | null>(null)
  const [supportedTypes, setSupportedTypes] = createSignal<string[]>([])
  const [loading, setLoading] = createSignal(false)
  const [error, setError] = createSignal("")
  const [autoRefresh, setAutoRefresh] = createSignal(false)
  const [refreshInterval, setRefreshInterval] = createSignal<number | null>(
    null,
  )

  // 颜色主题
  const bgColor = useColorModeValue("white", "neutral.800")
  const borderColor = useColorModeValue("neutral.200", "neutral.600")
  const successColor = useColorModeValue("success.500", "success.300")
  const dangerColor = useColorModeValue("danger.500", "danger.300")
  const warningColor = useColorModeValue("warning.500", "warning.300")

  // 加载管理器状态
  const loadManagerStatus = async () => {
    try {
      setLoading(true)
      setError("")

      const response = await getJobManagerStatus()
      if (response.code === 200 && response.data) {
        setManagerStatus(response.data)
      } else {
        throw new Error(response.message || "获取管理器状态失败")
      }
    } catch (err) {
      setError("加载管理器状态失败")
      console.error("Failed to load manager status:", err)
      notify.error("加载管理器状态失败")
    } finally {
      setLoading(false)
    }
  }

  // 加载支持的任务类型
  const loadSupportedTypes = async () => {
    try {
      const response = await getSupportedJobTypes()
      if (response.code === 200 && response.data) {
        setSupportedTypes(response.data.job_types)
      }
    } catch (err) {
      console.error("Failed to load supported types:", err)
    }
  }

  // 刷新数据
  const refreshData = () => {
    loadManagerStatus()
    loadSupportedTypes()
  }

  // 切换自动刷新
  const toggleAutoRefresh = () => {
    const newAutoRefresh = !autoRefresh()
    setAutoRefresh(newAutoRefresh)

    if (newAutoRefresh) {
      const interval = setInterval(refreshData, 30000) // 30秒刷新一次
      setRefreshInterval(interval as any)
    } else {
      if (refreshInterval()) {
        clearInterval(refreshInterval()!)
        setRefreshInterval(null)
      }
    }
  }

  // 格式化运行时间
  const formatUptime = (status: JobManagerStatus) => {
    // 这里可以根据实际需要计算运行时间
    return "运行中"
  }

  // 获取状态颜色
  const getStatusColor = (status: string) => {
    switch (status) {
      case "running":
        return successColor
      case "stopped":
        return dangerColor
      case "error":
        return dangerColor
      default:
        return warningColor
    }
  }

  // 组件卸载时清理定时器
  createEffect(() => {
    return () => {
      if (refreshInterval()) {
        clearInterval(refreshInterval()!)
      }
    }
  })

  // 初始化加载
  createEffect(() => {
    refreshData()
  })

  return (
    <VStack spacing="$6" alignItems="stretch" p="$4">
      {/* 页面标题 */}
      <HStack justifyContent="space-between" alignItems="center">
        <Text fontSize="$2xl" fontWeight="$bold">
          系统监控
        </Text>
        <HStack spacing="$3">
          <Button
            variant={autoRefresh() ? "solid" : "outline"}
            colorScheme={autoRefresh() ? "success" : "neutral"}
            leftIcon={<BsActivity />}
            onClick={toggleAutoRefresh}
          >
            {autoRefresh() ? "停止自动刷新" : "开启自动刷新"}
          </Button>
          <Button
            leftIcon={<RiSystemRefreshLine />}
            onClick={refreshData}
            loading={loading()}
          >
            刷新
          </Button>
        </HStack>
      </HStack>

      {/* 错误提示 */}
      <Show when={error()}>
        <Alert status="danger">
          <AlertIcon />
          <AlertTitle>错误</AlertTitle>
          <AlertDescription>{error()}</AlertDescription>
        </Alert>
      </Show>

      <Show
        when={!loading() && managerStatus()}
        fallback={
          <Box textAlign="center" p="$8">
            <Spinner size="lg" />
            <Text mt="$4">加载中...</Text>
          </Box>
        }
      >
        {(status) => {
          // Ensure status has all required properties
          const statusData = status()
          if (!statusData || !statusData.status) {
            return (
              <Box textAlign="center" p="$8">
                <Text color="$neutral11">数据加载中...</Text>
              </Box>
            )
          }

          return (
            <VStack spacing="$6" alignItems="stretch">
              {/* 系统状态概览 */}
              <Box
                bg={bgColor()}
                borderRadius="$md"
                border={`1px solid ${borderColor()}`}
                overflow="hidden"
              >
                <Box p="$4" borderBottom={`1px solid ${borderColor()}`}>
                  <HStack justifyContent="space-between" alignItems="center">
                    <Text fontSize="$lg" fontWeight="$semibold">
                      系统状态概览
                    </Text>
                    <Badge
                      colorScheme={
                        status().status === "running" ? "success" : "danger"
                      }
                    >
                      <HStack spacing="$2" alignItems="center">
                        {status().status === "running" ? (
                          <BsCheckCircle />
                        ) : (
                          <BsXCircle />
                        )}
                        <Text>
                          {status().status === "running" ? "运行中" : "已停止"}
                        </Text>
                      </HStack>
                    </Badge>
                  </HStack>
                </Box>
                <Box p="$4">
                  <Grid
                    templateColumns="repeat(auto-fit, minmax(200px, 1fr))"
                    gap="$6"
                  >
                    <GridItem>
                      <Box textAlign="center" p="$4">
                        <HStack
                          spacing="$2"
                          alignItems="center"
                          justifyContent="center"
                          mb="$2"
                        >
                          <BsServer />
                          <Text fontSize="$sm" color="$neutral11">
                            服务状态
                          </Text>
                        </HStack>
                        <Text
                          fontSize="$xl"
                          fontWeight="$bold"
                          color={
                            status().status === "running"
                              ? "$success9"
                              : "$danger9"
                          }
                          mb="$1"
                        >
                          {status().status === "running"
                            ? "正常运行"
                            : "服务停止"}
                        </Text>
                        <Text fontSize="$xs" color="$neutral10">
                          {formatUptime(status())}
                        </Text>
                      </Box>
                    </GridItem>

                    <GridItem>
                      <Box textAlign="center" p="$4">
                        <HStack
                          spacing="$2"
                          alignItems="center"
                          justifyContent="center"
                          mb="$2"
                        >
                          <BsActivity />
                          <Text fontSize="$sm" color="$neutral11">
                            运行任务数
                          </Text>
                        </HStack>
                        <Text
                          fontSize="$xl"
                          fontWeight="$bold"
                          color="$success9"
                          mb="$1"
                        >
                          {status().running_jobs_count || 0}
                        </Text>
                        <Text fontSize="$xs" color="$neutral10">
                          当前正在执行的任务
                        </Text>
                      </Box>
                    </GridItem>

                    <GridItem>
                      <Box textAlign="center" p="$4">
                        <HStack
                          spacing="$2"
                          alignItems="center"
                          justifyContent="center"
                          mb="$2"
                        >
                          <BsGear />
                          <Text fontSize="$sm" color="$neutral11">
                            支持任务类型
                          </Text>
                        </HStack>
                        <Text
                          fontSize="$xl"
                          fontWeight="$bold"
                          color="$success9"
                          mb="$1"
                        >
                          {status().supported_job_types?.length || 0}
                        </Text>
                        <Text fontSize="$xs" color="$neutral10">
                          已注册的任务类型
                        </Text>
                      </Box>
                    </GridItem>

                    <GridItem>
                      <Box textAlign="center" p="$4">
                        <HStack
                          spacing="$2"
                          alignItems="center"
                          justifyContent="center"
                          mb="$2"
                        >
                          <BsClock />
                          <Text fontSize="$sm" color="$neutral11">
                            最后更新
                          </Text>
                        </HStack>
                        <Text fontSize="$md" fontWeight="$bold" mb="$1">
                          {new Date().toLocaleTimeString()}
                        </Text>
                        <Text fontSize="$xs" color="$neutral10">
                          {autoRefresh() ? "自动刷新中" : "手动刷新"}
                        </Text>
                      </Box>
                    </GridItem>
                  </Grid>
                </Box>
              </Box>

              {/* 正在运行的任务 */}
              <Box
                bg={bgColor()}
                borderRadius="$md"
                border={`1px solid ${borderColor()}`}
                overflow="hidden"
              >
                <Box p="$4" borderBottom={`1px solid ${borderColor()}`}>
                  <Text fontSize="$lg" fontWeight="$semibold">
                    正在运行的任务 ({status().running_jobs_count || 0})
                  </Text>
                </Box>
                <Box p="$4">
                  <Show
                    when={
                      status().running_jobs && status().running_jobs.length > 0
                    }
                    fallback={
                      <Box textAlign="center" p="$8">
                        <Text color="$neutral11">当前没有正在运行的任务</Text>
                      </Box>
                    }
                  >
                    <Table>
                      <Thead>
                        <Tr>
                          <Th>任务ID</Th>
                          <Th>调度器ID</Th>
                          <Th>下次执行时间</Th>
                          <Th>上次执行时间</Th>
                          <Th>状态</Th>
                        </Tr>
                      </Thead>
                      <Tbody>
                        <For each={status().running_jobs || []}>
                          {(job) => (
                            <Tr>
                              <Td>
                                <Text fontWeight="$medium">{job.job_id}</Text>
                              </Td>
                              <Td>
                                <Text fontFamily="mono" fontSize="$sm">
                                  {job.entry_id}
                                </Text>
                              </Td>
                              <Td>
                                <VStack alignItems="start" spacing="$1">
                                  <Text fontSize="$sm">
                                    {getNextRunTimeDisplay(job.next_run)}
                                  </Text>
                                  <Text fontSize="$xs" color="$neutral10">
                                    {new Date(job.next_run).toLocaleString()}
                                  </Text>
                                </VStack>
                              </Td>
                              <Td>
                                <Text fontSize="$sm">
                                  {job.prev_run
                                    ? new Date(job.prev_run).toLocaleString()
                                    : "未执行"}
                                </Text>
                              </Td>
                              <Td>
                                <Badge colorScheme="success">
                                  <HStack spacing="$1" alignItems="center">
                                    <BsPlay />
                                    <Text>运行中</Text>
                                  </HStack>
                                </Badge>
                              </Td>
                            </Tr>
                          )}
                        </For>
                      </Tbody>
                    </Table>
                  </Show>
                </Box>
              </Box>

              {/* 支持的任务类型 */}
              <Box
                bg={bgColor()}
                borderRadius="$md"
                border={`1px solid ${borderColor()}`}
                overflow="hidden"
              >
                <Box p="$4" borderBottom={`1px solid ${borderColor()}`}>
                  <Text fontSize="$lg" fontWeight="$semibold">
                    支持的任务类型 ({status().supported_job_types?.length || 0})
                  </Text>
                </Box>
                <Box p="$4">
                  <Grid
                    templateColumns="repeat(auto-fit, minmax(250px, 1fr))"
                    gap="$4"
                  >
                    <For each={status().supported_job_types || []}>
                      {(type) => (
                        <GridItem>
                          <Box
                            p="$4"
                            border={`1px solid ${borderColor}`}
                            borderRadius="$md"
                            bg={bgColor()}
                          >
                            <HStack
                              justifyContent="space-between"
                              alignItems="center"
                            >
                              <VStack alignItems="start" spacing="$2">
                                <Badge colorScheme="info">
                                  {formatJobType(type)}
                                </Badge>
                                <Text fontSize="$sm" color="$neutral11">
                                  类型标识: {type}
                                </Text>
                              </VStack>
                              <Badge colorScheme="success" variant="outline">
                                已注册
                              </Badge>
                            </HStack>
                          </Box>
                        </GridItem>
                      )}
                    </For>
                  </Grid>
                </Box>
              </Box>

              {/* 系统信息 */}
              <Box
                bg={bgColor()}
                borderRadius="$md"
                border={`1px solid ${borderColor()}`}
                overflow="hidden"
              >
                <Box p="$4" borderBottom={`1px solid ${borderColor()}`}>
                  <Text fontSize="$lg" fontWeight="$semibold">
                    系统信息
                  </Text>
                </Box>
                <Box p="$4">
                  <VStack spacing="$4" alignItems="stretch">
                    <HStack justifyContent="space-between">
                      <Text color="$neutral11">调度器类型</Text>
                      <Text fontWeight="$medium">robfig/cron v3</Text>
                    </HStack>
                    <Divider />
                    <HStack justifyContent="space-between">
                      <Text color="$neutral11">支持的调度方式</Text>
                      <HStack spacing="$2">
                        <Badge>Cron表达式</Badge>
                        <Badge>固定间隔</Badge>
                      </HStack>
                    </HStack>
                    <Divider />
                    <HStack justifyContent="space-between">
                      <Text color="$neutral11">并发执行</Text>
                      <Badge colorScheme="warning">受限制</Badge>
                    </HStack>
                    <Divider />
                    <HStack justifyContent="space-between">
                      <Text color="$neutral11">任务持久化</Text>
                      <Badge colorScheme="success">已启用</Badge>
                    </HStack>
                  </VStack>
                </Box>
              </Box>
            </VStack>
          )
        }}
      </Show>
    </VStack>
  )
}

export default JobMonitor
