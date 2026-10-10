import { ComponentBuilderContext } from '@rnoh/react-native-openharmony'
import { WebView as ArkWebView } from '@react-native-oh-tpl/react-native-webview'
import { WebViewPackage } from '@react-native-oh-tpl/react-native-webview/ts'

const WEBVIEW_COMPONENT_NAME = 'RNCWebView'

@Builder
function buildArkWebView(ctx: ComponentBuilderContext) {
  ArkWebView({ ctx: ctx.rnComponentContext, tag: ctx.tag })
}

// The tpl package ships without registering its ArkTS struct (app-side step, see its README).
export class ArkWebViewPackage extends WebViewPackage {
  createWrappedCustomRNComponentBuilderByComponentNameMap(): Map<
    string,
    WrappedBuilder<[ComponentBuilderContext]>
  > {
    const map = new Map<string, WrappedBuilder<[ComponentBuilderContext]>>()
    map.set(WEBVIEW_COMPONENT_NAME, wrapBuilder(buildArkWebView))
    return map
  }
}
