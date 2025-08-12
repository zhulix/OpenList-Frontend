import {
  VStack,
  HStack,
  Button,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  Text,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  createDisclosure,
  Spinner,
  Box,
  Heading,
} from "@hope-ui/solid"
import { createSignal, createEffect, Show, For } from "solid-js"
import { IoAdd, IoEllipsisVertical, IoCreate, IoEye } from "solid-icons/io"
import { useT } from "~/hooks"
import { notify, handleResp } from "~/utils"
import { listTenants, deleteTenant } from "~/utils/tenant-api"
import { Tenant, getTenantStatusName } from "~/types/tenant"
import { Paginator } from "~/components"
import { DeletePopover } from "../common/DeletePopover"
import TenantForm from "./TenantForm"

const TenantList = () => {
  const t = useT()
  const [tenants, setTenants] = createSignal<Tenant[]>([])
  const [loading, setLoading] = createSignal(false)
  const [total, setTotal] = createSignal(0)
  const [page, setPage] = createSignal(1)
  const [pageSize] = createSignal(10)
  const [selectedTenant, setSelectedTenant] = createSignal<Tenant | null>(null)
  const [formMode, setFormMode] = createSignal<"create" | "edit" | "view">(
    "create",
  )

  const {
    isOpen: isFormOpen,
    onOpen: onFormOpen,
    onClose: onFormClose,
  } = createDisclosure()

  // Load tenants on mount and when page changes
  createEffect(() => {
    loadTenants()
  })

  const loadTenants = async () => {
    setLoading(true)
    try {
      const resp = await listTenants(page(), pageSize())
      handleResp(resp, (data) => {
        setTenants(data.tenants)
        setTotal(data.total)
      })
    } catch (error) {
      console.error("Failed to load tenants:", error)
      notify.error(t("tenant.load_failed"))
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setSelectedTenant(null)
    setFormMode("create")
    onFormOpen()
  }

  const handleEdit = (tenant: Tenant) => {
    setSelectedTenant(tenant)
    setFormMode("edit")
    onFormOpen()
  }

  const handleView = (tenant: Tenant) => {
    setSelectedTenant(tenant)
    setFormMode("view")
    onFormOpen()
  }

  const handleDelete = async (tenant: Tenant) => {
    if (tenant.slug === "default") {
      notify.error(t("tenant.cannot_delete_default"))
      return
    }

    try {
      const resp = await deleteTenant(tenant.id)
      handleResp(resp, () => {
        notify.success(t("tenant.delete_success"))
        loadTenants()
      })
    } catch (error) {
      console.error("Failed to delete tenant:", error)
      notify.error(t("tenant.delete_failed"))
    }
  }

  const handleFormSuccess = () => {
    onFormClose()
    loadTenants()
  }

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "active":
        return "success"
      case "suspended":
        return "warning"
      case "inactive":
        return "neutral"
      default:
        return "neutral"
    }
  }

  return (
    <VStack spacing="$6" alignItems="stretch">
      <HStack justifyContent="space-between" alignItems="center">
        <Heading size="lg">{t("tenant.management")}</Heading>
        <Button
          leftIcon={<IoAdd />}
          onClick={handleCreate}
          colorScheme="primary"
        >
          {t("tenant.create")}
        </Button>
      </HStack>

      <Box>
        <Show when={loading()}>
          <HStack justifyContent="center" py="$8">
            <Spinner size="lg" />
          </HStack>
        </Show>

        <Show when={!loading()}>
          <Table>
            <Thead>
              <Tr>
                <Th>{t("tenant.name")}</Th>
                <Th>{t("tenant.slug")}</Th>
                <Th>{t("tenant.domain")}</Th>
                <Th>{t("tenant.status")}</Th>
                <Th>{t("tenant.created_at")}</Th>
                <Th width="$12">{t("common.actions")}</Th>
              </Tr>
            </Thead>
            <Tbody>
              <For each={tenants()}>
                {(tenant) => (
                  <Tr>
                    <Td>
                      <VStack spacing="$1" alignItems="flex-start">
                        <Text fontWeight="$medium">{tenant.name}</Text>
                        <Show when={tenant.description}>
                          <Text fontSize="$sm" color="$neutral10">
                            {tenant.description}
                          </Text>
                        </Show>
                      </VStack>
                    </Td>
                    <Td>
                      <Text fontFamily="$mono" fontSize="$sm">
                        {tenant.slug}
                      </Text>
                    </Td>
                    <Td>
                      <Show
                        when={tenant.domain}
                        fallback={
                          <Text fontSize="$sm" color="$neutral10">
                            {t("common.none")}
                          </Text>
                        }
                      >
                        <Text fontSize="$sm">{tenant.domain}</Text>
                      </Show>
                    </Td>
                    <Td>
                      <Badge colorScheme={getStatusBadgeColor(tenant.status)}>
                        {getTenantStatusName(tenant.status)}
                      </Badge>
                    </Td>
                    <Td>
                      <Text fontSize="$sm">
                        {new Date(tenant.created_at).toLocaleDateString()}
                      </Text>
                    </Td>
                    <Td>
                      <Menu>
                        <MenuTrigger
                          as={IconButton}
                          aria-label="Actions"
                          icon={<IoEllipsisVertical />}
                          variant="ghost"
                          size="sm"
                        />
                        <MenuContent>
                          <MenuItem
                            icon={<IoEye />}
                            onClick={() => handleView(tenant)}
                          >
                            {t("common.view")}
                          </MenuItem>
                          <MenuItem
                            icon={<IoCreate />}
                            onClick={() => handleEdit(tenant)}
                          >
                            {t("common.edit")}
                          </MenuItem>
                          <Show when={tenant.slug !== "default"}>
                            <DeletePopover
                              name={tenant.name}
                              onClick={() => handleDelete(tenant)}
                            />
                          </Show>
                        </MenuContent>
                      </Menu>
                    </Td>
                  </Tr>
                )}
              </For>
            </Tbody>
          </Table>

          <Show when={tenants().length === 0}>
            <VStack spacing="$4" py="$8">
              <Text color="$neutral10">{t("tenant.no_tenants")}</Text>
              <Button
                leftIcon={<IoAdd />}
                onClick={handleCreate}
                colorScheme="primary"
                variant="outline"
              >
                {t("tenant.create_first")}
              </Button>
            </VStack>
          </Show>
        </Show>

        <Show when={total() > pageSize()}>
          <Paginator
            defaultCurrent={page()}
            total={total()}
            defaultPageSize={pageSize()}
            onChange={setPage}
          />
        </Show>
      </Box>

      <TenantForm
        isOpen={isFormOpen()}
        onClose={onFormClose}
        tenant={selectedTenant()}
        mode={formMode()}
        onSuccess={handleFormSuccess}
      />
    </VStack>
  )
}

export default TenantList
