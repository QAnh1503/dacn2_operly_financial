import React, { type ReactNode } from 'react'
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { X } from 'lucide-react-native'

interface AppModalProps {
  visible: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  closeOnBackdrop?: boolean
  showCloseButton?: boolean
  maxWidth?: number
  contentStyle?: StyleProp<ViewStyle>
}

export default function AppModal({
  visible,
  onClose,
  title,
  subtitle,
  children,
  footer,
  closeOnBackdrop = true,
  showCloseButton = true,
  maxWidth = 560,
  contentStyle,
}: AppModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close modal"
          style={StyleSheet.absoluteFill}
          onPress={closeOnBackdrop ? onClose : undefined}
        />
        <View style={[styles.dialog, { maxWidth }, contentStyle]}>
          {(title || showCloseButton) ? (
            <View style={styles.header}>
              <View style={styles.heading}>
                {title ? <Text style={styles.title}>{title}</Text> : null}
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
              </View>
              {showCloseButton ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  hitSlop={10}
                  onPress={onClose}
                  style={styles.closeButton}
                >
                  <X size={20} color="#57534e" />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {children}
          </ScrollView>

          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 25, 23, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  dialog: {
    width: '100%',
    maxHeight: '88%',
    backgroundColor: '#ffffff',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e7e2dc',
  },
  header: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f0ece7',
  },
  heading: { flex: 1, gap: 4 },
  title: { color: '#1c1917', fontSize: 18, fontWeight: '800' },
  subtitle: { color: '#78716c', fontSize: 12 },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f5f5f4',
    marginLeft: 12,
  },
  body: { padding: 18, gap: 14 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0ece7',
  },
})
