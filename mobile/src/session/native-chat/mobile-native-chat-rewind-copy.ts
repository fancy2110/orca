import type { AgentSessionRewindNotice } from '../../../../src/shared/agent-session/lifecycle/rewind/agent-session-rewind-request'
import { translate } from '../../i18n/mobile-i18n'

const copy = {
  unsupported: () =>
    translate('chat.rewind.unsupported', "This chat can't go back to an earlier message."),
  'history-not-paginated': () =>
    translate(
      'chat.rewind.historyNotPaginated',
      "This older Codex chat can't go back to an earlier message. Start a new chat to use Rewind to here."
    ),
  busy: () =>
    translate(
      'chat.rewind.busy',
      'Available once the agent is idle and nothing in this chat is waiting on you.'
    ),
  'stale-epoch': () =>
    translate(
      'chat.rewind.staleEpoch',
      'The conversation changed. Review the latest messages and try again.'
    ),
  'invalid-target': () =>
    translate(
      'chat.rewind.invalidTarget',
      "The conversation can't go back to this message. Nothing was changed."
    ),
  'history-limit': () =>
    translate(
      'chat.rewind.historyLimit',
      'This conversation is too long to go back in. Nothing was changed.'
    ),
  'provider-refused': () =>
    translate('chat.rewind.providerRefused', "The agent couldn't go back to this message."),
  'proof-mismatch': () =>
    translate(
      'chat.rewind.proofMismatch',
      "The agent's history didn't match this chat. Check the conversation before continuing."
    ),
  'outcome-unknown': () =>
    translate(
      'chat.rewind.outcomeUnknown',
      "Orca couldn't confirm whether the conversation went back to an earlier message. It checks before your next message is sent."
    ),
  'checkpoint-unavailable': () =>
    translate('chat.rewind.checkpointUnavailable', "This chat can't go back to an earlier message right now."),
  'workspace-busy': () =>
    translate('chat.rewind.workspaceBusy', 'The workspace is busy. Try again when it is idle.'),
  'git-index-locked': () =>
    translate('chat.rewind.gitIndexLocked', 'Git is locked. Try again in a moment.'),
  'file-restore-failed': () =>
    translate('chat.rewind.fileRestoreFailed', "Orca couldn't restore the files changed after this message."),
  'files-restore-failed-after-rewind': () =>
    translate(
      'chat.rewind.filesRestoreFailedAfterRewind',
      "Orca couldn't restore the files changed after this message. Check the workspace before continuing."
    ),
  'files-restore-partial-after-rewind': () =>
    translate(
      'chat.rewind.filesRestorePartialAfterRewind',
      'Some files changed after this message could not be restored. Check the workspace before continuing.'
    ),
  refused: () =>
    translate(
      'chat.rewind.refused',
      "Orca couldn't go back to this message. Check the conversation before continuing."
    ),
  unavailable: () =>
    translate('chat.rewind.unavailable', 'Wait for the chat to finish connecting.'),
  'returned-unknown': () =>
    translate(
      'chat.rewind.outcomeUnknownReturned',
      "Orca couldn't confirm whether the conversation went back to this message. Your message is back in the composer, and Orca checks the conversation before your next message is sent."
    ),
  timeout: () =>
    translate(
      'chat.rewind.timeout',
      "The chat didn't update after going back to this message. Reopen it to see the latest."
    ),
  pending: () =>
    translate('chat.rewind.pending', 'Wait for the conversation to go back to the earlier message.')
} satisfies Record<AgentSessionRewindNotice, () => string>

export function sayMobileNativeChatRewind(notice: AgentSessionRewindNotice): string {
  return copy[notice]()
}
