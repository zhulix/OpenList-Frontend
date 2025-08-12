import { Button, VStack, Text, Input } from "@hope-ui/solid"
import { createSignal } from "solid-js"
import { useManagePath, pathJoin } from "~/utils/managePathUtils"

/**
 * Example component demonstrating how to use the manage path utilities
 * This shows the recommended patterns for components in the manage section
 */
export const ManagePathExample = () => {
  const { getCurrentPath, setCurrentPath, getPath } = useManagePath()
  const [newPath, setNewPath] = createSignal("")

  // Example: Navigate to a subfolder
  const navigateToFolder = (folderName: string) => {
    const currentPath = getPath()
    const newPath = pathJoin(currentPath, folderName)
    setCurrentPath(newPath)
  }

  // Example: Navigate to parent directory
  const navigateToParent = () => {
    const currentPath = getPath()
    const parentPath = currentPath.split("/").slice(0, -1).join("/") || "/"
    setCurrentPath(parentPath)
  }

  // Example: Navigate to root
  const navigateToRoot = () => {
    setCurrentPath("/")
  }

  // Example: Navigate to custom path
  const navigateToCustomPath = () => {
    const path = newPath().trim()
    if (path) {
      setCurrentPath(path.startsWith("/") ? path : `/${path}`)
      setNewPath("")
    }
  }

  return (
    <VStack spacing="$4" p="$4">
      <Text fontSize="$lg" fontWeight="bold">
        Manage Path Utility Example
      </Text>

      <Text>
        Current Path: <strong>{getCurrentPath()}</strong>
      </Text>

      <VStack spacing="$2">
        <Text fontWeight="semibold">Navigation Examples:</Text>

        <Button onClick={() => navigateToFolder("documents")}>
          Navigate to /documents
        </Button>

        <Button onClick={() => navigateToFolder("images")}>
          Navigate to /images
        </Button>

        <Button onClick={navigateToParent}>Go to Parent Directory</Button>

        <Button onClick={navigateToRoot}>Go to Root (/)</Button>
      </VStack>

      <VStack spacing="$2">
        <Text fontWeight="semibold">Custom Navigation:</Text>
        <Input
          placeholder="Enter path (e.g., /custom/path)"
          value={newPath()}
          onInput={(e) => setNewPath(e.currentTarget.value)}
        />
        <Button onClick={navigateToCustomPath}>Navigate to Custom Path</Button>
      </VStack>

      <VStack spacing="$2">
        <Text fontWeight="semibold">Usage Notes:</Text>
        <Text fontSize="$sm" color="$neutral11">
          • Use getPath() or getCurrentPath() instead of pathname() from
          useRouter
        </Text>
        <Text fontSize="$sm" color="$neutral11">
          • Use setCurrentPath() to navigate programmatically
        </Text>
        <Text fontSize="$sm" color="$neutral11">
          • Path state persists in localStorage across page reloads
        </Text>
        <Text fontSize="$sm" color="$neutral11">
          • Use pathJoin() to safely combine path segments
        </Text>
      </VStack>
    </VStack>
  )
}

export default ManagePathExample
