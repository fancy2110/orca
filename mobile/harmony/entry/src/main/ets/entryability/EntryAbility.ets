import { RNAbility } from '@rnoh/react-native-openharmony';
import Want from '@ohos.app.ability.Want';
import AbilityConstant from '@ohos.app.ability.AbilityConstant';
import { NotificationTapStore } from '../expoHarmony/NotificationTapStore';

export default class EntryAbility extends RNAbility {
  override getPagePath() {
    return 'pages/Index';
  }

  override getRNOHWorkerScriptUrl() {
    return 'entry/ets/workers/RNOHWorker.ets';
  }

  // Checklist 7-3 (7b): a tapped notification's WantAgent Want arrives here. Warm
  // starts land in onNewWant (live emitter); cold starts in onCreate (store read
  // by the shim once the JS runtime boots). super is always called first so the
  // RNOH coordinator / LinkingManager keep their own want handling.
  override onCreate(want: Want, launchParam?: AbilityConstant.LaunchParam): void {
    super.onCreate(want, launchParam);
    this.handleNotificationTapWant(want);
  }

  override onNewWant(want: Want, launchParam: AbilityConstant.LaunchParam): void {
    this.handleNotificationTapWant(want);
    super.onNewWant(want, launchParam);
  }

  private handleNotificationTapWant(want: Want): void {
    const payload = NotificationTapStore.payloadFromWant(want);
    if (payload) {
      NotificationTapStore.setLastResponse(payload);
    }
  }
}
