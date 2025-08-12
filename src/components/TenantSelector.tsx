import {
  Button,
  Menu,
  MenuButton,
  MenuContent,
  MenuItem,
  MenuTrigger,
  HStack,
  VStack,
  Text,
  Badge,
  Icon,
  Spinner,
  Box,
} from "@hope-ui/solid"
import { createSignal, createEffect, Show, For } from "solid-js"
import { IoChevronDown, IoCheckmark, IoBusiness } from "solid-icons/io"
import { useT } from "~/hooks"
import { notify, handleResp } from "~/utils"
import { switchTenant, getUserTenants } from "~/utils/tenant-api"
import {
  currentTenant,
  userTenants,
  setUserTenants,
  switchingTenant,
  setSwitchingTenant,
  updateCurrentTenant,
  getTenantDisplayName,
} from "~/store/tenant"
import { Tenant, getTenantStatusName } from "~/types/tenant"

interface TenantSelectorProps {
  compact?: boolean
  showStatus?: boolean
}

const TenantSelector = (props: TenantSelectorProps) => {
  const t = useT()
  const [loading, setLoading] = createSignal(false)
  const [isOpen, setIsOpen] = createSignal(false)

  // Load user tenants on mount
  createEffect(() => {
    if (userTenants().length === 0) {
      loadUserTenants()
    }
  })

  const loadUserTenants = async () => {
    setLoading(true)
    try {
      const resp = await getUserTenants()
      handleResp(resp, (data) => {
        setUserTenants(data)
      })
    } catch (error) {
      console.error("Failed to load user tenants:", error)
      notify.error(t("tenant.load_tenants_failed"))
    } finally {
      setLoading(false)
    }
  }

  const handleTenantSwitch = async (tenant: Tenant) => {
    if (tenant.id === currentTenant()?.id) {
      setIsOpen(false)
      return
    }

    setSwitchingTenant(true)
    try {
      const resp = await switchTenant({ tenant_id: tenant.id })
      handleResp(resp, (data) => {
        updateCurrentTenant(data.tenant, data.tenant_user)
        notify.success(t("tenant.switch_success", { name: data.tenant.name }))
        setIsOpen(false)
        // Reload the page to refresh all tenant-scoped data
        window.location.reload()
      })
    } catch (error) {
      console.error("Failed to switch tenant:", error)
      notify.error(t("tenant.switch_failed"))
    } finally {
      setSwitchingTenant(false)
    }
  }

  const current = currentTenant()
  const tenants = userTenants()

  if (props.compact) {
    return (
      <Menu isOpen={isOpen()} onOpenChange={setIsOpen}>
        <MenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            rightIcon={<IoChevronDown />}
            loading={switchingTenant()}
          >
            <HStack spacing="$2">
              <Icon as={IoBusiness} />
              <Text fontSize="$sm" fontWeight="$medium">
                {getTenantDisplayName(current)}
              </Text>
            </HStack>
          </Button>
        </MenuTrigger>
        <MenuContent minW="200px">
          <Show when={loading()}>
            <MenuItem disabled>
              <HStack spacing="$2">
                <Spinner size="sm" />
                <Text>{t("tenant.loading")}</Text>
              </HStack>
            </MenuItem>
          </Show>
          <Show when={!loading()}>
            <For each={tenants}>
              {(tenant) => (
                <MenuItem
                  onClick={() => handleTenantSwitch(tenant)}
                  disabled={switchingTenant()}
                >
                  <HStack spacing="$2" w="$full" justifyContent="space-between">
                    <VStack spacing="$1" alignItems="flex-start">
                      <Text fontSize="$sm" fontWeight="$medium">
                        {tenant.name}
                      </Text>
                      <Show when={props.showStatus}>
                        <Badge
                          size="sm"
                          colorScheme={
                            tenant.status === "active" ? "success" : "warning"
                          }
                        >
                          {getTenantStatusName(tenant.status)}
                        </Badge>
                      </Show>
                    </VStack>
                    <Show when={tenant.id === current?.id}>
                      <Icon as={IoCheckmark} color="$success9" />
                    </Show>
                  </HStack>
                </MenuItem>
              )}
            </For>
          </Show>
          <Show when={!loading() && tenants.length === 0}>
            <MenuItem disabled>
              <Text fontSize="$sm" color="$neutral10">
                {t("tenant.no_tenants")}
              </Text>
            </MenuItem>
          </Show>
        </MenuContent>
      </Menu>
    )
  }

  return (
    <Box>
      <Text fontSize="$sm" fontWeight="$medium" mb="$2">
        {t("tenant.current_tenant")}
      </Text>
      <Menu isOpen={isOpen()} onOpenChange={setIsOpen}>
        <MenuTrigger asChild>
          <Button
            variant="outline"
            rightIcon={<IoChevronDown />}
            loading={switchingTenant()}
            w="$full"
            justifyContent="space-between"
          >
            <HStack spacing="$3">
              <Icon as={IoBusiness} />
              <VStack spacing="$1" alignItems="flex-start">
                <Text fontSize="$sm" fontWeight="$medium">
                  {getTenantDisplayName(current)}
                </Text>
                <Show when={current && props.showStatus}>
                  <Badge
                    size="sm"
                    colorScheme={
                      current.status === "active" ? "success" : "warning"
                    }
                  >
                    {getTenantStatusName(current.status)}
                  </Badge>
                </Show>
              </VStack>
            </HStack>
          </Button>
        </MenuTrigger>
        <MenuContent minW="250px">
          <Show when={loading()}>
            <MenuItem disabled>
              <HStack spacing="$2">
                <Spinner size="sm" />
                <Text>{t("tenant.loading")}</Text>
              </HStack>
            </MenuItem>
          </Show>
          <Show when={!loading()}>
            <For each={tenants}>
              {(tenant) => (
                <MenuItem
                  onClick={() => handleTenantSwitch(tenant)}
                  disabled={switchingTenant()}
                >
                  <HStack spacing="$3" w="$full" justifyContent="space-between">
                    <VStack spacing="$1" alignItems="flex-start">
                      <Text fontSize="$sm" fontWeight="$medium">
                        {tenant.name}
                      </Text>
                      <Text fontSize="$xs" color="$neutral10">
                        {tenant.slug}
                      </Text>
                      <Show when={props.showStatus}>
                        <Badge
                          size="sm"
                          colorScheme={
                            tenant.status === "active" ? "success" : "warning"
                          }
                        >
                          {getTenantStatusName(tenant.status)}
                        </Badge>
                      </Show>
                    </VStack>
                    <Show when={tenant.id === current?.id}>
                      <Icon as={IoCheckmark} color="$success9" />
                    </Show>
                  </HStack>
                </MenuItem>
              )}
            </For>
          </Show>
          <Show when={!loading() && tenants.length === 0}>
            <MenuItem disabled>
              <Text fontSize="$sm" color="$neutral10">
                {t("tenant.no_tenants")}
              </Text>
            </MenuItem>
          </Show>
        </MenuContent>
      </Menu>
    </Box>
  )
}

export default TenantSelector
