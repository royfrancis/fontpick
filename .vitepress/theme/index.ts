import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import Workspace from './components/Workspace.vue'
import './style.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('fontpick', Workspace)
  }
} satisfies Theme
