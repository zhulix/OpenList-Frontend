import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  VStack,
  Box,
} from "@hope-ui/solid"
import { createMemo, For, Show } from "solid-js"
import { useT } from "~/hooks"
import { hoverColor, pathDir } from "~/utils"
import { refreshManageView } from "~/utils/managePathUtils"
import {
  getManageCurrentPath,
  setManageCurrentPath,
  resetManagePathToStorage,
  hasManageStorageSelected,
} from "~/utils/managePathUtils"
import { getManageSelectedStorage } from "~/utils/manageStorageUtils"
import { objStore, State } from "~/store"
import { StorageSelector } from "~/components/StorageSelector"
import { Storage } from "~/types"

// Breadcrumb item interface for better type safety and clarity
interface BreadcrumbItemData {
  name: string
  path: string
  isClickable: boolean
}

export const ManageNav = () => {
  const currentPath = getManageCurrentPath
  const t = useT()

  // Handle storage selection
  const handleStorageSelected = (storage: Storage) => {
    console.log("Storage selected:", storage.driver, storage.mount_path)
    // Reset path to storage root when storage changes
    resetManagePathToStorage()
    // Refresh the file list to load the new storage content
    setTimeout(() => {
      refreshManageView(false, true)
    }, 100)
  }

  // Build breadcrumb items with proper paths and metadata
  const breadcrumbItems = createMemo((): BreadcrumbItemData[] => {
    // Only show breadcrumbs if storage is selected
    if (!hasManageStorageSelected()) {
      return []
    }

    const selectedStorage = getManageSelectedStorage()
    if (!selectedStorage) {
      return []
    }

    const path = currentPath()
    const isFileView = objStore.state === State.File

    // For file view, use parent directory path
    const basePath = isFileView ? pathDir(path) : path

    const items: BreadcrumbItemData[] = []

    // Always add storage root item
    items.push({
      name: t("manage.sidemenu.home"),
      path: selectedStorage.mount_path,
      isClickable: true,
    })

    // Add directory segments relative to storage mount path
    if (basePath !== selectedStorage.mount_path) {
      // Get relative path from storage mount path
      let relativePath = basePath
      if (basePath.startsWith(selectedStorage.mount_path)) {
        relativePath = basePath.substring(selectedStorage.mount_path.length)
        if (relativePath.startsWith("/")) {
          relativePath = relativePath.substring(1)
        }
      }

      if (relativePath) {
        const segments = relativePath.split("/").filter(Boolean)
        for (let i = 0; i < segments.length; i++) {
          const segmentPath =
            selectedStorage.mount_path +
            "/" +
            segments.slice(0, i + 1).join("/")
          items.push({
            name: segments[i],
            path: segmentPath,
            isClickable: true,
          })
        }
      }
    }

    // Add file name if viewing a file
    if (isFileView) {
      items.push({
        name: objStore.obj.name,
        path: path, // Full path including file
        isClickable: false, // Files are not clickable in breadcrumbs
      })
    }

    return items
  })

  const handleBreadcrumbClick = (item: BreadcrumbItemData) => {
    if (item.isClickable) {
      setManageCurrentPath(item.path)
    }
  }

  // Show breadcrumbs when we have more than one item
  const shouldShowBreadcrumbs = createMemo(() => {
    return breadcrumbItems().length > 1
  })

  return (
    <VStack spacing="$3" alignItems="stretch" w="$full">
      {/* Storage Selector - positioned at the left with full width container */}
      <Box w="$full" display="flex" justifyContent="flex-start">
        <StorageSelector onStorageSelected={handleStorageSelected} />
      </Box>

      {/* Breadcrumbs - only show when storage is selected and we have breadcrumbs */}
      <Show when={shouldShowBreadcrumbs()}>
        <Box w="$full" display="flex" justifyContent="flex-start">
          <Breadcrumb spacing="$1" fontSize="$sm">
            <For each={breadcrumbItems()}>
              {(item, i) => (
                <>
                  <BreadcrumbItem>
                    <BreadcrumbLink
                      cursor={item.isClickable ? "pointer" : "default"}
                      color={item.isClickable ? undefined : "$neutral11"}
                      _hover={
                        item.isClickable
                          ? {
                              textDecoration: "none",
                              backgroundColor: hoverColor(),
                            }
                          : {}
                      }
                      px="$1"
                      py="$0_5"
                      rounded="$sm"
                      onClick={() => handleBreadcrumbClick(item)}
                    >
                      {item.name}
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <Show when={i() < breadcrumbItems().length - 1}>
                    <BreadcrumbSeparator />
                  </Show>
                </>
              )}
            </For>
          </Breadcrumb>
        </Box>
      </Show>
    </VStack>
  )
}
