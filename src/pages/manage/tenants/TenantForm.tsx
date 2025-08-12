import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  VStack,
  HStack,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectOption,
  Button,
  Text,
} from "@hope-ui/solid"
import { createSignal, createEffect, Show } from "solid-js"
import { useT } from "~/hooks"
import { notify, handleResp } from "~/utils"
import { createTenant, updateTenant } from "~/utils/tenant-api"
import {
  Tenant,
  TenantStatus,
  CreateTenantReq,
  UpdateTenantReq,
} from "~/types/tenant"

interface TenantFormProps {
  isOpen: boolean
  onClose: () => void
  tenant?: Tenant | null
  mode: "create" | "edit" | "view"
  onSuccess: () => void
}

const TenantForm = (props: TenantFormProps) => {
  const t = useT()
  const [loading, setLoading] = createSignal(false)
  const [formData, setFormData] = createSignal({
    name: "",
    slug: "",
    domain: "",
    description: "",
    settings: "",
    status: TenantStatus.ACTIVE,
  })

  // Reset form when modal opens/closes or tenant changes
  createEffect(() => {
    if (props.isOpen && props.tenant) {
      setFormData({
        name: props.tenant.name || "",
        slug: props.tenant.slug || "",
        domain: props.tenant.domain || "",
        description: props.tenant.description || "",
        settings: props.tenant.settings || "",
        status: props.tenant.status || TenantStatus.ACTIVE,
      })
    } else if (props.isOpen && !props.tenant) {
      setFormData({
        name: "",
        slug: "",
        domain: "",
        description: "",
        settings: "",
        status: TenantStatus.ACTIVE,
      })
    }
  })

  const updateFormData = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const generateSlug = () => {
    const name = formData().name
    if (name && !formData().slug) {
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .substring(0, 50)
      updateFormData("slug", slug)
    }
  }

  const handleSubmit = async (e: Event) => {
    e.preventDefault()

    const data = formData()
    if (!data.name.trim()) {
      notify.error(t("tenant.name_required"))
      return
    }

    setLoading(true)
    try {
      if (props.mode === "create") {
        const createData: CreateTenantReq = {
          name: data.name.trim(),
          slug: data.slug.trim() || undefined,
          domain: data.domain.trim() || undefined,
          description: data.description.trim() || undefined,
          settings: data.settings.trim() || undefined,
        }

        const resp = await createTenant(createData)
        handleResp(resp, () => {
          notify.success(t("tenant.create_success"))
          props.onSuccess()
        })
      } else if (props.mode === "edit" && props.tenant) {
        const updateData: UpdateTenantReq = {
          name: data.name.trim(),
          slug: data.slug.trim(),
          domain: data.domain.trim() || undefined,
          description: data.description.trim() || undefined,
          settings: data.settings.trim() || undefined,
          status: data.status,
        }

        const resp = await updateTenant(props.tenant.id, updateData)
        handleResp(resp, () => {
          notify.success(t("tenant.update_success"))
          props.onSuccess()
        })
      }
    } catch (error) {
      console.error("Failed to save tenant:", error)
      notify.error(t("tenant.save_failed"))
    } finally {
      setLoading(false)
    }
  }

  const isReadonly = () => props.mode === "view"
  const isEdit = () => props.mode === "edit"
  const isCreate = () => props.mode === "create"

  const getTitle = () => {
    switch (props.mode) {
      case "create":
        return t("tenant.create")
      case "edit":
        return t("tenant.edit")
      case "view":
        return t("tenant.view")
      default:
        return t("tenant.form")
    }
  }

  return (
    <Modal isOpen={props.isOpen} onClose={props.onClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{getTitle()}</ModalHeader>
        <ModalCloseButton />

        <form onSubmit={handleSubmit}>
          <ModalBody>
            <VStack spacing="$4" align="stretch">
              <FormControl required>
                <FormLabel>{t("tenant.name")}</FormLabel>
                <Input
                  value={formData().name}
                  onInput={(e) => updateFormData("name", e.currentTarget.value)}
                  onBlur={generateSlug}
                  placeholder={t("tenant.name_placeholder")}
                  disabled={isReadonly()}
                />
              </FormControl>

              <FormControl required>
                <FormLabel>{t("tenant.slug")}</FormLabel>
                <Input
                  value={formData().slug}
                  onInput={(e) => updateFormData("slug", e.currentTarget.value)}
                  placeholder={t("tenant.slug_placeholder")}
                  disabled={
                    isReadonly() ||
                    (isEdit() && props.tenant?.slug === "default")
                  }
                />
                <Text fontSize="$sm" color="$neutral10">
                  {t("tenant.slug_help")}
                </Text>
              </FormControl>

              <FormControl>
                <FormLabel>{t("tenant.domain")}</FormLabel>
                <Input
                  value={formData().domain}
                  onInput={(e) =>
                    updateFormData("domain", e.currentTarget.value)
                  }
                  placeholder={t("tenant.domain_placeholder")}
                  disabled={isReadonly()}
                />
                <Text fontSize="$sm" color="$neutral10">
                  {t("tenant.domain_help")}
                </Text>
              </FormControl>

              <FormControl>
                <FormLabel>{t("tenant.description")}</FormLabel>
                <Textarea
                  value={formData().description}
                  onInput={(e) =>
                    updateFormData("description", e.currentTarget.value)
                  }
                  placeholder={t("tenant.description_placeholder")}
                  disabled={isReadonly()}
                  rows={3}
                />
              </FormControl>

              <Show when={isEdit()}>
                <FormControl>
                  <FormLabel>{t("tenant.status")}</FormLabel>
                  <Select
                    value={formData().status}
                    onChange={(value) => updateFormData("status", value)}
                    disabled={isReadonly() || props.tenant?.slug === "default"}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectOption value={TenantStatus.ACTIVE}>
                        {t("tenant.status_active")}
                      </SelectOption>
                      <SelectOption value={TenantStatus.SUSPENDED}>
                        {t("tenant.status_suspended")}
                      </SelectOption>
                      <SelectOption value={TenantStatus.INACTIVE}>
                        {t("tenant.status_inactive")}
                      </SelectOption>
                    </SelectContent>
                  </Select>
                </FormControl>
              </Show>

              <FormControl>
                <FormLabel>{t("tenant.settings")}</FormLabel>
                <Textarea
                  value={formData().settings}
                  onInput={(e) =>
                    updateFormData("settings", e.currentTarget.value)
                  }
                  placeholder={t("tenant.settings_placeholder")}
                  disabled={isReadonly()}
                  rows={4}
                />
                <Text fontSize="$sm" color="$neutral10">
                  {t("tenant.settings_help")}
                </Text>
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter>
            <HStack spacing="$3">
              <Button variant="ghost" onClick={props.onClose}>
                {t("common.cancel")}
              </Button>
              <Show when={!isReadonly()}>
                <Button type="submit" colorScheme="primary" loading={loading()}>
                  {isCreate() ? t("common.create") : t("common.save")}
                </Button>
              </Show>
            </HStack>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  )
}

export default TenantForm
