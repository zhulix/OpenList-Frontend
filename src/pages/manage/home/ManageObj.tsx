import {
  Text,
  useColorModeValue,
  VStack,
  Alert,
  AlertIcon,
  AlertDescription,
} from "@hope-ui/solid"
import {
  createEffect,
  createSignal,
  lazy,
  Match,
  Suspense,
  Switch,
  Show,
} from "solid-js"
import { Error, FullLoading, LinkWithBase } from "~/components"
import { useT } from "~/hooks"
import { objStore, ObjStore, password, setPassword, State } from "~/store"
import { useFetch } from "~/hooks"
import { fsList, fsGet, handleRespWithoutNotify } from "~/utils"
import {
  getManageCurrentPath,
  setManageCurrentPath,
  hasManageStorageSelected,
  getLastPathChange,
} from "~/utils/managePathUtils"
import axios from "axios"

const Folder = lazy(() => import("./ManageFolder"))
const File = lazy(() => import("./file/File"))
const Password = lazy(() => import("./Password"))

// Re-export for backward compatibility
export { getManageCurrentPath, setManageCurrentPath }

const [objBoxRef, setObjBoxRef] = createSignal<HTMLDivElement>()
export { objBoxRef }

export const ManageObj = () => {
  const t = useT()
  const cardBg = useColorModeValue("white", "$neutral3")

  // Internal state management for folder navigation
  const [, setLoading] = createSignal(false)

  // Fetch functions for file system operations
  const [, getObj] = useFetch((path: string) =>
    fsGet(path, password(), new axios.CancelToken(() => {})),
  )

  const [, getObjs] = useFetch((path: string, force?: boolean) =>
    fsList(
      path,
      password(),
      undefined,
      undefined,
      force || false,
      new axios.CancelToken(() => {}),
    ),
  )

  // Load path contents (folder or file) based on current path
  const loadPath = async (path: string, force?: boolean) => {
    setLoading(true)
    ObjStore.setState(State.FetchingObj)
    ObjStore.setErr("")

    try {
      // First try to get the object to determine if it's a file or folder
      const objResp = await getObj(path)
      handleRespWithoutNotify(
        objResp,
        (data) => {
          ObjStore.setObj(data)
          ObjStore.setProvider(data.provider)

          if (data.is_dir) {
            // It's a directory, load folder contents
            loadFolder(path, force)
          } else {
            // It's a file, set up file view
            ObjStore.setReadme(data.readme)
            ObjStore.setHeader(data.header)
            ObjStore.setRelated(data.related ?? [])
            ObjStore.setRawUrl(data.raw_url)
            ObjStore.setState(State.File)
            setLoading(false)
          }
        },
        (msg: string, code?: number) => {
          if (code === 403) {
            ObjStore.setState(State.NeedPassword)
          } else {
            ObjStore.setErr(msg)
          }
          setLoading(false)
        },
      )
    } catch (error) {
      console.error("Failed to load path:", error)
      ObjStore.setErr("Failed to load path")
      setLoading(false)
    }
  }

  // Load folder contents specifically
  const loadFolder = async (path: string, force?: boolean) => {
    ObjStore.setState(State.FetchingObjs)

    try {
      const resp = await getObjs(path, force)
      handleRespWithoutNotify(
        resp,
        (data) => {
          ObjStore.setObjs(data.content ?? [])
          ObjStore.setTotal(data.total)
          ObjStore.setReadme(data.readme)
          ObjStore.setHeader(data.header)
          ObjStore.setWrite(data.write)
          ObjStore.setProvider(data.provider)
          ObjStore.setState(State.Folder)
          setLoading(false)
        },
        (msg: string, code?: number) => {
          if (code === 403) {
            ObjStore.setState(State.NeedPassword)
          } else {
            ObjStore.setErr(msg)
          }
          setLoading(false)
        },
      )
    } catch (error) {
      console.error("Failed to load folder:", error)
      ObjStore.setErr("Failed to load folder")
      setLoading(false)
    }
  }

  // Load initial path on mount and when path changes, but only if storage is selected
  createEffect(() => {
    // Only load if storage is selected
    if (hasManageStorageSelected()) {
      const pathChange = getLastPathChange()
      loadPath(pathChange.path, pathChange.force)
    } else {
      // Clear any existing data when no storage is selected
      ObjStore.setState(State.Folder)
      ObjStore.setObjs([])
      ObjStore.setErr("")
    }
  })

  // Refresh function for toolbar
  const refresh = (retryPass?: boolean, force?: boolean) => {
    // Only refresh if storage is selected
    if (!hasManageStorageSelected()) {
      console.warn("Cannot refresh: no storage selected")
      return
    }

    // If retryPass is true, clear any existing password errors
    if (retryPass) {
      ObjStore.setErr("")
    }
    loadPath(getManageCurrentPath(), force)
  }

  // Export refresh function for toolbar usage
  ;(window as any).manageRefresh = refresh

  return (
    <VStack
      ref={(el: HTMLDivElement) => setObjBoxRef(el)}
      class="obj-box"
      w="$full"
      rounded="$xl"
      bgColor={cardBg()}
      p="$2"
      shadow="$lg"
      spacing="$2"
    >
      <Suspense fallback={<FullLoading />}>
        <Show
          when={hasManageStorageSelected()}
          fallback={
            <VStack spacing="$4" p="$8" alignItems="center">
              <Alert status="info">
                <AlertIcon />
                <AlertDescription>
                  <VStack spacing="$2" alignItems="center">
                    <Text fontWeight="$semibold">请先选择一个存储</Text>
                    <Text fontSize="$sm" color="$neutral11">
                      在上方导航栏中点击存储选择器来选择要管理的存储账号
                    </Text>
                  </VStack>
                </AlertDescription>
              </Alert>
            </VStack>
          }
        >
          <Switch>
            <Match when={objStore.err}>
              <Error msg={objStore.err} disableColor />
            </Match>
            <Match
              when={[State.FetchingObj, State.FetchingObjs].includes(
                objStore.state,
              )}
            >
              <FullLoading />
            </Match>
            <Match when={objStore.state === State.NeedPassword}>
              <Password
                title={t("home.input_password")}
                password={password}
                setPassword={setPassword}
                enterCallback={() => refresh()}
              >
                <Text>{t("global.have_account")}</Text>
                <Text
                  color="$info9"
                  as={LinkWithBase}
                  href={`/@login?redirect=${encodeURIComponent(
                    location.pathname,
                  )}`}
                >
                  {t("global.go_login")}
                </Text>
              </Password>
            </Match>
            <Match
              when={[State.Folder, State.FetchingMore].includes(objStore.state)}
            >
              <Folder />
            </Match>
            <Match when={objStore.state === State.File}>
              <File />
            </Match>
          </Switch>
        </Show>
      </Suspense>
    </VStack>
  )
}
