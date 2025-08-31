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
  Grid,
  GridItem,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
} from "@hope-ui/solid"
import {
  BsPlus,
  BsPlay,
  BsPause,
  BsTrash,
  BsEye,
  BsGear,
  BsSearch,
  BsFilter,
} from "solid-icons/bs"
import { RiSystemRefreshLine } from "solid-icons/ri"
import { useNavigate } from "@solidjs/router"
import { InfraJob, InfraJobStatus, JobListParams } from "~/types/infra-job"
import { notify } from "~/utils"
import {
  getJobList,
  deleteJob,
  executeJob,
  updateJob,
  formatJobStatus,
  formatJobType,
  getNextRunTimeDisplay,
} from "~/utils/infra-job-api"
import JobForm from "./JobForm"

const InfraJobManagement: Component = () => {
  const navigate = useNavigate()

  // 状态管理
  const [jobs, setJobs] = createSignal<InfraJob[]>([])
  const [loading, setLoading] = createSignal(false)
  const [error, setError] = createSignal("")
  const [selectedJobs, setSelectedJobs] = createSignal<number[]>([])

  // 分页状态
  const [currentPage, setCurrentPage] = createSignal(1)
  const [pageSize, setPageSize] = createSignal(20)
  const [totalItems, setTotalItems] = createSignal(0)

  // 搜索和过滤状态
  const [searchKeyword, setSearchKeyword] = createSignal("")
  const [filterStatus, setFilterStatus] = createSignal("")
  const [filterJobType, setFilterJobType] = createSignal("")

  // 模态框状态
  const {
    isOpen: isDeleteModalOpen,
    onOpen: onDeleteModalOpen,
    onClose: onDeleteModalClose,
  } = createDisclosure()

  const {
    isOpen: isJobModalOpen,
    onOpen: onJobModalOpen,
    onClose: onJobModalClose,
  } = createDisclosure()

  const [selectedJob, setSelectedJob] = createSignal<InfraJob | null>(null)
  const [deleteLoading, setDeleteLoading] = createSignal(false)
  const [jobModalMode, setJobModalMode] = createSignal<"create" | "edit">(
    "create",
  )
  const [editingJobId, setEditingJobId] = createSignal<string | undefined>()

  // 颜色主题
  const bgColor = useColorModeValue("white", "neutral.800")()
  const borderColor = useColorModeValue("neutral.200", "neutral.600")()

  // 获取当前搜索参数
  const getCurrentSearchParams = (): JobListParams => ({
    page: currentPage(),
    page_size: pageSize(),
    keyword: searchKeyword() || undefined,
    status: filterStatus() || undefined,
    job_type: filterJobType() || undefined,
  })

  // 加载任务列表
  const loadJobs = async (params?: JobListParams) => {
    try {
      setLoading(true)
      setError("")

      const searchParams = params || getCurrentSearchParams()
      const response = await getJobList(searchParams)
      if (response.code === 200 && response.data) {
        setJobs(response.data.items || [])
        setTotalItems(response.data.total || 0)
      } else {
        throw new Error(response.message || "获取任务列表失败")
      }
    } catch (err) {
      setError("加载任务列表失败")
      console.error("Failed to load jobs:", err)
      notify.error("加载任务列表失败")
    } finally {
      setLoading(false)
    }
  }

  // 执行搜索
  const performSearch = () => {
    setCurrentPage(1)
    loadJobs()
  }

  // 重置搜索
  const resetSearch = () => {
    setSearchKeyword("")
    setFilterStatus("")
    setFilterJobType("")
    setCurrentPage(1)
    loadJobs({
      page: 1,
      page_size: pageSize(),
    })
  }

  // 刷新列表
  const refreshList = () => {
    loadJobs()
  }

  // 处理分页变化
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    loadJobs()
  }

  // 处理页面大小变化
  const handlePageSizeChange = (size: number) => {
    setPageSize(size)
    setCurrentPage(1)
    loadJobs()
  }

  // 选择任务
  const toggleJobSelection = (jobId: number) => {
    const selected = selectedJobs()
    if (selected.includes(jobId)) {
      setSelectedJobs(selected.filter((id) => id !== jobId))
    } else {
      setSelectedJobs([...selected, jobId])
    }
  }

  // 全选/取消全选
  const toggleSelectAll = () => {
    const allJobIds = jobs().map((job) => job.id)
    if (selectedJobs().length === allJobIds.length) {
      setSelectedJobs([])
    } else {
      setSelectedJobs(allJobIds)
    }
  }

  // 立即执行任务
  const handleExecuteJob = async (job: InfraJob) => {
    try {
      const response = await executeJob(job.id)
      if (response.code === 200) {
        notify.success(`任务 "${job.job_name}" 已开始执行`)
        refreshList()
      } else {
        throw new Error(response.message || "执行任务失败")
      }
    } catch (err) {
      console.error("Failed to execute job:", err)
      notify.error("执行任务失败")
    }
  }

  // 更新任务状态
  const handleUpdateJobStatus = async (
    job: InfraJob,
    status: InfraJobStatus,
  ) => {
    try {
      const response = await updateJob(job.id, { status })
      if (response.code === 200) {
        notify.success(`任务状态已更新为 "${formatJobStatus(status).text}"`)
        refreshList()
      } else {
        throw new Error(response.message || "更新任务状态失败")
      }
    } catch (err) {
      console.error("Failed to update job status:", err)
      notify.error("更新任务状态失败")
    }
  }

  // 删除任务
  const handleDeleteJob = async () => {
    const job = selectedJob()
    if (!job) return

    try {
      setDeleteLoading(true)
      const response = await deleteJob(job.id)
      if (response.code === 200) {
        notify.success(`任务 "${job.job_name}" 已删除`)
        onDeleteModalClose()
        refreshList()
      } else {
        throw new Error(response.message || "删除任务失败")
      }
    } catch (err) {
      console.error("Failed to delete job:", err)
      notify.error("删除任务失败")
    } finally {
      setDeleteLoading(false)
    }
  }

  // 打开删除确认模态框
  const openDeleteModal = (job: InfraJob) => {
    setSelectedJob(job)
    onDeleteModalOpen()
  }

  // 打开创建任务模态框
  const openCreateModal = () => {
    setJobModalMode("create")
    setEditingJobId(undefined)
    onJobModalOpen()
  }

  // 打开编辑任务模态框
  const openEditModal = (job: InfraJob) => {
    setJobModalMode("edit")
    setEditingJobId(job.id.toString())
    onJobModalOpen()
  }

  // 初始化加载
  createEffect(() => {
    loadJobs()
  })

  return (
    <VStack spacing="$4" alignItems="stretch" p="$4">
      {/* 页面标题 */}
      <HStack justifyContent="space-between" alignItems="center">
        <Text fontSize="$2xl" fontWeight="$bold">
          定时任务管理
        </Text>
        <Button
          colorScheme="primary"
          leftIcon={<BsPlus />}
          onClick={openCreateModal}
        >
          创建任务
        </Button>
      </HStack>

      {/* 搜索和过滤工具栏 */}
      <Box
        bg={bgColor}
        p="$4"
        borderRadius="$md"
        border={`1px solid ${borderColor}`}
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
              placeholder="搜索任务名称或描述"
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
              任务状态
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
                  <SelectOption value="enabled">
                    <SelectOptionText>启用</SelectOptionText>
                  </SelectOption>
                  <SelectOption value="disabled">
                    <SelectOptionText>禁用</SelectOptionText>
                  </SelectOption>
                  <SelectOption value="paused">
                    <SelectOptionText>暂停</SelectOptionText>
                  </SelectOption>
                </SelectListbox>
              </SelectContent>
            </Select>
          </GridItem>

          <GridItem>
            <Text fontSize="$sm" fontWeight="$medium" mb="$2">
              任务类型
            </Text>
            <Select value={filterJobType()} onChange={setFilterJobType}>
              <SelectTrigger>
                <SelectPlaceholder>全部类型</SelectPlaceholder>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectListbox>
                  <SelectOption value="">
                    <SelectOptionText>全部类型</SelectOptionText>
                  </SelectOption>
                  <SelectOption value="share_monitor">
                    <SelectOptionText>分享监控</SelectOptionText>
                  </SelectOption>
                  <SelectOption value="cleanup">
                    <SelectOptionText>清理任务</SelectOptionText>
                  </SelectOption>
                  <SelectOption value="sync">
                    <SelectOptionText>同步任务</SelectOptionText>
                  </SelectOption>
                </SelectListbox>
              </SelectContent>
            </Select>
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

      {/* 任务列表 */}
      <Box
        bg={bgColor}
        borderRadius="$md"
        border={`1px solid ${borderColor}`}
        overflow="hidden"
      >
        <Show
          when={loading()}
          fallback={
            <Show
              when={jobs().length > 0}
              fallback={
                <Box p="$8" textAlign="center">
                  <Text color="$neutral11">暂无任务数据</Text>
                </Box>
              }
            >
              <Table>
                <Thead>
                  <Tr>
                    <Th>
                      <Checkbox
                        checked={
                          selectedJobs().length === jobs().length &&
                          jobs().length > 0
                        }
                        indeterminate={
                          selectedJobs().length > 0 &&
                          selectedJobs().length < jobs().length
                        }
                        onChange={toggleSelectAll}
                      />
                    </Th>
                    <Th>任务名称</Th>
                    <Th>任务类型</Th>
                    <Th>状态</Th>
                    <Th>调度配置</Th>
                    <Th>下次执行</Th>
                    <Th>执行统计</Th>
                    <Th>创建时间</Th>
                    <Th>操作</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  <For each={jobs()}>
                    {(job) => (
                      <Tr>
                        <Td>
                          <Checkbox
                            checked={selectedJobs().includes(job.id)}
                            onChange={() => toggleJobSelection(job.id)}
                          />
                        </Td>
                        <Td>
                          <VStack alignItems="start" spacing="$1">
                            <Text fontWeight="$medium">{job.job_name}</Text>
                            <Show when={job.description}>
                              <Text fontSize="$sm" color="$neutral11">
                                {job.description}
                              </Text>
                            </Show>
                            <Text fontSize="$xs" color="$neutral10">
                              Key: {job.job_key}
                            </Text>
                          </VStack>
                        </Td>
                        <Td>
                          <Badge colorScheme="info">
                            {formatJobType(job.job_type)}
                          </Badge>
                        </Td>
                        <Td>
                          <Badge
                            colorScheme={
                              formatJobStatus(job.status).color as any
                            }
                          >
                            {formatJobStatus(job.status).text}
                          </Badge>
                        </Td>
                        <Td>
                          <VStack alignItems="start" spacing="$1">
                            <Show
                              when={job.cron_expression}
                              fallback={
                                <Text fontSize="$sm">
                                  间隔: {job.interval_seconds}秒
                                </Text>
                              }
                            >
                              <Text fontSize="$sm">
                                Cron: {job.cron_expression}
                              </Text>
                            </Show>
                            <Text fontSize="$xs" color="$neutral10">
                              重试: {job.max_retry_count}次
                            </Text>
                          </VStack>
                        </Td>
                        <Td>
                          <VStack alignItems="start" spacing="$1">
                            <Text fontSize="$sm">
                              {getNextRunTimeDisplay(job.next_run_time)}
                            </Text>
                            <Show when={job.last_run_time}>
                              <Text fontSize="$xs" color="$neutral10">
                                上次:{" "}
                                {new Date(job.last_run_time!).toLocaleString()}
                              </Text>
                            </Show>
                          </VStack>
                        </Td>
                        <Td>
                          <VStack alignItems="start" spacing="$1">
                            <Text fontSize="$sm">
                              总计: {job.total_run_count}
                            </Text>
                            <HStack spacing="$2">
                              <Text fontSize="$xs" color="$success9">
                                成功: {job.success_count}
                              </Text>
                              <Text fontSize="$xs" color="$danger9">
                                失败: {job.fail_count}
                              </Text>
                            </HStack>
                          </VStack>
                        </Td>
                        <Td>
                          <Text fontSize="$sm">
                            {new Date(job.created_at).toLocaleString()}
                          </Text>
                        </Td>
                        <Td>
                          <HStack spacing="$1">
                            <Tooltip label="立即执行">
                              <IconButton
                                aria-label="执行"
                                icon={<BsPlay />}
                                size="sm"
                                variant="outline"
                                colorScheme="success"
                                onClick={() => handleExecuteJob(job)}
                                disabled={
                                  job.status === InfraJobStatus.DISABLED
                                }
                              />
                            </Tooltip>

                            <Show
                              when={job.status === InfraJobStatus.ENABLED}
                              fallback={
                                <Tooltip label="启用">
                                  <IconButton
                                    aria-label="启用"
                                    icon={<BsPlay />}
                                    size="sm"
                                    variant="outline"
                                    colorScheme="success"
                                    onClick={() =>
                                      handleUpdateJobStatus(
                                        job,
                                        InfraJobStatus.ENABLED,
                                      )
                                    }
                                  />
                                </Tooltip>
                              }
                            >
                              <Tooltip label="暂停">
                                <IconButton
                                  aria-label="暂停"
                                  icon={<BsPause />}
                                  size="sm"
                                  variant="outline"
                                  colorScheme="warning"
                                  onClick={() =>
                                    handleUpdateJobStatus(
                                      job,
                                      InfraJobStatus.PAUSED,
                                    )
                                  }
                                />
                              </Tooltip>
                            </Show>

                            <Tooltip label="查看日志">
                              <IconButton
                                aria-label="查看日志"
                                icon={<BsEye />}
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  navigate(
                                    `/@manage/infra-job/logs?job_id=${job.id}`,
                                  )
                                }
                              />
                            </Tooltip>

                            <Tooltip label="编辑">
                              <IconButton
                                aria-label="编辑"
                                icon={<BsGear />}
                                size="sm"
                                variant="outline"
                                onClick={() => openEditModal(job)}
                              />
                            </Tooltip>

                            <Tooltip label="删除">
                              <IconButton
                                aria-label="删除"
                                icon={<BsTrash />}
                                size="sm"
                                variant="outline"
                                colorScheme="danger"
                                onClick={() => openDeleteModal(job)}
                              />
                            </Tooltip>
                          </HStack>
                        </Td>
                      </Tr>
                    )}
                  </For>
                </Tbody>
              </Table>

              {/* 分页组件 */}
              <Box p="$4" borderTop={`1px solid ${borderColor}`}>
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

      {/* 删除确认模态框 */}
      <Modal opened={isDeleteModalOpen()} onClose={onDeleteModalClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalCloseButton />
          <ModalHeader>确认删除</ModalHeader>
          <ModalBody>
            <Text>确定要删除任务 "{selectedJob()?.job_name}" 吗？</Text>
            <Text mt="$2" fontSize="$sm" color="$danger9">
              此操作不可撤销，任务的所有执行日志也将被删除。
            </Text>
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" mr="$3" onClick={onDeleteModalClose}>
              取消
            </Button>
            <Button
              colorScheme="danger"
              loading={deleteLoading()}
              onClick={handleDeleteJob}
            >
              确认删除
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* 创建/编辑任务弹窗 */}
      <Modal opened={isJobModalOpen()} onClose={onJobModalClose} size="6xl">
        <ModalOverlay />
        <ModalContent
          maxH="95vh"
          h="95vh"
          display="flex"
          flexDirection="column"
        >
          <ModalCloseButton />
          <ModalHeader>
            {jobModalMode() === "create" ? "创建任务" : "编辑任务"}
          </ModalHeader>
          <ModalBody
            p="$0"
            flex="1"
            display="flex"
            flexDirection="column"
            overflow="hidden"
          >
            <Box
              flex="1"
              display="flex"
              flexDirection="column"
              overflow="hidden"
            >
              <JobForm
                mode={jobModalMode()}
                jobId={editingJobId()}
                onSuccess={() => {
                  onJobModalClose()
                  loadJobs() // 重新加载任务列表
                }}
              />
            </Box>
          </ModalBody>
        </ModalContent>
      </Modal>
    </VStack>
  )
}

export default InfraJobManagement
