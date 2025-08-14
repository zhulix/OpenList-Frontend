import { Component } from "solid-js"
import { Text, Tooltip } from "@hope-ui/solid"
import { useColorModeValue } from "@hope-ui/solid"

interface ClickablePathProps {
  path: string
  onNavigate?: (path: string) => void
  disabled?: boolean
  maxLines?: number
}

/**
 * Clickable path component that allows users to navigate to specific folder locations
 */
export const ClickablePath: Component<ClickablePathProps> = (props) => {
  const textColor = useColorModeValue("$neutral11", "$neutral11")
  const hoverColor = useColorModeValue("$primary9", "$primary9")

  const handleClick = () => {
    if (props.disabled) return

    if (props.onNavigate) {
      props.onNavigate(props.path)
    }
  }

  return (
    <Tooltip label={props.disabled ? "路径不可用" : "点击跳转到该位置"}>
      <Text
        fontSize="$xs"
        color={textColor()}
        noOfLines={props.maxLines || 2}
        cursor={props.disabled ? "default" : "pointer"}
        onClick={handleClick}
        style={{
          "text-decoration": props.disabled ? "none" : "none",
          transition: "color 0.2s ease",
        }}
        _hover={{
          color: props.disabled ? textColor() : hoverColor(),
          "text-decoration": props.disabled ? "none" : "underline",
        }}
      >
        {props.path}
      </Text>
    </Tooltip>
  )
}
