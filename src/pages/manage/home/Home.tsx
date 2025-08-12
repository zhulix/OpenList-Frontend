import { VStack, createDisclosure } from "@hope-ui/solid"
import { useManageTitle } from "~/hooks"
import { ManageNav } from "./ManageNav"
import { Readme } from "./Readme"
import { Sidebar } from "./Sidebar"
import { Right } from "./toolbar/Right"
import { Modal } from "./toolbar/Toolbar"
import { ManageObj } from "./ManageObj"
import { ShareCreateModal } from "../share-management/ShareCreateModal"
import { getManageCurrentPath } from "~/utils/managePathUtils"

export const Home = () => {
  useManageTitle("manage.sidemenu.home")

  // 分享模态框状态管理
  const {
    isOpen: isShareModalOpen,
    onOpen: onShareModalOpen,
    onClose: onShareModalClose,
  } = createDisclosure()

  return (
    <>
      <VStack class="manage-home-body" w="$full" gap="$4" p="$4">
        {/* <Readme files={["header.md", "top.md", "index.md"]} fromMeta="header" /> */}
        <ManageNav />
        <Right onShareClick={onShareModalOpen} />
        <ManageObj />
        <Readme
          files={["readme.md", "footer.md", "bottom.md"]}
          fromMeta="readme"
        />
        <Sidebar />
      </VStack>
      <Modal />

      {/* 分享创建模态框 */}
      <ShareCreateModal
        isOpen={isShareModalOpen()}
        onClose={onShareModalClose}
        onSuccess={() => {
          // 分享创建成功后的回调，可以添加刷新逻辑或通知
          console.log("Share created successfully")
        }}
        currentPath={getManageCurrentPath()}
        quickShareFile={null}
      />
    </>
  )
}

export default Home
