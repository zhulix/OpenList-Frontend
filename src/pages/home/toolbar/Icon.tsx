import { ElementType, Icon, IconProps, Tooltip } from "@hope-ui/solid"
import { IconTypes } from "solid-icons"
import { useT } from "~/hooks"
import { getMainColor, me } from "~/store"
import { UserMethods, UserPermissions } from "~/types"
import { hoverColor } from "~/utils"
import { operations } from "./operations"

export const CenterIcon = <C extends ElementType = "svg">(
  props: IconProps<C> & {
    name: string
  },
) => {
  const index = UserPermissions.findIndex((p) => p === props.name)
  if (index !== -1 && !UserMethods.can(me(), index)) return null
  const t = useT()
  return (
    <Tooltip placement="top" withArrow label={t(`home.toolbar.${props.name}`)}>
      <Icon
        class={`toolbar-${props.name}`}
        _hover={{
          bgColor: hoverColor(),
        }}
        _focus={{
          outline: "none",
        }}
        cursor="pointer"
        boxSize="$7"
        rounded="$md"
        p={operations[props.name]?.p ? "$1_5" : "$1"}
        _active={{
          transform: "scale(.94)",
          transition: "0.2s",
        }}
        as={operations[props.name]?.icon}
        color={operations[props.name]?.color}
        {...props}
      />
    </Tooltip>
  )
}

export const RightIcon = <C extends ElementType = "svg">(
  props: IconProps<C> & {
    tips?: string
    icon?: IconTypes
    alwaysShowTooltip?: boolean
  },
) => {
  const t = useT()

  // If alwaysShowTooltip is true, render without Tooltip wrapper
  if (props.alwaysShowTooltip && props.tips) {
    return (
      <div style={{ position: "relative", display: "inline-block" }}>
        <Icon
          // bgColor="$info4"
          color={getMainColor()}
          _hover={{
            bgColor: getMainColor(),
            color: "white",
          }}
          _focus={{
            outline: "none",
          }}
          cursor="pointer"
          boxSize="$8"
          rounded="$lg"
          p="$1"
          _active={{
            transform: "scale(.94)",
            transition: "0.2s",
          }}
          as={props.icon}
          {...props}
        />
        <div
          style={{
            position: "absolute",
            right: "100%",
            top: "50%",
            transform: "translateY(-50%)",
            "margin-right": "8px",
            "background-color": "rgba(0, 0, 0, 0.8)",
            color: "white",
            padding: "4px 8px",
            "border-radius": "4px",
            "font-size": "12px",
            "white-space": "nowrap",
            "z-index": "1000",
            "pointer-events": "none",
          }}
        >
          {t(`home.toolbar.${props.tips}`)}
          <div
            style={{
              position: "absolute",
              left: "100%",
              top: "50%",
              transform: "translateY(-50%)",
              width: "0",
              height: "0",
              "border-left": "4px solid rgba(0, 0, 0, 0.8)",
              "border-top": "4px solid transparent",
              "border-bottom": "4px solid transparent",
            }}
          />
        </div>
      </div>
    )
  }

  // Default behavior with Tooltip
  return (
    <Tooltip
      disabled={!props.tips}
      placement="left"
      withArrow
      label={t(`home.toolbar.${props.tips}`)}
    >
      <Icon
        // bgColor="$info4"
        color={getMainColor()}
        _hover={{
          bgColor: getMainColor(),
          color: "white",
        }}
        _focus={{
          outline: "none",
        }}
        cursor="pointer"
        boxSize="$8"
        rounded="$lg"
        p="$1"
        _active={{
          transform: "scale(.94)",
          transition: "0.2s",
        }}
        as={props.icon}
        {...props}
      />
    </Tooltip>
  )
}

// export const ToolIcon = <C extends ElementType = "button">(
//   props: IconButtonProps<C>
// ) => <IconButton {...props} compact />;
