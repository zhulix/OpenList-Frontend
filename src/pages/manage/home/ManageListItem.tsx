import { HStack, Icon, Text } from "@hope-ui/solid"
import { Motion } from "solid-motionone"
import { useContextMenu } from "solid-contextmenu"
import { batch, Show } from "solid-js"
import { usePath } from "~/hooks"
import {
  checkboxOpen,
  getMainColor,
  local,
  OrderBy,
  selectIndex,
} from "~/store"
import { ObjType, StoreObj } from "~/types"
import { bus, formatDate, getFileSize, hoverColor, pathJoin } from "~/utils"
import { getIconByObj } from "~/utils/icon"
import { ItemCheckbox, useSelectWithMouse } from "./helper"
import {
  setManageCurrentPath,
  getManageCurrentPath,
} from "~/utils/managePathUtils"

export interface Col {
  name: OrderBy
  textAlign: "left" | "right"
  w: any
}

const cols: Col[] = [
  { name: "name", textAlign: "left", w: "50%" },
  { name: "size", textAlign: "right", w: "25%" },
  { name: "modified", textAlign: "right", w: "25%" },
]

export const ManageListItem = (props: { obj: StoreObj; index: number }) => {
  const { setPathAs } = usePath()
  const { show } = useContextMenu({ id: 2 })
  console.log("[MANAGE] ManageListItem useContextMenu initialized with ID: 2")
  const { openWithDoubleClick, toggleWithClick, restoreSelectionCache } =
    useSelectWithMouse()
  const filenameStyle = () => local["list_item_filename_overflow"]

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
      <HStack
        classList={{ selected: !!props.obj.selected }}
        class="list-item viselect-item"
        data-index={props.index}
        w="$full"
        p="$2"
        rounded="$lg"
        transition="all 0.3s"
        _hover={{
          transform: "scale(1.01)",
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
            "[MANAGE] ManageListItem onContextMenu triggered",
            e,
            props.obj,
          )
          batch(() => {
            selectIndex(props.index, true, true)
          })
          console.log(
            "[MANAGE] ManageListItem calling show() with props:",
            props.obj,
          )
          show(e, { props: props.obj })
        }}
      >
        <HStack class="name-box" spacing="$1" w={cols[0].w}>
          <Show when={checkboxOpen()}>
            <ItemCheckbox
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
            boxSize="$6"
            color={getMainColor()}
            as={getIconByObj(props.obj)}
            mr="$1"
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
          <Text
            class="name"
            css={{
              wordBreak: filenameStyle() === "break" ? "break-all" : "normal",
              whiteSpace: filenameStyle() === "nowrap" ? "nowrap" : "normal",
              overflow: filenameStyle() === "nowrap" ? "hidden" : "visible",
              textOverflow: filenameStyle() === "nowrap" ? "ellipsis" : "clip",
            }}
          >
            {props.obj.name}
          </Text>
        </HStack>
        <Text class="size" w={cols[1].w} textAlign={cols[1].textAlign}>
          {getFileSize(props.obj.size)}
        </Text>
        <Text class="modified" w={cols[2].w} textAlign={cols[2].textAlign}>
          {formatDate(props.obj.modified, "YYYY-MM-DD HH:mm:ss")}
        </Text>
      </HStack>
    </Motion.div>
  )
}
