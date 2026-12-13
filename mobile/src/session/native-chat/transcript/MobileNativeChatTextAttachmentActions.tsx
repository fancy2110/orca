import { memo, useMemo } from 'react'
import { Text } from 'react-native'
import {
  chatTextAttachmentName
} from '../../../../../src/shared/native-chat/attachments/native-chat-text-attachment-references'
import { useMobileNativeChatOpenFile } from '../mobile-native-chat-open-file-context'
import { nativeChatTextAttachmentParts } from '../../../../../src/shared/native-chat/attachments/native-chat-text-attachment-references'

// Why local: 12-12 shared removed the path projection wrapper; parts is unchanged.
function nativeChatTextAttachmentPaths(text: string): string[] {
  return [
    ...new Set(
      nativeChatTextAttachmentParts(text, true).flatMap((part) => (part.path ? [part.path] : []))
    )
  ]
}
import { styles } from './mobile-native-chat-message-styles'

export const TextAttachmentActions = memo(function TextAttachmentActions(props: {
  text: string
  pastedText: string
}) {
  const { text, pastedText } = props
  const onOpenFile = useMobileNativeChatOpenFile()
  const paths = useMemo(() => nativeChatTextAttachmentPaths(text), [text])
  return paths.map((path) => (
    <Text
      key={path}
      accessibilityRole="button"
      onPress={() => onOpenFile?.(path)}
      style={styles.agentAttribution}
    >
      {chatTextAttachmentName(path, pastedText)}
    </Text>
  ))
})
