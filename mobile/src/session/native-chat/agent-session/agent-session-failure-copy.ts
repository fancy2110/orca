import type {
  AgentSessionFailureCopyId,
  AgentSessionFailureCopyValues,
  AgentSessionFailureSay
} from '../../../../../src/shared/agent-session/failures/agent-session-failure-copy'
import { translate } from '../../../i18n/mobile-i18n'
import { AGENT_SESSION_FAILURE_COPY } from '../../../../../src/shared/agent-session/failures/agent-session-failure-copy'
import { START_FAILURE_COPY } from './agent-session-start-failure-copy'
import { SEND_FAILURE_COPY } from './agent-session-send-failure-copy'

const COPY: Record<AgentSessionFailureCopyId, (values: AgentSessionFailureCopyValues) => string> = {
  ...START_FAILURE_COPY,
  forkOriginalMissing: (values) =>
    translate(
      'session.failure.forkOriginalMissing',
      AGENT_SESSION_FAILURE_COPY.forkOriginalMissing,
      values
    ),
  forkOriginalUnavailable: (values) =>
    translate(
      'session.failure.forkOriginalUnavailable',
      AGENT_SESSION_FAILURE_COPY.forkOriginalUnavailable,
      values
    ),
  forkOriginalMissingNamed: (values) =>
    translate(
      'session.failure.forkOriginalMissingNamed',
      AGENT_SESSION_FAILURE_COPY.forkOriginalMissingNamed,
      values
    ),
  forkOriginalUnavailableNamed: (values) =>
    translate(
      'session.failure.forkOriginalUnavailableNamed',
      AGENT_SESSION_FAILURE_COPY.forkOriginalUnavailableNamed,
      values
    ),
  forkOriginalLatestOnly: (values) =>
    translate(
      'session.failure.forkOriginalLatestOnly',
      AGENT_SESSION_FAILURE_COPY.forkOriginalLatestOnly,
      values
    ),
  forkOriginalLatestOnlyNamed: (values) =>
    translate(
      'session.failure.forkOriginalLatestOnlyNamed',
      AGENT_SESSION_FAILURE_COPY.forkOriginalLatestOnlyNamed,
      values
    ),
  pluginInputRequired: (values) =>
    translate(
      'session.failure.pluginInputRequired',
      AGENT_SESSION_FAILURE_COPY.pluginInputRequired,
      values
    ),
  ...SEND_FAILURE_COPY,
  backgroundTasksRunning: (values) =>
    translate(
      'session.failure.backgroundTasksRunning',
      'Background tasks are still running.',
      values
    ),
  waitForBackgroundTasks: (values) =>
    translate(
      'session.failure.waitForBackgroundTasks',
      'Wait for the background tasks to finish.',
      values
    ),
  agentStarting: (values) =>
    translate('session.failure.agentStarting', 'The agent is still starting.', values),
  waitForStart: (values) =>
    translate('session.failure.waitForStart', 'Wait for the agent to finish starting.', values),
  agentStillWorking: (values) =>
    translate('session.failure.agentStillWorking', 'The agent is still working.', values),
  runCommandWhenDone: (values) =>
    translate('session.failure.runCommandWhenDone', "Run /{{command}} when it's done.", values),
  commandAfterAnswer: (values) =>
    translate(
      'session.failure.commandAfterAnswer',
      "Answer the agent's question or approval, then run /{{command}}.",
      values
    ),
  compactionFailed: (values) =>
    translate('session.failure.compactionFailed', 'Compaction failed.', values),
  compactionFailedQuoted: (values) =>
    translate('session.failure.compactionFailedQuoted', 'Compaction failed: {{detail}}.', values),
  compactionUnconfirmed: (values) =>
    translate(
      'session.failure.compactionUnconfirmed',
      'Compaction completion is unconfirmed.',
      values
    ),
  cancelUnconfirmed: (values) =>
    translate('session.failure.cancelUnconfirmed', 'Cancellation was not confirmed.', values),
  stopRefused: (values) =>
    translate('session.failure.stopRefused', "{{agent}} didn't stop.", values),
  stopRefusedQuoted: (values) =>
    translate('session.failure.stopRefusedQuoted', "{{agent}} didn't stop: {{detail}}.", values),
  couldNotStop: (values) =>
    translate('session.failure.couldNotStop', "Couldn't stop {{agent}}.", values),
  couldNotStopTheAgent: (values) =>
    translate('session.failure.couldNotStopTheAgent', "Couldn't stop the agent.", values),
  noTurnToStop: (values) =>
    translate('session.failure.noTurnToStop', '{{agent}} had no turn running to stop.', values),
  backgroundTaskNotStopped: (values) =>
    translate(
      'session.failure.backgroundTaskNotStopped',
      "The background task wasn't stopped.",
      values
    ),
  backgroundTasksNotStopped: (values) =>
    translate(
      'session.failure.backgroundTasksNotStopped',
      "The background tasks weren't stopped.",
      values
    ),
  answerUnconfirmed: (values) =>
    translate(
      'session.failure.answerUnconfirmed',
      'Your answer was recorded but the agent did not confirm it.',
      values
    ),
  hostFault: (values) =>
    translate(
      'session.failure.hostFault',
      "Orca ran into a problem, so this didn't go through.",
      values
    ),
  hostFaultTryAgain: (values) =>
    translate(
      'session.failure.hostFaultTryAgain',
      "Orca ran into a problem, so this didn't go through. Try again.",
      values
    ),
  hostStopped: (values) =>
    translate(
      'session.failure.hostStopped',
      '{{agent}} never finished starting, so Orca stopped it.',
      values
    ),
  providerRateLimited: (values) =>
    translate(
      'session.failure.providerRateLimited',
      '{{agent}} is rate-limited and retrying.',
      values
    ),
  providerRetrying: (values) =>
    translate(
      'session.failure.providerRetrying',
      '{{agent}} hit a temporary problem and is retrying.',
      values
    ),
  providerRetryingQuoted: (values) =>
    translate(
      'session.failure.providerRetryingQuoted',
      '{{agent}} is retrying: {{detail}}.',
      values
    ),
  providerRetryNumber: (values) =>
    translate('session.failure.providerRetryNumber', 'Retry {{attempt}}.', values),
  providerRetryNumberOf: (values) =>
    translate(
      'session.failure.providerRetryNumberOf',
      'Retry {{attempt}} of {{maxRetries}}.',
      values
    ),
  providerRetryLastError: (values) =>
    translate('session.failure.providerRetryLastError', 'Last error: {{detail}}.', values),
  usageLimitReached: (values) =>
    translate('session.failure.usageLimitReached', '{{agent}} hit its usage limit.', values),
  usageLimitReachedNamed: (values) =>
    translate(
      'session.failure.usageLimitReachedNamed',
      '{{agent}} hit its {{window}} limit.',
      values
    ),
  usageLimitWindowSession: (values) =>
    translate('session.failure.usageLimitWindowSession', 'session', values),
  usageLimitWindowWeekly: (values) =>
    translate('session.failure.usageLimitWindowWeekly', 'weekly', values),
  usageLimitWindowWeeklyModel: (values) =>
    translate('session.failure.usageLimitWindowWeeklyModel', 'weekly model', values),
  usageLimitWindowCredits: (values) =>
    translate('session.failure.usageLimitWindowCredits', 'extra usage', values),
  usageLimitResetsAt: (values) =>
    translate('session.failure.usageLimitResetsAt', 'It resets at {{when}}.', values),
  usageLimitSendAfterReset: (values) =>
    translate(
      'session.failure.usageLimitSendAfterReset',
      'Send a message once it resets to continue.',
      values
    ),
  previousExitUnverifiable: (values) =>
    translate(
      'session.failure.previousExitUnverifiable',
      "Couldn't stop {{agent}} from before.",
      values
    ),
  sessionNotRestored: (values) =>
    translate(
      'session.failure.sessionNotRestored',
      "{{agent}} couldn't reopen its earlier session, so this chat continues in a new one. {{agent}} doesn't remember the earlier messages.",
      values
    ),

  theAgent: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.theAgent', AGENT_SESSION_FAILURE_COPY.theAgent, values),
  unconfirmed: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.unconfirmed', AGENT_SESSION_FAILURE_COPY.unconfirmed, values),
  providerStartFailed: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.providerStartFailed', AGENT_SESSION_FAILURE_COPY.providerStartFailed, values),
  savedConversationMissing: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.savedConversationMissing', AGENT_SESSION_FAILURE_COPY.savedConversationMissing, values),
  runCommandAgain: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.runCommandAgain', AGENT_SESSION_FAILURE_COPY.runCommandAgain, values),
  sendToTryAgain: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.sendToTryAgain', AGENT_SESSION_FAILURE_COPY.sendToTryAgain, values),
  sendAgainToTryOnceMore: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.sendAgainToTryOnceMore', AGENT_SESSION_FAILURE_COPY.sendAgainToTryOnceMore, values),
  couldNotStart: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.couldNotStart', AGENT_SESSION_FAILURE_COPY.couldNotStart, values),
  couldNotRestart: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.couldNotRestart', AGENT_SESSION_FAILURE_COPY.couldNotRestart, values),
  mcpServerFailed: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.mcpServerFailed', AGENT_SESSION_FAILURE_COPY.mcpServerFailed, values),
  cliTooOld: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.cliTooOld', AGENT_SESSION_FAILURE_COPY.cliTooOld, values),
  startTimedOut: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.startTimedOut', AGENT_SESSION_FAILURE_COPY.startTimedOut, values),
  startTimedOutKeepsHappening: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.startTimedOutKeepsHappening', AGENT_SESSION_FAILURE_COPY.startTimedOutKeepsHappening, values),
  argumentsUnsupportedOption: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.argumentsUnsupportedOption', AGENT_SESSION_FAILURE_COPY.argumentsUnsupportedOption, values),
  argumentsMissingValue: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.argumentsMissingValue', AGENT_SESSION_FAILURE_COPY.argumentsMissingValue, values),
  argumentsMultipleValues: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.argumentsMultipleValues', AGENT_SESSION_FAILURE_COPY.argumentsMultipleValues, values),
  argumentsPositionalPrompt: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.argumentsPositionalPrompt', AGENT_SESSION_FAILURE_COPY.argumentsPositionalPrompt, values),
  editSavedArguments: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.editSavedArguments', AGENT_SESSION_FAILURE_COPY.editSavedArguments, values),
  terminalAgentHoldsChat: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.terminalAgentHoldsChat', AGENT_SESSION_FAILURE_COPY.terminalAgentHoldsChat, values),
  quitTerminalAgent: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.quitTerminalAgent', AGENT_SESSION_FAILURE_COPY.quitTerminalAgent, values),
  startNewChat: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.startNewChat', AGENT_SESSION_FAILURE_COPY.startNewChat, values),
  notSignedIn: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.notSignedIn', AGENT_SESSION_FAILURE_COPY.notSignedIn, values),
  claudeSystemNotSignedIn: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.claudeSystemNotSignedIn', AGENT_SESSION_FAILURE_COPY.claudeSystemNotSignedIn, values),
  claudeManagedNotSignedIn: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.claudeManagedNotSignedIn', AGENT_SESSION_FAILURE_COPY.claudeManagedNotSignedIn, values),
  codexSystemNotSignedIn: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.codexSystemNotSignedIn', AGENT_SESSION_FAILURE_COPY.codexSystemNotSignedIn, values),
  codexManagedNotSignedIn: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.codexManagedNotSignedIn', AGENT_SESSION_FAILURE_COPY.codexManagedNotSignedIn, values),
  antigravityNotSignedIn: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.antigravityNotSignedIn', AGENT_SESSION_FAILURE_COPY.antigravityNotSignedIn, values),
  antigravitySystemNotSignedIn: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.antigravitySystemNotSignedIn', AGENT_SESSION_FAILURE_COPY.antigravitySystemNotSignedIn, values),
  agentCommandNotSignedIn: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.agentCommandNotSignedIn', AGENT_SESSION_FAILURE_COPY.agentCommandNotSignedIn, values),
  interactiveAgentNotSignedIn: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.interactiveAgentNotSignedIn', AGENT_SESSION_FAILURE_COPY.interactiveAgentNotSignedIn, values),
  agentNotSignedIn: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.agentNotSignedIn', AGENT_SESSION_FAILURE_COPY.agentNotSignedIn, values),
  cliMissing: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.cliMissing', AGENT_SESSION_FAILURE_COPY.cliMissing, values),
  cliMissingInWslDistro: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.cliMissingInWslDistro', AGENT_SESSION_FAILURE_COPY.cliMissingInWslDistro, values),
  signInFirst: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.signInFirst', AGENT_SESSION_FAILURE_COPY.signInFirst, values),
  signInThenRunCommand: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.signInThenRunCommand', AGENT_SESSION_FAILURE_COPY.signInThenRunCommand, values),
  signInThenSend: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.signInThenSend', AGENT_SESSION_FAILURE_COPY.signInThenSend, values),
  thenSendAgain: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.thenSendAgain', AGENT_SESSION_FAILURE_COPY.thenSendAgain, values),
  historyTooLarge: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.historyTooLarge', AGENT_SESSION_FAILURE_COPY.historyTooLarge, values),
  managedAccountEnvOverride: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.managedAccountEnvOverride', AGENT_SESSION_FAILURE_COPY.managedAccountEnvOverride, values),
  accountSwitchInProgress: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.accountSwitchInProgress', AGENT_SESSION_FAILURE_COPY.accountSwitchInProgress, values),
  managedAccountUnsupported: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.managedAccountUnsupported', AGENT_SESSION_FAILURE_COPY.managedAccountUnsupported, values),
  launchFolderMissing: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.launchFolderMissing', AGENT_SESSION_FAILURE_COPY.launchFolderMissing, values),
  historyInOtherAccount: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.historyInOtherAccount', AGENT_SESSION_FAILURE_COPY.historyInOtherAccount, values),
  claudeAccountFolderMissing: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.claudeAccountFolderMissing', AGENT_SESSION_FAILURE_COPY.claudeAccountFolderMissing, values),
  claudeAccountSetupFailed: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.claudeAccountSetupFailed', AGENT_SESSION_FAILURE_COPY.claudeAccountSetupFailed, values),
  codexSystemHomeMissing: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.codexSystemHomeMissing', AGENT_SESSION_FAILURE_COPY.codexSystemHomeMissing, values),
  agentCommandNotRunnable: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.agentCommandNotRunnable', AGENT_SESSION_FAILURE_COPY.agentCommandNotRunnable, values),
  agentCommandFailed: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.agentCommandFailed', AGENT_SESSION_FAILURE_COPY.agentCommandFailed, values),
  runtimeNotInstalled: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.runtimeNotInstalled', AGENT_SESSION_FAILURE_COPY.runtimeNotInstalled, values),
  autoPermissionUnavailable: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.autoPermissionUnavailable', AGENT_SESSION_FAILURE_COPY.autoPermissionUnavailable, values),
  fullAccessAsRoot: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.fullAccessAsRoot', AGENT_SESSION_FAILURE_COPY.fullAccessAsRoot, values),
  botToolsNeedStatusHooks: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.botToolsNeedStatusHooks', AGENT_SESSION_FAILURE_COPY.botToolsNeedStatusHooks, values),
  botToolsGatewayOutdated: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.botToolsGatewayOutdated', AGENT_SESSION_FAILURE_COPY.botToolsGatewayOutdated, values),
  launchPreparationFailed: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.launchPreparationFailed', AGENT_SESSION_FAILURE_COPY.launchPreparationFailed, values),
  conversationOpenElsewhere: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.conversationOpenElsewhere', AGENT_SESSION_FAILURE_COPY.conversationOpenElsewhere, values),
  claudeBackgroundSessionOwned: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.claudeBackgroundSessionOwned', AGENT_SESSION_FAILURE_COPY.claudeBackgroundSessionOwned, values),
  conversationOpenInTerminal: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.conversationOpenInTerminal', AGENT_SESSION_FAILURE_COPY.conversationOpenInTerminal, values),
  chooseClaudeAccount: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.chooseClaudeAccount', AGENT_SESSION_FAILURE_COPY.chooseClaudeAccount, values),
  chooseClaudeAccountThenRunCommand: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.chooseClaudeAccountThenRunCommand', AGENT_SESSION_FAILURE_COPY.chooseClaudeAccountThenRunCommand, values),
  chooseClaudeAccountThenSend: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.chooseClaudeAccountThenSend', AGENT_SESSION_FAILURE_COPY.chooseClaudeAccountThenSend, values),
  providerExitedRow: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.providerExitedRow', AGENT_SESSION_FAILURE_COPY.providerExitedRow, values),
  providerExitedRejection: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.providerExitedRejection', AGENT_SESSION_FAILURE_COPY.providerExitedRejection, values),
  providerExitedAnswer: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.providerExitedAnswer', AGENT_SESSION_FAILURE_COPY.providerExitedAnswer, values),
  claudeEffortInvalid: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.claudeEffortInvalid', AGENT_SESSION_FAILURE_COPY.claudeEffortInvalid, values),
  modelUnavailable: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.modelUnavailable', AGENT_SESSION_FAILURE_COPY.modelUnavailable, values),
  selectedModel: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.selectedModel', AGENT_SESSION_FAILURE_COPY.selectedModel, values),
  providerUnavailable: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.providerUnavailable', AGENT_SESSION_FAILURE_COPY.providerUnavailable, values),
  providerSafetyStopped: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.providerSafetyStopped', AGENT_SESSION_FAILURE_COPY.providerSafetyStopped, values),
  providerResponseFailed: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.providerResponseFailed', AGENT_SESSION_FAILURE_COPY.providerResponseFailed, values),
  providerResponseFailedQuoted: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.providerResponseFailedQuoted', AGENT_SESSION_FAILURE_COPY.providerResponseFailedQuoted, values),
  permissionCheckUnavailable: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.permissionCheckUnavailable', AGENT_SESSION_FAILURE_COPY.permissionCheckUnavailable, values),
  modelNotSelected: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.modelNotSelected', AGENT_SESSION_FAILURE_COPY.modelNotSelected, values),
  modelUnavailableUpdate: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.modelUnavailableUpdate', AGENT_SESSION_FAILURE_COPY.modelUnavailableUpdate, values),
  providerRejected: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.providerRejected', AGENT_SESSION_FAILURE_COPY.providerRejected, values),
  providerRejectedQuoted: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.providerRejectedQuoted', AGENT_SESSION_FAILURE_COPY.providerRejectedQuoted, values),
  attachmentEmpty: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentEmpty', AGENT_SESSION_FAILURE_COPY.attachmentEmpty, values),
  attachmentTooLarge: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentTooLarge', AGENT_SESSION_FAILURE_COPY.attachmentTooLarge, values),
  attachmentLargerThan: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentLargerThan', AGENT_SESSION_FAILURE_COPY.attachmentLargerThan, values),
  attachmentTooMany: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentTooMany', AGENT_SESSION_FAILURE_COPY.attachmentTooMany, values),
  attachmentAtMost: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentAtMost', AGENT_SESSION_FAILURE_COPY.attachmentAtMost, values),
  attachmentTotalTooLarge: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentTotalTooLarge', AGENT_SESSION_FAILURE_COPY.attachmentTotalTooLarge, values),
  attachmentTotalMoreThan: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentTotalMoreThan', AGENT_SESSION_FAILURE_COPY.attachmentTotalMoreThan, values),
  attachmentUnsupportedType: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentUnsupportedType', AGENT_SESSION_FAILURE_COPY.attachmentUnsupportedType, values),
  attachmentNotAFile: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentNotAFile', AGENT_SESSION_FAILURE_COPY.attachmentNotAFile, values),
  attachmentNoSource: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentNoSource', AGENT_SESSION_FAILURE_COPY.attachmentNoSource, values),
  attachmentInvalid: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentInvalid', AGENT_SESSION_FAILURE_COPY.attachmentInvalid, values),
  attachmentsExpired: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentsExpired', AGENT_SESSION_FAILURE_COPY.attachmentsExpired, values),
  attachmentUnreadable: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.attachmentUnreadable', AGENT_SESSION_FAILURE_COPY.attachmentUnreadable, values),
  emptyMessage: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.emptyMessage', AGENT_SESSION_FAILURE_COPY.emptyMessage, values),
  commandUnavailable: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.commandUnavailable', AGENT_SESSION_FAILURE_COPY.commandUnavailable, values),
  queueFull: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.queueFull', AGENT_SESSION_FAILURE_COPY.queueFull, values),
  writeFailed: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.writeFailed', AGENT_SESSION_FAILURE_COPY.writeFailed, values),
  cancelled: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.cancelled', AGENT_SESSION_FAILURE_COPY.cancelled, values),
  chatClosed: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.chatClosed', AGENT_SESSION_FAILURE_COPY.chatClosed, values),
  hostRestarted: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.hostRestarted', AGENT_SESSION_FAILURE_COPY.hostRestarted, values),
  notDelivered: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.notDelivered', AGENT_SESSION_FAILURE_COPY.notDelivered, values),
  notDeliveredSendAgain: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.notDeliveredSendAgain', AGENT_SESSION_FAILURE_COPY.notDeliveredSendAgain, values),
  commandRefused: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.commandRefused', AGENT_SESSION_FAILURE_COPY.commandRefused, values),
  commandRefusedTryAgain: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.commandRefusedTryAgain', AGENT_SESSION_FAILURE_COPY.commandRefusedTryAgain, values),
  sessionRestoredWithHistory: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.sessionRestoredWithHistory', AGENT_SESSION_FAILURE_COPY.sessionRestoredWithHistory, values),
  sessionBackendChanged: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.sessionBackendChanged', AGENT_SESSION_FAILURE_COPY.sessionBackendChanged, values),
  agentSwitchUnavailable: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.agentSwitchUnavailable', AGENT_SESSION_FAILURE_COPY.agentSwitchUnavailable, values),
  agentSwitchNoAccount: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.agentSwitchNoAccount', AGENT_SESSION_FAILURE_COPY.agentSwitchNoAccount, values),
  agentSwitchDropsApprovals: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.agentSwitchDropsApprovals', AGENT_SESSION_FAILURE_COPY.agentSwitchDropsApprovals, values),
  agentSwitchFailed: (values: AgentSessionFailureCopyValues) =>
    translate('session.failure.agentSwitchFailed', AGENT_SESSION_FAILURE_COPY.agentSwitchFailed, values),
}

export const sayMobileAgentSessionFailure: AgentSessionFailureSay = (id, values = {}) =>
  COPY[id](values)
