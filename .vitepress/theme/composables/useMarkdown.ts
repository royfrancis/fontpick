import { computed, shallowRef } from 'vue'
import type MarkdownIt from 'markdown-it'
import { view } from './useView'

const md = shallowRef<MarkdownIt | null>(null)
let loading = false

/** markdown-it is only fetched the first time the "User" box is switched on. */
export async function ensureMarkdown() {
  if (md.value || loading) return
  loading = true
  const { default: MarkdownIt } = await import('markdown-it')
  // Raw HTML stays off, so user text can never inject markup; javascript: links are rejected by default
  const it = new MarkdownIt({ html: false, linkify: true, breaks: true })
  const linkOpen = it.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))
  it.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    tokens[idx].attrSet('target', '_blank')
    tokens[idx].attrSet('rel', 'noopener noreferrer')
    return linkOpen(tokens, idx, options, env, self)
  }
  md.value = it
}

/** The user's text as HTML. Rendered once and shared by every card. */
export const userHtml = computed(() => (md.value ? md.value.render(view.userText) : ''))
