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
  Input,
  Select,
  SelectTrigger,
  SelectPlaceholder,
  SelectValue,
  SelectContent,
  SelectListbox,
  SelectOption,
  SelectOptionText,
  Grid,
  GridItem,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  createDisclosure,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
} from "@hope-ui/solid"
import { BsEye, BsSearch, BsFilter, BsDownload } from "solid-icons/bs"
import { RiSystemRefreshLine } from "solid-icons/ri"

import { InfraJobLog, JobLogListParams } from "~/types/infra-job"
import { notify } from "~/utils"
import {
  getJobLogList,
  formatLogStatus,
  formatJobType,
  formatDuration,
} from "~/utils/infra-job-api"

const JobLogs: Component = () => {
  // 状态管理
  const [logs, setLogs] = createSignal<InfraJobLog[]>([])
  const [loading, setLoading] = createSignal(false)
  const [error, setError] = createSignal("")

  // 分页状态
  const [currentPage, setCurrentPage] = createSignal(1)
  const [pageSize, setPageSize] = createSignal(20)
  const [totalItems, setTotalItems] = createSignal(0)

  // 搜索和过滤状态
  const [searchKeyword, setSearchKeyword] = createSignal("")
  const [filterStatus, setFilterStatus] = createSignal("")
  const [filterJobId, setFilterJobId] = createSignal("")

  // 详情模态框
  const {
    isOpen: isDetailModalOpen,
    onOpen: onDetailModalOpen,
    onClose: onDetailModalClose,
  } = createDisclosure()

  const [selectedLog, setSelectedLog] = createSignal<InfraJobLog | null>(null)

  // 颜色主题
  const bgColor = useColorModeValue("white", "neutral.800")
  const borderColor = useColorModeValue("neutral.200", "neutral.600")

  // 获取当前搜索参数
  const getCurrentSearchParams = (): JobLogListParams => ({
    page: currentPage(),
    page_size: pageSize(),
    keyword: searchKeyword() || undefined,
    status: filterStatus() || undefined,
    job_id: filterJobId() ? Number(filterJobId()) : undefined,
  })

  // 加载日志列表
  const loadLogs = async (params?: JobLogListParams) => {
    try {
      setLoading(true)
      setError("")

      const searchParams = params || getCurrentSearchParams()
      const response = await getJobLogList(searchParams)

      if (response.data) {
        setLogs(response.data.items || [])
        setTotalItems(response.data.total || 0)
      } else {
        throw new Error("获取执行日志失败")
      }
    } catch (err) {
      setError("加载执行日志失败")
      console.error("Failed to load logs:", err)
      notify.error("加载执行日志失败")
    } finally {
      setLoading(false)
    }
  }

  // 执行搜索
  const performSearch = () => {
    setCurrentPage(1)
    loadLogs()
  }

  // 重置搜索
  const resetSearch = () => {
    setSearchKeyword("")
    setFilterStatus("")
    setFilterJobId("")
    setCurrentPage(1)
    loadLogs({
      page: 1,
      page_size: pageSize(),
    })
  }

  // 刷新列表
  const refreshList = () => {
    loadLogs()
  }

  // 处理分页变化
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    loadLogs()
  }

  // 处理页面大小变化
  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setCurrentPage(1)
    loadLogs()
  }

  // 查看详情
  const viewLogDetail = async (log: InfraJobLog) => {
    try {
      setSelectedLog(log)
      onDetailModalOpen()

      // 如果需要获取更详细的信息，可以调用详情API
      // const response = await getJobLog(log.execution_id)
      // if (response.data) {
      //   setSelectedLog(response.data)
      // }
    } catch (err) {
      console.error("Failed to load log detail:", err)
      notify.error("获取日志详情失败")
    }
  }

  // 格式化时间
  const formatTime = (timeStr: string | undefined) => {
    if (!timeStr) return "未知时间"
    return new Date(timeStr).toLocaleString()
  }

  // 渲染结果详情
  const renderResultDetail = (log: InfraJobLog) => {
    if (!log.result_detail) return null

    try {
      const detail =
        typeof log.result_detail === "string"
          ? JSON.parse(log.result_detail)
          : log.result_detail

      return (
        <Accordion allowMultiple>
          <AccordionItem>
            <AccordionButton>
              <Text flex="1" textAlign="left">
                执行结果详情
              </Text>
              <AccordionIcon />
            </AccordionButton>
            <AccordionPanel>
              <Box
                as="pre"
                p="$3"
                borderRadius="$md"
                bg="$neutral3"
                fontFamily="monospace"
                fontSize="$sm"
                overflow="auto"
                style={{
                  "white-space": "pre-wrap",
                  display: "block",
                }}
              >
                {JSON.stringify(detail, null, 2)}
              </Box>
            </AccordionPanel>
          </AccordionItem>
        </Accordion>
      )
    } catch (err) {
      return (
        <Text fontSize="$sm" color="$danger9">
          结果详情解析失败
        </Text>
      )
    }
  }

  // 初始化加载
  createEffect(() => {
    loadLogs()
  })

  return (
    <VStack spacing="$4" alignItems="stretch" p="$4">
      {/* 页面标题 */}
      <HStack justifyContent="space-between" alignItems="center">
        <Text fontSize="$2xl" fontWeight="$bold">
          任务执行日志
        </Text>
        <Button
          leftIcon={<BsDownload />}
          variant="outline"
          onClick={() => {
            // TODO: 导出日志功能
            console.log("Export logs")
          }}
        >
          导出日志
        </Button>
      </HStack>

      {/* 搜索和过滤工具栏 */}
      <Box
        bg={bgColor()}
        p="$4"
        borderRadius="$md"
        border={`1px solid ${borderColor()}`}
      >
        <Grid
          templateColumns="repeat(auto-fit, minmax(200px, 1fr))"
          gap="$4"
          alignItems="end"
        >
          <GridItem>
            <Text fontSize="$sm" fontWeight="$medium" mb="$2">
              关键词搜索
            </Text>
            <Input
              placeholder="搜索任务名称或执行ID"
              value={searchKeyword()}
              onInput={(e) => setSearchKeyword(e.currentTarget.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter") {
                  performSearch()
                }
              }}
            />
          </GridItem>

          <GridItem>
            <Text fontSize="$sm" fontWeight="$medium" mb="$2">
              执行状态
            </Text>
            <Select value={filterStatus()} onChange={setFilterStatus}>
              <SelectTrigger>
                <SelectPlaceholder>全部状态</SelectPlaceholder>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectListbox>
                  <SelectOption value="">
                    <SelectOptionText>全部状态</SelectOptionText>
                  </SelectOption>
                  <SelectOption value="running">
                    <SelectOptionText>运行中</SelectOptionText>
                  </SelectOption>
                  <SelectOption value="success">
                    <SelectOptionText>成功</SelectOptionText>
                  </SelectOption>
                  <SelectOption value="failed">
                    <SelectOptionText>失败</SelectOptionText>
                  </SelectOption>
                  <SelectOption value="timeout">
                    <SelectOptionText>超时</SelectOptionText>
                  </SelectOption>
                  <SelectOption value="cancelled">
                    <SelectOptionText>已取消</SelectOptionText>
                  </SelectOption>
                </SelectListbox>
              </SelectContent>
            </Select>
          </GridItem>

          <GridItem>
            <Text fontSize="$sm" fontWeight="$medium" mb="$2">
              任务ID
            </Text>
            <Input
              placeholder="输入任务ID"
              value={filterJobId()}
              onInput={(e) => setFilterJobId(e.currentTarget.value)}
              type="number"
            />
          </GridItem>

          <GridItem>
            <HStack spacing="$2">
              <Button
                colorScheme="primary"
                leftIcon={<BsSearch />}
                onClick={performSearch}
              >
                搜索
              </Button>
              <Button
                variant="outline"
                leftIcon={<BsFilter />}
                onClick={resetSearch}
              >
                重置
              </Button>
              <IconButton
                aria-label="刷新"
                icon={<RiSystemRefreshLine />}
                variant="outline"
                onClick={refreshList}
              />
            </HStack>
          </GridItem>
        </Grid>
      </Box>

      {/* 错误提示 */}
      <Show when={error()}>
        <Alert status="danger">
          <AlertIcon />
          <AlertTitle>错误</AlertTitle>
          <AlertDescription>{error()}</AlertDescription>
        </Alert>
      </Show>

      {/* 日志列表 */}
      <Box
        bg={bgColor()}
        borderRadius="$md"
        border={`1px solid ${borderColor()}`}
        overflow="hidden"
      >
        <Show
          when={loading()}
          fallback={
            <Show
              when={logs().length > 0}
              fallback={
                <Box p="$8" textAlign="center">
                  <Text color="$neutral11">暂无执行日志</Text>
                </Box>
              }
            >
              <Table>
                <Thead>
                  <Tr>
                    <Th>任务信息</Th>
                    <Th>执行ID</Th>
                    <Th>触发方式</Th>
                    <Th>状态</Th>
                    <Th>执行时间</Th>
                    <Th>耗时</Th>
                    <Th>执行结果</Th>
                    <Th>操作</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  <For each={logs()}>
                    {(log) => (
                      <Tr>
                        <Td>
                          <VStack alignItems="start" spacing="$1">
                            <Text fontWeight="$medium">{log.job_name}</Text>
                            <Badge colorScheme="info">
                              {formatJobType(log.job_type)}
                            </Badge>
                            <Text fontSize="$xs" color="$neutral10">
                              ID: {log.job_id}
                            </Text>
                          </VStack>
                        </Td>
                        <Td>
                          <Text fontSize="$sm" fontFamily="mono">
                            {log.execution_id.substring(0, 8)}...
                          </Text>
                        </Td>
                        <Td>
                          <Badge
                            colorScheme={
                              log.trigger_type === "manual" ? "warning" : "info"
                            }
                          >
                            {log.trigger_type === "manual"
                              ? "手动"
                              : log.trigger_type === "schedule"
                                ? "定时"
                                : log.trigger_type === "retry"
                                  ? "重试"
                                  : log.trigger_type}
                          </Badge>
                        </Td>
                        <Td>
                          <Badge
                            colorScheme={
                              formatLogStatus(log.status).color as any
                            }
                          >
                            {formatLogStatus(log.status).text}
                          </Badge>
                        </Td>
                        <Td>
                          <VStack alignItems="start" spacing="$1">
                            <Text fontSize="$sm">
                              {formatTime(log.start_time)}
                            </Text>
                            <Show when={log.end_time}>
                              <Text fontSize="$xs" color="$neutral10">
                                至 {formatTime(log.end_time!)}
                              </Text>
                            </Show>
                          </VStack>
                        </Td>
                        <Td>
                          <Text fontSize="$sm">
                            {formatDuration(log.duration_ms)}
                          </Text>
                        </Td>
                        <Td>
                          <VStack alignItems="start" spacing="$1">
                            <Show when={log.job_type === "share_monitor"}>
                              <Text fontSize="$xs">
                                检查: {log.checked_shares}
                              </Text>
                              <Text fontSize="$xs" color="$success9">
                                新增: {log.found_new_files}
                              </Text>
                              <Text fontSize="$xs" color="$info9">
                                转存: {log.transferred_files}
                              </Text>
                              <Show when={log.failed_files > 0}>
                                <Text fontSize="$xs" color="$danger9">
                                  失败: {log.failed_files}
                                </Text>
                              </Show>
                            </Show>
                            <Show when={log.message}>
                              <Text
                                fontSize="$xs"
                                color="$neutral10"
                                noOfLines={2}
                              >
                                {log.message}
                              </Text>
                            </Show>
                          </VStack>
                        </Td>
                        <Td>
                          <IconButton
                            aria-label="查看详情"
                            icon={<BsEye />}
                            size="sm"
                            variant="outline"
                            onClick={() => viewLogDetail(log)}
                          />
                        </Td>
                      </Tr>
                    )}
                  </For>
                </Tbody>
              </Table>

              {/* 分页组件 */}
              <Box p="$4" borderTop={`1px solid ${borderColor()}`}>
                <HStack justifyContent="space-between" alignItems="center">
                  <Text fontSize="$sm" color="$neutral11">
                    共 {totalItems()} 条记录，第 {currentPage()} /{" "}
                    {Math.ceil(totalItems() / pageSize())} 页
                  </Text>
                  <HStack spacing="$2">
                    <Select
                      value={pageSize().toString()}
                      onChange={(value) => handlePageSizeChange(Number(value))}
                    >
                      <SelectTrigger w="$20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectListbox>
                          <SelectOption value="10">
                            <SelectOptionText>10 条/页</SelectOptionText>
                          </SelectOption>
                          <SelectOption value="20">
                            <SelectOptionText>20 条/页</SelectOptionText>
                          </SelectOption>
                          <SelectOption value="50">
                            <SelectOptionText>50 条/页</SelectOptionText>
                          </SelectOption>
                          <SelectOption value="100">
                            <SelectOptionText>100 条/页</SelectOptionText>
                          </SelectOption>
                        </SelectListbox>
                      </SelectContent>
                    </Select>

                    <Button
                      size="sm"
                      variant="outline"
                      disabled={currentPage() <= 1}
                      onClick={() => handlePageChange(currentPage() - 1)}
                    >
                      上一页
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      disabled={
                        currentPage() >= Math.ceil(totalItems() / pageSize())
                      }
                      onClick={() => handlePageChange(currentPage() + 1)}
                    >
                      下一页
                    </Button>
                  </HStack>
                </HStack>
              </Box>
            </Show>
          }
        >
          <Box p="$8" textAlign="center">
            <Spinner size="lg" />
            <Text mt="$4" color="$neutral11">
              加载中...
            </Text>
          </Box>
        </Show>
      </Box>

      {/* 详情模态框 */}
      <Modal
        opened={isDetailModalOpen()}
        onClose={onDetailModalClose}
        size="4xl"
      >
        <ModalOverlay />
        <ModalContent>
          <ModalCloseButton />
          <ModalHeader>执行日志详情</ModalHeader>
          <ModalBody>
            <Show
              when={selectedLog()}
              fallback={
                <Box textAlign="center" p="$4">
                  <Spinner />
                  <Text mt="$2">加载中...</Text>
                </Box>
              }
            >
              {(log) => (
                <VStack spacing="$6" alignItems="stretch">
                  {/* 基本信息 */}
                  <Box>
                    <Text fontSize="$lg" fontWeight="$semibold" mb="$4">
                      基本信息
                    </Text>
                    <Grid templateColumns="repeat(2, 1fr)" gap="$4">
                      <GridItem>
                        <VStack alignItems="start" spacing="$2">
                          <Text fontSize="$sm" color="$neutral11">
                            任务名称
                          </Text>
                          <Text fontWeight="$medium">{log().job_name}</Text>
                        </VStack>
                      </GridItem>
                      <GridItem>
                        <VStack alignItems="start" spacing="$2">
                          <Text fontSize="$sm" color="$neutral11">
                            任务类型
                          </Text>
                          <Badge colorScheme="info">
                            {formatJobType(log().job_type)}
                          </Badge>
                        </VStack>
                      </GridItem>
                      <GridItem>
                        <VStack alignItems="start" spacing="$2">
                          <Text fontSize="$sm" color="$neutral11">
                            执行ID
                          </Text>
                          <Text fontFamily="mono" fontSize="$sm">
                            {log().execution_id}
                          </Text>
                        </VStack>
                      </GridItem>
                      <GridItem>
                        <VStack alignItems="start" spacing="$2">
                          <Text fontSize="$sm" color="$neutral11">
                            触发方式
                          </Text>
                          <Badge
                            colorScheme={
                              log().trigger_type === "manual"
                                ? "warning"
                                : "info"
                            }
                          >
                            {log().trigger_type === "manual"
                              ? "手动执行"
                              : log().trigger_type === "schedule"
                                ? "定时执行"
                                : log().trigger_type === "retry"
                                  ? "重试执行"
                                  : log().trigger_type}
                          </Badge>
                        </VStack>
                      </GridItem>
                    </Grid>
                  </Box>

                  {/* 执行状态 */}
                  <Box>
                    <Text fontSize="$lg" fontWeight="$semibold" mb="$4">
                      执行状态
                    </Text>
                    <Grid templateColumns="repeat(2, 1fr)" gap="$4">
                      <GridItem>
                        <VStack alignItems="start" spacing="$2">
                          <Text fontSize="$sm" color="$neutral11">
                            状态
                          </Text>
                          <Badge
                            colorScheme={
                              formatLogStatus(log().status).color as any
                            }
                          >
                            {formatLogStatus(log().status).text}
                          </Badge>
                        </VStack>
                      </GridItem>
                      <GridItem>
                        <VStack alignItems="start" spacing="$2">
                          <Text fontSize="$sm" color="$neutral11">
                            执行耗时
                          </Text>
                          <Text fontWeight="$medium">
                            {formatDuration(log().duration_ms)}
                          </Text>
                        </VStack>
                      </GridItem>
                      <GridItem>
                        <VStack alignItems="start" spacing="$2">
                          <Text fontSize="$sm" color="$neutral11">
                            开始时间
                          </Text>
                          <Text>{formatTime(log().start_time)}</Text>
                        </VStack>
                      </GridItem>
                      <GridItem>
                        <VStack alignItems="start" spacing="$2">
                          <Text fontSize="$sm" color="$neutral11">
                            结束时间
                          </Text>
                          <Text>
                            {log().end_time
                              ? formatTime(log().end_time)
                              : "未结束"}
                          </Text>
                        </VStack>
                      </GridItem>
                    </Grid>
                  </Box>

                  {/* 执行结果统计 */}
                  <Show when={log().job_type === "share_monitor"}>
                    <Box>
                      <Text fontSize="$lg" fontWeight="$semibold" mb="$4">
                        执行结果统计
                      </Text>
                      <Grid templateColumns="repeat(4, 1fr)" gap="$4">
                        <GridItem>
                          <Box
                            textAlign="center"
                            p="$4"
                            bg="$info3"
                            borderRadius="$md"
                          >
                            <Text
                              fontSize="$2xl"
                              fontWeight="$bold"
                              color="$info11"
                            >
                              {log().checked_shares}
                            </Text>
                            <Text fontSize="$sm" color="$info11">
                              检查分享
                            </Text>
                          </Box>
                        </GridItem>
                        <GridItem>
                          <Box
                            textAlign="center"
                            p="$4"
                            bg="$success3"
                            borderRadius="$md"
                          >
                            <Text
                              fontSize="$2xl"
                              fontWeight="$bold"
                              color="$success11"
                            >
                              {log().found_new_files}
                            </Text>
                            <Text fontSize="$sm" color="$success11">
                              发现新文件
                            </Text>
                          </Box>
                        </GridItem>
                        <GridItem>
                          <Box
                            textAlign="center"
                            p="$4"
                            bg="$warning3"
                            borderRadius="$md"
                          >
                            <Text
                              fontSize="$2xl"
                              fontWeight="$bold"
                              color="$warning11"
                            >
                              {log().transferred_files}
                            </Text>
                            <Text fontSize="$sm" color="$warning11">
                              成功转存
                            </Text>
                          </Box>
                        </GridItem>
                        <GridItem>
                          <Box
                            textAlign="center"
                            p="$4"
                            bg="$danger3"
                            borderRadius="$md"
                          >
                            <Text
                              fontSize="$2xl"
                              fontWeight="$bold"
                              color="$danger11"
                            >
                              {log().failed_files}
                            </Text>
                            <Text fontSize="$sm" color="$danger11">
                              转存失败
                            </Text>
                          </Box>
                        </GridItem>
                      </Grid>
                    </Box>
                  </Show>

                  {/* 执行消息 */}
                  <Show when={log().message}>
                    <Box>
                      <Text fontSize="$lg" fontWeight="$semibold" mb="$4">
                        执行消息
                      </Text>
                      <Box
                        p="$4"
                        bg="$neutral3"
                        borderRadius="$md"
                        border={`1px solid ${borderColor()}`}
                      >
                        <Text style={{ "white-space": "pre-wrap" }}>
                          {log().message}
                        </Text>
                      </Box>
                    </Box>
                  </Show>

                  {/* 详细结果 */}
                  <Show when={log().result_detail}>
                    <Box>
                      <Text fontSize="$lg" fontWeight="$semibold" mb="$4">
                        详细结果
                      </Text>
                      {renderResultDetail(log())}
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

export default JobLogs
