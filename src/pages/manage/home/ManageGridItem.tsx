import { Box, Icon, Text, VStack } from "@hope-ui/solid"
import { Motion } from "solid-motionone"
import { useContextMenu } from "solid-contextmenu"
import { batch, Show } from "solid-js"
import { usePath } from "~/hooks"
import { checkboxOpen, getMainColor, local, selectIndex } from "~/store"
import { ObjType, StoreObj } from "~/types"
import { bus, hoverColor, pathJoin } from "~/utils"
import { getIconByObj } from "~/utils/icon"
import { ItemCheckbox, useSelectWithMouse } from "./helper"
import {
  setManageCurrentPath,
  getManageCurrentPath,
} from "~/utils/managePathUtils"

export const ManageGridItem = (props: { obj: StoreObj; index: number }) => {
  const { setPathAs } = usePath()
  const { show } = useContextMenu({ id: 2 })
  console.log("[MANAGE] ManageGridItem useContextMenu initialized with ID: 2")
  const { openWithDoubleClick, toggleWithClick, restoreSelectionCache } =
    useSelectWithMouse()

  // Handle navigation for both folders and files using internal state
  const handleNavigation = (objName: string) => {
    const currentPath = getManageCurrentPath()
    const newPath = pathJoin(currentPath, objName)
    setManageCurrentPath(newPath)
  }

  return (
    <Motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2 }}
      style={{
        width: "100%",
      }}
    >
      <VStack
        classList={{ selected: !!props.obj.selected }}
        class="grid-item viselect-item"
        data-index={props.index}
        w="$full"
        p="$1"
        spacing="$1"
        rounded="$lg"
        transition="all 0.3s"
        _hover={{
          transform: "scale(1.06)",
          bgColor: hoverColor(),
        }}
        cursor={
          openWithDoubleClick() || toggleWithClick() ? "default" : "pointer"
        }
        bgColor={props.obj.selected ? hoverColor() : undefined}
        on:dblclick={() => {
          if (!openWithDoubleClick()) return
          selectIndex(props.index, true, true)
          handleNavigation(props.obj.name)
        }}
        on:click={(e: MouseEvent) => {
          e.preventDefault()
          if (openWithDoubleClick()) return
          if (e.ctrlKey || e.metaKey || e.shiftKey) return
          if (!restoreSelectionCache()) return
          if (toggleWithClick())
            return selectIndex(props.index, !props.obj.selected)
          handleNavigation(props.obj.name)
        }}
        onMouseEnter={() => {
          setPathAs(props.obj.name, props.obj.is_dir, true)
        }}
        onContextMenu={(e: MouseEvent) => {
          console.log(
            "[MANAGE] ManageGridItem onContextMenu triggered",
            e,
            props.obj,
          )
          batch(() => {
            selectIndex(props.index, true, true)
          })
          console.log(
            "[MANAGE] ManageGridItem calling show() with props:",
            props.obj,
          )
          show(e, { props: props.obj })
        }}
      >
        <Box pos="relative" w="$full">
          <Show when={checkboxOpen()}>
            <ItemCheckbox
              pos="absolute"
              top="$1"
              left="$1"
              zIndex="$overlay"
              on:mousedown={(e: MouseEvent) => {
                e.stopPropagation()
              }}
              on:click={(e: MouseEvent) => {
                e.stopPropagation()
              }}
              checked={props.obj.selected}
              onChange={(e: any) => {
                selectIndex(props.index, e.target.checked)
              }}
            />
          </Show>
          <Icon
            class="icon"
            w={local["grid_item_size"] + "px"}
            h={local["grid_item_size"] + "px"}
            color={getMainColor()}
            as={getIconByObj(props.obj)}
            cursor={props.obj.type !== ObjType.IMAGE ? "inherit" : "pointer"}
            on:click={(e: MouseEvent) => {
              if (props.obj.type !== ObjType.IMAGE) return
              if (e.ctrlKey || e.metaKey || e.shiftKey) return
              if (!restoreSelectionCache()) return
              bus.emit("gallery", props.obj.name)
              e.preventDefault()
              e.stopPropagation()
            }}
          />
        </Box>
        <Text
          class="name"
          fontSize="$sm"
          textAlign="center"
          css={{
            wordBreak: "break-all",
            display: "-webkit-box",
            "-webkit-line-clamp": "2",
            "-webkit-box-orient": "vertical",
            overflow: "hidden",
          }}
        >
          {props.obj.name}
        </Text>
      </VStack>
    </Motion.div>
  )
}
