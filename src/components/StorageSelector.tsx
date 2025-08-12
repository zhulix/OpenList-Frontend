import { Component, createEffect, For, Show } from "solid-js"
import {
  HStack,
  Box,
  Text,
  Select,
  SelectTrigger,
  SelectPlaceholder,
  SelectValue,
  SelectContent,
  SelectListbox,
  SelectOption,
  SelectOptionText,
  SelectOptionIndicator,
} from "@hope-ui/solid"
import { Storage } from "~/types"
import { useManageStorage } from "~/utils/manageStorageUtils"

interface StorageSelectorProps {
  onStorageSelected?: (storage: Storage) => void
}

export const StorageSelector: Component<StorageSelectorProps> = (props) => {
  const {
    getSelectedStorage,
    setSelectedStorage,
    getStorages,
    getLoading,
    loadStorages,
    getDriverIcon,
    getDriverName,
  } = useManageStorage()

  // Load storages on mount
  createEffect(() => {
    loadStorages()
  })

  const handleStorageChange = (value: string) => {
    const selectedStorage = getStorages().find(
      (storage) => storage.id.toString() === value,
    )
    if (selectedStorage) {
      setSelectedStorage(selectedStorage)
      props.onStorageSelected?.(selectedStorage)
    }
  }

  const getCurrentStorageId = () => {
    const current = getSelectedStorage()
    return current ? current.id.toString() : ""
  }

  return (
    <Box minW="240px" maxW="400px">
      <Show
        when={!getLoading()}
        fallback={
          <Box
            p="$3"
            border="1px solid $neutral6"
            borderRadius="$md"
            bg="$neutral1"
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <Text fontSize="$sm" color="$neutral11">
              加载中...
            </Text>
          </Box>
        }
      >
        <Select
          value={getCurrentStorageId()}
          onChange={handleStorageChange}
          size="md"
        >
          <SelectTrigger>
            <Show
              when={getSelectedStorage()}
              fallback={<SelectPlaceholder>请选择存储</SelectPlaceholder>}
            >
              {(storage) => (
                <SelectValue>
                  <HStack spacing="$2" alignItems="center">
                    <Box display="flex" alignItems="center">
                      {getDriverIcon(storage().driver)}
                    </Box>
                    <HStack spacing="$2" alignItems="center">
                      <Text fontSize="$sm" fontWeight="$semibold">
                        {getDriverName(storage().driver)}
                      </Text>
                      <Text fontSize="$sm" color="$neutral11">
                        - {storage().mount_path}
                      </Text>
                    </HStack>
                  </HStack>
                </SelectValue>
              )}
            </Show>
          </SelectTrigger>
          <SelectContent>
            <SelectListbox>
              <For each={getStorages()}>
                {(storage) => (
                  <SelectOption value={storage.id.toString()}>
                    <SelectOptionText>
                      <HStack spacing="$2" alignItems="center">
                        <Box display="flex" alignItems="center">
                          {getDriverIcon(storage.driver)}
                        </Box>
                        <HStack spacing="$2" alignItems="center">
                          <Text fontSize="$sm" fontWeight="$semibold">
                            {getDriverName(storage.driver)}
                          </Text>
                          <Text fontSize="$sm" color="$neutral11">
                            - {storage.mount_path}
                          </Text>
                        </HStack>
                      </HStack>
                    </SelectOptionText>
                    <SelectOptionIndicator />
                  </SelectOption>
                )}
              </For>
            </SelectListbox>
          </SelectContent>
        </Select>
      </Show>
    </Box>
  )
}

export default StorageSelector
