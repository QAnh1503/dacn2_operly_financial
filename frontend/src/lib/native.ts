import * as ReactNativeWeb from 'react-native-web'
import * as React from 'react'
import { createPortal } from 'react-dom'

const NativeWeb = ReactNativeWeb as unknown as Record<string, any>

export const View = NativeWeb.View as any
export const Text = NativeWeb.Text as any
export const Pressable = NativeWeb.Pressable as any
export const ScrollView = NativeWeb.ScrollView as any
export const Animated = NativeWeb.Animated as any
export const Modal = ({ visible, children, onRequestClose }: any) => {
  if (!visible || typeof document === 'undefined') return null
  return createPortal(React.createElement(NativeWeb.View, {
    className: 'operly-modal-root',
    accessibilityRole: 'dialog',
    accessibilityViewIsModal: true,
    'aria-modal': true,
    onKeyDown: (event: React.KeyboardEvent) => { if (event.key === 'Escape') onRequestClose?.() },
    style: { position: 'fixed', top: 0, right: 0, bottom: 0, left: 0, width: '100vw', height: '100vh', zIndex: 100, display: 'flex' },
  }, children), document.body)
}
export const TextInput = NativeWeb.TextInput as any
export const useWindowDimensions = NativeWeb.useWindowDimensions as any
