import { Box, Text, VStack } from "@hope-ui/solid"
import { For, Show } from "solid-js"
import { local, objStore, smartCountMsg } from "~/store"
import { useSelectWithMouse } from "./helper"
import { ManageListItem } from "./ManageListItem"
import { ListTitle } from "../../home/folder/List"

const ManageListLayout = () => {
  const countMsg = smartCountMsg

  const sortObjs = (orderBy: string, isAsc: boolean) => {
    // Implement sorting logic if needed
    console.log("Sort by:", orderBy, "Ascending:", isAsc)
  }

  const onDragOver = (e: DragEvent) => {
    e.preventDefault()
  }

  const { isMouseSupported, registerSelectContainer, captureContentMenu } =
    useSelectWithMouse()
  registerSelectContainer()

  return (
    <VStack
      onDragOver={onDragOver}
      oncapture:contextmenu={captureContentMenu}
      class="list viselect-container"
      w="$full"
      spacing="$1"
    >
      <ListTitle sortCallback={sortObjs} />
      <For each={objStore.objs}>
        {(obj, i) => {
          return <ManageListItem obj={obj} index={i()} />
        }}
      </For>
      <Show when={local["show_count_msg"] === "visible"}>
        <Text size="sm" color="$neutral11">
          {countMsg()}
        </Text>
      </Show>
    </VStack>
  )
}

export default ManageListLayout
