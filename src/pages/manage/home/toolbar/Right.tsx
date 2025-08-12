import {
  Box,
  createDisclosure,
  HStack,
  Button,
  Icon,
  Text,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "@hope-ui/solid"
import { createMemo, Show } from "solid-js"
import { CgMoreO } from "solid-icons/cg"
import { TbCheckbox } from "solid-icons/tb"
import {
  objStore,
  selectAll,
  State,
  toggleCheckbox,
  userCan,
  haveSelected,
  oneChecked,
  selectedObjs,
  me,
  getSettingBool,
} from "~/store"
import { bus, notify } from "~/utils"
import { operations } from "./operations"
import { IoMagnetOutline } from "solid-icons/io"
import { AiOutlineCloudUpload, AiOutlineSetting } from "solid-icons/ai"
import { RiSystemRefreshLine } from "solid-icons/ri"
import { isTocVisible, setTocDisabled } from "~/components"
import { BiSolidBookContent } from "solid-icons/bi"
import { refreshManageView } from "~/utils/managePathUtils"
import { useT, useCopyLink, useDownload } from "~/hooks"
import { UserMethods, UserPermissions } from "~/types"
import { isArchive } from "~/store/archive"
import { BsShare } from "solid-icons/bs"

// 工具栏按钮组件
const ToolbarButton = (props: {
  icon: any
  label: string
  onClick: () => void
  variant?: "ghost" | "solid"
}) => {
  return (
    <Button
      variant={props.variant || "ghost"}
      size="sm"
      leftIcon={<Icon as={props.icon} />}
      onClick={props.onClick}
      colorScheme="neutral"
      _hover={{
        backgroundColor: "$neutral4",
      }}
    >
      <Text fontSize="$sm">{props.label}</Text>
    </Button>
  )
}

export const Right = (props: { onShareClick?: () => void }) => {
  const { isOpen, onToggle } = createDisclosure({
    defaultIsOpen: true,
    onClose: () => localStorage.setItem("more-open", "false"),
    onOpen: () => localStorage.setItem("more-open", "true"),
  })
  const isFolder = createMemo(() => objStore.state === State.Folder)
  const t = useT()

  // 添加右键菜单相关的 hooks
  const { copySelectedRawLink, copySelectedPreviewPage } = useCopyLink()
  const { batchDownloadSelected, sendToAria2, playlistDownloadSelected } =
    useDownload()

  // 分享按钮点击处理
  const handleShareClick = () => {
    const selected = selectedObjs()
    if (selected.length === 0) {
      notify.warning("请选择要分享的文件")
      return
    }

    // 调用父组件传入的分享点击处理函数
    if (props.onShareClick) {
      props.onShareClick()
    }
  }

  return (
    <Box class="manage-toolbar" w="$full" mb="$4">
      <HStack
        class="manage-toolbar-content"
        w="$full"
        alignItems="center"
        p={{ "@initial": "$2", "@sm": "$3" }}
        bgColor="$neutral1"
        rounded="$lg"
        spacing={{ "@initial": "$2", "@sm": "$3" }}
        border="1px solid $neutral4"
        flexWrap="wrap"
        gap="$2"
      >
        {/* 主要操作按钮 */}
        <Show when={isFolder() && (userCan("write") || objStore.write)}>
          <ToolbarButton
            icon={RiSystemRefreshLine}
            label={t("home.toolbar.refresh")}
            onClick={() => {
              refreshManageView(undefined, true)
            }}
          />
          {/* <ToolbarButton
            icon={operations.new_file.icon}
            label={t("home.toolbar.new_file")}
            onClick={() => {
              bus.emit("tool", "new_file")
            }}
          /> */}
          <ToolbarButton
            icon={operations.mkdir.icon}
            label={t("home.toolbar.mkdir")}
            onClick={() => {
              bus.emit("tool", "mkdir")
            }}
          />
          <ToolbarButton
            icon={AiOutlineCloudUpload}
            label={t("home.toolbar.upload")}
            onClick={() => {
              bus.emit("tool", "upload")
            }}
          />
          <ToolbarButton
            icon={operations.remove_empty_directory.icon}
            label={t("home.toolbar.remove_empty_directory")}
            onClick={() => {
              bus.emit("tool", "removeEmptyDirectory")
            }}
          />
        </Show>

        {/* 分隔符 */}
        <Show
          when={
            haveSelected() && isFolder() && (userCan("write") || objStore.write)
          }
        >
          <Box w="1px" h="$6" bgColor="$neutral6" />
        </Show>

        {/* 选中文件操作按钮 */}
        <Show when={haveSelected()}>
          {/* 重命名操作 - 单个文件显示"重命名"，多个文件显示"批量重命名" */}
          <Show
            when={UserMethods.can(
              me(),
              UserPermissions.findIndex((p) => p === "rename"),
            )}
          >
            <Show when={oneChecked()}>
              <ToolbarButton
                icon={operations.rename.icon}
                label={t("home.toolbar.rename")}
                onClick={() => bus.emit("tool", "rename")}
              />
            </Show>
            <Show when={!oneChecked()}>
              <ToolbarButton
                icon={operations.batch_rename.icon}
                label={t("home.toolbar.batch_rename")}
                onClick={() => {
                  selectAll(true)
                  bus.emit("tool", "batchRename")
                }}
              />
            </Show>
          </Show>

          <Show
            when={UserMethods.can(
              me(),
              UserPermissions.findIndex((p) => p === "move"),
            )}
          >
            <ToolbarButton
              icon={operations.move.icon}
              label={t("home.toolbar.move")}
              onClick={() => bus.emit("tool", "move")}
            />
          </Show>

          <Show
            when={UserMethods.can(
              me(),
              UserPermissions.findIndex((p) => p === "copy"),
            )}
          >
            <ToolbarButton
              icon={operations.copy.icon}
              label={t("home.toolbar.copy")}
              onClick={() => bus.emit("tool", "copy")}
            />
          </Show>

          <Show
            when={UserMethods.can(
              me(),
              UserPermissions.findIndex((p) => p === "delete"),
            )}
          >
            <ToolbarButton
              icon={operations.delete.icon}
              label={t("home.toolbar.delete")}
              onClick={() => bus.emit("tool", "delete")}
            />
          </Show>

          {/* 解压功能 - 仅对单个压缩文件显示 */}
          <Show
            when={
              oneChecked() &&
              !selectedObjs()[0].is_dir &&
              isArchive(selectedObjs()[0].name)
            }
          >
            <ToolbarButton
              icon={operations.decompress.icon}
              label={t("home.toolbar.decompress")}
              onClick={() => bus.emit("tool", "decompress")}
            />
          </Show>

          {/* 复制链接下拉菜单 */}
          <Menu placement="bottom-start">
            <MenuTrigger
              as={Button}
              variant="ghost"
              size="sm"
              leftIcon={<Icon as={operations.copy_link.icon} />}
              colorScheme="neutral"
              _hover={{
                backgroundColor: "$neutral4",
              }}
            >
              <Text fontSize="$sm">{t("home.toolbar.copy_link")}</Text>
            </MenuTrigger>
            <MenuContent>
              <MenuItem onSelect={() => copySelectedPreviewPage()}>
                {t("home.toolbar.preview_page")}
              </MenuItem>
              <MenuItem onSelect={() => copySelectedRawLink()}>
                {t("home.toolbar.down_link")}
              </MenuItem>
              <MenuItem onSelect={() => copySelectedRawLink(true)}>
                {t("home.toolbar.encode_down_link")}
              </MenuItem>
            </MenuContent>
          </Menu>

          {/* 下载下拉菜单 */}
          <Menu placement="bottom-start">
            <MenuTrigger
              as={Button}
              variant="ghost"
              size="sm"
              leftIcon={<Icon as={operations.download.icon} />}
              colorScheme="neutral"
              _hover={{
                backgroundColor: "$neutral4",
              }}
            >
              <Text fontSize="$sm">{t("home.toolbar.download")}</Text>
            </MenuTrigger>
            <MenuContent>
              <MenuItem onSelect={() => batchDownloadSelected()}>
                {t("home.toolbar.batch_download")}
              </MenuItem>
              <Show
                when={
                  UserMethods.is_admin(me()) ||
                  getSettingBool("package_download")
                }
              >
                <MenuItem onSelect={() => bus.emit("tool", "package_download")}>
                  {t("home.toolbar.package_download")}
                </MenuItem>
                <MenuItem onSelect={() => playlistDownloadSelected()}>
                  {t("home.toolbar.playlist_download")}
                </MenuItem>
              </Show>
              <MenuItem onSelect={() => sendToAria2()}>
                {t("home.toolbar.send_aria2")}
              </MenuItem>
            </MenuContent>
          </Menu>

          {/* 分享按钮 */}
          <ToolbarButton
            icon={BsShare}
            label="分享"
            onClick={handleShareClick}
          />
        </Show>

        {/* 扩展操作按钮 (当展开时显示) */}
        <Show when={isOpen()}>
          {/* 目前扩展操作区域为空，可以在这里添加其他扩展功能 */}
          {/* <ToolbarButton
            icon={operations.recursive_move.icon}
            label={t("home.toolbar.recursive_move")}
            onClick={() => {
              bus.emit("tool", "recursiveMove")
            }}
          /> */}
          {/* <Show when={isFolder() && userCan("offline_download")}>
            <ToolbarButton
              icon={IoMagnetOutline}
              label={t("home.toolbar.offline_download")}
              onClick={() => {
                bus.emit("tool", "offline_download")
              }}
            />
          </Show> */}
          <Show when={isTocVisible()}>
            <ToolbarButton
              icon={BiSolidBookContent}
              label={t("home.toolbar.toggle_markdown_toc")}
              onClick={() => {
                setTocDisabled((disabled) => !disabled)
              }}
            />
          </Show>
        </Show>

        {/* 设置和切换按钮 */}
        {/* <ToolbarButton
          icon={TbCheckbox}
          label={t("home.toolbar.toggle_checkbox")}
          onClick={toggleCheckbox}
        />
        <ToolbarButton
          icon={AiOutlineSetting}
          label={t("home.toolbar.local_settings")}
          onClick={() => {
            bus.emit("tool", "local_settings")
          }}
        /> */}
        {/* <ToolbarButton
          icon={CgMoreO}
          label={isOpen() ? t("home.toolbar.less") : t("home.toolbar.more")}
          onClick={onToggle}
          variant={isOpen() ? "solid" : "ghost"}
        /> */}
      </HStack>
    </Box>
  )
}
