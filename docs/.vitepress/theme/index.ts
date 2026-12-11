import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import PixelPetsDock from './components/PixelPetsDock.vue'

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'layout-bottom': () => h(PixelPetsDock)
    })
  }
}
